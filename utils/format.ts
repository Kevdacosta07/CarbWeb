// Formats d'affichage partagés (client et serveur). 1 Ko = 1 000 octets, comme dans la méthodologie.
import { intlLocale, type Locale } from '@/i18n/config';

const UNITS: Record<Locale, { b: string; kb: string; mb: string }> = {
    fr: { b: 'o', kb: 'Ko', mb: 'Mo' },
    de: { b: 'B', kb: 'KB', mb: 'MB' },
    en: { b: 'B', kb: 'KB', mb: 'MB' },
};

export function formatNumber(n: number, lang: Locale = 'fr', digits = 1): string {
    return n.toLocaleString(intlLocale[lang], { maximumFractionDigits: digits });
}

export function formatBytes(bytes: number, lang: Locale = 'fr'): string {
    const u = UNITS[lang];
    if (!bytes || bytes < 1000) return `${Math.round(bytes || 0)} ${u.b}`;
    if (bytes < 1_000_000) return `${Math.round(bytes / 1000).toLocaleString(intlLocale[lang])} ${u.kb}`;
    return `${(bytes / 1_000_000).toLocaleString(intlLocale[lang], { maximumFractionDigits: 2 })} ${u.mb}`;
}

export function formatGrams(g: number, digits = 2, lang: Locale = 'fr'): string {
    return `${g.toLocaleString(intlLocale[lang], { minimumFractionDigits: digits, maximumFractionDigits: digits })} g`;
}

export function shortUrl(url: string, max = 60): string {
    try {
        const u = new URL(url);
        const file = u.pathname.split('/').filter(Boolean).pop() || u.hostname;
        const label = `${u.hostname.replace(/^www\./, '')}/…/${file}`;
        return label.length > max ? `…${label.slice(-max)}` : label;
    } catch {
        return url.length > max ? `…${url.slice(-max)}` : url;
    }
}

export function formatDate(iso: string, lang: Locale = 'fr', withTime = true): string {
    return new Date(iso).toLocaleString(intlLocale[lang], {
        day: 'numeric', month: 'long', year: 'numeric',
        ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
        timeZone: 'Europe/Zurich',
    });
}

export const GRADE_TEXT_COLORS: Record<string, string> = {
    'A+': 'text-emerald-500', A: 'text-emerald-500', B: 'text-teal-500', C: 'text-yellow-500', D: 'text-orange-500', E: 'text-red-500', F: 'text-red-600',
};

/** Couleurs des notes en hexadécimal, pour le SVG et le canvas de la carte du hero (même palette que la légende). */
export const GRADE_HEX: Record<string, string> = {
    'A+': '#10b981', A: '#34d399', B: '#2dd4bf', C: '#facc15', D: '#fb923c', E: '#f87171', F: '#ef4444',
};
