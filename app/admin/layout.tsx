import type { Metadata } from 'next';
import { Outfit } from 'next/font/google';
import '../globals.css';

// Espace d'administration : mise en page séparée du site public, jamais indexée.
const outfit = Outfit({ subsets: ['latin'], display: 'swap', variable: '--font-outfit' });

export const metadata: Metadata = {
    title: 'Administration | CarbWeb',
    robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="fr" className={outfit.variable}>
            <body className="min-h-screen bg-stone-50 text-stone-900 antialiased font-sans">{children}</body>
        </html>
    );
}
