// Bilan de l'extension Chrome CarbWeb : lecture des statistiques placées après le « # » de l'adresse.
// Le navigateur n'envoie jamais cette partie au serveur : tout est décodé et calculé dans la page.
// Format écrit par carbweb-chrome/src/export.js : « b1. » + base64url(deflate-raw(JSON)).

export const SERVICE_IDS = ['chatgpt', 'claude', 'gemini', 'mistral', 'perplexity', 'copilot', 'google'] as const;
export type ServiceId = (typeof SERVICE_IDS)[number];

export interface Bucket { n: number; tokens: number; whMin: number; whMax: number; gMin: number; gMax: number; guessed: number }
export interface RecentItem { t: number; service: ServiceId; model: string; modelDetected: boolean; tokens: number; gMin: number; gMax: number; whMin: number; whMax: number }
export interface ExtensionReport {
    at: Date;
    since: string | null;
    total: Partial<Record<ServiceId, Bucket>>;
    days: Record<string, Partial<Record<ServiceId, Bucket>>>;
    recent: RecentItem[];
    avoided: { total: number; days: Record<string, number> };
    /** Pages web visitées, si la mesure des pages est activée dans l'extension. */
    web: WebReport | null;
}
export interface WebSite { host: string; pages: number; bytes: number }
export interface WebReport { since: string | null; pages: number; bytes: number; days: Record<string, { pages: number; bytes: number }>; sites: WebSite[] }

const MAX_DAYS = 400;
const MAX_RECENT = 50;
const MAX_SITES = 100;
const MAX_ENCODED = 2_000_000;

const isService = (s: unknown): s is ServiceId => typeof s === 'string' && (SERVICE_IDS as readonly string[]).includes(s);
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);
const isDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);

export const emptyBucket = (): Bucket => ({ n: 0, tokens: 0, whMin: 0, whMax: 0, gMin: 0, gMax: 0, guessed: 0 });

function bucket(v: unknown): Bucket | null {
    if (!Array.isArray(v) || v.length < 7) return null;
    const [n, tokens, whMin, whMax, gMin, gMax, guessed] = v.map(num);
    return { n, tokens, whMin, whMax, gMin, gMax, guessed };
}

function services(v: unknown): Partial<Record<ServiceId, Bucket>> {
    const out: Partial<Record<ServiceId, Bucket>> = {};
    if (!v || typeof v !== 'object') return out;
    for (const [k, b] of Object.entries(v)) {
        const parsed = bucket(b);
        if (isService(k) && parsed) out[k] = parsed;
    }
    return out;
}

function fromBase64url(s: string): Uint8Array {
    const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4);
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
}

// Empreinte des pages web, comme l'extension (carbweb-chrome/src/pages.js) : Sustainable Web Design v4, moyenne
// mondiale, 0,300 kWh par Go x 494 g CO2/kWh. L'hébergement vert n'est pas vérifié.
export const WEB_G_PER_BYTE = (0.3 * 494) / 1e9;
const WEB_GRADES: [string, number][] = [['A+', 0.04], ['A', 0.079], ['B', 0.145], ['C', 0.209], ['D', 0.278], ['E', 0.359]];
export const webGrams = (bytes: number) => bytes * WEB_G_PER_BYTE;
/** Note A+ à F d'une page, d'après ses grammes de CO2 (seuils Sustainable Web Design v4). */
export function webGrade(grams: number): string {
    for (const [g, max] of WEB_GRADES) if (grams <= max) return g;
    return 'F';
}

// Domaine seul (lettres, chiffres, points, tirets), comme l'enregistre l'extension.
const isHost = (h: unknown): h is string => typeof h === 'string' && h.length <= 253 && /^[a-z0-9.-]+$/i.test(h) && h.includes('.');

function parseWeb(v: unknown): WebReport | null {
    if (!v || typeof v !== 'object') return null;
    const w = v as Record<string, unknown>;
    const total = Array.isArray(w.total) ? w.total.map(num) : [0, 0];
    if (!total[0]) return null;
    const days: WebReport['days'] = {};
    if (w.days && typeof w.days === 'object') {
        for (const [d, x] of Object.entries(w.days)) if (isDay(d) && Array.isArray(x)) days[d] = { pages: num(x[0]), bytes: num(x[1]) };
    }
    const sites: WebSite[] = [];
    if (Array.isArray(w.sites)) {
        for (const x of w.sites.slice(0, MAX_SITES)) if (Array.isArray(x) && isHost(x[0])) sites.push({ host: x[0].toLowerCase(), pages: num(x[1]), bytes: num(x[2]) });
    }
    sites.sort((a, b) => b.bytes - a.bytes);
    return { since: typeof w.since === 'string' && isDay(w.since) ? w.since : null, pages: total[0], bytes: total[1] || 0, days, sites };
}

/** Valide et normalise les données décodées : tout ce qui n'est pas attendu est ignoré. */
export function parseReport(raw: unknown): ExtensionReport | null {
    if (!raw || typeof raw !== 'object') return null;
    const r = raw as Record<string, unknown>;
    if (r.v !== 1) return null;
    const at = new Date(typeof r.at === 'string' ? r.at : NaN);
    if (Number.isNaN(at.getTime())) return null;

    const days: ExtensionReport['days'] = {};
    if (r.days && typeof r.days === 'object') {
        for (const [d, v] of Object.entries(r.days).filter(([d]) => isDay(d)).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, MAX_DAYS)) days[d] = services(v);
    }

    const recent: RecentItem[] = [];
    if (Array.isArray(r.recent)) {
        for (const x of r.recent.slice(0, MAX_RECENT)) {
            if (!Array.isArray(x) || !isService(x[1])) continue;
            recent.push({
                t: num(x[0]), service: x[1], model: typeof x[2] === 'string' ? x[2].slice(0, 40) : 'unknown', modelDetected: x[3] === 1,
                tokens: num(x[4]), gMin: num(x[5]), gMax: num(x[6]), whMin: num(x[7]), whMax: num(x[8]),
            });
        }
    }

    const a = (r.avoided && typeof r.avoided === 'object' ? r.avoided : {}) as Record<string, unknown>;
    const avoidedDays: Record<string, number> = {};
    if (a.days && typeof a.days === 'object') for (const [d, n] of Object.entries(a.days)) if (isDay(d)) avoidedDays[d] = num(n);

    return {
        at,
        since: typeof r.since === 'string' && isDay(r.since) ? r.since : null,
        total: services(r.total),
        days,
        recent,
        avoided: { total: num(a.total), days: avoidedDays },
        web: parseWeb(r.web),
    };
}

/** Décode le fragment d'adresse (« #b1.... »). Retourne null s'il est absent, une erreur s'il est abîmé. */
export async function decodeFragment(hash: string): Promise<ExtensionReport | null | 'invalid'> {
    const m = hash.match(/^#?b1\.([A-Za-z0-9_-]+)$/);
    if (!m) return hash.replace(/^#/, '') ? 'invalid' : null;
    if (m[1].length > MAX_ENCODED) return 'invalid';
    try {
        const stream = new Blob([fromBase64url(m[1]) as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        const text = await new Response(stream).text();
        return parseReport(JSON.parse(text)) || 'invalid';
    } catch {
        return 'invalid';
    }
}

export function addInto(a: Bucket, b: Bucket): Bucket {
    a.n += b.n; a.tokens += b.tokens; a.whMin += b.whMin; a.whMax += b.whMax; a.gMin += b.gMin; a.gMax += b.gMax; a.guessed += b.guessed;
    return a;
}

export const mid = (b: { gMin: number; gMax: number }) => (b.gMin + b.gMax) / 2;
export const midWh = (b: { whMin: number; whMax: number }) => (b.whMin + b.whMax) / 2;

/** Total de toutes les réponses. */
export function sumTotal(report: ExtensionReport): Bucket {
    return Object.values(report.total).reduce<Bucket>((acc, b) => addInto(acc, b!), emptyBucket());
}

/** Somme de chaque jour, du plus ancien au plus récent, sur les `n` derniers jours précédant l'export. */
export function dailySeries(report: ExtensionReport, n: number): { day: string; g: number; responses: number }[] {
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
        const d = new Date(report.at);
        d.setDate(d.getDate() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const day = report.days[key] || {};
        const b = Object.values(day).reduce<Bucket>((acc, x) => addInto(acc, x!), emptyBucket());
        out.push({ day: key, g: mid(b), responses: b.n });
    }
    return out;
}
