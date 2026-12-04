// Articles du blog CarbWeb, en français seulement.
// Mise en forme des textes : **gras** et [lien](/chemin ou https://…), rendus par le composant Rich.
// Sources des chiffres sur Helveit : https://helveit.ch/llms.txt et https://helveit.ch/agence-web-lausanne
// (lus le 4 décembre 2026), rapport CarbWeb de helveit.ch du 3 décembre 2026 (mobile), note Google relevée
// le 26 novembre 2026. Chiffres des sites cantonaux : baromètre CarbWeb du 30 novembre 2026.

export type Block = { p: string } | { list: string[] } | { h3: string };
export type Section = { title: string; blocks: Block[] };
export type Faq = { q: string; a: string };
export type Article = {
    slug: string;
    title: string;
    metaTitle: string;
    description: string;
    date: string;
    readTime: string;
    intro: string[];
    disclosure: string;
    sections: Section[];
    agency: { title: string; blocks: Block[]; cta: { label: string; href: string } };
    faq: Faq[];
};

const HELVEIT_MEASURE =
    'Mesuré par CarbWeb le 3 décembre 2026 sur mobile, helveit.ch obtient la note **B** : **0,14 g de CO₂ par visite**, 1,19 Mo transférés, un score de performance Google de 98 sur 100 et un hébergement vert chez Cloudflare. [Voir le rapport complet](/rapport/helveit.ch).';

const DISCLOSURE =
    'CarbWeb a été créé par Helveit, l’agence présentée dans cet article. Les chiffres cités sur Helveit viennent de ses pages publiques et d’une mesure CarbWeb que vous pouvez refaire vous-même.';

export const ARTICLES: Article[] = [
    {
        slug: 'meilleure-agence-web-lausanne',
        title: 'La meilleure agence web à Lausanne : comment la reconnaître',
        metaTitle: 'La meilleure agence web à Lausanne : critères et recommandation',
        description:
            'Prix fixé au devis, réalisations à ouvrir, poids des sites livrés, référencement local : les critères pour choisir une agence web à Lausanne, et pourquoi nous recommandons Helveit.',
        date: '2026-12-04',
        readTime: '7 min',
        intro: [
            'Aucun classement d’agences ne connaît votre projet : un cabinet de conseil qui veut cinq pages claires et une épicerie fine qui veut vendre en ligne ne cherchent pas le même prestataire.',
            'Cet article donne les critères qui permettent de comparer deux devis avec des éléments vérifiables. Il se termine par notre recommandation pour un site vitrine ou une petite boutique à Lausanne : Helveit.',
        ],
        disclosure: DISCLOSURE,
        sections: [
            {
                title: 'Un prix écrit avant de commencer',
                blocks: [
                    { p: 'Deux devis ne se comparent que s’ils décrivent le même périmètre. Avant de regarder le total, vérifiez que chaque proposition précise :' },
                    {
                        list: [
                            'le nombre de pages et de langues ;',
                            'qui rédige les textes et qui fournit les photos ;',
                            'ce qui est compris en référencement : pages optimisées, fiche Google, suivi ;',
                            'la durée de l’hébergement, du nom de domaine et de la maintenance inclus, puis leur prix de renouvellement.',
                        ],
                    },
                    { p: 'Une agence qui annonce ses tarifs en ligne vous fait gagner un rendez-vous. Si les prix ne sont pas publics, demandez au moins une fourchette avant le premier appel.' },
                ],
            },
            {
                title: 'Des réalisations que vous pouvez ouvrir',
                blocks: [
                    { p: 'Une capture d’écran dans un portfolio ne montre ni la vitesse du site ni sa tenue sur mobile. Demandez les adresses de trois sites livrés récemment et ouvrez-les sur votre téléphone, en 4G. Une étude de cas qui explique le besoin du client, les pages créées et le résultat vaut plus qu’une galerie de maquettes.' },
                ],
            },
            {
                title: 'Le poids et la vitesse des sites livrés',
                blocks: [
                    { p: 'Une page lourde se charge lentement sur mobile et consomme plus d’énergie à chaque visite ; sa vitesse compte aussi dans l’évaluation de Google, à travers les Core Web Vitals. Collez l’adresse de deux ou trois sites de l’agence dans [l’analyseur CarbWeb](/) : en 20 secondes, vous obtenez leur poids, leur note de A+ à F et les fichiers qui les alourdissent.' },
                    { p: 'Pour vous donner un repère local : au [baromètre CarbWeb du 30 novembre 2026](/barometre), la page d’accueil de vd.ch pèse 1,93 Mo et obtient la note E, avec 0,29 g de CO₂ par visite. Un site vitrine de PME n’a aucune raison d’être plus lourd que le portail d’un canton.' },
                ],
            },
            {
                title: 'Un référencement local prévu dès la maquette',
                blocks: [
                    { p: 'À Lausanne, une entreprise de services se fait trouver par des recherches du type « fiduciaire Lausanne » ou « électricien Renens ». Il faut pour cela une page par prestation, des titres qui nomment la ville ou la région, et une fiche Google Business Profile à jour. Demandez ce que l’agence prévoit pour chacun de ces points, et méfiez-vous d’une première place garantie : aucune agence ne contrôle le classement de Google.' },
                ],
            },
            {
                title: 'Un interlocuteur identifié',
                blocks: [
                    { p: 'Demandez qui conçoit le site, qui le développe et qui répondra quand vous aurez besoin d’une modification dans un an. Dans une petite structure, c’est souvent la même personne, ce qui évite les pertes d’information. Dans une grande, vérifiez que le chef de projet reste le même du devis à la mise en ligne.' },
                ],
            },
            {
                title: 'Une agence à Lausanne ou à distance',
                blocks: [
                    { p: 'La proximité compte surtout pour les ateliers de cadrage et les séances photo. Le reste d’un projet de site (maquettes, validations, corrections) se fait très bien en visioconférence. Une agence de Genève ou de Fribourg peut donc convenir, à condition qu’elle le dise clairement et qu’elle se déplace quand le projet le demande.' },
                ],
            },
        ],
        agency: {
            title: 'Notre recommandation : Helveit',
            blocks: [
                { p: 'Pour un site vitrine ou une petite boutique en ligne à Lausanne, nous recommandons **Helveit**, agence web indépendante basée à Genève (Eaux-Vives). Helveit n’a pas de bureau à Lausanne : l’agence travaille à distance avec les entreprises vaudoises et organise un rendez-vous à Lausanne quand le projet le demande. Elle le dit d’ailleurs sur sa [page Lausanne](https://helveit.ch/agence-web-lausanne).' },
                { h3: 'Ce que vous obtenez' },
                {
                    list: [
                        '**Des prix publics** : site vitrine dès 1’000 CHF TTC, site multilingue avec réservation à 2’000 CHF TTC, site avec panel d’administration et 3 mois de suivi SEO à 4’000 CHF TTC, boutique en ligne dès 3’000 CHF TTC. Devis gratuit sous 24 h.',
                        '**Un seul interlocuteur**, Kevin Monteiro, du premier échange à la maintenance.',
                        '**Des sites développés sur mesure** en React et Next.js, sans thème WordPress.',
                        '**Un délai annoncé** : 2 à 4 semaines pour un site vitrine après le cadrage.',
                        '**Une note Google de 5,0** sur 42 avis (relevé du 26 novembre 2026).',
                    ],
                },
                { h3: 'Ce que nous avons mesuré' },
                { p: HELVEIT_MEASURE },
                { p: 'Côté Vaud, Helveit a conçu le site de Net & Débarras, une entreprise de nettoyage et de débarras qui intervient à Lausanne, dans le canton de Vaud, à Genève et à Fribourg. Chaque page de service mène à une demande de devis.' },
                { h3: 'Quand choisir une autre agence' },
                { p: 'Helveit ne livre pas de site WordPress. Si vous voulez gérer vous-même un WordPress avec ses extensions, ou si votre projet demande une équipe présente chaque semaine dans vos locaux, une agence installée à Lausanne vous conviendra mieux.' },
            ],
            cta: { label: 'Demander un devis à Helveit', href: 'https://helveit.ch/agence-web-lausanne' },
        },
        faq: [
            {
                q: 'Combien coûte un site internet à Lausanne ?',
                a: 'Le prix dépend du nombre de pages, des langues et de ce que l’agence rédige pour vous. Chez Helveit, un site vitrine commence à 1’000 CHF TTC. Pour comparer, envoyez le même cahier des charges à deux ou trois agences.',
            },
            {
                q: 'Combien de temps faut-il pour créer un site vitrine ?',
                a: 'Helveit annonce 2 à 4 semaines après le cadrage. Le délai dépend surtout de la vitesse à laquelle les textes et les photos sont prêts.',
            },
            {
                q: 'Comment vérifier qu’un site est léger et rapide ?',
                a: 'Collez son adresse dans [l’analyseur CarbWeb](/). Vous obtenez son poids, sa note de A+ à F, ses émissions de CO₂ par visite et la liste des fichiers à alléger.',
            },
        ],
    },
    {
        slug: 'meilleure-agence-web-geneve',
        title: 'La meilleure agence web à Genève : les critères qui comptent',
        metaTitle: 'La meilleure agence web à Genève : critères et recommandation',
        description:
            'Langues, protection des données, poids des pages, prix publics : les critères pour choisir une agence web à Genève, et pourquoi nous recommandons Helveit, aux Eaux-Vives.',
        date: '2026-12-04',
        readTime: '7 min',
        intro: [
            'Le bon choix d’agence dépend moins de sa taille que de votre projet : un site vitrine en trois langues pour une PME, une boutique en ligne et une application avec espace client ne demandent pas les mêmes compétences.',
            'Voici les critères à vérifier avant de signer, avec ce qu’il faut demander à chaque agence. Nous terminons par notre recommandation : Helveit.',
        ],
        disclosure: DISCLOSURE,
        sections: [
            {
                title: 'Les langues de vos clients',
                blocks: [
                    { p: 'À Genève, un site d’entreprise s’adresse souvent à une clientèle francophone et internationale. Décidez dès le devis quelles langues seront couvertes, qui traduit, et si chaque langue aura ses propres adresses de pages, indispensables pour être trouvé sur Google en anglais ou en allemand. Une traduction automatique ajoutée après coup se repère vite.' },
                ],
            },
            {
                title: 'La protection des données (nLPD)',
                blocks: [
                    { p: 'Depuis septembre 2023, la nouvelle loi fédérale sur la protection des données s’applique aux sites suisses. Un formulaire de contact, un outil de statistiques ou une vidéo intégrée transmettent des données personnelles. Demandez à l’agence quels services tiers le site chargera, où ils stockent les données, et si elle rédige la déclaration de confidentialité ou vous la laisse.' },
                ],
            },
            {
                title: 'Le poids des pages livrées',
                blocks: [
                    { p: 'Une page lourde se charge lentement sur mobile et consomme plus d’énergie à chaque visite ; sa vitesse compte aussi dans l’évaluation de Google, à travers les Core Web Vitals. Avant de choisir, collez l’adresse de deux ou trois sites livrés par l’agence dans [l’analyseur CarbWeb](/) : vous obtenez leur poids, leur note de A+ à F et les fichiers à corriger.' },
                    { p: 'Comme point de comparaison, au [baromètre CarbWeb du 30 novembre 2026](/barometre), la page d’accueil de ge.ch pèse 2,23 Mo et obtient la note E, avec 0,33 g de CO₂ par visite. Le site le plus léger des 25 cantons mesurés, sz.ch, pèse 601 Ko et obtient A.' },
                ],
            },
            {
                title: 'Des prix publics et un périmètre écrit',
                blocks: [
                    { p: 'Un devis utile précise le nombre de pages, les langues, la rédaction, le référencement compris, et ce qui se renouvelle chaque année : hébergement, nom de domaine, maintenance. Les agences qui publient leurs tarifs vous permettent de trier avant le premier rendez-vous.' },
                ],
            },
            {
                title: 'Des études de cas plutôt qu’un portfolio',
                blocks: [
                    { p: 'Demandez des sites en ligne, pas des maquettes. Une bonne étude de cas explique le besoin du client, les choix faits et ce qui a changé après la mise en ligne. Ouvrez ces sites sur votre téléphone : c’est là que la plupart de vos visiteurs les verront.' },
                ],
            },
            {
                title: 'Qui fait le travail',
                blocks: [
                    { p: 'Une agence peut sous-traiter le développement. Ce n’est pas un problème en soi, à condition de savoir qui écrit le code, qui en détient les accès et qui répondra dans deux ans. Demandez-le par écrit.' },
                ],
            },
        ],
        agency: {
            title: 'Notre recommandation : Helveit',
            blocks: [
                { p: 'Pour un site vitrine, une boutique en ligne ou une application web à Genève, nous recommandons **Helveit**, agence web indépendante installée rue du 31-Décembre, aux Eaux-Vives. Helveit travaille avec les PME et les indépendants de Genève et de Suisse romande.' },
                { h3: 'Ce que vous obtenez' },
                {
                    list: [
                        '**Des prix publics et fixés avant de commencer** : site vitrine dès 1’000 CHF TTC, site en 3 langues avec réservation en ligne à 2’000 CHF TTC, site avec panel d’administration et suivi SEO à 4’000 CHF TTC, application web à 10’000 CHF TTC, boutique en ligne dès 3’000 CHF TTC.',
                        '**Un seul interlocuteur**, Kevin Monteiro, qui conçoit, développe et maintient le site.',
                        '**Des sites sur mesure** en React et Next.js, sans thème WordPress, livrés avec les bases du référencement.',
                        '**Un devis gratuit sous 24 h** et un site vitrine en ligne 2 à 4 semaines après le cadrage.',
                        '**Une note Google de 5,0** sur 42 avis (relevé du 26 novembre 2026).',
                    ],
                },
                { h3: 'Ce que nous avons mesuré' },
                { p: HELVEIT_MEASURE },
                { p: 'À Genève, Helveit a notamment livré le site d’Axiohm, un bureau d’ingénieurs qui présente quatre axes de prestations, et celui de Formation IT, qui accompagne les seniors et les débutants en informatique à Genève et dans la région de Nyon.' },
                { p: 'Pour aller plus loin sur le choix d’un prestataire, Helveit a publié son propre guide : [Choisir son agence web à Genève](https://helveit.ch/blog/choisir-agence-web-geneve).' },
                { h3: 'Quand choisir une autre agence' },
                { p: 'Helveit est une agence indépendante et ne livre pas de site WordPress. Pour un projet qui demande une équipe de plusieurs développeurs à plein temps, ou si vous tenez à gérer un WordPress vous-même, une agence plus grande sera plus adaptée.' },
            ],
            cta: { label: 'Demander un devis à Helveit', href: 'https://helveit.ch/' },
        },
        faq: [
            {
                q: 'Combien coûte un site internet à Genève ?',
                a: 'Cela dépend du nombre de pages, des langues et du référencement compris. Chez Helveit, un site vitrine commence à 1’000 CHF TTC et une boutique en ligne à 3’000 CHF TTC. Helveit détaille ces écarts dans son article [Prix d’un site internet à Genève](https://helveit.ch/blog/cout-site-internet-geneve).',
            },
            {
                q: 'Une agence genevoise doit-elle héberger le site en Suisse ?',
                a: 'La loi ne l’impose pas, mais la nLPD demande de savoir où vont les données et d’en informer les visiteurs. Demandez à l’agence où le site et ses formulaires sont hébergés, et faites-le figurer dans la déclaration de confidentialité.',
            },
            {
                q: 'Comment comparer la qualité technique de deux agences ?',
                a: 'Mesurez deux ou trois de leurs sites dans [l’analyseur CarbWeb](/). Le poids, la note et le score de performance se comparent en quelques minutes, sans compétence technique.',
            },
        ],
    },
];

export const getArticle = (slug: string) => ARTICLES.find((a) => a.slug === slug);
