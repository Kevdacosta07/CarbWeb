import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hostFor, readSite } from '@/utils/siteStore';
import { formatGrams } from '@/utils/format';
import { alternatesFor, fmt, isLocale, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n/get';
import { SiteReportView } from './SiteReportView';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ lang: string; host: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const p = await params;
    const lang = (isLocale(p.lang) ? p.lang : 'fr') as Locale;
    const t = getDict(lang).reportMeta;
    const host = hostFor(decodeURIComponent(p.host));
    const site = host ? await readSite(host) : null;
    if (!site || !host) return { title: t.notFound, robots: { index: false } };
    const s = site.summary;
    return {
        title: s ? fmt(t.siteTitle, { host, co2: formatGrams(s.avgCo2, 2, lang), grade: s.grade }) : fmt(t.siteRunning, { host }),
        description: s ? fmt(t.siteDescription, { count: s.pagesMeasured }) : undefined,
        robots: { index: false, follow: true },
        alternates: alternatesFor(lang, `/rapport/site/${host}`),
    };
}

export default async function SiteRapportPage({ params }: Props) {
    const host = hostFor(decodeURIComponent((await params).host));
    const site = host ? await readSite(host) : null;
    if (!site) notFound();
    return (
        <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#0C0C0C] text-stone-900 dark:text-stone-100">
            <main className="pt-32 pb-20 px-6 max-w-5xl mx-auto">
                <SiteReportView initial={site} />
            </main>
        </div>
    );
}
