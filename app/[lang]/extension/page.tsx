import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { alternatesFor, isLocale, locales, ogLocale } from '@/i18n/config';
import { getDict } from '@/i18n/get';
import { ExtensionReport } from '@/app/component/ExtensionReport';
import { social } from '@/utils/seo';

// Bilan de l'extension Chrome CarbWeb. Les statistiques arrivent dans le fragment de l'adresse (#b1....), lu dans
// le navigateur seulement : le serveur ne sert qu'une page vide, identique pour tout le monde.
type Props = { params: Promise<{ lang: string }> };

export function generateStaticParams() {
    return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { lang } = await params;
    if (!isLocale(lang)) return {};
    const t = getDict(lang).ui.extension;
    const alternates = alternatesFor(lang, '/extension');
    return {
        title: t.metaTitle,
        description: t.metaDescription,
        alternates,
        ...social({ title: t.metaTitle, description: t.metaDescription, url: alternates.canonical, locale: ogLocale[lang] }),
        // Pas d'indexation tant que l'extension n'est pas publiée sur le Chrome Web Store.
        robots: { index: false, follow: true },
    };
}

export default async function ExtensionPage({ params }: Props) {
    const { lang } = await params;
    if (!isLocale(lang)) notFound();

    return (
        <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#0C0C0C] text-stone-900 dark:text-stone-100">
            <main className="pt-32 pb-24 px-6 max-w-4xl mx-auto">
                <ExtensionReport />
            </main>
        </div>
    );
}
