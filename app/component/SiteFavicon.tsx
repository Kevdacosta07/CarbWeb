'use client';

import { useState } from 'react';

/** Favicon d'un site (servi par CarbWeb), avec son initiale si l'icône est introuvable. */
export function SiteFavicon({ host }: { host: string }) {
    const [failed, setFailed] = useState(false);
    return (
        <span aria-hidden="true" className="w-8 h-8 shrink-0 rounded-lg bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-sm font-bold uppercase overflow-hidden">
            {failed ? host.charAt(0) : (
                // eslint-disable-next-line @next/next/no-img-element -- petite icône servie par notre propre route
                <img src={`/api/favicon?host=${encodeURIComponent(host)}`} alt="" width={20} height={20} loading="lazy" decoding="async" className="w-5 h-5 object-contain" onError={() => setFailed(true)} />
            )}
        </span>
    );
}
