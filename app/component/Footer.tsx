'use client';

import Link from 'next/link';
import { useLocale } from '@/i18n/LocaleProvider';
import { localePath } from '@/i18n/config';

export function Footer() {
    const currentYear = new Date().getFullYear();
    const { lang, t } = useLocale();

    return (
        <footer className="border-t border-stone-200 dark:border-stone-800 bg-[#FDFCF8] dark:bg-[#0C0C0C] mt-auto">
            <div className="max-w-7xl mx-auto px-6 py-12">
                <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                    
                    {/* Logo / Copyright */}
                    <div className="flex flex-col items-center md:items-start gap-2">
                        <div className="text-lg font-bold tracking-tight">
                            Carb<span className="text-emerald-600 dark:text-emerald-500">Web</span>
                        </div>
                        <p className="text-sm text-stone-500 dark:text-stone-400">
                            © {currentYear} {t.footer.rights}
                        </p>
                    </div>

                    {/* Links */}
                    <div className="flex flex-wrap justify-center items-center gap-x-6 gap-y-2 text-sm font-medium text-stone-600 dark:text-stone-400">
                        <Link href={localePath(lang, '/methodologie')} className="hover:text-emerald-600 dark:hover:text-emerald-500 transition-colors">
                            {t.nav.methodology}
                        </Link>
                        <Link href={localePath(lang, '/barometre')} className="hover:text-emerald-600 dark:hover:text-emerald-500 transition-colors">
                            {t.nav.barometer}
                        </Link>
                        <Link href={localePath(lang, '/sites')} className="hover:text-emerald-600 dark:hover:text-emerald-500 transition-colors">
                            {t.footer.showcase}
                        </Link>
                        <Link href={localePath(lang, '/developpeurs')} className="hover:text-emerald-600 dark:hover:text-emerald-500 transition-colors">
                            {t.nav.developers}
                        </Link>
                        <Link href={`${localePath(lang, '/')}#faq`} className="hover:text-emerald-600 dark:hover:text-emerald-500 transition-colors">
                            {t.footer.questions}
                        </Link>
                        <Link href={localePath(lang, '/confidentialite')} className="hover:text-emerald-600 dark:hover:text-emerald-500 transition-colors">
                            {t.footer.privacy}
                        </Link>
                        <a href="mailto:info@carbweb.ch" className="hover:text-emerald-600 dark:hover:text-emerald-500 transition-colors">
                            info@carbweb.ch
                        </a>
                    </div>

                    {/* Credits */}
                    <div className="flex items-center gap-2 text-sm text-stone-500 dark:text-stone-400">
                        <span>{t.footer.builtBy}</span>
                        <a 
                            href="https://helveit.ch" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="font-semibold text-stone-900 dark:text-stone-100 hover:text-emerald-600 dark:hover:text-emerald-500 transition-colors"
                        >
                            Helveit
                        </a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
