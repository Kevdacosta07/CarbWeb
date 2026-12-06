'use client';

import { useEffect, useState } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dictionaries/fr';

const BADGE_LANGS: { value: Locale; label: string }[] = [
    { value: 'fr', label: 'Français' },
    { value: 'de', label: 'Deutsch' },
    { value: 'en', label: 'English' },
];

/** Domaine nu à partir de ce que la personne tape : « https://www.exemple.ch/page » devient « exemple.ch ». */
function cleanDomain(input: string): string {
    return input.trim().toLowerCase()
        .replace(/^[a-z]+:\/\//, '')
        .replace(/^www\./, '')
        .split(/[/?#\s]/)[0]
        .replace(/[^a-z0-9.-]/g, '');
}

/**
 * Générateur du badge CarbWeb : la personne tape son domaine, choisit la langue et le rapport vers lequel
 * le badge renvoie, voit l'aperçu réel du badge et copie le code prêt à coller.
 */
export function BadgeGenerator({ t, lang, analyzeHref }: { t: Dict['badgePage']['gen']; lang: Locale; analyzeHref: string }) {
    const [input, setInput] = useState('');
    const [badgeLang, setBadgeLang] = useState<Locale>(lang);
    const [scope, setScope] = useState<'site' | 'page'>('site');
    const [copied, setCopied] = useState(false);
    const domain = cleanDomain(input) || cleanDomain(t.placeholder);

    // L'aperçu attend que la saisie se calme, pour ne pas demander une image à chaque lettre.
    const [previewDomain, setPreviewDomain] = useState(domain);
    useEffect(() => {
        const id = setTimeout(() => setPreviewDomain(domain), 400);
        return () => clearTimeout(id);
    }, [domain]);

    // Le domaine a-t-il déjà été analysé ? none : jamais, page : seulement une page, site : le site entier.
    const typed = cleanDomain(input) !== '';
    const [status, setStatus] = useState<'unknown' | 'none' | 'page' | 'site'>('unknown');
    useEffect(() => {
        if (!typed || !previewDomain.includes('.')) { setStatus('unknown'); return; }
        let live = true;
        fetch(`/api/rapport?url=${encodeURIComponent(previewDomain)}`)
            .then(async (res) => {
                if (!live) return;
                if (!res.ok) { setStatus('none'); return; }
                const data = await res.json();
                setStatus(data.site ? 'site' : 'page');
            })
            .catch(() => live && setStatus('unknown'));
        return () => { live = false; };
    }, [previewDomain, typed]);

    const query = badgeLang === 'fr' ? '' : `?lang=${badgeLang}`;
    const report = `https://carbweb.ch/rapport/${scope === 'site' ? 'site/' : ''}${domain}`;
    const code = `<a href="${report}">
  <img src="https://carbweb.ch/badge/${domain}.svg${query}"
       alt="CarbWeb – ${domain}" height="24">
</a>`;

    const field = 'mt-2 w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 px-4 py-3 text-base outline-none transition-colors focus:border-emerald-500';

    return (
        <div className="rounded-3xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 sm:p-8">
            <h3 className="text-xl font-bold">{t.title}</h3>
            <div className="mt-6 grid gap-5 sm:grid-cols-3">
                <label className="block text-sm font-medium text-stone-600 dark:text-stone-400 sm:col-span-3">
                    {t.domain}
                    <input
                        type="text"
                        inputMode="url"
                        autoComplete="url"
                        spellCheck={false}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={t.placeholder}
                        className={`${field} text-stone-900 dark:text-white`}
                    />
                </label>
                <label className="block text-sm font-medium text-stone-600 dark:text-stone-400">
                    {t.lang}
                    <select value={badgeLang} onChange={(e) => setBadgeLang(e.target.value as Locale)} className={`${field} text-stone-900 dark:text-white`}>
                        {BADGE_LANGS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                    </select>
                </label>
                <label className="block text-sm font-medium text-stone-600 dark:text-stone-400 sm:col-span-2">
                    {t.scope}
                    <select value={scope} onChange={(e) => setScope(e.target.value as 'site' | 'page')} className={`${field} text-stone-900 dark:text-white`}>
                        <option value="site">{t.scopeSite}</option>
                        <option value="page">{t.scopePage}</option>
                    </select>
                </label>
            </div>

            <p className="mt-8 text-sm font-medium text-stone-600 dark:text-stone-400">{t.preview}</p>
            <div className="mt-2 flex min-h-16 items-center justify-center rounded-2xl border border-dashed border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 p-4">
                {/* eslint-disable-next-line @next/next/no-img-element -- image SVG servie par CarbWeb, comme sur les sites clients */}
                <img key={`${previewDomain}${query}`} src={`/badge/${previewDomain}.svg${query}`} alt={`CarbWeb – ${previewDomain}`} height={24} className="h-6 w-auto" />
            </div>
            {status === 'unknown' && <p className="mt-2 text-xs text-stone-500">{t.hint}</p>}
            {status === 'site' && <p role="status" className="mt-3 text-sm font-medium text-emerald-700 dark:text-emerald-400">{t.statusOk}</p>}
            {(status === 'none' || (status === 'page' && scope === 'site')) && (
                <div role="status" className="mt-3 flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-amber-400/60 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-900 dark:text-amber-200">
                    <p className="flex-1">{status === 'none' ? t.statusNone : t.statusPage}</p>
                    <a href={analyzeHref} className="shrink-0 self-start rounded-full bg-amber-500 px-4 py-2 font-semibold text-stone-950 transition-colors hover:bg-amber-400">{t.analyze}</a>
                </div>
            )}
            {status === 'page' && scope === 'page' && <p role="status" className="mt-3 text-sm font-medium text-emerald-700 dark:text-emerald-400">{t.statusOk}</p>}

            <div className="mt-6 flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-stone-600 dark:text-stone-400">{t.code}</p>
                <button
                    type="button"
                    onClick={() => {
                        navigator.clipboard?.writeText(code).then(() => {
                            setCopied(true);
                            setTimeout(() => setCopied(false), 2000);
                        }).catch(() => {});
                    }}
                    className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
                >
                    {copied ? t.copied : t.copy}
                </button>
            </div>
            <pre className="mt-2 overflow-x-auto rounded-xl bg-stone-900 p-4 font-mono text-xs sm:text-sm text-emerald-300"><code>{code}</code></pre>
        </div>
    );
}
