'use client';

import { useState } from 'react';

/** Une ligne de code à copier, avec son bouton. */
export function CopySnippet({ code, copyLabel, copiedLabel }: { code: string; copyLabel: string; copiedLabel: string }) {
    const [copied, setCopied] = useState(false);
    return (
        <div className="flex items-center gap-3 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-2 pl-4 max-w-full">
            <code className="min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden whitespace-nowrap font-mono text-sm text-stone-700 dark:text-stone-300">{code}</code>
            <button
                type="button"
                onClick={() => {
                    navigator.clipboard?.writeText(code).then(() => {
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                    }).catch(() => {});
                }}
                className="shrink-0 rounded-xl bg-stone-900 text-white dark:bg-white dark:text-stone-900 px-4 py-2 text-sm font-semibold hover:opacity-90"
                aria-live="polite"
            >
                {copied ? copiedLabel : copyLabel}
            </button>
        </div>
    );
}
