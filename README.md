# TP3 · Données spatiales avec D3.js

YEFFE Hervé (p2202101)
ZHAO Mucong (p2208995)

Carte choroplèthe interactive des tonnages de DEEE (déchets d'équipements électriques et électroniques) collectés en déchèterie par département(France métropolitaine, 2009–2021).

- **Page en ligne (GitHub Pages)** : https://fccbugsy.github.io/tp3-dataviz-dechets/
- **CodePen** : https://codepen.io/FCCBugsy/pen/KwmYMpL

## Étapes du TP

1. Fond de carte GeoJSON des départements, projection `d3.geoConicConformal()`.
2. Filtrage des DEEE et jointure avec le GeoJSON via le code département.
3. Conversion de `TONNAGE_T` en nombre (`parseFloat`).
4. Domaine de l'échelle de couleur calculé avec `d3.extent`, commun à toutes les années.
5. Info-bulle au survol : nom du département et tonnage.
6. Un dictionnaire `valeursParAnnee` par département.
7. Fonction `drawMap(annee)` rappelée à chaque changement d'année.
8. Curseur temporel (2009 → 2021).

## Lancer en local

Les fichiers de données sont lus avec `d3.csv` / `d3.json` : il faut un serveur web.

```bash
python -m http.server 8765
# puis ouvrir http://localhost:8765
```

## Données

- ADEME – SINOE® : [tonnage des déchèteries par type de déchet et département](https://www.data.gouv.fr/fr/datasets/sinoe-r-tonnage-decheteries-par-type-de-dechet-et-departement/)
  (`TONNAGE_T` est au format décimal français, `"1358,45"`, converti avant `parseFloat`).
- Fond de carte : [france-geojson](https://github.com/gregoiredavid/france-geojson) (Grégoire David).
