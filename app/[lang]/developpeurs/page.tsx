import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { alternatesFor, isLocale, ogLocale, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n/get';
import { Rich } from '@/i18n/Rich';
import { social } from '@/utils/seo';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { lang } = await params;
    if (!isLocale(lang)) return {};
    const t = getDict(lang).developers;
    const alternates = alternatesFor(lang, '/developpeurs');
    return { title: t.metaTitle, description: t.metaDescription, alternates, ...social({ title: t.metaTitle, description: t.metaDescription, url: alternates.canonical, locale: ogLocale[lang] }) };
}

const card = 'bg-white dark:bg-stone-900 rounded-3xl p-8 border border-stone-200 dark:border-stone-800';
const code = 'block text-xs md:text-sm font-mono bg-stone-900 text-emerald-300 rounded-xl p-4 overflow-x-auto whitespace-pre';
const list = 'text-sm text-stone-600 dark:text-stone-400 mt-4 space-y-2 list-disc pl-5';

export default async function DeveloppeursPage({ params }: Props) {
    const { lang: raw } = await params;
    if (!isLocale(raw)) notFound();
    const lang = raw as Locale;
    const t = getDict(lang).developers;
    const dataLang = lang === 'fr' ? '' : ` data-lang="${lang}"`;
    const badgeQuery = lang === 'fr' ? '' : `?lang=${lang}`;

    return (
        <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#0C0C0C] text-stone-900 dark:text-stone-100">
            <main className="pt-32 pb-20 px-6 max-w-4xl mx-auto space-y-10">
                <header className="text-center mb-6">
                    <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight">{t.titleA} <span className="text-emerald-600 dark:text-emerald-500">{t.titleB}</span></h1>
                    <p className="text-xl text-stone-600 dark:text-stone-400 max-w-2xl mx-auto">{t.intro}</p>
                </header>

                <section className={card} aria-labelledby="widget">
                    <h2 id="widget" className="text-2xl font-bold mb-3">{t.widgetTitle}</h2>
                    <p className="text-stone-600 dark:text-stone-400 mb-4">{t.widgetText}</p>
                    <code className={code}>{`<script src="https://carbweb.ch/widget.js" data-page="exemple.ch"${dataLang} defer></script>`}</code>
                    <ul className={list}>{t.widgetPoints.map((p) => <li key={p}><Rich text={p} lang={lang} /></li>)}</ul>
                </section>

                <section className={card} aria-labelledby="badge">
                    <h2 id="badge" className="text-2xl font-bold mb-3">{t.badgeTitle}</h2>
                    <p className="text-stone-600 dark:text-stone-400 mb-4"><Rich text={t.badgeText} lang={lang} /></p>
                    <code className={code}>{`<a href="https://carbweb.ch/rapport/exemple.ch">
  <img src="https://carbweb.ch/badge/exemple.ch.svg${badgeQuery}"
       alt="CarbWeb – exemple.ch" height="24">
</a>`}</code>
                    <p className="text-sm text-stone-500 mt-3"><Rich text={t.badgeNote} lang={lang} /></p>
                    <p className="text-sm font-semibold mt-3"><Rich text={t.badgeGuide} lang={lang} /></p>
                </section>

                <section className={card} aria-labelledby="analyze">
                    <h2 id="analyze" className="text-2xl font-bold mb-3">{t.analyzeTitle}</h2>
                    <code className={code}>{`POST https://carbweb.ch/api/analyze
Content-Type: application/json

{ "url": "https://exemple.ch", "strategy": "mobile" }`}</code>
                    <ul className={list}>{t.analyzePoints.map((p) => <li key={p}><Rich text={p} lang={lang} /></li>)}</ul>
                </section>

                <section className={card} aria-labelledby="site-api">
                    <h2 id="site-api" className="text-2xl font-bold mb-3">{t.siteTitle}</h2>
                    <code className={code}>{`POST https://carbweb.ch/api/site
Content-Type: application/json

{ "url": "exemple.ch" }

GET https://carbweb.ch/api/site?url=exemple.ch`}</code>
                    <ul className={list}>{t.sitePoints.map((p) => <li key={p}><Rich text={p} lang={lang} /></li>)}</ul>
                </section>

                <section className={card} aria-labelledby="read">
                    <h2 id="read" className="text-2xl font-bold mb-3">{t.readTitle}</h2>
                    <code className={code}>{`GET https://carbweb.ch/api/rapport?url=exemple.ch`}</code>
                    <p className="text-sm text-stone-600 dark:text-stone-400 mt-4"><Rich text={t.readText} lang={lang} /></p>
                </section>

                <section className={card} aria-labelledby="fields">
                    <h2 id="fields" className="text-2xl font-bold mb-3">{t.fieldsTitle}</h2>
                    <dl className="grid grid-cols-1 sm:grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
                        {t.fields.map(([k, v]) => (
                            <div key={k} className="contents">
                                <dt className="font-mono text-emerald-700 dark:text-emerald-400">{k}</dt>
                                <dd className="text-stone-600 dark:text-stone-400">{v}</dd>
                            </div>
                        ))}
                    </dl>
                    <p className="text-sm text-stone-500 mt-4"><Rich text={t.fieldsMore} lang={lang} /></p>
                    <p className="text-sm text-stone-500 mt-2">{t.licence}</p>
                </section>
            </main>
        </div>
    );
}
