# CarbWeb - Calculateur d'empreinte carbone web

Une application web moderne construite avec Next.js pour calculer et analyser l'empreinte carbone des sites web.

## 🌱 À propos du projet

CarbWeb est un outil d'analyse qui permet de mesurer l'impact environnemental des sites web en calculant leur empreinte carbone. L'application fournit des métriques détaillées et des conseils pour réduire l'impact environnemental des sites web.

**Site web :** https://carbweb.ch

## 🎯 Objectifs

- Sensibiliser à l'impact environnemental du web
- Fournir des métriques précises sur l'empreinte carbone des sites web
- Proposer des conseils concrets pour réduire l'impact environnemental
- Démocratiser l'accès aux outils d'analyse carbone web

## 🚀 Fonctionnalités principales

### Analyse d'empreinte carbone
- Calcul automatique de l'empreinte carbone d'un site web
- Analyse des ressources (CSS, JS, images, etc.)
- Évaluation de l'efficacité énergétique
- Comparaison avec les standards de l'industrie

### Interface utilisateur
- Interface moderne et intuitive
- Responsive design pour tous les appareils
- Affichage des résultats en temps réel
- Visualisation des données sous forme de graphiques

### Conseils écologiques
- Recommandations personnalisées basées sur l'analyse
- Bonnes pratiques d'écoconception web
- Liens vers des ressources techniques spécialisées
- Méthodologie transparente et accessible

## 🛠️ Architecture technique

### Stack technologique
- **Next.js 16** - Framework React avec App Router
- **React 19** - Bibliothèque UI
- **CO2.js** - Calcul des émissions (Sustainable Web Design v4)
- **TypeScript** - Langage de programmation typé
- **Tailwind CSS** - Framework CSS utilitaire
- **Docker** - Conteneurisation pour le déploiement

### Structure du projet

**Dossier racine :**
- `app/` - App Router de Next.js
- `utils/` - Utilitaires et calculateurs
- `public/` - Assets statiques
- `.github/workflows/` - CI/CD automatisé
- `Dockerfile` - Configuration Docker

**Dossier app/ :**
- `api/analyze/` - API d'analyse carbone
- `component/` - Composants React réutilisables
- `hooks/` - Hooks personnalisés
- `methodologie/` - Page explicative de la méthodologie
- `layout.tsx` - Layout principal
- `page.tsx` - Page d'accueil
- `globals.css` - Styles globaux

**Composants principaux :**
- `AnalysisModal.tsx` - Modal d'analyse détaillée
- `CarbonAnalyzer.tsx` - Composant principal d'analyse
- `CarbonResults.tsx` - Affichage des résultats
- `EcoTips.tsx` - Conseils écologiques personnalisés
- `Navigation.tsx` - Navigation principale
- `TechnicalLink.tsx` - Liens techniques

**Utilitaires :**
- `CarbonCalculator.ts` - Logique de calcul carbone
- `types.ts` - Types TypeScript
- `urlValidator.ts` - Validation d'URLs

## 🌍 Méthodologie de calcul

CarbWeb utilise [CO2.js](https://github.com/thegreenwebfoundation/co2.js) (Green Web Foundation) avec le modèle **Sustainable Web Design v4** :

- poids transféré de la page mesuré par Google PageSpeed Insights (Lighthouse, mobile ou ordinateur) ;
- hébergement vérifié avec l'API Greencheck v3 de la Green Web Foundation ;
- 0,300 kWh par Go transféré × 494 g CO₂/kWh (moyenne mondiale), soit environ 0,148 g de CO₂ par Mo ;
- note officielle SWD de A+ à F.

Détail, coefficients et limites : https://carbweb.ch/methodologie

## 🔧 Fonctionnalités techniques

### API d'analyse
- Intégration avec PageSpeed Insights API
- Analyse mobile et desktop
- Vérification de l'hébergement vert via Green Web Foundation
- Calcul précis de l'empreinte carbone

### Configuration

La clé Google PageSpeed Insights est lue côté serveur dans la variable `PAGESPEED_API_KEY` (fichier `.env.local`, jamais commité). La route `/api/analyze` met les résultats en cache 6 h et limite à 10 analyses par IP toutes les 10 minutes.

## 📊 Métriques fournies

- **Empreinte carbone totale** (en g CO2eq)
- **Empreinte par visite** (en g CO2eq/visite)
- **Comparaison sectorielle** (percentile)
- **Score d'écoconception** (sur 100)
- **Recommandations d'amélioration**

## 🔧 Déploiement et infrastructure

- **Hébergement** : Infrastructure cloud optimisée
- **CI/CD** : GitHub Actions pour le déploiement automatique
- **Docker** : Conteneurisation multi-étapes
- **Monitoring** : Suivi des performances et de la disponibilité
- **Sécurité** : HTTPS, validation des entrées, protection CSRF

## 🧭 Fonctionnalités

- **Trois langues** : français à la racine, allemand sous `/de`, anglais sous `/en` (`proxy.ts`, `app/[lang]`, dictionnaires dans `i18n/dictionaries`). Le widget suit la langue de la page (`data-lang`), le badge accepte `?lang=de|en`.

- **Rapport public par page** : `/rapport/<domaine>[/chemin]`, avec historique des mesures (fichiers JSON dans `data/reports`, volume Docker `./data`).
- **Corrections chiffrées** : images, JavaScript et CSS signalés par Lighthouse, avec l'économie en octets et en CO₂, et la note estimée après corrections.
- **Chiffre suisse** : même calcul avec l'électricité suisse (CO2.js, données Ember).
- **Badge** : `/badge/<domaine>.svg`, à intégrer avec un lien vers le rapport.
- **API** : `POST /api/analyze`, `GET /api/rapport?url=`, `GET /api/barometre` (voir `/developpeurs`).
- **Analyse d'un site entier** : `/api/site` choisit jusqu'à 15 pages (plan du site et liens de l'accueil, protection SSRF), les mesure en arrière-plan et publie `/rapport/site/<domaine>` avec moyenne, médiane, note et corrections communes. Le widget et le badge d'un domaine affichent cette moyenne quand elle existe.
- **Baromètre** : `/barometre`, sites listés dans `content/barometre-sites.json`. Le workflow « Baromètre » (lancement manuel) mesure les sites, enregistre l'édition dans `content/barometre.json`, pousse le commit et redéploie.

## 📝 Documentation

- **Site web** : https://carbweb.ch
- **Méthodologie** : https://carbweb.ch/methodologie
- **Contact** : contact@helveit.ch

## 🏆 Impact et résultats

CarbWeb contribue à la sensibilisation environnementale du secteur web en fournissant des outils accessibles et des métriques fiables pour mesurer et réduire l'impact carbone des sites internet.

---

*Ce projet s'inscrit dans une démarche de développement durable et de responsabilité numérique.*

## 📄 Licence

Code publié sous licence [MIT](LICENSE). Les données du baromètre peuvent être reprises avec la mention « Baromètre CarbWeb » et un lien vers https://carbweb.ch/barometre.
