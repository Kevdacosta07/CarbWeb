import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { alternatesFor, isLocale, localePath, ogLocale, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n/get';
import { Rich } from '@/i18n/Rich';
import { plainText, social } from '@/utils/seo';
import { BadgeGenerator } from '@/app/component/BadgeGenerator';
import { HelveitFavicon } from '@/app/component/HelveitLogo';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { lang } = await params;
    if (!isLocale(lang)) return {};
    const t = getDict(lang).badgePage;
    const alternates = alternatesFor(lang, '/badge-carbone');
    return { title: t.metaTitle, description: t.metaDescription, alternates, ...social({ title: t.metaTitle, description: t.metaDescription, url: alternates.canonical, locale: ogLocale[lang] }) };
}

// Mêmes couleurs que le vrai badge (app/badge/[...slug]/route.ts).
const EXAMPLES: [string, string, string][] = [['0,12', 'A+', '#059669'], ['0,31', 'B', '#14b8a6'], ['0,74', 'D', '#ea580c']];

/** Reproduction du badge pour l'illustration : la vraie image est un SVG servi par /badge. */
function BadgeMock({ co2, grade, color }: { co2: string; grade: string; color: string }) {
    return (
        <span className="inline-flex h-8 overflow-hidden rounded-lg text-[13px] font-semibold text-white shadow-lg shadow-black/20 [font-family:Verdana,Segoe_UI,Helvetica,Arial,sans-serif]">
            <span className="flex items-center bg-[#1c1917] px-3">CarbWeb</span>
            <span className="flex items-center px-3" style={{ background: color }}>{co2} g CO₂ · {grade}</span>
        </span>
    );
}

const card = 'rounded-3xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 sm:p-8';
const h2 = 'text-3xl md:text-4xl font-bold tracking-tight';

export default async function BadgePage({ params }: Props) {
    const { lang: raw } = await params;
    if (!isLocale(raw)) notFound();
    const lang = raw as Locale;
    const t = getDict(lang).badgePage;
    const examples = lang === 'fr' ? EXAMPLES : EXAMPLES.map(([c, g, col]) => [c.replace(',', '.'), g, col] as [string, string, string]);

    return (
        <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#0C0C0C] text-stone-900 dark:text-stone-100">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify({
                        '@context': 'https://schema.org',
                        '@type': 'FAQPage',
                        inLanguage: lang,
                        mainEntity: t.faq.map(([q, a]) => ({ '@type': 'Question', name: plainText(q), acceptedAnswer: { '@type': 'Answer', text: plainText(a) } })),
                    }),
                }}
            />
            <main className="pt-32 pb-24 px-6 max-w-5xl mx-auto">
                {/* En-tête */}
                <header className="text-center">
                    <p className="text-sm font-semibold uppercase tracking-[.2em] text-emerald-700 dark:text-emerald-400">{t.over}</p>
                    <h1 className="mt-4 text-4xl md:text-6xl font-bold tracking-tight text-balance">{t.titleA} <span className="text-emerald-600 dark:text-emerald-500">{t.titleB}</span></h1>
                    <p className="mt-6 text-lg md:text-xl text-stone-600 dark:text-stone-400 max-w-2xl mx-auto">{t.intro}</p>
                    <div className="mt-8 flex flex-wrap justify-center gap-3">
                        <a href="#generateur" className="rounded-full bg-emerald-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-emerald-500">{t.ctaPrimary}</a>
                        <a href={localePath(lang, '/')} className="rounded-full border border-stone-300 dark:border-stone-700 px-6 py-3 font-semibold transition-colors hover:border-emerald-500">{t.ctaSecondary}</a>
                    </div>
                </header>

                {/* Aperçu des badges */}
                <figure className="mt-14 rounded-3xl border border-stone-200 dark:border-stone-800 bg-[radial-gradient(80%_120%_at_50%_0%,rgba(16,185,129,.12),transparent_70%)] px-6 py-10 text-center">
                    <div className="flex flex-wrap items-center justify-center gap-4" aria-hidden="true">
                        {examples.map(([co2, grade, color]) => <BadgeMock key={grade} co2={co2} grade={grade} color={color} />)}
                    </div>
                    <figcaption className="mt-6 text-sm text-stone-500 dark:text-stone-400">{t.previewCaption}</figcaption>
                </figure>

                {/* Pourquoi */}
                <section className="mt-24" aria-labelledby="pourquoi">
                    <h2 id="pourquoi" className={`${h2} text-center`}>{t.whyTitle}</h2>
                    <div className="mt-10 grid gap-5 sm:grid-cols-2">
                        {t.why.map(([title, text]) => (
                            <div key={title} className={card}>
                                <h3 className="text-lg font-bold">{title}</h3>
                                <p className="mt-2 text-stone-600 dark:text-stone-400"><Rich text={text} lang={lang} /></p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Étapes et générateur */}
                <section id="generateur" className="mt-24 scroll-mt-28" aria-labelledby="etapes">
                    <h2 id="etapes" className={`${h2} text-center`}>{t.stepsTitle}</h2>
                    {/* Prérequis : sans analyse, le badge affiche « non mesuré » */}
                    <div className="mt-10 flex flex-col sm:flex-row sm:items-center gap-5 rounded-3xl border-2 border-emerald-500/60 bg-emerald-50 dark:bg-emerald-950/40 p-6 sm:p-8">
                        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-10 w-10 shrink-0 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4M8 11h6M11 8v6" />
                        </svg>
                        <div className="flex-1">
                            <h3 className="text-xl font-bold">{t.prereqTitle}</h3>
                            <p className="mt-1 text-stone-700 dark:text-stone-300">{t.prereqText}</p>
                        </div>
                        <a href={localePath(lang, '/')} className="shrink-0 self-start sm:self-center rounded-full bg-emerald-600 px-5 py-3 font-semibold text-white transition-colors hover:bg-emerald-500">{t.prereqCta}</a>
                    </div>
                    <ol className="mt-8 grid gap-5 md:grid-cols-3">
                        {t.steps.map(([title, text], i) => (
                            <li key={title} className={card}>
                                <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-600 text-sm font-bold text-white">{i + 1}</span>
                                <h3 className="mt-4 text-lg font-bold">{title}</h3>
                                <p className="mt-2 text-stone-600 dark:text-stone-400"><Rich text={text} lang={lang} /></p>
                            </li>
                        ))}
                    </ol>
                    <div className="mt-8">
                        <BadgeGenerator t={t.gen} lang={lang} analyzeHref={localePath(lang, '/')} />
                    </div>
                </section>

                {/* Où coller le code */}
                <section className="mt-24" aria-labelledby="plateformes">
                    <h2 id="plateformes" className={`${h2} text-center`}>{t.platformsTitle}</h2>
                    <div className="mt-10 grid gap-5 sm:grid-cols-2">
                        {t.platforms.map(([name, text]) => (
                            <div key={name} className={card}>
                                <h3 className="text-lg font-bold">{name}</h3>
                                <p className="mt-2 text-stone-600 dark:text-stone-400"><Rich text={text} lang={lang} /></p>
                            </div>
                        ))}
                    </div>
                    <p className="mt-6 text-sm text-stone-500 dark:text-stone-400 max-w-3xl mx-auto text-center"><Rich text={t.detectNote} lang={lang} /></p>
                    <div className={`${card} mt-8 text-center`}>
                        <h3 className="text-lg font-bold">{t.widgetTitle}</h3>
                        <p className="mt-2 text-stone-600 dark:text-stone-400"><Rich text={t.widgetText} lang={lang} /></p>
                    </div>
                </section>

                {/* Questions */}
                <section className="mt-24 max-w-3xl mx-auto" aria-labelledby="questions">
                    <h2 id="questions" className={`${h2} text-center`}>{t.faqTitle}</h2>
                    <div className="mt-10 divide-y divide-stone-200 dark:divide-stone-800 border-y border-stone-200 dark:border-stone-800">
                        {t.faq.map(([q, a]) => (
                            <details key={q} className="group py-5">
                                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                                    {q}
                                    <span aria-hidden="true" className="text-2xl font-light text-emerald-600 transition-transform group-open:rotate-45">+</span>
                                </summary>
                                <p className="mt-3 text-stone-600 dark:text-stone-400"><Rich text={a} lang={lang} /></p>
                            </details>
                        ))}
                    </div>
                </section>

                {/* Helveit */}
                <a
                    href="https://helveit.ch/projet?source=carbweb-badge"
                    className="mt-24 flex flex-col sm:flex-row items-start sm:items-center gap-5 rounded-3xl bg-[radial-gradient(120%_140%_at_0%_0%,#e11d2e,#b0111f_55%,#7f0d17)] p-8 text-white transition-transform hover:-translate-y-0.5"
                >
                    <HelveitFavicon className="h-14 w-14 shrink-0 rounded-2xl ring-2 ring-white/30" />
                    <span className="flex-1">
                        <span className="block text-xl font-bold">{t.helveitTitle}</span>
                        <span className="mt-1 block text-white/85">{t.helveitText}</span>
                    </span>
                    <span className="rounded-full bg-white px-5 py-2.5 font-semibold text-[#b0111f]">{t.helveitLink} →</span>
                </a>
            </main>
        </div>
    );
}
