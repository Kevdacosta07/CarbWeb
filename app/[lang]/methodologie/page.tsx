import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { alternatesFor, intlLocale, isLocale, ogLocale, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n/get';
import { Rich } from '@/i18n/Rich';
import { SectionNav, type NavSection } from './SectionNav';
import { Icon } from '@/app/component/Icon';
import { social } from '@/utils/seo';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { lang } = await params;
    if (!isLocale(lang)) return {};
    const t = getDict(lang).methodology;
    const alternates = alternatesFor(lang, '/methodologie');
    return {
        title: t.metaTitle,
        description: t.metaDescription,
        alternates,
        ...social({ title: t.ogTitle, description: t.ogDescription, url: alternates.canonical, type: 'article', locale: ogLocale[lang] }),
    };
}

// Coefficients du modèle Sustainable Web Design v4 (kWh/Go), tels que codés dans CO2.js 0.19.
const COEFFICIENTS = [
    { key: 'dataCenter', operational: 0.055, embodied: 0.012, share: 22 },
    { key: 'network', operational: 0.059, embodied: 0.013, share: 24 },
    { key: 'devices', operational: 0.08, embodied: 0.081, share: 54 },
] as const;

// Rang parmi les pages du web associé à chaque note (Sustainable Web Design, CO2.js).
const TOP_PCT: Record<string, number> = { 'A+': 5, A: 10, B: 20, C: 30, D: 40, E: 50 };

const RATINGS = [
    { grade: 'A+', max: 0.04, color: 'text-emerald-500' },
    { grade: 'A', max: 0.079, color: 'text-emerald-500' },
    { grade: 'B', max: 0.145, color: 'text-teal-500' },
    { grade: 'C', max: 0.209, color: 'text-yellow-500' },
    { grade: 'D', max: 0.278, color: 'text-orange-500' },
    { grade: 'E', max: 0.359, color: 'text-red-500' },
    { grade: 'F', max: 0.359, color: 'text-red-600' },
];

const SOURCES = {
    model: [
        { key: 'swd', title: 'Sustainable Web Design: Estimating Digital Emissions', url: 'https://sustainablewebdesign.org/estimating-digital-emissions/' },
        { key: 'ratings', title: 'Sustainable Web Design: Digital Carbon Ratings', url: 'https://sustainablewebdesign.org/digital-carbon-ratings/' },
        { key: 'co2js', title: 'Green Web Foundation: CO2.js', url: 'https://developers.thegreenwebfoundation.org/co2js/overview/' },
        { key: 'co2jsMethods', title: 'CO2.js: methodologies', url: 'https://developers.thegreenwebfoundation.org/co2js/explainer/methodologies-for-calculating-website-carbon/' },
    ],
    data: [
        { key: 'psi', title: 'Google PageSpeed Insights API v5', url: 'https://developers.google.com/speed/docs/insights/v5/about' },
        { key: 'greencheck', title: 'Green Web Foundation: Greencheck API v3', url: 'https://developers.thegreenwebfoundation.org/api/greencheck/v3/check-single-domain/' },
        { key: 'almanac', title: 'HTTP Archive: Web Almanac 2024, Page Weight', url: 'https://almanac.httparchive.org/en/2024/page-weight' },
        { key: 'ember', title: 'Ember: electricity data', url: 'https://ember-energy.org/data/' },
        { key: 'purdue', title: 'Purdue University: Dark mode may not save your phone’s battery life as much as you think (2021)', url: 'https://www.purdue.edu/newsroom/releases/2021/Q3/dark-mode-may-not-save-your-phones-battery-life-as-much-as-you-think,-but-there-are-a-few-silver-linings.html' },
        { key: 'omdia', title: 'Omdia (via OLED-Info): OLED smartphone display penetration to exceed 60% in 2025', url: 'https://www.oled-info.com/omdia-oled-smartphone-display-penetration-exceed-60-2025' },
        { key: 'wcag', title: 'W3C: WCAG 2.2, relative luminance', url: 'https://www.w3.org/TR/WCAG22/#dfn-relative-luminance' },
    ],
} as const;

const card = 'bg-white dark:bg-stone-900 rounded-3xl p-8 border border-stone-200 dark:border-stone-800 shadow-sm';
const inset = 'p-4 bg-stone-50 dark:bg-stone-800/50 rounded-xl border border-stone-100 dark:border-stone-800';
const h2 = 'text-3xl font-bold mb-8 flex items-center gap-3';
const muted = 'text-stone-600 dark:text-stone-400';

export default async function MethodologiePage({ params }: Props) {
    const { lang: raw } = await params;
    if (!isLocale(raw)) notFound();
    const lang = raw as Locale;
    const t = getDict(lang).methodology;
    const n = (v: number, d = 3) => v.toLocaleString(intlLocale[lang], { minimumFractionDigits: d, maximumFractionDigits: d });

    const sections: NavSection[] = [
        { id: 'overview', title: t.nav.overview, icon: 'search' },
        { id: 'data-collection', title: t.nav.data, icon: 'chart' },
        { id: 'calculations', title: t.nav.calc, icon: 'calculator' },
        { id: 'rating', title: t.nav.rating, icon: 'tag' },
        { id: 'read', title: t.nav.read, icon: 'layers' },
        { id: 'score', title: t.nav.score, icon: 'trend' },
        { id: 'screen', title: t.nav.screen, icon: 'smartphone' },
        { id: 'site', title: t.nav.site, icon: 'folders' },
        { id: 'updates', title: t.nav.updates, icon: 'clock' },
        { id: 'limitations', title: t.nav.limits, icon: 'alert' },
        { id: 'bibliography', title: t.nav.sources, icon: 'book' },
    ];
    const totalOp = COEFFICIENTS.reduce((s, c) => s + c.operational, 0);
    const totalEmb = COEFFICIENTS.reduce((s, c) => s + c.embodied, 0);

    return (
        <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#0C0C0C] text-stone-900 dark:text-stone-100 font-sans selection:bg-emerald-500/20">
            <main className="pt-32 pb-20 px-6 max-w-7xl mx-auto">
                <div className="text-center mb-20">
                    <div className="mb-6 inline-flex items-center px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 text-xs font-bold uppercase tracking-widest">
                        {t.updated}
                    </div>
                    <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight">
                        {t.titleA} <span className="text-emerald-600 dark:text-emerald-500">{t.titleB}</span>
                    </h1>
                    <p className="text-xl text-stone-600 dark:text-stone-400 max-w-3xl mx-auto leading-relaxed">{t.intro}</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                    <aside className="lg:col-span-3 hidden lg:block">
                        <SectionNav sections={sections} />
                    </aside>

                    <div className="lg:col-span-9 space-y-24">
                        <section id="overview" className="scroll-mt-32">
                            <h2 className={h2}><span className="flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 shrink-0"><Icon name="search" /></span> {t.nav.overview}</h2>
                            <div className={card}>
                                <p className="text-lg leading-relaxed text-stone-600 dark:text-stone-300 mb-6">{t.overviewA}</p>
                                <p className="text-lg leading-relaxed text-stone-600 dark:text-stone-300 mb-8"><Rich text={t.overviewB} lang={lang} /></p>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    {COEFFICIENTS.map((c) => (
                                        <div key={c.key} className="p-6 bg-stone-50 dark:bg-stone-800/50 rounded-2xl border border-stone-100 dark:border-stone-800">
                                            <div className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 mb-2">{c.share} %</div>
                                            <h3 className="font-bold mb-1">{t.segments[c.key]}</h3>
                                            <p className="text-sm text-stone-500 dark:text-stone-400">{t.shareOf}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </section>

                        <section id="data-collection" className="scroll-mt-32">
                            <h2 className={h2}><span className="flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 shrink-0"><Icon name="chart" /></span> {t.nav.data}</h2>
                            <div className="grid grid-cols-1 gap-6">
                                {t.dataSteps.map((step, idx) => (
                                    <div key={step.step} className={`${card} relative overflow-hidden`}>
                                        <div aria-hidden="true" className="absolute top-0 right-0 p-4 opacity-5 text-6xl font-bold text-stone-900 dark:text-white select-none">{idx + 1}</div>
                                        <h3 className="text-xl font-bold mb-3 relative z-10">{step.step}</h3>
                                        <p className={`${muted} mb-6 relative z-10`}>{step.description}</p>
                                        <div className={`${inset} relative z-10`}>
                                            <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block mb-1">{t.usedLabel}</span>
                                            <span className="text-sm text-stone-700 dark:text-stone-300">{step.used}</span>
                                        </div>
                                    </div>
                                ))}
                                <p className={`text-sm ${muted}`}>{t.storage}</p>
                            </div>
                        </section>

                        <section id="calculations" className="scroll-mt-32">
                            <h2 className={h2}><span className="flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 shrink-0"><Icon name="calculator" /></span> {t.nav.calc}</h2>
                            <div className="space-y-6">
                                <div className={card}>
                                    <div className="p-4 bg-stone-900 dark:bg-black rounded-xl mb-6 overflow-x-auto">
                                        <code className="text-emerald-400 font-mono text-sm md:text-base whitespace-nowrap">{t.formula}</code>
                                    </div>
                                    <p className={`${muted} mb-6`}>{t.calcText}</p>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm text-left">
                                            <caption className="sr-only">{t.tableCaption}</caption>
                                            <thead>
                                                <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                                                    <th scope="col" className="py-3 pr-4 font-semibold">{t.colSegment}</th>
                                                    <th scope="col" className="py-3 pr-4 font-semibold">{t.colOperational}</th>
                                                    <th scope="col" className="py-3 pr-4 font-semibold">{t.colEmbodied}</th>
                                                    <th scope="col" className="py-3 font-semibold">{t.colTotal}</th>
                                                </tr>
                                            </thead>
                                            <tbody className="font-mono text-stone-700 dark:text-stone-300">
                                                {COEFFICIENTS.map((c) => (
                                                    <tr key={c.key} className="border-b border-stone-100 dark:border-stone-800/60">
                                                        <th scope="row" className="py-3 pr-4 font-sans font-medium">{t.segments[c.key]}</th>
                                                        <td className="py-3 pr-4">{n(c.operational)}</td>
                                                        <td className="py-3 pr-4">{n(c.embodied)}</td>
                                                        <td className="py-3">{n(c.operational + c.embodied)}</td>
                                                    </tr>
                                                ))}
                                                <tr>
                                                    <th scope="row" className="py-3 pr-4 font-sans font-bold">{t.colTotal}</th>
                                                    <td className="py-3 pr-4">{n(totalOp)}</td>
                                                    <td className="py-3 pr-4">{n(totalEmb)}</td>
                                                    <td className="py-3 font-bold">{n(totalOp + totalEmb)}</td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className={card}>
                                        <h3 className="text-lg font-bold mb-3">{t.greenTitle}</h3>
                                        <p className={`${muted} text-sm mb-4`}>{t.greenText}</p>
                                        <div className={inset}><span className="font-mono text-sm text-stone-700 dark:text-stone-300">{t.greenFigure}</span></div>
                                    </div>
                                    <div className={card}>
                                        <h3 className="text-lg font-bold mb-3">{t.exampleTitle}</h3>
                                        <p className={`${muted} text-sm mb-4`}>{t.exampleText}</p>
                                        <div className={inset}><span className="font-mono text-sm text-stone-700 dark:text-stone-300">{t.exampleFigure}</span></div>
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section id="rating" className="scroll-mt-32">
                            <h2 className={h2}><span className="flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 shrink-0"><Icon name="tag" /></span> {t.nav.rating}</h2>
                            <div className={card}>
                                <p className={`${muted} mb-4`}>{t.ratingText}</p>
                                <p className={`${muted} mb-6`}>{t.ratingRank}</p>
                                <ul className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
                                    {RATINGS.map((r) => (
                                        <li key={r.grade} className="p-4 bg-stone-50 dark:bg-stone-800/50 rounded-2xl border border-stone-100 dark:border-stone-800 text-center">
                                            <div className={`text-3xl font-bold ${r.color}`}>{r.grade}</div>
                                            <div className="text-xs font-mono text-stone-500 mt-1 whitespace-nowrap">{r.grade === 'F' ? '>' : '≤'} {n(r.max)} g</div>
                                            <div className="text-xs text-stone-500 mt-1">{TOP_PCT[r.grade] ? t.ratingTop.replace('{pct}', String(TOP_PCT[r.grade])) : t.ratingBottom}</div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </section>

                        <section id="read" className="scroll-mt-32">
                            <h2 className={h2}><span className="flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 shrink-0"><Icon name="layers" /></span> {t.nav.read}</h2>
                            <div className={card}>
                                <p className={`${muted} mb-4`}>{t.readIntro}</p>
                                <ul className={`${muted} text-sm space-y-2 list-disc pl-5`}>{t.readPoints.map((p) => <li key={p}><Rich text={p} lang={lang} /></li>)}</ul>
                            </div>
                        </section>

                        <section id="score" className="scroll-mt-32">
                            <h2 className={h2}><span className="flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 shrink-0"><Icon name="trend" /></span> {t.nav.score}</h2>
                            <div className="space-y-6">
                                <div className={card}>
                                    <h3 className="text-lg font-bold mb-3">{t.scoreTitle}</h3>
                                    <p className={`${muted} text-sm mb-4`}>{t.scoreIntro}</p>
                                    <ul className={`${muted} text-sm space-y-2 list-disc pl-5`}>{t.scorePoints.map((p) => <li key={p}>{p}</li>)}</ul>
                                </div>
                                <div className={card}>
                                    <h3 className="text-lg font-bold mb-3">{t.fixesTitle}</h3>
                                    <p className={`${muted} text-sm mb-4`}>{t.fixesA}</p>
                                    <p className={`${muted} text-sm`}>{t.fixesB}</p>
                                </div>
                                <div className={card}>
                                    <h3 className="text-lg font-bold mb-3">{t.swissTitle}</h3>
                                    <p className={`${muted} text-sm`}>{t.swissText}</p>
                                </div>
                                <div className={card}>
                                    <h3 className="text-lg font-bold mb-3">{t.yearTitle}</h3>
                                    <p className={`${muted} text-sm mb-4`}>{t.yearA}</p>
                                    <p className={`${muted} text-sm`}>{t.yearB}</p>
                                </div>
                            </div>
                        </section>

                        <section id="screen" className="scroll-mt-32">
                            <h2 className={h2}><span className="flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 shrink-0"><Icon name="smartphone" /></span> {t.nav.screen}</h2>
                            <div className="space-y-6">
                                <div className={card}>
                                    <p className={muted}>{t.screenIntro}</p>
                                </div>
                                <div className={card}>
                                    <h3 className="text-lg font-bold mb-3">{t.screenMeasureTitle}</h3>
                                    <ul className={`${muted} text-sm space-y-2 list-disc pl-5`}>{t.screenMeasurePoints.map((p) => <li key={p}>{p}</li>)}</ul>
                                </div>
                                <div className={card}>
                                    <h3 className="text-lg font-bold mb-3">{t.screenEstTitle}</h3>
                                    <p className={`${muted} text-sm mb-4`}>{t.screenEstText}</p>
                                    <div className="p-4 bg-stone-900 dark:bg-black rounded-xl mb-4 overflow-x-auto">
                                        <code className="text-emerald-400 font-mono text-sm whitespace-nowrap">{t.screenFormula}</code>
                                    </div>
                                    <p className={`${muted} text-sm mb-4`}>{t.screenAvgText}</p>
                                    <p className={`${muted} text-sm`}>{t.screenLimit}</p>
                                </div>
                            </div>
                        </section>

                        <section id="site" className="scroll-mt-32">
                            <h2 className={h2}><span className="flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 shrink-0"><Icon name="folders" /></span> {t.siteTitle}</h2>
                            <div className={card}>
                                <p className={`${muted} mb-4`}>{t.siteIntro}</p>
                                <ul className={`${muted} text-sm space-y-2 list-disc pl-5 mb-4`}>{t.sitePoints.map((p) => <li key={p}><Rich text={p} lang={lang} /></li>)}</ul>
                                <p className={`${muted} text-sm mb-4`}><Rich text={t.siteAverage} lang={lang} /></p>
                                <p className={`${muted} text-sm`}>{t.siteLimit}</p>
                            </div>
                        </section>

                        <section id="updates" className="scroll-mt-32">
                            <h2 className={h2}><span className="flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 shrink-0"><Icon name="clock" /></span> {t.nav.updates}</h2>
                            <div className={card}>
                                <p className={`${muted} mb-4`}>{t.updatesIntro}</p>
                                <ul className={`${muted} text-sm space-y-2 list-disc pl-5`}>{t.updatesPoints.map((p) => <li key={p}>{p}</li>)}</ul>
                            </div>
                        </section>

                        <section id="limitations" className="scroll-mt-32">
                            <h2 className={h2}><span className="flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 shrink-0"><Icon name="alert" /></span> {t.nav.limits}</h2>
                            <div className="bg-orange-50 dark:bg-orange-900/10 rounded-3xl p-8 border border-orange-100 dark:border-orange-900/30">
                                <div className="space-y-8">
                                    {t.limits.map((limit) => (
                                        <div key={limit.category} className="relative pl-8 border-l-2 border-orange-200 dark:border-orange-800">
                                            <h3 className="font-bold text-lg text-stone-900 dark:text-white mb-2">{limit.category}</h3>
                                            <p className={`${muted} mb-4`}>{limit.description}</p>
                                            <div className="bg-white dark:bg-stone-900 p-3 rounded-lg border border-orange-100 dark:border-orange-900/20 text-sm">
                                                <span className="font-bold text-orange-600 dark:text-orange-400 block mb-1">{t.consequence}</span>
                                                {limit.impact}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </section>

                        <section id="bibliography" className="scroll-mt-32">
                            <h2 className={h2}><span className="flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 shrink-0"><Icon name="book" /></span> {t.nav.sources}</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {([[t.sourcesModel, SOURCES.model], [t.sourcesData, SOURCES.data]] as const).map(([title, list]) => (
                                    <div key={title} className={card}>
                                        <h3 className="font-bold text-lg mb-6 border-b border-stone-100 dark:border-stone-800 pb-2">{title}</h3>
                                        <ul className="space-y-4">
                                            {list.map((source) => (
                                                <li key={source.url}>
                                                    <a href={source.url} target="_blank" rel="noreferrer" className="group block">
                                                        <span className="block font-medium text-stone-900 dark:text-white group-hover:text-emerald-600 transition-colors mb-1">{source.title} ↗</span>
                                                        <span className="block text-xs text-stone-500 dark:text-stone-400">{t.sources[source.key]}</span>
                                                    </a>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                            <p className={`text-sm ${muted} mt-8`}><Rich text={t.contact} lang={lang} /></p>
                        </section>
                    </div>
                </div>
            </main>
        </div>
    );
}
