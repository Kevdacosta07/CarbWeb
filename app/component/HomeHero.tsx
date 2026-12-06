import { CarbonAnalyzer } from '@/app/component/CarbonAnalyzer';
import { HelveitFavicon } from '@/app/component/HelveitLogo';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dictionaries/fr';

/**
 * Haut de la page d'accueil : un sous-bois de conifères, le badge Helveit,
 * puis le titre, le texte et l'analyseur. Rien ne passe derrière le texte. Le visuel reste sombre quel que soit le thème.
 */
export function HomeHero({ dict }: { dict: Dict; lang: Locale }) {
    const t = dict.home;

    return (
        <section className="relative isolate overflow-hidden bg-[#070b08] text-white">
            {/* Sous-bois de conifères */}
            <picture>
                <source type="image/avif" srcSet="/hero/sous-bois-768.avif 768w, /hero/sous-bois-1536.avif 1536w" sizes="100vw" />
                <img src="/hero/sous-bois-1536.webp" srcSet="/hero/sous-bois-768.webp 768w, /hero/sous-bois-1536.webp 1536w" sizes="100vw"
                    alt="" width={1536} height={1024} fetchPriority="high" decoding="async"
                    className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_30%] opacity-80" />
            </picture>
            {/* Assombri vers le bas, là où se trouvent le titre et le texte */}
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(rgba(4,7,5,.15),rgba(4,7,5,.55)_38%,rgba(4,7,5,.85)_62%,#040705)]" />

            <div className="relative mx-auto max-w-6xl px-5 sm:px-8 pt-28 sm:pt-40 pb-16 sm:pb-24 text-center">
                {/* Badge Helveit, au-dessus du titre */}
                <a
                    href="https://helveit.ch/?source=carbweb-hero"
                    className="carbweb-glass mb-8 sm:mb-10 inline-flex h-9 items-center gap-2 sm:gap-2.5 whitespace-nowrap rounded-full py-1.5 pl-1.5 pr-3.5 sm:pr-4 text-[11.5px] sm:text-sm text-stone-100 transition-transform hover:-translate-y-px"
                >
                    <span aria-hidden="true" className="carbweb-scan" />
                    <HelveitFavicon className="h-6 w-6 rounded-full" />
                    <span>
                        {dict.ui.nav.byHelveit} <strong className="font-semibold text-white">Helveit</strong>
                        <span className="carbweb-led mx-1.5 sm:mx-2.5" aria-hidden="true" />
                        <span className="font-medium text-white">{dict.ui.nav.helveitTag}</span>
                    </span>
                </a>

                <h1 className="text-[2.1rem] sm:text-5xl lg:text-[3.6rem] font-bold tracking-tight text-balance leading-[1.05] [text-shadow:0_2px_20px_rgba(0,0,0,.6)]">
                    {t.titleA} <span className="text-emerald-300">{t.titleB}</span>
                </h1>
                <p className="mt-5 mb-9 mx-auto max-w-2xl text-base sm:text-lg leading-relaxed text-stone-100 [text-shadow:0_1px_10px_rgba(0,0,0,.8)]">{t.intro}</p>

                {/* Verre dépoli, comme le badge, sans animation */}
                <div className="carbweb-glass-panel w-full max-w-3xl mx-auto rounded-[28px] p-3 sm:p-5 text-stone-900 dark:text-stone-100">
                    <CarbonAnalyzer />
                </div>
            </div>
        </section>
    );
}
