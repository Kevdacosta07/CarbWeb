import { promises as fs } from 'fs';
import path from 'path';
import type { SiteReport } from './types';

const DATA_DIR = process.env.CARBWEB_DATA_DIR || path.join(process.cwd(), 'data');
const SITES_DIR = path.join(DATA_DIR, 'sites');
const STALE_MS = 45 * 60 * 1000; // une analyse « en cours » depuis plus de 45 min a été interrompue (redémarrage)

export function hostFor(input: string): string | null {
    try {
        const url = new URL(input.trim().startsWith('http') ? input.trim() : `https://${input.trim()}`);
        const host = url.hostname.toLowerCase().replace(/^www\./, '');
        return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) ? host : null;
    } catch {
        return null;
    }
}

const fileFor = (host: string) => path.join(SITES_DIR, `${encodeURIComponent(host)}.json`);

export async function readSite(host: string): Promise<SiteReport | null> {
    try {
        const site = JSON.parse(await fs.readFile(fileFor(host), 'utf8')) as SiteReport;
        if (site.status === 'running' && Date.now() - new Date(site.startedAt).getTime() > STALE_MS) {
            site.status = site.summary ? 'done' : 'error';
            site.error ??= 'Analyse interrompue. Relancez-la.';
        }
        return site;
    } catch {
        return null;
    }
}

export async function writeSite(site: SiteReport): Promise<void> {
    await fs.mkdir(SITES_DIR, { recursive: true });
    const target = fileFor(site.host);
    const tmp = `${target}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(site));
    await fs.rename(tmp, target);
}

/**
 * Moyenne du site à afficher pour un domaine (badge, widget) : seulement si l'analyse du site est plus récente
 * que la dernière mesure de la page d'accueil. Sinon une ancienne moyenne masquerait une mesure plus récente.
 */
export function siteIsNewer(site: { finishedAt?: string; startedAt: string } | null | undefined, pageAnalyzedAt?: string): boolean {
    if (!site) return false;
    if (!pageAnalyzedAt) return true;
    return new Date(site.finishedAt || site.startedAt).getTime() >= new Date(pageAnalyzedAt).getTime();
}
