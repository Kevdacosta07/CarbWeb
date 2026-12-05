'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { URLValidator } from '@/utils/urlValidator';
import { AnalysisModal } from './AnalysisModal';
import { AiCalculator } from './AiCalculator';
import { useLocale } from '@/i18n/LocaleProvider';
import { fmt, localePath } from '@/i18n/config';
import { errorText } from '@/i18n/errors';

export function CarbonAnalyzer() {
    const router = useRouter();
    const { lang, t } = useLocale();
    const [isLoading, setIsLoading] = useState(false);
    const [url, setUrl] = useState('');
    const [error, setError] = useState('');
    const [analysisStage, setAnalysisStage] = useState('');
    const [currentAnalysisUrl, setCurrentAnalysisUrl] = useState('');
    const [strategy, setStrategy] = useState<'mobile' | 'desktop'>('mobile');
    const [scope, setScope] = useState<'page' | 'site' | 'ai'>('page');

    const analyzeWebsite = async () => {
        if (!url.trim()) {
            setError(t.errors.empty);
            return;
        }

        setError('');
        setAnalysisStage('');
        setIsLoading(true);
        let navigating = false;

        try {
            setAnalysisStage(t.analyzer.stageValidate);
            const normalizedUrl = URLValidator.normalizeUrl(url);
            setCurrentAnalysisUrl(normalizedUrl);

            if (!URLValidator.isValidUrl(normalizedUrl)) {
                setError(t.errors.invalid);
                return;
            }
            if (URLValidator.isTestDomain(normalizedUrl)) {
                setError(t.errors.testDomain);
                return;
            }

            setAnalysisStage(t.analyzer.stageReach);
            const existenceCheck = await URLValidator.checkWebsiteExists(normalizedUrl);
            if (!existenceCheck.exists) {
                setError(existenceCheck.error === 'Site trop lent à répondre' ? t.errors.slow : t.errors.unreachable);
                return;
            }

            if (scope === 'site') {
                setAnalysisStage(t.analyzer.stageSiteDiscover);
                const siteRes = await fetch('/api/site', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ url: normalizedUrl }),
                });
                const siteJson = await siteRes.json();
                if (!siteRes.ok) {
                    setError(errorText(t, siteJson?.code, siteJson?.error));
                    return;
                }
                setAnalysisStage(t.analyzer.stageSiteOpen);
                navigating = true;
                router.push(localePath(lang, `/rapport/site/${siteJson.host}`));
                return;
            }

            setAnalysisStage(fmt(t.analyzer.stageMeasure, { device: strategy === 'mobile' ? t.analyzer.deviceMobile : t.analyzer.deviceDesktop }));
            const response = await fetch('/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: normalizedUrl, strategy }),
            });
            const analysisResult = await response.json();
            if (!response.ok) {
                setError(errorText(t, analysisResult?.code, analysisResult?.error));
                return;
            }

            setAnalysisStage(t.analyzer.stageOpen);
            navigating = true;
            router.push(localePath(lang, `/rapport/${analysisResult.slug}`) + (strategy === 'desktop' ? '?vue=desktop' : ''));
        } catch {
            setError(t.errors.network);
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

            <div role="radiogroup" aria-label={t.analyzer.scopeLabel} className="flex flex-wrap justify-center gap-2 mb-4">
                {/* Onglet « Votre IA » (['ai', t.analyzer.scopeAi]) masqué pour l'instant : le calculateur reste dans AiCalculator. */}
                {([['page', t.analyzer.scopePage], ['site', t.analyzer.scopeSite]] as const).map(([value, label]) => (
                    <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={scope === value}
                        onClick={() => setScope(value)}
                        disabled={isLoading}
                        className={`px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap border transition-colors ${scope === value ? 'bg-stone-900 text-white border-stone-900 dark:bg-white dark:text-stone-900 dark:border-white' : 'border-stone-200 dark:border-stone-800 text-stone-500 hover:text-stone-900 dark:hover:text-white'}`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {scope === 'ai' ? <AiCalculator /> : (<>
            <div className="relative group">
                {/* Glow effect */}
                <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition duration-500"></div>
                
                <div className="relative bg-white dark:bg-stone-900 rounded-2xl shadow-2xl shadow-stone-200/50 dark:shadow-black/50 border border-stone-200 dark:border-stone-800 p-2 flex flex-col sm:flex-row items-center gap-2">
                    
                    {/* Strategy Selector */}
                    <div className={`p-1 bg-stone-100 dark:bg-stone-800 rounded-xl shrink-0 ${scope === 'site' ? 'hidden' : 'flex'}`}>
                        <button
                            onClick={() => setStrategy('mobile')}
                            className={`p-2 rounded-lg transition-all ${strategy === 'mobile' ? 'bg-white dark:bg-stone-700 shadow-sm text-stone-900 dark:text-white' : 'text-stone-400 hover:text-stone-600'}`}
                            title={t.analyzer.mobile}
                            aria-label={t.analyzer.mobile}
                            aria-pressed={strategy === 'mobile'}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/></svg>
                        </button>
                        <button
                            onClick={() => setStrategy('desktop')}
                            className={`p-2 rounded-lg transition-all ${strategy === 'desktop' ? 'bg-white dark:bg-stone-700 shadow-sm text-stone-900 dark:text-white' : 'text-stone-400 hover:text-stone-600'}`}
                            title={t.analyzer.desktop}
                            aria-label={t.analyzer.desktop}
                            aria-pressed={strategy === 'desktop'}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                        </button>
                    </div>

                    {/* Input */}
                    <input
                        type="url"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        onKeyDown={handleKeyPress}
                        placeholder={t.analyzer.placeholder}
                        aria-label={t.analyzer.placeholder}
                        className="w-full bg-transparent px-4 py-3 outline-none text-lg text-stone-900 dark:text-white placeholder-stone-400"
                        disabled={isLoading}
                    />

                    {/* Button */}
                    <button
                        onClick={analyzeWebsite}
                        disabled={isLoading || !url.trim()}
                        className="w-full sm:w-auto px-6 py-3 bg-stone-900 dark:bg-white text-white dark:text-stone-900 rounded-xl font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                    >
                        {isLoading ? t.analyzer.submitting : t.analyzer.submit}
                    </button>
                </div>
            </div>

            <p className="mt-4 text-center text-xs text-stone-500 dark:text-stone-400">
                {scope === 'site' ? t.analyzer.noteSite : t.analyzer.notePage}
            </p>
            </>)}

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
