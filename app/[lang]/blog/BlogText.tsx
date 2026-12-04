import { Rich } from '@/i18n/Rich';
import type { Block } from '@/content/blog';

// Typographie française : espace insécable avant : ; ? ! » et après «.
export const nbsp = (s: string) => s.replace(/ ([:;?!»])/g, ' $1').replace(/« /g, '« ');

const link = 'font-medium text-emerald-700 dark:text-emerald-400 underline underline-offset-4';

export function Text({ text }: { text: string }) {
    return <Rich text={nbsp(text)} lang="fr" linkClass={link} />;
}

export function Blocks({ blocks }: { blocks: Block[] }) {
    return (
        <>
            {blocks.map((b, i) => {
                if ('h3' in b) return <h3 key={i} className="mt-8 text-lg font-semibold text-stone-900 dark:text-white">{nbsp(b.h3)}</h3>;
                if ('list' in b) {
                    return (
                        <ul key={i} className="mt-4 space-y-2 pl-5 list-disc marker:text-emerald-600">
                            {b.list.map((item, j) => <li key={j}><Text text={item} /></li>)}
                        </ul>
                    );
                }
                return <p key={i} className="mt-4"><Text text={b.p} /></p>;
            })}
        </>
    );
}
