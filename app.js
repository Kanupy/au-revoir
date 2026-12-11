(() => {
  const $ = (id) => document.getElementById(id);
  const ORDRE = ["commune", "rare", "epique", "legendaire"];
  const CLE = "aurevoir-collection-v1";
  const TOUS = "TOUS";
  const nomCible = (p) => (p === TOUS ? FRERES.slice(0, -1).join(", ") + " et " + FRERES[FRERES.length - 1] : p);

  // ---------- Hasard ----------
  const auHasard = (liste) => liste[Math.floor(Math.random() * liste.length)];
  const tiragePondere = (liste) => {
    let r = Math.random() * liste.reduce((s, x) => s + x.poids, 0);
    for (const x of liste) { if ((r -= x.poids) < 0) return x; }
    return liste[liste.length - 1];
  };
  const tirerRarete = () => tiragePondere(ORDRE.map((k) => ({ k, poids: RARETES[k].poids }))).k;
  const tirerDans = (table) => { const rarete = tirerRarete(); return { mot: auHasard(table[rarete]), rarete }; };
  const melanger = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---------- Collection ----------
  const lireCollection = () => { try { return new Set(JSON.parse(localStorage.getItem(CLE)) || []); } catch { return new Set(); } };
  const sauverCollection = (s) => localStorage.setItem(CLE, JSON.stringify([...s]));
  const CATEGORIES = [
    { id: "toute", titre: "En toute…", table: EN_TOUTE },
    { id: "nom", titre: "Seulement le…", table: NEANT_NOMS },
    { id: "adj", titre: "…et ses adjectifs", table: NEANT_ADJECTIFS },
  ];
  const totalCartes = () => CATEGORIES.reduce((s, c) => s + ORDRE.reduce((t, r) => t + c.table[r].length, 0), 0) + 1;

  // ---------- Son de claquement (synthétisé) ----------
  let audio;
  const claquerSon = () => {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const t = audio.currentTime, duree = 0.06;
      const buf = audio.createBuffer(1, audio.sampleRate * duree, audio.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
      const src = audio.createBufferSource(); src.buffer = buf;
      const f = audio.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2200 + Math.random() * 600; f.Q.value = 1.2;
      const g = audio.createGain(); g.gain.setValueAtTime(1.4, t);
      src.connect(f).connect(g).connect(audio.destination); src.start(t);
    } catch (e) { /* pas de son, tant pis */ }
    if (navigator.vibrate) navigator.vibrate(15);
  };

  // ---------- Tirage d'un au revoir ----------
  const elision = (nom) => (/^[aeiouyéèêâîôûœh]/i.test(nom) ? "l'" + nom : "le " + nom);

  function tirerAuRevoir(partant) {
    const restants = melanger(partant === TOUS ? FRERES : FRERES.filter((f) => f !== partant));
    const toute = tirerDans(EN_TOUTE);
    const nom = tirerDans(NEANT_NOMS);
    const nb = tiragePondere(NB_ADJECTIFS).n;
    const adjectifs = [];
    const pris = new Set();
    while (adjectifs.length < nb) {
      const a = tirerDans(NEANT_ADJECTIFS);
      if (!pris.has(a.mot)) { pris.add(a.mot); adjectifs.push(a); }
    }
    let claquements = [];
    const rafale = Math.random() < RAFALE_PROBA;
    if (rafale) {
      for (let i = 0; i < RAFALE_TOTAL; i++) claquements.push(restants[i % restants.length]);
    } else {
      // À tour de rôle : chacun claque n fois, on alterne
      const comptes = restants.map((f) => ({ f, n: tiragePondere(CLAQUEMENTS).n }));
      while (comptes.some((c) => c.n > 0)) for (const c of comptes) if (c.n > 0) { claquements.push(c.f); c.n--; }
    }
    return { partant, restants, toute, nom, adjectifs, claquements, rafale };
  }

  // ---------- Écrans ----------
  const montrer = (id) => { document.querySelectorAll(".ecran").forEach((e) => e.classList.remove("actif")); $(id).classList.add("actif"); window.scrollTo(0, 0); };
  const toast = (txt) => { const t = $("toast"); t.textContent = txt; t.classList.remove("cache"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add("cache"), 2200); };

  const motHTML = ({ mot, rarete }, badge = true) =>
    `<span class="mot r-${rarete}">${mot}</span>` +
    (badge && rarete !== "commune" ? `<span class="badge r-${rarete}">${RARETES[rarete].label}</span>` : "");

  let tirage, etapes, indexEtape, indexClaquement;

  function lancer(partant) {
    tirage = tirerAuRevoir(partant);
    $("cible").textContent = nomCible(partant);
    document.querySelector("#pointage .doigt").textContent = partant === TOUS ? "👉👈" : "👉";
    $("pointage").classList.toggle("tous", partant === TOUS);
    $("lignes").innerHTML = "";
    $("zone-claquement").classList.add("cache");
    $("btn-suivant").classList.remove("cache");
    const neant = elision(tirage.nom.mot).replace(tirage.nom.mot, motHTML(tirage.nom, false)) +
      tirage.adjectifs.map((a) => " " + motHTML(a, false)).join("");
    const pireRarete = [tirage.nom, ...tirage.adjectifs].reduce((m, x) => Math.max(m, ORDRE.indexOf(x.rarete)), 0);
    const badgeNeant = pireRarete > 0 ? `<span class="badge r-${ORDRE[pireRarete]}">${RARETES[ORDRE[pireRarete]].label}</span>` : "";
    etapes = [
      ...tirage.restants.map((f) => ({ qui: f, txt: partant === TOUS ? "Et je vous dis…" : "Et je te dis…" })),
      { qui: auHasard(tirage.restants), txt: `En toute ${motHTML(tirage.toute)}.` },
      { qui: auHasard(tirage.restants), txt: "Ça sera très rapide." },
      { qui: auHasard(tirage.restants), txt: "Après, il n'y aura plus rien." },
      { qui: auHasard(tirage.restants), txt: `Seulement ${neant}.${badgeNeant}` },
      { claquements: true },
    ];
    indexEtape = 0;
    montrer("ecran-ceremonie");
    suivant();
  }

  function suivant() {
    const e = etapes[indexEtape++];
    if (!e) return;
    if (e.claquements) { demarrerClaquements(); return; }
    const div = document.createElement("div");
    div.className = "ligne";
    div.innerHTML = `<span class="qui">${e.qui}</span>${e.txt}`;
    $("lignes").appendChild(div);
    div.scrollIntoView({ behavior: "smooth", block: "end" });
  }

  function demarrerClaquements() {
    indexClaquement = 0;
    $("btn-suivant").classList.add("cache");
    $("zone-claquement").classList.remove("cache");
    if (tirage.rafale) toast("✨ RAFALE LÉGENDAIRE ✨");
    majClaquement();
    $("zone-claquement").scrollIntoView({ behavior: "smooth", block: "end" });
  }
  function majClaquement() {
    const reste = tirage.claquements.length - indexClaquement;
    $("tour-claquement").textContent = `Au tour de ${tirage.claquements[indexClaquement]}`;
    $("reste-claquement").textContent = reste > 1 ? `encore ${reste} claquements` : "dernier claquement";
  }
  function claquer() {
    claquerSon();
    const b = $("btn-claquer"); b.classList.remove("boum"); void b.offsetWidth; b.classList.add("boum");
    indexClaquement++;
    if (indexClaquement >= tirage.claquements.length) { setTimeout(fin, 500); $("zone-claquement").classList.add("cache"); }
    else majClaquement();
  }

  function fin() {
    // Enregistrer les découvertes
    const col = lireCollection();
    const nouvelles = [];
    const ajoute = (cle, item, cat) => { if (!col.has(cle)) { col.add(cle); nouvelles.push({ ...item, cat }); } };
    ajoute("toute:" + tirage.toute.mot, tirage.toute, "En toute");
    ajoute("nom:" + tirage.nom.mot, tirage.nom, "Néant");
    tirage.adjectifs.forEach((a) => ajoute("adj:" + a.mot, a, "Adjectif"));
    if (tirage.rafale) ajoute("special:rafale", { mot: "Rafale de 12 claquements", rarete: "legendaire" }, "Spécial");
    sauverCollection(col);

    $("decouvertes").innerHTML = nouvelles.length
      ? nouvelles.map((n) => `<p class="decouverte">Nouvelle carte : ${motHTML(n)}</p>`).join("")
      : `<p class="decouverte petit">Aucune nouvelle carte. Le néant, encore.</p>`;
    const ar = $("au-revoir"); ar.classList.remove("visible");
    $("apres").classList.add("cache");
    montrer("ecran-fin");
    setTimeout(() => ar.classList.add("visible"), 400);
    setTimeout(() => $("apres").classList.remove("cache"), 3200);
    majCompteur();
  }

  function texteAuRevoir() {
    const t = tirage;
    const neant = [elision(t.nom.mot), ...t.adjectifs.map((a) => a.mot)].join(" ");
    return `${t.partant === TOUS ? "👉👈" : "👉"} ${nomCible(t.partant)}\n` + t.restants.map(() => (t.partant === TOUS ? "Et je vous dis…" : "Et je te dis…")).join(" ") +
      `\nEn toute ${t.toute.mot}.\nÇa sera très rapide.\nAprès, il n'y aura plus rien.\nSeulement ${neant}.\n` +
      "🫰".repeat(t.claquements.length) + "\n\nau revoir.";
  }
  async function partager() {
    const txt = texteAuRevoir();
    try {
      if (navigator.share) await navigator.share({ text: txt });
      else { await navigator.clipboard.writeText(txt); toast("Copié !"); }
    } catch (e) { /* annulé */ }
  }

  function afficherCollection() {
    const col = lireCollection();
    $("progression").textContent = `${col.size} / ${totalCartes()} cartes découvertes`;
    let html = "";
    for (const c of CATEGORIES) {
      html += `<div class="categorie"><h3>${c.titre}</h3><div class="cartes">`;
      for (const r of ORDRE) for (const mot of c.table[r]) {
        html += col.has(`${c.id}:${mot}`)
          ? `<span class="carte r-${r}">${mot}</span>`
          : `<span class="carte inconnue">???</span>`;
      }
      html += "</div></div>";
    }
    html += `<div class="categorie"><h3>Spécial</h3><div class="cartes">` +
      (col.has("special:rafale") ? `<span class="carte r-legendaire">Rafale de 12 claquements</span>` : `<span class="carte inconnue">???</span>`) +
      "</div></div>";
    $("grille-collection").innerHTML = html;
    montrer("ecran-collection");
  }
  const majCompteur = () => { $("compteur-collection").textContent = `(${lireCollection().size}/${totalCartes()})`; };

  // ---------- Initialisation ----------
  FRERES.forEach((f) => {
    const b = document.createElement("button");
    b.className = "btn frere"; b.textContent = f;
    b.onclick = () => lancer(f);
    $("choix-freres").appendChild(b);
  });
  const bTous = document.createElement("button");
  bTous.className = "btn frere secondaire"; bTous.textContent = "Tout le monde";
  bTous.onclick = () => lancer(TOUS);
  $("choix-freres").appendChild(bTous);
  $("btn-suivant").onclick = suivant;
  $("btn-claquer").onclick = claquer;
  $("btn-rejouer").onclick = () => lancer(tirage.partant);
  $("btn-partager").onclick = partager;
  $("btn-accueil").onclick = () => montrer("ecran-accueil");
  $("btn-collection").onclick = afficherCollection;
  $("btn-retour-collection").onclick = () => montrer("ecran-accueil");
  majCompteur();

  const ciel = $("etoiles");
  for (let i = 0; i < 70; i++) {
    const s = document.createElement("span"); s.className = "etoile";
    s.style.left = Math.random() * 100 + "%"; s.style.top = Math.random() * 100 + "%";
    s.style.animationDelay = Math.random() * 3 + "s";
    ciel.appendChild(s);
  }
})();
