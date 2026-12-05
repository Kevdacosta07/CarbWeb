import 'server-only';
import { NextRequest, NextResponse } from 'next/server';
import { analyzeWebsite } from '@/utils/CarbonCalculator';
import { freshResult, saveResult, slugFor } from '@/utils/reportStore';
import type { Strategy } from '@/utils/types';
import { codeFromMessage } from '@/i18n/errors';
import { logAnalysis, sourceOf } from '@/utils/analysisLog';

// La clé PageSpeed reste sur le serveur (PAGESPEED_API_KEY) : elle n'est jamais envoyée au navigateur.
// Chaque analyse réussie est enregistrée et publiée sur /rapport/<page>.

// Chaque nouvelle recherche relance la mesure : le rapport montre la page telle qu'elle est au moment de la recherche,
// pas une version enregistrée plus tôt. Seule une mesure de moins de 2 min est reprise (double clic, rechargement),
// et deux demandes simultanées pour la même page partagent la même mesure.
const REUSE_MS = 2 * 60 * 1000;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 10; // analyses par adresse IP et par tranche de 10 min

const hits = new Map<string, number[]>();
const running = new Map<string, Promise<unknown>>();

function clientIp(request: NextRequest): string {
    return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'inconnu';
}

function rateLimited(ip: string): boolean {
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
    const limited = recent.length >= RATE_MAX;
    if (!limited) recent.push(now);
    hits.set(ip, recent);
    if (hits.size > 5000) hits.clear();
    return limited;
}

function normalize(raw: unknown): URL | null {
    if (typeof raw !== 'string' || raw.length > 2048) return null;
    try {
        const url = new URL(raw.trim().startsWith('http') ? raw.trim() : `https://${raw.trim()}`);
        if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
        if (!url.hostname.includes('.') || url.hostname === 'localhost' || /^[\d.]+$/.test(url.hostname)) return null;
        url.hash = '';
        return url;
    } catch {
        return null;
    }
}

export async function POST(request: NextRequest) {
    let body: { url?: unknown; strategy?: unknown; force?: unknown };
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: 'Requête invalide', code: 'invalid_url' }, { status: 400 });
    }
    const source = sourceOf(request.headers);

    const url = normalize(body.url);
    const slug = url ? slugFor(url.toString()) : null;
    if (!url || !slug) {
        await logAnalysis({ kind: 'page', target: String(body.url ?? '').slice(0, 300), outcome: 'invalid', source });
        return NextResponse.json({ error: 'URL invalide', code: 'invalid_url' }, { status: 400 });
    }
    const strategy: Strategy = body.strategy === 'desktop' ? 'desktop' : 'mobile';

    const cached = await freshResult(slug, strategy, REUSE_MS);
    if (cached) {
        await logAnalysis({ kind: 'page', target: url.toString(), report: slug, strategy, outcome: 'cached', grade: cached.grade, co2: cached.co2PerVisit, bytes: cached.totalBytes, source });
        return NextResponse.json({ slug, result: cached, cached: true });
    }

    if (rateLimited(clientIp(request))) {
        await logAnalysis({ kind: 'page', target: url.toString(), report: slug, strategy, outcome: 'rate_limited', source });
        return NextResponse.json({ error: 'Trop d’analyses en peu de temps. Réessayez dans quelques minutes.', code: 'rate_limited' }, { status: 429 });
    }

    const key = `${strategy}:${slug}`;
    const started = Date.now();
    try {
        let job = running.get(key) as Promise<Awaited<ReturnType<typeof analyzeWebsite>>> | undefined;
        if (!job) {
            job = analyzeWebsite(url.toString(), strategy);
            running.set(key, job);
        }
        const result = await job.finally(() => running.delete(key));
        await saveResult(slug, result);
        await logAnalysis({
            kind: 'page', target: url.toString(), report: slug, strategy, outcome: 'done',
            grade: result.grade, co2: result.co2PerVisit, bytes: result.totalBytes, durationMs: Date.now() - started, source,
        });
        return NextResponse.json({ slug, result, cached: false });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Erreur inconnue';
        const status = message.includes('(429)') ? 503 : 502;
        await logAnalysis({ kind: 'page', target: url.toString(), report: slug, strategy, outcome: 'error', error: message, durationMs: Date.now() - started, source });
        return NextResponse.json({ error: message, code: codeFromMessage(message) }, { status });
    }
}
