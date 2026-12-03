'use client';

import { useMemo, useState } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';
import { fmt } from '@/i18n/config';
import { Rich } from '@/i18n/Rich';
import { AI_MODELS, RESPONSE_TOKENS, aiFootprint, providerName, type AiProvider, type ResponseLength } from '@/utils/aiFootprint';

// Équivalences, mêmes facteurs que les rapports (sources dans la méthodologie).
const CAR_G_PER_KM = 193;
const PHONE_CHARGE_G = 8.22;
const MEDIAN_PAGE_G = 0.34; // page mobile médiane du web, modèle Sustainable Web Design v4

const PROVIDERS: AiProvider[] = ['openai', 'anthropic', 'google', 'mistral'];

/** Onglet « Votre IA » du haut de page : estimation EcoLogits de l'empreinte d'un usage d'IA générative. */
export function AiCalculator() {
    const { lang, t } = useLocale();
    const a = t.ai;
    const [modelId, setModelId] = useState('claude-sonnet-5-5');
    const [perDay, setPerDay] = useState(20);
    const [length, setLength] = useState<ResponseLength>('medium');

    const model = AI_MODELS.find((m) => m.id === modelId) || AI_MODELS[0];
    const r = useMemo(() => aiFootprint(model, RESPONSE_TOKENS[length]), [model, length]);

    const locale = lang === 'de' ? 'de-CH' : lang === 'en' ? 'en-GB' : 'fr-CH';
    const n = (v: number, d = 2) => new Intl.NumberFormat(locale, { maximumFractionDigits: d, minimumFractionDigits: v < 10 && d > 0 ? Math.min(d, 2) : 0 }).format(v);
    const range = (lo: number, hi: number, d = 2) => (Math.abs(hi - lo) < 0.005 ? n(lo, d) : `${n(lo, d)} – ${n(hi, d)}`);
    const mid = (r.gMin + r.gMax) / 2;
    const yearKg = (mid * perDay * 365) / 1000;
    const vendor = a.vendor[model.provider];

    return (
        <div className="relative bg-white dark:bg-stone-900 rounded-2xl shadow-2xl shadow-stone-200/50 dark:shadow-black/50 border border-stone-200 dark:border-stone-800 p-4 sm:p-5 text-left">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                <label className="block">
                    <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">{a.model}</span>
                    <select
                        value={modelId}
                        onChange={(e) => setModelId(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 px-3 py-2.5 text-stone-900 dark:text-white"
                    >
                        {PROVIDERS.map((p) => (
                            <optgroup key={p} label={providerName(p)}>
                                {AI_MODELS.filter((m) => m.provider === p).map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                            </optgroup>
                        ))}
                    </select>
                </label>
                <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">{a.length}</span>
                    <div role="radiogroup" aria-label={a.length} className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl bg-stone-100 dark:bg-stone-800 p-1">
                        {(['short', 'medium', 'long'] as const).map((k) => (
                            <button
                                key={k}
                                type="button"
                                role="radio"
                                aria-checked={length === k}
                                onClick={() => setLength(k)}
                                className={`rounded-lg px-2 py-1.5 text-sm font-medium transition-colors ${length === k ? 'bg-white dark:bg-stone-700 shadow-sm text-stone-900 dark:text-white' : 'text-stone-500 hover:text-stone-900 dark:hover:text-white'}`}
                            >
                                {a.lengths[k]}
                            </button>
                        ))}
                    </div>
                    <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">{fmt(a.words, { words: Math.round(RESPONSE_TOKENS[length] * 0.75) })}</p>
                </div>
            </div>

            <label className="mt-4 block">
                <span className="flex justify-between text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    <span>{a.perDay}</span>
                    <span className="font-mono text-sm normal-case tracking-normal text-stone-900 dark:text-white">{perDay}</span>
                </span>
                <input type="range" min={1} max={200} value={perDay} onChange={(e) => setPerDay(parseInt(e.target.value, 10))} className="mt-2 w-full accent-emerald-500" />
            </label>

            <div className="mt-5 grid gap-3 sm:grid-cols-3" aria-live="polite">
                <div className="rounded-xl bg-stone-50 dark:bg-stone-800/70 p-3">
                    <div className="text-xs text-stone-500 dark:text-stone-400">{a.perQuestion}</div>
                    <div className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">{range(r.gMin, r.gMax)} g</div>
                    <div className="text-xs text-stone-500 dark:text-stone-400">CO₂ · {range(r.whMin, r.whMax)} Wh</div>
                </div>
                <div className="rounded-xl bg-stone-50 dark:bg-stone-800/70 p-3">
                    <div className="text-xs text-stone-500 dark:text-stone-400">{a.perYear}</div>
                    <div className="mt-1 text-xl font-bold text-stone-900 dark:text-white">{yearKg >= 1 ? `${n(yearKg, 1)} kg` : `${n(yearKg * 1000, 0)} g`}</div>
                    <div className="text-xs text-stone-500 dark:text-stone-400">{fmt(a.perYearNote, { n: perDay })}</div>
                </div>
                <div className="rounded-xl bg-stone-50 dark:bg-stone-800/70 p-3">
                    <div className="text-xs text-stone-500 dark:text-stone-400">{a.equals}</div>
                    <div className="mt-1 text-sm font-semibold text-stone-900 dark:text-white">{fmt(a.car, { km: n((yearKg * 1000) / CAR_G_PER_KM, 0) })}</div>
                    <div className="text-sm text-stone-600 dark:text-stone-300">{fmt(a.charges, { n: n((yearKg * 1000) / PHONE_CHARGE_G, 0) })}</div>
                    <div className="text-xs text-stone-500 dark:text-stone-400">{fmt(a.pages, { n: n(mid / MEDIAN_PAGE_G, 1) })}</div>
                </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                <Rich text={vendor} lang={lang} />
            </p>

            <details className="mt-3 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                <summary className="cursor-pointer font-semibold text-stone-700 dark:text-stone-200">{a.methodTitle}</summary>
                {a.method.map((p) => <p key={p.slice(0, 30)} className="mt-2"><Rich text={p} lang={lang} /></p>)}
            </details>
        </div>
    );
}
