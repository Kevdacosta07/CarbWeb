import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { getShowcase } from '@/utils/showcase';

// Favicon d'un site de la liste « Ils utilisent CarbWeb » : GET /api/favicon?host=exemple.ch
// Le serveur va le chercher lui-même et le garde une semaine : les visiteurs de CarbWeb ne contactent pas
// les sites tiers. Seuls les sites vérifiés de la liste sont servis (pas de récupération d'adresse arbitraire).

const DATA_DIR = process.env.CARBWEB_DATA_DIR || path.join(process.cwd(), 'data');
const DIR = path.join(DATA_DIR, 'favicons');
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_BYTES = 200_000;
const TYPES = ['image/x-icon', 'image/vnd.microsoft.icon', 'image/png', 'image/svg+xml', 'image/jpeg', 'image/gif', 'image/webp'];

async function get(url: string): Promise<Response | null> {
    try {
        const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(6000), headers: { 'User-Agent': 'CarbWeb favicon (+https://carbweb.ch)' } });
        return res.ok ? res : null;
    } catch {
        return null;
    }
}

/** Adresses d'icônes déclarées dans la page d'accueil, les plus nettes d'abord, puis /favicon.ico. */
async function candidates(host: string): Promise<string[]> {
    const base = `https://${host}/`;
    const list: string[] = [];
    const page = await get(base);
    if (page) {
        const html = (await page.text()).slice(0, 300_000);
        for (const tag of html.match(/<link\b[^>]*>/gi) || []) {
            const rel = tag.match(/\brel\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase() || '';
            const href = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
            if (!href || !/(^|\s)(icon|shortcut icon|apple-touch-icon)(\s|$)/.test(rel)) continue;
            try { list.push(new URL(href, page.url || base).toString()); } catch { /* adresse invalide */ }
        }
    }
    list.sort((a, b) => Number(b.endsWith('.svg')) - Number(a.endsWith('.svg')) || Number(/apple-touch/.test(b)) - Number(/apple-touch/.test(a)));
    list.push(`${base}favicon.ico`);
    return [...new Set(list)].filter((u) => u.startsWith('https://'));
}

async function download(host: string): Promise<{ type: string; body: Buffer } | null> {
    for (const url of await candidates(host)) {
        const res = await get(url);
        if (!res) continue;
        const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
        if (!TYPES.includes(type)) continue;
        const body = Buffer.from(await res.arrayBuffer());
        if (body.length > 0 && body.length <= MAX_BYTES) return { type, body };
    }
    return null;
}

export async function GET(request: NextRequest) {
    const host = (request.nextUrl.searchParams.get('host') || '').toLowerCase();
    const listed = (await getShowcase()).some((e) => e.host === host);
    if (!listed || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) return new NextResponse(null, { status: 404 });

    const file = path.join(DIR, `${host}.json`);
    let cached: { type: string; body: string; at: number } | null = null;
    try { cached = JSON.parse(await fs.readFile(file, 'utf8')); } catch { /* pas encore en cache */ }

    if (!cached || Date.now() - cached.at > MAX_AGE_MS) {
        const icon = await download(host);
        cached = { type: icon?.type || '', body: icon ? icon.body.toString('base64') : '', at: Date.now() };
        await fs.mkdir(DIR, { recursive: true });
        await fs.writeFile(file, JSON.stringify(cached));
    }
    if (!cached.body) return new NextResponse(null, { status: 404, headers: { 'Cache-Control': 'public, max-age=86400' } });

    // Un SVG est servi en image seulement, sans possibilité d'exécuter du script dans la page.
    return new NextResponse(new Uint8Array(Buffer.from(cached.body, 'base64')), {
        headers: {
            'Content-Type': cached.type,
            'Cache-Control': 'public, max-age=86400',
            'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
            'X-Content-Type-Options': 'nosniff',
        },
    });
}
