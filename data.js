// Contenu du rituel. Modifier ici pour ajouter des variantes.
const FRERES = ["Charles", "Vincent", "Jean"];

const RARETES = {
  commune:    { label: "Commune",    poids: 60 },
  rare:       { label: "Rare",       poids: 27 },
  epique:     { label: "Épique",     poids: 10 },
  legendaire: { label: "Légendaire", poids: 3 },
};

// Coup de pouce à la collection : part des tirages réservée aux cartes qui manquent encore
const CHANCE_MANQUANTE = 0.35;

// "En toute ..." (mots féminins)
const EN_TOUTE = {
  commune: ["amitié", "amabilité", "générosité", "gentillesse", "sympathie", "cordialité", "bonté", "politesse",
            "sincérité", "simplicité", "tendresse", "affection", "camaraderie", "convivialité", "douceur", "franchise"],
  rare: ["fraternité", "bienveillance", "courtoisie", "complicité", "loyauté", "honnêteté", "humilité", "délicatesse",
         "gratitude", "reconnaissance", "fidélité", "gaieté", "solidarité", "humanité", "considération"],
  epique: ["magnanimité", "mansuétude", "sollicitude", "philanthropie", "prévenance", "obligeance", "affabilité",
           "urbanité", "bonhomie", "largesse", "libéralité", "civilité"],
  legendaire: ["munificence", "aménité", "longanimité", "débonnaireté", "magnificence", "bienfaisance", "déférence"],
};

// "Seulement le ..." : le nom (masculin)
const NEANT_NOMS = {
  commune: ["néant", "vide", "rien"],
  rare: ["silence", "oubli", "gouffre", "chaos", "noir"],
  epique: ["abîme", "infini", "cosmos", "éther", "brouillard"],
  legendaire: ["trou noir", "firmament", "big bang à l'envers"],
};

// ... puis 0 à plusieurs adjectifs
const NEANT_ADJECTIFS = {
  commune: ["sidéral", "cosmique", "intergalactique", "spatial", "total"],
  rare: ["interstellaire", "galactique", "stellaire", "éternel", "absolu", "obscur", "glacial"],
  epique: ["abyssal", "insondable", "astral", "universel", "primordial", "intersidéral", "céleste"],
  legendaire: ["quantique", "ténébreux", "transdimensionnel", "multiversel"],
};

// Nombre d'adjectifs empilés derrière le néant
const NB_ADJECTIFS = [
  { n: 0, poids: 35 }, { n: 1, poids: 38 }, { n: 2, poids: 19 }, { n: 3, poids: 7 }, { n: 5, poids: 1 },
];

// Claquements de doigts par frère (1 à 4), et une rafale légendaire très rare
const CLAQUEMENTS = [
  { n: 1, poids: 35 }, { n: 2, poids: 35 }, { n: 3, poids: 20 }, { n: 4, poids: 10 },
];
const RAFALE_PROBA = 0.02;   // 2 % : rafale de 12 claquements en tout
const RAFALE_PROBA_MANQUANTE = 0.04;   // tant que la carte n'est pas dans la collection
const RAFALE_TOTAL = 12;

// Nombre de "En toute ..." échangés entre les frères (au moins un chacun)
const ECHANGES_TOUTE = [
  { n: 3, poids: 55 }, { n: 4, poids: 27 }, { n: 5, poids: 13 }, { n: 8, poids: 5 },
];

// Onomatopées affichées à chaque claquement
const ONOMATOPEES = ["CLAC !", "TCHAK !", "SNAP !", "PAF !", "CLIC !", "TAC !", "SHPLAK !"];

// "Les deux ... " : juste avant le néant
const DEUX_DERNIERS = {
  commune: ["Les deux derniers mots", "Les deux ultimes", "Les deux derniers", "Les deux ultimes mots"],
  rare: ["Les deux mots de la fin", "Les deux tout derniers mots", "Les deux mots finaux", "Les deux mots terminaux"],
  epique: ["Les deux mots suprêmes", "Les deux derniers des derniers", "Les deux mots testamentaires"],
  legendaire: ["Les deux ultimissimes", "Les deux mots de la fin de la fin"],
};
