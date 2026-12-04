import barometre from '@/content/barometre.json';
import { CarbonAnalyzer } from '@/app/component/CarbonAnalyzer';
import { HeroMap, type HeroNode } from '@/app/component/HeroMap';
import { fmt, localePath, type Locale } from '@/i18n/config';
import { formatDate, GRADE_HEX } from '@/utils/format';
import { SWISS_CANTONS, SWISS_LAKES, SWISS_VIEWBOX } from '@/utils/swissMap';
import type { Dict } from '@/i18n/dictionaries/fr';

type Row = { code: string; url?: string; error?: boolean; co2PerVisit?: number; totalBytes?: number; grade?: string; potentialGrade?: string };
const edition = (barometre as { editions: { date: string; results: Row[] }[] }).editions[0];

/**
 * Haut de la page d'accueil : le titre et l'analyseur à gauche, à droite la carte des 26 cantons du dernier baromètre.
 * Chaque canton émet des particules au rythme de son CO₂ par visite (voir HeroMap). Les contours sont rendus ici,
 * côté serveur, pour ne pas envoyer les 40 Ko de tracés dans le code client.
 */
export function HomeHero({ dict, lang }: { dict: Dict; lang: Locale }) {
    const t = dict.home;
    const byCode = new Map((edition?.results || []).map((r) => [r.code, r]));
    const grades = new Map((edition?.results || []).filter((r) => !r.error && r.grade).map((r) => [r.code, r.grade!]));
    // Rang de chaque canton mesuré, du plus léger (1er) au plus lourd.
    const rank = new Map((edition?.results || [])
        .filter((r) => !r.error && typeof r.co2PerVisit === 'number')
        .sort((a, b) => a.co2PerVisit! - b.co2PerVisit!)
        .map((r, i) => [r.code, i + 1]));
    const nodes: HeroNode[] = SWISS_CANTONS.map((c) => {
        const r = byCode.get(c.code);
        const ok = r && !r.error && typeof r.co2PerVisit === 'number';
        return {
            code: c.code, x: c.cx, y: c.cy, host: r?.url && new URL(r.url).hostname.replace(/^www\./, ''),
            ...(ok ? { grade: r.grade, co2: r.co2PerVisit, bytes: r.totalBytes, rank: rank.get(c.code), potential: r.potentialGrade } : {}),
        };
    });

    return (
        <section className="px-3 sm:px-6 pt-24">
            {/* Posé directement sur le fond de la page, sans cadre */}
            <div className="mx-auto max-w-7xl">
                <div className="grid items-center gap-12 lg:gap-8 px-2 sm:px-4 lg:px-6 pt-12 pb-8 sm:pt-16 sm:pb-12 lg:grid-cols-[minmax(0,.95fr)_minmax(0,1.15fr)]">
                    <div className="text-center lg:text-left">
                        <div className="mb-7 inline-block px-4 py-1.5 rounded-full border border-emerald-600/20 dark:border-emerald-300/30 bg-emerald-50 dark:bg-white/10 text-[11px] sm:text-xs font-semibold uppercase tracking-wider sm:tracking-widest text-emerald-700 dark:text-emerald-200">
                            {t.kicker}
                        </div>
                        <h1 className="text-4xl sm:text-5xl lg:text-[3.6rem] xl:text-6xl font-bold tracking-tight text-balance leading-[1.04] text-stone-900 dark:text-white">
                            {t.titleA}{' '}
                            <span className="text-emerald-600 dark:text-emerald-300">{t.titleB}</span>
                        </h1>
                        <p className="mt-6 mb-9 max-w-2xl mx-auto lg:mx-0 text-lg leading-relaxed text-stone-600 dark:text-stone-300">{t.intro}</p>

                        {/* L'analyseur sur un panneau plein */}
                        <div className="w-full max-w-3xl mx-auto lg:mx-0 rounded-[28px] bg-white/95 dark:bg-stone-900/95 p-4 sm:p-6 border border-stone-200 dark:border-stone-800 shadow-xl shadow-stone-900/5 dark:shadow-black/30 text-stone-900 dark:text-stone-100">
                            <CarbonAnalyzer />
                        </div>

                        <ul className="mt-7 flex flex-wrap justify-center lg:justify-start gap-x-6 gap-y-2 text-sm text-stone-600 dark:text-white/85">
                            {t.trust.map((item) => (
                                <li key={item} className="flex items-center gap-2"><span aria-hidden="true" className="text-emerald-600 dark:text-emerald-300">✓</span>{item}</li>
                            ))}
                        </ul>
                    </div>

                    {edition && (
                        <HeroMap
                            nodes={nodes}
                            names={dict.barometer.cantons}
                            lang={lang}
                            labels={{
                                co2: t.heroMapCo2,
                                weight: t.heroMapWeight,
                                rank: t.heroMapRank,
                                rankFirst: t.heroMapRankFirst,
                                potential: t.heroMapPotential,
                                noData: t.heroMapNoData,
                                caption: fmt(t.heroMapCaption, { date: formatDate(edition.date, lang, false) }),
                                link: t.heroMapLink,
                                href: localePath(lang, '/barometre'),
                            }}
                        >
                            <svg viewBox={SWISS_VIEWBOX} role="img" aria-label={t.heroMapLabel} className="absolute inset-0 h-full w-full">
                                {SWISS_CANTONS.map((c) => (
                                    // Chaque canton est teinté de la couleur de sa note ; le canton présenté s'intensifie.
                                    <path key={c.code} d={c.d} data-code={c.code} style={{ fill: GRADE_HEX[grades.get(c.code) || ''] || '#a8a29e' }}
                                        className="[fill-opacity:.28] dark:[fill-opacity:.2] stroke-white dark:stroke-stone-950 [stroke-width:1.2] transition-[fill-opacity] duration-300 [&.on]:[fill-opacity:.6] dark:[&.on]:[fill-opacity:.5]" />
                                ))}
                                {SWISS_LAKES.map((d, i) => <path key={i} d={d} className="pointer-events-none fill-sky-400/20 dark:fill-sky-400/10" />)}
                            </svg>
                        </HeroMap>
                    )}
                </div>
            </div>
        </section>
    );
}
