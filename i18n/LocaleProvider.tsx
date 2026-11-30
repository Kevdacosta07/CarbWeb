'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { Locale } from './config';
import type { UiDict } from './dictionaries/fr';

const LocaleContext = createContext<{ lang: Locale; t: UiDict } | null>(null);

export function LocaleProvider({ lang, t, children }: { lang: Locale; t: UiDict; children: ReactNode }) {
    return <LocaleContext.Provider value={{ lang, t }}>{children}</LocaleContext.Provider>;
}

export function useLocale(): { lang: Locale; t: UiDict } {
    const value = useContext(LocaleContext);
    if (!value) throw new Error('useLocale doit être utilisé sous LocaleProvider');
    return value;
}
