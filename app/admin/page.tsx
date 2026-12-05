import Link from 'next/link';
import { readAnalyses } from '@/utils/analysisLog';
import { filterEvents, OUTCOMES, PER_PAGE, PERIODS, reportHref, type Search } from './filters';
import { ADMIN_EMAIL, adminConfigured, CODE_RECIPIENT, isAdmin } from '@/utils/adminAuth';
import { formatBytes, formatGrams, GRADE_HEX } from '@/utils/format';

// Adresse lisible : sans protocole, « www. » ni slash final, coupée au-delà de 70 caractères.
const display = (url: string) => {
    const s = url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
    return s.length > 70 ? `${s.slice(0, 69)}…` : s;
};
import { logout } from './actions';
import { LoginForm } from './LoginForm';

// Suivi de toutes les analyses lancées sur CarbWeb. Lu à chaque visite, réservé au compte admin.
export const dynamic = 'force-dynamic';

const dateFmt = new Intl.DateTimeFormat('fr-CH', { timeZone: 'Europe/Zurich', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function qs(s: Search, patch: Partial<Search>): string {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...s, ...patch })) if (v) params.set(k, v);
    const str = params.toString();
    return str ? `/admin?${str}` : '/admin';
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<Search> }) {
    if (!(await isAdmin())) {
        return (
            <main className="mx-auto max-w-sm px-6 py-24">
                <p className="text-sm font-semibold text-emerald-700">CarbWeb</p>
                <h1 className="mt-2 text-3xl font-bold tracking-tight">Administration</h1>
                {adminConfigured()
                    ? <LoginForm email={ADMIN_EMAIL} recipient={CODE_RECIPIENT} />
                    : <p className="mt-8 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">La connexion n’est pas encore configurée sur ce serveur : lancez <code>scripts/setup-admin.mjs</code>, puis redéployez.</p>}
            </main>
        );
    }

    const s = await searchParams;
    const all = await readAnalyses();
    const now = Date.now();
    const within = (days: number) => all.filter((e) => now - new Date(e.at).getTime() < days * 86_400_000);
    const stats = [
        { label: 'Analyses sur 24 h', value: within(1).length },
        { label: 'Sur 7 jours', value: within(7).length },
        { label: 'Sur 30 jours', value: within(30).length },
        { label: 'Sites différents (30 j)', value: new Set(within(30).map((e) => (e.report || e.target).split('/')[0])).size },
        { label: 'Erreurs (7 j)', value: within(7).filter((e) => e.outcome === 'error').length },
    ];

    const filtered = filterEvents(all, s);
    const page = Math.max(1, Number(s.page) || 1);
    const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    const rows = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
    const select = 'rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm';

    return (
        <main className="mx-auto max-w-7xl px-6 py-10">
            <header className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <p className="text-sm font-semibold text-emerald-700">CarbWeb</p>
                    <h1 className="text-3xl font-bold tracking-tight">Analyses réalisées</h1>
                </div>
                <div className="flex items-center gap-3 text-sm">
                    <a href={`/admin/export${qs(s, { page: undefined }).slice(6)}`} className="rounded-full border border-stone-300 bg-white px-4 py-2 font-medium hover:border-emerald-600">Exporter en CSV</a>
                    <form action={logout}>
                        <button type="submit" className="rounded-full px-4 py-2 font-medium text-stone-600 hover:text-stone-900">Se déconnecter</button>
                    </form>
                </div>
            </header>

            <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {stats.map((st) => (
                    <div key={st.label} className="rounded-2xl border border-stone-200 bg-white px-4 py-3">
                        <dt className="text-xs text-stone-500">{st.label}</dt>
                        <dd className="mt-1 text-2xl font-bold tabular-nums">{st.value}</dd>
                    </div>
                ))}
            </dl>

            <form method="get" className="mt-8 flex flex-wrap items-end gap-3">
                <label className="text-xs font-medium text-stone-600">
                    Recherche
                    <input name="q" defaultValue={s.q} placeholder="domaine ou adresse" className={`mt-1 block w-64 ${select}`} />
                </label>
                <label className="text-xs font-medium text-stone-600">
                    Type
                    <select name="type" defaultValue={s.type || ''} className={`mt-1 block ${select}`}>
                        <option value="">Tous</option>
                        <option value="page">Page</option>
                        <option value="site">Site entier</option>
                    </select>
                </label>
                <label className="text-xs font-medium text-stone-600">
                    Résultat
                    <select name="outcome" defaultValue={s.outcome || ''} className={`mt-1 block ${select}`}>
                        <option value="">Tous</option>
                        {Object.entries(OUTCOMES).map(([k, o]) => <option key={k} value={k}>{o.label}</option>)}
                    </select>
                </label>
                <label className="text-xs font-medium text-stone-600">
                    Période
                    <select name="period" defaultValue={s.period || '30'} className={`mt-1 block ${select}`}>
                        {Object.entries(PERIODS).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
                    </select>
                </label>
                <button type="submit" className="rounded-full bg-stone-900 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700">Filtrer</button>
                {(s.q || s.type || s.outcome || s.period) && <Link href="/admin" className="px-2 py-2 text-sm text-stone-500 hover:text-stone-900">Réinitialiser</Link>}
            </form>

            <p className="mt-6 text-sm text-stone-500">{filtered.length} analyse{filtered.length > 1 ? 's' : ''}</p>

            <div className="mt-3 overflow-x-auto rounded-2xl border border-stone-200 bg-white">
                <table className="w-full text-left text-sm">
                    <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                        <tr>
                            <th className="px-4 py-3 font-medium">Date</th>
                            <th className="px-4 py-3 font-medium">Adresse</th>
                            <th className="px-4 py-3 font-medium">Type</th>
                            <th className="px-4 py-3 font-medium">Résultat</th>
                            <th className="px-4 py-3 font-medium">Note</th>
                            <th className="px-4 py-3 font-medium text-right">CO₂ / visite</th>
                            <th className="px-4 py-3 font-medium text-right">Poids</th>
                            <th className="px-4 py-3 font-medium text-right">Durée</th>
                            <th className="px-4 py-3 font-medium">Origine</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                        {rows.map((e, i) => {
                            const href = reportHref(e);
                            const outcome = OUTCOMES[e.outcome];
                            return (
                                <tr key={`${e.at}-${i}`} className="align-top hover:bg-stone-50">
                                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-stone-600">{dateFmt.format(new Date(e.at))}</td>
                                    <td className="px-4 py-3">
                                        {href ? <Link href={href} target="_blank" className="font-medium hover:text-emerald-700">{display(e.target)}</Link> : <span className="text-stone-500">{display(e.target) || '(vide)'}</span>}
                                        {e.error && <p className="mt-1 max-w-md text-xs text-red-700">{e.error}</p>}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-stone-600">
                                        {e.kind === 'site' ? `Site${e.pages ? ` (${e.pages} p.)` : ''}` : `Page${e.strategy ? `, ${e.strategy === 'mobile' ? 'mobile' : 'ordinateur'}` : ''}`}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3">
                                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${outcome?.className ?? ''}`}>{outcome?.label ?? e.outcome}</span>
                                        {e.historical && <span className="ml-1.5 text-xs text-stone-400" title="Reconstitué depuis les rapports enregistrés avant le journal">archive</span>}
                                    </td>
                                    <td className="px-4 py-3">
                                        {e.grade && <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg px-1.5 text-xs font-bold text-stone-900" style={{ backgroundColor: GRADE_HEX[e.grade] || '#e7e5e4' }}>{e.grade}</span>}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{e.co2 != null ? formatGrams(e.co2) : ''}</td>
                                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{e.bytes != null ? formatBytes(e.bytes) : ''}</td>
                                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-stone-500">{e.durationMs != null ? `${Math.round(e.durationMs / 1000)} s` : ''}</td>
                                    <td className="px-4 py-3 text-stone-500">{e.source || ''}</td>
                                </tr>
                            );
                        })}
                        {rows.length === 0 && (
                            <tr><td colSpan={9} className="px-4 py-12 text-center text-stone-500">Aucune analyse pour ces filtres.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {pages > 1 && (
                <nav aria-label="Pagination" className="mt-6 flex items-center justify-center gap-4 text-sm">
                    {page > 1 && <Link href={qs(s, { page: String(page - 1) })} className="font-medium hover:text-emerald-700">← Précédentes</Link>}
                    <span className="text-stone-500">Page {page} sur {pages}</span>
                    {page < pages && <Link href={qs(s, { page: String(page + 1) })} className="font-medium hover:text-emerald-700">Suivantes →</Link>}
                </nav>
            )}

            <p className="mt-10 text-xs text-stone-400">
                Le journal enregistre chaque demande d’analyse depuis sa mise en place, sans adresse IP. Les lignes « archive » viennent des rapports enregistrés avant (analyses réussies seulement). Le calcul « Votre IA » se fait dans le navigateur et n’apparaît pas ici.
            </p>
        </main>
    );
}

