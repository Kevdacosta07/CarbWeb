import barometre from '@/content/barometre.json';
import { CarbonAnalyzer } from '@/app/component/CarbonAnalyzer';
import { HeroMap, type HeroNode } from '@/app/component/HeroMap';
import { fmt, localePath, type Locale } from '@/i18n/config';
import { formatDate } from '@/utils/format';
import { SWISS_CANTONS, SWISS_LAKES, SWISS_VIEWBOX } from '@/utils/swissMap';
import type { Dict } from '@/i18n/dictionaries/fr';

type Row = { code: string; error?: boolean; co2PerVisit?: number; totalBytes?: number; grade?: string };
const edition = (barometre as { editions: { date: string; results: Row[] }[] }).editions[0];

/**
 * Haut de la page d'accueil : le titre et l'analyseur à gauche, à droite la carte des 26 cantons du dernier baromètre.
 * Chaque canton émet des particules au rythme de son CO₂ par visite (voir HeroMap). Les contours sont rendus ici,
 * côté serveur, pour ne pas envoyer les 40 Ko de tracés dans le code client.
 */
export function HomeHero({ dict, lang }: { dict: Dict; lang: Locale }) {
    const t = dict.home;
    const byCode = new Map((edition?.results || []).map((r) => [r.code, r]));
    const nodes: HeroNode[] = SWISS_CANTONS.map((c) => {
        const r = byCode.get(c.code);
        const ok = r && !r.error && typeof r.co2PerVisit === 'number';
        return { code: c.code, x: c.cx, y: c.cy, ...(ok ? { grade: r.grade, co2: r.co2PerVisit, bytes: r.totalBytes } : {}) };
    });

    return (
        <section className="px-3 sm:px-6 pt-24">
            <div className="relative isolate mx-auto max-w-7xl overflow-hidden rounded-[32px] sm:rounded-[40px] bg-[radial-gradient(ellipse_at_70%_40%,#052e2b_0,#0c0a09_65%)]">
                {/* Trame de points discrète, façon instrument de mesure */}
                <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-35 bg-[radial-gradient(rgba(255,255,255,.07)_1px,transparent_1px)] bg-[length:18px_18px]" />

                <div className="grid items-center gap-12 lg:gap-8 px-5 sm:px-10 lg:px-12 pt-16 pb-12 sm:pt-20 sm:pb-16 lg:grid-cols-[minmax(0,.95fr)_minmax(0,1.15fr)]">
                    <div className="text-center lg:text-left">
                        <div className="mb-7 inline-block px-4 py-1.5 rounded-full border border-emerald-300/30 bg-white/10 backdrop-blur text-[11px] sm:text-xs font-semibold uppercase tracking-wider sm:tracking-widest text-emerald-200">
                            {t.kicker}
                        </div>
                        <h1 className="text-4xl sm:text-5xl lg:text-[3.6rem] xl:text-6xl font-bold tracking-tight text-balance leading-[1.04] text-white">
                            {t.titleA}{' '}
                            <span className="text-emerald-300">{t.titleB}</span>
                        </h1>
                        <p className="mt-6 mb-9 max-w-2xl mx-auto lg:mx-0 text-lg leading-relaxed text-stone-200">{t.intro}</p>

                        {/* L'analyseur sur un panneau plein */}
                        <div className="w-full max-w-3xl mx-auto lg:mx-0 rounded-[28px] bg-white/95 dark:bg-stone-900/95 p-4 sm:p-6 shadow-2xl shadow-black/30 backdrop-blur text-stone-900 dark:text-stone-100">
                            <CarbonAnalyzer />
                        </div>

                        <ul className="mt-7 flex flex-wrap justify-center lg:justify-start gap-x-6 gap-y-2 text-sm text-white/85">
                            {t.trust.map((item) => (
                                <li key={item} className="flex items-center gap-2"><span aria-hidden="true" className="text-emerald-300">✓</span>{item}</li>
                            ))}
                        </ul>
                    </div>

                    {edition && (
                        <HeroMap
                            nodes={nodes}
                            names={dict.barometer.cantons}
                            lang={lang}
                            labels={{
                                perVisit: t.heroMapPerVisit,
                                noData: t.heroMapNoData,
                                caption: fmt(t.heroMapCaption, { date: formatDate(edition.date, lang, false) }),
                                link: t.heroMapLink,
                                href: localePath(lang, '/barometre'),
                            }}
                        >
                            <svg viewBox={SWISS_VIEWBOX} role="img" aria-label={t.heroMapLabel} className="absolute inset-0 h-full w-full">
                                {SWISS_CANTONS.map((c) => (
                                    <path key={c.code} d={c.d} data-code={c.code}
                                        className="fill-white/[.025] stroke-emerald-200/15 [stroke-width:.8] transition-colors duration-300 [&.on]:fill-white/[.09] [&.on]:stroke-emerald-200/60" />
                                ))}
                                {SWISS_LAKES.map((d, i) => <path key={i} d={d} className="pointer-events-none fill-sky-400/10" />)}
                            </svg>
                        </HeroMap>
                    )}
                </div>
            </div>
        </section>
    );
}
