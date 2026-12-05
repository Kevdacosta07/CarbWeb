import type { Metadata } from 'next';

// Image de partage par défaut (1200 × 630), reprise par toutes les pages.
export const OG_IMAGES = [{ url: '/og-image.png?v=3', width: 1200, height: 630, alt: 'CarbWeb' }];

type Og = NonNullable<Metadata['openGraph']> & { title: string; description: string };

/**
 * Open Graph et carte X/Twitter d'une page. Next.js remplace le bloc openGraph du layout
 * au lieu de le fusionner : sans ce helper, l'image et le titre de la carte X disparaissent ou restent ceux de l'accueil.
 */
export function social(og: Og): Pick<Metadata, 'openGraph' | 'twitter'> {
    return {
        openGraph: { siteName: 'CarbWeb', images: OG_IMAGES, ...og },
        twitter: { card: 'summary_large_image', title: og.title, description: og.description, images: OG_IMAGES.map((i) => i.url) },
    };
}

/** Texte brut pour les données structurées : retire la mise en forme **gras**, `code` et [lien](url). */
export function plainText(s: string): string {
    return s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1');
}
