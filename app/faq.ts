// Questions affichées sur l'accueil (section #faq) et reprises telles quelles dans le JSON-LD FAQPage du layout.
export const faq: { question: string; answer: string }[] = [
    {
        question: 'Comment calculer l\'empreinte carbone d\'un site web ?',
        answer: 'CarbWeb fait charger la page par Google PageSpeed Insights pour mesurer le poids de toutes ses ressources, vérifie l\'hébergement auprès de la Green Web Foundation, puis convertit les données transférées en CO₂ avec le modèle Sustainable Web Design v4 : environ 0,15 g de CO₂ par mégaoctet et par visite.',
    },
    {
        question: 'Quel outil utiliser pour mesurer l\'impact environnemental d\'un site ?',
        answer: 'CarbWeb s\'appuie sur Google PageSpeed Insights, la Green Web Foundation et la bibliothèque CO2.js, comme la plupart des calculateurs reconnus. Le résultat est une estimation par visite, avec une note de A+ à F selon le barème Sustainable Web Design.',
    },
    {
        question: 'Combien de CO₂ émet une page web en moyenne ?',
        answer: 'La page mobile médiane pèse environ 2,3 Mo (HTTP Archive, 2024), soit environ 0,34 g de CO₂ par visite selon le modèle Sustainable Web Design v4. Une page légère de 500 Ko émet environ 0,07 g.',
    },
    {
        question: 'Comment réduire l\'empreinte carbone de mon site ?',
        answer: 'Le plus efficace est d\'alléger les pages : images compressées au format WebP ou AVIF et à la bonne taille, moins de JavaScript, polices limitées, vidéos lancées seulement à la demande. Un hébergeur alimenté en électricité renouvelable réduit aussi la part des centres de données.',
    },
    {
        question: 'Est-ce gratuit de calculer l\'empreinte carbone de mon site web ?',
        answer: 'Oui, CarbWeb est entièrement gratuit et sans inscription. Vous pouvez analyser n\'importe quelle page publique, en version mobile ou ordinateur.',
    },
];
