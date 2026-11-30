import Link from 'next/link';
import type { ShowcaseEntry } from '@/utils/showcase';
import { fmt, localePath, type Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dictionaries/fr';
import { formatDate, formatGrams } from '@/utils/format';

const GRADE_BG: Record<string, string> = {
    'A+': 'bg-emerald-600', A: 'bg-emerald-500', B: 'bg-teal-500', C: 'bg-yellow-500', D: 'bg-orange-500', E: 'bg-red-500', F: 'bg-red-600',
};

export function ShowcaseList({ entries, lang, t }: { entries: ShowcaseEntry[]; lang: Locale; t: Dict['showcase'] }) {
    return (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {entries.map((e) => (
                <li key={e.host} className="rounded-3xl p-6 border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 flex flex-col gap-4">
                    <div className="flex items-center gap-4">
                        <div className={`shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-bold text-white ${(e.grade && GRADE_BG[e.grade]) || 'bg-stone-400 dark:bg-stone-700'}`}>{e.grade || '–'}</div>
                        <div className="min-w-0">
                            <a href={e.url} target="_blank" rel="noopener ugc" className="font-bold truncate block hover:text-emerald-600">{e.host}</a>
                            <div className="text-sm text-stone-500 dark:text-stone-400">
                                {e.co2PerVisit !== null
                                    ? <>{formatGrams(e.co2PerVisit, 2, lang)} {t.perVisit}{e.pagesMeasured ? ` · ${fmt(t.average, { count: e.pagesMeasured })}` : ''}</>
                                    : t.noRating}
                            </div>
                            {!e.ownPage && <div className="text-xs text-stone-500 dark:text-stone-400 truncate">{fmt(t.showsOther, { page: e.slug })}</div>}
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                        <span>
                            {e.kinds.map((k) => (k === 'widget' ? t.widget : t.badge)).join(' · ')} · {fmt(t.since, { date: formatDate(e.firstSeen, lang, false) })}
                        </span>
                        {e.grade && (
                            <Link
                                href={localePath(lang, e.pagesMeasured ? `/rapport/site/${e.slug}` : `/rapport/${e.slug}`)}
                                className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline underline-offset-4"
                            >
                                {t.report}
                            </Link>
                        )}
                    </div>
                </li>
            ))}
        </ul>
    );
}
