// Reste de la page, sous le premier écran. PageSpeed Insights charge la page sans la faire défiler : les images,
// vidéos et scripts chargés au défilement (loading="lazy", data-src, sections ajoutées en JavaScript…) ne sont
// jamais téléchargés, donc jamais comptés. CarbWeb ouvre la même page dans son propre Chrome, attend la fin du
// chargement, la fait défiler jusqu'en bas comme un visiteur, et pèse ce qui n'a été téléchargé que pendant le
// défilement. Ce poids est ajouté à celui mesuré par Google.
// Tout le trafic de ce Chrome passe par un proxy qui refuse le réseau interne (utils/safeProxy.ts).
import { existsSync } from 'fs';
import { chromium, type Browser, type Request } from 'playwright-core';
import { safeProxyPort } from './safeProxy';
import type { Strategy } from './types';

const BUDGET_MS = 45_000; // durée maximale de la mesure, défilement compris
const MAX_STEPS = 40; // 40 écrans au plus, soit environ 26 000 px sur mobile
const MAX_PARALLEL = 2; // pages ouvertes en même temps sur le serveur

// Mêmes écrans que Lighthouse : Moto G Power (412 × 823, densité 1,75) et ordinateur (1350 × 940).
const DEVICES = {
    mobile: {
        viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true,
        userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Mobile Safari/537.36',
    },
    desktop: {
        viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false,
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36',
    },
} as const;

export interface BelowFold {
    bytes: number;
    images: number;
    media: number;
    scripts: number;
    other: number;
    requests: number;
    resources: { url: string; bytes: number }[];
}

const CANDIDATES = [
    process.env.CHROMIUM_PATH,
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

let browser: Promise<Browser> | null = null;

async function getBrowser(): Promise<Browser | null> {
    const executablePath = CANDIDATES.find((p) => p && existsSync(p));
    if (!executablePath) return null;
    if (browser) {
        const b = await browser.catch(() => null);
        if (b?.isConnected()) return b;
    }
    const port = await safeProxyPort();
    browser = chromium.launch({
        executablePath,
        // Dans le conteneur, Chrome tourne sans bac à sable (Docker bloque les espaces de noms qu'il utilise) ;
        // le JavaScript sans compilateur JIT réduit la surface d'attaque, sans changer les octets téléchargés.
        chromiumSandbox: process.env.CHROMIUM_NO_SANDBOX !== '1',
        args: [
            `--proxy-server=http://127.0.0.1:${port}`,
            '--proxy-bypass-list=<-loopback>',
            '--disable-quic',
            '--js-flags=--jitless',
            '--disable-dev-shm-usage',
            '--mute-audio',
            '--no-first-run',
            '--disable-background-networking',
            '--disable-component-update',
            '--disable-sync',
            '--disable-features=Translate,OptimizationHints,MediaRouter',
        ],
    });
    const b = await browser;
    b.on('disconnected', () => { browser = null; });
    return b;
}

let active = 0;
const waiting: (() => void)[] = [];
async function withSlot<T>(fn: () => Promise<T>): Promise<T> {
    if (active >= MAX_PARALLEL) await new Promise<void>((r) => waiting.push(r));
    active++;
    try { return await fn(); } finally { active--; waiting.shift()?.(); }
}

const key = (u: string) => u.replace(/#.*$/, '');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Mesure le poids téléchargé pendant le défilement complet de la page. null si la mesure n'a pas pu se faire. */
export function measureBelowFold(url: string, strategy: Strategy): Promise<BelowFold | null> {
    return withSlot(async () => {
        const b = await getBrowser().catch(() => null);
        if (!b) return null;
        const deadline = Date.now() + BUDGET_MS;
        const context = await b.newContext({ ...DEVICES[strategy], serviceWorkers: 'block', locale: 'fr-CH' });
        try {
            const page = await context.newPage();
            let scrolling = false;
            const phase = new Map<Request, boolean>();
            const firstScreen = new Set<string>();
            const below: { url: string; bytes: number; type: string }[] = [];
            const pending = new Set<Request>();
            const finished: Promise<void>[] = [];

            page.on('request', (r) => {
                pending.add(r);
                phase.set(r, scrolling);
                if (!scrolling) firstScreen.add(key(r.url()));
            });
            page.on('requestfailed', (r) => pending.delete(r));
            page.on('requestfinished', (r) => {
                pending.delete(r);
                if (!phase.get(r) || firstScreen.has(key(r.url())) || r.url().startsWith('data:')) return;
                finished.push(r.sizes().then((s) => {
                    const bytes = Math.max(0, s.responseBodySize) + Math.max(0, s.responseHeadersSize);
                    if (bytes > 0) below.push({ url: r.url(), bytes, type: r.resourceType() });
                }).catch(() => undefined));
            });

            // Attend que le réseau soit calme (aucune requête en cours pendant `quiet` ms), au plus `max` ms.
            const settle = async (quiet: number, max: number) => {
                const end = Math.min(Date.now() + max, deadline);
                let calmSince = Date.now();
                while (Date.now() < end) {
                    if (pending.size) calmSince = Date.now();
                    else if (Date.now() - calmSince >= quiet) return;
                    await sleep(100);
                }
            };

            const response = await page.goto(url, { waitUntil: 'load', timeout: 30_000 });
            if (!response || response.status() >= 400) return null;
            await settle(1500, 10_000);

            scrolling = true;
            for (let step = 0; step < MAX_STEPS && Date.now() < deadline - 5000; step++) {
                const atEnd = await page.evaluate(() => {
                    const el = document.scrollingElement || document.documentElement;
                    window.scrollBy(0, Math.round(window.innerHeight * 0.8));
                    return window.scrollY + window.innerHeight >= el.scrollHeight - 2;
                });
                await sleep(250);
                if (atEnd) break;
            }
            await settle(2000, 8000);
            await Promise.all(finished);

            const sum = (types: string[]) => below.filter((r) => types.includes(r.type)).reduce((s, r) => s + r.bytes, 0);
            const bytes = below.reduce((s, r) => s + r.bytes, 0);
            const images = sum(['image']);
            const media = sum(['media']);
            const scripts = sum(['script']);
            return {
                bytes,
                images,
                media,
                scripts,
                other: bytes - images - media - scripts,
                requests: below.length,
                resources: below.sort((a, b) => b.bytes - a.bytes).slice(0, 6).map(({ url: u, bytes: n }) => ({ url: u, bytes: n })),
            };
        } catch {
            return null;
        } finally {
            await context.close().catch(() => undefined);
        }
    });
}
