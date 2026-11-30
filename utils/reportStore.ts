import { promises as fs } from 'fs';
import path from 'path';
import type { CarbonAnalysisResult, StoredReport, Strategy } from './types';

// Un fichier JSON par page analysée, dans CARBWEB_DATA_DIR (volume Docker /app/data en production).
const DATA_DIR = process.env.CARBWEB_DATA_DIR || path.join(process.cwd(), 'data');
const REPORTS_DIR = path.join(DATA_DIR, 'reports');
const MAX_HISTORY = 60;

/**
 * Identifiant lisible d'une page : domaine sans « www. » + chemin, sans slash final ni paramètres.
 * https://www.exemple.ch/ → exemple.ch ; https://exemple.ch/blog/ → exemple.ch/blog
 */
export function slugFor(input: string): string | null {
    try {
        const url = new URL(input.startsWith('http') ? input : `https://${input}`);
        const host = url.hostname.toLowerCase().replace(/^www\./, '');
        if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) return null;
        const pathname = decodeURIComponent(url.pathname).replace(/\/+$/, '').toLowerCase();
        const slug = host + pathname;
        return slug.length <= 200 ? slug : null;
    } catch {
        return null;
    }
}

function fileFor(slug: string): string {
    return path.join(REPORTS_DIR, `${encodeURIComponent(slug)}.json`);
}

// Écarte les mesures faites sur une page d'erreur ou de blocage (enregistrées avant la détection).
function isBlockedResult(result: CarbonAnalysisResult | undefined): boolean {
    return !!result && result.largestResources.some((r) => r.url.includes('/cdn-cgi/'))
        && result.largestResources.some((r) => /cf\.errors|cf-no-screenshot|challenge-platform/.test(r.url));
}

export async function readReport(slug: string): Promise<StoredReport | null> {
    try {
        const report = JSON.parse(await fs.readFile(fileFor(slug), 'utf8')) as StoredReport;
        for (const strategy of ['mobile', 'desktop'] as Strategy[]) {
            const result = report.latest[strategy];
            if (result && isBlockedResult(result)) {
                report.history = report.history.filter((h) => h.date !== result.analyzedAt);
                delete report.latest[strategy];
            }
        }
        if (!report.latest.mobile && !report.latest.desktop) return null;
        return report;
    } catch {
        return null;
    }
}

export async function saveResult(slug: string, result: CarbonAnalysisResult): Promise<StoredReport> {
    const existing = await readReport(slug);
    const report: StoredReport = existing ?? { slug, url: result.url, updatedAt: result.analyzedAt, latest: {}, history: [] };
    report.url = result.url;
    report.updatedAt = result.analyzedAt;
    report.latest[result.strategy] = result;
    report.history = [
        { date: result.analyzedAt, strategy: result.strategy, totalBytes: result.totalBytes, co2PerVisit: result.co2PerVisit, grade: result.grade },
        ...report.history,
    ].slice(0, MAX_HISTORY);

    await fs.mkdir(REPORTS_DIR, { recursive: true });
    const target = fileFor(slug);
    const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(report));
    await fs.rename(tmp, target);
    return report;
}

/** Dernier résultat d'une stratégie s'il a moins de maxAgeMs. */
export async function freshResult(slug: string, strategy: Strategy, maxAgeMs: number): Promise<CarbonAnalysisResult | null> {
    const result = (await readReport(slug))?.latest[strategy];
    if (!result) return null;
    return Date.now() - new Date(result.analyzedAt).getTime() < maxAgeMs ? result : null;
}

/** Slug depuis les segments d'URL d'une route catch-all (/rapport/[...slug], /badge/[...slug]). */
export function slugFromSegments(segments: string[]): string {
    return segments.map((s) => decodeURIComponent(s)).join('/').toLowerCase();
}
