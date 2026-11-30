'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { SiteReport } from '@/utils/types';
import { formatBytes, formatDate, formatGrams, shortUrl, GRADE_TEXT_COLORS } from '@/utils/format';

const SITE = 'https://carbweb.ch';
const card = 'bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6';
const KIND: Record<string, string> = { images: 'Image', javascript: 'JavaScript', css: 'CSS', fonts: 'Police' };

function pathOf(url: string): string {
    try { return new URL(url).pathname || '/'; } catch { return url; }
}

export function SiteReportView({ initial }: { initial: SiteReport }) {
    const [site, setSite] = useState(initial);
    const [copied, setCopied] = useState('');
    const [error, setError] = useState('');
    const [starting, setStarting] = useState(false);

    useEffect(() => {
        if (site.status !== 'running') return;
        const id = setInterval(async () => {
            try {
                const res = await fetch(`/api/site?url=${encodeURIComponent(site.host)}`, { cache: 'no-store' });
                if (res.ok) setSite(await res.json());
            } catch { /* réessai au prochain tour */ }
        }, 4000);
        return () => clearInterval(id);
    }, [site.status, site.host]);

    const restart = async () => {
        setStarting(true);
        setError('');
        try {
            const res = await fetch('/api/site', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: site.host }) });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Analyse impossible');
            if (json.reused && json.status === 'done') setError('Ce site a déjà été analysé il y a moins de 24 heures.');
            const fresh = await fetch(`/api/site?url=${encodeURIComponent(site.host)}`, { cache: 'no-store' });
            if (fresh.ok) setSite(await fresh.json());
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Analyse impossible');
        } finally {
            setStarting(false);
        }
    };

    const copy = async (text: string, what: string) => {
        try { await navigator.clipboard.writeText(text); setCopied(what); setTimeout(() => setCopied(''), 2000); } catch { /* indisponible */ }
    };

    const done = site.pages.filter((p) => p.status === 'done' || p.status === 'error').length;
    const total = site.pages.length;
    const s = site.summary;
    const reportUrl = `${SITE}/rapport/site/${site.host}`;
    const widgetCode = `<script src="${SITE}/widget.js" data-page="${site.host}" defer></script>`;
    const embed = `<a href="${reportUrl}"><img src="${SITE}/badge/${site.host}.svg" alt="Empreinte carbone de ${site.host}, mesurée par CarbWeb" height="24"></a>`;

    return (
        <div className="space-y-8">
            <header>
                <p className="text-sm text-stone-500 mb-2">Rapport CarbWeb · site entier</p>
                <h1 className="text-3xl md:text-5xl font-bold tracking-tight break-words">{site.host}</h1>
                <p className="mt-3 text-stone-600 dark:text-stone-400">
                    {site.status === 'running' ? `Analyse lancée le ${formatDate(site.startedAt)}` : site.finishedAt ? `Analysé le ${formatDate(site.finishedAt)}` : ''}
                    {total > 0 && ` · ${total} pages choisies ${site.source === 'sitemap' ? 'dans le plan du site' : site.source === 'liens' ? 'parmi les liens de l’accueil' : ''}`}
                </p>
                {site.status !== 'running' && (
                    <button type="button" onClick={restart} disabled={starting}
                        className="mt-5 px-4 py-2 rounded-xl text-sm font-medium border border-stone-200 dark:border-stone-800 hover:border-emerald-500 disabled:opacity-50">
                        {starting ? 'Lancement…' : 'Relancer l’analyse du site'}
                    </button>
                )}
                {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
                {site.status === 'error' && site.error && <p role="alert" className="mt-3 text-sm text-red-600">{site.error}</p>}
            </header>

            {site.status === 'running' && (
                <section className={card} aria-live="polite">
                    <div className="flex justify-between text-sm mb-2">
                        <span className="font-medium">{total === 0 ? 'Recherche des pages du site…' : `Mesure des pages : ${done} sur ${total}`}</span>
                        <span className="text-stone-500">environ {Math.max(1, Math.ceil(((total || 12) - done) * 25 / 2 / 60))} min</span>
                    </div>
                    <div className="h-2 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 transition-all duration-700" style={{ width: `${total ? Math.max(4, (done / total) * 100) : 4}%` }} />
                    </div>
                    <p className="text-xs text-stone-500 mt-3">Vous pouvez fermer cette page et revenir plus tard : l’analyse continue.</p>
                </section>
            )}

            {s && (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className={`${card} flex flex-col items-center justify-center text-center`}>
                            <div className={`text-8xl font-bold tracking-tighter ${GRADE_TEXT_COLORS[s.grade] || ''}`}>{s.grade}</div>
                            <div className="text-sm text-stone-500 mt-2">Note moyenne du site</div>
                        </div>
                        <div className={`${card} md:col-span-2`}>
                            <h2 className="text-stone-500 font-medium text-sm uppercase tracking-wider">Moyenne par page</h2>
                            <div className="mt-2 flex items-baseline gap-2">
                                <span className="text-4xl font-bold">{formatGrams(s.avgCo2)}</span>
                                <span className="text-stone-500">de CO₂ par visite</span>
                            </div>
                            <ul className="mt-4 text-sm text-stone-600 dark:text-stone-400 space-y-1">
                                <li>Poids moyen : <strong>{formatBytes(s.avgBytes)}</strong> · médiane : {formatGrams(s.medianCo2)} · {s.pagesMeasured} pages mesurées</li>
                                <li>🇨🇭 Avec l’électricité suisse : environ <strong>{formatGrams(s.avgCo2Swiss)}</strong></li>
                                <li>{site.isGreenHosted ? `🌱 Hébergement vert${site.hostedBy ? ` (${site.hostedBy})` : ''}` : '🏢 Hébergement non reconnu vert par la Green Web Foundation'}</li>
                                {s.potentialGrade && s.potentialAvgCo2 !== null && (
                                    <li>Après corrections : <strong className={GRADE_TEXT_COLORS[s.potentialGrade]}>{s.potentialGrade}</strong>, {formatGrams(s.potentialAvgCo2)} en moyenne</li>
                                )}
                            </ul>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Link href={`/rapport/${s.heaviest.slug}`} className={`${card} hover:border-emerald-500/50`}>
                            <div className="text-xs uppercase tracking-wider text-stone-500 mb-1">Page la plus lourde</div>
                            <div className="font-bold truncate">{pathOf(s.heaviest.url)}</div>
                            <div className="text-sm text-stone-500">{formatGrams(s.heaviest.co2PerVisit)} · {formatBytes(s.heaviest.totalBytes)}</div>
                        </Link>
                        <Link href={`/rapport/${s.lightest.slug}`} className={`${card} hover:border-emerald-500/50`}>
                            <div className="text-xs uppercase tracking-wider text-stone-500 mb-1">Page la plus légère</div>
                            <div className="font-bold truncate">{pathOf(s.lightest.url)}</div>
                            <div className="text-sm text-stone-500">{formatGrams(s.lightest.co2PerVisit)} · {formatBytes(s.lightest.totalBytes)}</div>
                        </Link>
                    </div>

                    {s.sharedFixes.length > 0 && (
                        <section className={card} aria-labelledby="shared-title">
                            <h2 id="shared-title" className="text-xl font-bold mb-2">Corrections qui profitent à plusieurs pages</h2>
                            <p className="text-sm text-stone-600 dark:text-stone-400 mb-4">Ces fichiers sont chargés sur plusieurs pages mesurées : les corriger une fois allège tout le site.</p>
                            <ul className="space-y-2">
                                {s.sharedFixes.map((f) => (
                                    <li key={f.url} className="flex justify-between gap-4 text-sm">
                                        <span className="truncate font-mono text-xs text-stone-600 dark:text-stone-400" title={f.url}>
                                            <span className="font-sans font-medium text-stone-900 dark:text-stone-100 mr-2">{KIND[f.kind] || f.kind}</span>{shortUrl(f.url)}
                                        </span>
                                        <span className="shrink-0 font-mono text-xs">−{formatBytes(f.wastedBytes)} × {f.pages} pages</span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </>
            )}

            {total > 0 && (
                <section className={card} aria-labelledby="pages-title">
                    <h2 id="pages-title" className="text-xl font-bold mb-4">Pages mesurées</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-stone-500 border-b border-stone-200 dark:border-stone-800">
                                    <th scope="col" className="py-2 pr-4 font-medium">Page</th>
                                    <th scope="col" className="py-2 pr-4 font-medium">Note</th>
                                    <th scope="col" className="py-2 pr-4 font-medium">CO₂ / visite</th>
                                    <th scope="col" className="py-2 font-medium">Poids</th>
                                </tr>
                            </thead>
                            <tbody>
                                {[...site.pages].sort((a, b) => (b.co2PerVisit ?? -1) - (a.co2PerVisit ?? -1)).map((p) => (
                                    <tr key={p.url} className="border-b border-stone-100 dark:border-stone-800/60">
                                        <td className="py-2 pr-4 max-w-[16rem] truncate">
                                            {p.status === 'done'
                                                ? <Link href={`/rapport/${p.slug}`} className="hover:text-emerald-600" title={p.url}>{pathOf(p.url)}</Link>
                                                : <span title={p.url}>{pathOf(p.url)}</span>}
                                        </td>
                                        {p.status === 'done' ? (
                                            <>
                                                <td className={`py-2 pr-4 font-bold ${GRADE_TEXT_COLORS[p.grade!] || ''}`}>{p.grade}</td>
                                                <td className="py-2 pr-4 font-mono">{formatGrams(p.co2PerVisit!)}</td>
                                                <td className="py-2 font-mono">{formatBytes(p.totalBytes!)}</td>
                                            </>
                                        ) : (
                                            <td colSpan={3} className="py-2 text-stone-500 text-xs">
                                                {p.status === 'pending' ? 'En attente' : p.status === 'running' ? 'Mesure en cours…' : `Non mesurée : ${p.error || 'erreur'}`}
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <p className="text-xs text-stone-500 mt-4">
                        La moyenne donne le même poids à chaque page. Elle ne tient pas compte du trafic réel de chaque page. <Link href="/methodologie#site" className="underline underline-offset-4">En savoir plus</Link>
                    </p>
                </section>
            )}

            {s && (
                <section className={card} aria-labelledby="share-title">
                    <h2 id="share-title" className="text-xl font-bold mb-4">Afficher la note du site</h2>
                    <p className="text-sm text-stone-600 dark:text-stone-400 mb-4">Le widget et le badge de <span className="font-mono">{site.host}</span> affichent la moyenne du site. Aperçu en direct en bas à droite de cet écran.</p>
                    <div className="space-y-3">
                        {[
                            { label: 'Lien du rapport', value: reportUrl, key: 'lien' },
                            { label: 'Widget', value: widgetCode, key: 'widget' },
                            { label: 'Badge', value: embed, key: 'badge' },
                        ].map((row) => (
                            <div key={row.key} className="flex flex-col sm:flex-row gap-3">
                                <input readOnly value={row.value} aria-label={row.label} className="flex-1 min-w-0 px-4 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 font-mono text-xs" />
                                <button type="button" onClick={() => copy(row.value, row.key)} className="px-4 py-2 rounded-xl bg-stone-900 text-white dark:bg-white dark:text-stone-900 text-sm font-medium sm:w-44">
                                    {copied === row.key ? 'Copié' : `Copier : ${row.label.toLowerCase()}`}
                                </button>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
