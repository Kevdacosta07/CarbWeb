'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { SiteReport } from '@/utils/types';
import { formatBytes as fb, formatDate, formatGrams as fg, shortUrl, GRADE_TEXT_COLORS } from '@/utils/format';
import { useLocale } from '@/i18n/LocaleProvider';
import { fmt, localePath } from '@/i18n/config';
import { codeFromMessage, errorText } from '@/i18n/errors';
import { Rich } from '@/i18n/Rich';

const SITE = 'https://carbweb.ch';
const card = 'bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6';

function pathOf(url: string): string {
    try { return new URL(url).pathname || '/'; } catch { return url; }
}

export function SiteReportView({ initial }: { initial: SiteReport }) {
    const [site, setSite] = useState(initial);
    const { lang, t: ui } = useLocale();
    const t = ui.site;
    const formatBytes = (b: number) => fb(b, lang);
    const formatGrams = (g: number) => fg(g, 2, lang);
    const KIND = t.kinds as Record<string, string>;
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
            if (!res.ok) { setError(errorText(ui, json.code, json.error)); return; }
            if (json.reused && json.status === 'done') setError(ui.errors.alreadyAnalyzed);
            const fresh = await fetch(`/api/site?url=${encodeURIComponent(site.host)}`, { cache: 'no-store' });
            if (fresh.ok) setSite(await fresh.json());
        } catch {
            setError(ui.errors.network);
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
    const reportUrl = `${SITE}${localePath(lang, `/rapport/site/${site.host}`)}`;
    const langQuery = lang === 'fr' ? '' : `?lang=${lang}`;
    const widgetCode = `<script src="${SITE}/widget.js" data-page="${site.host}"${lang === 'fr' ? '' : ` data-lang="${lang}"`} defer></script>`;
    const embed = `<a href="${reportUrl}"><img src="${SITE}/badge/${site.host}.svg${langQuery}" alt="${fmt(ui.report.badgeAlt, { slug: site.host })}" height="24"></a>`;

    return (
        <div className="space-y-8">
            <header>
                <p className="text-sm text-stone-500 mb-2">{t.kicker}</p>
                <h1 className="text-3xl md:text-5xl font-bold tracking-tight break-words">{site.host}</h1>
                <p className="mt-3 text-stone-600 dark:text-stone-400">
                    {site.status === 'running' ? fmt(t.startedOn, { date: formatDate(site.startedAt, lang) }) : site.finishedAt ? fmt(ui.report.analyzedOn, { date: formatDate(site.finishedAt, lang) }) : ''}
                    {total > 0 && ` · ${fmt(site.source === 'sitemap' ? t.pagesChosenSitemap : site.source === 'liens' ? t.pagesChosenLinks : t.pagesChosen, { count: total })}`}
                </p>
                {site.status !== 'running' && (
                    <button type="button" onClick={restart} disabled={starting}
                        className="mt-5 px-4 py-2 rounded-xl text-sm font-medium border border-stone-200 dark:border-stone-800 hover:border-emerald-500 disabled:opacity-50">
                        {starting ? ui.report.launching : t.rerun}
                    </button>
                )}
                {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
                {site.status === 'error' && site.error && <p role="alert" className="mt-3 text-sm text-red-600">{/interrompue/i.test(site.error) ? ui.errors.siteInterrupted : errorText(ui, codeFromMessage(site.error), site.error)}</p>}
            </header>

            {site.status === 'running' && (
                <section className={card} aria-live="polite">
                    <div className="flex justify-between text-sm mb-2">
                        <span className="font-medium">{total === 0 ? t.discovering : fmt(t.progress, { done, total })}</span>
                        <span className="text-stone-500">{fmt(t.eta, { min: Math.max(1, Math.ceil(((total || 12) - done) * 25 / 2 / 60)) })}</span>
                    </div>
                    <div className="h-2 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 transition-all duration-700" style={{ width: `${total ? Math.max(4, (done / total) * 100) : 4}%` }} />
                    </div>
                    <p className="text-xs text-stone-500 mt-3">{t.leave}</p>
                </section>
            )}

            {s && (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className={`${card} flex flex-col items-center justify-center text-center`}>
                            <div className={`text-8xl font-bold tracking-tighter ${GRADE_TEXT_COLORS[s.grade] || ''}`}>{s.grade}</div>
                            <div className="text-sm text-stone-500 mt-2">{t.avgGrade}</div>
                        </div>
                        <div className={`${card} md:col-span-2`}>
                            <h2 className="text-stone-500 font-medium text-sm uppercase tracking-wider">{t.avgTitle}</h2>
                            <div className="mt-2 flex items-baseline gap-2">
                                <span className="text-4xl font-bold">{formatGrams(s.avgCo2)}</span>
                                <span className="text-stone-500">{t.perVisit}</span>
                            </div>
                            <ul className="mt-4 text-sm text-stone-600 dark:text-stone-400 space-y-1">
                                <li><Rich text={fmt(t.avgLine, { weight: formatBytes(s.avgBytes), median: formatGrams(s.medianCo2), count: s.pagesMeasured })} lang={lang} /></li>
                                <li><Rich text={fmt(t.swiss, { value: formatGrams(s.avgCo2Swiss) })} lang={lang} /></li>
                                <li>{site.isGreenHosted ? fmt(t.green, { host: site.hostedBy ? ` (${site.hostedBy})` : '' }) : t.notGreen}</li>
                                {s.potentialGrade && s.potentialAvgCo2 !== null && (
                                    <li><Rich text={fmt(t.after, { grade: s.potentialGrade, value: formatGrams(s.potentialAvgCo2) })} lang={lang} /></li>
                                )}
                            </ul>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Link href={localePath(lang, `/rapport/${s.heaviest.slug}`)} className={`${card} hover:border-emerald-500/50`}>
                            <div className="text-xs uppercase tracking-wider text-stone-500 mb-1">{t.heaviest}</div>
                            <div className="font-bold truncate">{pathOf(s.heaviest.url)}</div>
                            <div className="text-sm text-stone-500">{formatGrams(s.heaviest.co2PerVisit)} · {formatBytes(s.heaviest.totalBytes)}</div>
                        </Link>
                        <Link href={localePath(lang, `/rapport/${s.lightest.slug}`)} className={`${card} hover:border-emerald-500/50`}>
                            <div className="text-xs uppercase tracking-wider text-stone-500 mb-1">{t.lightest}</div>
                            <div className="font-bold truncate">{pathOf(s.lightest.url)}</div>
                            <div className="text-sm text-stone-500">{formatGrams(s.lightest.co2PerVisit)} · {formatBytes(s.lightest.totalBytes)}</div>
                        </Link>
                    </div>

                    {s.sharedFixes.length > 0 && (
                        <section className={card} aria-labelledby="shared-title">
                            <h2 id="shared-title" className="text-xl font-bold mb-2">{t.sharedTitle}</h2>
                            <p className="text-sm text-stone-600 dark:text-stone-400 mb-4">{t.sharedText}</p>
                            <ul className="space-y-2">
                                {s.sharedFixes.map((f) => (
                                    <li key={f.url} className="flex justify-between gap-4 text-sm">
                                        <span className="truncate font-mono text-xs text-stone-600 dark:text-stone-400" title={f.url}>
                                            <span className="font-sans font-medium text-stone-900 dark:text-stone-100 mr-2">{KIND[f.kind] || f.kind}</span>{shortUrl(f.url)}
                                        </span>
                                        <span className="shrink-0 font-mono text-xs">{fmt(t.sharedPages, { bytes: formatBytes(f.wastedBytes), count: f.pages })}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </>
            )}

            {total > 0 && (
                <section className={card} aria-labelledby="pages-title">
                    <h2 id="pages-title" className="text-xl font-bold mb-4">{t.pagesTitle}</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-stone-500 border-b border-stone-200 dark:border-stone-800">
                                    <th scope="col" className="py-2 pr-4 font-medium">{t.page}</th>
                                    <th scope="col" className="py-2 pr-4 font-medium">{ui.report.grade}</th>
                                    <th scope="col" className="py-2 pr-4 font-medium">{ui.report.co2}</th>
                                    <th scope="col" className="py-2 font-medium">{ui.report.weight}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {[...site.pages].sort((a, b) => (b.co2PerVisit ?? -1) - (a.co2PerVisit ?? -1)).map((p) => (
                                    <tr key={p.url} className="border-b border-stone-100 dark:border-stone-800/60">
                                        <td className="py-2 pr-4 max-w-[16rem] truncate">
                                            {p.status === 'done'
                                                ? <Link href={localePath(lang, `/rapport/${p.slug}`)} className="hover:text-emerald-600" title={p.url}>{pathOf(p.url)}</Link>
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
                                                {p.status === 'pending' ? t.pending : p.status === 'running' ? t.running : (p.error && codeFromMessage(p.error) === 'blocked' ? t.failedBlocked : t.failed)}
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <p className="text-xs text-stone-500 mt-4"><Rich text={t.avgNote} lang={lang} linkClass="underline underline-offset-4" /></p>
                </section>
            )}

            {s && (
                <section className={card} aria-labelledby="share-title">
                    <h2 id="share-title" className="text-xl font-bold mb-4">{t.shareTitle}</h2>
                    <p className="text-sm text-stone-600 dark:text-stone-400 mb-4"><Rich text={fmt(t.shareText, { host: site.host })} lang={lang} /></p>
                    <div className="space-y-3">
                        {[
                            { label: t.linkLabel, value: reportUrl, key: 'lien' },
                            { label: t.widgetLabel, value: widgetCode, key: 'widget' },
                            { label: t.badgeLabel, value: embed, key: 'badge' },
                        ].map((row) => (
                            <div key={row.key} className="flex flex-col sm:flex-row gap-3">
                                <input readOnly value={row.value} aria-label={row.label} className="flex-1 min-w-0 px-4 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 font-mono text-xs" />
                                <button type="button" onClick={() => copy(row.value, row.key)} aria-label={`${t.copy} – ${row.label}`} className="px-4 py-2 rounded-xl bg-stone-900 text-white dark:bg-white dark:text-stone-900 text-sm font-medium sm:w-32">
                                    {copied === row.key ? ui.report.copied : t.copy}
                                </button>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
