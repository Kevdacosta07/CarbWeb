import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { alternatesFor, isLocale, localePath, ogLocale, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n/get';
import { Rich } from '@/i18n/Rich';
import { getShowcase } from '@/utils/showcase';
import { ShowcaseList } from '@/app/component/ShowcaseList';
import { social } from '@/utils/seo';

// Rendu à chaque requête : la liste vient des fichiers du serveur (absents au moment du build Docker).
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { lang } = await params;
    if (!isLocale(lang)) return {};
    const t = getDict(lang).showcase;
    const alternates = alternatesFor(lang, '/sites');
    return { title: t.metaTitle, description: t.metaDescription, alternates, ...social({ title: t.metaTitle, description: t.metaDescription, url: alternates.canonical, locale: ogLocale[lang] }) };
}

export default async function SitesPage({ params }: Props) {
    const { lang: raw } = await params;
    if (!isLocale(raw)) notFound();
    const lang = raw as Locale;
    const t = getDict(lang).showcase;
    const entries = await getShowcase();

    return (
        <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#0C0C0C] text-stone-900 dark:text-stone-100">
            <main className="pt-32 pb-20 px-6 max-w-6xl mx-auto">
                <header className="text-center mb-14">
                    <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight">
                        {t.titleA} <span className="text-emerald-600 dark:text-emerald-500">{t.titleB}</span>
                    </h1>
                    <p className="text-xl text-stone-600 dark:text-stone-400 max-w-3xl mx-auto leading-relaxed">{t.intro}</p>
                </header>

                {entries.length > 0 ? (
                    <ShowcaseList entries={entries} lang={lang} t={t} />
                ) : (
                    <div className="rounded-3xl p-10 border border-dashed border-stone-300 dark:border-stone-700 text-center">
                        <p className="text-lg mb-6">{t.empty}</p>
                        <Link href={localePath(lang, '/badge-carbone')} className="inline-block px-5 py-3 rounded-xl bg-stone-900 text-white dark:bg-white dark:text-stone-900 font-semibold">
                            {t.cta}
                        </Link>
                    </div>
                )}

                <section className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="rounded-3xl p-8 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
                        <h2 className="text-xl font-bold mb-3">{t.howTitle}</h2>
                        <p className="text-stone-600 dark:text-stone-400"><Rich text={t.howText} lang={lang} /></p>
                    </div>
                    <div className="rounded-3xl p-8 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
                        <p className="text-sm text-stone-600 dark:text-stone-400"><Rich text={t.privacy} lang={lang} /></p>
                    </div>
                </section>
            </main>
        </div>
    );
}
