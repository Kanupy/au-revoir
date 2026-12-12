(() => {
  const $ = (id) => document.getElementById(id);
  const ORDRE = ["commune", "rare", "epique", "legendaire"];
  const CLE = "aurevoir-collection-v1";
  const TOUS = "TOUS";
  const COULEURS = { commune: ["#ffffff", "#d9d4ff"], rare: ["#6fd0ff", "#00c2ff", "#ffffff"],
    epique: ["#d6a8ff", "#9d4dff", "#ff3d9a", "#ffffff"], legendaire: ["#ffd35a", "#ffb300", "#ff6a00", "#ff3d9a", "#ffffff"] };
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
  const tirerDistincts = (table, n) => {
    const res = [], pris = new Set();
    while (res.length < n) { const x = tirerDans(table); if (!pris.has(x.mot)) { pris.add(x.mot); res.push(x); } }
    return res;
  };
  const melanger = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rangMax = (items) => items.reduce((m, x) => Math.max(m, ORDRE.indexOf(x.rarete)), 0);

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

  // ---------- Effets graphiques ----------
  const fx = $("fx"), ctx = fx.getContext("2d");
  const ciel = $("ciel"), cctx = ciel.getContext("2d");
  let L = 0, H = 0, dpr = 1, particules = [], etoiles = [], filantes = [];
  function redim() {
    dpr = Math.min(window.devicePixelRatio || 1, 2); L = innerWidth; H = innerHeight;
    for (const [c, x] of [[fx, ctx], [ciel, cctx]]) { c.width = L * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
    etoiles = Array.from({ length: Math.round(L * H / 4000) }, () => ({
      x: Math.random() * L, y: Math.random() * H, r: Math.random() * 1.4 + .3, p: Math.random() * 6.28, v: Math.random() * .15 + .02 }));
  }
  addEventListener("resize", redim); redim();

  function eclat(x, y, couleurs, n = 30, vitesse = 6) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, v = Math.random() * vitesse + 1;
      particules.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .12, vie: 1, dv: Math.random() * .02 + .015,
        c: auHasard(couleurs), t: Math.random() * 3 + 1.5, forme: Math.random() < .3 ? "etoile" : "rond" });
    }
  }
  function confettis(n = 150) {
    for (let i = 0; i < n; i++) {
      particules.push({ x: Math.random() * L, y: -20 - Math.random() * H * .5, vx: Math.random() * 2 - 1, vy: Math.random() * 3 + 2,
        g: .03, vie: 1, dv: .004, c: auHasard(COULEURS.legendaire.concat(["#00c2ff", "#22d39a", "#9d4dff"])),
        t: Math.random() * 6 + 4, forme: "confetti", rot: Math.random() * 6, vr: Math.random() * .3 - .15 });
    }
  }
  const centreDe = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const flash = (couleur = "#fff") => { const f = $("flash"); f.style.background = couleur; f.classList.remove("go"); void f.offsetWidth; f.classList.add("go"); };
  const secouer = (fort) => { const b = document.body, c = fort ? "secoue-fort" : "secoue"; b.classList.remove("secoue", "secoue-fort"); void b.offsetWidth; b.classList.add(c); };

  function dessinerEtoile(c, x, y, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath(); c.fill();
  }

  let aspiration = 0;  // > 0 : les étoiles tombent dans le trou noir
  function boucle(t) {
    // Ciel étoilé
    cctx.clearRect(0, 0, L, H);
    const cx = L / 2, cy = H / 2;
    for (const e of etoiles) {
      if (aspiration > 0) {
        const dx = cx - e.x, dy = cy - e.y, d = Math.hypot(dx, dy) || 1;
        e.x += dx / d * aspiration * (2 + 200 / d) + dy / d * aspiration * 1.5;
        e.y += dy / d * aspiration * (2 + 200 / d) - dx / d * aspiration * 1.5;
        if (d < 15) { e.x = Math.random() < .5 ? 0 : L; e.y = Math.random() * H; }
      } else { e.y -= e.v; if (e.y < 0) e.y = H; }
      cctx.globalAlpha = .35 + .65 * Math.abs(Math.sin(t / 900 + e.p));
      cctx.fillStyle = "#fff"; cctx.beginPath(); cctx.arc(e.x, e.y, e.r, 0, 6.28); cctx.fill();
    }
    if (Math.random() < .006) filantes.push({ x: Math.random() * L, y: Math.random() * H * .5, vx: 9 + Math.random() * 6, vy: 4 + Math.random() * 3, vie: 1 });
    filantes = filantes.filter((f) => (f.vie -= .02) > 0);
    for (const f of filantes) {
      f.x += f.vx; f.y += f.vy;
      const gr = cctx.createLinearGradient(f.x, f.y, f.x - f.vx * 8, f.y - f.vy * 8);
      gr.addColorStop(0, `rgba(255,255,255,${f.vie})`); gr.addColorStop(1, "rgba(255,255,255,0)");
      cctx.globalAlpha = 1; cctx.strokeStyle = gr; cctx.lineWidth = 2;
      cctx.beginPath(); cctx.moveTo(f.x, f.y); cctx.lineTo(f.x - f.vx * 8, f.y - f.vy * 8); cctx.stroke();
    }
    cctx.globalAlpha = 1;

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
    requestAnimationFrame(boucle);
  }
  requestAnimationFrame(boucle);

  function effetRarete(el, rarete) {
    const [x, y] = centreDe(el);
    if (rarete === "rare") eclat(x, y, COULEURS.rare, 35, 6);
    if (rarete === "epique") { eclat(x, y, COULEURS.epique, 70, 9); secouer(false); }
    if (rarete === "legendaire") { flash("#ffd35a"); eclat(x, y, COULEURS.legendaire, 120, 13); confettis(160); secouer(true); toast("✨ LÉGENDAIRE ✨"); }
  }

  // ---------- Tirage d'un au revoir ----------
  const elision = (nom) => (/^[aeiouyéèêâîôûœh]/i.test(nom) ? "l'" + nom : "le " + nom);

  function tirerAuRevoir(partant) {
    const restants = melanger(partant === TOUS ? FRERES : FRERES.filter((f) => f !== partant));
    const nbToute = Math.max(restants.length, tiragePondere(ECHANGES_TOUTE).n);
    const toutes = tirerDistincts(EN_TOUTE, nbToute);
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
    return { partant, restants, toutes, nom, adjectifs, claquements, rafale };
  }

  // ---------- Écrans ----------
  const montrer = (id) => { document.querySelectorAll(".ecran").forEach((e) => e.classList.remove("actif")); $(id).classList.add("actif"); window.scrollTo(0, 0); };
  const toast = (txt) => { const t = $("toast"); t.textContent = txt; t.classList.add("cache"); void t.offsetWidth; t.classList.remove("cache"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add("cache"), 2200); };

  const motHTML = ({ mot, rarete }, badge = true) =>
    `<span class="mot r-${rarete}">${mot}</span>` +
    (badge && rarete !== "commune" ? `<span class="badge r-${rarete}">${RARETES[rarete].label}</span>` : "");

  let tirage, etapes, indexEtape, indexClaquement;

  function lancer(partant) {
    tirage = tirerAuRevoir(partant);
    $("trou-noir").classList.remove("ouvert", "vorace");
    aspiration = 0;
    $("cible").textContent = nomCible(partant);
    document.querySelector("#pointage .doigt").textContent = partant === TOUS ? "👉👈" : "👉";
    $("pointage").classList.toggle("tous", partant === TOUS);
    $("lignes").innerHTML = "";
    $("zone-claquement").classList.add("cache");
    $("btn-suivant").classList.remove("cache");
    const r = tirage.restants, qui = (i) => r[i % r.length];
    const neant = elision(tirage.nom.mot).replace(tirage.nom.mot, motHTML(tirage.nom, false)) +
      tirage.adjectifs.map((a) => " " + motHTML(a, false)).join("");
    const rgNeant = rangMax([tirage.nom, ...tirage.adjectifs]);
    const badgeNeant = rgNeant > 0 ? `<span class="badge r-${ORDRE[rgNeant]}">${RARETES[ORDRE[rgNeant]].label}</span>` : "";
    const debut = Math.floor(Math.random() * r.length);
    etapes = [
      ...r.map((f) => ({ qui: f, txt: partant === TOUS ? "Et je vous dis…" : "Et je te dis…" })),
      // Les frères se répondent, chacun son tour
      ...tirage.toutes.map((t, i) => ({ qui: qui(debut + i), txt: `En toute ${motHTML(t)}.`, rarete: t.rarete })),
      { qui: auHasard(r), txt: "Ça sera très rapide." },
      { qui: auHasard(r), txt: "Après, il n'y aura plus rien." },
      { qui: auHasard(r), txt: `Seulement ${neant}.${badgeNeant}`, rarete: ORDRE[rgNeant], neant: true },
      { claquements: true },
    ];
    indexEtape = 0;
    montrer("ecran-ceremonie");
    setTimeout(() => { const [x, y] = centreDe($("cible")); eclat(x, y, ["#ffd35a", "#ff3d9a", "#fff"], 40, 7); }, 300);
    suivant();
  }

  function suivant() {
    const e = etapes[indexEtape++];
    if (!e) return;
    if (e.claquements) { demarrerClaquements(); return; }
    const div = document.createElement("div");
    const cote = tirage.restants.indexOf(e.qui);
    div.className = "ligne " + (tirage.restants.length === 3 ? ["gauche", "centre", "droite"][cote] : cote === 0 ? "gauche" : "droite");
    div.innerHTML = `<span class="qui">${e.qui}</span>${e.txt}`;
    $("lignes").appendChild(div);
    div.scrollIntoView({ behavior: "smooth", block: "end" });
    if (e.neant) $("trou-noir").classList.add("ouvert");
    if (e.rarete && e.rarete !== "commune") setTimeout(() => effetRarete(div, e.rarete), 350);
  }

  function demarrerClaquements() {
    indexClaquement = 0;
    $("btn-suivant").classList.add("cache");
    $("zone-claquement").classList.remove("cache");
    if (tirage.rafale) { toast("✨ RAFALE LÉGENDAIRE ✨"); flash("#ffd35a"); confettis(120); secouer(true); }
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
    const [x, y] = centreDe(b);
    eclat(x, y, ["#ffd35a", "#fff", "#ff6a00", "#ff3d9a"], 28, 8);
    secouer(false);
    const o = document.createElement("div");
    o.className = "onomatopee"; o.textContent = auHasard(ONOMATOPEES);
    o.style.left = x - 70 + (Math.random() * 120 - 60) + "px"; o.style.top = y - 130 + (Math.random() * 40 - 20) + "px";
    o.style.setProperty("--r", (Math.random() * 30 - 15) + "deg");
    document.body.appendChild(o); setTimeout(() => o.remove(), 900);
    indexClaquement++;
    if (indexClaquement >= tirage.claquements.length) { $("zone-claquement").classList.add("cache"); setTimeout(aspirer, 500); }
    else majClaquement();
  }

  // Tout est aspiré dans le néant, puis : au revoir.
  function aspirer() {
    $("trou-noir").classList.add("ouvert", "vorace");
    aspiration = 1;
    const cx = innerWidth / 2, cy = innerHeight / 2;
    document.querySelectorAll("#lignes .ligne, #pointage").forEach((el, i) => {
      const [x, y] = centreDe(el);
      el.style.setProperty("--dx", cx - x + "px"); el.style.setProperty("--dy", cy - y + "px");
      el.style.animationDelay = i * 60 + "ms";
      el.classList.add("aspiree");
    });
    setTimeout(fin, 1900);
  }

  function fin() {
    aspiration = 0; redim();
    $("trou-noir").classList.remove("ouvert", "vorace");
    $("pointage").classList.remove("aspiree"); $("pointage").style.animationDelay = "";
    const col = lireCollection();
    const nouvelles = [];
    const ajoute = (cle, item) => { if (!col.has(cle)) { col.add(cle); nouvelles.push(item); } };
    tirage.toutes.forEach((t) => ajoute("toute:" + t.mot, t));
    ajoute("nom:" + tirage.nom.mot, tirage.nom);
    tirage.adjectifs.forEach((a) => ajoute("adj:" + a.mot, a));
    if (tirage.rafale) ajoute("special:rafale", { mot: "Rafale de 12 claquements", rarete: "legendaire" });
    sauverCollection(col);

    nouvelles.sort((a, b) => ORDRE.indexOf(a.rarete) - ORDRE.indexOf(b.rarete));
    $("decouvertes").innerHTML = nouvelles.length
      ? `<p class="decouvertes-titre">${nouvelles.length > 1 ? "Nouvelles cartes" : "Nouvelle carte"}</p>` +
        nouvelles.map((n, i) => `<span class="carte retournee r-${n.rarete}" style="animation-delay:${i * 150}ms">${n.mot}</span>`).join("")
      : `<p class="petit">Aucune nouvelle carte. Le néant, encore.</p>`;
    const ar = $("au-revoir"); ar.classList.remove("visible");
    $("apres").classList.add("cache");
    montrer("ecran-fin");
    setTimeout(() => ar.classList.add("visible"), 400);
    setTimeout(() => {
      $("apres").classList.remove("cache");
      const meilleure = rangMax(nouvelles);
      if (meilleure >= 2) setTimeout(() => effetRarete($("decouvertes"), ORDRE[meilleure]), nouvelles.length * 150);
    }, 3200);
    majCompteur();
  }

  function texteAuRevoir() {
    const t = tirage;
    const neant = [elision(t.nom.mot), ...t.adjectifs.map((a) => a.mot)].join(" ");
    return `${t.partant === TOUS ? "👉👈" : "👉"} ${nomCible(t.partant)}\n` +
      t.restants.map(() => (t.partant === TOUS ? "Et je vous dis…" : "Et je te dis…")).join(" ") + "\n" +
      t.toutes.map((x) => `En toute ${x.mot}.`).join(" ") +
      `\nÇa sera très rapide.\nAprès, il n'y aura plus rien.\nSeulement ${neant}.\n` +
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
    const col = lireCollection(), total = totalCartes();
    $("progression").innerHTML = `${col.size} / ${total} cartes découvertes<div class="barre"><div style="width:0"></div></div>`;
    let html = "";
    for (const c of CATEGORIES) {
      html += `<div class="categorie"><h3>${c.titre}</h3><div class="cartes">`;
      for (const r of ORDRE) for (const mot of c.table[r]) {
        html += col.has(`${c.id}:${mot}`) ? `<span class="carte r-${r}">${mot}</span>` : `<span class="carte inconnue">???</span>`;
      }
      html += "</div></div>";
    }
    html += `<div class="categorie"><h3>Spécial</h3><div class="cartes">` +
      (col.has("special:rafale") ? `<span class="carte r-legendaire">Rafale de 12 claquements</span>` : `<span class="carte inconnue">???</span>`) +
      "</div></div>";
    $("grille-collection").innerHTML = html;
    montrer("ecran-collection");
    setTimeout(() => { $("progression").querySelector(".barre div").style.width = (100 * col.size / total) + "%"; }, 100);
  }
  const majCompteur = () => { $("compteur-collection").textContent = `(${lireCollection().size}/${totalCartes()})`; };

  // ---------- Initialisation ----------
  const accueil = () => {
    montrer("ecran-accueil");
    document.querySelectorAll(".btn.frere").forEach((b) => { b.style.animation = "none"; void b.offsetWidth; b.style.animation = ""; });
  };
  [...FRERES, TOUS].forEach((f) => {
    const b = document.createElement("button");
    b.className = "btn frere"; b.textContent = f === TOUS ? "Tout le monde 🌌" : f;
    b.onclick = () => { const [x, y] = centreDe(b); eclat(x, y, ["#fff", "#ffd35a", "#ff3d9a", "#00c2ff"], 40, 8); setTimeout(() => lancer(f), 250); };
    $("choix-freres").appendChild(b);
  });
  $("btn-suivant").onclick = suivant;
  $("btn-claquer").onclick = claquer;
  $("btn-rejouer").onclick = () => lancer(tirage.partant);
  $("btn-partager").onclick = partager;
  $("btn-accueil").onclick = accueil;
  $("btn-collection").onclick = afficherCollection;
  $("btn-retour-collection").onclick = accueil;
  majCompteur();
})();
