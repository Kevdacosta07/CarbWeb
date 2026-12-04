'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale } from '@/i18n/LocaleProvider';
import { localeNames, localePath, locales, stripLocale, type Locale } from '@/i18n/config';

export function Navigation() {
    const [isOpen, setIsOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const pathname = usePathname();
    const { lang, t } = useLocale();
    const current = stripLocale(pathname).path;

    // Handle scroll effect
    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const navItems: { href: string; path: string; label: string; external?: boolean }[] = [
        { path: '/methodologie', label: t.nav.methodology },
        { path: '/barometre', label: t.nav.barometer },
        { path: '/developpeurs', label: t.nav.developers },
        // Le blog n'existe qu'en français.
        ...(lang === 'fr' ? [{ path: '/blog', label: 'Blog' }] : []),
    ].map((item) => ({ ...item, href: localePath(lang, item.path) }));

    const isActive = (path: string) => (path === '/' ? current === '/' : current === path || current.startsWith(`${path}/`));

    // Les pages du blog n'existent qu'en français : en allemand ou en anglais, on renvoie à l'accueil.
    const targetFor = (l: Locale) => localePath(l, l !== 'fr' && (current === '/blog' || current.startsWith('/blog/')) ? '/' : current);

    return (
        <>
            <nav 
                className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
                    scrolled 
                        ? 'bg-white/80 dark:bg-stone-950/80 backdrop-blur-md border-b border-stone-200 dark:border-stone-800 py-4' 
                        : 'bg-transparent py-6'
                }`}
            >
                <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
                    {/* Logo */}
                    <Link href={localePath(lang, '/')} className="flex items-center">
                        <span className="font-bold text-xl tracking-tight text-stone-900 dark:text-white">
                            CarbWeb<span className="text-emerald-500">.</span>
                        </span>
                    </Link>

                    {/* Desktop Menu */}
                    <div className="hidden md:flex items-center gap-8">
                        {navItems.map((item) => (
                            <Link
                                key={item.label}
                                href={item.href}
                                target={item.external ? "_blank" : undefined}
                                className={`text-sm font-medium transition-colors hover:text-emerald-600 dark:hover:text-emerald-400 ${
                                    isActive(item.path)
                                        ? 'text-stone-900 dark:text-white' 
                                        : 'text-stone-500 dark:text-stone-400'
                                }`}
                            >
                                {item.label}
                            </Link>
                        ))}
                        <LanguageMenu lang={lang} label={t.nav.language} targetFor={targetFor} />
                        <Link 
                            href={localePath(lang, '/')}
                            className="px-5 py-2 rounded-full bg-stone-900 dark:bg-white text-white dark:text-stone-900 text-sm font-medium hover:opacity-90 transition-opacity"
                        >
                            {t.nav.cta}
                        </Link>
                    </div>

                    {/* Mobile Menu Button */}
                    <button
                        onClick={() => setIsOpen(!isOpen)}
                        className="md:hidden p-2 text-stone-900 dark:text-white"
                        aria-label={t.nav.toggleMenu}
                        aria-expanded={isOpen}
                    >
                        <div className="w-6 flex flex-col gap-1.5 items-end">
                            <span className={`h-0.5 bg-current transition-all duration-300 ${isOpen ? 'w-6 rotate-45 translate-y-2' : 'w-6'}`} />
                            <span className={`h-0.5 bg-current transition-all duration-300 ${isOpen ? 'opacity-0' : 'w-4'}`} />
                            <span className={`h-0.5 bg-current transition-all duration-300 ${isOpen ? 'w-6 -rotate-45 -translate-y-2' : 'w-5'}`} />
                        </div>
                    </button>
                </div>
            </nav>

            {/* Mobile Menu Overlay */}
            <div 
                className={`fixed inset-0 z-40 bg-stone-50 dark:bg-stone-950 transition-transform duration-500 ease-in-out md:hidden ${
                    isOpen ? 'translate-y-0' : '-translate-y-full'
                }`}
            >
                <div className="flex flex-col items-center justify-center h-full gap-8">
                    {navItems.map((item) => (
                        <Link
                            key={item.label}
                            href={item.href}
                            onClick={() => setIsOpen(false)}
                            className="text-3xl font-bold text-stone-900 dark:text-white hover:text-emerald-500 transition-colors"
                        >
                            {item.label}
                        </Link>
                    ))}
                    <LanguageMenu lang={lang} label={t.nav.language} targetFor={targetFor} onNavigate={() => setIsOpen(false)} large />
                </div>
            </div>
        </>
    );
}

function LanguageMenu({ lang, label, targetFor, onNavigate, large = false }: {
    lang: Locale;
    label: string;
    targetFor: (l: Locale) => string;
    onNavigate?: () => void;
    large?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const button = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;
        const onPointer = (e: PointerEvent) => {
            if (!root.current?.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setOpen(false);
                button.current?.focus();
            }
        };
        document.addEventListener('pointerdown', onPointer);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('pointerdown', onPointer);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    return (
        <div ref={root} className="relative">
            <button
                ref={button}
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                aria-haspopup="true"
                aria-label={`${label} (${localeNames[lang]})`}
                className={`flex items-center gap-1.5 rounded-full border border-stone-200 dark:border-stone-800 font-semibold uppercase text-stone-700 dark:text-stone-200 hover:border-emerald-500/60 transition-colors ${
                    large ? 'px-4 py-2 text-base' : 'px-3 py-1.5 text-xs'
                }`}
            >
                <svg aria-hidden="true" viewBox="0 0 24 24" className={large ? 'h-5 w-5' : 'h-4 w-4'} fill="none" stroke="currentColor" strokeWidth="1.8">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
                </svg>
                {lang}
                <svg aria-hidden="true" viewBox="0 0 12 12" className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M2.5 4.5 6 8l3.5-3.5" />
                </svg>
            </button>
            {open && (
                <ul
                    aria-label={label}
                    className={`absolute z-50 mt-2 min-w-40 overflow-hidden rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 py-1.5 shadow-lg shadow-stone-900/5 ${
                        large ? 'left-1/2 -translate-x-1/2' : 'right-0'
                    }`}
                >
                    {locales.map((l) => (
                        <li key={l}>
                            <Link
                                href={targetFor(l)}
                                hrefLang={l}
                                lang={l}
                                aria-current={l === lang ? 'true' : undefined}
                                onClick={() => {
                                    setOpen(false);
                                    onNavigate?.();
                                }}
                                className={`flex items-center justify-between gap-4 px-4 py-2 text-sm transition-colors hover:bg-stone-50 dark:hover:bg-stone-800 ${
                                    l === lang ? 'font-semibold text-stone-900 dark:text-white' : 'text-stone-600 dark:text-stone-300'
                                }`}
                            >
                                {localeNames[l]}
                                <span className={`text-xs uppercase ${l === lang ? 'text-emerald-600 dark:text-emerald-400' : 'text-stone-400'}`}>{l}</span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
