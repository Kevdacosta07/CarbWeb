'use client';

import Link from 'next/link';
import { useLocale } from '@/i18n/LocaleProvider';
import { localePath } from '@/i18n/config';

export default function NotFound() {
    const { lang, t } = useLocale();
    return (
        <main className="min-h-[60vh] pt-40 pb-20 px-6 text-center">
            <h1 className="text-4xl font-bold mb-4">404</h1>
            <Link href={localePath(lang, '/')} className="text-emerald-600 underline underline-offset-4">{t.nav.analyzer}</Link>
        </main>
    );
}
