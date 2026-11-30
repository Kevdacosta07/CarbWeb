'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CarbonResults } from '@/app/component/CarbonResults';
import type { StoredReport, Strategy } from '@/utils/types';
import { formatBytes, formatDate, formatGrams, GRADE_TEXT_COLORS } from '@/utils/format';

const SITE = 'https://carbweb.ch';

export function ReportView({ report, initialStrategy }: { report: StoredReport; initialStrategy: Strategy }) {
    const router = useRouter();
    const [strategy, setStrategy] = useState<Strategy>(initialStrategy);
    const [busy, setBusy] = useState<Strategy | null>(null);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState('');
    const result = report.latest[strategy];

    const reportUrl = `${SITE}/rapport/${report.slug}`;
    const badgeUrl = `${SITE}/badge/${report.slug}.svg`;
    const widgetCode = `<script src="${SITE}/widget.js" data-page="${report.slug}" defer></script>`;
    const embed = `<a href="${reportUrl}"><img src="${badgeUrl}" alt="Empreinte carbone de ${report.slug}, mesurée par CarbWeb" height="24"></a>`;

    const analyze = async (target: Strategy, force: boolean) => {
        setBusy(target);
        setError('');
        try {
            const res = await fetch('/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: report.url, strategy: target, force }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Analyse impossible');
            setStrategy(target);
            router.refresh();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Analyse impossible');
        } finally {
            setBusy(null);
        }
    };

    const [siteBusy, setSiteBusy] = useState(false);
    const analyzeSite = async () => {
        setSiteBusy(true);
        setError('');
        try {
            const res = await fetch('/api/site', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: report.url }) });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Analyse du site impossible');
            router.push(`/rapport/site/${json.host}`);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Analyse du site impossible');
            setSiteBusy(false);
        }
    };

    const copy = async (text: string, what: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(what);
            setTimeout(() => setCopied(''), 2000);
        } catch { /* presse-papiers indisponible */ }
    };

    const switchTo = (s: Strategy) => {
        if (report.latest[s]) setStrategy(s);
        else analyze(s, false);
    };

    return (
        <div className="space-y-10">
            <header>
                <p className="text-sm text-stone-500 mb-2">Rapport CarbWeb</p>
                <h1 className="text-3xl md:text-5xl font-bold tracking-tight break-words">{report.slug}</h1>
                {result && (
                    <p className="mt-3 text-stone-600 dark:text-stone-400">
                        Analysé le {formatDate(result.analyzedAt)} · <a href={result.url} target="_blank" rel="noreferrer nofollow" className="underline underline-offset-4 hover:text-emerald-600">{result.url}</a>
                    </p>
                )}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                    <div role="tablist" aria-label="Appareil" className="inline-flex rounded-xl border border-stone-200 dark:border-stone-800 p-1">
                        {(['mobile', 'desktop'] as Strategy[]).map((s) => (
                            <button key={s} role="tab" aria-selected={strategy === s} type="button" onClick={() => switchTo(s)} disabled={busy !== null}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${strategy === s ? 'bg-stone-900 text-white dark:bg-white dark:text-stone-900' : 'text-stone-500 hover:text-stone-900 dark:hover:text-white'}`}>
                                {s === 'mobile' ? '📱 Mobile' : '💻 Ordinateur'}{busy === s ? ' …' : ''}
                            </button>
                        ))}
                    </div>
                    <button type="button" onClick={() => analyze(strategy, true)} disabled={busy !== null}
                        className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-200 dark:border-stone-800 hover:border-emerald-500 disabled:opacity-50">
                        {busy ? 'Analyse en cours (environ 20 s)…' : 'Relancer l’analyse'}
                    </button>
                    <button type="button" onClick={analyzeSite} disabled={busy !== null || siteBusy}
                        className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-200 dark:border-stone-800 hover:border-emerald-500 disabled:opacity-50">
                        {siteBusy ? 'Lancement…' : 'Analyser tout le site'}
                    </button>
                </div>
                {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
            </header>

            {result ? <CarbonResults data={result} /> : (
                <p className="text-stone-500">Pas encore d’analyse {strategy === 'mobile' ? 'mobile' : 'ordinateur'} pour cette page.</p>
            )}

            {/* Partage et badge */}
            <section className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6" aria-labelledby="share-title">
                <h2 id="share-title" className="text-xl font-bold mb-4">Partager ce rapport</h2>
                <div className="flex flex-col sm:flex-row gap-3 mb-8">
                    <input readOnly value={reportUrl} aria-label="Adresse du rapport" className="flex-1 min-w-0 px-4 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 font-mono text-sm" />
                    <button type="button" onClick={() => copy(reportUrl, 'lien')} className="px-4 py-2 rounded-xl bg-stone-900 text-white dark:bg-white dark:text-stone-900 text-sm font-medium">
                        {copied === 'lien' ? 'Copié' : 'Copier le lien'}
                    </button>
                </div>
                <h3 className="font-bold mb-2">Badge pour votre site</h3>
                <p className="text-sm text-stone-600 dark:text-stone-400 mb-4">
                    Affichez la note de votre page, par exemple dans le pied de page. Le badge se met à jour à chaque nouvelle analyse.
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/badge/${report.slug}.svg`} alt={`Badge CarbWeb de ${report.slug}`} height={24} className="mb-4" />
                <div className="flex flex-col sm:flex-row gap-3">
                    <textarea readOnly value={embed} rows={3} aria-label="Code HTML du badge" className="flex-1 min-w-0 px-4 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 font-mono text-xs" />
                    <button type="button" onClick={() => copy(embed, 'badge')} className="px-4 py-2 rounded-xl bg-stone-900 text-white dark:bg-white dark:text-stone-900 text-sm font-medium self-start">
                        {copied === 'badge' ? 'Copié' : 'Copier le code'}
                    </button>
                </div>
            </section>

            {/* Widget */}
            <section className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6" aria-labelledby="widget-title">
                <h2 id="widget-title" className="text-xl font-bold mb-2">Afficher la note sur votre site</h2>
                <p className="text-sm text-stone-600 dark:text-stone-400 mb-4">
                    Ajoutez cette ligne avant la fin de la balise <code className="font-mono">&lt;body&gt;</code> : une pastille avec la note apparaît en bas à droite de chaque page. Un clic ouvre le détail et le lien vers ce rapport. <strong>Aperçu en direct : regardez en bas à droite de cet écran.</strong>
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                    <textarea readOnly value={widgetCode} rows={2} aria-label="Code du widget" className="flex-1 min-w-0 px-4 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 font-mono text-xs" />
                    <button type="button" onClick={() => copy(widgetCode, 'widget')} className="px-4 py-2 rounded-xl bg-stone-900 text-white dark:bg-white dark:text-stone-900 text-sm font-medium self-start">
                        {copied === 'widget' ? 'Copié' : 'Copier le code'}
                    </button>
                </div>
                <p className="text-xs text-stone-500 mt-3">
                    Options : <span className="font-mono">data-position=&quot;bottom-left&quot;</span> pour la placer à gauche, <span className="font-mono">data-theme=&quot;light&quot;</span> ou <span className="font-mono">&quot;dark&quot;</span> pour forcer les couleurs. La note se met à jour à chaque nouvelle analyse.
                </p>
            </section>

            {/* Historique */}
            {report.history.length > 1 && (
                <section className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6" aria-labelledby="history-title">
                    <h2 id="history-title" className="text-xl font-bold mb-4">Historique des analyses</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-stone-500 border-b border-stone-200 dark:border-stone-800">
                                    <th scope="col" className="py-2 pr-4 font-medium">Date</th>
                                    <th scope="col" className="py-2 pr-4 font-medium">Appareil</th>
                                    <th scope="col" className="py-2 pr-4 font-medium">Poids</th>
                                    <th scope="col" className="py-2 pr-4 font-medium">CO₂ / visite</th>
                                    <th scope="col" className="py-2 font-medium">Note</th>
                                </tr>
                            </thead>
                            <tbody>
                                {report.history.slice(0, 20).map((h) => (
                                    <tr key={h.date + h.strategy} className="border-b border-stone-100 dark:border-stone-800/60">
                                        <td className="py-2 pr-4 whitespace-nowrap">{formatDate(h.date)}</td>
                                        <td className="py-2 pr-4">{h.strategy === 'mobile' ? 'Mobile' : 'Ordinateur'}</td>
                                        <td className="py-2 pr-4 font-mono">{formatBytes(h.totalBytes)}</td>
                                        <td className="py-2 pr-4 font-mono">{formatGrams(h.co2PerVisit)}</td>
                                        <td className={`py-2 font-bold ${GRADE_TEXT_COLORS[h.grade] || ''}`}>{h.grade}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {/* Appel à l'action */}
            <section className="rounded-3xl p-8 bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900">
                <h2 className="text-2xl font-bold mb-2">Besoin d’aide pour alléger votre site ?</h2>
                <p className="text-stone-300 dark:text-stone-600 mb-6 max-w-2xl">
                    CarbWeb est développé par Helveit, agence web à Genève. Nous pouvons appliquer ces corrections ou refaire un site léger, rapide et bien référencé.
                </p>
                <a href="https://helveit.ch/contact?source=carbweb" className="inline-block px-5 py-3 rounded-xl bg-emerald-500 text-stone-950 font-semibold hover:bg-emerald-400">
                    Demander un devis à Helveit
                </a>
            </section>
        </div>
    );
}
