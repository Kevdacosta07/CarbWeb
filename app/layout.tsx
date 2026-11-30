
import type { Metadata } from 'next';
import { Outfit } from 'next/font/google';
import './globals.css';
import { faq } from './faq';
import { Navigation } from "@/app/component/Navigation";
import { Footer } from "@/app/component/Footer";
import { SiteWidget } from "@/app/component/SiteWidget";

const outfit = Outfit({ 
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-outfit',
});

export const metadata: Metadata = {
    metadataBase: new URL('https://carbweb.ch'),
    title: 'Calculer l\'empreinte carbone d\'un site web - Analyse gratuite et précise',
    description: 'Calculez gratuitement l\'empreinte carbone d\'une page web : poids mesuré par Google PageSpeed Insights, hébergement vérifié par la Green Web Foundation, CO₂ estimé avec le modèle Sustainable Web Design v4.',
    keywords: [
        'calculer empreinte carbone site web',
        'analyse CO2 site internet',
        'impact environnemental web',
        'optimisation écologique site',
        'mesure carbone digital',
        'calculateur empreinte numérique',
        'site web éco-responsable',
        'audit environnemental web',
        'CO2 internet',
        'green web hosting'
    ].join(', '),
    authors: [{ name: 'CarbWeb' }],
    openGraph: {
        title: 'Calculer l\'empreinte carbone d\'un site web - CarbWeb',
        description: 'Calculez gratuitement l\'empreinte carbone d\'une page web avec le modèle Sustainable Web Design v4.',
        type: 'website',
        locale: 'fr_CH',
        url: 'https://carbweb.ch',
        siteName: 'CarbWeb',
        images: [
            {
                url: '/og-image.png?v=3',
                width: 1200,
                height: 630,
                alt: 'CarbWeb - Calculateur d\'empreinte carbone web'
            }
        ]
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Calculer l\'empreinte carbone d\'un site web',
        description: 'Calculez gratuitement l\'empreinte carbone de votre site web avec nos outils scientifiques.',
        images: ['/og-image.png?v=3']
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
        },
    },
    alternates: {
        canonical: 'https://carbweb.ch',
    },
    category: 'Technology',
};

export default function RootLayout({
                                       children,
                                   }: {
    children: React.ReactNode;
}) {
    return (
        <html lang="fr" suppressHydrationWarning className={outfit.variable}>
        <head>
            <meta name="viewport" content="width=device-width, initial-scale=1" />
            <meta name="theme-color" content="#000000" />

            {/* Données structurées JSON-LD */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "WebApplication",
                        "name": "CarbWeb - Calculateur d'empreinte carbone web",
                        "description": "Calculez gratuitement l'empreinte carbone d'une page web avec le modèle Sustainable Web Design v4 (CO2.js).",
                        "url": "https://carbweb.ch",
                        "applicationCategory": "DeveloperApplication",
                        "operatingSystem": "All",
                        "offers": {
                            "@type": "Offer",
                            "price": "0",
                            "priceCurrency": "CHF"
                        },
                        "featureList": [
                            "Calcul empreinte carbone site web",
                            "Analyse performance environnementale",
                            "Données Google PageSpeed Insights",
                            "Modèle Sustainable Web Design v4 (CO2.js)",
                            "Vérification hébergement vert",
                            "Conseils optimisation écologique"
                        ],
                        "creator": {
                            "@type": "Organization",
                            "name": "Helveit",
                            "url": "https://helveit.ch"
                        }
                    }),
                }}
            />

            {/* FAQ Schema */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "FAQPage",
                        "mainEntity": faq.map((item) => ({
                            "@type": "Question",
                            "name": item.question,
                            "acceptedAnswer": { "@type": "Answer", "text": item.answer }
                        }))
                    }),
                }}
            />

            <script
                dangerouslySetInnerHTML={{
                    __html: `
                        (function() {
                            try {
                                const theme = localStorage.getItem('theme') || 'dark';
                                document.documentElement.classList.toggle('dark', theme === 'dark');
                            } catch (e) {}
                        })()
                    `,
                }}
            />
        </head>
        <body className="bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-50 antialiased overflow-x-hidden font-sans flex flex-col min-h-screen">
            <Navigation />
            <div className="flex-grow">
                {children}
            </div>
            <Footer />
            <SiteWidget />
        </body>
        </html>
    );
}