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
