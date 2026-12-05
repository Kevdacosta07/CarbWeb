'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import {
    adminConfigured, CHALLENGE_COOKIE, challengeCookieOptions, checkChallenge, CODE_RECIPIENT, createChallenge,
    createSessionValue, isAdminEmail, loginBlocked, recordFailure, sendAllowed, SESSION_COOKIE, sessionCookieOptions,
} from '@/utils/adminAuth';
import { sendLoginCode } from '@/utils/adminMail';

export type LoginState = { step?: 'password' | 'code'; error?: string };

async function clientIp(): Promise<string> {
    const h = await headers();
    return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'inconnu';
}

/** Étape 1 : adresse admin. Si elle est juste, un code est envoyé par e-mail. */
export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
    if (!adminConfigured()) return { step: 'password', error: 'La connexion n’est pas encore configurée sur ce serveur.' };
    const ip = await clientIp();
    if (loginBlocked(ip)) return { step: 'password', error: 'Trop d’essais. Réessayez dans 15 minutes.' };

    // Chaque demande compte comme un essai, pour limiter le nombre d'e-mails envoyés depuis une même adresse IP.
    recordFailure(ip);
    if (!isAdminEmail(String(form.get('email') || ''))) return { step: 'password', error: 'Adresse inconnue.' };
    if (!sendAllowed()) return { step: 'password', error: 'Trop de codes envoyés. Réessayez dans une heure.' };

    const { id, code } = createChallenge();
    try {
        await sendLoginCode(CODE_RECIPIENT, code);
    } catch (e) {
        console.error('[admin] Envoi du code impossible', e);
        return { step: 'password', error: 'Le code n’a pas pu être envoyé. Réessayez dans un instant.' };
    }
    (await cookies()).set(CHALLENGE_COOKIE, id, challengeCookieOptions);
    return { step: 'code' };
}

/** Étape 2 : code reçu par e-mail. */
export async function verifyCode(_prev: LoginState, form: FormData): Promise<LoginState> {
    const store = await cookies();
    const result = checkChallenge(store.get(CHALLENGE_COOKIE)?.value, String(form.get('code') || ''));
    if (result === 'expired') {
        store.delete(CHALLENGE_COOKIE);
        return { step: 'password', error: 'Code expiré ou trop d’essais. Reconnectez-vous pour en recevoir un nouveau.' };
    }
    if (result === 'wrong') return { step: 'code', error: 'Code incorrect.' };
    store.delete(CHALLENGE_COOKIE);
    store.set(SESSION_COOKIE, createSessionValue(), sessionCookieOptions);
    redirect('/admin');
}

export async function logout(): Promise<void> {
    (await cookies()).delete(SESSION_COOKIE);
    redirect('/admin');
}
