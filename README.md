# Site Five Union

Site statique (HTML/CSS/JS) hébergé sur Vercel, avec un CMS pour gérer le catalogue.

## Structure
- `src/` : pages du site (HTML, CSS, JS, images), copiées telles quelles.
- `content/produits/*.json` : un fichier par produit, modifié via le CMS.
- `content/categories.json` : catégories du catalogue.
- `templates/produit.html` : modèle des fiches produits.
- `scripts/build.mjs` : génère `dist/` (fiches produits, `assets/data.js`, grille du catalogue, sitemap). Toute donnée invalide fait échouer le build et la version en ligne reste inchangée.
- `api/` : relais de connexion GitHub du CMS (fonctions Vercel).
- `src/admin/` : le CMS (Sveltia CMS 0.268.0, hébergé localement, intégrité vérifiée).

## Commandes
- `node scripts/build.mjs` : génère le site dans `dist/`.

## CMS
- Adresse : `/admin`. Connexion avec un compte GitHub autorisé sur le dépôt.
- Chaque modification crée une pull request ; elle n'est publiée qu'après validation.
- Variables d'environnement Vercel : `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `SITE_ORIGIN`, `CMS_EDITEURS` (facultatif).
