import { readEmbeds, type EmbedKind } from './embedStore';
import { readReport } from './reportStore';
import { readSite, siteIsNewer } from './siteStore';

export interface ShowcaseEntry {
    host: string;
    slug: string; // page CarbWeb affichée
    ownPage: boolean; // le site affiche sa propre note
    grade: string | null; // null : page pas encore mesurée
    co2PerVisit: number | null;
    pagesMeasured: number | null; // moyenne d'un site entier, sinon null
    kinds: EmbedKind[];
    firstSeen: string;
    url: string;
}

const MAX_AGE_MS = 60 * 24 * 60 * 60 * 1000; // un site absent depuis 60 jours disparaît de la liste
const ORDER = ['A+', 'A', 'B', 'C', 'D', 'E', 'F'];
const bare = (h: string) => h.toLowerCase().replace(/^www\./, '');

/** Tous les sites où le script ou le badge CarbWeb a été vu et vérifié, avec la note qu'ils affichent. */
export async function getShowcase(): Promise<ShowcaseEntry[]> {
    const embeds = (await readEmbeds()).filter((e) => e.verified && Date.now() - new Date(e.lastSeen).getTime() < MAX_AGE_MS);
    const entries = await Promise.all(embeds.map(async (e): Promise<ShowcaseEntry> => {
        const own = e.slugs.find((s) => bare(s.split('/')[0]) === e.host);
        const slug = own || e.slugs[0];
        const report = await readReport(slug);
        const page = report?.latest.mobile ?? report?.latest.desktop;
        // Même règle que le badge et le widget : la moyenne du site seulement si son analyse est la plus récente,
        // sinon la dernière mesure de la page. La note affichée ici suit donc chaque nouvelle analyse.
        const siteReport = slug.includes('/') ? null : await readSite(slug);
        const site = siteIsNewer(siteReport, page?.analyzedAt) ? siteReport?.summary : undefined;
        return {
            host: e.host,
            slug,
            ownPage: Boolean(own),
            grade: site?.grade ?? page?.grade ?? null,
            co2PerVisit: site?.avgCo2 ?? page?.co2PerVisit ?? null,
            pagesMeasured: site?.pagesMeasured ?? null,
            kinds: (Object.keys(e.kinds) as EmbedKind[]).sort(),
            firstSeen: e.firstSeen,
            url: e.pageUrl || `https://${e.host}/`,
        };
    }));
    // Sites notés d'abord (de A+ à F), puis ceux sans note
    const rank = (g: string | null) => (g ? ORDER.indexOf(g) : ORDER.length);
    return entries.sort((a, b) => rank(a.grade) - rank(b.grade) || (a.co2PerVisit ?? 0) - (b.co2PerVisit ?? 0) || a.host.localeCompare(b.host));
}
