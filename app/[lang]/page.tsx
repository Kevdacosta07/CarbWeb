import Link from 'next/link';
import { notFound } from 'next/navigation';
import barometre from '@/content/barometre.json';
import { CarbonAnalyzer } from '@/app/component/CarbonAnalyzer';
import { isLocale, localePath, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n/get';
import { Rich } from '@/i18n/Rich';
import { formatBytes, formatGrams, GRADE_TEXT_COLORS } from '@/utils/format';
import { getShowcase } from '@/utils/showcase';
import { ShowcaseList } from '@/app/component/ShowcaseList';

// La liste des sites qui affichent leur note est relue au plus toutes les 10 minutes
// (après un déploiement, la page est régénérée dès la première visite passé ce délai).
export const revalidate = 600;

type Row = { code: string; name: string; error?: boolean; co2PerVisit?: number; totalBytes?: number; grade?: string };

const GRADE_BG: Record<string, string> = {
    'A+': 'bg-emerald-600', A: 'bg-emerald-500', B: 'bg-teal-500', C: 'bg-yellow-500', D: 'bg-orange-500', E: 'bg-red-500', F: 'bg-red-600',
};

/** Trois exemples réels tirés du dernier baromètre : le plus léger, un cas médian, le plus lourd. */
function examples(): Row[] {
    const rows = ((barometre as { editions: { results: Row[] }[] }).editions[0]?.results || [])
        .filter((r) => !r.error && typeof r.co2PerVisit === 'number')
        .sort((a, b) => a.co2PerVisit! - b.co2PerVisit!);
    if (rows.length < 3) return [];
    return [rows[0], rows[Math.floor(rows.length / 2)], rows[rows.length - 1]];
}

const section = 'mt-28 md:mt-36';
const h2 = 'text-3xl md:text-4xl font-bold tracking-tight';

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
    const { lang: raw } = await params;
    if (!isLocale(raw)) notFound();
    const lang = raw as Locale;
    const dict = getDict(lang);
    const t = dict.home;
    const sample = examples();
    const showcase = (await getShowcase()).slice(0, 6);
    const cantons = dict.barometer.cantons;

    return (
        <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#0C0C0C] text-stone-900 dark:text-stone-100 font-sans selection:bg-emerald-500/20">
            <main className="relative pt-32 pb-24 px-6">
                {/* Halo discret derrière le titre */}
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.12),transparent_60%)]" />

                <div className="relative max-w-5xl mx-auto">
                    {/* En-tête et analyseur */}
                    <header className="flex flex-col items-center text-center mb-12">
                        <div className="mb-8 px-4 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-900/10 text-[11px] sm:text-xs font-semibold uppercase tracking-wider sm:tracking-widest text-emerald-700 dark:text-emerald-400">
                            {t.kicker}
                        </div>
                        <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight mb-6 text-balance leading-[1.05]">
                            {t.titleA}{' '}
                            <span className="text-emerald-600 dark:text-emerald-500">{t.titleB}</span>
                        </h1>
                        <p className="text-lg md:text-xl text-stone-600 dark:text-stone-400 max-w-2xl leading-relaxed">{t.intro}</p>
                    </header>

                    <CarbonAnalyzer />

                    <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-stone-500 dark:text-stone-400">
                        {t.trust.map((item) => (
                            <li key={item} className="flex items-center gap-2">
                                <span aria-hidden="true" className="text-emerald-500">✓</span>{item}
                            </li>
                        ))}
                    </ul>

                    {/* Exemples réels */}
                    {sample.length === 3 && (
                        <section className={section} aria-labelledby="examples-title">
                            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 mb-8">
                                <div>
                                    <h2 id="examples-title" className={h2}>{t.examplesTitle}</h2>
                                    <p className="mt-2 text-stone-600 dark:text-stone-400">{t.examplesText}</p>
                                </div>
                                <Link href={localePath(lang, '/barometre')} className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline underline-offset-4 shrink-0">
                                    {t.examplesLink}
                                </Link>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {sample.map((r) => (
                                    <div key={r.code} className="rounded-3xl p-6 border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 flex items-center gap-5">
                                        <div className={`shrink-0 w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold text-white ${GRADE_BG[r.grade!] || 'bg-stone-500'}`}>
                                            {r.grade}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="font-bold truncate">{cantons[r.code] || r.name}</div>
                                            <div className="text-sm text-stone-500 dark:text-stone-400">
                                                <span className={`font-semibold ${GRADE_TEXT_COLORS[r.grade!] || ''}`}>{formatGrams(r.co2PerVisit!, 2, lang)} CO₂</span> · {formatBytes(r.totalBytes!, lang)}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Sites qui affichent leur note (seulement s'il y en a) */}
                    {showcase.length > 0 && (
                        <section className={section} aria-labelledby="showcase-title">
                            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 mb-8">
                                <div>
                                    <h2 id="showcase-title" className={h2}>{dict.showcase.homeTitle}</h2>
                                    <p className="mt-2 text-stone-600 dark:text-stone-400">{dict.showcase.homeText}</p>
                                </div>
                                <Link href={localePath(lang, '/sites')} className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline underline-offset-4 shrink-0">
                                    {dict.showcase.homeLink}
                                </Link>
                            </div>
                            <ShowcaseList entries={showcase} lang={lang} t={dict.showcase} />
                        </section>
                    )}

                    {/* Ce que vous obtenez */}
                    <section className={section} aria-labelledby="features-title">
                        <h2 id="features-title" className={`${h2} mb-10 text-center`}>{t.featuresTitle}</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px rounded-3xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-200 dark:bg-stone-800">
                            {t.features.map((f) => (
                                <div key={f.title} className="bg-[#FDFCF8] dark:bg-[#0C0C0C] p-8">
                                    <div className="text-3xl mb-4" aria-hidden="true">{f.icon}</div>
                                    <h3 className="font-bold text-lg mb-2">{f.title}</h3>
                                    <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-400">{f.text}</p>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Comment ça marche */}
                    <section className={section} aria-labelledby="steps-title">
                        <h2 id="steps-title" className={`${h2} mb-10 text-center`}>{t.stepsTitle}</h2>
                        <ol className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {t.steps.map((step, i) => (
                                <li key={step.title} className="relative rounded-3xl p-8 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
                                    <div className="w-10 h-10 rounded-full bg-stone-900 dark:bg-white text-white dark:text-stone-900 flex items-center justify-center font-bold mb-5" aria-hidden="true">{i + 1}</div>
                                    <h3 className="font-bold text-lg mb-2">{step.title}</h3>
                                    <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-400">{step.text}</p>
                                </li>
                            ))}
                        </ol>
                    </section>

                    {/* Guide */}
                    <section className={section} aria-labelledby="guide-title">
                        <h2 id="guide-title" className={`${h2} mb-12 text-center`}>{t.guideTitle}</h2>
                        <article className="max-w-3xl mx-auto space-y-12">
                            {t.guide.map((part) => (
                                <div key={part.title}>
                                    <h3 className="text-2xl font-bold mb-4">{part.title}</h3>
                                    <div className="space-y-4 text-lg leading-relaxed text-stone-600 dark:text-stone-300">
                                        {part.paragraphs.map((p) => <p key={p}><Rich text={p} lang={lang} /></p>)}
                                        {'list' in part && part.list && (
                                            <ul className="space-y-2 pl-1">
                                                {part.list.map((item) => (
                                                    <li key={item} className="flex gap-3">
                                                        <span aria-hidden="true" className="text-emerald-500 mt-1">●</span>
                                                        <span><Rich text={item} lang={lang} /></span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                        {'after' in part && part.after && <p><Rich text={part.after} lang={lang} /></p>}
                                    </div>
                                </div>
                            ))}
                        </article>
                    </section>

                    {/* Baromètre et outils */}
                    <div className={`${section} grid grid-cols-1 md:grid-cols-2 gap-4`}>
                        <Link href={localePath(lang, '/barometre')} className="group rounded-3xl p-8 border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 hover:border-emerald-500/50 transition-colors">
                            <div className="text-3xl mb-3" aria-hidden="true">🇨🇭</div>
                            <h2 className="text-xl font-bold mb-2 group-hover:text-emerald-600">{t.barometerTitle}</h2>
                            <p className="text-sm text-stone-600 dark:text-stone-400">{t.barometerText}</p>
                        </Link>
                        <Link href={localePath(lang, '/developpeurs')} className="group rounded-3xl p-8 border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 hover:border-emerald-500/50 transition-colors">
                            <div className="text-3xl mb-3" aria-hidden="true">🧩</div>
                            <h2 className="text-xl font-bold mb-2 group-hover:text-emerald-600">{t.devTitle}</h2>
                            <p className="text-sm text-stone-600 dark:text-stone-400">{t.devText}</p>
                        </Link>
                    </div>

                    {/* FAQ */}
                    <section id="faq" aria-labelledby="faq-title" className={`${section} scroll-mt-28`}>
                        <h2 id="faq-title" className={`${h2} mb-10 text-center`}>{t.faqTitle}</h2>
                        <div className="max-w-3xl mx-auto divide-y divide-stone-200 dark:divide-stone-800 border-y border-stone-200 dark:border-stone-800">
                            {dict.faq.map((item) => (
                                <details key={item.question} className="group py-5">
                                    <summary className="flex cursor-pointer list-none items-center justify-between gap-6 [&::-webkit-details-marker]:hidden">
                                        <h3 className="text-lg font-semibold">{item.question}</h3>
                                        <span aria-hidden="true" className="shrink-0 text-2xl text-emerald-600 dark:text-emerald-500 transition-transform duration-200 group-open:rotate-45">+</span>
                                    </summary>
                                    <p className="mt-4 text-stone-600 dark:text-stone-400 leading-relaxed">{item.answer}</p>
                                </details>
                            ))}
                        </div>
                        <p className="mt-8 text-center text-sm text-stone-500 dark:text-stone-400"><Rich text={t.faqMore} lang={lang} /></p>
                    </section>

                    {/* Appel à l'action */}
                    <section className={`${section} rounded-3xl p-10 md:p-14 bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900 text-center`}>
                        <h2 className="text-3xl font-bold mb-3">{t.ctaTitle}</h2>
                        <p className="text-stone-300 dark:text-stone-600 max-w-2xl mx-auto mb-8">{t.ctaText}</p>
                        <a href="https://helveit.ch/contact?source=carbweb" className="inline-block px-6 py-3 rounded-xl bg-emerald-500 text-stone-950 font-semibold hover:bg-emerald-400">
                            {t.ctaButton}
                        </a>
                    </section>
                </div>
            </main>
        </div>
    );
}
