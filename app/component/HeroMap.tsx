'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { formatBytes, formatGrams } from '@/utils/format';
import { fmt, type Locale } from '@/i18n/config';

export type HeroNode = { code: string; x: number; y: number; grade?: string; co2?: number; bytes?: number };

// Couleurs des notes, les mêmes que la légende du baromètre (palette Tailwind en hexadécimal pour le canvas).
const COLOR: Record<string, string> = {
    'A+': '#10b981', A: '#34d399', B: '#2dd4bf', C: '#facc15', D: '#fb923c', E: '#f87171', F: '#ef4444',
};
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
    labels: { perVisit: string; noData: string; caption: string; link: string; href: string };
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
    const hasData = node?.grade && typeof node.co2 === 'number';

    return (
        <div className="relative">
            <div ref={wrap} className="relative aspect-[800/520]" onPointerOver={onOver} onPointerLeave={() => { hover.current = false; }}>
                {children}
                <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
            </div>
            {/* Sous la carte sur mobile, posée dans son coin supérieur droit dès que la place le permet */}
            {node && (
                <div aria-live="polite" className="mt-3 sm:mt-0 sm:absolute sm:right-0 sm:top-0 sm:min-w-52 rounded-2xl border border-stone-200 dark:border-white/10 bg-white/90 dark:bg-stone-900/85 px-4 py-3 text-left text-[13px] text-stone-600 dark:text-stone-300 shadow-lg shadow-stone-900/5 dark:shadow-none backdrop-blur">
                    <div className="flex items-center gap-2.5 text-base font-semibold text-stone-900 dark:text-white">
                        {hasData && <span className="grid h-7 w-7 place-items-center rounded-lg text-sm font-bold text-stone-950" style={{ background: COLOR[node.grade!] }}>{node.grade}</span>}
                        {names[node.code] || node.code}
                    </div>
                    <div className="mt-1 tabular-nums">
                        {hasData ? fmt(labels.perVisit, { g: formatGrams(node.co2!, 2, lang), size: formatBytes(node.bytes || 0, lang) }) : labels.noData}
                    </div>
                </div>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs">
                <ul className="flex flex-wrap gap-3 text-stone-500 dark:text-stone-400">
                    {GRADES.map((g) => (
                        <li key={g} className="flex items-center gap-1"><span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: COLOR[g] }} />{g}</li>
                    ))}
                </ul>
                <p className="text-stone-500">
                    {labels.caption}{' · '}
                    <Link href={labels.href} className="font-semibold text-emerald-700 dark:text-emerald-300 hover:underline underline-offset-4">{labels.link}</Link>
                </p>
            </div>
        </div>
    );
}
