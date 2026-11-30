'use client';

import { useState } from 'react';
import type { CarbonAnalysisResult } from '@/utils/types';
import { formatBytes, formatGrams, shortUrl, GRADE_TEXT_COLORS } from '@/utils/format';

const card = 'bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6';
const BREAKDOWN_LABELS: Record<string, string> = { images: '🖼️ Images', js: '📜 JavaScript', css: '🎨 CSS', fonts: '🔤 Polices', html: '📄 HTML', other: '📦 Autres' };

export function CarbonResults({ data }: { data: CarbonAnalysisResult }) {
    const [monthlyVisitors, setMonthlyVisitors] = useState(10000);
    const annualKg = (data.co2PerVisit * monthlyVisitors * 12) / 1000;
    const ratio = data.co2PerVisit / data.medianCo2;
    const vsMedian = ratio < 1
        ? `${Math.round((1 - ratio) * 100)} % de moins que la page médiane du web (${formatGrams(data.medianCo2)})`
        : ratio < 1.05
            ? `Proche de la page médiane du web (${formatGrams(data.medianCo2)})`
            : `${ratio.toLocaleString('fr-CH', { maximumFractionDigits: 1 })} fois la page médiane du web (${formatGrams(data.medianCo2)})`;
    const breakdown = Object.entries(data.breakdown).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    const maxPart = Math.max(...breakdown.map(([, v]) => v), 1);

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Note */}
                <div className={`${card} md:col-span-2 lg:row-span-2 flex flex-col justify-center items-center text-center`}>
                    <div className={`text-9xl font-bold tracking-tighter ${GRADE_TEXT_COLORS[data.grade] || 'text-stone-500'}`}>{data.grade}</div>
                    <div className="mt-2 text-sm text-stone-500 dark:text-stone-400">Note Sustainable Web Design</div>
                    <div className="mt-3 text-lg font-bold">Score CarbWeb : {data.score}/100</div>
                </div>

                {/* CO2 */}
                <div className={`${card} md:col-span-2`}>
                    <h3 className="text-stone-500 font-medium text-sm uppercase tracking-wider">Empreinte par visite</h3>
                    <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-4xl font-bold">{formatGrams(data.co2PerVisit)}</span>
                        <span className="text-stone-500">de CO₂</span>
                    </div>
                    <p className="mt-3 text-sm text-stone-600 dark:text-stone-400">{vsMedian}.</p>
                    <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                        🇨🇭 Servie et consultée en Suisse : environ <strong>{formatGrams(data.co2PerVisitSwiss)}</strong>, grâce à une électricité peu carbonée.
                    </p>
                </div>

                {/* Hébergement */}
                <div className={`${card} flex flex-col justify-center items-center text-center`}>
                    <div className="text-3xl mb-2" aria-hidden="true">{data.isGreenHosted ? '🌱' : '🏢'}</div>
                    <div className="font-bold">{data.isGreenHosted ? 'Hébergement vert' : 'Hébergement non reconnu vert'}</div>
                    <div className="text-xs text-stone-500 mt-1">
                        {data.isGreenHosted
                            ? `${data.hostedBy ? `${data.hostedBy}, ` : ''}selon la Green Web Foundation`
                            : 'Absent du registre de la Green Web Foundation'}
                    </div>
                </div>

                {/* Poids */}
                <div className={`${card} flex flex-col justify-center items-center text-center`}>
                    <div className="text-3xl mb-2" aria-hidden="true">⚖️</div>
                    <div className="font-bold">{formatBytes(data.totalBytes)}</div>
                    <div className="text-xs text-stone-500 mt-1">{data.requests} requêtes</div>
                </div>
            </div>

            {/* Ce qu'il faut corriger */}
            <section className={card} aria-labelledby="fix-title">
                <h3 id="fix-title" className="text-xl font-bold mb-2">Ce qu’il faut corriger</h3>
                {data.opportunities.length === 0 ? (
                    <p className="text-stone-600 dark:text-stone-400">
                        Lighthouse ne trouve pas d’économie notable sur les images, le JavaScript ou le CSS de cette page. Pour aller plus loin, il faut réduire le contenu lui-même : moins d’images, vidéos lancées à la demande, scripts tiers limités.
                    </p>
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
                                    En appliquant ces corrections, la page passerait de {formatBytes(data.totalBytes)} à {formatBytes(data.potential.totalBytes)} et de {formatGrams(data.co2PerVisit)} à {formatGrams(data.potential.co2PerVisit)} de CO₂ par visite.
                                </p>
                            </div>
                        )}
                        <div className="space-y-6 mt-4">
                            {data.opportunities.map((o) => (
                                <div key={o.id} className="border-t border-stone-100 dark:border-stone-800 pt-5">
                                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                                        <h4 className="font-bold">{o.title}</h4>
                                        <span className="text-sm font-mono text-emerald-700 dark:text-emerald-400">
                                            −{formatBytes(o.savingsBytes)} · −{formatGrams(o.savingsCo2, 3)} CO₂/visite
                                        </span>
                                    </div>
                                    <p className="text-sm text-stone-600 dark:text-stone-400 mt-1 mb-3">{o.advice}</p>
                                    <ul className="space-y-1.5">
                                        {o.items.map((item) => (
                                            <li key={item.url} className="flex justify-between gap-4 text-xs font-mono text-stone-500 dark:text-stone-400">
                                                <a href={item.url} target="_blank" rel="noreferrer nofollow" className="truncate hover:text-emerald-600" title={item.url}>{shortUrl(item.url)}</a>
                                                <span className="shrink-0">{formatBytes(item.totalBytes)} → −{formatBytes(item.wastedBytes)}</span>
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
                    <h3 id="breakdown-title" className="font-bold mb-6">Répartition du poids</h3>
                    <div className="space-y-4">
                        {breakdown.map(([key, value]) => (
                            <div key={key}>
                                <div className="flex justify-between text-sm mb-1.5">
                                    <span className="text-stone-600 dark:text-stone-400">{BREAKDOWN_LABELS[key] || key}</span>
                                    <span className="font-mono">{formatBytes(value)}</span>
                                </div>
                                <div className="h-2 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden">
                                    <div className="h-full bg-stone-800 dark:bg-stone-200" style={{ width: `${Math.max((value / maxPart) * 100, 2)}%` }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Ressources et tiers */}
                <section className={card} aria-labelledby="heavy-title">
                    <h3 id="heavy-title" className="font-bold mb-4">Fichiers les plus lourds</h3>
                    <ul className="space-y-1.5 mb-6">
                        {data.largestResources.map((r) => (
                            <li key={r.url} className="flex justify-between gap-4 text-xs font-mono text-stone-500 dark:text-stone-400">
                                <span className="truncate" title={r.url}>{shortUrl(r.url)}</span>
                                <span className="shrink-0">{formatBytes(r.transferSize)}</span>
                            </li>
                        ))}
                    </ul>
                    {data.thirdParties.length > 0 && (
                        <>
                            <h3 className="font-bold mb-2">Services tiers</h3>
                            <p className="text-xs text-stone-500 mb-3">Statistiques, cookies, polices, vidéos ou chat chargés depuis d’autres domaines.</p>
                            <ul className="space-y-1.5">
                                {data.thirdParties.map((t) => (
                                    <li key={t.entity} className="flex justify-between gap-4 text-sm text-stone-600 dark:text-stone-400">
                                        <span className="truncate">{t.entity}</span>
                                        <span className="shrink-0 font-mono text-xs">{formatBytes(t.transferSize)}</span>
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}
                </section>
            </div>

            {/* Simulateur */}
            <section className={card} aria-labelledby="sim-title">
                <div className="flex flex-col md:flex-row gap-8 items-center">
                    <div className="flex-1 w-full">
                        <h3 id="sim-title" className="font-bold mb-1">Sur une année</h3>
                        <p className="text-sm text-stone-500 mb-6">Indiquez le nombre de visites par mois pour estimer l’empreinte annuelle de cette page.</p>
                        <label className="flex justify-between text-sm mb-2" htmlFor="visits">
                            <span className="text-stone-500">Visites par mois</span>
                            <span className="font-mono font-bold">{monthlyVisitors.toLocaleString('fr-CH')}</span>
                        </label>
                        <input id="visits" type="range" min="100" max="100000" step="100" value={monthlyVisitors}
                            onChange={(e) => setMonthlyVisitors(parseInt(e.target.value))}
                            className="w-full h-2 bg-stone-100 dark:bg-stone-800 rounded-lg appearance-none cursor-pointer accent-emerald-500" />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full md:w-auto">
                        {[
                            { icon: '🏭', value: `${annualKg.toLocaleString('fr-CH', { maximumFractionDigits: 1 })} kg`, label: 'CO₂ par an' },
                            { icon: '🌳', value: (annualKg / 22).toLocaleString('fr-CH', { maximumFractionDigits: 1 }), label: 'arbres pendant un an' },
                            { icon: '🚗', value: `${Math.round(annualKg / 0.18).toLocaleString('fr-CH')} km`, label: 'en voiture' },
                            { icon: '📱', value: (annualKg / 85).toLocaleString('fr-CH', { maximumFractionDigits: 1 }), label: 'smartphones fabriqués' },
                        ].map((e) => (
                            <div key={e.label} className="p-4 bg-stone-50 dark:bg-stone-800/50 rounded-2xl min-w-[120px]">
                                <div className="text-2xl mb-2" aria-hidden="true">{e.icon}</div>
                                <div className="font-bold">{e.value}</div>
                                <div className="text-xs text-stone-500">{e.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Vitesse */}
            <section className={card} aria-labelledby="speed-title">
                <h3 id="speed-title" className="font-bold mb-4">Vitesse ({data.strategy === 'mobile' ? 'mobile' : 'ordinateur'}) : performance Lighthouse {data.performance}/100</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                        { k: 'LCP', v: `${(data.performanceMetrics.lcp / 1000).toFixed(1).replace('.', ',')} s`, bad: data.performanceMetrics.lcp > 2500, l: 'Affichage principal' },
                        { k: 'FCP', v: `${(data.performanceMetrics.fcp / 1000).toFixed(1).replace('.', ',')} s`, bad: data.performanceMetrics.fcp > 1800, l: 'Premier affichage' },
                        { k: 'CLS', v: data.performanceMetrics.cls.toFixed(3).replace('.', ','), bad: data.performanceMetrics.cls > 0.1, l: 'Stabilité visuelle' },
                        { k: 'TBT', v: `${Math.round(data.performanceMetrics.tbt)} ms`, bad: data.performanceMetrics.tbt > 200, l: 'Temps de blocage' },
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
