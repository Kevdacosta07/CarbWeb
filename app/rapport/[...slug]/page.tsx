import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { readReport, slugFromSegments } from '@/utils/reportStore';
import { formatGrams } from '@/utils/format';
import { ReportView } from './ReportView';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string[] }>; searchParams: Promise<{ vue?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const slug = slugFromSegments((await params).slug);
    const report = await readReport(slug);
    const result = report?.latest.mobile ?? report?.latest.desktop;
    if (!result) return { title: 'Rapport introuvable', robots: { index: false } };
    const title = `Empreinte carbone de ${slug} : ${formatGrams(result.co2PerVisit)} de CO₂ par visite (note ${result.grade})`;
    const description = `Mesuré par CarbWeb : ${slug} pèse ${(result.totalBytes / 1_000_000).toLocaleString('fr-CH', { maximumFractionDigits: 2 })} Mo et émet ${formatGrams(result.co2PerVisit)} de CO₂ par visite. Corrections possibles, détail des fichiers et badge à intégrer.`;
    return {
        title,
        description,
        // Pages générées par les visiteurs : non indexées, mais les liens sont suivis.
        robots: { index: false, follow: true },
        alternates: { canonical: `/rapport/${slug}` },
        openGraph: { title, description, url: `https://carbweb.ch/rapport/${slug}`, type: 'article', locale: 'fr_CH' },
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
