import type { UiDict } from './dictionaries/fr';
import { fmt } from './config';

// Codes d'erreur renvoyés par l'API (champ `code`) et message affiché dans la langue du visiteur.
export type ApiErrorCode = 'invalid_url' | 'rate_limited' | 'site_rate_limited' | 'blocked' | 'service' | 'pagespeed' | 'site_failed';

export function codeFromMessage(message: string): ApiErrorCode {
    if (/bloqué le robot|page d’erreur/i.test(message)) return 'blocked';
    if (/Clé API|manquante/i.test(message)) return 'service';
    if (/\((429|5\d\d)\)/.test(message)) return 'service';
    if (/Trop peu de pages/i.test(message)) return 'site_failed';
    return 'pagespeed';
}

export function errorText(t: UiDict, code: string | undefined, message?: string): string {
    switch (code) {
        case 'invalid_url': return t.errors.invalid;
        case 'rate_limited': return t.errors.rateLimited;
        case 'site_rate_limited': return t.errors.siteRateLimited;
        case 'blocked': return t.errors.blocked;
        case 'service': return t.errors.service;
        case 'pagespeed': return t.errors.pagespeed;
        case 'site_failed': return t.errors.siteFailed;
        case 'network': return t.errors.network;
        default: return fmt(t.errors.generic, { message: message || '?' });
    }
}
