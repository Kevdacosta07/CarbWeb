import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
    title: 'Widget, badge et API : afficher l’empreinte carbone de votre site',
    description: 'Intégrez le badge CarbWeb à votre site, lancez une analyse ou récupérez un rapport en JSON avec l’API publique de CarbWeb.',
    alternates: { canonical: '/developpeurs' },
};

const card = 'bg-white dark:bg-stone-900 rounded-3xl p-8 border border-stone-200 dark:border-stone-800';
const code = 'block text-xs md:text-sm font-mono bg-stone-900 text-emerald-300 rounded-xl p-4 overflow-x-auto whitespace-pre';

export default function DeveloppeursPage() {
    return (
        <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#0C0C0C] text-stone-900 dark:text-stone-100">
            <main className="pt-32 pb-20 px-6 max-w-4xl mx-auto space-y-10">
                <header className="text-center mb-6">
                    <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight">Widget, badge et <span className="text-emerald-600 dark:text-emerald-500">API</span></h1>
                    <p className="text-xl text-stone-600 dark:text-stone-400 max-w-2xl mx-auto">Affichez la note de votre site ou utilisez les mesures de CarbWeb dans vos propres outils. C’est gratuit et sans inscription.</p>
                </header>

                <section className={card} aria-labelledby="widget">
                    <h2 id="widget" className="text-2xl font-bold mb-3">Le widget</h2>
                    <p className="text-stone-600 dark:text-stone-400 mb-4">
                        Une pastille discrète en bas à droite de votre site affiche la note et les grammes de CO₂ par visite. Un clic ouvre le détail (poids, électricité suisse, hébergement) et le lien vers le rapport. C&apos;est celle que vous voyez en bas de cette page, pour carbweb.ch.
                    </p>
                    <code className={code}>{`<script src="https://carbweb.ch/widget.js" data-page="exemple.ch" defer></script>`}</code>
                    <ul className="text-sm text-stone-600 dark:text-stone-400 mt-4 space-y-2 list-disc pl-5">
                        <li>Analysez d&apos;abord votre page sur <Link href="/" className="text-emerald-600 underline underline-offset-4">l&apos;accueil</Link> : sans rapport, le widget ne s&apos;affiche pas.</li>
                        <li><span className="font-mono">data-page</span> : la page mesurée (par défaut, le domaine du site).</li>
                        <li><span className="font-mono">data-position=&quot;bottom-left&quot;</span> : à gauche plutôt qu&apos;à droite.</li>
                        <li><span className="font-mono">data-theme</span> : <span className="font-mono">auto</span> (par défaut), <span className="font-mono">light</span> ou <span className="font-mono">dark</span>.</li>
                        <li>Pour un domaine seul (<span className="font-mono">data-page=&quot;exemple.ch&quot;</span>), le widget et le badge affichent la moyenne du site si une analyse du site entier a été faite, sinon la mesure de l&apos;accueil.</li>
                        <li>Le widget est isolé dans un Shadow DOM : il ne modifie pas les styles de votre site et pèse environ 7 Ko.</li>
                    </ul>
                </section>

                <section className={card} aria-labelledby="badge">
                    <h2 id="badge" className="text-2xl font-bold mb-3">Le badge</h2>
                    <p className="text-stone-600 dark:text-stone-400 mb-4">
                        Analysez d’abord votre page sur <Link href="/" className="text-emerald-600 underline underline-offset-4">l’accueil</Link> : le rapport affiche le code prêt à copier. Le badge montre la dernière mesure mobile et se met à jour à chaque nouvelle analyse.
                    </p>
                    <code className={code}>{`<a href="https://carbweb.ch/rapport/exemple.ch">
  <img src="https://carbweb.ch/badge/exemple.ch.svg"
       alt="Empreinte carbone de exemple.ch, mesurée par CarbWeb" height="24">
</a>`}</code>
                    <p className="text-sm text-stone-500 mt-3">Pour une page précise : <span className="font-mono">/badge/exemple.ch/blog.svg</span>. Une page jamais mesurée affiche « non mesuré ».</p>
                </section>

                <section className={card} aria-labelledby="analyze">
                    <h2 id="analyze" className="text-2xl font-bold mb-3">Lancer une analyse</h2>
                    <code className={code}>{`POST https://carbweb.ch/api/analyze
Content-Type: application/json

{ "url": "https://exemple.ch", "strategy": "mobile" }`}</code>
                    <ul className="text-sm text-stone-600 dark:text-stone-400 mt-4 space-y-2 list-disc pl-5">
                        <li><span className="font-mono">strategy</span> : <span className="font-mono">mobile</span> (par défaut) ou <span className="font-mono">desktop</span>.</li>
                        <li>Réponse : <span className="font-mono">{'{ slug, result, cached }'}</span>. Une analyse prend 15 à 40 secondes.</li>
                        <li>Une page mesurée il y a moins de 6 heures renvoie le résultat enregistré.</li>
                        <li>Limite : 10 nouvelles analyses par adresse IP toutes les 10 minutes (réponse 429 au-delà).</li>
                        <li>Chaque résultat est publié sur <span className="font-mono">/rapport/&lt;slug&gt;</span>.</li>
                    </ul>
                </section>

                <section className={card} aria-labelledby="site-api">
                    <h2 id="site-api" className="text-2xl font-bold mb-3">Analyser un site entier</h2>
                    <code className={code}>{`POST https://carbweb.ch/api/site
Content-Type: application/json

{ "url": "exemple.ch" }

GET https://carbweb.ch/api/site?url=exemple.ch`}</code>
                    <ul className="text-sm text-stone-600 dark:text-stone-400 mt-4 space-y-2 list-disc pl-5">
                        <li>Le POST lance l&apos;analyse en arrière-plan (réponse 202) : jusqu&apos;à 15 pages, en quelques minutes.</li>
                        <li>Le GET renvoie l&apos;avancement (<span className="font-mono">status: &quot;running&quot;</span>, liste des pages) puis le résumé (<span className="font-mono">summary</span> : moyenne, médiane, note, corrections communes).</li>
                        <li>Un même site est réanalysé au plus une fois par jour. Limite : 3 analyses de site par adresse IP et par heure.</li>
                        <li>Le rapport est publié sur <span className="font-mono">/rapport/site/exemple.ch</span>.</li>
                    </ul>
                </section>

                <section className={card} aria-labelledby="read">
                    <h2 id="read" className="text-2xl font-bold mb-3">Lire un rapport</h2>
                    <code className={code}>{`GET https://carbweb.ch/api/rapport?url=exemple.ch`}</code>
                    <p className="text-sm text-stone-600 dark:text-stone-400 mt-4">
                        Renvoie la dernière mesure mobile et ordinateur, et l’historique des analyses. Les données du baromètre sont sur <span className="font-mono">/api/barometre</span>. Ces deux adresses acceptent les appels depuis n’importe quel site (CORS).
                    </p>
                </section>

                <section className={card} aria-labelledby="fields">
                    <h2 id="fields" className="text-2xl font-bold mb-3">Principaux champs</h2>
                    <dl className="grid grid-cols-1 sm:grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
                        {[
                            ['co2PerVisit', 'grammes de CO₂ par visite, modèle SWD v4, moyenne mondiale'],
                            ['co2PerVisitSwiss', 'même calcul avec l’électricité suisse'],
                            ['grade', 'note Sustainable Web Design, de A+ à F'],
                            ['totalBytes', 'octets transférés lors d’une première visite'],
                            ['opportunities', 'corrections suggérées, avec les fichiers et les octets économisables'],
                            ['potential', 'poids, CO₂ et note estimés après corrections'],
                            ['isGreenHosted', 'hébergeur reconnu par la Green Web Foundation'],
                        ].map(([k, v]) => (
                            <div key={k} className="contents">
                                <dt className="font-mono text-emerald-700 dark:text-emerald-400">{k}</dt>
                                <dd className="text-stone-600 dark:text-stone-400">{v}</dd>
                            </div>
                        ))}
                    </dl>
                    <p className="text-sm text-stone-500 mt-4">Le détail du calcul est expliqué dans la <Link href="/methodologie" className="text-emerald-600 underline underline-offset-4">méthodologie</Link>.</p>
                </section>
            </main>
        </div>
    );
}
