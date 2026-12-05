import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ARTICLES, getArticle } from '@/content/blog';
import { formatDate } from '@/utils/format';
import { Blocks, nbsp, Text } from '../BlogText';
import { plainText, social } from '@/utils/seo';

// Article du blog CarbWeb, en français seulement.
type Props = { params: Promise<{ lang: string; slug: string }> };

const SITE = 'https://carbweb.ch';

export function generateStaticParams() {
    return ARTICLES.map((a) => ({ lang: 'fr', slug: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { lang, slug } = await params;
    const a = getArticle(slug);
    if (lang !== 'fr' || !a) return {};
    const url = `${SITE}/blog/${a.slug}`;
    return {
        title: a.metaTitle,
        description: a.description,
        alternates: { canonical: url },
        ...social({ title: a.metaTitle, description: a.description, url, locale: 'fr_CH', type: 'article', publishedTime: a.date }),
    };
}

export default async function ArticlePage({ params }: Props) {
    const { lang, slug } = await params;
    const a = getArticle(slug);
    if (lang !== 'fr' || !a) notFound();
    const url = `${SITE}/blog/${a.slug}`;

    const jsonLd = [
        {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: a.title,
            description: a.description,
            datePublished: a.date,
            dateModified: a.date,
            inLanguage: 'fr-CH',
            mainEntityOfPage: url,
            author: { '@type': 'Organization', name: 'CarbWeb', url: SITE },
            publisher: { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'CarbWeb' },
            mentions: { '@type': 'Organization', name: 'Helveit', url: 'https://helveit.ch' },
        },
        {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            inLanguage: 'fr-CH',
            mainEntity: a.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: plainText(f.a) } })),
        },
        {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'CarbWeb', item: SITE },
                { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE}/blog` },
                { '@type': 'ListItem', position: 3, name: a.title, item: url },
            ],
        },
    ];

    return (
        <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#0C0C0C] text-stone-900 dark:text-stone-100">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
            <main className="pt-32 pb-24 px-6 max-w-3xl mx-auto">
                <nav aria-label="Fil d’Ariane" className="text-sm text-stone-500 dark:text-stone-400">
                    <Link href="/blog" className="hover:text-emerald-700 dark:hover:text-emerald-400">Blog</Link>
                </nav>
                <h1 className="mt-4 text-4xl md:text-5xl font-bold tracking-tight text-balance leading-[1.08]">{nbsp(a.title)}</h1>
                <p className="mt-4 text-sm text-stone-500 dark:text-stone-400">
                    <time dateTime={a.date}>{formatDate(a.date, 'fr', false)}</time> · {a.readTime} de lecture
                </p>

                <div className="mt-10 space-y-4 text-lg leading-relaxed text-stone-700 dark:text-stone-300">
                    {a.intro.map((p, i) => <p key={i}><Text text={p} /></p>)}
                </div>
                <p className="mt-6 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 px-5 py-4 text-sm text-stone-600 dark:text-stone-400">
                    <Text text={a.disclosure} />
                </p>

                <div className="leading-relaxed text-stone-700 dark:text-stone-300">
                    {a.sections.map((s) => (
                        <section key={s.title} className="mt-12">
                            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-stone-900 dark:text-white">{nbsp(s.title)}</h2>
                            <Blocks blocks={s.blocks} />
                        </section>
                    ))}

                    <section className="mt-14 rounded-3xl border border-emerald-600/20 dark:border-emerald-400/20 bg-emerald-50/60 dark:bg-emerald-950/30 p-6 sm:p-8">
                        <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-stone-900 dark:text-white">{nbsp(a.agency.title)}</h2>
                        <Blocks blocks={a.agency.blocks} />
                        <a href={a.agency.cta.href} target="_blank" rel="noopener" className="mt-8 inline-block rounded-full bg-stone-900 dark:bg-white px-6 py-3 text-sm font-semibold text-white dark:text-stone-900 hover:bg-emerald-700 dark:hover:bg-emerald-300 transition-colors">
                            {a.agency.cta.label}
                        </a>
                    </section>

                    <section className="mt-14">
                        <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-stone-900 dark:text-white">Questions fréquentes</h2>
                        <dl className="mt-6 space-y-6">
                            {a.faq.map((f) => (
                                <div key={f.q}>
                                    <dt className="font-semibold text-stone-900 dark:text-white">{nbsp(f.q)}</dt>
                                    <dd className="mt-2"><Text text={f.a} /></dd>
                                </div>
                            ))}
                        </dl>
                    </section>
                </div>

                <p className="mt-16 border-t border-stone-200 dark:border-stone-800 pt-6 text-sm">
                    <Link href="/blog" className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline underline-offset-4">← Tous les articles</Link>
                </p>
            </main>
        </div>
    );
}
