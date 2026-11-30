'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

declare global {
    interface Window { CarbWeb?: { mount: (o?: { page?: string; position?: string; theme?: string }) => void; unmount: () => void } }
}

// Affiche le widget CarbWeb sur carbweb.ch : la note de carbweb.ch, ou sur un rapport celle de la page analysée (aperçu).
export function SiteWidget() {
    const pathname = usePathname();

    useEffect(() => {
        const page = pathname.startsWith('/rapport/site/')
            ? decodeURIComponent(pathname.slice('/rapport/site/'.length))
            : pathname.startsWith('/rapport/')
                ? decodeURIComponent(pathname.slice('/rapport/'.length))
                : 'carbweb.ch';
        const mount = () => window.CarbWeb?.mount({ page });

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
    }, [pathname]);

    return null;
}
