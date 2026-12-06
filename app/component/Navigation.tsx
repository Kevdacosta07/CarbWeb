'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale } from '@/i18n/LocaleProvider';
import { HelveitFavicon } from '@/app/component/HelveitLogo';
import { localeNames, localePath, locales, stripLocale, type Locale } from '@/i18n/config';

export function Navigation() {
    const [isOpen, setIsOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const closeButton = useRef<HTMLButtonElement>(null);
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

    // Menu ouvert : la page ne défile plus derrière, et Échap le referme.
    useEffect(() => {
        if (!isOpen) return;
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        // La page recule vers le centre de l'écran, pas vers le milieu du document.
        document.documentElement.style.setProperty('--menu-y', `${window.scrollY + window.innerHeight / 2}px`);
        document.documentElement.classList.add('menu-open');
        closeButton.current?.focus({ preventScroll: true });
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsOpen(false); };
        document.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = previous;
            document.documentElement.classList.remove('menu-open');
            document.removeEventListener('keydown', onKey);
        };
    }, [isOpen]);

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
                className={`page-layer fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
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
                        aria-controls="menu-mobile"
                    >
                        {/* Trois traits qui se croisent en douceur : celui du milieu s'efface en glissant */}
                        <span aria-hidden="true" className="relative block h-5 w-6">
                            <span className={`absolute right-0 h-0.5 rounded-full bg-current transition-all duration-500 ease-[cubic-bezier(.65,0,.35,1)] ${isOpen ? 'top-[9px] w-6 rotate-45' : 'top-[3px] w-6'}`} />
                            <span className={`absolute right-0 top-[9px] h-0.5 rounded-full bg-current transition-all duration-300 ease-out ${isOpen ? 'w-0 opacity-0 translate-x-2' : 'w-4 opacity-100'}`} />
                            <span className={`absolute right-0 h-0.5 rounded-full bg-current transition-all duration-500 ease-[cubic-bezier(.65,0,.35,1)] ${isOpen ? 'top-[9px] w-6 -rotate-45' : 'top-[15px] w-5'}`} />
                        </span>
                    </button>
                </div>
            </nav>

            {/* Menu mobile plein écran : la page se floute et s'efface, puis le menu sort du flou en glissant un peu depuis la gauche */}
            <div
                id="menu-mobile"
                role="dialog"
                aria-modal="true"
                aria-label={t.nav.toggleMenu}
                inert={!isOpen}
                className={`fixed inset-0 z-[60] md:hidden flex flex-col bg-stone-50/60 dark:bg-[#050505]/60 transition-[opacity,visibility] duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${
                    isOpen ? 'visible opacity-100' : 'invisible pointer-events-none opacity-0'
                }`}
            >
                <div
                    className={`flex h-full flex-col will-change-[transform,filter,opacity] transition-[opacity,transform,filter] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${
                        isOpen ? 'opacity-100 translate-x-0 blur-0 duration-500 delay-[120ms]' : 'opacity-0 -translate-x-5 blur-lg duration-300'
                    }`}
                >
                    <div className="flex items-center justify-between px-6 pt-6 pb-2">
                        <Link href={localePath(lang, '/')} onClick={() => setIsOpen(false)} className="font-bold text-xl tracking-tight text-stone-900 dark:text-white">
                            CarbWeb<span className="text-emerald-500">.</span>
                        </Link>
                        <button
                            ref={closeButton}
                            type="button"
                            onClick={() => setIsOpen(false)}
                            aria-label={t.nav.toggleMenu}
                            className="grid h-10 w-10 place-items-center rounded-full bg-stone-900/5 dark:bg-white/10 text-stone-900 dark:text-white"
                        >
                            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                                <path d="M6 6l12 12M18 6 6 18" />
                            </svg>
                        </button>
                    </div>

                    <nav className="flex-1 overflow-y-auto px-6 pt-6">
                        <ul className="space-y-1">
                            {navItems.map((item) => (
                                <li key={item.label}>
                                    <Link
                                        href={item.href}
                                        onClick={() => setIsOpen(false)}
                                        aria-current={isActive(item.path) ? 'page' : undefined}
                                        className={`flex items-center gap-4 rounded-2xl py-3 text-xl font-semibold transition-colors ${
                                            isActive(item.path) ? 'text-emerald-600 dark:text-emerald-400' : 'text-stone-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400'
                                        }`}
                                    >
                                        <NavIcon path={item.path} />
                                        {item.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        <p className="mt-8 mb-3 text-sm font-medium text-stone-500 dark:text-stone-400">{t.nav.language}</p>
                        <LanguageMenu lang={lang} label={t.nav.language} targetFor={targetFor} onNavigate={() => setIsOpen(false)} alignLeft />
                    </nav>

                    {/* Mention Helveit, en bas */}
                    <div className="px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
                        <a
                            href="https://helveit.ch/?source=carbweb-menu"
                            className="flex items-center gap-3 rounded-2xl border border-stone-900/10 dark:border-white/10 bg-white/60 dark:bg-white/5 p-3 transition-colors hover:border-emerald-500/50"
                        >
                            <HelveitFavicon className="h-10 w-10 shrink-0 rounded-xl" />
                            <span className="leading-tight">
                                <span className="block text-xs text-stone-500 dark:text-stone-400">{t.nav.byHelveit} <strong className="font-semibold text-stone-900 dark:text-white">Helveit</strong></span>
                                <span className="block text-sm font-medium text-emerald-700 dark:text-emerald-400">{t.nav.helveitTag}</span>
                            </span>
                        </a>
                    </div>
                </div>
            </div>
        </>
    );
}

/** Icône de chaque lien du menu mobile. */
function NavIcon({ path }: { path: string }) {
    const d: Record<string, string> = {
        '/methodologie': 'M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM13 4h5.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H13z',
        '/barometre': 'M4 20h16M7 16V10M12 16V5M17 16v-4',
        '/developpeurs': 'M8 7l-5 5 5 5M16 7l5 5-5 5',
        '/blog': 'M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16zM13.5 6.5l4 4',
    };
    return (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 shrink-0 opacity-80" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d={d[path] ?? 'M5 12h14'} />
        </svg>
    );
}

function LanguageMenu({ lang, label, targetFor, onNavigate, large = false, alignLeft = false }: {
    lang: Locale;
    label: string;
    targetFor: (l: Locale) => string;
    onNavigate?: () => void;
    large?: boolean;
    alignLeft?: boolean;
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
                        large ? 'left-1/2 -translate-x-1/2' : alignLeft ? 'left-0' : 'right-0'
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
