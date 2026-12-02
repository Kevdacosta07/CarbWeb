// Graphiques du rapport, en SVG et CSS, sans bibliothèque : CarbWeb doit rester une page légère.

// Énergie par Go transféré dans le modèle Sustainable Web Design v4 (kWh), reprise de @tgwf/co2.
// Toutes les parties utilisent la même intensité carbone mondiale : les parts d'énergie sont donc les parts de CO₂.
const SWD_V4 = {
    dataCenter: { operational: 0.055, embodied: 0.012 },
    network: { operational: 0.059, embodied: 0.013 },
    device: { operational: 0.08, embodied: 0.081 },
} as const;

export type SegmentKey = keyof typeof SWD_V4;

/** Répartition du CO₂ d'une visite entre centre de données, réseau et appareil, selon SWD v4. */
export function segmentSplit(co2: number, greenHosted: boolean) {
    const energy = (k: SegmentKey) => (k === 'dataCenter' && greenHosted ? 0 : SWD_V4[k].operational) + SWD_V4[k].embodied;
    const keys: SegmentKey[] = ['device', 'network', 'dataCenter'];
    const total = keys.reduce((sum, k) => sum + energy(k), 0);
    const embodied = keys.reduce((sum, k) => sum + SWD_V4[k].embodied, 0);
    return {
        parts: keys.map((k) => ({ key: k, value: (co2 * energy(k)) / total, share: energy(k) / total })),
        embodiedShare: embodied / total,
    };
}

// Classes écrites en entier pour que Tailwind les génère.
const TONES = {
    emerald: { stroke: 'stroke-emerald-500', fill: 'fill-emerald-500' },
    teal: { stroke: 'stroke-teal-300 dark:stroke-teal-600', fill: 'fill-teal-300 dark:fill-teal-600' },
    sky: { stroke: 'stroke-sky-500', fill: 'fill-sky-500' },
    amber: { stroke: 'stroke-amber-400', fill: 'fill-amber-400' },
    violet: { stroke: 'stroke-violet-500', fill: 'fill-violet-500' },
    rose: { stroke: 'stroke-rose-400', fill: 'fill-rose-400' },
    stone: { stroke: 'stroke-stone-400', fill: 'fill-stone-400' },
    slate: { stroke: 'stroke-stone-300 dark:stroke-stone-600', fill: 'fill-stone-300 dark:fill-stone-600' },
} as const;

export type Tone = keyof typeof TONES;
export type DonutPart = { key: string; label: string; value: number; tone: Tone; detail?: string };

/** Anneau avec sa légende. */
export function Donut({ parts, center, centerNote, label }: { parts: DonutPart[]; center: string; centerNote?: string; label: string }) {
    const total = parts.reduce((sum, p) => sum + p.value, 0) || 1;
    let offset = 0;
    return (
        <div className="flex flex-col sm:flex-row md:flex-col xl:flex-row items-center gap-6">
            <div className="relative w-44 h-44 shrink-0">
                <svg viewBox="0 0 42 42" className="w-full h-full -rotate-90" role="img" aria-label={label}>
                    <circle cx="21" cy="21" r="15.915" fill="none" strokeWidth="6" className="stroke-stone-100 dark:stroke-stone-800" />
                    {parts.map((p) => {
                        const pct = (p.value / total) * 100;
                        const dash = Math.max(pct - (parts.length > 1 ? 0.8 : 0), 0);
                        const el = (
                            <circle key={p.key} cx="21" cy="21" r="15.915" fill="none" strokeWidth="6" className={TONES[p.tone].stroke}
                                strokeDasharray={`${dash} ${100 - dash}`} strokeDashoffset={-offset} />
                        );
                        offset += pct;
                        return el;
                    })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-lg font-bold leading-tight">{center}</span>
                    {centerNote && <span className="text-[11px] text-stone-500">{centerNote}</span>}
                </div>
            </div>
            <ul className="w-full space-y-2.5">
                {parts.map((p) => (
                    <li key={p.key} className="flex items-center gap-3 text-sm">
                        <svg viewBox="0 0 10 10" className="w-3 h-3 shrink-0" aria-hidden="true"><circle cx="5" cy="5" r="5" className={TONES[p.tone].fill} /></svg>
                        <span className="flex-1 min-w-0">
                            <span className="block text-stone-700 dark:text-stone-300">{p.label}</span>
                            {p.detail && <span className="block font-mono text-xs text-stone-500">{p.detail}</span>}
                        </span>
                        <span className="w-12 text-right font-bold">{Math.round((p.value / total) * 100)} %</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export type Bar = { key: string; label: string; value: number; display: string; color: string; strong?: boolean };

/** Barres horizontales proportionnelles à la plus grande valeur. `color` est une classe de fond Tailwind. */
export function BarChart({ bars }: { bars: Bar[] }) {
    const max = Math.max(...bars.map((b) => b.value), Number.EPSILON);
    return (
        <ul className="space-y-4">
            {bars.map((b) => (
                <li key={b.key}>
                    <div className="flex justify-between gap-4 text-sm mb-1.5">
                        <span className={b.strong ? 'font-bold' : 'text-stone-600 dark:text-stone-400'}>{b.label}</span>
                        <span className="font-mono font-bold shrink-0">{b.display}</span>
                    </div>
                    <div className="h-3 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${b.color} transition-[width] duration-700`} style={{ width: `${Math.max((b.value / max) * 100, 1.5)}%` }} />
                    </div>
                </li>
            ))}
        </ul>
    );
}
