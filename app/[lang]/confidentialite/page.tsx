import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { alternatesFor, isLocale, locales, ogLocale, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n/get';
import { Rich } from '@/i18n/Rich';
import { social } from '@/utils/seo';

// Politique de confidentialité, aussi citée par l'extension WordPress (readme.txt, section « External services »).
type Props = { params: Promise<{ lang: string }> };

export function generateStaticParams() {
    return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { lang } = await params;
    if (!isLocale(lang)) return {};
    const t = getDict(lang).privacy;
    const alternates = alternatesFor(lang, '/confidentialite');
    return { title: t.metaTitle, description: t.metaDescription, alternates, ...social({ title: t.metaTitle, description: t.metaDescription, url: alternates.canonical, locale: ogLocale[lang] }) };
}

export default async function PrivacyPage({ params }: Props) {
    const { lang: raw } = await params;
    if (!isLocale(raw)) notFound();
    const lang = raw as Locale;
    const t = getDict(lang).privacy;

    return (
        <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#0C0C0C] text-stone-900 dark:text-stone-100">
            <main className="pt-32 pb-24 px-6 max-w-3xl mx-auto">
                <header className="mb-12">
                    <h1 className="text-4xl md:text-5xl font-bold tracking-tight">{t.title}</h1>
                    <p className="mt-3 text-sm text-stone-500 dark:text-stone-400">{t.updated}</p>
                    <p className="mt-6 text-lg leading-relaxed text-stone-600 dark:text-stone-300">{t.intro}</p>
                </header>
                <div className="space-y-10">
                    {t.sections.map((section, i) => (
                        <section key={section.title} aria-labelledby={`privacy-${i}`}>
                            <h2 id={`privacy-${i}`} className="text-xl md:text-2xl font-bold mb-3">{section.title}</h2>
                            {section.paragraphs.map((p) => (
                                <p key={p.slice(0, 40)} className="mt-3 leading-relaxed text-stone-700 dark:text-stone-300"><Rich text={p} lang={lang} /></p>
                            ))}
                        </section>
                    ))}
                </div>
            </main>
        </div>
    );
}
