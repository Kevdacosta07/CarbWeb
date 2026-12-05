import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ARTICLES } from '@/content/blog';
import { formatDate } from '@/utils/format';
import { nbsp } from './BlogText';
import { social } from '@/utils/seo';

// Blog CarbWeb : les articles sont en français seulement, /de/blog et /en/blog renvoient une 404.
type Props = { params: Promise<{ lang: string }> };

const BLOG_URL = 'https://carbweb.ch/blog';
const TITLE = 'Blog CarbWeb : des sites web plus légers, moins de CO₂';
const DESCRIPTION = 'Articles pour choisir un prestataire web et créer des sites plus légers, avec des chiffres mesurés par CarbWeb.';

export function generateStaticParams() {
    return [{ lang: 'fr' }];
}

export const metadata: Metadata = {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: BLOG_URL },
    ...social({ title: TITLE, description: DESCRIPTION, url: BLOG_URL, locale: 'fr_CH', type: 'website' }),
};

export default async function BlogPage({ params }: Props) {
    const { lang } = await params;
    if (lang !== 'fr') notFound();

    return (
        <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#0C0C0C] text-stone-900 dark:text-stone-100">
            <main className="pt-32 pb-24 px-6 max-w-3xl mx-auto">
                <h1 className="text-4xl md:text-5xl font-bold tracking-tight">{nbsp('Le blog CarbWeb : des sites web plus légers')}</h1>
                <p className="mt-4 text-lg text-stone-600 dark:text-stone-400">{nbsp(DESCRIPTION)}</p>

                <ul className="mt-12 space-y-6">
                    {ARTICLES.map((a) => (
                        <li key={a.slug}>
                            <Link href={`/blog/${a.slug}`} className="group block rounded-3xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 sm:p-8 hover:border-emerald-500/50 transition-colors">
                                <p className="text-xs text-stone-500 dark:text-stone-400">{formatDate(a.date, 'fr', false)} · {a.readTime}</p>
                                <h2 className="mt-2 text-xl sm:text-2xl font-bold tracking-tight group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">{nbsp(a.title)}</h2>
                                <p className="mt-3 text-stone-600 dark:text-stone-400">{nbsp(a.description)}</p>
                            </Link>
                        </li>
                    ))}
                </ul>
            </main>
        </div>
    );
}
