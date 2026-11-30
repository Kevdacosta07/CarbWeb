import type { Metadata } from 'next';
import { SectionNav, type NavSection } from './SectionNav';

export const metadata: Metadata = {
    title: 'Méthodologie : comment CarbWeb calcule l\'empreinte carbone d\'un site',
    description: 'CarbWeb mesure le poids d\'une page avec Google PageSpeed Insights, vérifie l\'hébergement avec la Green Web Foundation et convertit le tout en CO₂ avec le modèle Sustainable Web Design v4 (CO2.js). Formules, coefficients et limites.',
    alternates: { canonical: '/methodologie' },
    openGraph: {
        title: 'Méthodologie de CarbWeb',
        description: 'Le modèle Sustainable Web Design v4, les données utilisées et les limites du calcul, expliqués simplement.',
        url: 'https://carbweb.ch/methodologie',
        type: 'article',
        locale: 'fr_CH',
    },
};

const UPDATED = '30 novembre 2026';

const sections: NavSection[] = [
    { id: 'overview', title: 'En bref', icon: '🔬' },
    { id: 'data-collection', title: 'Données collectées', icon: '📊' },
    { id: 'calculations', title: 'Le calcul', icon: '🧮' },
    { id: 'rating', title: 'La note A+ à F', icon: '🏷️' },
    { id: 'score', title: 'Score et projections', icon: '📈' },
    { id: 'site', title: 'Analyse d’un site', icon: '🗂️' },
    { id: 'limitations', title: 'Limites', icon: '⚠️' },
    { id: 'bibliography', title: 'Sources', icon: '📚' },
];

// Coefficients du modèle Sustainable Web Design v4, tels que codés dans CO2.js 0.19.
const coefficients = [
    { segment: 'Centres de données', operational: '0,055', embodied: '0,012', total: '0,067', share: '22 %' },
    { segment: 'Réseau', operational: '0,059', embodied: '0,013', total: '0,072', share: '24 %' },
    { segment: 'Appareils des visiteurs', operational: '0,080', embodied: '0,081', total: '0,161', share: '54 %' },
];

const ratings = [
    { grade: 'A+', max: '≤ 0,040 g', color: 'text-emerald-500' },
    { grade: 'A', max: '≤ 0,079 g', color: 'text-emerald-500' },
    { grade: 'B', max: '≤ 0,145 g', color: 'text-teal-500' },
    { grade: 'C', max: '≤ 0,209 g', color: 'text-yellow-500' },
    { grade: 'D', max: '≤ 0,278 g', color: 'text-orange-500' },
    { grade: 'E', max: '≤ 0,359 g', color: 'text-red-500' },
    { grade: 'F', max: '> 0,359 g', color: 'text-red-600' },
];

const dataCollection = [
    {
        step: 'Chargement de la page par Google',
        description: 'CarbWeb demande à Google PageSpeed Insights de charger la page dans Lighthouse, en simulation mobile (téléphone de milieu de gamme, connexion 4G lente) ou ordinateur, selon votre choix.',
        used: 'Taille transférée de chaque ressource (HTML, CSS, JavaScript, images, polices, autres), nombre de requêtes, score de performance et indicateurs de vitesse (FCP, LCP, CLS, TBT).',
    },
    {
        step: 'Vérification de l\'hébergement',
        description: 'Le nom de domaine est soumis à l\'API Greencheck de la Green Web Foundation, qui tient un registre des hébergeurs ayant documenté leur usage d\'électricité renouvelable.',
        used: 'Hébergement vert ou non, et nom de l\'hébergeur quand il est connu.',
    },
];

const limitations = [
    {
        category: 'Une moyenne mondiale de l\'électricité',
        description: 'Le calcul utilise l\'intensité carbone moyenne mondiale (494 g CO₂/kWh). Or elle varie énormément selon les pays : environ 37 g CO₂/kWh en Suisse selon les données Ember reprises par CO2.js.',
        impact: 'Pour une page de 2,3 Mo servie et consultée en Suisse, CO2.js donne environ 0,14 g au lieu de 0,34 g, soit environ 60 % de moins. La note et le chiffre principal utilisent la moyenne mondiale pour rester comparables avec les autres outils ; le rapport affiche aussi le chiffre calculé avec l\'électricité suisse.',
    },
    {
        category: 'Une première visite, sans cache',
        description: 'Lighthouse charge la page comme un nouveau visiteur. Lors des visites suivantes, le navigateur réutilise une partie des fichiers déjà téléchargés.',
        impact: 'Pour les visiteurs réguliers, l\'empreinte réelle est plus faible que le chiffre affiché.',
    },
    {
        category: 'Une seule page, un seul chargement',
        description: 'Seule l\'adresse saisie est analysée, sans défilement ni interaction. Les contenus chargés plus tard (vidéos lancées, images en bas de page, applications qui chargent des données en continu) ne sont pas comptés.',
        impact: 'Le résultat peut être sous-estimé pour les pages très interactives. Les autres pages du site peuvent être plus légères ou plus lourdes.',
    },
    {
        category: 'Un modèle fondé sur les données transférées',
        description: 'Le modèle Sustainable Web Design suppose que l\'énergie consommée est proportionnelle au volume de données. C\'est une approximation : la consommation réelle d\'un serveur ou d\'un téléphone ne dépend pas seulement des octets.',
        impact: 'Le chiffre est une estimation utile pour comparer et suivre des progrès, pas une mesure physique.',
    },
    {
        category: 'Un registre d\'hébergeurs déclaratif',
        description: 'Un hébergeur absent du registre de la Green Web Foundation est compté comme non vert, même s\'il utilise de l\'électricité renouvelable. Un site derrière un CDN est souvent évalué selon le CDN.',
        impact: 'Le statut « hébergement vert » peut être inexact dans les deux sens.',
    },
];

const bibliography = [
    {
        category: 'Le modèle de calcul',
        sources: [
            {
                title: 'Sustainable Web Design : Estimating Digital Emissions',
                url: 'https://sustainablewebdesign.org/estimating-digital-emissions/',
                description: 'La méthode SWD v4 : coefficients par segment et hypothèses.',
            },
            {
                title: 'Sustainable Web Design : Digital Carbon Ratings',
                url: 'https://sustainablewebdesign.org/digital-carbon-ratings/',
                description: 'L\'échelle de notes A+ à F utilisée par CarbWeb.',
            },
            {
                title: 'Green Web Foundation : CO2.js',
                url: 'https://developers.thegreenwebfoundation.org/co2js/overview/',
                description: 'La bibliothèque libre qui effectue le calcul dans CarbWeb.',
            },
            {
                title: 'CO2.js : méthodologies de calcul',
                url: 'https://developers.thegreenwebfoundation.org/co2js/explainer/methodologies-for-calculating-website-carbon/',
                description: 'Comparaison des modèles SWD et OneByte.',
            },
        ],
    },
    {
        category: 'Les données',
        sources: [
            {
                title: 'Google PageSpeed Insights API v5',
                url: 'https://developers.google.com/speed/docs/insights/v5/about',
                description: 'Le service qui charge la page et mesure les ressources.',
            },
            {
                title: 'Green Web Foundation : API Greencheck v3',
                url: 'https://developers.thegreenwebfoundation.org/api/greencheck/v3/check-single-domain/',
                description: 'La vérification de l\'hébergement vert.',
            },
            {
                title: 'HTTP Archive : Web Almanac 2024, Page Weight',
                url: 'https://almanac.httparchive.org/en/2024/page-weight',
                description: 'Poids médian d\'une page mobile : 2 311 Ko (octobre 2024).',
            },
            {
                title: 'Ember : données sur l\'électricité',
                url: 'https://ember-energy.org/data/',
                description: 'Source des intensités carbone par pays utilisées par CO2.js.',
            },
        ],
    },
];

const card = 'bg-white dark:bg-stone-900 rounded-3xl p-8 border border-stone-200 dark:border-stone-800 shadow-sm';
const inset = 'p-4 bg-stone-50 dark:bg-stone-800/50 rounded-xl border border-stone-100 dark:border-stone-800';
const h2 = 'text-3xl font-bold mb-8 flex items-center gap-3';
const muted = 'text-stone-600 dark:text-stone-400';

export default function MethodologiePage() {
    return (
        <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#0C0C0C] text-stone-900 dark:text-stone-100 font-sans selection:bg-emerald-500/20">
            <main className="pt-32 pb-20 px-6 max-w-7xl mx-auto">
                <div className="text-center mb-20">
                    <div className="mb-6 inline-flex items-center px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 text-xs font-bold uppercase tracking-widest">
                        Mise à jour le {UPDATED}
                    </div>
                    <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight">
                        Comment CarbWeb <span className="text-emerald-600 dark:text-emerald-500">calcule</span>
                    </h1>
                    <p className="text-xl text-stone-600 dark:text-stone-400 max-w-3xl mx-auto leading-relaxed">
                        CarbWeb mesure le poids d&apos;une page, vérifie son hébergement, puis convertit ces données en CO₂ avec le modèle Sustainable Web Design v4, le même que celui de la plupart des calculateurs reconnus.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                    <aside className="lg:col-span-3 hidden lg:block">
                        <SectionNav sections={sections} />
                    </aside>

                    <div className="lg:col-span-9 space-y-24">
                        {/* En bref */}
                        <section id="overview" className="scroll-mt-32">
                            <h2 className={h2}><span aria-hidden="true" className="text-4xl">🔬</span> En bref</h2>
                            <div className={card}>
                                <p className="text-lg leading-relaxed text-stone-600 dark:text-stone-300 mb-6">
                                    Chaque fois qu&apos;une page s&apos;affiche, des données quittent un centre de données, traversent le réseau et sont traitées par l&apos;appareil du visiteur. Toutes ces étapes consomment de l&apos;électricité et ont demandé du matériel à fabriquer.
                                </p>
                                <p className="text-lg leading-relaxed text-stone-600 dark:text-stone-300 mb-8">
                                    Le modèle Sustainable Web Design estime cette énergie à partir du volume de données transféré, puis la convertit en grammes de CO₂ équivalent. Le résultat est donné <strong>par visite</strong>, pour une première visite de la page analysée.
                                </p>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    {coefficients.map((c) => (
                                        <div key={c.segment} className="p-6 bg-stone-50 dark:bg-stone-800/50 rounded-2xl border border-stone-100 dark:border-stone-800">
                                            <div className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 mb-2">{c.share}</div>
                                            <h3 className="font-bold mb-1">{c.segment}</h3>
                                            <p className="text-sm text-stone-500 dark:text-stone-400">de l&apos;empreinte estimée</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </section>

                        {/* Données collectées */}
                        <section id="data-collection" className="scroll-mt-32">
                            <h2 className={h2}><span aria-hidden="true" className="text-4xl">📊</span> Données collectées</h2>
                            <div className="grid grid-cols-1 gap-6">
                                {dataCollection.map((step, idx) => (
                                    <div key={step.step} className={`${card} relative overflow-hidden`}>
                                        <div aria-hidden="true" className="absolute top-0 right-0 p-4 opacity-5 text-6xl font-bold text-stone-900 dark:text-white select-none">{idx + 1}</div>
                                        <h3 className="text-xl font-bold mb-3 relative z-10">{step.step}</h3>
                                        <p className={`${muted} mb-6 relative z-10`}>{step.description}</p>
                                        <div className={`${inset} relative z-10`}>
                                            <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block mb-1">Ce que CarbWeb utilise</span>
                                            <span className="text-sm text-stone-700 dark:text-stone-300">{step.used}</span>
                                        </div>
                                    </div>
                                ))}
                                <p className={`text-sm ${muted}`}>
                                    Chaque analyse réussie est enregistrée et publiée sur une page de rapport publique, avec l&apos;historique des mesures de la page. Une page mesurée il y a moins de 6 heures n&apos;est pas réanalysée. CarbWeb n&apos;enregistre aucune donnée sur les visiteurs qui lancent l&apos;analyse.
                                </p>
                            </div>
                        </section>

                        {/* Le calcul */}
                        <section id="calculations" className="scroll-mt-32">
                            <h2 className={h2}><span aria-hidden="true" className="text-4xl">🧮</span> Le calcul</h2>
                            <div className="space-y-6">
                                <div className={card}>
                                    <div className="p-4 bg-stone-900 dark:bg-black rounded-xl mb-6 overflow-x-auto">
                                        <code className="text-emerald-400 font-mono text-sm md:text-base whitespace-nowrap">
                                            CO₂ (g) = octets ÷ 10⁹ × 0,300 kWh/Go × 494 g CO₂/kWh
                                        </code>
                                    </div>
                                    <p className={`${muted} mb-6`}>
                                        Le modèle attribue 0,300 kWh à chaque gigaoctet transféré, réparti en trois segments. Chaque segment compte l&apos;électricité consommée (<em>opérationnel</em>) et une part de la fabrication du matériel (<em>intrinsèque</em>). L&apos;énergie est ensuite multipliée par l&apos;intensité carbone moyenne mondiale de l&apos;électricité, 494 g CO₂/kWh.
                                    </p>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm text-left">
                                            <caption className="sr-only">Coefficients du modèle Sustainable Web Design v4, en kWh par gigaoctet</caption>
                                            <thead>
                                                <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                                                    <th scope="col" className="py-3 pr-4 font-semibold">Segment (kWh/Go)</th>
                                                    <th scope="col" className="py-3 pr-4 font-semibold">Opérationnel</th>
                                                    <th scope="col" className="py-3 pr-4 font-semibold">Intrinsèque</th>
                                                    <th scope="col" className="py-3 font-semibold">Total</th>
                                                </tr>
                                            </thead>
                                            <tbody className="font-mono text-stone-700 dark:text-stone-300">
                                                {coefficients.map((c) => (
                                                    <tr key={c.segment} className="border-b border-stone-100 dark:border-stone-800/60">
                                                        <th scope="row" className="py-3 pr-4 font-sans font-medium">{c.segment}</th>
                                                        <td className="py-3 pr-4">{c.operational}</td>
                                                        <td className="py-3 pr-4">{c.embodied}</td>
                                                        <td className="py-3">{c.total}</td>
                                                    </tr>
                                                ))}
                                                <tr>
                                                    <th scope="row" className="py-3 pr-4 font-sans font-bold">Total</th>
                                                    <td className="py-3 pr-4">0,194</td>
                                                    <td className="py-3 pr-4">0,106</td>
                                                    <td className="py-3 font-bold">0,300</td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className={card}>
                                        <h3 className="text-lg font-bold mb-3">Hébergement vert</h3>
                                        <p className={`${muted} text-sm mb-4`}>
                                            Si l&apos;hébergeur est reconnu par la Green Web Foundation, l&apos;électricité consommée par le centre de données est comptée à zéro. La fabrication des serveurs, le réseau et les appareils restent comptés.
                                        </p>
                                        <div className={inset}>
                                            <span className="font-mono text-sm text-stone-700 dark:text-stone-300">0,148 g/Mo → 0,121 g/Mo (−18 %)</span>
                                        </div>
                                    </div>
                                    <div className={card}>
                                        <h3 className="text-lg font-bold mb-3">Exemple</h3>
                                        <p className={`${muted} text-sm mb-4`}>
                                            Une page de 1 Mo émet 0,148 g de CO₂ par visite (note C), ou 0,121 g avec un hébergement vert (note B). La page mobile médiane du web, 2,3 Mo, émet 0,34 g (note E).
                                        </p>
                                        <div className={inset}>
                                            <span className="font-mono text-sm text-stone-700 dark:text-stone-300">10⁶ ÷ 10⁹ × 0,300 × 494 = 0,148 g</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Note */}
                        <section id="rating" className="scroll-mt-32">
                            <h2 className={h2}><span aria-hidden="true" className="text-4xl">🏷️</span> La note A+ à F</h2>
                            <div className={card}>
                                <p className={`${muted} mb-6`}>
                                    La lettre affichée est la note officielle du Sustainable Web Design, calculée par CO2.js à partir des grammes de CO₂ par visite. Elle permet de comparer un résultat CarbWeb avec celui d&apos;autres outils qui utilisent le même barème.
                                </p>
                                <ul className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
                                    {ratings.map((r) => (
                                        <li key={r.grade} className="p-4 bg-stone-50 dark:bg-stone-800/50 rounded-2xl border border-stone-100 dark:border-stone-800 text-center">
                                            <div className={`text-3xl font-bold ${r.color}`}>{r.grade}</div>
                                            <div className="text-xs font-mono text-stone-500 mt-1 whitespace-nowrap">{r.max}</div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </section>

                        {/* Score et projections */}
                        <section id="score" className="scroll-mt-32">
                            <h2 className={h2}><span aria-hidden="true" className="text-4xl">📈</span> Score et projections</h2>
                            <div className="space-y-6">
                                <div className={card}>
                                    <h3 className="text-lg font-bold mb-3">Le score sur 100</h3>
                                    <p className={`${muted} text-sm mb-4`}>
                                        Le score sur 100 est un indicateur propre à CarbWeb, pas un standard. Il combine quatre éléments :
                                    </p>
                                    <ul className={`${muted} text-sm space-y-2 list-disc pl-5`}>
                                        <li>le score de performance Lighthouse, jusqu&apos;à 40 points ;</li>
                                        <li>le poids de la page, jusqu&apos;à 30 points (30 pour 1 Mo ou moins, 10 au-delà de 5 Mo) ;</li>
                                        <li>les grammes de CO₂ par visite, jusqu&apos;à 20 points, selon les mêmes seuils que la note A+ à F ;</li>
                                        <li>un hébergement vert, 10 points.</li>
                                    </ul>
                                </div>
                                <div className={card}>
                                    <h3 className="text-lg font-bold mb-3">Corrections et note après corrections</h3>
                                    <p className={`${muted} text-sm mb-4`}>
                                        Les corrections viennent des audits de Lighthouse : livraison des images (format, compression, taille d&apos;affichage), JavaScript inutilisé, ancien ou en double, CSS inutilisé ou non minifié. Pour chaque fichier, CarbWeb retient l&apos;économie annoncée la plus élevée, sans dépasser le poids réellement transféré.
                                    </p>
                                    <p className={`${muted} text-sm`}>
                                        La note « après corrections » applique le même modèle au poids obtenu une fois ces économies déduites. C&apos;est une estimation : le gain réel dépend de la façon dont les corrections sont faites.
                                    </p>
                                </div>
                                <div className={card}>
                                    <h3 className="text-lg font-bold mb-3">Chiffre suisse</h3>
                                    <p className={`${muted} text-sm`}>
                                        Le rapport affiche aussi l&apos;empreinte calculée avec l&apos;intensité carbone de l&apos;électricité suisse pour le centre de données, le réseau et l&apos;appareil (données Ember reprises par CO2.js). Il correspond à un site hébergé en Suisse et consulté depuis la Suisse. La part liée à la fabrication du matériel reste calculée avec la moyenne mondiale.
                                    </p>
                                </div>
                                <div className={card}>
                                    <h3 className="text-lg font-bold mb-3">Projection annuelle et équivalences</h3>
                                    <p className={`${muted} text-sm mb-4`}>
                                        L&apos;estimation annuelle multiplie le CO₂ par visite par le nombre de visites mensuelles que vous indiquez (10 000 par défaut), puis par 12. Elle suppose que chaque visite ressemble à la page analysée.
                                    </p>
                                    <p className={`${muted} text-sm`}>
                                        Les équivalences (arbres, kilomètres en voiture, smartphones) reposent sur des ordres de grandeur courants : 22 kg de CO₂ absorbés par un arbre et par an, 180 g par kilomètre en voiture, 85 kg pour fabriquer un smartphone. Elles servent à se représenter un chiffre, pas à le mesurer.
                                    </p>
                                </div>
                            </div>
                        </section>

                        {/* Analyse d'un site */}
                        <section id="site" className="scroll-mt-32">
                            <h2 className={h2}><span aria-hidden="true" className="text-4xl">🗂️</span> Analyse d&apos;un site entier</h2>
                            <div className={card}>
                                <p className={`${muted} mb-4`}>
                                    CarbWeb ne mesure pas toutes les pages d&apos;un site : la plupart se ressemblent, et chaque mesure prend 15 à 40 secondes. Il choisit un échantillon d&apos;au plus 15 pages :
                                </p>
                                <ul className={`${muted} text-sm space-y-2 list-disc pl-5 mb-4`}>
                                    <li>les adresses viennent du plan du site (<span className="font-mono">sitemap.xml</span>, annoncé dans <span className="font-mono">robots.txt</span>), ou à défaut des liens de la page d&apos;accueil ;</li>
                                    <li>l&apos;accueil est toujours mesuré, puis une page de chaque section (/services, /blog…) à tour de rôle, en privilégiant les pages principales ;</li>
                                    <li>les fichiers (PDF, images), les pages de connexion, de panier ou de recherche sont écartés ;</li>
                                    <li>chaque page est mesurée sur mobile avec la même méthode qu&apos;une analyse simple. Une page mesurée depuis moins de 24 heures n&apos;est pas remesurée.</li>
                                </ul>
                                <p className={`${muted} text-sm mb-4`}>
                                    La <strong>moyenne</strong> donne le même poids à chaque page mesurée. La note du site est celle qui correspond au poids moyen d&apos;une page. Le rapport indique aussi la médiane, la page la plus lourde et la plus légère, et les fichiers à corriger qui reviennent sur plusieurs pages.
                                </p>
                                <p className={`${muted} text-sm`}>
                                    Limite : une moyenne pondérée par le trafic réel serait plus juste, puisque l&apos;accueil est souvent bien plus visité qu&apos;une page profonde. Il faudrait pour cela accéder aux statistiques du site.
                                </p>
                            </div>
                        </section>

                        {/* Limites */}
                        <section id="limitations" className="scroll-mt-32">
                            <h2 className={h2}><span aria-hidden="true" className="text-4xl">⚠️</span> Limites</h2>
                            <div className="bg-orange-50 dark:bg-orange-900/10 rounded-3xl p-8 border border-orange-100 dark:border-orange-900/30">
                                <div className="space-y-8">
                                    {limitations.map((limit) => (
                                        <div key={limit.category} className="relative pl-8 border-l-2 border-orange-200 dark:border-orange-800">
                                            <h3 className="font-bold text-lg text-stone-900 dark:text-white mb-2">{limit.category}</h3>
                                            <p className={`${muted} mb-4`}>{limit.description}</p>
                                            <div className="bg-white dark:bg-stone-900 p-3 rounded-lg border border-orange-100 dark:border-orange-900/20 text-sm">
                                                <span className="font-bold text-orange-600 dark:text-orange-400 block mb-1">Conséquence</span>
                                                {limit.impact}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </section>

                        {/* Sources */}
                        <section id="bibliography" className="scroll-mt-32">
                            <h2 className={h2}><span aria-hidden="true" className="text-4xl">📚</span> Sources</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {bibliography.map((category) => (
                                    <div key={category.category} className={card}>
                                        <h3 className="font-bold text-lg mb-6 border-b border-stone-100 dark:border-stone-800 pb-2">{category.category}</h3>
                                        <ul className="space-y-4">
                                            {category.sources.map((source) => (
                                                <li key={source.url}>
                                                    <a href={source.url} target="_blank" rel="noreferrer" className="group block">
                                                        <span className="block font-medium text-stone-900 dark:text-white group-hover:text-emerald-600 transition-colors mb-1">
                                                            {source.title} ↗
                                                        </span>
                                                        <span className="block text-xs text-stone-500 dark:text-stone-400">{source.description}</span>
                                                    </a>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                            <p className={`text-sm ${muted} mt-8`}>
                                Une erreur ou une question sur le calcul ? Écrivez à <a href="mailto:contact@helveit.ch" className="text-emerald-600 hover:underline">contact@helveit.ch</a>.
                            </p>
                        </section>
                    </div>
                </div>
            </main>
        </div>
    );
}
