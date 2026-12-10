// =====================================================================
// TP3 – Carte choroplèthe interactive (D3.js v7)
// Tonnages de DEEE collectés en déchèterie par département, 2009–2021
// Données : ADEME – SINOE ; fond de carte : france-geojson (G. David)
// =====================================================================

// Sources des données. En local, on lit les fichiers du dossier.
// Sur CodePen (pas de fichiers locaux), on lit les mêmes données en ligne :
//   CSV     : https://data.ademe.fr/data-fair/api/v1/datasets/tonnage-decheterie-par-type-dechet-par-dept/lines?size=10000&format=csv
//   GeoJSON : https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/departements-version-simplifiee.geojson
const FICHIER_CSV = "SINOE14_TonnageDecheterieParTypeDechet.csv";
const FICHIER_GEOJSON = "departements-version-simplifiee.geojson";

const annees = ["2009", "2011", "2013", "2015", "2017", "2019", "2021"];
let anneeChoisie = annees[0];

const width = 600;
const height = 580;
const COULEUR_NA = "#eee";

// Nombres au format français : 12 345
const formatTonnes = d3.formatLocale({
  decimal: ",",
  thousands: " ",
  grouping: [3],
  currency: ["", " €"]
}).format(",.0f");

// ---------------------------------------------------------------------
// 1. Chargement du fond de carte : SVG + projection
// ---------------------------------------------------------------------
const svg = d3.select("#carte")
  .append("svg")
  .attr("viewBox", [0, 0, width, height]);

const projection = d3.geoConicConformal()
  .center([2.454071, 46.279229])
  .scale(2800)
  .translate([width / 2, height / 2]);

const path = d3.geoPath().projection(projection);

// Échelle de couleur séquentielle (ColorBrewer, 7 classes)
const color = d3.scaleQuantize().range(d3.schemeBlues[7]);

const tooltip = d3.select("#tooltip");

let json;

// ---------------------------------------------------------------------
// 3. Métadonnées et types
// Dans le fichier téléchargé, TONNAGE_T est au format français : "1358,45".
// parseFloat("1358,45") renverrait 1358 (lecture arrêtée à la virgule) :
// on remplace donc la virgule décimale par un point avant la conversion.
// ---------------------------------------------------------------------
function parseTonnage(texte) {
  return parseFloat(String(texte).replace(",", "."));
}

// ---------------------------------------------------------------------
// 2. Chargement et jointure des données
// ---------------------------------------------------------------------
d3.csv(FICHIER_CSV).then(function (data) {
  // On ne garde que les DEEE (toutes les années, pour le slider)
  const cleanData = data.filter(function (row) {
    return row.L_TYP_REG_DECHET === "DEEE";
  });
  cleanData.forEach(function (row) {
    row.TONNAGE_T = parseTonnage(row.TONNAGE_T);
  });

  return d3.json(FICHIER_GEOJSON).then(function (geojson) {
    json = geojson;

    // 6. Traitement multi-années : pour chaque département, un dictionnaire
    //    indexé par année -> on change d'année sans recharger le GeoJSON
    for (let j = 0; j < json.features.length; j++) {
      const codeDept = json.features[j].properties.code;
      const valeursParAnnee = {};
      cleanData
        .filter(function (row) { return row.C_DEPT === codeDept; })
        .forEach(function (row) { valeursParAnnee[row.ANNEE] = row.TONNAGE_T; });
      json.features[j].properties.valeursParAnnee = valeursParAnnee;
    }

    // 4. Ajustement dynamique de l'échelle : min et max (d3.extent) sur les
    //    données filtrées, toutes années confondues. L'échelle est donc la même
    //    pour toutes les années, ce qui permet de comparer les couleurs dans le temps.
    const valeurs = [];
    json.features.forEach(function (f) {
      Object.values(f.properties.valeursParAnnee).forEach(function (v) {
        if (Number.isFinite(v)) valeurs.push(v);
      });
    });
    color.domain(d3.extent(valeurs)).nice();

    dessinerLegende();
    drawMap(anneeChoisie);
  });
}).catch(function (erreur) {
  console.error(erreur);
  d3.select("#carte").html(
    "<p class='erreur'>Impossible de charger les données. Ouvrez la page via un " +
    "serveur web local (par ex. <code>python -m http.server</code>).</p>"
  );
});

// ---------------------------------------------------------------------
// 7. Fonction de mise à jour, rappelée à chaque changement d'année
// ---------------------------------------------------------------------
function drawMap(annee) {
  svg.selectAll("path")
    .data(json.features, function (d) { return d.properties.code; })
    .join(function (enter) {
      return enter.append("path")
        .attr("class", "dept")
        .attr("d", path)
        .style("fill", COULEUR_NA)
        .call(ajouterTooltip);
    })
    .transition()
    .duration(400)
    .style("fill", function (d) {
      const val = d.properties.valeursParAnnee[annee];
      return Number.isFinite(val) ? color(val) : COULEUR_NA;
    });
}

// ---------------------------------------------------------------------
// 5. Info-bulle (API d'événements D3 v7)
// ---------------------------------------------------------------------
function ajouterTooltip(selection) {
  selection
    .on("mouseover", function (event, d) {
      d3.select(this).raise().classed("actif", true);
      const val = d.properties.valeursParAnnee[anneeChoisie];
      tooltip.style("opacity", 1)
        .html("<strong>" + d.properties.nom + "</strong> : " +
          (Number.isFinite(val) ? formatTonnes(val) + " t" : "pas de donnée"))
        .style("left", (event.pageX + 10) + "px")
        .style("top", (event.pageY - 15) + "px");
    })
    .on("mousemove", function (event) {
      tooltip.style("left", (event.pageX + 10) + "px")
        .style("top", (event.pageY - 15) + "px");
    })
    .on("mouseout", function () {
      d3.select(this).classed("actif", false);
      tooltip.style("opacity", 0);
    });
}

// Légende : une ligne par classe de couleur, de la plus forte à la plus faible
function dessinerLegende() {
  const domaine = color.domain();
  const bornes = [domaine[0]].concat(color.thresholds(), [domaine[1]]);
  const classes = color.range().map(function (c, i) {
    return { couleur: c, de: bornes[i], a: bornes[i + 1] };
  }).reverse();

  const legende = d3.select("#legende");
  legende.append("div")
    .attr("class", "legende-titre")
    .text("Tonnage (t)");

  const lignes = legende.selectAll("div.legende-ligne")
    .data(classes)
    .join("div")
    .attr("class", "legende-ligne");

  lignes.append("span")
    .attr("class", "legende-case")
    .style("background", function (cl) { return cl.couleur; });

  lignes.append("span")
    .text(function (cl) { return formatTonnes(cl.de) + " – " + formatTonnes(cl.a); });
}

// ---------------------------------------------------------------------
// 8. Curseur temporel (slider)
// ---------------------------------------------------------------------
d3.select("#slider").on("input", function () {
  const annee = annees[this.value];
  anneeChoisie = annee;
  d3.select("#annee-label").text(annee);
  drawMap(annee);
});
