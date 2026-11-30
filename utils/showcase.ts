import { readEmbeds, type EmbedKind } from './embedStore';
import { readReport } from './reportStore';
import { readSite } from './siteStore';

export interface ShowcaseEntry {
    host: string;
    slug: string;
    grade: string;
    co2PerVisit: number;
    pagesMeasured: number | null; // moyenne d'un site entier, sinon null (une seule page)
    kinds: EmbedKind[];
    firstSeen: string;
    url: string;
}

const MAX_AGE_MS = 60 * 24 * 60 * 60 * 1000; // un site absent depuis 60 jours disparaît de la liste
const ORDER = ['A+', 'A', 'B', 'C', 'D', 'E', 'F'];

/** Sites qui affichent leur propre note, avec la mesure que montre leur widget ou badge. */
export async function getShowcase(): Promise<ShowcaseEntry[]> {
    const embeds = (await readEmbeds()).filter((e) => Date.now() - new Date(e.lastSeen).getTime() < MAX_AGE_MS);
    const entries = await Promise.all(embeds.map(async (e): Promise<ShowcaseEntry | null> => {
        const site = e.slug.includes('/') ? null : (await readSite(e.slug))?.summary;
        const report = await readReport(e.slug);
        const page = report?.latest.mobile ?? report?.latest.desktop;
        if (!site && !page) return null;
        return {
            host: e.host,
            slug: e.slug,
            grade: site ? site.grade : page!.grade,
            co2PerVisit: site ? site.avgCo2 : page!.co2PerVisit,
            pagesMeasured: site ? site.pagesMeasured : null,
            kinds: (Object.keys(e.kinds) as EmbedKind[]).sort(),
            firstSeen: e.firstSeen,
            url: page?.url || `https://${e.host}/`,
        };
    }));
    return entries
        .filter((e): e is ShowcaseEntry => e !== null)
        .sort((a, b) => ORDER.indexOf(a.grade) - ORDER.indexOf(b.grade) || a.co2PerVisit - b.co2PerVisit || a.host.localeCompare(b.host));
}
