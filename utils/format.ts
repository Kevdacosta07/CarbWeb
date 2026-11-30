// Formats d'affichage partagés (client et serveur). 1 Ko = 1 000 octets, comme dans la méthodologie.
export function formatBytes(bytes: number): string {
    if (!bytes || bytes < 1000) return `${Math.round(bytes || 0)} o`;
    if (bytes < 1_000_000) return `${Math.round(bytes / 1000).toLocaleString('fr-CH')} Ko`;
    return `${(bytes / 1_000_000).toLocaleString('fr-CH', { maximumFractionDigits: 2 })} Mo`;
}

export function formatGrams(g: number, digits = 2): string {
    return `${g.toLocaleString('fr-CH', { minimumFractionDigits: digits, maximumFractionDigits: digits })} g`;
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

export function formatDate(iso: string): string {
    return new Date(iso).toLocaleString('fr-CH', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich' });
}

export const GRADE_TEXT_COLORS: Record<string, string> = {
    'A+': 'text-emerald-500', A: 'text-emerald-500', B: 'text-teal-500', C: 'text-yellow-500', D: 'text-orange-500', E: 'text-red-500', F: 'text-red-600',
};
