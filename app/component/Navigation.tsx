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

    // Menu ouvert : la page ne défile plus derrière, et Échap le referme.
    useEffect(() => {
        if (!isOpen) return;
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsOpen(false); };
        document.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = previous;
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

            {/* Menu mobile : un voile flou apparaît en fondu, puis les liens sortent du flou l'un après l'autre */}
            <div
                id="menu-mobile"
                aria-hidden={!isOpen}
                inert={!isOpen}
                className={`fixed inset-0 z-40 md:hidden bg-stone-50/70 dark:bg-stone-950/70 transition-[opacity,backdrop-filter,-webkit-backdrop-filter] duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${
                    isOpen ? 'opacity-100 backdrop-blur-2xl' : 'pointer-events-none opacity-0 backdrop-blur-none'
                }`}
            >
                <div className="flex flex-col items-center justify-center h-full gap-8">
                    {navItems.map((item, i) => (
                        <Link
                            key={item.label}
                            href={item.href}
                            onClick={() => setIsOpen(false)}
                            style={{ transitionDelay: isOpen ? `${120 + i * 60}ms` : '0ms' }}
                            className={`text-3xl font-bold text-stone-900 dark:text-white hover:text-emerald-500 transition-[opacity,transform,filter,color] duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${
                                isOpen ? 'opacity-100 translate-y-0 blur-0' : 'opacity-0 translate-y-3 blur-sm'
                            }`}
                        >
                            {item.label}
                        </Link>
                    ))}
                    <div
                        style={{ transitionDelay: isOpen ? `${120 + navItems.length * 60}ms` : '0ms' }}
                        className={`transition-[opacity,transform,filter] duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${
                            isOpen ? 'opacity-100 translate-y-0 blur-0' : 'opacity-0 translate-y-3 blur-sm'
                        }`}
                    >
                        <LanguageMenu lang={lang} label={t.nav.language} targetFor={targetFor} onNavigate={() => setIsOpen(false)} large />
                    </div>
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
