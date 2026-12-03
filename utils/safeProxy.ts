// Proxy HTTP local par lequel passe tout le trafic du Chrome de mesure. Il résout chaque nom de domaine,
// refuse les adresses privées (réseau interne, métadonnées du serveur, autres conteneurs) et se connecte à l'adresse
// vérifiée : une redirection ou un changement de DNS en cours de route ne permet donc pas d'atteindre le réseau interne.
import http from 'http';
import net from 'net';
import { lookup } from 'dns/promises';
import { isPrivateIp } from './siteCrawler';

const ALLOWED_PORTS = new Set([80, 443]);

async function publicAddress(host: string): Promise<string | null> {
    const bare = host.replace(/^\[|\]$/g, '');
    if (net.isIP(bare)) return isPrivateIp(bare) ? null : bare;
    try {
        const all = await lookup(bare, { all: true });
        if (!all.length || all.some((a) => isPrivateIp(a.address))) return null;
        return all[0].address;
    } catch {
        return null;
    }
}

let started: Promise<number> | null = null;

/** Démarre le proxy une seule fois par processus et renvoie son port (sur 127.0.0.1). */
export function safeProxyPort(): Promise<number> {
    started ??= new Promise((resolve, reject) => {
        const server = http.createServer(async (req, res) => {
            // Requêtes HTTP en clair : l'URL complète arrive dans req.url.
            try {
                const target = new URL(req.url || '');
                const port = Number(target.port || 80);
                const ip = target.protocol === 'http:' && ALLOWED_PORTS.has(port) ? await publicAddress(target.hostname) : null;
                if (!ip) { res.writeHead(403).end(); return; }
                const upstream = http.request({ host: ip, port, method: req.method, path: target.pathname + target.search, headers: { ...req.headers, host: target.host } }, (up) => {
                    res.writeHead(up.statusCode || 502, up.headers);
                    up.pipe(res);
                });
                upstream.setTimeout(20_000, () => upstream.destroy());
                upstream.on('error', () => res.destroy());
                req.pipe(upstream);
            } catch {
                res.writeHead(400).end();
            }
        });

        // HTTPS : tunnel CONNECT vers l'adresse vérifiée.
        server.on('connect', async (req, client, head) => {
            const [host, portText] = (req.url || '').split(/:(?=\d+$)/);
            const port = Number(portText);
            const ip = ALLOWED_PORTS.has(port) ? await publicAddress(host) : null;
            if (!ip) { client.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; }
            const upstream = net.connect(port, ip, () => {
                client.write('HTTP/1.1 200 Connection Established\r\n\r\n');
                if (head?.length) upstream.write(head);
                upstream.pipe(client);
                client.pipe(upstream);
            });
            upstream.setTimeout(60_000, () => upstream.destroy());
            upstream.on('error', () => client.destroy());
            client.on('error', () => upstream.destroy());
        });

        server.on('error', reject);
        server.listen(0, '127.0.0.1', () => resolve((server.address() as net.AddressInfo).port));
    });
    return started;
}
