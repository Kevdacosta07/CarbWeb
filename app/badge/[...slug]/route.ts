import { NextRequest } from 'next/server';
import { readReport, slugFromSegments } from '@/utils/reportStore';
import { readSite, siteIsNewer } from '@/utils/siteStore';
import { recordEmbed } from '@/utils/embedStore';

// Badge SVG à intégrer : https://carbweb.ch/badge/exemple.ch.svg
const GRADE_COLORS: Record<string, string> = {
    'A+': '#059669', A: '#10b981', B: '#14b8a6', C: '#ca8a04', D: '#ea580c', E: '#dc2626', F: '#b91c1c',
};

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const textWidth = (s: string) => Math.round([...s].reduce((w, c) => w + (/[A-Z0-9+]/.test(c) ? 7.2 : /[ .,·]/.test(c) ? 3.6 : 6.3), 0));

function badge(left: string, right: string, color: string, title: string): string {
    const lw = textWidth(left) + 20;
    const rw = textWidth(right) + 20;
    const w = lw + rw;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="24" viewBox="0 0 ${w} 24" role="img" aria-label="${escape(title)}">
<title>${escape(title)}</title>
<clipPath id="r"><rect width="${w}" height="24" rx="5"/></clipPath>
<g clip-path="url(#r)"><rect width="${lw}" height="24" fill="#1c1917"/><rect x="${lw}" width="${rw}" height="24" fill="${color}"/></g>
<g fill="#fff" font-family="Verdana,Segoe UI,Helvetica,Arial,sans-serif" font-size="11" font-weight="600">
<text x="${lw / 2}" y="16" text-anchor="middle">${escape(left)}</text>
<text x="${lw + rw / 2}" y="16" text-anchor="middle">${escape(right)}</text>
</g></svg>`;
}

const LABELS = {
    fr: { none: 'non mesuré', avg: ' en moyenne', title: '{slug} : {co2} g de CO₂ par visite{avg}, note {grade} (CarbWeb)', unmeasured: '{slug} n’a pas encore été mesuré par CarbWeb', dec: ',' },
    de: { none: 'nicht gemessen', avg: ' im Durchschnitt', title: '{slug}: {co2} g CO₂ pro Besuch{avg}, Note {grade} (CarbWeb)', unmeasured: '{slug} wurde noch nicht von CarbWeb gemessen', dec: '.' },
    en: { none: 'not measured', avg: ' on average', title: '{slug}: {co2} g of CO₂ per visit{avg}, rating {grade} (CarbWeb)', unmeasured: '{slug} has not been measured by CarbWeb yet', dec: '.' },
} as const;

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string[] }> }) {
    const langParam = request.nextUrl.searchParams.get('lang');
    const L = LABELS[langParam === 'de' || langParam === 'en' ? langParam : 'fr'];
    const segments = [...(await params).slug];
    segments[segments.length - 1] = segments[segments.length - 1].replace(/\.svg$/i, '');
    const slug = slugFromSegments(segments);
    const report = await readReport(slug);
    const pageResult = report?.latest.mobile ?? report?.latest.desktop;
    // Domaine seul : la moyenne du site entier, si son analyse est plus récente que la mesure de l'accueil
    const siteReport = slug.includes('/') ? null : await readSite(slug);
    const site = siteIsNewer(siteReport, pageResult?.analyzedAt) ? siteReport?.summary : undefined;
    const result = site ? { co2PerVisit: site.avgCo2, grade: site.grade } : pageResult;
    recordEmbed(request, slug, 'badge');

    const co2 = result ? result.co2PerVisit.toFixed(2).replace('.', L.dec) : '';
    const svg = result
        ? badge('CarbWeb', `${co2} g CO₂ · ${result.grade}`, GRADE_COLORS[result.grade] || '#57534e',
            L.title.replace('{slug}', slug).replace('{co2}', co2).replace('{avg}', site ? L.avg : '').replace('{grade}', result.grade))
        : badge('CarbWeb', L.none, '#57534e', L.unmeasured.replace('{slug}', slug));

    return new Response(svg, {
        headers: {
            'Content-Type': 'image/svg+xml; charset=utf-8',
            // Le badge est recalculé à chaque requête depuis la dernière mesure. Les navigateurs le gardent 5 min au plus,
            // comme les données du widget (/api/rapport) : une nouvelle analyse apparaît partout en 5 min au maximum.
            'Cache-Control': 'public, max-age=300, s-maxage=300',
            'Access-Control-Allow-Origin': '*',
        },
    });
}
