'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CarbonResults } from '@/app/component/CarbonResults';
import { HelveitFavicon, HelveitMark } from '@/app/component/HelveitLogo';
import type { StoredReport, Strategy } from '@/utils/types';
import { formatBytes, formatDate, formatGrams, GRADE_TEXT_COLORS } from '@/utils/format';
import { useLocale } from '@/i18n/LocaleProvider';
import { fmt, localePath } from '@/i18n/config';
import { errorText } from '@/i18n/errors';
import { Rich } from '@/i18n/Rich';

const SITE = 'https://carbweb.ch';

export function ReportView({ report, initialStrategy }: { report: StoredReport; initialStrategy: Strategy }) {
    const router = useRouter();
    const { lang, t: ui } = useLocale();
    const t = ui.report;
    const langQuery = lang === 'fr' ? '' : `?lang=${lang}`;
    const [strategy, setStrategy] = useState<Strategy>(initialStrategy);
    const [busy, setBusy] = useState<Strategy | null>(null);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState('');
    const result = report.latest[strategy];

    const reportUrl = `${SITE}${localePath(lang, `/rapport/${report.slug}`)}`;
    const badgeUrl = `${SITE}/badge/${report.slug}.svg${langQuery}`;
    const widgetCode = `<script src="${SITE}/widget.js" data-page="${report.slug}"${lang === 'fr' ? '' : ` data-lang="${lang}"`} defer></script>`;
    const embed = `<a href="${reportUrl}"><img src="${badgeUrl}" alt="${fmt(t.badgeAlt, { slug: report.slug })}" height="24"></a>`;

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
            if (!res.ok) { setError(errorText(ui, json.code, json.error)); return; }
            setStrategy(target);
            router.refresh();
        } catch {
            setError(ui.errors.network);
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
            if (!res.ok) { setError(errorText(ui, json.code, json.error)); setSiteBusy(false); return; }
            router.push(localePath(lang, `/rapport/site/${json.host}`));
        } catch {
            setError(ui.errors.network);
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
                <p className="text-sm text-stone-500 mb-2">{t.kicker}</p>
                <h1 className="text-3xl md:text-5xl font-bold tracking-tight break-words">{report.slug}</h1>
                {result && (
                    <p className="mt-3 text-stone-600 dark:text-stone-400">
                        {fmt(t.analyzedOn, { date: formatDate(result.analyzedAt, lang) })} · <a href={result.url} target="_blank" rel="noreferrer nofollow" className="underline underline-offset-4 hover:text-emerald-600">{result.url}</a>
                    </p>
                )}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                    <div role="tablist" aria-label={t.device} className="inline-flex rounded-xl border border-stone-200 dark:border-stone-800 p-1">
                        {(['mobile', 'desktop'] as Strategy[]).map((s) => (
                            <button key={s} role="tab" aria-selected={strategy === s} type="button" onClick={() => switchTo(s)} disabled={busy !== null}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${strategy === s ? 'bg-stone-900 text-white dark:bg-white dark:text-stone-900' : 'text-stone-500 hover:text-stone-900 dark:hover:text-white'}`}>
                                {s === 'mobile' ? t.mobile : t.desktop}{busy === s ? ' …' : ''}
                            </button>
                        ))}
                    </div>
                    <button type="button" onClick={() => analyze(strategy, true)} disabled={busy !== null}
                        className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-200 dark:border-stone-800 hover:border-emerald-500 disabled:opacity-50">
                        {busy ? t.rerunning : t.rerun}
                    </button>
                    <button type="button" onClick={analyzeSite} disabled={busy !== null || siteBusy}
                        className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-200 dark:border-stone-800 hover:border-emerald-500 disabled:opacity-50">
                        {siteBusy ? t.launching : t.analyzeSite}
                    </button>
                </div>
                {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
            </header>

            {result ? <CarbonResults data={result} /> : (
                <p className="text-stone-500">{fmt(t.noResult, { device: strategy === 'mobile' ? ui.analyzer.deviceMobile : ui.analyzer.deviceDesktop })}</p>
            )}

            {/* Partage et badge */}
            <section className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6" aria-labelledby="share-title">
                <h2 id="share-title" className="text-xl font-bold mb-4">{t.shareTitle}</h2>
                <div className="flex flex-col sm:flex-row gap-3 mb-8">
                    <input readOnly value={reportUrl} aria-label={t.reportAddress} className="flex-1 min-w-0 px-4 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 font-mono text-sm" />
                    <button type="button" onClick={() => copy(reportUrl, 'lien')} className="px-4 py-2 rounded-xl bg-stone-900 text-white dark:bg-white dark:text-stone-900 text-sm font-medium">
                        {copied === 'lien' ? t.copied : t.copyLink}
                    </button>
                </div>
                <h3 className="font-bold mb-2">{t.badgeTitle}</h3>
                <p className="text-sm text-stone-600 dark:text-stone-400 mb-4">{t.badgeText}</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/badge/${report.slug}.svg${langQuery}`} alt={fmt(t.badgeAlt, { slug: report.slug })} height={24} className="mb-4" />
                <div className="flex flex-col sm:flex-row gap-3">
                    <textarea readOnly value={embed} rows={3} aria-label={t.badgeCodeLabel} className="flex-1 min-w-0 px-4 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 font-mono text-xs" />
                    <button type="button" onClick={() => copy(embed, 'badge')} className="px-4 py-2 rounded-xl bg-stone-900 text-white dark:bg-white dark:text-stone-900 text-sm font-medium self-start">
                        {copied === 'badge' ? t.copied : t.copyCode}
                    </button>
                </div>
            </section>

            {/* Widget */}
            <section className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6" aria-labelledby="widget-title">
                <h2 id="widget-title" className="text-xl font-bold mb-2">{t.widgetTitle}</h2>
                <p className="text-sm text-stone-600 dark:text-stone-400 mb-4"><Rich text={t.widgetText} lang={lang} /></p>
                <div className="flex flex-col sm:flex-row gap-3">
                    <textarea readOnly value={widgetCode} rows={2} aria-label={t.widgetCodeLabel} className="flex-1 min-w-0 px-4 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 font-mono text-xs" />
                    <button type="button" onClick={() => copy(widgetCode, 'widget')} className="px-4 py-2 rounded-xl bg-stone-900 text-white dark:bg-white dark:text-stone-900 text-sm font-medium self-start">
                        {copied === 'widget' ? t.copied : t.copyCode}
                    </button>
                </div>
                <p className="text-xs text-stone-500 mt-3"><Rich text={t.widgetOptions} lang={lang} /></p>
            </section>

            {/* Historique */}
            {report.history.length > 1 && (
                <section className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6" aria-labelledby="history-title">
                    <h2 id="history-title" className="text-xl font-bold mb-4">{t.historyTitle}</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-stone-500 border-b border-stone-200 dark:border-stone-800">
                                    <th scope="col" className="py-2 pr-4 font-medium">{t.date}</th>
                                    <th scope="col" className="py-2 pr-4 font-medium">{t.device}</th>
                                    <th scope="col" className="py-2 pr-4 font-medium">{t.weight}</th>
                                    <th scope="col" className="py-2 pr-4 font-medium">{t.co2}</th>
                                    <th scope="col" className="py-2 font-medium">{t.grade}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {report.history.slice(0, 20).map((h) => (
                                    <tr key={h.date + h.strategy} className="border-b border-stone-100 dark:border-stone-800/60">
                                        <td className="py-2 pr-4 whitespace-nowrap">{formatDate(h.date, lang)}</td>
                                        <td className="py-2 pr-4">{h.strategy === 'mobile' ? t.mobileShort : t.desktopShort}</td>
                                        <td className="py-2 pr-4 font-mono">{formatBytes(h.totalBytes, lang)}</td>
                                        <td className="py-2 pr-4 font-mono">{formatGrams(h.co2PerVisit, 2, lang)}</td>
                                        <td className={`py-2 font-bold ${GRADE_TEXT_COLORS[h.grade] || ''}`}>{h.grade}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {/* Appel à l'action : carte aux couleurs de Helveit, avec son favicon et son « H » en filigrane.
                Le dégradé reste assez foncé sous le texte blanc pour un contraste suffisant. */}
            <section className="relative overflow-hidden rounded-3xl p-7 sm:p-8 text-white bg-[radial-gradient(120%_140%_at_0%_0%,#e11d2e,#b0111f_55%,#7f0d17)]">
                <HelveitMark className="pointer-events-none absolute -right-8 -bottom-12 w-56 h-56 text-white/[.14]" />
                <HelveitFavicon className="relative w-11 h-11 rounded-[10px] shadow-lg shadow-black/25" />
                <h2 className="relative mt-5 text-2xl font-bold">{t.ctaTitle.replace(/ \?$/, '\u00a0?')}</h2>
                <p className="relative mt-2 mb-6 max-w-2xl leading-relaxed text-rose-100">{t.ctaText}</p>
                <a href="https://helveit.ch/contact?source=carbweb" className="group relative inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#b0111f] font-semibold hover:bg-rose-50">
                    {t.ctaButton}
                    <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
                </a>
            </section>
        </div>
    );
}
