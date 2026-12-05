import 'server-only';
import { promises as fs } from 'fs';
import path from 'path';
import type { StoredReport, SiteReport, Strategy } from './types';

// Journal de toutes les analyses demandées (une ligne JSON par demande), pour le suivi dans /admin.
// Un fichier par mois dans CARBWEB_DATA_DIR/events. Aucune adresse IP ni donnée personnelle n'est enregistrée.
const DATA_DIR = process.env.CARBWEB_DATA_DIR || path.join(process.cwd(), 'data');
const EVENTS_DIR = path.join(DATA_DIR, 'events');

export type AnalysisOutcome = 'done' | 'cached' | 'reused' | 'started' | 'error' | 'rate_limited' | 'invalid';

export interface AnalysisEvent {
    at: string;
    kind: 'page' | 'site';
    /** Adresse demandée (page) ou domaine (site). */
    target: string;
    /** Identifiant du rapport public : slug de page ou domaine. */
    report?: string;
    strategy?: Strategy;
    outcome: AnalysisOutcome;
    grade?: string;
    co2?: number;
    bytes?: number;
    pages?: number;
    durationMs?: number;
    error?: string;
    /** Domaine de la page qui a lancé l'analyse (carbweb.ch, un site avec le widget, ou vide pour un appel direct). */
    source?: string;
    /** Reconstitué depuis les rapports enregistrés avant la mise en place du journal. */
    historical?: boolean;
}

/** Domaine d'origine de la requête, d'après Origin ou Referer. */
export function sourceOf(headers: Headers): string | undefined {
    const raw = headers.get('origin') || headers.get('referer');
    if (!raw) return undefined;
    try {
        return new URL(raw).hostname.replace(/^www\./, '');
    } catch {
        return undefined;
    }
}

/** Ajoute une ligne au journal. N'interrompt jamais l'analyse en cas d'échec d'écriture. */
export async function logAnalysis(event: Omit<AnalysisEvent, 'at'> & { at?: string }): Promise<void> {
    const entry: AnalysisEvent = { at: new Date().toISOString(), ...event };
    if (entry.error) entry.error = entry.error.slice(0, 300);
    try {
        await fs.mkdir(EVENTS_DIR, { recursive: true });
        await fs.appendFile(path.join(EVENTS_DIR, `analyses-${entry.at.slice(0, 7)}.jsonl`), `${JSON.stringify(entry)}\n`);
    } catch (e) {
        console.error('Journal des analyses : écriture impossible', e);
    }
}

async function readJson<T>(file: string): Promise<T | null> {
    try {
        return JSON.parse(await fs.readFile(file, 'utf8')) as T;
    } catch {
        return null;
    }
}

async function listFiles(dir: string, ext: string): Promise<string[]> {
    try {
        return (await fs.readdir(dir)).filter((f) => f.endsWith(ext)).map((f) => path.join(dir, f));
    } catch {
        return [];
    }
}

/** Analyses réussies déjà enregistrées dans les rapports, antérieures au journal. */
async function historicalEvents(before: number): Promise<AnalysisEvent[]> {
    const events: AnalysisEvent[] = [];
    for (const file of await listFiles(path.join(DATA_DIR, 'reports'), '.json')) {
        const report = await readJson<StoredReport>(file);
        if (!report?.history) continue;
        for (const h of report.history) {
            if (new Date(h.date).getTime() >= before) continue;
            events.push({
                at: h.date, kind: 'page', target: report.url, report: report.slug, strategy: h.strategy,
                outcome: 'done', grade: h.grade, co2: h.co2PerVisit, bytes: h.totalBytes, historical: true,
            });
        }
    }
    for (const file of await listFiles(path.join(DATA_DIR, 'sites'), '.json')) {
        const site = await readJson<SiteReport>(file);
        if (!site?.startedAt || new Date(site.startedAt).getTime() >= before) continue;
        events.push({
            at: site.startedAt, kind: 'site', target: site.host, report: site.host,
            outcome: site.status === 'done' ? 'done' : site.status === 'error' ? 'error' : 'started',
            grade: site.summary?.grade, co2: site.summary?.avgCo2, bytes: site.summary?.avgBytes, pages: site.summary?.pagesMeasured,
            error: site.error, historical: true,
        });
    }
    return events;
}

/** Toutes les analyses, de la plus récente à la plus ancienne. */
export async function readAnalyses(): Promise<AnalysisEvent[]> {
    const logged: AnalysisEvent[] = [];
    for (const file of (await listFiles(EVENTS_DIR, '.jsonl')).sort()) {
        const text = await fs.readFile(file, 'utf8').catch(() => '');
        for (const line of text.split('\n')) {
            if (!line.trim()) continue;
            try {
                logged.push(JSON.parse(line) as AnalysisEvent);
            } catch {
                // ligne tronquée (arrêt pendant l'écriture) : ignorée
            }
        }
    }
    const firstLogged = logged.reduce((min, e) => Math.min(min, new Date(e.at).getTime()), Date.now());
    const all = [...logged, ...(await historicalEvents(firstLogged))];
    return all.sort((a, b) => b.at.localeCompare(a.at));
}
