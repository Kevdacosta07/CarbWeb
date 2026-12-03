'use client';

import { useState } from 'react';
import type { CarbonAnalysisResult } from '@/utils/types';
import { formatBytes, formatGrams as fg, shortUrl, GRADE_TEXT_COLORS } from '@/utils/format';
import { useLocale } from '@/i18n/LocaleProvider';
import { fmt } from '@/i18n/config';
import { Rich } from '@/i18n/Rich';
import { BarChart, Donut, segmentSplit, type Tone } from './ReportCharts';
import { Icon } from './Icon';

// Facteurs d'équivalence en kg de CO₂ (sources dans la méthodologie).
// Sources dans la méthodologie (yearB) : ADEME Base Carbone, AIE, US EPA, ADEME Impact CO₂, ADEME-Arcep 2022.
const KG = { car: 0.193, streaming: 0.036, charge: 0.00822, beef: 7.26, tree: 22, phone: 86 };
const WEIGHT_TONES: Record<string, Tone> = { images: 'emerald', js: 'amber', css: 'sky', fonts: 'violet', html: 'rose', other: 'slate' };

const card = 'bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6';

export function CarbonResults({ data }: { data: CarbonAnalysisResult }) {
    const [monthlyVisitors, setMonthlyVisitors] = useState(10000);
    const { lang, t: ui } = useLocale();
    const t = ui.results;
    const formatGrams = (g: number, d = 2) => fg(g, d, lang);
    const bytes = (b: number) => formatBytes(b, lang);
    const num = (n: number, d = 1) => n.toLocaleString(ui.lang === 'fr' ? 'fr-CH' : ui.lang === 'de' ? 'de-CH' : 'en-GB', { maximumFractionDigits: d });
    const annualKg = (data.co2PerVisit * monthlyVisitors * 12) / 1000;
    const ratio = data.co2PerVisit / data.medianCo2;
    const median = formatGrams(data.medianCo2);
    const vsMedian = ratio < 1
        ? fmt(t.vsLess, { pct: Math.round((1 - ratio) * 100), median })
        : ratio < 1.05
            ? fmt(t.vsClose, { median })
            : fmt(t.vsMore, { ratio: num(ratio), median });
    const breakdown = Object.entries(data.breakdown).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    const segments = segmentSplit(data.co2PerVisit, data.isGreenHosted);
    const savedKg = data.potential ? ((data.co2PerVisit - data.potential.co2PerVisit) * monthlyVisitors * 12) / 1000 : 0;
    const youTone = ratio < 1 ? 'bg-emerald-500' : 'bg-orange-400';
    const compareBars = [
        { key: 'you', label: t.compareYou, value: data.co2PerVisit, display: formatGrams(data.co2PerVisit), color: youTone, strong: true },
        ...(data.potential ? [{ key: 'fixed', label: t.compareFixed, value: data.potential.co2PerVisit, display: formatGrams(data.potential.co2PerVisit), color: 'bg-emerald-300 dark:bg-emerald-700' }] : []),
        { key: 'swiss', label: t.compareSwiss, value: data.co2PerVisitSwiss, display: formatGrams(data.co2PerVisitSwiss), color: 'bg-sky-400' },
        { key: 'median', label: t.compareMedian, value: data.medianCo2, display: formatGrams(data.medianCo2), color: 'bg-stone-400 dark:bg-stone-500' },
    ];
    const kg = (v: number) => (v >= 1000 ? `${num(v / 1000)} t` : `${num(v)} kg`);
    const equivalents = [
        { icon: 'car' as const, value: `${num(annualKg / KG.car, 0)} km`, label: t.car },
        { icon: 'tv' as const, value: `${num(annualKg / KG.streaming, 0)} h`, label: t.streaming },
        { icon: 'battery' as const, value: num(annualKg / KG.charge, 0), label: t.charges },
        { icon: 'meal' as const, value: num(annualKg / KG.beef), label: t.beef },
        { icon: 'tree' as const, value: num(annualKg / KG.tree), label: t.trees },
        { icon: 'smartphone' as const, value: num(annualKg / KG.phone), label: t.phones },
    ];

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Note */}
                <div className={`${card} md:col-span-2 lg:row-span-2 flex flex-col justify-center items-center text-center`}>
                    <div className={`text-9xl font-bold tracking-tighter ${GRADE_TEXT_COLORS[data.grade] || 'text-stone-500'}`}>{data.grade}</div>
                    <div className="mt-2 text-sm text-stone-500 dark:text-stone-400">{t.gradeLabel}</div>
                    <div className="mt-3 text-lg font-bold">{fmt(t.scoreLabel, { score: data.score })}</div>
                </div>

                {/* CO2 */}
                <div className={`${card} md:col-span-2`}>
                    <h3 className="text-stone-500 font-medium text-sm uppercase tracking-wider">{t.perVisit}</h3>
                    <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-4xl font-bold">{formatGrams(data.co2PerVisit)}</span>
                        <span className="text-stone-500">{t.ofCo2}</span>
                    </div>
                    <p className="mt-3 text-sm text-stone-600 dark:text-stone-400">{vsMedian}.</p>
                    <p className="mt-2 flex items-start gap-2 text-sm text-stone-600 dark:text-stone-400">
                        <Icon name="swiss" className="w-4 h-4 mt-0.5 shrink-0" />
                        <Rich text={fmt(t.swiss, { value: formatGrams(data.co2PerVisitSwiss) })} lang={lang} />
                    </p>
                </div>

                {/* Hébergement */}
                <div className={`${card} flex flex-col justify-center items-center text-center`}>
                    <div className={`mb-3 ${data.isGreenHosted ? 'flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' : 'flex items-center justify-center w-11 h-11 rounded-2xl bg-stone-100 dark:bg-stone-800 text-stone-500'}`}><Icon name={data.isGreenHosted ? 'leaf' : 'building'} /></div>
                    <div className="font-bold">{data.isGreenHosted ? t.green : t.notGreen}</div>
                    <div className="text-xs text-stone-500 mt-1">
                        {data.isGreenHosted
                            ? fmt(t.greenBy, { host: data.hostedBy ? `${data.hostedBy}, ` : '' })
                            : t.notGreenNote}
                    </div>
                </div>

                {/* Poids */}
                <div className={`${card} flex flex-col justify-center items-center text-center`}>
                    <div className="mb-3 flex items-center justify-center w-11 h-11 rounded-2xl bg-stone-100 dark:bg-stone-800 text-stone-500"><Icon name="scale" /></div>
                    <div className="font-bold">{bytes(data.totalBytes)}</div>
                    <div className="text-xs text-stone-500 mt-1">{fmt(t.requests, { count: data.requests })}</div>
                    {data.belowFold && data.belowFold.bytes >= 1024 && (
                        <div className="text-xs text-stone-500 mt-1">{fmt(t.belowFold, { size: bytes(data.belowFold.bytes) })}</div>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Comparaison par visite */}
                <section className={card} aria-labelledby="compare-title">
                    <h3 id="compare-title" className="font-bold mb-1">{t.compareTitle}</h3>
                    <p className="text-sm text-stone-500 mb-6">{t.compareNote}</p>
                    <BarChart bars={compareBars} />
                </section>

                {/* Où le CO2 est émis */}
                <section className={card} aria-labelledby="segments-title">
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

            {/* Ce qu'il faut corriger */}
            <section className={card} aria-labelledby="fix-title">
                <h3 id="fix-title" className="text-xl font-bold mb-2">{t.fixTitle}</h3>
                {data.opportunities.length === 0 ? (
                    <p className="text-stone-600 dark:text-stone-400">{t.noFix}</p>
                ) : (
                    <>
                        {data.potential && (
                            <div className="my-4 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/15 border border-emerald-100 dark:border-emerald-900/40 flex flex-wrap items-center gap-x-6 gap-y-2">
                                <div className="text-2xl font-bold">
                                    <span className={GRADE_TEXT_COLORS[data.grade]}>{data.grade}</span>
                                    <span className="text-stone-400 mx-2" aria-hidden="true">→</span>
                                    <span className={GRADE_TEXT_COLORS[data.potential.grade]}>{data.potential.grade}</span>
                                </div>
                                <p className="text-sm text-stone-700 dark:text-stone-300">
                                    {fmt(t.potential, { from: bytes(data.totalBytes), to: bytes(data.potential.totalBytes), co2From: formatGrams(data.co2PerVisit), co2To: formatGrams(data.potential.co2PerVisit) })}
                                </p>
                            </div>
                        )}
                        <div className="space-y-6 mt-4">
                            {data.opportunities.map((o) => (
                                <div key={o.id} className="border-t border-stone-100 dark:border-stone-800 pt-5">
                                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                                        <h4 className="font-bold">{t.opportunities[o.id]?.title || o.title}</h4>
                                        <span className="text-sm font-mono text-emerald-700 dark:text-emerald-400">
                                            −{bytes(o.savingsBytes)} · −{formatGrams(o.savingsCo2, 3)} {t.perVisitShort}
                                        </span>
                                    </div>
                                    <p className="text-sm text-stone-600 dark:text-stone-400 mt-1 mb-3">{t.opportunities[o.id]?.advice || o.advice}</p>
                                    <ul className="space-y-1.5">
                                        {o.items.map((item) => (
                                            <li key={item.url} className="flex justify-between gap-4 text-xs font-mono text-stone-500 dark:text-stone-400">
                                                <a href={item.url} target="_blank" rel="noreferrer nofollow" className="truncate hover:text-emerald-600" title={item.url}>{shortUrl(item.url)}</a>
                                                <span className="shrink-0">{bytes(item.totalBytes)} → −{bytes(item.wastedBytes)}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Répartition */}
                <section className={card} aria-labelledby="breakdown-title">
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

                {/* Ressources et tiers */}
                <section className={card} aria-labelledby="heavy-title">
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

            {/* Simulateur et équivalences */}
            <section className={card} aria-labelledby="sim-title">
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-8">
                    <div>
                        <h3 id="sim-title" className="font-bold mb-1">{t.yearTitle}</h3>
                        <p className="text-sm text-stone-500 mb-6">{t.yearNote}</p>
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
                        <h4 className="font-bold mb-4">{t.equivTitle}</h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {equivalents.map((e) => (
                                <div key={e.label} className="p-4 bg-stone-50 dark:bg-stone-800/50 rounded-2xl">
                                    <Icon name={e.icon} className="w-6 h-6 mb-3 text-emerald-600 dark:text-emerald-400" />
                                    <div className="text-xl font-bold">{e.value}</div>
                                    <div className="text-xs text-stone-500">{e.label}</div>
                                </div>
                            ))}
                        </div>
                        <p className="mt-3 text-xs text-stone-400">{t.equivNote}</p>
                    </div>
                </div>
            </section>

            {/* Vitesse */}
            <section className={card} aria-labelledby="speed-title">
                <h3 id="speed-title" className="font-bold mb-4">{fmt(t.speedTitle, { device: data.strategy === 'mobile' ? ui.analyzer.deviceMobile : ui.analyzer.deviceDesktop, score: data.performance })}</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
    );
}
