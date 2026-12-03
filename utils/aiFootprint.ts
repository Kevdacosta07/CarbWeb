// Empreinte d'une réponse d'IA générative, selon la méthode EcoLogits (licence MPL 2.0, méthodologie CC BY-SA 4.0),
// transcrite de ecologits/impacts/llm.py et ecologits/tracers/utils.py (relevés le 2 décembre 2026).
// Les tailles des modèles fermés sont les estimations d'EcoLogits (ecologits/data/models.json) : les fournisseurs
// ne les publient pas. Le calcul ne mesure rien chez le fournisseur : c'est une estimation, présentée en fourchette.

const GPU_ENERGY = { alpha: 1.1665273170451914e-6, beta: -0.011205921025579175, gamma: 4.052928146734005e-5 }; // Wh par token et par GPU
const LATENCY = { alpha: 0.0006785088094353663, beta: 0.0003119310311688259, gamma: 0.019473717579473387 }; // s par token
const BATCH = 64;
const QUANTIZATION_BITS = 16;
const GPU_MEMORY = 80; // Go (H100)
const GPU_EMBODIED = 273; // kg CO2e par GPU
const SERVER_GPUS = 8;
const SERVER_POWER = 1.2; // kW, serveur sans ses GPU
const SERVER_EMBODIED = 5700; // kg CO2e
const LIFESPAN = 3 * 365 * 24 * 3600; // s

// Centres de données par fournisseur (PUE) et intensité carbone de l'électricité du pays (kg CO2e/kWh, EcoLogits).
const PROVIDERS = {
    openai: { name: 'OpenAI', pue: [1.2, 1.2], grid: 0.3844 }, // États-Unis
    anthropic: { name: 'Anthropic', pue: [1.09, 1.14], grid: 0.3844 }, // États-Unis
    google: { name: 'Google', pue: [1.09, 1.09], grid: 0.3844 }, // États-Unis
    mistral: { name: 'Mistral AI', pue: [1.16, 1.16], grid: 0.03526 }, // Suède
} as const;
export type AiProvider = keyof typeof PROVIDERS;

export interface AiModel {
    id: string;
    label: string;
    provider: AiProvider;
    active: [number, number]; // milliards de paramètres actifs (min, max)
    total: [number, number]; // milliards de paramètres au total
}

// Modèles proposés, avec leur nom dans les données EcoLogits.
export const AI_MODELS: AiModel[] = [
    { id: 'gpt-6.2-sol', label: 'GPT-6.2 Sol', provider: 'openai', active: [38, 112], total: [375, 375] },
    { id: 'gpt-6-luna', label: 'GPT-6 Luna', provider: 'openai', active: [3.8, 11], total: [38, 38] },
    { id: 'claude-opus-5-5', label: 'Claude Opus 5.5', provider: 'anthropic', active: [70, 200], total: [670, 670] },
    { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', provider: 'anthropic', active: [29, 88], total: [293, 293] },
    { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5', provider: 'anthropic', active: [10, 35], total: [10, 35] },
    { id: 'gemini-pro-latest', label: 'Gemini Pro', provider: 'google', active: [120, 360], total: [1200, 1200] },
    { id: 'gemini-flash-latest', label: 'Gemini Flash', provider: 'google', active: [75, 200], total: [750, 750] },
    { id: 'mistral-large-4', label: 'Mistral Large 4', provider: 'mistral', active: [52, 52], total: [1050, 1050] },
    { id: 'mistral-small-latest', label: 'Mistral Small', provider: 'mistral', active: [8, 8], total: [119, 119] },
];

export const providerName = (p: AiProvider) => PROVIDERS[p].name;

/** Longueur de réponse en tokens (1 token ≈ 0,75 mot). */
export const RESPONSE_TOKENS = { short: 150, medium: 400, long: 1000 } as const;
export type ResponseLength = keyof typeof RESPONSE_TOKENS;

function one(active: number, total: number, tokens: number, pue: number, grid: number) {
    const gpuEnergyKwh = (tokens * (GPU_ENERGY.alpha * Math.exp(GPU_ENERGY.beta * BATCH) * active + GPU_ENERGY.gamma)) / 1000;
    const latency = tokens * (LATENCY.alpha * active + LATENCY.beta * BATCH + LATENCY.gamma);
    const gpus = 2 ** Math.ceil(Math.log2(Math.ceil((1.2 * total * QUANTIZATION_BITS) / 8 / GPU_MEMORY)));
    const serverKwh = (latency / 3600) * SERVER_POWER * (gpus / SERVER_GPUS) * (1 / BATCH);
    const energyKwh = pue * (serverKwh + gpus * gpuEnergyKwh);
    const embodiedKg = (latency * ((gpus / SERVER_GPUS) * SERVER_EMBODIED + gpus * GPU_EMBODIED)) / (LIFESPAN * BATCH);
    return { wh: energyKwh * 1000, grams: (energyKwh * grid + embodiedKg) * 1000 };
}

/** Énergie (Wh) et CO₂ (g, usage et fabrication du matériel) d'une réponse, en fourchette basse et haute. */
export function aiFootprint(model: AiModel, tokens: number) {
    const { pue, grid } = PROVIDERS[model.provider];
    const low = one(model.active[0], model.total[0], tokens, pue[0], grid);
    const high = one(model.active[1], model.total[1], tokens, pue[1], grid);
    return { whMin: low.wh, whMax: high.wh, gMin: low.grams, gMax: high.grams };
}
