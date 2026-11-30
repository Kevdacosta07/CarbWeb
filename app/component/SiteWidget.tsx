'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { stripLocale } from '@/i18n/config';

declare global {
    interface Window { CarbWeb?: { mount: (o?: { page?: string; position?: string; theme?: string; lang?: string }) => void; unmount: () => void } }
}

// Affiche le widget CarbWeb sur carbweb.ch : la note de carbweb.ch, ou sur un rapport celle de la page analysée (aperçu).
export function SiteWidget() {
    const { lang, path: pathname } = stripLocale(usePathname());

    useEffect(() => {
        const page = pathname.startsWith('/rapport/site/')
            ? decodeURIComponent(pathname.slice('/rapport/site/'.length))
            : pathname.startsWith('/rapport/')
                ? decodeURIComponent(pathname.slice('/rapport/'.length))
                : 'carbweb.ch';
        const mount = () => window.CarbWeb?.mount({ page, lang });

        if (window.CarbWeb) {
            mount();
        } else {
            let script = document.querySelector<HTMLScriptElement>('script[data-carbweb-self]');
            if (!script) {
                script = document.createElement('script');
                script.src = '/widget.js';
                script.defer = true;
                script.setAttribute('data-manual', '');
                script.setAttribute('data-carbweb-self', '');
                document.body.appendChild(script);
            }
            script.addEventListener('load', mount, { once: true });
        }
        return () => window.CarbWeb?.unmount();
    }, [pathname, lang]);

    return null;
}
