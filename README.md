# Veille locale — Les Têtes Plates

Tableau de bord statique de veille pour Les Têtes Plates à Narbonne. La première version rassemble des actualités liées aux événements et aux opportunités locales, ainsi que les prévisions météo à 7 jours. Aucun serveur ni secret API n'est requis.

## Prototype disponible

- Deux flux Google Actualités configurables : événements autour de Narbonne et appels à buvettes/exposants dans l'Aude.
- Prévisions météo à 7 jours d'Open-Meteo.
- Tableau de bord responsive, recherche, carte Leaflet/OpenStreetMap, thème sombre et statuts « À traiter », « Suivi », « Ignoré » mémorisés dans le navigateur.
- Collecte planifiée chaque jour à 06:17 UTC et déclenchement manuel depuis l'onglet **Actions**.
- En cas d'échec d'une source, les dernières données collectées restent disponibles et l'interface signale l'indisponibilité.

Les entrées dans `data/veille.json` sont des exemples explicitement fictifs jusqu'à la première collecte réussie. Les articles de flux RSS sont des actualités publiées, pas nécessairement les dates officielles des événements : vérifiez toujours les détails auprès des organisateurs.

## Déploiement GitHub Pages

Le workflow tente d'activer GitHub Pages lors de sa première exécution, puis collecte les données et publie le site. Le premier lancement a lieu à chaque modification du code, sur déclenchement manuel ou au quotidien.

Si GitHub Pages ne peut pas être activé automatiquement, ouvrez **Settings → Pages**, choisissez **GitHub Actions** comme source, puis relancez le workflow dans **Actions → Collecte et déploiement de la veille → Run workflow**.

La collecte enregistre le JSON généré dans `data/veille.json`. Vérifiez dans **Settings → Actions → General → Workflow permissions** que les workflows peuvent lire et écrire dans le dépôt. Le site sera disponible à l'adresse indiquée par l'environnement `github-pages` dans l'exécution du workflow. La disponibilité de Pages pour un dépôt privé dépend de l'offre GitHub du compte.

Le dépôt ne nécessite actuellement aucun secret. Si une future source exige une clé, ajoutez-la dans **Settings → Secrets and variables → Actions** et lisez-la depuis le workflow avec `${{ secrets.NOM_DU_SECRET }}` ; ne la stockez jamais dans les fichiers suivis par Git.

## Configuration

- `config/veille.json` : entreprise, coordonnées de Narbonne, rayon, zones, objectifs, mots-clés et durée de conservation.
- `config/sources/*.json` : un fichier JSON par flux, avec identifiant, nom, URL RSS, catégorie, mots-clés et coordonnées des villes. Pour ajouter un flux RSS, copiez un fichier existant, changez son `id`, son nom et son URL. Les types pris en charge dans ce prototype sont `rss`.
- `data/veille.json` : dernières données publiées ; ce fichier est actualisé par GitHub Actions.
- `scripts/collect.mjs` : collecte RSS et météo, calcul de pertinence, suppression des doublons et conservation des dernières données connues en cas d'erreur.

Les objectifs de veille sont déjà listés dans la configuration. Les autres thèmes (concurrence, marché de la bière, réglementation, location de salle et e-réputation), les sources locales officielles, les filtres détaillés et les exports seront ajoutés par étapes.

## Développement local

Aucune dépendance Node à installer. La page doit être servie via HTTP pour charger son fichier JSON :

```sh
python3 -m http.server 8000
```

Puis ouvrez `http://localhost:8000`. Pour actualiser les données depuis un environnement Node.js 22 avec accès réseau :

```sh
node scripts/collect.mjs
```

## Sources et respect des conditions d'utilisation

Les résultats Google Actualités proviennent de flux RSS publics ; Open-Meteo est utilisé sans clé. La carte et ses tuiles sont fournies par OpenStreetMap/Leaflet. Respectez les conditions de chaque service si vous ajoutez d'autres sources. Les données collectées constituent une aide à la veille et doivent être vérifiées avant toute décision commerciale ou réglementaire.
