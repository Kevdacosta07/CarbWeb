/*!
 * Widget CarbWeb : affiche la note carbone d'une page en bas de l'écran.
 * <script src="https://carbweb.ch/widget.js" data-page="exemple.ch" defer></script>
 * Options : data-page (page mesurée, par défaut le domaine du site), data-position
 * (bottom-right par défaut, ou bottom-left), data-theme (auto, light ou dark).
 * data-manual : ne rien afficher tout seul, puis appeler CarbWeb.mount({ page }) / CarbWeb.unmount().
 */
(function () {
    'use strict';
    var script = document.currentScript;
    if (window.CarbWeb) return;

    var ORIGIN = 'https://carbweb.ch';
    try { if (script) ORIGIN = new URL(script.src).origin; } catch (e) { /* garde carbweb.ch */ }

    var current = null; // élément affiché
    var listeners = [];

    var COLORS = { 'A+': '#059669', A: '#10b981', B: '#14b8a6', C: '#ca8a04', D: '#ea580c', E: '#dc2626', F: '#b91c1c' };

    function grams(g) { return g.toFixed(2).replace('.', ',') + ' g'; }
    function mb(bytes) { return (bytes / 1e6).toFixed(2).replace('.', ',') + ' Mo'; }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

    function render(report, position, theme) {
        var site = report.site;
        var r = report.latest && (report.latest.mobile || report.latest.desktop);
        if (site) {
            // Moyenne du site entier : prioritaire sur la mesure d'une seule page
            r = {
                grade: site.grade, co2PerVisit: site.avgCo2, totalBytes: site.avgBytes,
                co2PerVisitSwiss: site.avgCo2Swiss, isGreenHosted: site.isGreenHosted
            };
        }
        if (!r) return;
        var color = COLORS[r.grade] || '#57534e';
        var reportUrl = ORIGIN + (site ? '/rapport/site/' + site.host : '/rapport/' + report.slug);
        var dark = theme === 'dark' || (theme === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
        var bg = dark ? '#1c1917' : '#ffffff', fg = dark ? '#fafaf9' : '#1c1917', muted = dark ? '#a8a29e' : '#57534e', line = dark ? '#44403c' : '#e7e5e4';

        var host = document.createElement('div');
        host.setAttribute('data-carbweb-widget', '');
        host.style.cssText = 'position:fixed;bottom:16px;' + position + ':16px;z-index:2147483000;';
        var root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;

        root.innerHTML =
            '<style>' +
            ':host{all:initial}' +
            '*{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;margin:0}' +
            '.pill{display:flex;align-items:center;gap:8px;padding:6px 12px 6px 6px;border-radius:999px;border:1px solid ' + line + ';background:' + bg + ';color:' + fg + ';cursor:pointer;box-shadow:0 4px 18px rgba(0,0,0,.14);font-size:13px;line-height:1}' +
            '.pill:hover{border-color:' + color + '}' +
            '.pill:focus-visible{outline:2px solid ' + color + ';outline-offset:2px}' +
            '.grade{display:inline-flex;align-items:center;justify-content:center;min-width:28px;height:28px;padding:0 6px;border-radius:999px;background:' + color + ';color:#fff;font-weight:700;font-size:13px}' +
            '.card{position:absolute;bottom:48px;' + position + ':0;width:260px;padding:16px;border-radius:16px;border:1px solid ' + line + ';background:' + bg + ';color:' + fg + ';box-shadow:0 10px 30px rgba(0,0,0,.18);font-size:13px;line-height:1.45}' +
            '.card[hidden]{display:none}' +
            '.big{display:flex;align-items:baseline;gap:8px;margin:4px 0 8px}' +
            '.big b{font-size:28px;color:' + color + '}' +
            '.muted{color:' + muted + '}' +
            'a{color:' + fg + ';font-weight:600}' +
            'ul{list-style:none;padding:0;margin:8px 0 12px}' +
            'li{display:flex;justify-content:space-between;padding:3px 0;border-bottom:1px solid ' + line + '}' +
            '</style>' +
            '<div class="card" id="card" role="dialog" aria-label="Empreinte carbone de cette page" hidden>' +
            '<div class="muted">Empreinte carbone de ' + esc(report.slug) + (site ? ' · moyenne de ' + site.pagesMeasured + ' pages' : '') + '</div>' +
            '<div class="big"><b>' + esc(r.grade) + '</b><span>' + grams(r.co2PerVisit) + ' de CO₂ par visite</span></div>' +
            '<ul>' +
            '<li><span class="muted">' + (site ? 'Poids moyen d’une page' : 'Poids de la page') + '</span><span>' + mb(r.totalBytes) + '</span></li>' +
            '<li><span class="muted">Électricité suisse</span><span>' + grams(r.co2PerVisitSwiss) + '</span></li>' +
            '<li><span class="muted">Hébergement vert</span><span>' + (r.isGreenHosted ? 'Oui' : 'Non') + '</span></li>' +
            '</ul>' +
            '<a href="' + esc(reportUrl) + '" target="_blank" rel="noopener">Voir le rapport complet →</a>' +
            '<div class="muted" style="margin-top:8px;font-size:11px">Mesuré par CarbWeb, modèle Sustainable Web Design</div>' +
            '</div>' +
            '<button class="pill" id="pill" type="button" aria-expanded="false" aria-controls="card" title="Empreinte carbone de cette page">' +
            '<span class="grade">' + esc(r.grade) + '</span><span>' + grams(r.co2PerVisit) + ' CO₂</span>' +
            '</button>';

        var pill = root.getElementById ? root.getElementById('pill') : root.querySelector('#pill');
        var card = root.getElementById ? root.getElementById('card') : root.querySelector('#card');
        function toggle(open) {
            card.hidden = !open;
            pill.setAttribute('aria-expanded', open ? 'true' : 'false');
        }
        pill.addEventListener('click', function () { toggle(card.hidden); });
        function onKey(e) { if (e.key === 'Escape') toggle(false); }
        function onClick(e) { if (e.target !== host) toggle(false); }
        document.addEventListener('keydown', onKey);
        document.addEventListener('click', onClick);
        listeners = [['keydown', onKey], ['click', onClick]];
        current = host;
        document.body.appendChild(host);
    }

    function unmount() {
        if (current && current.parentNode) current.parentNode.removeChild(current);
        listeners.forEach(function (l) { document.removeEventListener(l[0], l[1]); });
        current = null;
        listeners = [];
    }

    var token = 0;
    function mount(options) {
        options = options || {};
        unmount();
        var page = String(options.page || location.hostname).replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');
        var position = options.position === 'bottom-left' ? 'left' : 'right';
        var theme = options.theme || 'auto';
        var mine = ++token;
        fetch(ORIGIN + '/api/rapport?url=' + encodeURIComponent(page))
            .then(function (res) { return res.ok ? res.json() : null; })
            .then(function (report) { if (report && mine === token) render(report, position, theme); })
            .catch(function () { /* pas de rapport : rien à afficher */ });
    }

    window.CarbWeb = { mount: mount, unmount: unmount };

    if (script && script.getAttribute('data-manual') === null) {
        var opts = {
            page: script.getAttribute('data-page') || undefined,
            position: script.getAttribute('data-position') || undefined,
            theme: script.getAttribute('data-theme') || undefined
        };
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { mount(opts); });
        else mount(opts);
    }
})();
