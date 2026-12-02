import { MetadataRoute } from 'next';
import { locales, localePath } from '@/i18n/config';

const SITE = 'https://carbweb.ch';
const PAGES: { path: string; changeFrequency: 'weekly' | 'monthly'; priority: number }[] = [
    { path: '/', changeFrequency: 'weekly', priority: 1 },
    { path: '/barometre', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/methodologie', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/developpeurs', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/sites', changeFrequency: 'weekly', priority: 0.6 },
    { path: '/confidentialite', changeFrequency: 'monthly', priority: 0.3 },
];

export default function sitemap(): MetadataRoute.Sitemap {
    return PAGES.flatMap((page) =>
        locales.map((lang) => ({
            url: `${SITE}${localePath(lang, page.path)}`,
            lastModified: new Date(),
            changeFrequency: page.changeFrequency,
            priority: lang === 'fr' ? page.priority : Math.round(page.priority * 0.9 * 10) / 10,
            alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${SITE}${localePath(l, page.path)}`])) },
        })),
    );
}
