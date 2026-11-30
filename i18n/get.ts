import { fr, type Dict } from './dictionaries/fr';
import { de } from './dictionaries/de';
import { en } from './dictionaries/en';
import type { Locale } from './config';

const dictionaries: Record<Locale, Dict> = { fr, de, en };

export function getDict(lang: Locale): Dict {
    return dictionaries[lang];
}
