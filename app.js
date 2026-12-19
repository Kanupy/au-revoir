(() => {
  const $ = (id) => document.getElementById(id);
  const ORDRE = ["commune", "rare", "epique", "legendaire"];
  const CLE = "aurevoir-collection-v1";
  const TOUS = "TOUS";
  const COULEURS = { commune: ["#15131f", "#8b87a0"], rare: ["#6fd0ff", "#00c2ff", "#ffffff"],
    epique: ["#d6a8ff", "#9d4dff", "#ff3d9a", "#ffffff"], legendaire: ["#ffd35a", "#ffb300", "#ff6a00", "#ff3d9a", "#ffffff"] };
  const nomCible = (p) => (p === TOUS ? FRERES.slice(0, -1).join(", ") + " et " + FRERES[FRERES.length - 1] : p);

  // Apostrophes courbes à l'affichage. Les mots de data.js restent tels quels : ils servent de clés à la collection.
  const typo = (txt) => txt.replace(/'/g, "’");
  const cartes = (n) => `${n} carte${n > 1 ? "s" : ""}`;
  const calme = matchMedia("(prefers-reduced-motion: reduce)");   // animations réduites demandées par l'appareil
  const defiler = (el) => el.scrollIntoView({ behavior: calme.matches ? "auto" : "smooth", block: "end" });

  // Minuteries de la cérémonie, annulées si on la quitte en route
  let minuteries = [];
  const plusTard = (fn, ms) => minuteries.push(setTimeout(fn, ms));
  const annulerMinuteries = () => { minuteries.forEach(clearTimeout); minuteries = []; };

  // ---------- Hasard ----------
  const auHasard = (liste) => liste[Math.floor(Math.random() * liste.length)];
  const tiragePondere = (liste) => {
    let r = Math.random() * liste.reduce((s, x) => s + x.poids, 0);
    for (const x of liste) { if ((r -= x.poids) < 0) return x; }
    return liste[liste.length - 1];
  };
  const tirerRarete = () => tiragePondere(ORDRE.map((k) => ({ k, poids: RARETES[k].poids }))).k;
  const tirerDans = (table) => { const rarete = tirerRarete(); return { mot: auHasard(table[rarete]), rarete }; };
  const tirerDistincts = (table, n) => {
    const res = [], pris = new Set();
    while (res.length < n) { const x = tirerDans(table); if (!pris.has(x.mot)) { pris.add(x.mot); res.push(x); } }
    return res;
  };
  const melanger = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rangMax = (items) => items.reduce((m, x) => Math.max(m, ORDRE.indexOf(x.rarete)), 0);

  // ---------- Collection ----------
  const lireCollection = () => { try { return new Set(JSON.parse(localStorage.getItem(CLE)) || []); } catch { return new Set(); } };
  const sauverCollection = (s) => { try { localStorage.setItem(CLE, JSON.stringify([...s])); } catch { /* stockage bloqué : la cérémonie continue */ } };
  const CATEGORIES = [
    { id: "toute", titre: "En toute…", table: EN_TOUTE },
    { id: "deux", titre: "Les deux…", table: DEUX_DERNIERS },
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

  // ---------- Effets graphiques ----------
  const fx = $("fx"), ctx = fx.getContext("2d");
  let L = 0, H = 0, dpr = 1, particules = [], anime = false;
  const animer = () => { if (!anime && particules.length) { anime = true; requestAnimationFrame(boucle); } };
  function redim() {
    dpr = Math.min(window.devicePixelRatio || 1, 2); L = innerWidth; H = innerHeight;
    for (const [c, x] of [[fx, ctx]]) { c.width = L * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
  }
  addEventListener("resize", redim); redim();

  function eclat(x, y, couleurs, n = 30, vitesse = 6) {
    if (calme.matches) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, v = Math.random() * vitesse + 1;
      particules.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .12, vie: 1, dv: Math.random() * .02 + .015,
        c: auHasard(couleurs), t: Math.random() * 3 + 1.5, forme: Math.random() < .3 ? "etoile" : "rond" });
    }
    animer();
  }
  function confettis(n = 150) {
    if (calme.matches) return;
    for (let i = 0; i < n; i++) {
      particules.push({ x: Math.random() * L, y: -20 - Math.random() * H * .5, vx: Math.random() * 2 - 1, vy: Math.random() * 3 + 2,
        g: .03, vie: 1, dv: .004, c: auHasard(COULEURS.legendaire.concat(["#00c2ff", "#22d39a", "#9d4dff"])),
        t: Math.random() * 6 + 4, forme: "confetti", rot: Math.random() * 6, vr: Math.random() * .3 - .15 });
    }
    animer();
  }
  const centreDe = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const flash = (couleur = "#fff") => { if (calme.matches) return; const f = $("flash"); f.style.background = couleur; f.classList.remove("go"); void f.offsetWidth; f.classList.add("go"); };
  const secouer = (fort) => { if (calme.matches) return; const b = document.body, c = fort ? "secoue-fort" : "secoue"; b.classList.remove("secoue", "secoue-fort"); void b.offsetWidth; b.classList.add(c); };

  function dessinerEtoile(c, x, y, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath(); c.fill();
  }

  function boucle() {
    // Particules
    ctx.clearRect(0, 0, L, H);
    particules = particules.filter((p) => (p.vie -= p.dv) > 0 && p.y < H + 40);
    for (const p of particules) {
      p.vx *= .985; p.vy = p.vy * .985 + p.g; p.x += p.vx; p.y += p.vy;
      ctx.globalAlpha = Math.min(1, p.vie * 1.5); ctx.fillStyle = p.c;
      if (p.forme === "confetti") {
        p.rot += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillRect(-p.t / 2, -p.t / 4, p.t, p.t / 2 * Math.abs(Math.sin(p.rot * 2)) + 1); ctx.restore();
      } else if (p.forme === "etoile") dessinerEtoile(ctx, p.x, p.y, p.t * 1.6);
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.t, 0, 6.28); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    anime = false;
    animer();
  }

  function effetRarete(el, rarete) {
    const [x, y] = centreDe(el);
    if (rarete === "rare") eclat(x, y, COULEURS.rare, 35, 6);
    if (rarete === "epique") { eclat(x, y, COULEURS.epique, 70, 9); secouer(false); }
    if (rarete === "legendaire") { flash("#ffd35a"); eclat(x, y, COULEURS.legendaire, 120, 13); confettis(160); secouer(true); toast("✨ Légendaire ✨"); }
  }

  // ---------- Tirage d'un au revoir ----------
  const elision = (nom) => (/^[aeiouyéèêâîôûœh]/i.test(nom) ? "l’" + nom : "le " + nom);

  function tirerAuRevoir(partant) {
    const restants = melanger(partant === TOUS ? FRERES : FRERES.filter((f) => f !== partant));
    const nbToute = Math.max(restants.length, tiragePondere(ECHANGES_TOUTE).n);
    const toutes = tirerDistincts(EN_TOUTE, nbToute);
    const deux = tirerDans(DEUX_DERNIERS);
    const nom = tirerDans(NEANT_NOMS);
    const adjectifs = tirerDistincts(NEANT_ADJECTIFS, tiragePondere(NB_ADJECTIFS).n);
    const claquements = [];
    const rafale = Math.random() < RAFALE_PROBA;
    if (rafale) {
      for (let i = 0; i < RAFALE_TOTAL; i++) claquements.push(restants[i % restants.length]);
    } else {
      const comptes = restants.map((f) => ({ f, n: tiragePondere(CLAQUEMENTS).n }));
      while (comptes.some((c) => c.n > 0)) for (const c of comptes) if (c.n > 0) { claquements.push(c.f); c.n--; }
    }
    return { partant, restants, toutes, deux, nom, adjectifs, claquements, rafale };
  }

  // ---------- Écrans ----------
  const montrer = (id) => { document.querySelectorAll(".ecran").forEach((e) => e.classList.remove("actif")); $(id).classList.add("actif"); window.scrollTo(0, 0);
    document.querySelector('meta[name="theme-color"]').content = id === "ecran-fin" ? "#000000" : "#e7e5ef"; };
  const toast = (txt) => { const t = $("toast"); t.textContent = txt; t.classList.add("cache"); void t.offsetWidth; t.classList.remove("cache"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add("cache"), 2200); };

  const motHTML = ({ mot, rarete }, badge = true) =>
    `<span class="mot r-${rarete}">${typo(mot)}</span>` +
    (badge && rarete !== "commune" ? `<span class="badge r-${rarete}">${RARETES[rarete].label}</span>` : "");

  let tirage, etapes, indexEtape, indexClaquement;

  function lancer(partant) {
    annulerMinuteries();
    tirage = tirerAuRevoir(partant);
    $("trou-noir").classList.remove("ouvert", "vorace");
    document.querySelectorAll(".aspiree").forEach((el) => { el.classList.remove("aspiree"); el.style.animationDelay = ""; });
    $("cible").textContent = nomCible(partant);
    document.querySelector("#pointage .doigt").textContent = partant === TOUS ? "👉👈" : "👉";
    $("pointage").classList.toggle("tous", partant === TOUS);
    $("rubrique-pointage").textContent = partant === TOUS
      ? "Tous se pointent du doigt, en même temps."
      : `Les autres pointent ${partant} du doigt.`;
    $("lignes").innerHTML = "";
    $("zone-claquement").classList.add("cache");
    $("btn-suivant").classList.remove("cache");
    const r = tirage.restants, qui = (i) => r[i % r.length];
    const neant = elision(tirage.nom.mot).replace(tirage.nom.mot, () => motHTML(tirage.nom, false)) +
      tirage.adjectifs.map((a) => " " + motHTML(a, false)).join("");
    const rgNeant = rangMax([tirage.nom, ...tirage.adjectifs]);
    const badgeNeant = rgNeant > 0 ? `<span class="badge r-${ORDRE[rgNeant]}">${RARETES[ORDRE[rgNeant]].label}</span>` : "";
    const debut = Math.floor(Math.random() * r.length);
    etapes = [
      ...r.map((f, i) => ({ ...(i === 0 && { partie: `<span class="num">2.</span>Les politesses`, rubrique: "Chacun parle au moins une fois. Ensuite, on se renvoie la politesse." }), qui: f, txt: partant === TOUS ? "Et je vous dis…" : "Et je te dis…" })),
      // Les frères se répondent, chacun son tour
      ...tirage.toutes.map((t, i) => ({ qui: qui(debut + i), txt: `En toute ${motHTML(t)}.`, rarete: t.rarete })),
      { partie: `<span class="num">3.</span>L’annonce`, rubrique: "Sur un ton grave.", qui: auHasard(r), txt: "Ça sera très rapide." },
      { qui: auHasard(r), txt: "Après, il n’y aura plus rien." },
      { qui: auHasard(r), txt: `<span class="mot r-${tirage.deux.rarete}">${tirage.deux.mot}</span>…` +
          (tirage.deux.rarete !== "commune" ? `<span class="badge r-${tirage.deux.rarete}">${RARETES[tirage.deux.rarete].label}</span>` : ""), rarete: tirage.deux.rarete },
      { qui: auHasard(r), txt: `Seulement ${neant}.${badgeNeant}`, rarete: ORDRE[rgNeant], neant: true },
      { claquements: true },
    ];
    indexEtape = 0;
    $("btn-rejouer").textContent = partant === TOUS ? "Encore un au revoir général" : `Encore un au revoir à ${partant}`;
    montrer("ecran-ceremonie");
    $("btn-suivant").focus({ preventScroll: true });
    plusTard(() => { const [x, y] = centreDe($("cible")); eclat(x, y, ["#15131f", "#ff3d7f"], 25, 6); }, 300);
    suivant();
  }

  function suivant() {
    const e = etapes[indexEtape++];
    if (!e) return;
    if (e.claquements) { demarrerClaquements(); return; }
    if (e.partie) ajouterRubrique(e.partie, e.rubrique);
    const div = document.createElement("div");
    div.className = "ligne";
    div.dataset.frere = FRERES.indexOf(e.qui);
    div.innerHTML = `<span class="qui">${e.qui}</span><span class="dit">${e.txt}</span>`;
    $("lignes").appendChild(div);
    defiler(div);
    if (e.neant) $("trou-noir").classList.add("ouvert");
    if (e.rarete && e.rarete !== "commune") plusTard(() => effetRarete(div, e.rarete), 350);
  }

  function ajouterRubrique(partie, rubrique) {
    const d = document.createElement("div");
    d.className = "entete-partie";
    d.innerHTML = `<h2 class="titre-partie">${partie}</h2>` + (rubrique ? `<p class="rubrique">${rubrique}</p>` : "");
    $("lignes").appendChild(d);
  }

  function demarrerClaquements() {
    ajouterRubrique(`<span class="num">4.</span>Les claquements`, "Chacun claque des doigts à son tour. Appuyez sur le disque pour claquer.");
    indexClaquement = 0;
    $("btn-suivant").classList.add("cache");
    $("zone-claquement").classList.remove("cache");
    if (tirage.rafale) { toast("✨ Rafale légendaire ✨"); flash("#ffd35a"); confettis(120); secouer(true); }
    majClaquement();
    $("btn-claquer").focus({ preventScroll: true });
    defiler($("zone-claquement"));
  }
  function majClaquement() {
    const reste = tirage.claquements.length - indexClaquement;
    const qui = tirage.claquements[indexClaquement];
    $("tour-claquement").innerHTML = `Au tour de <span class="nom" data-frere="${FRERES.indexOf(qui)}">${qui}</span>`;
    $("reste-claquement").textContent = reste > 1 ? `Encore ${reste} claquements` : "Dernier claquement";
  }
  function claquer() {
    claquerSon();
    const b = $("btn-claquer"); b.classList.remove("boum"); void b.offsetWidth; b.classList.add("boum");
    const [x, y] = centreDe(b);
    eclat(x, y, ["#15131f", "#ff3d7f", "#4a5cff"], 28, 8);
    secouer(false);
    const o = document.createElement("div");
    o.className = "onomatopee"; o.textContent = auHasard(ONOMATOPEES);
    o.style.left = x - 70 + (Math.random() * 120 - 60) + "px"; o.style.top = y - 130 + (Math.random() * 40 - 20) + "px";
    o.style.setProperty("--r", (Math.random() * 30 - 15) + "deg");
    document.body.appendChild(o); setTimeout(() => o.remove(), 900);
    indexClaquement++;
    if (indexClaquement >= tirage.claquements.length) { $("zone-claquement").classList.add("cache"); plusTard(aspirer, 500); }
    else majClaquement();
  }

  // Tout est aspiré dans le néant, puis : au revoir.
  function aspirer() {
    $("trou-noir").classList.add("ouvert", "vorace");
    const cx = innerWidth / 2, cy = innerHeight / 2;
    document.querySelectorAll("#lignes > *, #pointage, #ecran-ceremonie > .titre-partie, #rubrique-pointage").forEach((el, i) => {
      const [x, y] = centreDe(el);
      el.style.setProperty("--dx", cx - x + "px"); el.style.setProperty("--dy", cy - y + "px");
      el.style.animationDelay = i * 60 + "ms";
      el.classList.add("aspiree");
    });
    plusTard(fin, 1900);
  }

  function fin() {
    $("trou-noir").classList.remove("ouvert", "vorace");
    const col = lireCollection();
    const nouvelles = [];
    const ajoute = (cle, item) => { if (!col.has(cle)) { col.add(cle); nouvelles.push(item); } };
    tirage.toutes.forEach((t) => ajoute("toute:" + t.mot, t));
    ajoute("deux:" + tirage.deux.mot, tirage.deux);
    ajoute("nom:" + tirage.nom.mot, tirage.nom);
    tirage.adjectifs.forEach((a) => ajoute("adj:" + a.mot, a));
    if (tirage.rafale) ajoute("special:rafale", { mot: "Rafale de 12 claquements", rarete: "legendaire" });
    sauverCollection(col);

    nouvelles.sort((a, b) => ORDRE.indexOf(a.rarete) - ORDRE.indexOf(b.rarete));
    $("decouvertes").innerHTML = nouvelles.length
      ? `<p class="decouvertes-titre">${nouvelles.length > 1 ? "Nouvelles cartes" : "Nouvelle carte"}</p>` +
        nouvelles.map((n, i) => `<span class="carte retournee r-${n.rarete}" style="animation-delay:${i * 150}ms">${typo(n.mot)}</span>`).join("")
      : `<p class="petit">Aucune nouvelle carte. Le néant, encore.</p>`;
    const ar = $("au-revoir"); ar.classList.remove("visible");
    $("apres").classList.add("cache");
    montrer("ecran-fin");
    plusTard(() => ar.classList.add("visible"), 400);
    plusTard(() => {
      $("apres").classList.remove("cache");
      $("btn-rejouer").focus({ preventScroll: true });
      const meilleure = rangMax(nouvelles);
      if (meilleure >= 2) plusTard(() => effetRarete($("decouvertes"), ORDRE[meilleure]), nouvelles.length * 150);
    }, 3200);
    majCompteur();
  }

  function texteAuRevoir() {
    const t = tirage;
    const neant = [elision(t.nom.mot), ...t.adjectifs.map((a) => a.mot)].join(" ");
    return typo(`${t.partant === TOUS ? "👉👈" : "👉"} ${nomCible(t.partant)}\n` +
      t.restants.map(() => (t.partant === TOUS ? "Et je vous dis…" : "Et je te dis…")).join(" ") + "\n" +
      t.toutes.map((x) => `En toute ${x.mot}.`).join(" ") +
      `\nÇa sera très rapide.\nAprès, il n'y aura plus rien.\n${t.deux.mot}…\nSeulement ${neant}.\n` +
      "🫰".repeat(t.claquements.length) + "\n\nau revoir.");
  }
  async function partager() {
    const txt = texteAuRevoir();
    try {
      if (navigator.share) await navigator.share({ text: txt });
      else { await navigator.clipboard.writeText(txt); toast("Texte copié"); }
    } catch (e) { if (e.name !== "AbortError") toast("Partage bloqué. Autorisez le presse-papiers."); }
  }

  const INCONNUE = `<span class="carte inconnue" aria-hidden="true">???</span>`;
  function afficherCollection() {
    const col = lireCollection(), total = totalCartes();
    $("progression").innerHTML = `${cartes(col.size)} ${col.size > 1 ? "découvertes" : "découverte"} sur ${total}<div class="barre"><div style="width:0"></div></div>`;
    let html = "";
    for (const c of CATEGORIES) {
      html += `<div class="categorie"><h3>${c.titre}</h3><div class="cartes">`;
      for (const r of ORDRE) for (const mot of c.table[r]) {
        html += col.has(`${c.id}:${mot}`) ? `<span class="carte r-${r}">${typo(mot)}</span>` : INCONNUE;
      }
      html += "</div></div>";
    }
    html += `<div class="categorie"><h3>Spécial</h3><div class="cartes">` +
      (col.has("special:rafale") ? `<span class="carte r-legendaire">Rafale de 12 claquements</span>` : INCONNUE) +
      "</div></div>";
    $("grille-collection").innerHTML = html;
    montrer("ecran-collection");
    $("titre-collection").focus({ preventScroll: true });
    setTimeout(() => { $("progression").querySelector(".barre div").style.width = (100 * col.size / total) + "%"; }, 100);
  }
  const majCompteur = () => { $("compteur-collection").textContent = `${cartes(lireCollection().size)} sur ${totalCartes()}`; };

  // ---------- Initialisation ----------
  let dernierBouton;   // pour rendre le focus au bouton d'où l'on est parti
  const accueil = () => {
    $("trou-noir").classList.remove("ouvert", "vorace");
    montrer("ecran-accueil");
    if (dernierBouton) dernierBouton.focus({ preventScroll: true });
    document.querySelectorAll(".btn.frere").forEach((b) => { b.style.animation = "none"; void b.offsetWidth; b.style.animation = ""; });
  };
  // L'adresse suit l'écran : le bouton retour du téléphone ramène à l'accueil au lieu de quitter le site.
  const aller = (ancre) => history.pushState({ interne: true }, "", ancre);
  const viderAncre = () => history.replaceState(null, "", location.href.split("#")[0]);
  const retourAccueil = () => { if (history.state && history.state.interne) history.back(); else { viderAncre(); suivreAdresse(); } };
  function suivreAdresse() {
    annulerMinuteries();
    if (location.hash === "#collection") { afficherCollection(); return; }
    if (location.hash) viderAncre();   // une cérémonie ne se reprend pas en cours de route
    accueil();
  }
  addEventListener("popstate", suivreAdresse);

  [...FRERES, TOUS].forEach((f) => {
    const b = document.createElement("button");
    b.className = "btn frere"; b.innerHTML = `<span class="pastille" aria-hidden="true"></span>${f === TOUS ? "Tout le monde" : f}`;
    if (f !== TOUS) b.dataset.frere = FRERES.indexOf(f); else b.classList.add("tous");
    b.onclick = () => { const [x, y] = centreDe(b); eclat(x, y, ["#15131f", "#ff3d7f", "#4a5cff"], 30, 7); dernierBouton = b;
      annulerMinuteries(); plusTard(() => { aller("#ceremonie"); lancer(f); }, 250); };
    $("choix-freres").appendChild(b);
  });
  $("btn-suivant").onclick = suivant;
  $("btn-claquer").onclick = claquer;
  $("btn-rejouer").onclick = () => lancer(tirage.partant);
  $("btn-partager").onclick = partager;
  $("btn-accueil").onclick = retourAccueil;
  $("btn-collection").onclick = () => { annulerMinuteries(); dernierBouton = $("btn-collection"); aller("#collection"); afficherCollection(); };
  $("btn-retour-collection").onclick = retourAccueil;
  majCompteur();
  if (location.hash) suivreAdresse();
})();
