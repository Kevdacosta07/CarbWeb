import { ARTICLES } from '@/content/blog';

// Résumé du site pour les assistants IA : ce qu'est CarbWeb et où trouver chaque page.
export const dynamic = 'force-static';

const SITE = 'https://carbweb.ch';

export function GET() {
    const blog = ARTICLES.map((a) => `- [${a.title}](${SITE}/blog/${a.slug}) : ${a.description}`).join('\n');
    const body = `# CarbWeb

> Calculateur gratuit de l'empreinte carbone d'un site web, fait en Suisse. CarbWeb mesure le poids d'une page avec Google PageSpeed Insights, vérifie si l'hébergeur est vert (Green Web Foundation) et convertit le tout en grammes de CO₂ par visite avec le modèle Sustainable Web Design v4 (CO2.js). Chaque page reçoit une note de A+ à F.

Le site existe en français (racine), en allemand (/de) et en anglais (/en). Il est édité par Helveit, agence web à Genève (https://helveit.ch). Contact : info@carbweb.ch.

## Pages principales

- [Analyseur](${SITE}/) : mesure d'une page, d'un site entier (jusqu'à 15 pages) ou de l'usage d'une IA.
- [Méthodologie](${SITE}/methodologie) : données collectées, formules, coefficients, note A+ à F et limites du calcul.
- [Baromètre des cantons](${SITE}/barometre) : poids et CO₂ des sites officiels des cantons suisses (25 des 26 mesurés dans l'édition du 30 novembre 2026), avec la même méthode.
- [Badge carbone pour les entreprises](${SITE}/badge-carbone) : afficher la note carbone de son site avec un badge gratuit, générateur de code et guide d'installation.
- [Widget, badge et API](${SITE}/developpeurs) : afficher l'empreinte d'un site et récupérer un rapport en JSON.
- [Sites qui utilisent CarbWeb](${SITE}/sites) : liste publique des sites qui affichent le widget ou le badge.
- [Extension Chrome](${SITE}/extension) : estimation locale de l'énergie et du CO₂ des réponses d'IA (ChatGPT, Claude, Gemini).
- [Confidentialité](${SITE}/confidentialite) : données traitées, sans cookies ni suivi des visiteurs.

## Blog (en français)

- [Tous les articles](${SITE}/blog)
${blog}

## Versions traduites

- Deutsch : ${SITE}/de, ${SITE}/de/methodologie, ${SITE}/de/barometre
- English : ${SITE}/en, ${SITE}/en/methodologie, ${SITE}/en/barometre

## Plan du site

- ${SITE}/sitemap.xml
`;
    return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
