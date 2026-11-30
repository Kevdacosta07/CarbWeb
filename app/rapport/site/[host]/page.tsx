import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hostFor, readSite } from '@/utils/siteStore';
import { formatGrams } from '@/utils/format';
import { SiteReportView } from './SiteReportView';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ host: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const host = hostFor(decodeURIComponent((await params).host));
    const site = host ? await readSite(host) : null;
    if (!site) return { title: 'Rapport introuvable', robots: { index: false } };
    const s = site.summary;
    const title = s
        ? `Empreinte carbone du site ${host} : ${formatGrams(s.avgCo2)} par page en moyenne (note ${s.grade})`
        : `Analyse du site ${host} en cours`;
    return {
        title,
        description: s ? `Moyenne de ${s.pagesMeasured} pages mesurées par CarbWeb, avec les corrections communes à plusieurs pages.` : undefined,
        robots: { index: false, follow: true },
        alternates: { canonical: `/rapport/site/${host}` },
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
