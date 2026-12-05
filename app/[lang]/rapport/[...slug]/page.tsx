import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { readReport, slugFromSegments } from '@/utils/reportStore';
import { formatGrams } from '@/utils/format';
import { alternatesFor, fmt, isLocale, ogLocale, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n/get';
import { ReportView } from './ReportView';
import { social } from '@/utils/seo';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ lang: string; slug: string[] }>; searchParams: Promise<{ vue?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const p = await params;
    const lang = (isLocale(p.lang) ? p.lang : 'fr') as Locale;
    const t = getDict(lang).reportMeta;
    const slug = slugFromSegments(p.slug);
    const report = await readReport(slug);
    const result = report?.latest.mobile ?? report?.latest.desktop;
    if (!result) return { title: t.notFound, robots: { index: false } };
    const co2 = formatGrams(result.co2PerVisit, 2, lang);
    const title = fmt(t.pageTitle, { slug, co2, grade: result.grade });
    const description = fmt(t.pageDescription, { slug, co2, mb: (result.totalBytes / 1_000_000).toLocaleString(lang === 'en' ? 'en-GB' : `${lang}-CH`, { maximumFractionDigits: 2 }) });
    const alternates = alternatesFor(lang, `/rapport/${slug}`);
    return {
        title,
        description,
        // Pages générées par les visiteurs : non indexées, mais les liens sont suivis.
        robots: { index: false, follow: true },
        alternates,
        ...social({ title, description, url: alternates.canonical, type: 'article', locale: ogLocale[lang] }),
    };
}

export default async function RapportPage({ params, searchParams }: Props) {
    const slug = slugFromSegments((await params).slug);
    const report = await readReport(slug);
    if (!report || (!report.latest.mobile && !report.latest.desktop)) notFound();
    const vue = (await searchParams).vue === 'desktop' ? 'desktop' : 'mobile';
    return (
        <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#0C0C0C] text-stone-900 dark:text-stone-100">
            <main className="pt-32 pb-20 px-6 max-w-5xl mx-auto">
                <ReportView report={report} initialStrategy={report.latest[vue] ? vue : (report.latest.mobile ? 'mobile' : 'desktop')} />
            </main>
        </div>
    );
}
