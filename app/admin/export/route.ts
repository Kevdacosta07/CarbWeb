import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/utils/adminAuth';
import { readAnalyses } from '@/utils/analysisLog';
import { filterEvents, OUTCOMES, type Search } from '../filters';

// Export CSV des analyses, avec les mêmes filtres que la liste. Réservé au compte admin.
export const dynamic = 'force-dynamic';

const cell = (v: unknown) => {
    const s = v == null ? '' : String(v);
    // Échappe les guillemets et neutralise les formules quand le fichier est ouvert dans un tableur.
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
};

export async function GET(request: NextRequest) {
    if (!(await isAdmin())) return new NextResponse('Non autorisé', { status: 401 });
    const s = Object.fromEntries(request.nextUrl.searchParams) as Search;
    const rows = filterEvents(await readAnalyses(), s);
    const header = ['date', 'type', 'adresse', 'rapport', 'appareil', 'resultat', 'note', 'co2_g', 'poids_octets', 'pages', 'duree_s', 'origine', 'erreur', 'archive'];
    const lines = rows.map((e) => [
        e.at, e.kind, e.target, e.report, e.strategy, OUTCOMES[e.outcome]?.label ?? e.outcome, e.grade, e.co2, e.bytes, e.pages,
        e.durationMs != null ? Math.round(e.durationMs / 1000) : '', e.source, e.error, e.historical ? 'oui' : '',
    ].map(cell).join(','));
    const csv = '﻿' + [header.join(','), ...lines].join('\n');
    return new NextResponse(csv, {
        headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="carbweb-analyses-${new Date().toISOString().slice(0, 10)}.csv"`,
            'Cache-Control': 'no-store',
        },
    });
}
