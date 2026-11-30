export const locales = ['fr', 'de', 'en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'fr';

export const isLocale = (value: string): value is Locale => (locales as readonly string[]).includes(value);

export const intlLocale: Record<Locale, string> = { fr: 'fr-CH', de: 'de-CH', en: 'en-GB' };
export const ogLocale: Record<Locale, string> = { fr: 'fr_CH', de: 'de_CH', en: 'en_GB' };
export const localeNames: Record<Locale, string> = { fr: 'Français', de: 'Deutsch', en: 'English' };

/** Chemin public d'une page : le français reste à la racine, les autres langues sont préfixées. */
export function localePath(lang: Locale, path: string): string {
    const clean = path.startsWith('/') ? path : `/${path}`;
    if (lang === defaultLocale) return clean;
    return clean === '/' ? `/${lang}` : `/${lang}${clean}`;
}

/** Retire le préfixe de langue d'un chemin public. */
export function stripLocale(pathname: string): { lang: Locale; path: string } {
    const m = pathname.match(/^\/(de|en)(\/.*|$)/);
    if (m) return { lang: m[1] as Locale, path: m[2] || '/' };
    return { lang: defaultLocale, path: pathname || '/' };
}

/** canonical + hreflang pour une page traduite. */
export function alternatesFor(lang: Locale, path: string) {
    const site = 'https://carbweb.ch';
    return {
        canonical: `${site}${localePath(lang, path)}`,
        languages: {
            fr: `${site}${localePath('fr', path)}`,
            de: `${site}${localePath('de', path)}`,
            en: `${site}${localePath('en', path)}`,
            'x-default': `${site}${localePath('fr', path)}`,
        },
    };
}

export function fmt(template: string, vars: Record<string, string | number>): string {
    return template.replace(/\{(\w+)\}/g, (_, key) => (key in vars ? String(vars[key]) : `{${key}}`));
}
