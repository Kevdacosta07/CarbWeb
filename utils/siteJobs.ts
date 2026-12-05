// Analyse d'un site entier en arrière-plan : choix des pages, mesure de chacune, moyenne.
import { analyzeWebsite, co2For, gradeFor } from './CarbonCalculator';
import { freshResult, saveResult, slugFor } from './reportStore';
import { discoverPages } from './siteCrawler';
import { readSite, writeSite } from './siteStore';
import type { CarbonAnalysisResult, SharedFix, SiteReport, SiteSummary } from './types';
import { logAnalysis } from './analysisLog';

export const MAX_PAGES = 15;
const PAGE_REUSE_MS = 24 * 60 * 60 * 1000; // une page mesurée depuis moins de 24 h n'est pas remesurée
const PER_SITE_CONCURRENCY = 2;
const GLOBAL_CONCURRENCY = 4; // appels PageSpeed simultanés pour tout le serveur

const running = new Set<string>();

// Sémaphore global pour PageSpeed Insights
let active = 0;
const waiting: (() => void)[] = [];
async function withSlot<T>(fn: () => Promise<T>): Promise<T> {
    if (active >= GLOBAL_CONCURRENCY) await new Promise<void>((resolve) => waiting.push(resolve));
    active++;
    try {
        return await fn();
    } finally {
        active--;
        waiting.shift()?.();
    }
}

export function isRunning(host: string): boolean {
    return running.has(host);
}

const mean = (values: number[]) => values.reduce((s, v) => s + v, 0) / values.length;
const round = (n: number, d = 3) => Math.round(n * 10 ** d) / 10 ** d;
function median(values: number[]): number {
    const s = [...values].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function summarize(results: CarbonAnalysisResult[], green: boolean): SiteSummary {
    const avgBytes = mean(results.map((r) => r.totalBytes));
    const byCo2 = [...results].sort((a, b) => a.co2PerVisit - b.co2PerVisit);
    const pick = (r: CarbonAnalysisResult) => ({ url: r.url, slug: slugFor(r.url) || r.url, co2PerVisit: r.co2PerVisit, totalBytes: r.totalBytes });

    const potentialBytes = mean(results.map((r) => r.potential?.totalBytes ?? r.totalBytes));
    const hasPotential = results.some((r) => r.potential);

    const shared = new Map<string, SharedFix>();
    for (const r of results) {
        const seen = new Set<string>();
        for (const o of r.opportunities) {
            for (const item of o.items) {
                if (seen.has(item.url)) continue;
                seen.add(item.url);
                const prev = shared.get(item.url);
                if (prev) {
                    prev.pages++;
                    prev.wastedBytes = Math.max(prev.wastedBytes, item.wastedBytes);
                } else {
                    shared.set(item.url, { url: item.url, kind: o.id, pages: 1, wastedBytes: item.wastedBytes });
                }
            }
        }
    }
    const sharedFixes = [...shared.values()]
        .filter((f) => f.pages >= 2 && f.wastedBytes >= 5_000)
        .sort((a, b) => b.pages * b.wastedBytes - a.pages * a.wastedBytes)
        .slice(0, 8);

    return {
        pagesMeasured: results.length,
        avgBytes: Math.round(avgBytes),
        avgCo2: co2For(avgBytes, green),
        medianCo2: round(median(results.map((r) => r.co2PerVisit))),
        grade: gradeFor(avgBytes, green),
        avgCo2Swiss: round(mean(results.map((r) => r.co2PerVisitSwiss))),
        heaviest: pick(byCo2[byCo2.length - 1]),
        lightest: pick(byCo2[0]),
        potentialAvgCo2: hasPotential ? co2For(potentialBytes, green) : null,
        potentialGrade: hasPotential ? gradeFor(potentialBytes, green) : null,
        sharedFixes,
    };
}

/** Lance l'analyse si elle ne tourne pas déjà. Retourne immédiatement l'état initial. */
export async function startSiteAnalysis(host: string, source?: string): Promise<SiteReport> {
    const existing = await readSite(host);
    if (running.has(host) && existing) return existing;
    running.add(host);

    const site: SiteReport = {
        host,
        home: `https://${host}/`,
        status: 'running',
        source: 'accueil',
        startedAt: new Date().toISOString(),
        pages: [],
        // On garde l'ancien résumé visible pendant la nouvelle analyse
        summary: existing?.summary,
    };
    await writeSite(site);
    void run(site, source).finally(() => running.delete(host));
    return site;
}

async function run(site: SiteReport, source?: string): Promise<void> {
    let writes = Promise.resolve();
    const save = () => (writes = writes.then(() => writeSite(site)).catch(() => undefined));

    try {
        const found = await discoverPages(site.host, MAX_PAGES);
        site.home = found.home;
        site.source = found.source;
        site.pages = found.pages.map((url) => ({ url, slug: slugFor(url) || url, status: 'pending' }));
        await save();

        const results: CarbonAnalysisResult[] = [];
        let next = 0;
        const worker = async () => {
            while (next < site.pages.length) {
                const page = site.pages[next++];
                page.status = 'running';
                await save();
                try {
                    const result = (await freshResult(page.slug, 'mobile', PAGE_REUSE_MS))
                        ?? (await withSlot(() => analyzeWebsite(page.url, 'mobile')));
                    if (result.analyzedAt && Date.now() - new Date(result.analyzedAt).getTime() < 60_000) {
                        await saveResult(page.slug, result);
                    }
                    results.push(result);
                    Object.assign(page, { status: 'done', totalBytes: result.totalBytes, co2PerVisit: result.co2PerVisit, grade: result.grade });
                    site.isGreenHosted = result.isGreenHosted;
                    site.hostedBy = result.hostedBy;
                } catch (e) {
                    page.status = 'error';
                    page.error = e instanceof Error ? e.message.slice(0, 200) : 'Erreur';
                }
                await save();
            }
        };
        await Promise.all(Array.from({ length: PER_SITE_CONCURRENCY }, worker));

        if (results.length === 0 || (results.length < 3 && site.pages.length >= 3)) {
            throw new Error('Trop peu de pages ont pu être mesurées pour calculer une moyenne.');
        }
        site.summary = summarize(results, site.isGreenHosted ?? false);
        site.status = 'done';
        site.error = undefined;
    } catch (e) {
        site.status = 'error';
        site.error = e instanceof Error ? e.message : 'Erreur';
    }
    site.finishedAt = new Date().toISOString();
    await save();
    await writes;
    // Une seule ligne par analyse de site, écrite à la fin avec le résultat.
    await logAnalysis({
        at: site.startedAt, kind: 'site', target: site.host, report: site.host, outcome: site.status === 'done' ? 'done' : 'error',
        grade: site.summary?.grade, co2: site.summary?.avgCo2, bytes: site.summary?.avgBytes, pages: site.summary?.pagesMeasured,
        error: site.status === 'error' ? site.error : undefined,
        durationMs: new Date(site.finishedAt).getTime() - new Date(site.startedAt).getTime(), source,
    });
}
