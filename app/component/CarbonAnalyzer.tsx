'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { URLValidator } from '@/utils/urlValidator';
import { AnalysisModal } from './AnalysisModal';

export function CarbonAnalyzer() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [url, setUrl] = useState('');
    const [error, setError] = useState('');
    const [analysisStage, setAnalysisStage] = useState('');
    const [currentAnalysisUrl, setCurrentAnalysisUrl] = useState('');
    const [strategy, setStrategy] = useState<'mobile' | 'desktop'>('mobile');
    const [scope, setScope] = useState<'page' | 'site'>('page');

    const analyzeWebsite = async () => {
        if (!url.trim()) {
            setError('Veuillez entrer une URL valide');
            return;
        }

        setError('');
        setAnalysisStage('');
        setIsLoading(true);
        let navigating = false;

        try {
            setAnalysisStage('Validation de l\'URL...');

            const normalizedUrl = URLValidator.normalizeUrl(url);
            setCurrentAnalysisUrl(normalizedUrl);

            if (!URLValidator.isValidUrl(normalizedUrl)) {
                setError('Format d\'URL invalide');
                return;
            }

            if (URLValidator.isTestDomain(normalizedUrl)) {
                setError('Les domaines de test ne sont pas supportés');
                return;
            }

            setAnalysisStage('Vérification de l\'accessibilité...');

            const existenceCheck = await URLValidator.checkWebsiteExists(normalizedUrl);

            if (!existenceCheck.exists) {
                setError(existenceCheck.error || 'Site web inaccessible');
                return;
            }

            if (scope === 'site') {
                setAnalysisStage('Recherche des pages du site...');
                const siteRes = await fetch('/api/site', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ url: normalizedUrl })
                });
                const siteJson = await siteRes.json();
                if (!siteRes.ok) throw new Error(siteJson?.error || 'Analyse du site impossible');
                setAnalysisStage('Ouverture du rapport du site...');
                navigating = true;
                router.push(`/rapport/site/${siteJson.host}`);
                return;
            }

            setAnalysisStage(`Analyse des performances ${strategy === 'mobile' ? 'mobiles' : 'bureau'} et de l'hébergement...`);

            const response = await fetch('/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: normalizedUrl, strategy })
            });
            const analysisResult = await response.json();
            if (!response.ok) {
                if (response.status === 429) throw new Error(analysisResult?.error || 'limit');
                throw new Error(analysisResult?.error || 'PageSpeed');
            }

            setAnalysisStage('Ouverture du rapport...');
            navigating = true;
            router.push(`/rapport/${analysisResult.slug}${strategy === 'desktop' ? '?vue=desktop' : ''}`);

        } catch (err: any) {
            console.error('Erreur d\'analyse:', err);
            if (err.message?.includes('Clé API')) {
                setError('Service temporairement indisponible. Vérifiez la configuration API.');
            } else if (err.message?.includes('Trop d') || err.message?.includes('bloqué le robot') || err.message?.includes('site')) {
                setError(err.message);
            } else if (err.message?.includes('quota') || err.message?.includes('limit')) {
                setError('Limite API atteinte. Veuillez réessayer plus tard.');
            } else if (err.message?.includes('PageSpeed')) {
                setError('Erreur Google PageSpeed Insights. Réessayez plus tard.');
            } else if (err.message?.includes('network') || err.message?.includes('fetch')) {
                setError('Erreur de connexion. Vérifiez votre internet.');
            } else {
                setError(`Échec de l'analyse: ${err.message || 'Erreur inconnue'}`);
            }
        } finally {
            if (!navigating) {
                setIsLoading(false);
                setAnalysisStage('');
                setCurrentAnalysisUrl('');
            }
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !isLoading) {
            analyzeWebsite();
        }
    };

    return (
        <div className="w-full max-w-2xl mx-auto">
            <AnalysisModal
                isOpen={isLoading && !!analysisStage}
                stage={analysisStage}
                url={currentAnalysisUrl}
            />

            <div role="radiogroup" aria-label="Que mesurer ?" className="flex justify-center gap-2 mb-4">
                {([['page', 'Une page'], ['site', 'Tout le site (jusqu’à 15 pages)']] as const).map(([value, label]) => (
                    <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={scope === value}
                        onClick={() => setScope(value)}
                        disabled={isLoading}
                        className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${scope === value ? 'bg-stone-900 text-white border-stone-900 dark:bg-white dark:text-stone-900 dark:border-white' : 'border-stone-200 dark:border-stone-800 text-stone-500 hover:text-stone-900 dark:hover:text-white'}`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            <div className="relative group">
                {/* Glow effect */}
                <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition duration-500"></div>
                
                <div className="relative bg-white dark:bg-stone-900 rounded-2xl shadow-2xl shadow-stone-200/50 dark:shadow-black/50 border border-stone-200 dark:border-stone-800 p-2 flex flex-col sm:flex-row items-center gap-2">
                    
                    {/* Strategy Selector */}
                    <div className={`p-1 bg-stone-100 dark:bg-stone-800 rounded-xl shrink-0 ${scope === 'site' ? 'hidden' : 'flex'}`}>
                        <button
                            onClick={() => setStrategy('mobile')}
                            className={`p-2 rounded-lg transition-all ${strategy === 'mobile' ? 'bg-white dark:bg-stone-700 shadow-sm text-stone-900 dark:text-white' : 'text-stone-400 hover:text-stone-600'}`}
                            title="Analyse Mobile"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/></svg>
                        </button>
                        <button
                            onClick={() => setStrategy('desktop')}
                            className={`p-2 rounded-lg transition-all ${strategy === 'desktop' ? 'bg-white dark:bg-stone-700 shadow-sm text-stone-900 dark:text-white' : 'text-stone-400 hover:text-stone-600'}`}
                            title="Analyse Bureau"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                        </button>
                    </div>

                    {/* Input */}
                    <input
                        type="url"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Entrez l'URL du site web..."
                        className="w-full bg-transparent px-4 py-3 outline-none text-lg text-stone-900 dark:text-white placeholder-stone-400"
                        disabled={isLoading}
                    />

                    {/* Button */}
                    <button
                        onClick={analyzeWebsite}
                        disabled={isLoading || !url.trim()}
                        className="w-full sm:w-auto px-6 py-3 bg-stone-900 dark:bg-white text-white dark:text-stone-900 rounded-xl font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                    >
                        {isLoading ? 'Analyse...' : 'Analyser'}
                    </button>
                </div>
            </div>

            <p className="mt-4 text-center text-xs text-stone-500 dark:text-stone-400">
                {scope === 'site'
                    ? 'CarbWeb choisit jusqu’à 15 pages dans le plan du site et les mesure sur mobile, en quelques minutes. Le résultat est publié sur une page de rapport publique.'
                    : 'Le résultat est publié sur une page de rapport publique, que vous pourrez partager.'}
            </p>

            {error && (
                <div className="mt-4 text-center animate-in fade-in slide-in-from-top-2">
                    <span className="text-red-500 text-sm font-medium bg-red-50 dark:bg-red-900/20 px-3 py-1 rounded-full border border-red-100 dark:border-red-900/30">
                        {error}
                    </span>
                </div>
            )}
        </div>
    );
}
