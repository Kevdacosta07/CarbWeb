import 'server-only';
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

// Accès à /admin, sans mot de passe : on saisit l'adresse admin, un code à 6 chiffres est envoyé par e-mail
// (à ADMIN_CODE_TO, info@carbweb.ch par défaut) et ce code ouvre une session de 12 heures.
// La session est un cookie signé avec ADMIN_SESSION_SECRET. Sans cette variable, la connexion est désactivée.

export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@helveit.ch').toLowerCase();
export const CODE_RECIPIENT = process.env.ADMIN_CODE_TO || 'info@carbweb.ch';
export const SESSION_COOKIE = 'carbweb_admin';
const SESSION_MS = 12 * 60 * 60 * 1000;

export function adminConfigured(): boolean {
    return (process.env.ADMIN_SESSION_SECRET?.length ?? 0) >= 32;
}

export function isAdminEmail(email: string): boolean {
    return email.trim().toLowerCase() === ADMIN_EMAIL;
}

function sign(value: string): string {
    return createHmac('sha256', process.env.ADMIN_SESSION_SECRET || '').update(value).digest('hex');
}

export function createSessionValue(): string {
    const payload = `${ADMIN_EMAIL}|${Date.now() + SESSION_MS}`;
    return `${Buffer.from(payload).toString('base64url')}.${sign(payload)}`;
}

function validSession(value: string | undefined): boolean {
    if (!value || !adminConfigured()) return false;
    const [encoded, signature] = value.split('.');
    if (!encoded || !signature) return false;
    const payload = Buffer.from(encoded, 'base64url').toString();
    const expected = Buffer.from(sign(payload), 'hex');
    const given = Buffer.from(signature, 'hex');
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return false;
    const [email, expires] = payload.split('|');
    return email === ADMIN_EMAIL && Number(expires) > Date.now();
}

export async function isAdmin(): Promise<boolean> {
    return validSession((await cookies()).get(SESSION_COOKIE)?.value);
}

export const sessionCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    path: '/',
    maxAge: SESSION_MS / 1000,
};

// Limite les essais : 5 échecs par adresse IP en 15 minutes (mémoire du serveur, remise à zéro au redémarrage).
const failures = new Map<string, number[]>();
const WINDOW_MS = 15 * 60 * 1000;

export function loginBlocked(ip: string): boolean {
    const recent = (failures.get(ip) || []).filter((t) => Date.now() - t < WINDOW_MS);
    failures.set(ip, recent);
    return recent.length >= 5;
}

// Au plus 10 codes envoyés par heure, toutes adresses IP confondues, pour éviter de remplir la boîte de réception.
const sends: number[] = [];
export function sendAllowed(): boolean {
    const now = Date.now();
    while (sends.length && now - sends[0] > 60 * 60 * 1000) sends.shift();
    if (sends.length >= 10) return false;
    sends.push(now);
    return true;
}

export function recordFailure(ip: string): void {
    if (failures.size > 5000) failures.clear();
    failures.set(ip, [...(failures.get(ip) || []), Date.now()]);
}

// Deuxième étape : code à usage unique, valable 10 minutes, 5 essais au plus. Gardé en mémoire (un seul conteneur).
export const CHALLENGE_COOKIE = 'carbweb_admin_code';
const CODE_MS = 10 * 60 * 1000;
const challenges = new Map<string, { codeHash: string; expires: number; attempts: number }>();

const hashCode = (code: string) => createHmac('sha256', process.env.ADMIN_SESSION_SECRET || '').update(code).digest('hex');

/** Crée un code et renvoie l'identifiant du défi (pour le cookie) et le code à envoyer par e-mail. */
export function createChallenge(): { id: string; code: string } {
    for (const [k, c] of challenges) if (c.expires < Date.now()) challenges.delete(k);
    const id = randomBytes(24).toString('base64url');
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    challenges.set(id, { codeHash: hashCode(code), expires: Date.now() + CODE_MS, attempts: 0 });
    return { id, code };
}

export type CodeCheck = 'ok' | 'wrong' | 'expired';

export function checkChallenge(id: string | undefined, code: string): CodeCheck {
    const c = id ? challenges.get(id) : undefined;
    if (!c || c.expires < Date.now() || c.attempts >= 5) {
        if (id) challenges.delete(id);
        return 'expired';
    }
    c.attempts++;
    const given = Buffer.from(hashCode(code.replace(/\s/g, '')), 'hex');
    const expected = Buffer.from(c.codeHash, 'hex');
    if (!timingSafeEqual(given, expected)) return 'wrong';
    challenges.delete(id!);
    return 'ok';
}

export const challengeCookieOptions = { ...sessionCookieOptions, maxAge: CODE_MS / 1000 };
