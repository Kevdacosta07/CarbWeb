// Bandeau des sites qui affichent leur note : fixe et centré tant qu'ils sont peu nombreux,
// défilant en continu (bords estompés, pause au survol) à partir de MARQUEE_MIN sites.
import Link from 'next/link';
import type { ShowcaseEntry } from '@/utils/showcase';
import { localePath, type Locale } from '@/i18n/config';
import { formatGrams, GRADE_TEXT_COLORS } from '@/utils/format';

const MARQUEE_MIN = 6;

function Pill({ e, lang, hidden = false }: { e: ShowcaseEntry; lang: Locale; hidden?: boolean }) {
    const href = e.grade ? localePath(lang, e.pagesMeasured ? `/rapport/site/${e.slug}` : `/rapport/${e.slug}`) : e.url;
    return (
        <li className="shrink-0 pr-3" aria-hidden={hidden || undefined}>
            <Link
                href={href}
                tabIndex={hidden ? -1 : undefined}
                className="flex items-center gap-3 rounded-full border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 pl-2 pr-5 py-2 hover:border-emerald-500/60 transition-colors whitespace-nowrap"
            >
                <span aria-hidden="true" className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-sm font-bold uppercase">{e.host.charAt(0)}</span>
                <span className="font-semibold">{e.host}</span>
                {e.grade && (
                    <>
                        <span className="text-stone-400">·</span>
                        <span className={`font-bold ${GRADE_TEXT_COLORS[e.grade] || ''}`}>{e.grade}</span>
                        {e.co2PerVisit !== null && (
                            <>
                                <span className="text-stone-400">·</span>
                                <span className="text-stone-600 dark:text-stone-400">{formatGrams(e.co2PerVisit, 2, lang)}</span>
                            </>
                        )}
                    </>
                )}
            </Link>
        </li>
    );
}

export function ShowcaseMarquee({ entries, lang }: { entries: ShowcaseEntry[]; lang: Locale }) {
    if (entries.length < MARQUEE_MIN) {
        return (
            <ul className="flex flex-wrap justify-center gap-y-3">
                {entries.map((e) => <Pill key={e.host} e={e} lang={lang} />)}
            </ul>
        );
    }
    return (
        <div className="group relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
            <ul className="flex w-max animate-[carbweb-marquee_60s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
                {entries.map((e) => <Pill key={e.host} e={e} lang={lang} />)}
                {entries.map((e) => <Pill key={`copy-${e.host}`} e={e} lang={lang} hidden />)}
            </ul>
        </div>
    );
}
