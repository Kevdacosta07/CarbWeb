import 'server-only';
import nodemailer from 'nodemailer';

// Envoi du code de connexion à /admin par le SMTP Infomaniak (MAIL_HOST, MAIL_PORT, MAIL_USER, MAIL_PASS).
export function mailConfigured(): boolean {
    return !!process.env.MAIL_USER && !!process.env.MAIL_PASS;
}

export async function sendLoginCode(to: string, code: string): Promise<void> {
    if (!mailConfigured()) {
        // Développement seulement : sans serveur SMTP, le code s'affiche dans la console du serveur local.
        if (process.env.NODE_ENV !== 'production') {
            console.log(`[admin] Code de connexion pour ${to} : ${code}`);
            return;
        }
        throw new Error('Envoi d’e-mails non configuré');
    }
    const port = Number(process.env.MAIL_PORT) || 587;
    const transport = nodemailer.createTransport({
        host: process.env.MAIL_HOST || 'mail.infomaniak.com',
        port,
        // 465 : SSL direct. Autre port (587 recommandé par Infomaniak) : STARTTLS obligatoire.
        secure: port === 465,
        requireTLS: port !== 465,
        auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS },
    });
    const when = new Intl.DateTimeFormat('fr-CH', { timeZone: 'Europe/Zurich', dateStyle: 'long', timeStyle: 'short' }).format(new Date());
    await transport.sendMail({
        from: { name: 'CarbWeb', address: process.env.MAIL_USER! },
        to,
        subject: `Code de connexion CarbWeb : ${code}`,
        text: `Votre code de connexion à l'administration CarbWeb : ${code}\n\nIl est valable 10 minutes. Demande faite le ${when}.\nSi personne ne vient de demander ce code, ignorez cet e-mail.`,
        html: `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;padding:24px;color:#1c1917">
<p style="margin:0;color:#047857;font-weight:600">CarbWeb</p>
<h1 style="font-size:20px;margin:8px 0 16px">Votre code de connexion</h1>
<p style="font-size:32px;font-weight:700;letter-spacing:6px;margin:0 0 16px">${code}</p>
<p style="margin:0 0 8px">Il est valable 10 minutes. Demande faite le ${when}.</p>
<p style="margin:0;color:#78716c;font-size:14px">Si personne ne vient de demander ce code, ignorez cet e-mail.</p>
</div>`,
    });
}
