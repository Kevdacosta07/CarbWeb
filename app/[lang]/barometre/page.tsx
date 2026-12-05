import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import barometre from '@/content/barometre.json';
import sitesFile from '@/content/barometre-sites.json';
import { formatBytes, formatGrams, formatDate, GRADE_TEXT_COLORS } from '@/utils/format';
import { MEDIAN_CO2 } from '@/utils/CarbonCalculator';
import { alternatesFor, fmt, isLocale, ogLocale, type Locale } from '@/i18n/config';
import { getDict } from '@/i18n/get';
import { Rich } from '@/i18n/Rich';
import { Icon } from '@/app/component/Icon';
import { social } from '@/utils/seo';

type Row = {
    code: string; name: string; url: string; finalUrl?: string; error?: boolean;
    totalBytes?: number; requests?: number; co2PerVisit?: number; co2PerVisitSwiss?: number; grade?: string;
    performance?: number; isGreenHosted?: boolean; hostedBy?: string | null; potentialGrade?: string | null; potentialSavingsBytes?: number;
    images?: number; javascript?: number;
};
type Edition = { id: string; date: string; title: string; strategy: string; results: Row[] };

const editions = (barometre as { editions: Edition[] }).editions;
const latest = editions[0];

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { lang } = await params;
    if (!isLocale(lang)) return {};
    const t = getDict(lang).barometer;
    const alternates = alternatesFor(lang, '/barometre');
    return {
        title: t.metaTitle,
        description: t.metaDescription,
        alternates,
        ...social({ title: t.ogTitle, description: t.ogDescription, url: alternates.canonical, type: 'article', locale: ogLocale[lang] }),
    };
}

function median(values: number[]): number {
    const s = [...values].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const card = 'bg-white dark:bg-stone-900 rounded-3xl p-6 border border-stone-200 dark:border-stone-800';

export default async function BarometrePage({ params }: Props) {
    const { lang: raw } = await params;
    if (!isLocale(raw)) notFound();
    const lang = raw as Locale;
    const t = getDict(lang).barometer;
    const name = (r: Row) => t.cantons[r.code] || r.name;
    const g = (v: number) => formatGrams(v, 2, lang);

    const rows = (latest?.results || []).filter((r) => !r.error && typeof r.co2PerVisit === 'number')
        .sort((a, b) => a.co2PerVisit! - b.co2PerVisit!);
    const failed = (latest?.results || []).filter((r) => r.error);

    return (
        <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#0C0C0C] text-stone-900 dark:text-stone-100">
            <main className="pt-32 pb-20 px-6 max-w-6xl mx-auto">
                <div className="text-center mb-16">
                    <div className="mb-6 inline-flex items-center px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 text-xs font-bold uppercase tracking-widest">
                        {latest ? fmt(t.edition, { date: formatDate(latest.date, lang, false) }) : t.preparing}
                    </div>
                    <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight">
                        {t.titleA} <span className="text-emerald-600 dark:text-emerald-500">{t.titleB}</span>
                    </h1>
                    <p className="text-xl text-stone-600 dark:text-stone-400 max-w-3xl mx-auto leading-relaxed">{t.intro}</p>
                </div>

                {!latest || rows.length === 0 ? (
                    <div className={`${card} text-center`}>
                        <p className="text-lg">{fmt(t.emptyA, { count: sitesFile.sites.length })}</p>
                        <p className="text-stone-500 mt-2"><Rich text={t.emptyB} lang={lang} /></p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
                            {[
                                { label: t.statMedian, value: g(median(rows.map((r) => r.co2PerVisit!))), sub: fmt(t.statMedianSub, { web: g(MEDIAN_CO2) }) },
                                { label: t.statWeight, value: formatBytes(median(rows.map((r) => r.totalBytes!)), lang), sub: t.statWeightSub },
                                { label: t.statLightest, value: name(rows[0]), sub: fmt(t.statLightestSub, { co2: g(rows[0].co2PerVisit!), grade: rows[0].grade! }) },
                                { label: t.statGreen, value: `${rows.filter((r) => r.isGreenHosted).length} / ${rows.length}`, sub: t.statGreenSub },
                            ].map((s) => (
                                <div key={s.label} className={card}>
                                    <div className="text-xs uppercase tracking-wider text-stone-500 mb-2">{s.label}</div>
                                    <div className="text-2xl font-bold">{s.value}</div>
                                    <div className="text-xs text-stone-500 mt-1">{s.sub}</div>
                                </div>
                            ))}
                        </div>

                        <div className={`${card} overflow-x-auto`}>
                            <table className="w-full text-sm">
                                <caption className="sr-only">{t.caption}</caption>
                                <thead>
                                    <tr className="text-left text-stone-500 border-b border-stone-200 dark:border-stone-800">
                                        <th scope="col" className="py-3 pr-3 font-medium">#</th>
                                        <th scope="col" className="py-3 pr-3 font-medium">{t.colCanton}</th>
                                        <th scope="col" className="py-3 pr-3 font-medium">{t.colGrade}</th>
                                        <th scope="col" className="py-3 pr-3 font-medium">{t.colCo2}</th>
                                        <th scope="col" className="py-3 pr-3 font-medium">{t.colSwiss}</th>
                                        <th scope="col" className="py-3 pr-3 font-medium">{t.colWeight}</th>
                                        <th scope="col" className="py-3 pr-3 font-medium">{t.colGreen}</th>
                                        <th scope="col" className="py-3 font-medium">{t.colAfter}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((r, i) => (
                                        <tr key={r.code} className="border-b border-stone-100 dark:border-stone-800/60">
                                            <td className="py-3 pr-3 text-stone-400">{i + 1}</td>
                                            <th scope="row" className="py-3 pr-3 font-medium text-left">
                                                <a href={r.finalUrl || r.url} target="_blank" rel="noreferrer nofollow" className="hover:text-emerald-600">{name(r)}</a>
                                                <span className="text-stone-400 ml-2 text-xs">{r.code}</span>
                                            </th>
                                            <td className={`py-3 pr-3 font-bold ${GRADE_TEXT_COLORS[r.grade!] || ''}`}>{r.grade}</td>
                                            <td className="py-3 pr-3 font-mono">{g(r.co2PerVisit!)}</td>
                                            <td className="py-3 pr-3 font-mono text-stone-500">{g(r.co2PerVisitSwiss!)}</td>
                                            <td className="py-3 pr-3 font-mono">{formatBytes(r.totalBytes!, lang)}</td>
                                            <td className="py-3 pr-3">{r.isGreenHosted ? <span className="inline-flex text-emerald-600 dark:text-emerald-400" title="Green Web Foundation"><Icon name="leaf" className="w-5 h-5" /></span> : '-'}</td>
                                            <td className="py-3">
                                                {r.potentialGrade && r.potentialGrade !== r.grade
                                                    ? <span><span className={`font-bold ${GRADE_TEXT_COLORS[r.potentialGrade] || ''}`}>{r.potentialGrade}</span> <span className="text-xs text-stone-500">(−{formatBytes(r.potentialSavingsBytes || 0, lang)})</span></span>
                                                    : <span className="text-stone-400">—</span>}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {failed.length > 0 && (
                                <p className="text-xs text-stone-500 mt-4">{fmt(t.failed, { list: failed.map(name).join(', ') })}</p>
                            )}
                        </div>
                    </>
                )}

                <section className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className={card}>
                        <h2 className="text-xl font-bold mb-3">{t.methodTitle}</h2>
                        <ul className="text-sm text-stone-600 dark:text-stone-400 space-y-2 list-disc pl-5">
                            {t.method.map((m) => <li key={m}>{m}</li>)}
                        </ul>
                        <p className="text-sm mt-4"><Rich text={t.methodLink} lang={lang} /></p>
                    </div>
                    <div className={card}>
                        <h2 className="text-xl font-bold mb-3">{t.useTitle}</h2>
                        <p className="text-sm text-stone-600 dark:text-stone-400 mb-3">{t.useText}</p>
                        <code className="block text-xs font-mono bg-stone-50 dark:bg-stone-800 rounded-xl p-3 break-all">https://carbweb.ch/api/barometre</code>
                        <p className="text-sm text-stone-600 dark:text-stone-400 mt-4"><Rich text={t.contact} lang={lang} /></p>
                    </div>
                </section>
            </main>
        </div>
    );
}
