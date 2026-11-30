import { promises as fs } from 'fs';
import path from 'path';
import type { NextRequest } from 'next/server';

// Sites qui affichent le widget ou le badge CarbWeb, repérés grâce aux en-têtes Origin / Referer
// des requêtes vers /api/rapport (widget) et /badge (image). Aucune donnée sur les visiteurs n'est gardée :
// seulement le domaine du site, la page mesurée et les dates de première et dernière détection.
// Un site n'est retenu que s'il affiche sa propre note (domaine de la page = domaine mesuré).

export type EmbedKind = 'widget' | 'badge';
export interface Embed {
    host: string;
    slug: string;
    kinds: Partial<Record<EmbedKind, string>>; // dernière détection par type
    firstSeen: string;
    lastSeen: string;
}

const DATA_DIR = process.env.CARBWEB_DATA_DIR || path.join(process.cwd(), 'data');
const FILE = path.join(DATA_DIR, 'embeds.json');
const THROTTLE_MS = 60 * 60 * 1000; // une écriture par site et par type au plus toutes les heures
const IGNORED = /^(localhost|127\.|0\.0\.0\.0|\[|.*\.local$|.*\.test$|.*\.localhost$)|(^|\.)carbweb\.ch$/;

const recent = new Map<string, number>();
let writing = Promise.resolve();

const bare = (host: string) => host.toLowerCase().replace(/^www\./, '').replace(/:\d+$/, '');

function embeddingHost(request: NextRequest): string | null {
    const raw = request.headers.get('origin') || request.headers.get('referer');
    if (!raw || raw === 'null') return null;
    try {
        const url = new URL(raw);
        if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
        const host = bare(url.hostname);
        return IGNORED.test(host) ? null : host;
    } catch {
        return null;
    }
}

export async function readEmbeds(): Promise<Embed[]> {
    try {
        const data = JSON.parse(await fs.readFile(FILE, 'utf8')) as Record<string, Embed>;
        return Object.values(data);
    } catch {
        return [];
    }
}

/** Note qu'un site affiche le widget ou le badge de sa propre page. N'échoue jamais. */
export function recordEmbed(request: NextRequest, slug: string, kind: EmbedKind): void {
    const host = embeddingHost(request);
    if (!host) return;
    const slugHost = bare(slug.split('/')[0]);
    if (slugHost !== host && !slugHost.endsWith(`.${host}`) && !host.endsWith(`.${slugHost}`)) return;

    const key = `${host}:${kind}`;
    const now = Date.now();
    if (now - (recent.get(key) || 0) < THROTTLE_MS) return;
    recent.set(key, now);
    if (recent.size > 10_000) recent.clear();

    writing = writing.then(async () => {
        let data: Record<string, Embed> = {};
        try { data = JSON.parse(await fs.readFile(FILE, 'utf8')); } catch { /* premier enregistrement */ }
        const iso = new Date(now).toISOString();
        const prev = data[host];
        data[host] = {
            host,
            slug: prev?.slug && prev.slug.length <= slug.length ? prev.slug : slug,
            kinds: { ...prev?.kinds, [kind]: iso },
            firstSeen: prev?.firstSeen || iso,
            lastSeen: iso,
        };
        await fs.mkdir(DATA_DIR, { recursive: true });
        const tmp = `${FILE}.${process.pid}.${now}.tmp`;
        await fs.writeFile(tmp, JSON.stringify(data));
        await fs.rename(tmp, FILE);
    }).catch(() => undefined);
}
