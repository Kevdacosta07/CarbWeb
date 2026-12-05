#!/usr/bin/env node
// Configure l'accès à /admin sans rien écrire en clair sur le disque.
// Connexion sans mot de passe : on saisit admin@helveit.ch, un code est envoyé à info@carbweb.ch
// par le SMTP Infomaniak, et ce code ouvre la session.
//  1. Clé de session : générée au hasard.
//  2. Boîte d'envoi du code (SMTP Infomaniak) : adresse et mot de passe demandés ici.
//  3. Test : connexion au serveur SMTP puis envoi d'un e-mail de test. Rien n'est enregistré
//     tant que le test n'a pas réussi et que vous n'avez pas confirmé la réception.
// Les valeurs sont enregistrées comme secrets GitHub du dépôt CarbWeb ; le prochain déploiement les écrit
// dans .env.local sur le VPS.
//
// Utilisation, depuis le dossier CarbWeb :  node scripts/setup-admin.mjs
// Prérequis : gh installé et connecté (gh auth status).
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import readline from 'node:readline';
import nodemailer from 'nodemailer';

function ask(question, { hidden = false, fallback = '' } = {}) {
    return new Promise((resolve) => {
        const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
        if (hidden) rl._writeToOutput = (s) => { if (s.startsWith(question)) rl.output.write(s); };
        rl.question(question, (answer) => {
            if (hidden) rl.output.write('\n');
            rl.close();
            resolve(answer.trim() || fallback);
        });
    });
}

function setSecret(name, value) {
    const res = spawnSync('gh', ['secret', 'set', name], { input: value, stdio: ['pipe', 'inherit', 'inherit'] });
    if (res.status !== 0) {
        console.error(`Échec de l'enregistrement du secret ${name}.`);
        process.exit(1);
    }
}

console.log('Boîte Infomaniak qui envoie le code de connexion (SMTP).');
const host = await ask('Serveur SMTP [mail.infomaniak.com] : ', { fallback: 'mail.infomaniak.com' });
const port = await ask('Port [587, STARTTLS] : ', { fallback: '587' });
const user = await ask('Adresse d’envoi [info@carbweb.ch] : ', { fallback: 'info@carbweb.ch' });
const pass = await ask(`Mot de passe de ${user} : `, { hidden: true });
if (!pass) {
    console.error('Mot de passe SMTP vide : rien n’a été enregistré.');
    process.exit(1);
}
const to = await ask('Adresse qui reçoit le code [info@carbweb.ch] : ', { fallback: 'info@carbweb.ch' });

// Test de la boîte avant tout enregistrement.
const transport = nodemailer.createTransport({
    host, port: Number(port), secure: Number(port) === 465, requireTLS: Number(port) !== 465, auth: { user, pass },
});
try {
    process.stdout.write('\nConnexion au serveur SMTP… ');
    await transport.verify();
    console.log('réussie.');
    process.stdout.write(`Envoi d’un e-mail de test à ${to}… `);
    await transport.sendMail({
        from: { name: 'CarbWeb', address: user },
        to,
        subject: 'Test CarbWeb : envoi des codes de connexion',
        text: 'Cet e-mail confirme que CarbWeb peut envoyer les codes de connexion à /admin depuis cette boîte.',
    });
    console.log('envoyé.');
} catch (e) {
    console.log('échec.');
    console.error(`\n${e.message}\nRien n’a été enregistré. Vérifiez l’adresse, le mot de passe, le serveur et le port, puis relancez le script.`);
    process.exit(1);
}
const received = await ask(`\nL’e-mail de test est-il arrivé dans ${to} (pensez aux indésirables) ? [o/n] : `);
if (!/^o(ui)?$/i.test(received)) {
    console.error('Rien n’a été enregistré. Relancez le script une fois le problème trouvé.');
    process.exit(1);
}

setSecret('ADMIN_SESSION_SECRET', randomBytes(32).toString('hex'));
setSecret('ADMIN_CODE_TO', to);
setSecret('MAIL_HOST', host);
setSecret('MAIL_PORT', port);
setSecret('MAIL_USER', user);
setSecret('MAIL_PASS', pass);
console.log('\nSecrets enregistrés. Ils seront actifs après le prochain déploiement (push sur master).');
