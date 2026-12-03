// Choix des pages à mesurer pour l'analyse d'un site entier.
// Le serveur va chercher robots.txt, les plans de site et la page d'accueil d'un domaine fourni par un visiteur :
// chaque requête vérifie que l'adresse ne mène pas vers le réseau interne (protection SSRF).
import { lookup } from 'dns/promises';
import net from 'net';

const MAX_BYTES = 5_000_000;
const TIMEOUT_MS = 10_000;
const MAX_SITEMAPS = 6;
const SKIP_EXT = /\.(pdf|jpe?g|png|gif|webp|avif|svg|ico|mp4|webm|mp3|zip|docx?|xlsx?|pptx?|xml|json|txt|css|js)$/i;
// Pages de service, de connexion, de taxonomie ou mentions légales : peu représentatives du site
const SKIP_WORD = /(^|[-_/])(cgu|cgv|rgpd|gdpr|privacy|impressum|datenschutz|taxonomy|portal|portail|teaser)([-_/.]|$)/i;
const SKIP_PATH = /\/(wp-admin|wp-login|wp-json|cart|panier|checkout|login|connexion|account|compte|feed|tag|author|search|recherche|cgu|cgv|mentions-legales|confidentialite|politique-de-confidentialite|privacy|privacy-policy|impressum|datenschutz|agb|legal|cookies)(\/|$)/i;

export function isPrivateIp(ip: string): boolean {
    if (net.isIPv4(ip)) {
        const [a, b] = ip.split('.').map(Number);
        return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31)
            || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
    }
    const v6 = ip.toLowerCase();
    if (v6.startsWith('::ffff:')) return isPrivateIp(v6.slice(7));
    return v6 === '::1' || v6 === '::' || v6.startsWith('fc') || v6.startsWith('fd') || v6.startsWith('fe80');
}

async function assertPublicHost(hostname: string): Promise<void> {
    if (net.isIP(hostname)) throw new Error('Adresse IP refusée');
    const addresses = await lookup(hostname, { all: true });
    if (!addresses.length || addresses.some((a) => isPrivateIp(a.address))) throw new Error('Adresse non publique refusée');
}

/** GET texte d'une URL publique, redirections suivies à la main (3 au plus) et vérifiées. */
export async function safeFetchText(input: string): Promise<{ url: string; text: string } | null> {
    let url = new URL(input);
    for (let hop = 0; hop < 4; hop++) {
        if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
        if (url.port && url.port !== '80' && url.port !== '443') return null; // ports web standards uniquement
        await assertPublicHost(url.hostname);
        const res = await fetch(url, {
            redirect: 'manual',
            signal: AbortSignal.timeout(TIMEOUT_MS),
            headers: { 'User-Agent': 'CarbWebBot/1.0 (+https://carbweb.ch/methodologie)', Accept: 'text/html,application/xml,text/xml,text/plain;q=0.9,*/*;q=0.5' },
        });
        if (res.status >= 300 && res.status < 400) {
            const location = res.headers.get('location');
            if (!location) return null;
            url = new URL(location, url);
            continue;
        }
        if (!res.ok || !res.body) return null;
        const reader = res.body.getReader();
        const chunks: Uint8Array[] = [];
        let size = 0;
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > MAX_BYTES) { await reader.cancel(); break; }
            chunks.push(value);
        }
        return { url: url.toString(), text: Buffer.concat(chunks).toString('utf8') };
    }
    return null;
}

const bareHost = (h: string) => h.toLowerCase().replace(/^www\./, '');

function normalizePage(raw: string, base: URL, host: string): string | null {
    try {
        const u = new URL(raw.trim().replace(/&amp;/g, '&'), base);
        if ((u.protocol !== 'https:' && u.protocol !== 'http:') || bareHost(u.hostname) !== host) return null;
        if (SKIP_EXT.test(u.pathname) || SKIP_PATH.test(u.pathname) || SKIP_WORD.test(u.pathname)) return null;
        if (u.protocol === 'http:' && base.protocol === 'https:') u.protocol = 'https:';
        if (u.pathname.length > 1) u.pathname = u.pathname.replace(/\/+$/, '');
        u.hash = '';
        u.search = '';
        return u.toString();
    } catch {
        return null;
    }
}

type Candidate = { url: string; lastmod?: number; linked?: boolean };

function entries(xml: string): { loc: string; lastmod?: number }[] {
    const blocks = xml.match(/<(url|sitemap)>[\s\S]*?<\/\1>/gi) || [];
    return blocks.map((block) => {
        const loc = block.match(/<loc>\s*(?:<!\[CDATA\[)?([^<\]]+?)(?:\]\]>)?\s*<\/loc>/i)?.[1] || '';
        const mod = block.match(/<lastmod>\s*([^<]+?)\s*<\/lastmod>/i)?.[1];
        const time = mod ? Date.parse(mod) : NaN;
        return { loc, lastmod: Number.isNaN(time) ? undefined : time };
    }).filter((e) => e.loc);
}

/** Répartit le choix sur toute la liste plutôt que de prendre les premiers éléments. */
function spread<T>(list: T[], count: number): T[] {
    if (list.length <= count) return list;
    return Array.from({ length: count }, (_, i) => list[Math.floor((i * list.length) / count)]);
}

async function fromSitemaps(origin: URL, host: string): Promise<Candidate[]> {
    const roots: string[] = [];
    const robots = await safeFetchText(new URL('/robots.txt', origin).toString()).catch(() => null);
    for (const m of robots?.text.matchAll(/^\s*sitemap:\s*(\S+)/gim) || []) roots.push(m[1]);
    if (!roots.length) roots.push(new URL('/sitemap.xml', origin).toString(), new URL('/sitemap_index.xml', origin).toString());

    const pages = new Map<string, Candidate>();
    const queue = [...new Set(roots)];
    const seen = new Set<string>();
    while (queue.length && seen.size < MAX_SITEMAPS) {
        const next = queue.shift()!;
        if (seen.has(next)) continue;
        seen.add(next);
        const res = await safeFetchText(next).catch(() => null);
        if (!res || !/<(urlset|sitemapindex)/i.test(res.text)) continue;
        if (/<sitemapindex/i.test(res.text)) {
            // Index de plans de site : prendre des plans répartis dans toute la liste (pas seulement les premiers)
            const children = entries(res.text).map((e) => e.loc).filter((u) => !seen.has(u));
            queue.push(...spread(children, MAX_SITEMAPS - seen.size));
        } else {
            // Au plus 300 pages par plan de site, réparties sur tout le fichier
            for (const e of spread(entries(res.text), 300)) {
                const page = normalizePage(e.loc, origin, host);
                if (page && !pages.has(page)) pages.set(page, { url: page, lastmod: e.lastmod });
            }
        }
    }
    return [...pages.values()];
}

async function fromHomeLinks(origin: URL, host: string): Promise<Candidate[]> {
    const res = await safeFetchText(origin.toString()).catch(() => null);
    if (!res) return [];
    const base = new URL(res.url);
    const pages = new Map<string, Candidate>();
    for (const m of res.text.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"'#]+)["']/gi)) {
        const page = normalizePage(m[1], base, host);
        if (page) pages.set(page, { url: page, linked: true });
    }
    return [...pages.values()];
}

function section(url: string): string {
    const parts = new URL(url).pathname.split('/').filter(Boolean);
    // Ignore un préfixe de langue (/fr/, /de/, /en-us/…)
    if (parts.length && /^[a-z]{2}(-[a-z]{2})?$/i.test(parts[0])) parts.shift();
    return parts.length > 1 ? parts[0] : '';
}

/**
 * Échantillon de pages : l'accueil, puis une page de chaque section à tour de rôle.
 * Dans une section : d'abord les pages liées depuis l'accueil (navigation principale),
 * puis les plus récentes, puis les chemins les plus courts.
 */
export function sample(candidates: Candidate[], home: string, max: number): string[] {
    const merged = new Map<string, Candidate>();
    for (const c of candidates) {
        if (c.url.replace(/\/$/, '') === home.replace(/\/$/, '')) continue;
        const prev = merged.get(c.url);
        merged.set(c.url, { url: c.url, linked: c.linked || prev?.linked, lastmod: c.lastmod ?? prev?.lastmod });
    }
    const groups = new Map<string, Candidate[]>();
    for (const c of merged.values()) {
        const key = section(c.url);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(c);
    }
    for (const list of groups.values()) {
        list.sort((a, b) => Number(!!b.linked) - Number(!!a.linked) || (b.lastmod ?? 0) - (a.lastmod ?? 0) || a.url.length - b.url.length || a.url.localeCompare(b.url));
    }
    const ordered = [...groups.values()].sort((a, b) =>
        Number(b.some((c) => c.linked)) - Number(a.some((c) => c.linked)) || b.length - a.length);

    const picked = [home];
    for (let round = 0; picked.length < max; round++) {
        let added = false;
        for (const list of ordered) {
            if (picked.length >= max) break;
            if (list[round]) { picked.push(list[round].url); added = true; }
        }
        if (!added) break;
    }
    return picked;
}

export async function discoverPages(input: string, max: number): Promise<{ home: string; pages: string[]; source: 'sitemap' | 'liens' | 'accueil' }> {
    const start = new URL(input.startsWith('http') ? input : `https://${input}`);
    const host = bareHost(start.hostname);
    const homeRes = await safeFetchText(`${start.protocol}//${start.hostname}/`);
    if (!homeRes) throw new Error('La page d’accueil du site est inaccessible.');
    const origin = new URL(homeRes.url);
    const home = new URL('/', origin).toString();

    const [fromMap, fromLinks] = await Promise.all([fromSitemaps(origin, host), fromHomeLinks(origin, host)]);
    if (fromMap.length >= 2) return { home, pages: sample([...fromLinks, ...fromMap], home, max), source: 'sitemap' };
    if (fromLinks.length) return { home, pages: sample(fromLinks, home, max), source: 'liens' };
    return { home, pages: [home], source: 'accueil' };
}
