// Carte des 26 cantons colorés selon la note de leur page d'accueil au dernier baromètre.
// Rendue côté serveur à partir de content/barometre.json : une nouvelle édition du baromètre la met à jour.
import { formatBytes, formatGrams, GRADE_TEXT_COLORS } from '@/utils/format';
import { SWISS_CANTONS, SWISS_LAKES, SWISS_VIEWBOX } from '@/utils/swissMap';
import type { Locale } from '@/i18n/config';

export type CantonResult = { code: string; name: string; error?: boolean; co2PerVisit?: number; totalBytes?: number; grade?: string };

// Classes écrites en entier pour que Tailwind les génère.
const GRADE_FILL: Record<string, string> = {
    'A+': 'fill-emerald-600', A: 'fill-emerald-500', B: 'fill-teal-500', C: 'fill-yellow-500', D: 'fill-orange-500', E: 'fill-red-500', F: 'fill-red-600',
};
const GRADE_BG: Record<string, string> = {
    'A+': 'bg-emerald-600', A: 'bg-emerald-500', B: 'bg-teal-500', C: 'bg-yellow-500', D: 'bg-orange-500', E: 'bg-red-500', F: 'bg-red-600',
};
const GRADES = ['A+', 'A', 'B', 'C', 'D', 'E', 'F'];
const [, , W, H] = SWISS_VIEWBOX.split(' ').map(Number);
// Zones vides autour de la Suisse, dans le repère de la carte ; `ax` aligne la bulle vers l'intérieur.
const CORNERS = [
    { x: 20, y: 40, ax: '0' },
    { x: 780, y: 30, ax: '-100%' },
    { x: 780, y: 490, ax: '-100%' },
    { x: 20, y: 490, ax: '0' },
];

type Labels = { noData: string };

function Badge({ grade, size = 'sm' }: { grade?: string; size?: 'sm' | 'md' }) {
    const box = size === 'md' ? 'w-11 h-11 text-lg rounded-xl' : 'w-9 h-9 text-base rounded-lg';
    return <div className={`shrink-0 ${box} flex items-center justify-center font-bold text-white ${(grade && GRADE_BG[grade]) || 'bg-stone-500'}`}>{grade}</div>;
}

export function CantonMap({ results, highlights, names, lang, labels }: {
    results: CantonResult[];
    highlights: CantonResult[];
    names: Record<string, string>;
    lang: Locale;
    labels: Labels;
}) {
    const byCode = new Map(results.map((r) => [r.code, r]));
    const centre = new Map(SWISS_CANTONS.map((c) => [c.code, c]));
    const name = (r: CantonResult) => names[r.code] || r.name;
    // Chaque exemple prend le coin libre de la carte le plus proche de son canton, relié par un trait.
    const free = [...CORNERS];
    const placed = highlights.flatMap((r) => {
        const c = centre.get(r.code);
        if (!c || !free.length) return [];
        free.sort((a, b) => Math.hypot(a.x - c.cx, a.y - c.cy) - Math.hypot(b.x - c.cx, b.y - c.cy));
        return [{ r, c, slot: free.shift()! }];
    });
    const figures = (r: CantonResult) => (
        <>
            <span className={`font-semibold ${GRADE_TEXT_COLORS[r.grade!] || ''}`}>{formatGrams(r.co2PerVisit!, 2, lang)} CO₂</span>
            {' · '}{formatBytes(r.totalBytes!, lang)}
        </>
    );

    return (
        <div>
            <div className="relative">
                <svg viewBox={SWISS_VIEWBOX} className="w-full h-auto" role="img" aria-label={highlights.map((r) => `${name(r)} : ${r.grade}`).join(', ')}>
                    {SWISS_CANTONS.map((c) => {
                        const r = byCode.get(c.code);
                        const ok = r && !r.error && r.grade;
                        return (
                            <path
                                key={c.code}
                                d={c.d}
                                className={`${ok ? GRADE_FILL[r!.grade!] : 'fill-stone-300 dark:fill-stone-700'} stroke-[#FDFCF8] dark:stroke-[#0C0C0C] opacity-90`}
                                strokeWidth={1.4}
                                strokeLinejoin="round"
                            >
                                <title>{ok ? `${name(r!)} : ${r!.grade}, ${formatGrams(r!.co2PerVisit!, 2, lang)} CO₂` : `${names[c.code] || c.code} : ${labels.noData}`}</title>
                            </path>
                        );
                    })}
                    {SWISS_LAKES.map((d, i) => <path key={i} d={d} className="fill-[#FDFCF8] dark:fill-[#0C0C0C]" />)}
                    {placed.map(({ r, c, slot }) => (
                        <line key={`l-${r.code}`} x1={c.cx} y1={c.cy} x2={slot.x} y2={slot.y} className="hidden md:inline stroke-stone-900/60 dark:stroke-white/50" strokeWidth={1.2} strokeDasharray="3 3" />
                    ))}
                    {highlights.map((r) => {
                        const c = centre.get(r.code);
                        if (!c) return null;
                        return (
                            <g key={r.code}>
                                <circle cx={c.cx} cy={c.cy} r={9} className="fill-white/25 dark:fill-white/15" />
                                <circle cx={c.cx} cy={c.cy} r={4.5} className="fill-white stroke-stone-900" strokeWidth={1.5} />
                            </g>
                        );
                    })}
                </svg>

                {/* Bulles dans les coins de la carte (écrans moyens et grands) */}
                {placed.map(({ r, slot }) => (
                    <div
                        key={r.code}
                        className="hidden md:flex absolute items-center gap-3 rounded-2xl border border-stone-200 dark:border-stone-700 bg-white/95 dark:bg-stone-900/95 backdrop-blur px-3 py-2 shadow-xl shadow-black/20 whitespace-nowrap"
                        style={{ left: `${(slot.x / W) * 100}%`, top: `${(slot.y / H) * 100}%`, transform: `translate(${slot.ax}, -50%)` }}
                    >
                        <Badge grade={r.grade} />
                        <div>
                            <div className="text-sm font-bold">{name(r)}</div>
                            <div className="text-xs text-stone-500 dark:text-stone-400">{figures(r)}</div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Les mêmes exemples en liste sur téléphone */}
            <div className="md:hidden mt-6 grid gap-3">
                {highlights.map((r) => (
                    <div key={r.code} className="flex items-center gap-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-4">
                        <Badge grade={r.grade} size="md" />
                        <div className="min-w-0">
                            <div className="font-bold truncate">{name(r)}</div>
                            <div className="text-sm text-stone-500 dark:text-stone-400">{figures(r)}</div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export function GradeLegend({ label }: { label: string }) {
    return (
        <div className="inline-block rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-4">
            <div className="flex gap-1.5">
                {GRADES.map((g) => (
                    <div key={g} className="flex flex-col items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">{g}</span>
                        <span className={`block w-7 h-3.5 rounded ${GRADE_BG[g]}`} />
                    </div>
                ))}
            </div>
            <p className="mt-3 text-xs text-stone-500 dark:text-stone-400">{label}</p>
        </div>
    );
}
