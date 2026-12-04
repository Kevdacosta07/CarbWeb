'use client';

import { useEffect, useMemo, useState } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';
import { fmt, intlLocale } from '@/i18n/config';
import { Rich } from '@/i18n/Rich';
import { AI_MODELS } from '@/utils/aiFootprint';
import { dailySeries, decodeFragment, mid, midWh, sumTotal, type ExtensionReport as Report, type ServiceId } from '@/utils/extensionReport';

// Mêmes facteurs que l'onglet « Votre IA » et l'extension (sources dans la méthodologie).
const CAR_G_PER_KM = 193;
const PHONE_CHARGE_G = 8.22;
const MEDIAN_PAGE_G = 0.34; // page mobile médiane du web, modèle Sustainable Web Design v4
const SESSION_KEY = 'carbweb-extension-report';
const SERVICE_NAMES: Record<Exclude<ServiceId, 'google'>, string> = {
    chatgpt: 'ChatGPT', claude: 'Claude', gemini: 'Gemini', mistral: 'Le Chat', perplexity: 'Perplexity', copilot: 'Copilot',
};

const card = 'bg-white dark:bg-stone-900 rounded-3xl p-6 border border-stone-200 dark:border-stone-800';

type State = { status: 'loading' } | { status: 'empty' } | { status: 'invalid' } | { status: 'ok'; report: Report };

/**
 * Bilan de l'extension Chrome. Les données sont lues dans le fragment de l'adresse (après « # »), que le navigateur
 * n'envoie pas au serveur. Le fragment est ensuite retiré de l'adresse et gardé dans le sessionStorage de l'onglet,
 * pour qu'un lien copié ou une capture de la barre d'adresse ne contienne pas les statistiques.
 */
export function ExtensionReport() {
    const { lang, t } = useLocale();
    const e = t.extension;
    const [state, setState] = useState<State>({ status: 'loading' });

    useEffect(() => {
        let cancelled = false;
        (async () => {
            let hash = window.location.hash;
            if (hash) {
                try {
                    sessionStorage.setItem(SESSION_KEY, hash);
                } catch {}
                history.replaceState(null, '', window.location.pathname + window.location.search);
            } else {
                try {
                    hash = sessionStorage.getItem(SESSION_KEY) || '';
                } catch {}
            }
            const result = await decodeFragment(hash);
            if (cancelled) return;
            if (result === 'invalid') setState({ status: 'invalid' });
            else if (!result) setState({ status: 'empty' });
            else setState({ status: 'ok', report: result });
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    if (state.status === 'loading') return <p className="text-stone-500 dark:text-stone-400">{e.loading}</p>;
    if (state.status === 'ok') return <Filled report={state.report} />;

    return (
        <div className="space-y-8">
            {state.status === 'invalid' && (
                <p role="alert" className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">{e.invalid}</p>
            )}
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight">{e.emptyTitle}</h1>
            <section className={card}>
                <p className="mt-3 leading-relaxed text-stone-600 dark:text-stone-300">{e.emptyIntro}</p>
                <ul className="mt-5 space-y-3">
                    {e.emptyFeatures.map((f) => (
                        <li key={f.slice(0, 30)} className="flex gap-3 leading-relaxed text-stone-700 dark:text-stone-300">
                            <span aria-hidden="true" className="mt-2 h-2 w-2 flex-none rounded-full bg-emerald-500" />
                            <span><Rich text={f} lang={lang} /></span>
                        </li>
                    ))}
                </ul>
                <p className="mt-6 text-sm text-stone-500 dark:text-stone-400">{e.emptyHow}</p>
                <p className="mt-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">{e.storeSoon}</p>
            </section>
        </div>
    );
}

function Filled({ report }: { report: Report }) {
    const { lang, t } = useLocale();
    const e = t.extension;
    const locale = intlLocale[lang];
    const n = (v: number, d = 2) => new Intl.NumberFormat(locale, { maximumFractionDigits: d }).format(v);
    const int = (v: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(v);
    const grams = (g: number) => (g >= 1000 ? `${n(g / 1000, 2)} kg` : `${n(g, g < 10 ? 2 : 1)} g`);
    const wh = (w: number) => (w >= 1000 ? `${n(w / 1000, 2)} kWh` : `${n(w, w < 10 ? 2 : 1)} Wh`);
    const dateLong = new Intl.DateTimeFormat(locale, { dateStyle: 'long' });
    const dateTime = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const dayShort = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
    const parseDay = (d: string) => {
        const [y, m, dd] = d.split('-').map(Number);
        return new Date(y, m - 1, dd);
    };
    const serviceName = (s: ServiceId) => (s === 'google' ? e.svcGoogle : SERVICE_NAMES[s]);
    const modelName = (id: string, detected: boolean) => {
        const m = AI_MODELS.find((x) => x.id === id);
        const name = m ? m.label : e.unknownModel;
        return detected ? name : `${name} (${e.byDefault})`;
    };

    const total = useMemo(() => sumTotal(report), [report]);
    const series = useMemo(() => dailySeries(report, 90), [report]);
    const last30 = series.slice(-30).reduce((a, d) => a + d.g, 0);
    const spanDays = report.since ? Math.round((report.at.getTime() - parseDay(report.since).getTime()) / 86400000) + 1 : 0;
    const maxDay = Math.max(...series.map((d) => d.g), 0);
    const g = mid(total);
    const km = g / CAR_G_PER_KM;
    const rows = (Object.entries(report.total) as [ServiceId, NonNullable<Report['total'][ServiceId]>][])
        .filter(([, b]) => b.n || b.tokens)
        .sort((a, b) => mid(b[1]) - mid(a[1]));
    const maxRow = rows.length ? mid(rows[0][1]) : 0;

    return (
        <div className="space-y-8">
            <header>
                <h1 className="text-4xl md:text-5xl font-bold tracking-tight">{e.title}</h1>
                <p className="mt-3 text-stone-500 dark:text-stone-400">
                    {report.since
                        ? fmt(e.subtitle, { since: dateLong.format(parseDay(report.since)), at: dateLong.format(report.at) })
                        : fmt(e.subtitleNoSince, { at: dateLong.format(report.at) })}
                </p>
            </header>

            <section className={`${card} grid gap-6 md:grid-cols-[1.2fr_1fr]`} aria-live="polite">
                <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">{e.co2}</div>
                    <div className="mt-1 text-5xl font-bold text-emerald-600 dark:text-emerald-400">{grams(g)}</div>
                    <div className="mt-1 text-sm text-stone-500 dark:text-stone-400">{fmt(e.range, { range: `${grams(total.gMin)} - ${grams(total.gMax)}` })}</div>
                    <dl className="mt-5 grid grid-cols-3 gap-3 text-sm">
                        <div><dt className="text-stone-500 dark:text-stone-400">{e.energy}</dt><dd className="mt-0.5 text-lg font-semibold">{wh(midWh(total))}</dd></div>
                        <div><dt className="text-stone-500 dark:text-stone-400">{e.responses}</dt><dd className="mt-0.5 text-lg font-semibold">{int(total.n)}</dd></div>
                        <div><dt className="text-stone-500 dark:text-stone-400">{e.tokens}</dt><dd className="mt-0.5 text-lg font-semibold">{int(total.tokens)}</dd></div>
                    </dl>
                    {spanDays >= 7 && last30 > 0 && (
                        <p className="mt-4 text-sm text-stone-600 dark:text-stone-300"><Rich text={fmt(e.projection, { value: grams((last30 * 365) / 30) })} lang={lang} /></p>
                    )}
                </div>
                <div className="rounded-2xl bg-stone-50 dark:bg-stone-800/70 p-5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">{e.equals}</div>
                    <ul className="mt-3 space-y-2 font-semibold">
                        <li>{km < 1 ? fmt(e.carMeters, { m: int(km * 1000) }) : fmt(e.car, { km: n(km, 1) })}</li>
                        <li>{fmt(e.charges, { n: n(g / PHONE_CHARGE_G, 1) })}</li>
                        <li>{fmt(e.pages, { n: int(g / MEDIAN_PAGE_G) })}</li>
                    </ul>
                </div>
            </section>

            <section className={card}>
                <h2 className="text-xl font-bold">{e.chartTitle}</h2>
                <div className="mt-5 flex h-40 items-end gap-[2px]" role="img" aria-label={e.chartTitle}>
                    {series.map((d) => (
                        <div
                            key={d.day}
                            title={fmt(e.chartDay, { day: dayShort.format(parseDay(d.day)), g: grams(d.g), n: int(d.responses) })}
                            className="flex-1 rounded-t-sm bg-emerald-500/80 hover:bg-emerald-600 dark:bg-emerald-400/80"
                            style={{ height: `${maxDay ? Math.max(d.g > 0 ? 2 : 0, (d.g / maxDay) * 100) : 0}%` }}
                        />
                    ))}
                </div>
                <div className="mt-2 flex justify-between text-xs text-stone-500 dark:text-stone-400">
                    <span>{dayShort.format(parseDay(series[0].day))}</span>
                    <span>{dayShort.format(parseDay(series[series.length - 1].day))}</span>
                </div>
            </section>

            <section className={card}>
                <h2 className="text-xl font-bold">{e.byService}</h2>
                <ul className="mt-4 divide-y divide-stone-200 dark:divide-stone-800">
                    {rows.map(([svc, b]) => (
                        <li key={svc} className="py-3">
                            <div className="flex justify-between gap-4">
                                <span className="font-medium">{serviceName(svc)}</span>
                                <span className="font-semibold">{grams(mid(b))}</span>
                            </div>
                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                                <div className="h-full rounded-full bg-emerald-500" style={{ width: `${maxRow ? Math.max(2, (mid(b) / maxRow) * 100) : 0}%` }} />
                            </div>
                            <div className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                                {fmt(e.serviceMeta, { n: int(b.n), wh: wh(midWh(b)), per: grams(b.n ? mid(b) / b.n : 0) })}
                            </div>
                        </li>
                    ))}
                </ul>
                {total.guessed > 0 && <p className="mt-3 text-xs text-stone-500 dark:text-stone-400">{fmt(e.guessed, { n: int(total.guessed) })}</p>}
            </section>

            <section className={card}>
                <h2 className="text-xl font-bold">{e.avoidedTitle}</h2>
                <p className="mt-3 text-stone-700 dark:text-stone-300">
                    <Rich text={report.avoided.total ? fmt(e.avoided, { n: int(report.avoided.total) }) : e.avoidedOff} lang={lang} />
                </p>
            </section>

            {report.recent.length > 0 && (
                <section className={card}>
                    <h2 className="text-xl font-bold">{e.recentTitle}</h2>
                    <div className="mt-4 overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
                                    <th className="py-2 pr-4 font-semibold">{e.colTime}</th>
                                    <th className="py-2 pr-4 font-semibold">{e.colService}</th>
                                    <th className="py-2 pr-4 font-semibold">{e.colModel}</th>
                                    <th className="py-2 pr-4 text-right font-semibold">{e.colTokens}</th>
                                    <th className="py-2 text-right font-semibold">{e.colCo2}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                                {report.recent.map((r) => (
                                    <tr key={`${r.t}-${r.service}`}>
                                        <td className="py-2 pr-4 whitespace-nowrap">{dateTime.format(new Date(r.t))}</td>
                                        <td className="py-2 pr-4">{serviceName(r.service)}</td>
                                        <td className="py-2 pr-4 text-stone-600 dark:text-stone-300">{modelName(r.model, r.modelDetected)}</td>
                                        <td className="py-2 pr-4 text-right tabular-nums">{int(r.tokens)}</td>
                                        <td className="py-2 text-right font-semibold tabular-nums">{grams(mid(r))}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            <section className={card}>
                <h2 className="text-xl font-bold">{e.nextTitle}</h2>
                <ul className="mt-3 space-y-2 text-stone-700 dark:text-stone-300">
                    {e.next.map((x) => <li key={x.slice(0, 30)}><Rich text={x} lang={lang} /></li>)}
                </ul>
            </section>

            <p className="text-sm leading-relaxed text-stone-500 dark:text-stone-400">{e.privacy}</p>
        </div>
    );
}
