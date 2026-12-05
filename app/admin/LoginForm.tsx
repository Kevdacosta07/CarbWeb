'use client';

import { useActionState, useEffect, useState } from 'react';
import { login, verifyCode, type LoginState } from './actions';

const field = 'mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20';
const button = 'w-full rounded-full bg-stone-900 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors';

function ErrorText({ error }: { error?: string }) {
    return error ? <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null;
}

export function LoginForm({ email, recipient }: { email: string; recipient: string }) {
    const [loginState, loginAction, loginPending] = useActionState<LoginState, FormData>(login, {});
    const [codeState, codeAction, codePending] = useActionState<LoginState, FormData>(verifyCode, {});
    const [step, setStep] = useState<'password' | 'code'>('password');
    const [error, setError] = useState<string>();

    // L'étape et le message suivent la dernière réponse du serveur (code envoyé, code expiré…).
    useEffect(() => { if (loginState.step) { setStep(loginState.step); setError(loginState.error); } }, [loginState]);
    useEffect(() => { if (codeState.step) { setStep(codeState.step); setError(codeState.error); } }, [codeState]);

    if (step === 'code') {
        return (
            <form action={codeAction} className="mt-8 space-y-5">
                <p className="text-sm text-stone-600">Un code à 6 chiffres vient d’être envoyé à <strong>{recipient}</strong>. Il est valable 10 minutes.</p>
                <label className="block text-sm font-medium">
                    Code reçu par e-mail
                    <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required autoFocus
                        className={`${field} text-center text-2xl font-semibold tracking-[0.4em] tabular-nums`} />
                </label>
                <ErrorText error={error} />
                <button type="submit" disabled={codePending} className={button}>{codePending ? 'Vérification…' : 'Valider le code'}</button>
                <button type="button" onClick={() => { setStep('password'); setError(undefined); }} className="w-full text-sm text-stone-500 hover:text-stone-900">Recevoir un nouveau code</button>
            </form>
        );
    }

    return (
        <form action={loginAction} className="mt-8 space-y-5">
            <label className="block text-sm font-medium">
                E-mail
                <input name="email" type="email" autoComplete="username" required defaultValue={email} className={field} />
            </label>
            <p className="text-sm text-stone-600">Un code de connexion sera envoyé à <strong>{recipient}</strong>.</p>
            <ErrorText error={error} />
            <button type="submit" disabled={loginPending} className={button}>{loginPending ? 'Envoi du code…' : 'Recevoir le code'}</button>
        </form>
    );
}
