import Link from 'next/link';
import { notFound } from 'next/navigation';
import barometre from '@/content/barometre.json';
import { HomeHero } from '@/app/component/HomeHero';
import { fmt, isLocale, localePath, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n/get';
import { Rich } from '@/i18n/Rich';
import { formatDate } from '@/utils/format';
import { HelveitLogo } from '@/app/component/HelveitLogo';
import { CantonMap, GradeLegend, type CantonResult } from '@/app/component/CantonMap';
import { segmentSplit } from '@/app/component/ReportCharts';
import { getShowcase } from '@/utils/showcase';
import { ShowcaseMarquee } from '@/app/component/ShowcaseMarquee';
import { CopySnippet } from '@/app/component/CopySnippet';
import { Icon, isIconName } from '@/app/component/Icon';

// Rendue à chaque visite : la liste « Ils utilisent CarbWeb » vient des fichiers du serveur, absents au moment
// du build Docker. Une version mise en cache au build n'aurait pas la section pendant ses 10 premières minutes.
export const dynamic = 'force-dynamic';

type Row = CantonResult;
const edition = (barometre as { editions: { date: string; results: Row[] }[] }).editions[0] || { date: new Date(0).toISOString(), results: [] };

/** Trois exemples réels tirés du dernier baromètre : le plus léger, un cas médian, le plus lourd. */
function examples(): Row[] {
    const rows = edition.results
        .filter((r) => !r.error && typeof r.co2PerVisit === 'number')
        .sort((a, b) => a.co2PerVisit! - b.co2PerVisit!);
    if (rows.length < 3) return [];
    return [rows[0], rows[Math.floor(rows.length / 2)], rows[rows.length - 1]];
}

const section = 'mt-28 md:mt-36';

// Part de chaque segment dans le modèle Sustainable Web Design v4, posée sur le schéma (position en % de la largeur).
const SEGMENT_X = { dataCenter: 18, network: 53, device: 84 } as const;
// Note Google de Helveit, relevée sur sa fiche publique (même valeur que sur helveit.ch, mise à jour le 26 novembre 2026).
const HELVEIT_RATING = { rating: 5, total: 42 };

const segments = segmentSplit(1, false).parts
    .map((p) => ({ key: p.key, pct: Math.round(p.share * 100), x: SEGMENT_X[p.key] }))
    .sort((a, b) => a.x - b.x);
const h2 = 'text-3xl md:text-4xl font-bold tracking-tight';

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
    const { lang: raw } = await params;
    if (!isLocale(raw)) notFound();
    const lang = raw as Locale;
    const dict = getDict(lang);
    const t = dict.home;
    const sample = examples();
    const showcase = (await getShowcase()).slice(0, 24);
    const cantons = dict.barometer.cantons;
    const ctaTitle = t.ctaTitle.replace(/ ([?!:])/g, '\u00a0$1');
    const ctaAccent = t.ctaAccent.replace(/ ([?!:])/g, '\u00a0$1');

    return (
        <div className="min-h-screen overflow-x-clip bg-[#FDFCF8] dark:bg-[#0C0C0C] text-stone-900 dark:text-stone-100 font-sans selection:bg-emerald-500/20">
            <HomeHero dict={dict} />

            <main className="relative pb-24 px-6">
                <div className="relative max-w-5xl mx-auto">
                    {/* Exemples réels : la carte des cantons, colorée par le dernier baromètre */}
                    {sample.length === 3 && (
                        <section className={section} aria-labelledby="examples-title">
                            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)] gap-10 lg:gap-12 items-center">
                                <div>
                                    <h2 id="examples-title" className={h2}>{t.examplesTitle}</h2>
                                    <p className="mt-3 text-stone-600 dark:text-stone-400">{t.examplesText}</p>
                                    <Link href={localePath(lang, '/barometre')} className="mt-5 inline-block text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline underline-offset-4">
                                        {t.examplesLink}
                                    </Link>
                                    <div className="mt-8 hidden lg:block">
                                        <GradeLegend label={fmt(t.examplesLegend, { date: formatDate(edition.date, lang, false) })} />
                                    </div>
                                </div>
                                <div>
                                    <CantonMap results={edition.results} highlights={sample} names={cantons} lang={lang} labels={{ noData: t.examplesNoData }} />
                                    <div className="mt-6 lg:hidden">
                                        <GradeLegend label={fmt(t.examplesLegend, { date: formatDate(edition.date, lang, false) })} />
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* Sites qui affichent leur note (seulement s'il y en a) : bandeau, puis le code du widget */}
                    {showcase.length > 0 && (
                        <section className={`${section} text-center`} aria-labelledby="showcase-title">
                            <h2 id="showcase-title" className={h2}>
                                {dict.showcase.homeTitle.slice(0, dict.showcase.homeTitle.length - 'CarbWeb'.length)}<span className="text-emerald-600 dark:text-emerald-400">CarbWeb</span>
                            </h2>
                            <p className="mt-3 text-stone-600 dark:text-stone-400">{dict.showcase.homeText}</p>
                            <div className="mt-10 -mx-6 md:mx-0">
                                <ShowcaseMarquee entries={showcase} lang={lang} />
                            </div>
                            <div className="mt-10 flex justify-center px-0 sm:px-6">
                                <CopySnippet code={'<script src="https://carbweb.ch/widget.js" defer></script>'} copyLabel={dict.showcase.copy} copiedLabel={dict.showcase.copied} />
                            </div>
                            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-semibold">
                                <Link href={localePath(lang, '/sites')} className="text-emerald-700 dark:text-emerald-400 hover:underline underline-offset-4">{dict.showcase.homeLink}</Link>
                                <span aria-hidden="true" className="hidden sm:block h-4 w-px bg-stone-300 dark:bg-stone-700" />
                                <Link href={localePath(lang, '/developpeurs')} className="hover:text-emerald-600 dark:hover:text-emerald-400">{dict.showcase.homeDevLink}</Link>
                            </div>
                        </section>
                    )}

                    {/* Ce que vous obtenez : un bandeau de forêt pleine largeur, puis trois groupes (mesurer, corriger, partager) */}
                    <section className={`${section} relative ml-[calc(50%-50vw)] w-screen`} aria-labelledby="features-title">
                        <div className="relative h-56 sm:h-64 md:h-[min(22vw,330px)] overflow-hidden">
                            <picture>
                                <source type="image/avif" srcSet="/hero/forest-768.avif 768w, /hero/forest-1344.avif 1344w" sizes="100vw" />
                                <img src="/hero/forest-1344.webp" srcSet="/hero/forest-768.webp 768w, /hero/forest-1344.webp 1344w" sizes="100vw" alt="" width={1344} height={576}
                                    loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover object-center" />
                            </picture>
                            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-[#FDFCF8] via-transparent to-[#FDFCF8] dark:from-[#0C0C0C] dark:to-[#0C0C0C]" />
                            <h2 id="features-title" className="absolute inset-x-0 top-[28%] px-6 text-center text-4xl md:text-6xl font-bold tracking-tight text-white [text-shadow:0_2px_24px_rgba(0,0,0,.45)]">{t.featuresTitle}</h2>
                        </div>
                        <div className="relative -mt-4 md:-mt-8 mx-auto max-w-7xl px-6 grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-5">
                            {t.featureGroups.map((group, g) => (
                                <div key={group} className="relative rounded-[1.75rem] border border-stone-200 dark:border-stone-800 p-3 sm:p-4 pt-8 sm:pt-9">
                                    <div className="absolute inset-x-0 top-0 -translate-y-1/2 flex items-center justify-center gap-3">
                                        <span aria-hidden="true" className="h-px w-20 bg-emerald-500/40" />
                                        <span className="rounded-full bg-emerald-600 px-5 py-1.5 text-sm font-semibold text-white">{group}</span>
                                        <span aria-hidden="true" className="h-px w-20 bg-emerald-500/40" />
                                    </div>
                                    <div className="grid grid-rows-[1fr_1fr] gap-3 sm:gap-4 h-full">
                                        {t.features.slice(g * 2, g * 2 + 2).map((f) => (
                                            <div key={f.title} className="flex gap-5 rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-white/[0.02] p-6">
                                                <span className="shrink-0 text-emerald-600 dark:text-emerald-400">{isIconName(f.icon) && <Icon name={f.icon} className="w-9 h-9" />}</span>
                                                <div>
                                                    <h3 className="text-lg md:text-xl font-semibold leading-snug">{f.title}</h3>
                                                    <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">{f.text}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Comment ça marche : le parcours des données, du centre de données au téléphone */}
                    <section className={section} aria-labelledby="steps-title">
                        <h2 id="steps-title" className={h2}>
                            {t.stepsTitle.slice(0, t.stepsTitle.length - t.stepsAccent.length)}<span className="text-emerald-600 dark:text-emerald-400">{t.stepsAccent}</span>
                        </h2>
                        <div className="relative mt-8 overflow-hidden rounded-3xl bg-[#0C0C0C] text-white pt-[4.5rem] sm:pt-0">
                            <picture>
                                <source type="image/avif" srcSet="/hero/how-768.avif 768w, /hero/how-1344.avif 1344w" sizes="(max-width: 1024px) 100vw, 1024px" />
                                <img src="/hero/how-1344.webp" srcSet="/hero/how-768.webp 768w, /hero/how-1344.webp 1344w" sizes="(max-width: 1024px) 100vw, 1024px"
                                    alt={t.stepsAlt} width={1344} height={576} loading="lazy" decoding="async" className="block w-full h-auto" />
                            </picture>
                            {segments.map((s) => (
                                <div key={s.key} className="absolute top-3 sm:top-[10%] -translate-x-1/2 flex flex-col items-center gap-1.5" style={{ left: `${s.x}%` }}>
                                    <span className="rounded-full border border-white/70 bg-black/60 px-2.5 sm:px-3.5 py-0.5 sm:py-1 text-[10px] sm:text-sm font-semibold text-center leading-tight max-w-[5.5rem] sm:max-w-none sm:whitespace-nowrap">{dict.ui.results.segments[s.key]}</span>
                                    <span className="rounded-full border border-emerald-400/70 bg-emerald-950/70 px-2.5 py-0.5 text-[10px] sm:text-sm font-bold text-emerald-300">{s.pct} %</span>
                                </div>
                            ))}
                        </div>
                        <ol className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-0">
                            {t.steps.map((step, i) => (
                                <li key={step.title} className={`flex items-center gap-3 md:px-5 ${i ? 'md:border-l md:border-stone-200 md:dark:border-stone-800' : 'md:pl-0'}`}>
                                    <span aria-hidden="true" className="shrink-0 w-8 h-8 rounded-full border border-emerald-500 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-sm font-semibold">{i + 1}</span>
                                    <span className="font-semibold" title={step.text}>{step.title}</span>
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
                            <Icon name="swiss" className="w-10 h-10 mb-4" />
                            <h2 className="text-xl font-bold mb-2 group-hover:text-emerald-600">{t.barometerTitle}</h2>
                            <p className="text-sm text-stone-600 dark:text-stone-400">{t.barometerText}</p>
                        </Link>
                        <Link href={localePath(lang, '/developpeurs')} className="group rounded-3xl p-8 border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 hover:border-emerald-500/50 transition-colors">
                            <div className="mb-4 flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400"><Icon name="puzzle" /></div>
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

                    {/* Appel à l'action : ce que Helveit propose, et une carte de l'agence */}
                    <section className={`${section} grid grid-cols-1 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-10 lg:gap-16 items-center`} aria-labelledby="cta-title">
                        <div>
                            <h2 id="cta-title" className={`${h2} text-balance`}>
                                {ctaTitle.slice(0, ctaTitle.length - ctaAccent.length)}<span className="block text-emerald-600 dark:text-emerald-400">{ctaAccent}</span>
                            </h2>
                            <p className="mt-4 text-stone-600 dark:text-stone-400">{t.ctaText}</p>
                            <ul className="mt-7 grid gap-4">
                                {t.ctaOffers.map((offer, i) => (
                                    <li key={offer} className="flex items-center gap-4">
                                        <span className="shrink-0 text-emerald-600 dark:text-emerald-400"><Icon name={(['fileCheck', 'zap', 'barChart'] as const)[i]} className="w-7 h-7" /></span>
                                        <span className="text-lg">{offer}</span>
                                    </li>
                                ))}
                            </ul>
                            <a href="https://helveit.ch/contact?source=carbweb" className="mt-8 inline-block px-7 py-3.5 rounded-full bg-stone-900 text-white dark:bg-white dark:text-stone-900 font-semibold hover:bg-stone-700 dark:hover:bg-stone-200">
                                {t.ctaButton}
                            </a>
                        </div>
                        <a href="https://helveit.ch/?source=carbweb" className="block rounded-3xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/60 p-8 hover:border-stone-300 dark:hover:border-stone-700 transition-colors">
                            <HelveitLogo className="h-9 w-auto text-stone-900 dark:text-white" />
                            <span className="sr-only">Helveit</span>
                            <p className="mt-4 text-lg text-stone-600 dark:text-stone-300">{t.ctaAgency}</p>
                            <div className="my-6 h-px bg-stone-200 dark:bg-stone-800" />
                            <div className="grid gap-4 text-lg">
                                <div className="flex items-center gap-3">
                                    <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" /><path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.77.42 3.45 1.18 4.94l3.66-2.84z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.6 10.6 0 0 0 12 1 11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" /></svg>
                                    <span><span className="text-amber-400" aria-hidden="true">★</span> {fmt(t.ctaRating, { rating: HELVEIT_RATING.rating.toFixed(1).replace('.', lang === 'en' ? '.' : ','), total: HELVEIT_RATING.total })}</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="shrink-0 text-emerald-600 dark:text-emerald-400"><Icon name="clock" className="w-6 h-6" /></span>
                                    <span>{t.ctaQuote}</span>
                                </div>
                            </div>
                        </a>
                    </section>
                </div>
            </main>
        </div>
    );
}
