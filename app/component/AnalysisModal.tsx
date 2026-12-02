'use client';

import { createPortal } from 'react-dom';
import { useLocale } from '@/i18n/LocaleProvider';

interface AnalysisModalProps {
    isOpen: boolean;
    stage: string;
    url?: string;
}

/**
 * Fenêtre « Analyse en cours ». Elle est rendue dans <body> : l'analyseur est posé sur un panneau flouté
 * (backdrop-filter), qui deviendrait sinon le cadre de référence du `position: fixed` et enfermerait la fenêtre
 * dans le panneau au lieu de couvrir l'écran.
 */
export function AnalysisModal({ isOpen, stage, url }: AnalysisModalProps) {
    const { t } = useLocale();
    if (!isOpen || typeof document === 'undefined') return null;

    return createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="status" aria-live="polite">
            <div aria-hidden="true" className="absolute inset-0 bg-stone-950/55 backdrop-blur-md animate-in fade-in duration-300" />

            <div className="relative w-full max-w-sm rounded-3xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-6 py-8 sm:px-8 text-center shadow-2xl shadow-black/30 animate-in fade-in zoom-in-95 duration-300">
                <div className="relative mx-auto mb-6 h-14 w-14">
                    <div className="absolute inset-0 rounded-full border-4 border-stone-100 dark:border-stone-800" />
                    <div className="absolute inset-0 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin" />
                </div>

                <h3 className="mb-1 text-2xl font-bold tracking-tight text-stone-900 dark:text-white">
                    {t.analyzer.modalTitle}
                </h3>

                {url && (
                    <p className="mb-6 break-all font-mono text-sm text-stone-500 dark:text-stone-400">
                        {url.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                    </p>
                )}

                <div className="inline-flex max-w-full items-center gap-3 rounded-2xl text-left border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2">
                    <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-sm font-medium text-stone-700 dark:text-stone-200">
                        {stage || t.analyzer.modalInit}
                    </span>
                </div>
            </div>
        </div>,
        document.body,
    );
}
