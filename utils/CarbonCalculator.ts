// Moteur d'analyse de CarbWeb. Utilisé côté serveur uniquement (route /api/analyze et script du baromètre) :
// il lit la clé PageSpeed dans PAGESPEED_API_KEY. Ne jamais l'importer depuis un composant client.
import { co2 } from '@tgwf/co2';
import { measureBelowFold } from './fullPage';
import type { CarbonAnalysisResult, Opportunity, OpportunityId, OpportunityItem, Strategy } from './types';

const swd = new co2({ model: 'swd', version: 4 });
const swdRated = new co2({ model: 'swd', version: 4, rating: true });
const SWISS_GRID = { gridIntensity: { device: { country: 'CHE' }, dataCenter: { country: 'CHE' }, network: { country: 'CHE' } } };

// Poids médian d'une page mobile : 2 311 Ko (HTTP Archive, Web Almanac 2024).
export const WEB_MEDIAN_BYTES = 2_300_000;

const round = (n: number, d = 3) => Math.round(n * 10 ** d) / 10 ** d;

export function co2For(bytes: number, green: boolean): number {
    return round(swd.perByte(bytes, green));
}

export function co2SwissFor(bytes: number, green: boolean): number {
    return round(swd.perByteTrace(bytes, green, SWISS_GRID).co2 as number);
}

export function gradeFor(bytes: number, green: boolean): string {
    return (swdRated.perByte(bytes, green) as unknown as { rating: string }).rating;
}

export const MEDIAN_CO2 = co2For(WEB_MEDIAN_BYTES, false);

// ---------------------------------------------------------------------------
// Lecture du rapport Lighthouse (PageSpeed Insights v5, Lighthouse 12 ou 13)
// ---------------------------------------------------------------------------

/* eslint-disable @typescript-eslint/no-explicit-any */
type Audits = Record<string, { score?: number | null; numericValue?: number; details?: any }>;

function tableItems(audits: Audits, id: string): any[] {
    const items = audits[id]?.details?.items;
    return Array.isArray(items) ? items : [];
}

const OPPORTUNITY_SOURCES: Record<OpportunityId, string[]> = {
    // Lighthouse 13 : image-delivery-insight. Lighthouse 12 : anciens audits d'images.
    images: ['image-delivery-insight', 'uses-optimized-images', 'modern-image-formats', 'uses-responsive-images', 'offscreen-images'],
    javascript: ['unused-javascript', 'unminified-javascript', 'legacy-javascript-insight', 'legacy-javascript', 'duplicated-javascript-insight', 'duplicated-javascript'],
    css: ['unused-css-rules', 'unminified-css'],
    fonts: [],
};

const OPPORTUNITY_TEXT: Record<OpportunityId, { title: string; advice: string }> = {
    images: {
        title: 'Images à optimiser',
        advice: 'Convertir ces images en WebP ou AVIF, les redimensionner à leur taille d’affichage et charger plus tard celles qui sont hors de l’écran.',
    },
    javascript: {
        title: 'JavaScript inutilisé ou en double',
        advice: 'Retirer le code non utilisé sur cette page, ne charger les scripts que là où ils servent et éviter les versions dupliquées des mêmes bibliothèques.',
    },
    css: {
        title: 'CSS inutilisé',
        advice: 'Supprimer les règles CSS qui ne servent pas sur cette page et minifier les feuilles de style.',
    },
    fonts: { title: 'Polices', advice: '' },
};

function transferSizes(audits: Audits): Map<string, number> {
    const map = new Map<string, number>();
    for (const r of tableItems(audits, 'network-requests')) {
        if (r?.url) map.set(r.url, (map.get(r.url) || 0) + (r.transferSize || 0));
    }
    return map;
}

function collectOpportunities(audits: Audits, transfer: Map<string, number>, green: boolean): { list: Opportunity[]; savings: number } {
    // Économie retenue par URL : le maximum annoncé par les audits d'une même famille,
    // puis la somme des familles, plafonnée au poids réellement transféré de la ressource.
    const perUrl = new Map<string, number>();
    const list: Opportunity[] = [];

    for (const id of Object.keys(OPPORTUNITY_SOURCES) as OpportunityId[]) {
        const best = new Map<string, OpportunityItem>();
        for (const auditId of OPPORTUNITY_SOURCES[id]) {
            for (const item of tableItems(audits, auditId)) {
                const url: string | undefined = typeof item.url === 'string' ? item.url : item.subItems?.items?.[0]?.url;
                const wasted = Number(item.wastedBytes) || 0;
                if (!url || wasted <= 0) continue;
                const prev = best.get(url);
                if (!prev || wasted > prev.wastedBytes) {
                    best.set(url, { url, totalBytes: Number(item.totalBytes) || transfer.get(url) || 0, wastedBytes: wasted });
                }
            }
        }
        if (!best.size) continue;

        let savingsBytes = 0;
        for (const item of best.values()) {
            const cap = transfer.get(item.url) ?? item.totalBytes;
            const already = perUrl.get(item.url) || 0;
            const usable = Math.max(0, Math.min(item.wastedBytes, (cap || item.wastedBytes) - already));
            perUrl.set(item.url, already + usable);
            savingsBytes += usable;
        }
        if (savingsBytes < 2048) continue; // moins de 2 Ko : pas la peine de l'afficher

        const items = [...best.values()].sort((a, b) => b.wastedBytes - a.wastedBytes).slice(0, 6);
        list.push({
            id,
            ...OPPORTUNITY_TEXT[id],
            savingsBytes,
            savingsCo2: round(swd.perByte(savingsBytes, green), 4),
            items,
        });
    }

    list.sort((a, b) => b.savingsBytes - a.savingsBytes);
    const savings = [...perUrl.values()].reduce((s, v) => s + v, 0);
    return { list, savings };
}

function thirdParties(audits: Audits): { entity: string; transferSize: number }[] {
    const items = tableItems(audits, 'third-parties-insight').length
        ? tableItems(audits, 'third-parties-insight')
        : tableItems(audits, 'third-party-summary');
    return items
        .map((i) => ({
            entity: typeof i.entity === 'string' ? i.entity : i.entity?.text || i.entity?.name || 'Inconnu',
            transferSize: Number(i.transferSize) || 0,
        }))
        .filter((i) => i.transferSize > 0)
        .sort((a, b) => b.transferSize - a.transferSize)
        .slice(0, 6);
}

function breakdownFrom(audits: Audits) {
    const breakdown = { html: 0, css: 0, js: 0, images: 0, fonts: 0, other: 0 };
    let total = 0;
    for (const item of tableItems(audits, 'resource-summary')) {
        const type = String(item.resourceType || '').toLowerCase();
        const size = Number(item.transferSize) || 0;
        if (type === 'total') { total = size; continue; }
        if (type === 'third-party') continue;
        if (type === 'document') breakdown.html += size;
        else if (type === 'stylesheet') breakdown.css += size;
        else if (type === 'script') breakdown.js += size;
        else if (type === 'image') breakdown.images += size;
        else if (type === 'font') breakdown.fonts += size;
        else breakdown.other += size;
    }
    return { breakdown, total };
}

function environmentalScore(performance: number, totalBytes: number, co2PerVisit: number, green: boolean): number {
    let score = (performance / 100) * 40;
    const mb = totalBytes / 1_000_000;
    if (mb <= 1) score += 30;
    else if (mb <= 2) score += 25;
    else if (mb <= 3) score += 20;
    else if (mb <= 5) score += 15;
    else score += 10;
    // Seuils alignés sur la note Sustainable Web Design v4 (g CO₂ par visite)
    if (co2PerVisit <= 0.079) score += 20;
    else if (co2PerVisit <= 0.145) score += 16;
    else if (co2PerVisit <= 0.209) score += 12;
    else if (co2PerVisit <= 0.278) score += 8;
    else if (co2PerVisit <= 0.359) score += 5;
    else score += 2;
    if (green) score += 10;
    return Math.round(score);
}

// ---------------------------------------------------------------------------
// Appels externes
// ---------------------------------------------------------------------------

async function runPageSpeed(url: string, strategy: Strategy): Promise<any> {
    const apiKey = process.env.PAGESPEED_API_KEY;
    if (!apiKey) throw new Error('Clé API PageSpeed Insights manquante');
    const api = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(url)}&key=${apiKey}&category=performance&strategy=${strategy}&locale=fr`;
    const response = await fetch(api, { signal: AbortSignal.timeout(90_000) });
    if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(`Erreur API PageSpeed (${response.status}): ${data?.error?.message || 'Service indisponible'}`);
    }
    const data = await response.json();
    if (!data?.lighthouseResult?.audits) throw new Error('Réponse PageSpeed incomplète');
    return data.lighthouseResult;
}

async function checkGreenHosting(url: string): Promise<{ green: boolean; hostedBy?: string }> {
    try {
        const domain = new URL(url).hostname;
        const response = await fetch(`https://api.thegreenwebfoundation.org/api/v3/greencheck/${encodeURIComponent(domain)}`, {
            signal: AbortSignal.timeout(15_000),
        });
        if (!response.ok) return { green: false };
        const data = await response.json();
        return { green: Boolean(data.green), hostedBy: data.hosted_by || undefined };
    } catch {
        return { green: false };
    }
}

// Certains sites (Cloudflare, pare-feu applicatifs) renvoient à Google une page d'erreur ou de vérification
// au lieu du vrai contenu. Mesurer cette page donnerait un résultat faux : on refuse l'analyse.
const BLOCK_MARKERS = ['/cdn-cgi/styles/cf.errors.css', '/cdn-cgi/challenge-platform/', '/cdn-cgi/images/cf-no-screenshot-error'];

export function isBlockedPage(urls: string[], documentStatus?: number): boolean {
    if (documentStatus && documentStatus >= 400) return true;
    return urls.some((u) => BLOCK_MARKERS.some((m) => u.includes(m)));
}

function assertRealPage(audits: Audits): void {
    const requests = tableItems(audits, 'network-requests');
    const doc = requests.find((r) => String(r.resourceType).toLowerCase() === 'document');
    if (isBlockedPage(requests.map((r) => String(r.url || '')), Number(doc?.statusCode) || undefined)) {
        throw new Error('Le site a bloqué le robot de Google ou renvoyé une page d’erreur : la vraie page n’a pas pu être mesurée.');
    }
}

// ---------------------------------------------------------------------------
// Analyse complète
// ---------------------------------------------------------------------------

export async function analyzeWebsite(url: string, strategy: Strategy = 'mobile'): Promise<CarbonAnalysisResult> {
    // Pendant que Google mesure le premier écran, le Chrome de CarbWeb fait défiler la page (voir utils/fullPage.ts).
    const [lhr, hosting, below] = await Promise.all([
        runPageSpeed(url, strategy),
        checkGreenHosting(url),
        measureBelowFold(url, strategy).catch(() => null),
    ]);
    const audits: Audits = lhr.audits;

    assertRealPage(audits);
    const transfer = transferSizes(audits);
    const { breakdown, total } = breakdownFrom(audits);
    const firstScreenBytes = total || [...transfer.values()].reduce((s, v) => s + v, 0);
    if (below) {
        breakdown.images += below.images;
        breakdown.js += below.scripts;
        breakdown.other += below.media + below.other;
    }
    const totalBytes = firstScreenBytes + (below?.bytes || 0);
    const green = hosting.green;

    const co2PerVisit = co2For(totalBytes, green);
    const performance = Math.round((lhr.categories?.performance?.score || 0) * 100);
    const { list, savings } = collectOpportunities(audits, transfer, green);

    const potentialBytes = Math.max(0, totalBytes - savings);
    const potential = savings >= 10_000
        ? { savingsBytes: savings, totalBytes: potentialBytes, co2PerVisit: co2For(potentialBytes, green), grade: gradeFor(potentialBytes, green) }
        : null;

    const largestResources = [
        ...tableItems(audits, 'total-byte-weight').map((i) => ({ url: String(i.url), transferSize: Number(i.totalBytes) || 0 })),
        ...(below?.resources || []).map((r) => ({ url: r.url, transferSize: r.bytes })),
    ]
        .filter((i) => i.transferSize > 0)
        .sort((a, b) => b.transferSize - a.transferSize)
        .slice(0, 6);

    return {
        url: lhr.finalDisplayedUrl || lhr.finalUrl || url,
        strategy,
        analyzedAt: new Date().toISOString(),
        lighthouseVersion: lhr.lighthouseVersion,
        totalBytes,
        requests: tableItems(audits, 'network-requests').length + (below?.requests || 0),
        belowFold: below ? { bytes: below.bytes, requests: below.requests } : undefined,
        screen: below?.screen ? { luminance: below.screen.luminance, lightShare: below.screen.lightShare, darkShare: below.screen.darkShare } : undefined,
        breakdown,
        co2PerVisit,
        co2PerVisitSwiss: co2SwissFor(totalBytes, green),
        grade: gradeFor(totalBytes, green),
        score: environmentalScore(performance, totalBytes, co2PerVisit, green),
        isGreenHosted: green,
        hostedBy: hosting.hostedBy,
        performance,
        performanceMetrics: {
            fcp: audits['first-contentful-paint']?.numericValue || 0,
            lcp: audits['largest-contentful-paint']?.numericValue || 0,
            cls: audits['cumulative-layout-shift']?.numericValue || 0,
            tbt: audits['total-blocking-time']?.numericValue || 0,
            speedIndex: audits['speed-index']?.numericValue,
        },
        opportunities: list,
        potential,
        thirdParties: thirdParties(audits),
        largestResources,
        medianCo2: MEDIAN_CO2,
    };
}
