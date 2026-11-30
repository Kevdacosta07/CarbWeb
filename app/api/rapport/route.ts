import { NextRequest, NextResponse } from 'next/server';
import { readReport, slugFor } from '@/utils/reportStore';

// Lecture publique d'un rapport déjà calculé : GET /api/rapport?url=exemple.ch
export async function GET(request: NextRequest) {
    const slug = slugFor(request.nextUrl.searchParams.get('url') || '');
    if (!slug) return NextResponse.json({ error: 'Paramètre url manquant ou invalide' }, { status: 400, headers: cors });
    const report = await readReport(slug);
    if (!report) return NextResponse.json({ error: 'Aucun rapport pour cette page' }, { status: 404, headers: cors });
    return NextResponse.json(report, { headers: { ...cors, 'Cache-Control': 'public, max-age=300' } });
}

const cors = { 'Access-Control-Allow-Origin': '*' };
