# Veille locale — Les Têtes Plates

Tableau de bord statique de veille pour Les Têtes Plates à Narbonne. La collecte est planifiée chaque lundi à 06:17 UTC (08:17 à Narbonne en été, 07:17 en hiver) et peut également être lancée manuellement depuis GitHub Actions.

## Veilles configurées

- Événements locaux et opportunités de buvettes/exposants dans le secteur Narbonne/Aude.
- **Concurrence locale** : flux d’actualités ciblant brasseries, microbrasseries, bars à bière, ouvertures et nouveautés autour de Narbonne, dans l’Aude et l’Hérault.
- **Marché de la bière** : actualités sur la bière artisanale, les brasseries et les tendances en France et en Occitanie.
- Prévisions météo à 7 jours d’Open-Meteo.

Le tableau de bord propose recherche, filtres par objectif/source/statut, carte des éléments géolocalisés, thème sombre et statuts « À traiter », « Suivi », « Ignoré » mémorisés dans le navigateur. Les articles sont triés par date de publication (et non par date réelle des événements) ; vérifiez toujours les informations auprès de leur source.

## Déploiement GitHub Pages

Le workflow tente d’activer GitHub Pages lors de son exécution. Si l’activation automatique échoue, ouvrez **Settings → Pages**, choisissez **GitHub Actions** comme source, puis relancez le workflow dans **Actions → Collecte et déploiement de la veille → Run workflow**.

La collecte enregistre le JSON généré dans `data/veille.json`. Vérifiez dans **Settings → Actions → General → Workflow permissions** que les workflows peuvent lire et écrire dans le dépôt. La disponibilité des Pages pour un dépôt privé dépend de l’offre GitHub du compte.

## Configuration et ajout d’une source

- `config/veille.json` : objectifs, mots-clés, zones et durée de conservation.
- `config/sources/*.json` : un fichier par flux RSS, avec `id`, `name`, `url`, `category`, `keywords`, `locations` et `enabled`. Pour ajouter un flux, copiez un fichier existant et personnalisez ces champs. `kind: "news"` décrit un article d'actualité ; `defaultCity` indique sa zone générale si aucun lieu précis n'est cité ; `mapFallback: false` évite de placer ces articles sur Narbonne par défaut.
- `scripts/collect.mjs` : collecte RSS et météo, dédoublonnage, score de pertinence, suppression des informations anciennes et conservation des dernières données connues si une source échoue.
- `.github/workflows/veille.yml` : collecte hebdomadaire (cron) et lancement manuel.

Aucune clé API n’est actuellement requise. Si une future source en exige une, stockez-la dans **Settings → Secrets and variables → Actions**, jamais dans le dépôt.

## Développement local

Aucune dépendance Node à installer. Servez le site via HTTP pour charger son fichier JSON :

```sh
python3 -m http.server 8000
```

Puis ouvrez `http://localhost:8000`. Pour actualiser localement avec Node.js 22 et un accès réseau :

```sh
node scripts/collect.mjs
```

## Sources et limites

Les nouvelles veilles utilisent des flux RSS publics Google Actualités ; météo via Open-Meteo. Ces recherches constituent un repérage général, pas une liste exhaustive de tous les concurrents du secteur. Les événements et tendances détectés, les informations commerciales et les réglementations doivent être vérifiés avant toute décision. Respectez les conditions de chaque service lors de l’ajout de sources.
