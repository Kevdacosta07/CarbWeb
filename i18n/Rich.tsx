import { Fragment, type ReactNode } from 'react';
import { localePath, type Locale } from './config';

// Mise en forme minimale pour les textes des dictionnaires : **gras**, `code`, [lien](/chemin ou https://…).
const TOKEN = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;

export function Rich({ text, lang, linkClass = 'text-emerald-600 underline underline-offset-4' }: { text: string; lang: Locale; linkClass?: string }) {
    const parts = text.split(TOKEN);
    const out: ReactNode[] = parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
        if (part.startsWith('`') && part.endsWith('`')) return <code key={i} className="font-mono">{part.slice(1, -1)}</code>;
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (link) {
            const href = link[2];
            if (href.startsWith('/')) return <a key={i} href={localePath(lang, href)} className={linkClass}>{link[1]}</a>;
            if (href.startsWith('mailto:')) return <a key={i} href={href} className={linkClass}>{link[1]}</a>;
            return <a key={i} href={href} target="_blank" rel="noreferrer" className={linkClass}>{link[1]}</a>;
        }
        return <Fragment key={i}>{part}</Fragment>;
    });
    return <>{out}</>;
}
