import { NextRequest, NextResponse } from 'next/server';
import { readReport, slugFor } from '@/utils/reportStore';
import { readSite, siteIsNewer } from '@/utils/siteStore';
import { recordEmbed } from '@/utils/embedStore';

// Lecture publique d'un rapport déjà calculé : GET /api/rapport?url=exemple.ch
// Pour un domaine seul (sans chemin), la moyenne du site est ajoutée dans « site » quand elle existe et qu'elle est plus récente.
const cors = { 'Access-Control-Allow-Origin': '*' };

export async function GET(request: NextRequest) {
    const slug = slugFor(request.nextUrl.searchParams.get('url') || '');
    if (!slug) return NextResponse.json({ error: 'Paramètre url manquant ou invalide' }, { status: 400, headers: cors });

    const report = await readReport(slug);
    const siteReport = slug.includes('/') ? null : await readSite(slug);
    // Moyenne du site seulement si elle est plus récente que la mesure de la page (le widget l'affiche en priorité)
    const pageAt = (report?.latest.mobile ?? report?.latest.desktop)?.analyzedAt;
    const site = siteReport?.summary && siteIsNewer(siteReport, pageAt)
        ? { host: siteReport.host, finishedAt: siteReport.finishedAt, isGreenHosted: siteReport.isGreenHosted ?? false, ...siteReport.summary }
        : undefined;

    // Appel venant du widget installé sur un site : on le note pour la liste publique des sites qui utilisent le script.
    recordEmbed(request, slug, 'widget');
    if (!report && !site) return NextResponse.json({ error: 'Aucun rapport pour cette page' }, { status: 404, headers: cors });
    const body = report ? { ...report, site } : { slug, url: `https://${slug}/`, latest: {}, history: [], site };
    return NextResponse.json(body, { headers: { ...cors, 'Cache-Control': 'public, max-age=300' } });
}
