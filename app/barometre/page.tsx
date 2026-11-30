import type { Metadata } from 'next';
import Link from 'next/link';
import barometre from '@/content/barometre.json';
import sitesFile from '@/content/barometre-sites.json';
import { formatBytes, formatGrams, formatDate, GRADE_TEXT_COLORS } from '@/utils/format';
import { MEDIAN_CO2 } from '@/utils/CarbonCalculator';

type Row = {
    code: string; name: string; url: string; finalUrl?: string; error?: boolean;
    totalBytes?: number; requests?: number; co2PerVisit?: number; co2PerVisitSwiss?: number; grade?: string;
    performance?: number; isGreenHosted?: boolean; hostedBy?: string | null; potentialGrade?: string | null; potentialSavingsBytes?: number;
    images?: number; javascript?: number;
};
type Edition = { id: string; date: string; title: string; strategy: string; results: Row[] };

const editions = (barometre as { editions: Edition[] }).editions;
const latest = editions[0];

export const metadata: Metadata = {
    title: 'Baromètre : l’empreinte carbone des sites des 26 cantons suisses',
    description: 'CarbWeb mesure le poids et l’empreinte carbone des sites officiels des 26 cantons suisses avec le modèle Sustainable Web Design v4. Classement, méthode et corrections possibles.',
    alternates: { canonical: '/barometre' },
    openGraph: {
        title: 'Baromètre CarbWeb des sites cantonaux suisses',
        description: 'Quel canton a le site le plus léger ? Classement par grammes de CO₂ par visite.',
        url: 'https://carbweb.ch/barometre',
        type: 'article',
        locale: 'fr_CH',
    },
};

function median(values: number[]): number {
    const s = [...values].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const card = 'bg-white dark:bg-stone-900 rounded-3xl p-6 border border-stone-200 dark:border-stone-800';

export default function BarometrePage() {
    const rows = (latest?.results || []).filter((r) => !r.error && typeof r.co2PerVisit === 'number')
        .sort((a, b) => (a.co2PerVisit! - b.co2PerVisit!));
    const failed = (latest?.results || []).filter((r) => r.error);

    return (
        <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#0C0C0C] text-stone-900 dark:text-stone-100">
            <main className="pt-32 pb-20 px-6 max-w-6xl mx-auto">
                <div className="text-center mb-16">
                    <div className="mb-6 inline-flex items-center px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 text-xs font-bold uppercase tracking-widest">
                        {latest ? `Édition du ${formatDate(latest.date).split(' à ')[0]}` : 'Première édition en préparation'}
                    </div>
                    <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight">
                        Baromètre des sites <span className="text-emerald-600 dark:text-emerald-500">cantonaux</span>
                    </h1>
                    <p className="text-xl text-stone-600 dark:text-stone-400 max-w-3xl mx-auto leading-relaxed">
                        Le poids et l’empreinte carbone de la page d’accueil des sites officiels des 26 cantons suisses, mesurés sur mobile avec la même méthode que chaque analyse CarbWeb.
                    </p>
                </div>

                {!latest || rows.length === 0 ? (
                    <div className={`${card} text-center`}>
                        <p className="text-lg">La première mesure des {sitesFile.sites.length} sites est en cours de préparation.</p>
                        <p className="text-stone-500 mt-2">En attendant, vous pouvez <Link href="/" className="text-emerald-600 underline underline-offset-4">mesurer n’importe quelle page</Link>.</p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
                            {[
                                { label: 'Médiane des cantons', value: formatGrams(median(rows.map((r) => r.co2PerVisit!))), sub: `par visite (web : ${formatGrams(MEDIAN_CO2)})` },
                                { label: 'Poids médian', value: formatBytes(median(rows.map((r) => r.totalBytes!))), sub: 'page d’accueil sur mobile' },
                                { label: 'Le plus léger', value: rows[0].name, sub: `${formatGrams(rows[0].co2PerVisit!)} · note ${rows[0].grade}` },
                                { label: 'Hébergement vert', value: `${rows.filter((r) => r.isGreenHosted).length} / ${rows.length}`, sub: 'selon la Green Web Foundation' },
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
                                <caption className="sr-only">Classement des sites cantonaux par grammes de CO₂ par visite, du plus léger au plus lourd</caption>
                                <thead>
                                    <tr className="text-left text-stone-500 border-b border-stone-200 dark:border-stone-800">
                                        <th scope="col" className="py-3 pr-3 font-medium">#</th>
                                        <th scope="col" className="py-3 pr-3 font-medium">Canton</th>
                                        <th scope="col" className="py-3 pr-3 font-medium">Note</th>
                                        <th scope="col" className="py-3 pr-3 font-medium">CO₂ / visite</th>
                                        <th scope="col" className="py-3 pr-3 font-medium">Électricité CH</th>
                                        <th scope="col" className="py-3 pr-3 font-medium">Poids</th>
                                        <th scope="col" className="py-3 pr-3 font-medium">Vert</th>
                                        <th scope="col" className="py-3 font-medium">Après corrections</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((r, i) => (
                                        <tr key={r.code} className="border-b border-stone-100 dark:border-stone-800/60">
                                            <td className="py-3 pr-3 text-stone-400">{i + 1}</td>
                                            <th scope="row" className="py-3 pr-3 font-medium text-left">
                                                <a href={r.finalUrl || r.url} target="_blank" rel="noreferrer nofollow" className="hover:text-emerald-600">{r.name}</a>
                                                <span className="text-stone-400 ml-2 text-xs">{r.code}</span>
                                            </th>
                                            <td className={`py-3 pr-3 font-bold ${GRADE_TEXT_COLORS[r.grade!] || ''}`}>{r.grade}</td>
                                            <td className="py-3 pr-3 font-mono">{formatGrams(r.co2PerVisit!)}</td>
                                            <td className="py-3 pr-3 font-mono text-stone-500">{formatGrams(r.co2PerVisitSwiss!)}</td>
                                            <td className="py-3 pr-3 font-mono">{formatBytes(r.totalBytes!)}</td>
                                            <td className="py-3 pr-3">{r.isGreenHosted ? '🌱' : '—'}</td>
                                            <td className="py-3">
                                                {r.potentialGrade && r.potentialGrade !== r.grade
                                                    ? <span><span className={`font-bold ${GRADE_TEXT_COLORS[r.potentialGrade] || ''}`}>{r.potentialGrade}</span> <span className="text-xs text-stone-500">(−{formatBytes(r.potentialSavingsBytes || 0)})</span></span>
                                                    : <span className="text-stone-400">—</span>}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {failed.length > 0 && (
                                <p className="text-xs text-stone-500 mt-4">Non mesurés lors de cette édition (site inaccessible pour PageSpeed Insights) : {failed.map((f) => f.name).join(', ')}.</p>
                            )}
                        </div>
                    </>
                )}

                <section className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className={card}>
                        <h2 className="text-xl font-bold mb-3">Méthode</h2>
                        <ul className="text-sm text-stone-600 dark:text-stone-400 space-y-2 list-disc pl-5">
                            <li>Page d’accueil de chaque site officiel, chargée par Google PageSpeed Insights en simulation mobile.</li>
                            <li>CO₂ calculé avec CO2.js et le modèle Sustainable Web Design v4 (moyenne mondiale de l’électricité), note officielle A+ à F.</li>
                            <li>La colonne « Électricité CH » recalcule le même poids avec l’intensité carbone de l’électricité suisse.</li>
                            <li>« Après corrections » : note estimée si les images, le JavaScript et le CSS signalés par Lighthouse étaient optimisés.</li>
                            <li>Une seule mesure par site et par édition : un résultat peut varier de quelques pourcents d’un jour à l’autre.</li>
                        </ul>
                        <p className="text-sm mt-4"><Link href="/methodologie" className="text-emerald-600 underline underline-offset-4">Lire la méthodologie complète</Link></p>
                    </div>
                    <div className={card}>
                        <h2 className="text-xl font-bold mb-3">Utiliser ces chiffres</h2>
                        <p className="text-sm text-stone-600 dark:text-stone-400 mb-3">
                            Les données sont libres de reprise avec la mention « Baromètre CarbWeb » et un lien vers cette page. Elles sont aussi disponibles en JSON :
                        </p>
                        <code className="block text-xs font-mono bg-stone-50 dark:bg-stone-800 rounded-xl p-3 break-all">https://carbweb.ch/api/barometre</code>
                        <p className="text-sm text-stone-600 dark:text-stone-400 mt-4">
                            Une question, un site à ajouter ou une erreur ? <a href="mailto:contact@helveit.ch" className="text-emerald-600 underline underline-offset-4">contact@helveit.ch</a>
                        </p>
                    </div>
                </section>
            </main>
        </div>
    );
}
