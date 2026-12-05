import 'server-only';
import { NextRequest, NextResponse } from 'next/server';
import { hostFor, readSite } from '@/utils/siteStore';
import { isRunning, startSiteAnalysis } from '@/utils/siteJobs';
import { logAnalysis, sourceOf } from '@/utils/analysisLog';

// POST { url } : lance l'analyse d'un site entier (en arrière-plan). GET ?url= : état ou résultat.
// Un site est remesuré à chaque nouvelle recherche, sauf si une analyse est en cours ou vient de finir (moins de 10 min).
const SITE_REFRESH_MS = 10 * 60 * 1000;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const RATE_MAX = 3; // analyses de site par adresse IP et par heure
const cors = { 'Access-Control-Allow-Origin': '*' };
const hits = new Map<string, number[]>();

function rateLimited(request: NextRequest): boolean {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'inconnu';
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
    const limited = recent.length >= RATE_MAX;
    if (!limited) recent.push(now);
    hits.set(ip, recent);
    if (hits.size > 5000) hits.clear();
    return limited;
}

export async function POST(request: NextRequest) {
    let body: { url?: unknown };
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: 'Requête invalide', code: 'invalid_url' }, { status: 400 });
    }
    const source = sourceOf(request.headers);
    const host = typeof body.url === 'string' ? hostFor(body.url) : null;
    if (!host) {
        await logAnalysis({ kind: 'site', target: String(body.url ?? '').slice(0, 300), outcome: 'invalid', source });
        return NextResponse.json({ error: 'Adresse invalide', code: 'invalid_url' }, { status: 400 });
    }

    const existing = await readSite(host);
    if (existing && (isRunning(host) || (existing.status === 'done' && existing.finishedAt
        && Date.now() - new Date(existing.finishedAt).getTime() < SITE_REFRESH_MS))) {
        await logAnalysis({
            kind: 'site', target: host, report: host, outcome: 'reused', source,
            grade: existing.summary?.grade, co2: existing.summary?.avgCo2, bytes: existing.summary?.avgBytes, pages: existing.summary?.pagesMeasured,
        });
        return NextResponse.json({ host, status: existing.status, reused: true });
    }
    if (rateLimited(request)) {
        await logAnalysis({ kind: 'site', target: host, report: host, outcome: 'rate_limited', source });
        return NextResponse.json({ error: 'Trop d’analyses de site en peu de temps. Réessayez dans une heure.', code: 'site_rate_limited' }, { status: 429 });
    }
    const site = await startSiteAnalysis(host, source);
    return NextResponse.json({ host, status: site.status, reused: false }, { status: 202 });
}

export async function GET(request: NextRequest) {
    const host = hostFor(request.nextUrl.searchParams.get('url') || '');
    if (!host) return NextResponse.json({ error: 'Paramètre url manquant ou invalide' }, { status: 400, headers: cors });
    const site = await readSite(host);
    if (!site) return NextResponse.json({ error: 'Aucune analyse pour ce site' }, { status: 404, headers: cors });
    return NextResponse.json(site, { headers: { ...cors, 'Cache-Control': site.status === 'running' ? 'no-store' : 'public, max-age=300' } });
}
