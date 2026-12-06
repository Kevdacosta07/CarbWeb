import type { CSSProperties } from 'react';
import { CarbonAnalyzer } from '@/app/component/CarbonAnalyzer';
import { HelveitFavicon } from '@/app/component/HelveitLogo';
import type { Locale } from '@/i18n/config';
import type { Dict } from '@/i18n/dictionaries/fr';

/** Nervures en pistes de circuit, partant de la nervure centrale (x = 100) : tracé, position du point terminal. */
const VEINS: [string, number, number][] = [
    ['M100 70 H124 L140 54', 140, 54], ['M100 70 H76 L60 54', 60, 54],
    ['M100 110 H134 L152 92', 152, 92], ['M100 110 H66 L48 92', 48, 92],
    ['M100 150 H138 L156 132', 156, 132], ['M100 150 H62 L44 132', 44, 132],
    ['M100 190 H128 L142 176', 142, 176], ['M100 190 H72 L58 176', 58, 176],
];
const LEAF = 'M100 12 C158 48 186 118 154 188 C136 222 114 238 100 244 C86 238 64 222 46 188 C14 118 42 48 100 12 Z';

/**
 * Haut de la page d'accueil : un sous-bois de conifères, une feuille dessinée comme un circuit, où circule
 * de l'énergie (animation en CSS seul, figée si l'utilisateur réduit les animations),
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

            <div className="relative mx-auto max-w-6xl px-5 sm:px-8 pt-24 sm:pt-32 pb-16 sm:pb-24 text-center">
                {/* Badge Helveit, au-dessus de la feuille */}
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

                {/* Feuille-circuit : le contour se trace, puis les pistes, puis l'énergie y circule */}
                <div aria-hidden="true" className="relative mx-auto h-48 sm:h-64 w-48 sm:w-64 pointer-events-none select-none">
                    <div className="carbweb-glow absolute inset-[-25%] rounded-full bg-[radial-gradient(circle,rgba(16,185,129,.28),transparent_62%)]" />
                    <svg viewBox="0 0 200 260" className="carbweb-leaf relative h-full w-full overflow-visible [filter:drop-shadow(0_0_6px_rgba(52,211,153,.55))]"
                        fill="none" strokeLinecap="round" strokeLinejoin="round">
                        <path d={LEAF} pathLength={1} className="draw text-emerald-300" stroke="currentColor" strokeWidth={2.5} fill="rgba(16,185,129,.08)" style={{ '--d': '1.8s' } as CSSProperties} />
                        <path d="M100 32 V256" pathLength={1} className="draw text-emerald-300" stroke="currentColor" strokeWidth={2.5} style={{ '--d': '1s', '--w': '1.2s' } as CSSProperties} />
                        {VEINS.map(([d, x, y], i) => {
                            const w = 1.8 + i * 0.12;
                            return (
                                <g key={i}>
                                    <path d={d} pathLength={1} className="draw text-emerald-300/80" stroke="currentColor" strokeWidth={1.8} style={{ '--d': '.5s', '--w': `${w}s` } as CSSProperties} />
                                    <circle cx={x} cy={y} r={4} className="node fill-emerald-200" style={{ '--w': `${w + 0.45}s` } as CSSProperties} />
                                    <path d={d} pathLength={1} className="flow text-white" stroke="currentColor" strokeWidth={2.4} style={{ '--d': `${2 + (i % 3) * 0.5}s`, '--w': `${3 + i * 0.37}s` } as CSSProperties} />
                                </g>
                            );
                        })}
                        <path d="M100 256 V32" pathLength={1} className="flow text-white" stroke="currentColor" strokeWidth={2.6} style={{ '--d': '2.2s', '--w': '2.6s' } as CSSProperties} />
                    </svg>
                </div>

                <h1 className="mt-6 sm:mt-8 text-[2.1rem] sm:text-5xl lg:text-[3.6rem] font-bold tracking-tight text-balance leading-[1.05] [text-shadow:0_2px_20px_rgba(0,0,0,.6)]">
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
