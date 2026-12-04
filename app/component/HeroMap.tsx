'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { formatBytes, formatGrams, GRADE_HEX } from '@/utils/format';
import { fmt, type Locale } from '@/i18n/config';

export type HeroNode = {
    code: string; x: number; y: number;
    grade?: string; co2?: number; bytes?: number;
    host?: string; rank?: number; potential?: string;
};
export type HeroMapLabels = {
    co2: string; weight: string; rank: string; rankFirst: string; potential: string;
    noData: string; caption: string; link: string; href: string;
};

// Couleurs des notes, les mêmes que la légende du baromètre (palette Tailwind en hexadécimal pour le canvas).
const COLOR = GRADE_HEX;
const GRADES = ['A+', 'A', 'B', 'C', 'D', 'E', 'F'];
const VIEW_W = 800;
const CYCLE_MS = 2600;
const MAX_PARTS = 900;

type Part = { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; s: number };

/**
 * Carte vivante du hero : les contours des cantons arrivent du serveur (children, un <svg> dont chaque canton porte
 * data-code), ce composant ajoute par-dessus un canvas où chaque canton émet des particules au rythme de son CO₂ par
 * visite, et une fiche qui présente les cantons l'un après l'autre ou celui que l'on survole.
 */
export function HeroMap({ nodes, names, lang, labels, children }: {
    nodes: HeroNode[];
    names: Record<string, string>;
    lang: Locale;
    labels: HeroMapLabels;
    children: ReactNode;
}) {
    const wrap = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const measured = nodes.filter((n) => n.grade && typeof n.co2 === 'number');
    const [current, setCurrent] = useState(() => (measured.find((n) => n.code === 'GE') || measured[0])?.code);
    const hover = useRef(false);
    const currentRef = useRef(current);

    // Met en évidence le contour du canton présenté.
    useEffect(() => {
        currentRef.current = current;
        const svg = wrap.current?.querySelector('svg');
        svg?.querySelectorAll('[data-code]').forEach((p) => p.classList.toggle('on', p.getAttribute('data-code') === current));
    }, [current]);

    // Sans survol, la fiche passe d'un canton mesuré à l'autre.
    useEffect(() => {
        if (!measured.length) return;
        let k = 0;
        const id = setInterval(() => {
            if (hover.current) return;
            k = (k + 1) % measured.length;
            setCurrent(measured[k].code);
        }, CYCLE_MS);
        return () => clearInterval(id);
    }, [nodes]);

    // Particules et halos, dessinés dans le repère 800 × 520 de la carte puis mis à l'échelle.
    useEffect(() => {
        const cv = canvas.current;
        const ctx = cv?.getContext('2d');
        if (!cv || !ctx) return;
        const emitters = measured.map((n) => ({
            ...n, color: COLOR[n.grade!] || '#a8a29e', rate: n.co2! * 9, r: 2.2 + Math.sqrt((n.bytes || 0) / 1000) / 16, acc: Math.random(),
        }));
        let parts: Part[] = [];
        let W = 0, H = 0, S = 1, raf = 0, last = performance.now();
        const resize = () => {
            const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
            W = r.width; H = r.height; S = W / VIEW_W;
            cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        const ro = new ResizeObserver(resize);
        ro.observe(cv);
        resize();
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        // Hors de l'écran, l'animation s'arrête.
        let visible = true;
        const io = new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            if (visible && !reduced) { last = performance.now(); raf = requestAnimationFrame(frame); }
        });
        io.observe(cv);

        function frame(t: number) {
            const dt = Math.min(0.05, (t - last) / 1000);
            last = t;
            ctx!.clearRect(0, 0, W, H);
            if (!reduced) {
                for (const n of emitters) {
                    n.acc += n.rate * dt;
                    while (n.acc >= 1 && parts.length < MAX_PARTS) {
                        n.acc -= 1;
                        const a = Math.random() * Math.PI * 2;
                        parts.push({ x: n.x + Math.cos(a) * 3, y: n.y + Math.sin(a) * 3, vx: (Math.random() - 0.5) * 10, vy: -10 - Math.random() * 18, life: 0, max: 2.5 + Math.random() * 2.5, c: n.color, s: 0.8 + Math.random() * 1.4 });
                    }
                }
            }
            ctx!.globalCompositeOperation = 'lighter';
            parts = parts.filter((p) => {
                p.life += dt;
                if (p.life > p.max) return false;
                p.vx += (Math.random() - 0.5) * 6 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
                ctx!.globalAlpha = Math.sin((p.life / p.max) * Math.PI) * 0.55;
                ctx!.fillStyle = p.c;
                ctx!.beginPath(); ctx!.arc(p.x * S, p.y * S, p.s * S, 0, Math.PI * 2); ctx!.fill();
                return true;
            });
            for (const n of emitters) {
                const pulse = reduced ? 1 : 1 + Math.sin(t / 700 + n.x) * 0.12;
                const R = n.r * 4 * S * pulse;
                const g = ctx!.createRadialGradient(n.x * S, n.y * S, 0, n.x * S, n.y * S, R);
                g.addColorStop(0, n.color); g.addColorStop(1, n.color + '00'); // s'efface vers la même teinte, sans griser sur fond clair
                ctx!.globalAlpha = n.code === currentRef.current ? 0.9 : 0.45;
                ctx!.fillStyle = g;
                ctx!.beginPath(); ctx!.arc(n.x * S, n.y * S, R, 0, Math.PI * 2); ctx!.fill();
                ctx!.globalAlpha = 1; ctx!.fillStyle = n.color;
                ctx!.beginPath(); ctx!.arc(n.x * S, n.y * S, n.r * S * 0.8, 0, Math.PI * 2); ctx!.fill();
            }
            ctx!.globalCompositeOperation = 'source-over'; ctx!.globalAlpha = 1;
            if (!reduced && visible) raf = requestAnimationFrame(frame);
        }
        raf = requestAnimationFrame(frame);
        return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
    }, [nodes]);

    const onOver = (e: PointerEvent) => {
        const code = (e.target as Element).closest?.('[data-code]')?.getAttribute('data-code');
        if (!code) return;
        hover.current = true;
        setCurrent(code);
    };

    const node = nodes.find((n) => n.code === current);

    return (
        <div>
            {/* Fiche du canton présenté, posée au-dessus de la carte pour ne cacher aucun canton */}
            {node && <CantonCard key={node.code} node={node} name={names[node.code] || node.code} total={measured.length} lang={lang} labels={labels} />}
            <div ref={wrap} className="relative mt-4 aspect-[800/520]" onPointerOver={onOver} onPointerLeave={() => { hover.current = false; }}>
                {children}
                <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
            </div>
            <p className="mt-3 text-xs text-stone-500">
                {labels.caption}{' · '}
                <Link href={labels.href} className="font-semibold text-emerald-700 dark:text-emerald-300 hover:underline underline-offset-4">{labels.link}</Link>
            </p>
        </div>
    );
}

function CantonCard({ node, name, total, lang, labels }: { node: HeroNode; name: string; total: number; lang: Locale; labels: HeroMapLabels }) {
    const measured = Boolean(node.grade && typeof node.co2 === 'number');
    const rank = node.rank && fmt(node.rank === 1 ? labels.rankFirst : labels.rank, { rank: node.rank, total });
    const better = node.potential && node.grade && GRADES.indexOf(node.potential) < GRADES.indexOf(node.grade);
    const figure = 'text-2xl font-semibold leading-none tabular-nums text-stone-900 dark:text-white';
    return (
        <div aria-live="polite" className="rounded-2xl border border-stone-200 dark:border-white/10 bg-white/80 dark:bg-white/[.04] p-4 sm:p-5 text-left text-stone-600 dark:text-stone-300 shadow-sm shadow-stone-900/5 dark:shadow-none backdrop-blur">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-4 motion-safe:animate-[carbweb-fade_.35s_ease-out]">
                <div className="flex min-w-0 flex-1 basis-48 items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-lg font-bold text-stone-950" style={{ background: measured ? COLOR[node.grade!] : '#d6d3d1' }}>
                        {measured ? node.grade : '?'}
                    </span>
                    <div className="min-w-0">
                        <div className="truncate text-base font-semibold leading-tight text-stone-900 dark:text-white">{name}</div>
                        <div className="mt-1 flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                            {node.host && <span className="truncate">{node.host}</span>}
                            {measured && rank && <span className="shrink-0 whitespace-nowrap rounded-full bg-stone-100 dark:bg-white/10 px-2 py-0.5 font-medium tabular-nums text-stone-600 dark:text-stone-300">{rank}</span>}
                        </div>
                    </div>
                </div>
                {measured ? (
                    <dl className="flex gap-8">
                        <div className="flex flex-col-reverse gap-1.5">
                            <dt className="text-xs text-stone-500 dark:text-stone-400">{labels.co2}</dt>
                            <dd className={figure}>{formatGrams(node.co2!, 2, lang)}</dd>
                        </div>
                        <div className="flex flex-col-reverse gap-1.5">
                            <dt className="text-xs text-stone-500 dark:text-stone-400">{labels.weight}</dt>
                            <dd className={figure}>{formatBytes(node.bytes || 0, lang)}</dd>
                        </div>
                    </dl>
                ) : (
                    <p className="text-sm">{labels.noData}</p>
                )}
            </div>

            {/* Échelle des notes : la note du canton en plein ; la note possible après allègement, en demi-teinte */}
            <div aria-hidden="true" className="mt-4 flex items-end gap-1">
                {GRADES.map((g) => {
                    const on = measured && g === node.grade;
                    const target = better && g === node.potential;
                    return (
                        <div key={g} className="flex-1">
                            <div className={`rounded-full transition-all duration-300 ${on ? 'h-2' : target ? 'h-1.5 opacity-60' : 'h-1 opacity-25'}`} style={{ background: COLOR[g] }} />
                            <div className={`mt-1.5 text-center text-[11px] tabular-nums ${on ? 'font-bold text-stone-900 dark:text-white' : target ? 'font-semibold text-stone-700 dark:text-stone-200' : 'text-stone-400 dark:text-stone-500'}`}>{g}</div>
                        </div>
                    );
                })}
            </div>
            <p className="mt-2 min-h-4 text-xs text-stone-500 dark:text-stone-400">
                {better && fmt(labels.potential, { grade: node.potential! })}
            </p>
        </div>
    );
}
