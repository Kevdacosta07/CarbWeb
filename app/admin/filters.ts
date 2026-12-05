import type { AnalysisEvent, AnalysisOutcome } from '@/utils/analysisLog';

// Filtres de la liste /admin, partagés avec l'export CSV.
export type Search = { q?: string; type?: string; outcome?: string; period?: string; page?: string };

export const PER_PAGE = 100;

export const OUTCOMES: Record<AnalysisOutcome, { label: string; className: string }> = {
    done: { label: 'Mesurée', className: 'bg-emerald-50 text-emerald-800' },
    cached: { label: 'Résultat récent', className: 'bg-sky-50 text-sky-800' },
    reused: { label: 'Site déjà mesuré', className: 'bg-sky-50 text-sky-800' },
    started: { label: 'En cours', className: 'bg-amber-50 text-amber-800' },
    error: { label: 'Erreur', className: 'bg-red-50 text-red-700' },
    rate_limited: { label: 'Limite atteinte', className: 'bg-orange-50 text-orange-800' },
    invalid: { label: 'Adresse invalide', className: 'bg-stone-100 text-stone-600' },
};

export const PERIODS: Record<string, { label: string; days: number | null }> = {
    '1': { label: '24 h', days: 1 },
    '7': { label: '7 jours', days: 7 },
    '30': { label: '30 jours', days: 30 },
    all: { label: 'Tout', days: null },
};

export function reportHref(e: AnalysisEvent): string | null {
    if (!e.report) return null;
    return e.kind === 'site' ? `/rapport/site/${e.report}` : `/rapport/${e.report}`;
}

export function filterEvents(events: AnalysisEvent[], s: Search): AnalysisEvent[] {
    const days = PERIODS[s.period || '30']?.days ?? null;
    const since = days ? Date.now() - days * 86_400_000 : 0;
    const q = s.q?.trim().toLowerCase();
    return events.filter((e) =>
        new Date(e.at).getTime() >= since
        && (!s.type || e.kind === s.type)
        && (!s.outcome || e.outcome === s.outcome)
        && (!q || e.target.toLowerCase().includes(q) || e.source?.includes(q)));
}

