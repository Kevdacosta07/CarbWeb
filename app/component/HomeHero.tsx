import { CarbonAnalyzer } from '@/app/component/CarbonAnalyzer';
import type { Dict } from '@/i18n/dictionaries/fr';

const sizes = '(max-width: 1300px) 100vw, 1280px';
const srcSet = (format: string) => [640, 1024, 1344].map((w) => `/hero/larch-${w}.${format} ${w}w`).join(', ');

/**
 * Haut de la page d'accueil : une forêt de mélèzes à l'aube en fond (photo générée avec Higgsfield, GPT Image 2.6),
 * le titre en blanc et l'analyseur sur un panneau clair. Le panneau photo est en retrait sous la barre de navigation fixe.
 */
export function HomeHero({ dict }: { dict: Dict }) {
    const t = dict.home;
    return (
        <section className="px-3 sm:px-6 pt-24">
            <div className="relative isolate mx-auto max-w-7xl overflow-hidden rounded-[32px] sm:rounded-[40px] bg-stone-900">
                <picture>
                    <source type="image/avif" srcSet={srcSet('avif')} sizes={sizes} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/hero/larch-1344.webp" srcSet={srcSet('webp')} sizes={sizes} alt="" width={1344} height={752}
                        className="absolute inset-0 -z-10 h-full w-full object-cover" fetchPriority="high" decoding="async" />
                </picture>
                <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,transparent_55%,rgba(12,12,12,.5)),radial-gradient(ellipse_at_center,rgba(12,12,12,.55),rgba(12,12,12,.25)_70%)]" />

                <div className="flex flex-col items-center px-4 sm:px-10 pt-20 pb-16 sm:pt-28 sm:pb-20 text-center">
                    <div className="mb-7 w-fit px-4 py-1.5 rounded-full border border-emerald-300/30 bg-white/10 backdrop-blur text-[11px] sm:text-xs font-semibold uppercase tracking-wider sm:tracking-widest text-emerald-200">
                        {t.kicker}
                    </div>
                    <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight text-balance leading-[1.04] text-white">
                        {t.titleA}{' '}
                        <span className="text-emerald-300">{t.titleB}</span>
                    </h1>
                    <p className="mt-6 mb-10 max-w-2xl text-lg md:text-xl leading-relaxed text-stone-100">{t.intro}</p>

                    {/* L'analyseur sur un panneau plein, lisible sur la photo */}
                    <div className="w-full max-w-3xl rounded-[28px] bg-white/95 dark:bg-stone-900/95 p-4 sm:p-6 shadow-2xl shadow-black/30 backdrop-blur text-stone-900 dark:text-stone-100">
                        <CarbonAnalyzer />
                    </div>

                    <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-white/85">
                        {t.trust.map((item) => (
                            <li key={item} className="flex items-center gap-2"><span aria-hidden="true" className="text-emerald-300">✓</span>{item}</li>
                        ))}
                    </ul>
                </div>
            </div>
        </section>
    );
}
