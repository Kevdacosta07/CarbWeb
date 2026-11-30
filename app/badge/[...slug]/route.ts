import { NextRequest } from 'next/server';
import { readReport, slugFromSegments } from '@/utils/reportStore';
import { readSite } from '@/utils/siteStore';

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

export async function GET(_request: NextRequest, { params }: { params: Promise<{ slug: string[] }> }) {
    const segments = [...(await params).slug];
    segments[segments.length - 1] = segments[segments.length - 1].replace(/\.svg$/i, '');
    const slug = slugFromSegments(segments);
    const report = await readReport(slug);
    const site = slug.includes('/') ? null : (await readSite(slug))?.summary;
    const pageResult = report?.latest.mobile ?? report?.latest.desktop;
    // Domaine seul : la moyenne du site entier est prioritaire sur la mesure de l'accueil
    const result = site ? { co2PerVisit: site.avgCo2, grade: site.grade } : pageResult;

    const svg = result
        ? badge('CarbWeb', `${result.co2PerVisit.toFixed(2).replace('.', ',')} g CO₂ · ${result.grade}`, GRADE_COLORS[result.grade] || '#57534e',
            `${slug} : ${result.co2PerVisit.toFixed(2).replace('.', ',')} g de CO₂ par visite${site ? ' en moyenne' : ''}, note ${result.grade} (CarbWeb)`)
        : badge('CarbWeb', 'non mesuré', '#57534e', `${slug} n'a pas encore été mesuré par CarbWeb`);

    return new Response(svg, {
        headers: {
            'Content-Type': 'image/svg+xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600, s-maxage=3600',
            'Access-Control-Allow-Origin': '*',
        },
    });
}
