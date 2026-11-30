import { promises as fs } from 'fs';
import path from 'path';
import type { NextRequest } from 'next/server';
import { safeFetchText } from './siteCrawler';

// Sites qui utilisent le script (widget) ou le badge CarbWeb, repérés grâce aux en-têtes Origin / Referer
// des requêtes vers /api/rapport (widget) et /badge (image). Aucune donnée sur les visiteurs n'est gardée :
// seulement le domaine du site, les pages CarbWeb qu'il affiche et les dates de détection.
// Ces en-têtes pouvant être falsifiés, un site n'est publié qu'après vérification : CarbWeb ouvre sa page
// et y cherche le script ou le badge.

export type EmbedKind = 'widget' | 'badge';
export interface Embed {
    host: string;
    slugs: string[]; // pages CarbWeb affichées (au plus 5)
    kinds: Partial<Record<EmbedKind, string>>; // dernière détection par type
    firstSeen: string;
    lastSeen: string;
    pageUrl?: string; // page où le script a été vu, quand le navigateur la transmet
    verified: boolean;
    verifiedAt?: string;
}

const DATA_DIR = process.env.CARBWEB_DATA_DIR || path.join(process.cwd(), 'data');
const FILE = path.join(DATA_DIR, 'embeds.json');
const THROTTLE_MS = 60 * 60 * 1000; // une écriture par site et par type au plus toutes les heures
const VERIFY_EVERY_MS = 7 * 24 * 60 * 60 * 1000; // revérification hebdomadaire d'un site vérifié
const RETRY_MS = 24 * 60 * 60 * 1000; // nouvel essai quotidien si le script n'a pas été trouvé
const MAX_HOSTS = 5000;
const IGNORED = /^(localhost|127\.|0\.0\.0\.0|\[|.*\.local$|.*\.test$|.*\.localhost$)|(^|\.)carbweb\.ch$/;
const MARKERS = ['carbweb.ch/widget.js', 'carbweb.ch/badge/'];

const recent = new Map<string, number>();
let writing = Promise.resolve();

const bare = (host: string) => host.toLowerCase().replace(/^www\./, '').replace(/:\d+$/, '');

function embeddingPage(request: NextRequest): { host: string; pageUrl?: string } | null {
    const referer = request.headers.get('referer');
    const origin = request.headers.get('origin');
    for (const raw of [referer, origin]) {
        if (!raw || raw === 'null') continue;
        try {
            const url = new URL(raw);
            if (url.protocol !== 'https:' && url.protocol !== 'http:') continue;
            const host = bare(url.hostname);
            if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) || IGNORED.test(host)) return null;
            url.hash = '';
            return { host, pageUrl: url.pathname.length > 1 ? url.toString() : undefined };
        } catch { /* en-tête invalide */ }
    }
    return null;
}

async function readAll(): Promise<Record<string, Embed>> {
    try {
        return JSON.parse(await fs.readFile(FILE, 'utf8')) as Record<string, Embed>;
    } catch {
        return {};
    }
}

async function writeAll(data: Record<string, Embed>): Promise<void> {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmp = `${FILE}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(data));
    await fs.rename(tmp, FILE);
}

export async function readEmbeds(): Promise<Embed[]> {
    return Object.values(await readAll());
}

/** Le script ou le badge est-il vraiment présent sur la page du site ? null si la page est injoignable. */
async function scriptPresent(embed: Embed): Promise<boolean | null> {
    for (const url of [embed.pageUrl, `https://${embed.host}/`, `https://www.${embed.host}/`]) {
        if (!url) continue;
        const res = await safeFetchText(url).catch(() => null);
        if (res) return MARKERS.some((m) => res.text.includes(m));
    }
    return null;
}

/** Note qu'un site charge le script ou le badge CarbWeb. N'échoue jamais. */
export function recordEmbed(request: NextRequest, slug: string, kind: EmbedKind): void {
    const seen = embeddingPage(request);
    if (!seen) return;

    const key = `${seen.host}:${kind}`;
    const now = Date.now();
    if (now - (recent.get(key) || 0) < THROTTLE_MS) return;
    recent.set(key, now);
    if (recent.size > 10_000) recent.clear();

    writing = writing.then(async () => {
        const data = await readAll();
        const prev = data[seen.host];
        if (!prev && Object.keys(data).length >= MAX_HOSTS) return;
        const iso = new Date(now).toISOString();
        const embed: Embed = {
            host: seen.host,
            slugs: [slug, ...(prev?.slugs || []).filter((s) => s !== slug)].slice(0, 5),
            kinds: { ...prev?.kinds, [kind]: iso },
            firstSeen: prev?.firstSeen || iso,
            lastSeen: iso,
            pageUrl: seen.pageUrl || prev?.pageUrl,
            verified: prev?.verified ?? false,
            verifiedAt: prev?.verifiedAt,
        };
        data[seen.host] = embed;
        await writeAll(data);

        const wait = embed.verified ? VERIFY_EVERY_MS : RETRY_MS;
        if (!embed.verifiedAt || now - new Date(embed.verifiedAt).getTime() > wait) {
            const present = await scriptPresent(embed);
            if (present === null) return; // page injoignable : on réessaiera plus tard
            const fresh = await readAll();
            if (!fresh[seen.host]) return;
            fresh[seen.host].verified = present;
            fresh[seen.host].verifiedAt = new Date().toISOString();
            await writeAll(fresh);
        }
    }).catch(() => undefined);
}
