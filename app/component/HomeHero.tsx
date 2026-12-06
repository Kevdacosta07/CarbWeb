import Link from 'next/link';
import barometre from '@/content/barometre.json';
import { CarbonAnalyzer } from '@/app/component/CarbonAnalyzer';
import { fmt, localePath, type Locale } from '@/i18n/config';
import { formatBytes, formatDate, formatGrams } from '@/utils/format';
import type { Dict } from '@/i18n/dictionaries/fr';

type Row = { code: string; error?: boolean; co2PerVisit?: number; totalBytes?: number; isGreenHosted?: boolean };
const edition = (barometre as { editions: { date: string; results: Row[] }[] }).editions[0];

function median(values: number[]): number {
    const s = [...values].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * Haut de la page d'accueil : un mot géant (« LÉGER ») derrière un mélèze vert détouré, sur un sous-bois sombre, puis le
 * titre, l'analyseur et les chiffres du dernier baromètre des cantons. Le mot géant est décoratif : le titre de la
 * page reste le H1. Le visuel reste sombre quel que soit le thème choisi.
 */
export function HomeHero({ dict, lang }: { dict: Dict; lang: Locale }) {
    const t = dict.home;
    const b = dict.barometer;
    const rows = (edition?.results || []).filter((r) => !r.error && typeof r.co2PerVisit === 'number')
        .sort((x, y) => x.co2PerVisit! - y.co2PerVisit!);
    const stats = rows.length ? [
        { label: b.statMedian, value: formatGrams(median(rows.map((r) => r.co2PerVisit!)), 2, lang) },
        { label: b.statWeight, value: formatBytes(median(rows.map((r) => r.totalBytes!)), lang) },
        { label: b.statLightest, value: b.cantons[rows[0].code as keyof typeof b.cantons] || rows[0].code },
        { label: b.statGreen, value: `${rows.filter((r) => r.isGreenHosted).length} / ${rows.length}` },
    ] : [];

    // Taille du mot géant selon sa longueur, pour qu'il tienne sur une ligne (« LÉGER », « LIGHTER », « LEICHTER »).
    const n = t.heroWord.length;
    const wordSize = `min(${(92 / (0.68 * n)).toFixed(1)}vw, ${Math.round(1000 / (0.68 * n))}px)`;

    return (
        <section className="relative isolate overflow-hidden bg-[#070b08] text-white">
            {/* Sous-bois de conifères, assombri */}
            <picture>
                <source type="image/avif" srcSet="/hero/sous-bois-768.avif 768w, /hero/sous-bois-1536.avif 1536w" sizes="100vw" />
                <img src="/hero/sous-bois-1536.webp" srcSet="/hero/sous-bois-768.webp 768w, /hero/sous-bois-1536.webp 1536w" sizes="100vw"
                    alt="" width={1536} height={1024} fetchPriority="high" decoding="async"
                    className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_30%] opacity-80" />
            </picture>
            {/* Halo vert derrière l'arbre */}
            <div aria-hidden="true" className="absolute left-1/2 top-[48%] -z-10 h-[70vw] w-[70vw] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(circle,rgba(16,185,129,.24),transparent_60%)]" />

            <div aria-hidden="true" className="pointer-events-none select-none absolute inset-x-0 top-[calc(5rem+4vh)] text-center">
                <p className="text-[11px] sm:text-sm font-medium uppercase tracking-[.6em] sm:tracking-[.9em] text-emerald-200 pl-[.9em]">{t.heroOver}</p>
                <p className="mt-5 sm:mt-10 font-black leading-[.8] tracking-[-.04em] text-[#ecfdf5] [text-shadow:0_0_80px_rgba(52,211,153,.3)] whitespace-nowrap" style={{ fontSize: wordSize }}>
                    {t.heroWord}
                </p>
            </div>

            {/* Mélèze détouré, devant le mot */}
            <picture>
                <source type="image/avif" srcSet="/hero/meleze-vert-420.avif 420w, /hero/meleze-vert-720.avif 720w" sizes="(max-width: 640px) 60vw, 460px" />
                <img src="/hero/meleze-vert-720.webp" srcSet="/hero/meleze-vert-420.webp 420w, /hero/meleze-vert-720.webp 720w" sizes="(max-width: 640px) 60vw, 460px"
                    alt="" width={720} height={1146} decoding="async"
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[34%] sm:bottom-[-6%] h-[52%] sm:h-[78%] w-auto max-w-none [filter:drop-shadow(0_0_40px_rgba(52,211,153,.22))]" />
            </picture>
            {/* Fondu vers le bas, pour lire le texte */}
            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[55%] sm:h-[48%] bg-[linear-gradient(transparent,rgba(4,7,5,.85)_60%,#040705)]" />

            <div className="relative mx-auto max-w-6xl px-5 sm:px-8 pb-10 sm:pb-12 text-center" style={{ paddingTop: `calc(5rem + 4vh + 5rem + ${wordSize} * .8)` }}>
                {/* Voile sombre derrière le titre et le texte, devant le tronc de l'arbre */}
                <div className="relative isolate">
                    <div aria-hidden="true" className="absolute -inset-x-6 -inset-y-8 -z-10 rounded-[50%] bg-[radial-gradient(closest-side,rgba(4,7,5,.82),rgba(4,7,5,.55)_60%,transparent)] blur-xl" />
                    <h1 className="text-[2rem] sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight text-balance leading-[1.05] [text-shadow:0_2px_20px_rgba(0,0,0,.6)]">
                        {t.titleA} <span className="text-emerald-300">{t.titleB}</span>
                    </h1>
                    <p className="mt-4 mb-7 mx-auto max-w-2xl text-base sm:text-lg leading-relaxed text-stone-100 [text-shadow:0_1px_10px_rgba(0,0,0,.9)]">{t.intro}</p>
                </div>

                <div className="w-full max-w-3xl mx-auto rounded-[28px] bg-white/95 dark:bg-stone-950/75 dark:backdrop-blur-md p-3 sm:p-5 border border-white/20 dark:border-white/10 shadow-2xl shadow-black/40 text-stone-900 dark:text-stone-100">
                    <CarbonAnalyzer />
                </div>

                {stats.length > 0 && (
                    <>
                        <dl className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-y-6 border-t border-white/15 text-left">
                            {stats.map((s, i) => (
                                <div key={s.label} className={`flex flex-col-reverse justify-end pt-5 pl-4 sm:pl-6 ${i % 2 ? 'border-l' : ''} ${i === 2 ? 'md:border-l' : ''} border-white/10`}>
                                    <dt className="mt-2 text-[11px] sm:text-xs uppercase tracking-[.12em] text-stone-400">{s.label}</dt>
                                    <dd className="text-2xl sm:text-4xl font-light leading-none text-white">{s.value}</dd>
                                </div>
                            ))}
                        </dl>
                        <p className="mt-6 text-sm text-stone-400">
                            {fmt(t.heroCaption, { date: formatDate(edition.date, lang, false) })}
                            {' · '}
                            <Link href={localePath(lang, '/barometre')} className="text-emerald-200 hover:text-emerald-100 underline-offset-4 hover:underline">{t.heroLink}</Link>
                        </p>
                    </>
                )}
            </div>
        </section>
    );
}
