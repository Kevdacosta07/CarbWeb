import { NextResponse, type NextRequest } from 'next/server';

// Le français est servi à la racine (/, /methodologie…), l'allemand et l'anglais sous /de et /en.
// Les adresses sans préfixe sont réécrites en interne vers /fr ; /fr/... est redirigé vers la racine.
export function proxy(request: NextRequest) {
    const { pathname, search } = request.nextUrl;

    // www.carbweb.ch sert le même site : redirection permanente vers carbweb.ch pour éviter le doublon.
    const host = request.headers.get('host') ?? '';
    if (host.startsWith('www.')) {
        return NextResponse.redirect(`https://${host.slice(4)}${pathname}${search}`, 301);
    }

    if (pathname === '/fr' || pathname.startsWith('/fr/')) {
        const url = request.nextUrl.clone();
        url.pathname = pathname.slice(3) || '/';
        return NextResponse.redirect(url, 308);
    }
    if (pathname === '/de' || pathname.startsWith('/de/') || pathname === '/en' || pathname.startsWith('/en/')) {
        return NextResponse.next();
    }
    const url = request.nextUrl.clone();
    url.pathname = `/fr${pathname === '/' ? '' : pathname}`;
    return NextResponse.rewrite(url);
}

export const config = {
    // Pas pour l'API, le badge, les fichiers internes de Next.js ni les fichiers publics
    matcher: ['/((?!api/|admin|badge/|hero/|_next/|widget\\.js|favicon\\.ico|og-image\\.png|robots\\.txt|sitemap\\.xml|llms\\.txt).*)'],
};
