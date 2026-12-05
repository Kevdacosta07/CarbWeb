export type Strategy = 'mobile' | 'desktop';

export type OpportunityId = 'images' | 'javascript' | 'css' | 'fonts';

export interface OpportunityItem {
    url: string;
    totalBytes: number;
    wastedBytes: number;
}

export interface Opportunity {
    id: OpportunityId;
    title: string;
    advice: string;
    savingsBytes: number;
    savingsCo2: number;
    items: OpportunityItem[];
}

export interface CarbonAnalysisResult {
    url: string;
    strategy: Strategy;
    analyzedAt: string; // ISO
    lighthouseVersion?: string;

    totalBytes: number;
    requests: number;
    // Reste de la page, téléchargé pendant le défilement : PageSpeed ne le charge pas, le Chrome de CarbWeb le pèse.
    // Déjà inclus dans totalBytes. Absent des mesures d'avant décembre 2026 ou si la mesure n'a pas pu se faire.
    belowFold?: { bytes: number; requests: number };
    // Couleurs de la page entière, mesurées par le Chrome de CarbWeb (utils/fullPage.ts). N'entre pas dans le CO₂.
    // Absent des mesures d'avant décembre 2026 ou si la capture n'a pas pu se faire.
    screen?: { luminance: number; lightShare: number; darkShare: number };
    breakdown: { html: number; css: number; js: number; images: number; fonts: number; other: number }; // octets

    co2PerVisit: number; // g, moyenne mondiale (SWD v4)
    co2PerVisitSwiss: number; // g, électricité suisse pour tous les segments
    grade: string; // note SWD A+ à F
    score: number; // score CarbWeb sur 100

    isGreenHosted: boolean;
    hostedBy?: string;

    performance: number; // score Lighthouse 0-100
    performanceMetrics: { fcp: number; lcp: number; cls: number; tbt: number; speedIndex?: number };

    opportunities: Opportunity[];
    potential: { savingsBytes: number; totalBytes: number; co2PerVisit: number; grade: string } | null;
    thirdParties: { entity: string; transferSize: number }[];
    largestResources: { url: string; transferSize: number }[];

    medianCo2: number; // g pour la page mobile médiane (2,3 Mo)
}

export interface HistoryEntry {
    date: string;
    strategy: Strategy;
    totalBytes: number;
    co2PerVisit: number;
    grade: string;
}

export interface StoredReport {
    slug: string;
    url: string;
    updatedAt: string;
    latest: Partial<Record<Strategy, CarbonAnalysisResult>>;
    history: HistoryEntry[];
}

export interface SitePage {
    url: string;
    slug: string;
    status: 'pending' | 'running' | 'done' | 'error';
    totalBytes?: number;
    co2PerVisit?: number;
    grade?: string;
    error?: string;
}

export interface SharedFix {
    url: string;
    kind: string; // famille de correction (images, javascript, css)
    pages: number; // nombre de pages mesurées où ce fichier est signalé
    wastedBytes: number; // économie sur une page
}

export interface SiteSummary {
    pagesMeasured: number;
    avgBytes: number;
    avgCo2: number;
    medianCo2: number;
    grade: string;
    avgCo2Swiss: number;
    heaviest: { url: string; slug: string; co2PerVisit: number; totalBytes: number };
    lightest: { url: string; slug: string; co2PerVisit: number; totalBytes: number };
    potentialAvgCo2: number | null;
    potentialGrade: string | null;
    sharedFixes: SharedFix[];
}

export interface SiteReport {
    host: string;
    home: string;
    status: 'running' | 'done' | 'error';
    source: 'sitemap' | 'liens' | 'accueil';
    startedAt: string;
    finishedAt?: string;
    isGreenHosted?: boolean;
    hostedBy?: string;
    pages: SitePage[];
    summary?: SiteSummary;
    error?: string;
}
