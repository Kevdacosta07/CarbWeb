'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from '@/i18n/LocaleProvider';
import { fmt } from '@/i18n/config';

interface AnalysisModalProps {
    isOpen: boolean;
    stage: string;
    url?: string;
}

// Couleurs des notes, de A+ (vert) à F (rouge), comme dans les rapports.
const GRADES = [
    { g: 'A+', c: '#059669' }, { g: 'A', c: '#10b981' }, { g: 'B', c: '#14b8a6' }, { g: 'C', c: '#eab308' },
    { g: 'D', c: '#f97316' }, { g: 'E', c: '#ef4444' }, { g: 'F', c: '#dc2626' },
];
const CX = 110, CY = 104, R = 78;
const point = (deg: number, r = R) => [CX + r * Math.cos((deg * Math.PI) / 180), CY - r * Math.sin((deg * Math.PI) / 180)];

/** Demi-cadran gradué de A+ à F, dont l'aiguille oscille pendant la mesure. */
function Gauge() {
    const span = 180 / GRADES.length;
    return (
        <svg viewBox="0 0 220 122" className="w-56 h-auto mx-auto" aria-hidden="true">
            {GRADES.map((grade, i) => {
                const [x1, y1] = point(180 - i * span - 1.5);
                const [x2, y2] = point(180 - (i + 1) * span + 1.5);
                const [lx, ly] = point(180 - (i + 0.5) * span, R + 18);
                return (
                    <g key={grade.g}>
                        <path d={`M ${x1} ${y1} A ${R} ${R} 0 0 1 ${x2} ${y2}`} fill="none" stroke={grade.c} strokeWidth="9" strokeLinecap="round" />
                        <text x={lx} y={ly + 4} textAnchor="middle" className="fill-stone-500 dark:fill-stone-300 text-[12px] font-semibold">{grade.g}</text>
                    </g>
                );
            })}
            <g style={{ transformOrigin: `${CX}px ${CY}px` }} className="animate-[carbweb-needle_2.6s_ease-in-out_infinite_alternate] motion-reduce:animate-none">
                <line x1={CX} y1={CY} x2={CX} y2={CY - R + 16} className="stroke-stone-800 dark:stroke-white" strokeWidth="3" strokeLinecap="round" />
            </g>
            <circle cx={CX} cy={CY} r="7" className="fill-stone-800 dark:fill-white" />
            <circle cx={CX} cy={CY} r="3" className="fill-emerald-500" />
        </svg>
    );
}

/**
 * Fenêtre « Analyse en cours ». Elle est rendue dans <body> : l'analyseur est posé sur un panneau flouté
 * (backdrop-filter), qui deviendrait sinon le cadre de référence du `position: fixed` et enfermerait la fenêtre
 * dans le panneau au lieu de couvrir l'écran.
 */
export function AnalysisModal({ isOpen, stage, url }: AnalysisModalProps) {
    const { t } = useLocale();
    const a = t.analyzer;
    const [tip, setTip] = useState(0);
    const [filled, setFilled] = useState(false);

    // Une astuce différente toutes les 7 secondes.
    useEffect(() => {
        if (!isOpen) return;
        setTip(Math.floor(Math.random() * a.modalTips.length));
        const id = setInterval(() => setTip((n) => (n + 1) % a.modalTips.length), 7000);
        return () => clearInterval(id);
    }, [isOpen, a.modalTips.length]);

    // Étapes : 1 adresse, 2 accès au site, 3 mesure (ou recherche des pages), 4 ouverture du rapport.
    const step = stage === a.stageValidate ? 1 : stage === a.stageReach ? 2 : stage === a.stageOpen || stage === a.stageSiteOpen ? 4 : 3;

    // Pendant la mesure, la barre avance lentement vers 92 % : la durée réelle n'est pas connue à l'avance.
    useEffect(() => {
        setFilled(false);
        if (step !== 3) return;
        const id = requestAnimationFrame(() => requestAnimationFrame(() => setFilled(true)));
        return () => cancelAnimationFrame(id);
    }, [step]);

    if (!isOpen || typeof document === 'undefined') return null;
    const site = url ? url.replace(/^https?:\/\//, '').replace(/\/$/, '') : '';
    const width = step === 3 ? (filled ? 92 : 50) : step * 25;

    return createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="status" aria-live="polite">
            <div aria-hidden="true" className="absolute inset-0 bg-stone-950/55 backdrop-blur-md animate-in fade-in duration-300" />

            <div className="relative w-full max-w-md rounded-3xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-6 pt-8 pb-6 sm:px-8 shadow-2xl shadow-black/30 animate-in fade-in zoom-in-95 duration-300">
                <Gauge />

                <h3 className="mt-2 text-center text-2xl font-bold tracking-tight text-stone-900 dark:text-white break-words">
                    {site ? fmt(a.modalTitleOf, { site }) : a.modalTitle}
                </h3>

                <div className="mt-6 flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-semibold text-stone-800 dark:text-stone-100">{stage || a.modalInit}</span>
                    <span className="shrink-0 text-stone-500 dark:text-stone-400">{fmt(a.modalStep, { n: step, total: 4 })}</span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                    <div
                        className="h-full rounded-full bg-emerald-500 motion-reduce:transition-none"
                        style={{ width: `${width}%`, transition: step === 3 && filled ? 'width 40s cubic-bezier(.25,.5,.45,1)' : 'width .5s ease' }}
                    />
                </div>
                <p className="mt-3 text-center text-xs text-stone-500 dark:text-stone-400">{a.modalDuration}</p>

                <p className="mt-5 pt-5 border-t border-stone-200 dark:border-stone-800 text-center text-sm text-stone-600 dark:text-stone-300 min-h-[3.5rem]">
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">{a.modalTipLabel}</span> {a.modalTips[tip]}
                </p>
            </div>
        </div>,
        document.body,
    );
}
