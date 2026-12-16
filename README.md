# Veille métier — Les Têtes Plates

Tableau de bord statique conçu autour des activités de l'entreprise à Narbonne : bière blonde en fût et à la tireuse, bar-bus pour événements et location de salle événementielle. La collecte est planifiée chaque lundi à 06:17 UTC et peut aussi être lancée manuellement depuis GitHub Actions.

## Veilles ciblées

- **Bar-bus** : fêtes, féria, marchés nocturnes, concerts, festivals et événements sportifs dans les villes de la zone ; appels à buvettes et exposants.
- **Vente de bière** : bière blonde et pression, tireuses et fûts, prix, distribution, nouveaux produits et tendances artisanales.
- **Concurrence** : bars à bière, brasseries, microbrasseries et offres événementielles autour de Narbonne, ainsi que les salles de réception concurrentes.
- **Réglementation utile à l'activité** : buvettes temporaires, licences et débits de boissons, vente d'alcool, hygiène alimentaire et autorisations d'événements, avec recherches ciblées sur Légifrance, Service-Public.fr, la Préfecture de l'Aude et la Ville de Narbonne.
- **Marque** : mentions de « Les Têtes Plates » et variantes sans accents.
- **Météo** : prévisions à 7 jours pour Narbonne, utiles à la planification des prestations extérieures.

Chaque source RSS est séparée dans `config/sources/`. Les requêtes et listes `focusKeywords` sont spécifiques à l'activité ; le score de pertinence augmente avec les correspondances métier et les villes surveillées. Les flux réglementaires passent par Google Actualités avec une recherche de domaine `site:` : vérifiez toujours le texte officiel et sa version en vigueur avant décision.

Le tableau de bord propose recherche, filtres par objectif/source/statut, carte des éléments géolocalisés, thème sombre et statuts « À traiter », « Suivi », « Ignoré » mémorisés dans le navigateur. Les dates affichées pour les actualités sont les dates de publication, non les dates d'événement.

## Déploiement GitHub Pages

Le workflow publie lors d'une exécution manuelle ou hebdomadaire. Si Pages n'est pas activé, ouvrez **Settings → Pages**, choisissez **GitHub Actions** comme source, puis relancez le workflow dans **Actions → Collecte et déploiement de la veille → Run workflow**. Les données générées sont écrites dans `data/veille.json`.

## Modifier la veille

- `config/veille.json` : activités, zone géographique, objectifs, mots-clés généraux et conservation.
- `config/sources/*.json` : `url` contient les termes de recherche ; `focusKeywords` correspond aux notions métiers importantes ; `keywords` affine le score ; `minScore` écarte les résultats trop peu liés ; `defaultCity` et `mapFallback` déterminent l'affichage géographique.
- `scripts/collect.mjs` : collecte RSS et météo, scoring, dédoublonnage et rétention des dernières données lorsqu'une source échoue.

Pour ajouter une source, copiez un fichier JSON existant avec un nouvel identifiant unique. Aucun secret API n'est requis actuellement. Si une source future en exige un, stockez-le dans les secrets GitHub Actions et non dans Git.

## Lancer localement

```sh
python3 -m http.server 8000
```

Ouvrir ensuite `http://localhost:8000`. La collecte peut être exécutée avec Node.js 22 et un accès réseau via `node scripts/collect.mjs`.

Les résultats restent un outil de repérage, pas un conseil juridique ni une liste exhaustive. Confirmez auprès de l'organisateur, du concurrent ou de l'administration avant toute action.
