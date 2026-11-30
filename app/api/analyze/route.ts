import { NextRequest, NextResponse } from 'next/server';
import { CarbonCalculator } from '@/utils/CarbonCalculator';

// La clé PageSpeed reste sur le serveur (variable PAGESPEED_API_KEY) : elle n'est jamais envoyée au navigateur.

type Strategy = 'mobile' | 'desktop';
type Result = Awaited<ReturnType<typeof CarbonCalculator.analyzeWebsite>>;

const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // une même page n'est réanalysée qu'après 6 h
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 10; // analyses par adresse IP et par tranche de 10 min

const cache = new Map<string, { at: number; result: Result }>();
const hits = new Map<string, number[]>();

function clientIp(request: NextRequest): string {
    return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
        || request.headers.get('x-real-ip')
        || 'inconnu';
}

function rateLimited(ip: string): boolean {
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
    if (recent.length >= RATE_MAX) {
        hits.set(ip, recent);
        return true;
    }
    recent.push(now);
    hits.set(ip, recent);
    if (hits.size > 5000) hits.clear();
    return false;
}

function normalize(raw: unknown): URL | null {
    if (typeof raw !== 'string' || raw.length > 2048) return null;
    try {
        const url = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
        if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
        if (!url.hostname.includes('.') || url.hostname === 'localhost') return null;
        url.hash = '';
        return url;
    } catch {
        return null;
    }
}

export async function POST(request: NextRequest) {
    let body: { url?: unknown; strategy?: unknown };
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: 'Requête invalide' }, { status: 400 });
    }

    const url = normalize(body.url);
    if (!url) {
        return NextResponse.json({ error: 'URL invalide' }, { status: 400 });
    }
    const strategy: Strategy = body.strategy === 'desktop' ? 'desktop' : 'mobile';
    const key = `${strategy}:${url.toString()}`;

    const cached = cache.get(key);
    if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
        return NextResponse.json(cached.result);
    }

    if (rateLimited(clientIp(request))) {
        return NextResponse.json(
            { error: 'Trop d’analyses en peu de temps. Réessayez dans quelques minutes.' },
            { status: 429 }
        );
    }

    try {
        const result = await CarbonCalculator.analyzeWebsite(url.toString(), strategy);
        cache.set(key, { at: Date.now(), result });
        if (cache.size > 1000) cache.delete(cache.keys().next().value as string);
        return NextResponse.json(result);
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Erreur inconnue';
        const status = message.includes('429') ? 503 : 502;
        return NextResponse.json({ error: message }, { status });
    }
}
