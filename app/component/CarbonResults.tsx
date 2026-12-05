'use client';

import { useState } from 'react';
import type { CarbonAnalysisResult } from '@/utils/types';
import { formatBytes, formatGrams as fg, shortUrl, GRADE_HEX, GRADE_TEXT_COLORS } from '@/utils/format';
import { useLocale } from '@/i18n/LocaleProvider';
import { fmt, localePath } from '@/i18n/config';
import { Rich } from '@/i18n/Rich';
import { BarChart, Donut, segmentSplit, type Tone } from './ReportCharts';
import { Icon } from './Icon';

// Rapport d'une page, écrit pour être compris sans connaissances techniques :
// 1. un verdict en une phrase avec l'échelle des notes, 2. l'essentiel en trois points,
// 3. les actions à mener, classées par gain, 4. l'effet sur une année, 5. les détails techniques repliés.

// Facteurs d'équivalence en kg de CO₂ (sources dans la méthodologie) : ADEME Base Carbone, AIE, ADEME Impact CO₂.
const KG = { car: 0.193, streaming: 0.036, charge: 0.00822 };
const WEIGHT_TONES: Record<string, Tone> = { images: 'emerald', js: 'amber', css: 'sky', fonts: 'violet', html: 'rose', other: 'slate' };

// Notes Sustainable Web Design v4 : chaque note correspond à un rang parmi les pages du web (CO2.js).
// A+ = les 5 % de pages les plus légères, A = 10 %, B = 20 %, C = 30 %, D = 40 %, E = 50 %, F = la moitié la plus lourde.
const GRADES = ['A+', 'A', 'B', 'C', 'D', 'E', 'F'] as const;
const TOP_PCT: Record<string, number> = { 'A+': 5, A: 10, B: 20, C: 30, D: 40, E: 50 };

// Poids d'une page web typique (médiane mobile, HTTP Archive 2024), comme dans le calcul.
const TYPICAL_BYTES = 2_300_000;

type Status = 'good' | 'medium' | 'bad';
const STATUS_STYLE: Record<Status, string> = {
    good: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
    medium: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    bad: 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300',
};
type Impact = 'high' | 'medium' | 'low';
const IMPACT_STYLE: Record<Impact, string> = {
    high: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
    medium: 'bg-sky-50 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300',
    low: 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300',
};

// Estimation de l'effet des couleurs sur un téléphone (hors note et hors CO₂), sources dans le texte affiché.
// Purdue 2021 (Dash et Hu, MobiSys) : thème sombre = 3 à 9 % de batterie en moins à 30-50 % de luminosité, 39 à 47 % à 100 %.
const SAVING_NORMAL = 6;
const SAVING_SUN = 43;
// Luminance moyenne d'une application en thème clair et d'une version sombre (fond noir ou presque).
const LIGHT_APP_LUM = 0.9;
const DARK_LUM = 0.05;
// Part des smartphones vendus avec un écran OLED (Omdia : 63 % au 1er trimestre 2025, plus de 60 % prévus sur l'année).
const OLED_SHARE = 0.6;

const card = 'bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6';

export function CarbonResults({ data }: { data: CarbonAnalysisResult }) {
    const [monthlyVisitors, setMonthlyVisitors] = useState(10000);
    const { lang, t: ui } = useLocale();
    const t = ui.results;
    const s = t.simple;
    // Espace insécable entre le nombre et l'unité, pour ne jamais laisser « g » ou « Mo » seul en début de ligne.
    const nbsp = (v: string) => v.replace(/ (?=\S+$)/, '\u00a0');
    // Trois décimales sous 0,1 g, sinon deux pages légères afficheraient la même valeur avant et après corrections.
    const formatGrams = (g: number, d?: number) => nbsp(fg(g, d ?? (g < 0.1 ? 3 : 2), lang));
    const bytes = (b: number) => nbsp(formatBytes(b, lang));
    // Node et les navigateurs n'utilisent pas le même séparateur de milliers suisse (' ou ’, espace fine ou insécable) :
    // on l'uniformise pour que le rendu serveur et le rendu navigateur soient identiques.
    const num = (n: number, d = 1) => n.toLocaleString(lang === 'fr' ? 'fr-CH' : lang === 'de' ? 'de-CH' : 'en-GB', { maximumFractionDigits: d })
        .replace(/['\u2019]/g, '\u2019').replace(/[\u00a0\u202f]/g, '\u202f');
    const device = data.strategy === 'mobile' ? ui.analyzer.deviceMobile : ui.analyzer.deviceDesktop;

    // 1. Verdict
    const rank = TOP_PCT[data.grade] ? fmt(s.rankTop, { pct: TOP_PCT[data.grade] }) : s.rankBottom;
    const gradeWord = (s.gradeWords as Record<string, string>)[data.grade] ?? data.grade;
    const better = data.potential && data.potential.grade !== data.grade ? data.potential : null;

    // 2. L'essentiel
    const weightStatus: Status = data.totalBytes <= 1_000_000 ? 'good' : data.totalBytes <= TYPICAL_BYTES ? 'medium' : 'bad';
    // Vitesse jugée sur le temps d'affichage du contenu principal (LCP), seuils de Google : 2,5 s et 4 s.
    const lcp = data.performanceMetrics.lcp;
    const speedStatus: Status = lcp <= 2500 ? 'good' : lcp <= 4000 ? 'medium' : 'bad';
    const essentials: { key: string; icon: 'scale' | 'leaf' | 'building' | 'zap'; title: string; value: string; status: Status; lines: string[] }[] = [
        {
            key: 'weight', icon: 'scale', title: s.weightTitle, value: bytes(data.totalBytes), status: weightStatus,
            lines: [
                fmt(data.totalBytes <= TYPICAL_BYTES ? s.weightLighter : s.weightHeavier, { median: bytes(TYPICAL_BYTES) }),
                s.weightExplain,
                // Mesure du bas de la page (utils/fullPage.ts) : absente des analyses d'avant décembre 2026.
                !data.belowFold ? s.topOnly : data.belowFold.bytes >= 1000 ? fmt(s.fullPage, { size: bytes(data.belowFold.bytes) }) : s.fullPageNothing,
            ],
        },
        {
            key: 'host', icon: data.isGreenHosted ? 'leaf' : 'building', title: s.hostTitle,
            value: data.isGreenHosted ? s.hostGreen : s.hostNotGreen, status: data.isGreenHosted ? 'good' : 'medium',
            lines: [data.isGreenHosted ? fmt(s.hostGreenText, { host: data.hostedBy ? ` (${data.hostedBy})` : '' }) : s.hostNotGreenText],
        },
        {
            key: 'speed', icon: 'zap', title: fmt(s.speedTitle, { device }),
            value: speedStatus === 'good' ? s.speedFast : speedStatus === 'medium' ? s.speedMedium : s.speedSlow, status: speedStatus,
            lines: [fmt(s.speedText, { lcp: num(data.performanceMetrics.lcp / 1000) })],
        },
    ];

    // 3. Actions, de la plus utile à la moins utile
    const actions = [...data.opportunities].sort((a, b) => b.savingsBytes - a.savingsBytes);
    // Part de la page gagnée, en % arrondi : le même chiffre sert à l'affichage et au niveau de gain.
    const pctOf = (saved: number) => Math.max(1, Math.round((saved / Math.max(data.totalBytes, 1)) * 100));
    const impactOf = (saved: number): Impact => (pctOf(saved) >= 15 ? 'high' : pctOf(saved) >= 5 ? 'medium' : 'low');
    const actionText = s.actions as Record<string, { title: string; text: string }>;

    // 4. Sur une année
    const annualKg = (data.co2PerVisit * monthlyVisitors * 12) / 1000;
    const savedKg = data.potential ? ((data.co2PerVisit - data.potential.co2PerVisit) * monthlyVisitors * 12) / 1000 : 0;
    const kg = (v: number) => (v >= 1000 ? `${num(v / 1000)} t` : `${num(v)} kg`);
    const equivalents = [
        { icon: 'car' as const, value: `${num(annualKg / KG.car, 0)} km`, label: t.car },
        { icon: 'tv' as const, value: `${num(annualKg / KG.streaming, 0)} h`, label: t.streaming },
        { icon: 'battery' as const, value: num(annualKg / KG.charge, 0), label: t.charges },
    ];

    // 5. Détails techniques
    const youTone = data.co2PerVisit < data.medianCo2 ? 'bg-emerald-500' : 'bg-orange-400';
    const compareBars = [
        { key: 'you', label: t.compareYou, value: data.co2PerVisit, display: formatGrams(data.co2PerVisit), color: youTone, strong: true },
        ...(data.potential ? [{ key: 'fixed', label: t.compareFixed, value: data.potential.co2PerVisit, display: formatGrams(data.potential.co2PerVisit), color: 'bg-emerald-300 dark:bg-emerald-700' }] : []),
        { key: 'swiss', label: t.compareSwiss, value: data.co2PerVisitSwiss, display: formatGrams(data.co2PerVisitSwiss), color: 'bg-sky-400' },
        { key: 'median', label: t.compareMedian, value: data.medianCo2, display: formatGrams(data.medianCo2), color: 'bg-stone-400 dark:bg-stone-500' },
    ];
    const breakdown = Object.entries(data.breakdown).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    const segments = segmentSplit(data.co2PerVisit, data.isGreenHosted);

    return (
        <div className="space-y-6">
            {/* 1. Verdict */}
            <section className={`${card} md:p-8`} aria-labelledby="verdict-title">
                <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6">
                    <div className="flex items-center justify-center w-24 h-24 shrink-0 rounded-3xl text-5xl font-bold text-stone-950" style={{ backgroundColor: GRADE_HEX[data.grade] || '#d6d3d1' }}>
                        {data.grade}
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm font-semibold uppercase tracking-wider text-stone-500">{fmt(s.gradeKicker, { word: gradeWord })}</p>
                        <h2 id="verdict-title" className="mt-1 text-2xl md:text-3xl font-bold tracking-tight">
                            <Rich text={rank} lang={lang} />
                        </h2>
                        <p className="mt-2 text-stone-600 dark:text-stone-400">
                            <Rich text={fmt(s.perVisit, { co2: formatGrams(data.co2PerVisit), median: formatGrams(data.medianCo2) })} lang={lang} />
                        </p>
                    </div>
                </div>

                {/* Échelle des notes */}
                <div className="mt-8" role="img" aria-label={`${s.scaleLabel}. ${s.scaleYou} : ${data.grade}${better ? `. ${s.scaleAfter} : ${better.grade}` : ''}.`}>
                    <div className="grid grid-cols-7 gap-1.5 items-center">
                        {GRADES.map((g) => {
                            const current = g === data.grade;
                            return (
                                <div key={g}
                                    className={`flex items-center justify-center rounded-lg font-bold text-stone-950 ${current ? 'h-12 text-lg ring-2 ring-stone-900 dark:ring-white ring-offset-2 ring-offset-white dark:ring-offset-stone-900' : 'h-8 text-xs opacity-40'}`}
                                    style={{ backgroundColor: GRADE_HEX[g] }}>
                                    {g}
                                </div>
                            );
                        })}
                    </div>
                    <div className="grid grid-cols-7 gap-1.5 mt-2 text-[11px] font-semibold leading-tight text-center">
                        {GRADES.map((g) => (
                            <span key={g} className={g === data.grade ? 'text-stone-900 dark:text-white' : better && g === better.grade ? 'text-emerald-700 dark:text-emerald-400' : 'invisible'}>
                                {g === data.grade ? `↑ ${s.scaleYou}` : better && g === better.grade ? `↑ ${s.scaleAfter}` : '.'}
                            </span>
                        ))}
                    </div>
                    <div className="flex justify-between text-xs text-stone-500 mt-2">
                        <span>← {s.scaleLight}</span>
                        <span>{s.scaleHeavy} →</span>
                    </div>
                </div>

                <p className="mt-6 text-sm text-stone-600 dark:text-stone-400">
                    {s.why} <a href={localePath(lang, '/methodologie')} className="underline underline-offset-4 hover:text-emerald-600">{s.howLink}</a>
                </p>
            </section>

            {/* 2. L'essentiel */}
            <section aria-labelledby="essentials-title">
                <h2 id="essentials-title" className="text-xl font-bold mb-3">{s.essentialsTitle}</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {essentials.map((e) => (
                        <div key={e.key} className={card}>
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2 text-sm font-medium text-stone-500">
                                    <Icon name={e.icon} className="w-4 h-4" />
                                    {e.title}
                                </div>
                                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${STATUS_STYLE[e.status]}`}>{s.status[e.status]}</span>
                            </div>
                            <div className="mt-3 text-2xl font-bold">{e.value}</div>
                            {e.lines.map((l) => (
                                <p key={l} className="mt-2 text-sm text-stone-600 dark:text-stone-400"><Rich text={l} lang={lang} /></p>
                            ))}
                        </div>
                    ))}
                </div>
            </section>

            {/* Couleurs et écran : mesure à part, hors du calcul du CO₂ (absente des analyses d'avant décembre 2026) */}
            {data.screen && (() => {
                const sc = data.screen;
                const kind: 'light' | 'mixed' | 'dark' = sc.luminance >= 0.5 ? 'light' : sc.luminance <= 0.2 ? 'dark' : 'mixed';
                const pct = (v: number) => Math.round(v * 100);
                // Estimation : économies mesurées par Purdue (2021) en passant des applications claires en thème sombre,
                // 3 à 9 % de batterie à 30-50 % de luminosité (milieu : 6 %), 39 à 47 % à pleine luminosité (milieu : 43 %).
                // Rapportées à la luminosité de la page (application claire ≈ 0,9, version sombre ≈ 0,05)
                // et, pour la moyenne, à la part d'écrans OLED dans les smartphones (plus de 60 %, Omdia 2025).
                const share = Math.min(1, Math.max(0, (sc.luminance - DARK_LUM) / (LIGHT_APP_LUM - DARK_LUM)));
                const normal = SAVING_NORMAL * share;
                const sun = SAVING_SUN * share;
                const avg = normal * OLED_SHARE;
                const showEstimate = share >= 0.1;
                const pctText = (v: number) => (v < 1 ? s.screenLess1 : String(Math.round(v)));
                const phones = [
                    { label: s.screenThis, lum: sc.luminance, power: 100 },
                    { label: s.screenDarkVersion, lum: DARK_LUM, power: 100 - normal },
                ];
                const shade = (lum: number) => {
                    // Luminance linéaire vers sRGB, pour peindre l'aperçu avec la luminosité mesurée.
                    const v = Math.round(255 * (lum <= 0.0031308 ? 12.92 * lum : 1.055 * lum ** (1 / 2.4) - 0.055));
                    return `rgb(${v},${v},${v})`;
                };
                const bars = [
                    { label: s.screenNormal, saving: normal },
                    { label: s.screenSun, saving: sun },
                ];
                return (
                    <section className={card} aria-labelledby="screen-title">
                        <div className="flex items-center justify-between gap-3">
                            <h2 id="screen-title" className="flex items-center gap-2 text-sm font-medium text-stone-500">
                                <Icon name="smartphone" className="w-4 h-4" />
                                {s.screenTitle}
                            </h2>
                            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${STATUS_STYLE[kind === 'dark' ? 'good' : 'medium']}`}>
                                {s.status[kind === 'dark' ? 'good' : 'medium']}
                            </span>
                        </div>
                        <div className="mt-3 text-2xl font-bold">{kind === 'light' ? s.screenLight : kind === 'dark' ? s.screenDark : s.screenMixed}</div>
                        <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                            <Rich text={fmt(s.screenShare, { light: pct(sc.lightShare), dark: pct(sc.darkShare) })} lang={lang} />
                        </p>
                        <div className="mt-4" role="img" aria-label={fmt(s.screenScale, { pct: pct(sc.luminance) })}>
                            <div className="relative h-3 rounded-full bg-gradient-to-r from-stone-950 via-stone-500 to-white border border-stone-200 dark:border-stone-700">
                                <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full border-2 border-emerald-500 bg-white dark:bg-stone-900 shadow" style={{ left: `${Math.min(98, Math.max(2, pct(sc.luminance)))}%` }} />
                            </div>
                            <div className="mt-2 flex justify-between text-xs text-stone-500">
                                <span>{s.screenBlack}</span>
                                <span>{fmt(s.screenScale, { pct: pct(sc.luminance) })}</span>
                                <span>{s.screenWhite}</span>
                            </div>
                        </div>

                        {/* Pourquoi la couleur compte : trois vignettes illustrées */}
                        <h3 className="mt-6 text-base font-bold">{s.screenWhyTitle}</h3>
                        <div className="mt-3 grid gap-3 sm:grid-cols-3">
                            <div className="rounded-2xl bg-stone-50 dark:bg-stone-800/50 p-4">
                                <div className="grid grid-cols-6 gap-1 w-fit rounded-lg bg-black p-1.5" aria-hidden="true">
                                    {Array.from({ length: 18 }, (_, i) => (
                                        <span key={i} className={`w-3 h-3 rounded-sm ${[0, 1, 2, 6, 7, 8, 13, 14].includes(i) ? 'bg-white shadow-[0_0_6px_rgba(255,255,255,0.9)]' : 'bg-stone-900'}`} />
                                    ))}
                                </div>
                                <p className="mt-3 text-sm font-semibold">{s.screenOledTitle}</p>
                                <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{s.screenOledText}</p>
                            </div>
                            <div className="rounded-2xl bg-stone-50 dark:bg-stone-800/50 p-4">
                                <div className="relative w-[7.25rem] h-[3.25rem] rounded-lg bg-amber-100 p-1.5" aria-hidden="true">
                                    <div className="absolute inset-0 rounded-lg bg-gradient-to-b from-amber-200/80 to-amber-50" />
                                    <div className="relative grid grid-cols-6 gap-1">
                                        {Array.from({ length: 18 }, (_, i) => (
                                            <span key={i} className={`w-3 h-3 rounded-sm ${[0, 1, 2, 6, 7, 8, 13, 14].includes(i) ? 'bg-white/90' : 'bg-stone-800/85'}`} />
                                        ))}
                                    </div>
                                </div>
                                <p className="mt-3 text-sm font-semibold">{s.screenLcdTitle}</p>
                                <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{s.screenLcdText}</p>
                            </div>
                            <div className="rounded-2xl bg-stone-50 dark:bg-stone-800/50 p-4">
                                <div className="flex items-end gap-1.5 h-[3.25rem]" aria-hidden="true">
                                    {[30, 50, 70, 100].map((h) => (
                                        <span key={h} className="w-5 rounded-t bg-amber-400" style={{ height: `${h}%`, opacity: 0.35 + h / 160 }} />
                                    ))}
                                    <Icon name="zap" className="ml-1 w-5 h-5 text-amber-500" />
                                </div>
                                <p className="mt-3 text-sm font-semibold">{s.screenBrightTitle}</p>
                                <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{s.screenBrightText}</p>
                            </div>
                        </div>

                        {/* Estimation : cette page et sa version sombre sur un téléphone OLED */}
                        {showEstimate ? (
                            <>
                                <h3 className="mt-6 text-base font-bold">{s.screenEstTitle}</h3>
                                <div className="mt-3 grid gap-4 sm:grid-cols-[auto_1fr] items-center">
                                    <div className="flex gap-4 justify-center" aria-hidden="true">
                                        {phones.map((p) => (
                                            <div key={p.label} className="text-center">
                                                <div className="w-16 h-28 rounded-2xl border-4 border-stone-800 dark:border-stone-600 p-1.5" style={{ backgroundColor: shade(p.lum) }}>
                                                    <div className="space-y-1.5 pt-2">
                                                        {[80, 60, 90, 50].map((w) => (
                                                            <span key={w} className="block h-1.5 rounded-full" style={{ width: `${w}%`, backgroundColor: p.lum > 0.3 ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.35)' }} />
                                                        ))}
                                                    </div>
                                                </div>
                                                <p className="mt-2 text-xs font-medium text-stone-600 dark:text-stone-400">{p.label}</p>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="space-y-4">
                                        {bars.map((b) => (
                                            <div key={b.label}>
                                                <p className="text-xs font-medium text-stone-500">{b.label}</p>
                                                <div className="mt-1.5 space-y-1.5">
                                                    <div className="flex items-center gap-2">
                                                        <span className="w-24 shrink-0 text-xs text-stone-600 dark:text-stone-400">{s.screenThis}</span>
                                                        <span className="flex-1"><span className="block h-3 rounded-full bg-amber-400" /></span>
                                                        <span className="w-12 shrink-0 text-right text-xs tabular-nums text-stone-500">100</span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="w-24 shrink-0 text-xs text-stone-600 dark:text-stone-400">{s.screenDarkVersion}</span>
                                                        <span className="flex-1"><span className="block h-3 rounded-full bg-emerald-500" style={{ width: `${100 - b.saving}%` }} /></span>
                                                        <span className="w-12 shrink-0 text-right text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">{fmt(s.screenSaving, { pct: pctText(b.saving) })}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                        <p className="text-xs text-stone-500">{s.screenBarsNote}</p>
                                    </div>
                                </div>
                                <p className="mt-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
                                    <Rich text={fmt(s.screenAverage, { avg: pctText(avg), normal: pctText(normal), sun: pctText(sun) })} lang={lang} />
                                </p>
                                <p className="mt-3 text-sm font-medium"><Rich text={s.screenTip} lang={lang} /></p>
                            </>
                        ) : (
                            <p className="mt-6 text-sm text-stone-600 dark:text-stone-400">{s.screenDarkNote}</p>
                        )}
                        <p className="mt-4 text-xs text-stone-400"><Rich text={`${s.screenMethod} ${s.screenNote}`} lang={lang} /></p>
                    </section>
                );
            })()}

            {/* 3. Que faire */}
            <section className={card} aria-labelledby="fix-title">
                <h2 id="fix-title" className="text-xl font-bold">{s.actionsTitle}</h2>
                {actions.length === 0 ? (
                    <p className="mt-3 text-stone-600 dark:text-stone-400">{s.noActions}</p>
                ) : (
                    <>
                        <p className="mt-1 text-sm text-stone-500">{s.actionsIntro}</p>
                        {data.potential && (
                            <div className="mt-5 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/15 border border-emerald-100 dark:border-emerald-900/40 flex flex-wrap items-center gap-x-5 gap-y-2">
                                <div className="text-2xl font-bold shrink-0" aria-hidden="true">
                                    <span className={GRADE_TEXT_COLORS[data.grade]}>{data.grade}</span>
                                    <span className="text-stone-400 mx-2">→</span>
                                    <span className={GRADE_TEXT_COLORS[data.potential.grade]}>{data.potential.grade}</span>
                                </div>
                                <p className="text-sm text-stone-700 dark:text-stone-300 flex-1 min-w-[14rem]">
                                    <Rich text={fmt(data.potential.grade !== data.grade ? s.potential : s.potentialSameGrade, { from: data.grade, to: data.potential.grade, co2From: formatGrams(data.co2PerVisit), co2To: formatGrams(data.potential.co2PerVisit) })} lang={lang} />
                                </p>
                            </div>
                        )}
                        <ol className="mt-5 space-y-4">
                            {actions.map((o, i) => {
                                const impact = impactOf(o.savingsBytes);
                                const text = actionText[o.id];
                                return (
                                    <li key={o.id} className="flex gap-4 rounded-2xl border border-stone-100 dark:border-stone-800 p-4 md:p-5">
                                        <span className="flex items-center justify-center w-8 h-8 shrink-0 rounded-full bg-stone-900 text-white dark:bg-white dark:text-stone-900 text-sm font-bold">{i + 1}</span>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="font-bold">{text?.title || o.title}</h3>
                                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${IMPACT_STYLE[impact]}`}>{s.impact[impact]}</span>
                                            </div>
                                            <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">{text?.text || o.advice}</p>
                                            <p className="mt-2 text-sm">
                                                <Rich text={fmt(s.gain, { bytes: bytes(o.savingsBytes), pct: pctOf(o.savingsBytes) })} lang={lang} />
                                            </p>
                                            {o.items.length > 0 && (
                                                <details className="mt-3">
                                                    <summary className="cursor-pointer text-sm font-medium text-stone-500 hover:text-stone-900 dark:hover:text-white">
                                                        {fmt(s.files, { count: o.items.length })}
                                                    </summary>
                                                    <p className="mt-2 text-xs text-stone-400">{s.filesNote}</p>
                                                    <ul className="mt-1.5 space-y-1.5">
                                                        {o.items.map((item) => (
                                                            <li key={item.url} className="flex justify-between gap-4 text-xs font-mono text-stone-500 dark:text-stone-400">
                                                                <a href={item.url} target="_blank" rel="noreferrer nofollow" className="truncate hover:text-emerald-600" title={item.url}>{shortUrl(item.url)}</a>
                                                                <span className="shrink-0">{bytes(item.totalBytes)} → −{bytes(item.wastedBytes)}</span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </details>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ol>
                    </>
                )}
            </section>

            {/* 4. Sur une année */}
            <section className={card} aria-labelledby="sim-title">
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-8">
                    <div>
                        <h2 id="sim-title" className="text-xl font-bold mb-1">{s.yearTitle}</h2>
                        <p className="text-sm text-stone-500 mb-6">{s.yearNote}</p>
                        <label className="flex justify-between text-sm mb-2" htmlFor="visits">
                            <span className="text-stone-500">{t.visitsPerMonth}</span>
                            <span className="font-mono font-bold">{num(monthlyVisitors, 0)}</span>
                        </label>
                        <input id="visits" type="range" min="100" max="100000" step="100" value={monthlyVisitors}
                            onChange={(e) => setMonthlyVisitors(parseInt(e.target.value))}
                            className="w-full h-2 bg-stone-100 dark:bg-stone-800 rounded-lg appearance-none cursor-pointer accent-emerald-500" />
                        <div className="mt-6 rounded-2xl bg-stone-900 dark:bg-stone-800 text-white p-5">
                            <div className="text-xs uppercase tracking-wider text-stone-400">{t.perYear}</div>
                            <div className="text-4xl font-bold mt-1">{kg(annualKg)}</div>
                        </div>
                        {savedKg > 0 && (
                            <p className="mt-4 text-sm text-stone-600 dark:text-stone-400">
                                <Rich text={fmt(t.savingsYear, { kg: kg(savedKg), km: num(savedKg / KG.car, 0) })} lang={lang} />
                            </p>
                        )}
                    </div>
                    <div>
                        <h3 className="font-bold mb-4">{s.equivTitle}</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {equivalents.map((e) => (
                                <div key={e.label} className="p-4 bg-stone-50 dark:bg-stone-800/50 rounded-2xl">
                                    <Icon name={e.icon} className="w-6 h-6 mb-3 text-emerald-600 dark:text-emerald-400" />
                                    <div className="text-2xl font-bold">{e.value}</div>
                                    <div className="text-sm text-stone-500">{e.label}</div>
                                </div>
                            ))}
                        </div>
                        <p className="mt-3 text-xs text-stone-400">{t.equivNote}</p>
                    </div>
                </div>
            </section>

            {/* 5. Détails techniques, repliés */}
            <details className={`${card} group`}>
                <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden flex items-center justify-between gap-4">
                    <span>
                        <span className="block text-xl font-bold">{s.detailsTitle}</span>
                        <span className="block text-sm text-stone-500 mt-1">{s.detailsNote}</span>
                    </span>
                    <span className="shrink-0 text-2xl text-stone-400 transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>

                <div className="mt-8 space-y-10">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                        {[
                            { l: t.gradeLabel, v: data.grade },
                            { l: s.scoreLabel, v: `${data.score}/100` },
                            { l: s.requestsLabel, v: num(data.requests, 0) },
                            { l: s.belowFoldLabel, v: data.belowFold ? bytes(data.belowFold.bytes) : '-' },
                        ].map((m) => (
                            <div key={m.l} className="p-4 bg-stone-50 dark:bg-stone-800/50 rounded-2xl">
                                <div className="text-xs text-stone-500">{m.l}</div>
                                <div className="mt-1 text-xl font-bold">{m.v}</div>
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                        <section aria-labelledby="compare-title">
                            <h3 id="compare-title" className="font-bold mb-1">{t.compareTitle}</h3>
                            <p className="text-sm text-stone-500 mb-6">{t.compareNote}</p>
                            <BarChart bars={compareBars} />
                        </section>
                        <section aria-labelledby="segments-title">
                            <h3 id="segments-title" className="font-bold mb-1">{t.segmentsTitle}</h3>
                            <p className="text-sm text-stone-500 mb-6">{fmt(t.segmentsNote, { pct: Math.round(segments.embodiedShare * 100) })}</p>
                            <Donut
                                label={t.segmentsTitle}
                                center={formatGrams(data.co2PerVisit)}
                                centerNote={t.perVisitShort}
                                parts={segments.parts.map((p) => ({
                                    key: p.key,
                                    label: t.segments[p.key],
                                    value: p.value,
                                    detail: formatGrams(p.value, 3),
                                    tone: p.key === 'device' ? 'emerald' : p.key === 'network' ? 'sky' : 'violet',
                                }))}
                            />
                            {data.isGreenHosted && <p className="mt-4 text-xs text-stone-500">{t.segmentsGreen}</p>}
                        </section>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                        <section aria-labelledby="breakdown-title">
                            <h3 id="breakdown-title" className="font-bold mb-6">{t.breakdownTitle}</h3>
                            <Donut
                                label={t.breakdownTitle}
                                center={bytes(data.totalBytes)}
                                centerNote={t.weightCenter}
                                parts={breakdown.map(([key, value]) => ({
                                    key,
                                    label: (t.breakdown as Record<string, string>)[key] || key,
                                    value,
                                    detail: bytes(value),
                                    tone: WEIGHT_TONES[key] ?? 'stone',
                                }))}
                            />
                        </section>
                        <section aria-labelledby="heavy-title">
                            <h3 id="heavy-title" className="font-bold mb-4">{t.heaviestTitle}</h3>
                            <ul className="space-y-1.5 mb-6">
                                {data.largestResources.map((r) => (
                                    <li key={r.url} className="flex justify-between gap-4 text-xs font-mono text-stone-500 dark:text-stone-400">
                                        <span className="truncate" title={r.url}>{shortUrl(r.url)}</span>
                                        <span className="shrink-0">{bytes(r.transferSize)}</span>
                                    </li>
                                ))}
                            </ul>
                            {data.thirdParties.length > 0 && (
                                <>
                                    <h3 className="font-bold mb-2">{t.thirdTitle}</h3>
                                    <p className="text-xs text-stone-500 mb-3">{t.thirdNote}</p>
                                    <ul className="space-y-1.5">
                                        {data.thirdParties.map((tp) => (
                                            <li key={tp.entity} className="flex justify-between gap-4 text-sm text-stone-600 dark:text-stone-400">
                                                <span className="truncate">{tp.entity}</span>
                                                <span className="shrink-0 font-mono text-xs">{bytes(tp.transferSize)}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </>
                            )}
                        </section>
                    </div>

                    <section aria-labelledby="speed-title">
                        <h3 id="speed-title" className="font-bold mb-4">{fmt(t.speedTitle, { device, score: data.performance })}</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {[
                                { k: 'LCP', v: `${num(data.performanceMetrics.lcp / 1000)} s`, bad: data.performanceMetrics.lcp > 2500, l: t.lcp },
                                { k: 'FCP', v: `${num(data.performanceMetrics.fcp / 1000)} s`, bad: data.performanceMetrics.fcp > 1800, l: t.fcp },
                                { k: 'CLS', v: num(data.performanceMetrics.cls, 3), bad: data.performanceMetrics.cls > 0.1, l: t.cls },
                                { k: 'TBT', v: `${num(data.performanceMetrics.tbt, 0)} ms`, bad: data.performanceMetrics.tbt > 200, l: t.tbt },
                            ].map((m) => (
                                <div key={m.k} className="p-4 bg-stone-50 dark:bg-stone-800/50 rounded-2xl">
                                    <div className="text-xs text-stone-500 uppercase tracking-wider">{m.k}</div>
                                    <div className={`text-2xl font-bold ${m.bad ? 'text-orange-500' : 'text-emerald-500'}`}>{m.v}</div>
                                    <div className="text-[11px] text-stone-400 mt-1">{m.l}</div>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            </details>
        </div>
    );
}
