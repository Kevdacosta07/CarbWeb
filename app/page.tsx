import Link from 'next/link';
import { CarbonAnalyzer } from '@/app/component/CarbonAnalyzer';
import { faq } from './faq';

export default function Home() {
  return (
    <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#0C0C0C] text-stone-900 dark:text-stone-100 transition-colors duration-500 font-sans selection:bg-emerald-500/20">
      
      <main className="relative pt-32 pb-20 px-6">
        <div className="max-w-5xl mx-auto">
            {/* Hero */}
            <div>
                <div className="flex flex-col items-center text-center mb-20">
                    <div className="mb-8 px-4 py-1.5 rounded-full border border-stone-200 dark:border-stone-800 bg-white/50 dark:bg-stone-900/50 backdrop-blur-sm text-xs font-medium uppercase tracking-widest text-stone-500 dark:text-stone-400">
                        Intelligence Web Durable
                    </div>
                    <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-8 text-balance">
                        Le web a un <br/>
                        <span className="text-emerald-600 dark:text-emerald-500">poids.</span>
                    </h1>
                    <p className="text-xl text-stone-600 dark:text-stone-400 max-w-2xl leading-relaxed">
                        Chaque octet compte. Mesurez l'empreinte carbone de votre site web et optimisez pour un internet plus vert et plus rapide.
                    </p>
                </div>

                {/* Analyzer */}
                <div className="mb-32">
                    <CarbonAnalyzer />
                </div>

                {/* Minimal Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-stone-200 dark:bg-stone-800 border border-stone-200 dark:border-stone-800 rounded-2xl overflow-hidden">
                    <div className="bg-[#FDFCF8] dark:bg-[#0C0C0C] p-10 flex flex-col items-center text-center hover:bg-stone-50 dark:hover:bg-stone-900 transition-colors">
                        <span className="text-3xl mb-4">⚡️</span>
                        <h3 className="font-bold mb-2">Vitesse</h3>
                        <p className="text-sm text-stone-500">Temps de chargement réduits, meilleure UX.</p>
                    </div>
                    <div className="bg-[#FDFCF8] dark:bg-[#0C0C0C] p-10 flex flex-col items-center text-center hover:bg-stone-50 dark:hover:bg-stone-900 transition-colors">
                        <span className="text-3xl mb-4">🌱</span>
                        <h3 className="font-bold mb-2">Écologie</h3>
                        <p className="text-sm text-stone-500">Moins d'émissions de CO2 par visite.</p>
                    </div>
                    <div className="bg-[#FDFCF8] dark:bg-[#0C0C0C] p-10 flex flex-col items-center text-center hover:bg-stone-50 dark:hover:bg-stone-900 transition-colors">
                        <span className="text-3xl mb-4">📈</span>
                        <h3 className="font-bold mb-2">SEO</h3>
                        <p className="text-sm text-stone-500">Meilleur classement sur les moteurs de recherche.</p>
                    </div>
                </div>
            </div>

            {/* Pour aller plus loin */}
            <div className="mt-24 grid grid-cols-1 md:grid-cols-2 gap-4">
                <Link href="/barometre" className="group rounded-3xl p-8 border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 hover:border-emerald-500/50 transition-colors">
                    <div className="text-3xl mb-3" aria-hidden="true">🇨🇭</div>
                    <h2 className="text-xl font-bold mb-2 group-hover:text-emerald-600">Baromètre des sites suisses</h2>
                    <p className="text-sm text-stone-600 dark:text-stone-400">Le poids et l’empreinte carbone des sites officiels des 26 cantons, mesurés avec la même méthode.</p>
                </Link>
                <Link href="/developpeurs" className="group rounded-3xl p-8 border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 hover:border-emerald-500/50 transition-colors">
                    <div className="text-3xl mb-3" aria-hidden="true">🧩</div>
                    <h2 className="text-xl font-bold mb-2 group-hover:text-emerald-600">Widget, badge et API</h2>
                    <p className="text-sm text-stone-600 dark:text-stone-400">Affichez la note de votre site dans un coin de l’écran ou avec un badge, ou récupérez les rapports en JSON.</p>
                </Link>
            </div>

            {/* Questions fréquentes (mêmes textes que le JSON-LD FAQPage) */}
            <section id="faq" aria-labelledby="faq-title" className="mt-32 scroll-mt-28">
                <h2 id="faq-title" className="text-3xl md:text-4xl font-bold tracking-tight mb-10 text-center">
                    Questions fréquentes
                </h2>
                <div className="max-w-3xl mx-auto divide-y divide-stone-200 dark:divide-stone-800 border-y border-stone-200 dark:border-stone-800">
                    {faq.map((item) => (
                        <details key={item.question} className="group py-5">
                            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                                <h3 className="text-lg font-semibold">{item.question}</h3>
                                <span aria-hidden="true" className="shrink-0 text-2xl text-emerald-600 dark:text-emerald-500 transition-transform duration-200 group-open:rotate-45">+</span>
                            </summary>
                            <p className="mt-4 text-stone-600 dark:text-stone-400 leading-relaxed">{item.answer}</p>
                        </details>
                    ))}
                </div>
                <p className="mt-8 text-center text-sm text-stone-500 dark:text-stone-400">
                    Le détail du calcul et ses limites sont expliqués dans la <a href="/methodologie" className="text-emerald-600 dark:text-emerald-500 underline underline-offset-4">méthodologie</a>.
                </p>
            </section>
        </div>
      </main>
    </div>
  );
}
