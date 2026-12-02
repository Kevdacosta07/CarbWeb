// Mesure les sites du baromètre et ajoute une édition à content/barometre.json.
// Lancé par le workflow « Baromètre » (secret PAGESPEED_API_KEY) : npx tsx scripts/barometre.ts
import { readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { analyzeWebsite } from '../utils/CarbonCalculator';

type Site = { code: string; name: string; url: string };
const root = path.join(__dirname, '..');
const sitesFile = JSON.parse(readFileSync(path.join(root, 'content/barometre-sites.json'), 'utf8')) as { title: string; sites: Site[] };
const dataPath = path.join(root, 'content/barometre.json');
const data = JSON.parse(readFileSync(dataPath, 'utf8')) as { editions: unknown[] };

async function measure(site: Site) {
    for (let attempt = 1; attempt <= 3; attempt++) {
        try {
            const r = await analyzeWebsite(site.url, 'mobile');
            console.log(`${site.code} ${r.grade} ${r.co2PerVisit} g ${(r.totalBytes / 1e6).toFixed(2)} Mo`);
            return {
                ...site,
                finalUrl: r.url,
                totalBytes: r.totalBytes,
                requests: r.requests,
                co2PerVisit: r.co2PerVisit,
                co2PerVisitSwiss: r.co2PerVisitSwiss,
                grade: r.grade,
                performance: r.performance,
                isGreenHosted: r.isGreenHosted,
                hostedBy: r.hostedBy ?? null,
                potentialGrade: r.potential?.grade ?? null,
                potentialSavingsBytes: r.potential?.savingsBytes ?? 0,
                images: r.breakdown.images,
                javascript: r.breakdown.js,
            };
        } catch (e) {
            console.warn(`${site.code} tentative ${attempt} : ${e instanceof Error ? e.message : e}`);
            await new Promise((res) => setTimeout(res, 15_000 * attempt));
        }
    }
    return { ...site, error: true };
}

async function main() {
    const results = [];
    // Trois sites à la fois pour rester sous les limites de PageSpeed Insights.
    for (let i = 0; i < sitesFile.sites.length; i += 3) {
        results.push(...(await Promise.all(sitesFile.sites.slice(i, i + 3).map(measure))));
    }
    const ok = results.filter((r) => !('error' in r));
    if (ok.length < sitesFile.sites.length * 0.8) {
        console.error(`Seulement ${ok.length} sites mesurés : édition non enregistrée.`);
        process.exit(1);
    }
    const date = new Date().toISOString();
    data.editions.unshift({ id: date.slice(0, 10), date, title: sitesFile.title, strategy: 'mobile', results });
    // Le site n'affiche que la dernière édition : on garde un an d'historique (52 éditions hebdomadaires).
    data.editions = data.editions.slice(0, 52);
    writeFileSync(dataPath, JSON.stringify(data, null, 2) + '\n');
    console.log(`Édition ${date.slice(0, 10)} : ${ok.length}/${results.length} sites mesurés.`);
}

main();
