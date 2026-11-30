import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Outfit } from 'next/font/google';
import '../globals.css';
import { Navigation } from '@/app/component/Navigation';
import { Footer } from '@/app/component/Footer';
import { SiteWidget } from '@/app/component/SiteWidget';
import { LocaleProvider } from '@/i18n/LocaleProvider';
import { alternatesFor, isLocale, locales, ogLocale, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n/get';

const outfit = Outfit({ subsets: ['latin'], display: 'swap', variable: '--font-outfit' });

export function generateStaticParams() {
    return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    const { lang } = await params;
    if (!isLocale(lang)) return {};
    const t = getDict(lang).meta;
    return {
        metadataBase: new URL('https://carbweb.ch'),
        title: t.homeTitle,
        description: t.homeDescription,
        authors: [{ name: 'Helveit', url: 'https://helveit.ch' }],
        openGraph: {
            title: t.ogTitle,
            description: t.ogDescription,
            type: 'website',
            locale: ogLocale[lang],
            url: alternatesFor(lang, '/').canonical,
            siteName: 'CarbWeb',
            images: [{ url: '/og-image.png?v=3', width: 1200, height: 630, alt: 'CarbWeb' }],
        },
        twitter: { card: 'summary_large_image', title: t.ogTitle, description: t.ogDescription, images: ['/og-image.png?v=3'] },
        robots: {
            index: true,
            follow: true,
            googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 },
        },
        alternates: alternatesFor(lang, '/'),
        category: 'Technology',
        // Validation de la propriété https://carbweb.ch/ dans Google Search Console
        verification: { google: 'kUDvd9esscenpuIZDuH0a3SYR_ClJMohw_Zopi-8yGU' },
    };
}

export default async function LangLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
    const { lang } = await params;
    if (!isLocale(lang)) notFound();
    const dict = getDict(lang as Locale);

    return (
        <html lang={lang} suppressHydrationWarning className={outfit.variable}>
            <head>
                <meta name="theme-color" content="#000000" />
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            '@context': 'https://schema.org',
                            '@type': 'WebApplication',
                            name: 'CarbWeb',
                            description: dict.meta.appDescription,
                            url: alternatesFor(lang as Locale, '/').canonical,
                            inLanguage: lang,
                            applicationCategory: 'DeveloperApplication',
                            operatingSystem: 'All',
                            offers: { '@type': 'Offer', price: '0', priceCurrency: 'CHF' },
                            featureList: dict.meta.features,
                            creator: { '@type': 'Organization', name: 'Helveit', url: 'https://helveit.ch' },
                        }),
                    }}
                />
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            '@context': 'https://schema.org',
                            '@type': 'FAQPage',
                            inLanguage: lang,
                            mainEntity: dict.faq.map((item) => ({
                                '@type': 'Question',
                                name: item.question,
                                acceptedAnswer: { '@type': 'Answer', text: item.answer },
                            })),
                        }),
                    }}
                />
                <script
                    dangerouslySetInnerHTML={{
                        __html: `(function(){try{var t=localStorage.getItem('theme')||'dark';document.documentElement.classList.toggle('dark',t==='dark');}catch(e){}})()`,
                    }}
                />
            </head>
            <body className="bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-50 antialiased overflow-x-hidden font-sans flex flex-col min-h-screen">
                <LocaleProvider lang={lang as Locale} t={dict.ui}>
                    <Navigation />
                    <div className="flex-grow">{children}</div>
                    <Footer />
                    <SiteWidget />
                </LocaleProvider>
            </body>
        </html>
    );
}
