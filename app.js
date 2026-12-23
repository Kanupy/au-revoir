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
  const tirerDans = (table) => {
    const rarete = tiragePondere(ORDRE.filter((k) => table[k].length).map((k) => ({ k, poids: RARETES[k].poids }))).k;
    return { mot: auHasard(table[rarete]), rarete };
  };
  // Une partie des tirages se fait seulement parmi les cartes qui manquent à la collection
  const tirerCarte = (cat, col) => {
    const manquantes = Object.fromEntries(ORDRE.map((k) => [k, cat.table[k].filter((mot) => !col.has(`${cat.id}:${mot}`))]));
    const aide = Math.random() < CHANCE_MANQUANTE && ORDRE.some((k) => manquantes[k].length);
    return tirerDans(aide ? manquantes : cat.table);
  };
  const tirerDistincts = (cat, col, n) => {
    const res = [], pris = new Set();
    while (res.length < n) { const x = tirerCarte(cat, col); if (!pris.has(x.mot)) { pris.add(x.mot); res.push(x); } }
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
  // On secoue <main> et pas <body> : sinon les éléments fixes se décalent et la page saute sur téléphone
  const secouer = (fort) => { if (calme.matches) return; const b = document.querySelector("main"), c = fort ? "secoue-fort" : "secoue"; b.classList.remove("secoue", "secoue-fort"); void b.offsetWidth; b.classList.add(c); };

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

  // Les trois frères sont toujours là, et celui qui part participe comme les autres.
  function tirerAuRevoir(partant) {
    const [toute, deux, nom, adj] = CATEGORIES, col = lireCollection();
    const restants = melanger(FRERES.filter((f) => f !== partant));
    const ordre = partant === TOUS ? restants : [...restants, partant];   // celui qui part répond en dernier
    const claquements = [];
    const rafale = Math.random() < (col.has("special:rafale") ? RAFALE_PROBA : RAFALE_PROBA_MANQUANTE);
    if (rafale) {
      for (let i = 0; i < RAFALE_TOTAL; i++) claquements.push(ordre[i % ordre.length]);
    } else {
      const comptes = ordre.map((f) => ({ f, n: tiragePondere(CLAQUEMENTS).n }));
      while (comptes.some((c) => c.n > 0)) for (const c of comptes) if (c.n > 0) { claquements.push(c.f); c.n--; }
    }
    return { partant, ordre, claquements, rafale,
      toutes: tirerDistincts(toute, col, Math.max(ordre.length, tiragePondere(ECHANGES_TOUTE).n)),
      deux: tirerCarte(deux, col), nom: tirerCarte(nom, col),
      adjectifs: tirerDistincts(adj, col, tiragePondere(NB_ADJECTIFS).n),
      annonceurs: melanger(FRERES), dernier: auHasard(FRERES) };
  }

  // ---------- Écrans ----------
  // Le fond prend une teinte de la couleur du frère qui a la parole (même ordre que FRERES)
  const BRUME = "#e7e5ef", TEINTES = ["#ebcadd", "#cecff2", "#ebd6ce"];
  const couleurFond = (c) => { document.body.style.backgroundColor = c; document.querySelector('meta[name="theme-color"]').content = c; };
  const montrer = (id) => { document.querySelectorAll(".ecran").forEach((e) => e.classList.remove("actif")); $(id).classList.add("actif"); window.scrollTo(0, 0);
    couleurFond(id === "ecran-fin" ? "#000000" : BRUME); };
  const toast = (txt) => { const t = $("toast"); t.textContent = txt; t.classList.add("cache"); void t.offsetWidth; t.classList.remove("cache"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add("cache"), 2200); };

  const motHTML = ({ mot, rarete }) => `<span class="mot r-${rarete}">${typo(mot)}</span>`;
  const finir = (html, ponctuation) => `<span class="insecable">${html}${ponctuation}</span>`;   // le point ne part pas seul à la ligne
  const jeDis = (f) => (f === tirage.partant || tirage.partant === TOUS ? "Et je vous dis…" : "Et je te dis…");

  let tirage, etapes, indexEtape, indexClaquement, dernierAppui;

  // Le néant : un disque qui grossit à chaque phrase, sert aux claquements, puis avale tout. 0 = absent, 1 = taille du bouton.
  const grossirNeant = (taille) => { const n = $("neant"); n.classList.remove("vorace"); n.style.setProperty("--taille", taille); };
  const nettoyer = () => {
    annulerMinuteries();
    grossirNeant(0);
    document.querySelectorAll(".epave, .onomatopee").forEach((el) => el.remove());
  };

  function lancer(partant) {
    nettoyer();
    tirage = tirerAuRevoir(partant);
    const tous = partant === TOUS, { ordre, annonceurs: an } = tirage;
    const motsNeant = [elision(tirage.nom.mot).replace(tirage.nom.mot, () => motHTML(tirage.nom)), ...tirage.adjectifs.map(motHTML)];
    const neant = [...motsNeant.slice(0, -1), finir(motsNeant[motsNeant.length - 1], ".")].join(" ");
    etapes = [
      { titre: "1. La désignation", rubrique: tous ? "Tous se pointent du doigt, en même temps." : `Les autres pointent ${partant} du doigt.`,
        cible: true, qui: tous ? null : partant, txt: tous ? "Tout le monde" : partant },
      ...ordre.map((f) => ({ titre: "2. Les politesses", rubrique: "Chacun le dit, y compris celui qui s’en va.", qui: f, txt: jeDis(f) })),
      // Les frères se répondent, chacun son tour
      ...tirage.toutes.map((t, i) => ({ titre: "2. Les politesses", rubrique: "On se renvoie la politesse.",
        qui: ordre[i % ordre.length], txt: `En toute ${finir(motHTML(t), ".")}`, rarete: t.rarete })),
      ...[
        { txt: "Ça sera très rapide." },
        { txt: "Après, il n’y aura plus rien." },
        { txt: `${motHTML(tirage.deux)}…`, rarete: tirage.deux.rarete },
        { txt: `Seulement ${neant}`, rarete: ORDRE[rangMax([tirage.nom, ...tirage.adjectifs])] },
      ].map((e, i) => ({ titre: "3. L’annonce", rubrique: "Sur un ton grave.", qui: an[i % an.length], ...e })),
    ];
    if (tous) etapes[1].rubrique = etapes[2].rubrique = etapes[3].rubrique = "Chacun le dit une fois.";
    indexEtape = 0;
    dernierAppui = 0;
    $("btn-rejouer").textContent = tous ? "Encore un au revoir général" : `Encore un au revoir à ${partant}`;
    $("btn-claquer").classList.add("cache");
    $("btn-suivant").classList.remove("cache");
    $("consigne").textContent = "Touchez l’écran pour continuer";
    montrer("ecran-ceremonie");
    $("btn-suivant").focus({ preventScroll: true });
    suivant();
    plusTard(() => { const [x, y] = centreDe($("scene").querySelector(".phrase")); eclat(x, y, ["#15131f", "#ff3d7f"], 25, 6); }, 300);
  }

  // Remplace ce qui est affiché, dans la couleur du frère concerné
  function mettreEnScene(qui, html, titre, rubrique) {
    const s = $("scene"), rang = FRERES.indexOf(qui);
    $("titre-partie").textContent = titre;
    $("rubrique").textContent = rubrique;
    s.dataset.frere = rang;
    s.innerHTML = html;
    couleurFond(TEINTES[rang] || BRUME);
    ajusterPhrase();
  }
  // La phrase est écrite aussi grand que l'écran le permet
  function ajusterPhrase() {
    const s = $("scene"), p = s.querySelector(".phrase");
    if (!p) return;
    let taille = Math.min(innerWidth * .19, innerHeight * .16, 128);
    do { p.style.fontSize = taille + "px"; taille -= 2; } while (taille > 18 && (p.scrollWidth > p.clientWidth || s.scrollHeight > s.clientHeight));
  }
  addEventListener("resize", ajusterPhrase);
  if (document.fonts) {   // charger l'italique d'avance, et recalculer si une police arrive en retard
    document.fonts.load("italic 600 1em Jost").catch(() => {});
    document.fonts.addEventListener("loadingdone", ajusterPhrase);
  }

  function suivant() {
    if (Date.now() - dernierAppui < 300) return;   // un double appui ne doit pas faire sauter une phrase
    dernierAppui = Date.now();
    const e = etapes[indexEtape++];
    if (!e) { demarrerClaquements(); return; }
    const tete = e.cible
      ? `<p class="doigt" aria-hidden="true">${tirage.partant === TOUS ? "👉👈" : "👉"}</p>`
      : `<p class="qui"><span class="pastille" aria-hidden="true"></span>${e.qui}</p>`;
    const rare = e.rarete && e.rarete !== "commune";
    mettreEnScene(e.qui, tete + `<p class="phrase">${e.txt}</p>` +
      (rare ? `<p class="badge r-${e.rarete}">${RARETES[e.rarete].label}</p>` : ""), e.titre, e.rubrique);
    grossirNeant(.08 + .52 * indexEtape / etapes.length);
    if (rare) plusTard(() => effetRarete($("scene").querySelector(".phrase"), e.rarete), 250);
  }

  function demarrerClaquements() {
    indexClaquement = 0;
    grossirNeant(1);
    $("btn-suivant").classList.add("cache");
    $("btn-claquer").classList.remove("cache");
    if (tirage.rafale) { toast("✨ Rafale légendaire ✨"); flash("#ffd35a"); confettis(120); secouer(true); }
    majClaquement();
    $("btn-claquer").focus({ preventScroll: true });
  }
  function majClaquement() {
    const reste = tirage.claquements.length - indexClaquement;
    const qui = tirage.claquements[indexClaquement];
    mettreEnScene(qui, `<p class="qui">Au tour de</p><p class="phrase nom">${qui}</p>`, "4. Les claquements", "Claquez des doigts et touchez le disque.");
    $("consigne").textContent = reste > 1 ? `Encore ${reste} claquements` : "Dernier claquement";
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
    if (indexClaquement >= tirage.claquements.length) {
      b.classList.add("cache"); $("consigne").textContent = ""; $("scene").innerHTML = "";
      $("titre-partie").textContent = $("rubrique").textContent = "";
      plusTard(aspirer, 500);
    } else majClaquement();
  }

  // Tout ce qui a été dit réapparaît et tombe dans le néant, puis : au revoir.
  function aspirer() {
    const [cx, cy] = centreDe($("neant"));
    const dits = etapes.map((e) => e.txt.replace(/<[^>]+>/g, ""));
    dits.forEach((txt, i) => {
      const el = document.createElement("p");
      el.className = "epave"; el.setAttribute("aria-hidden", "true"); el.textContent = txt;
      document.body.appendChild(el);
      const x = Math.random() * Math.max(0, innerWidth - el.offsetWidth - 24) + 12;
      const y = innerHeight * (.04 + .55 * i / dits.length);
      el.style.left = x + "px"; el.style.top = y + "px";
      el.style.setProperty("--dx", cx - x - el.offsetWidth / 2 + "px"); el.style.setProperty("--dy", cy - y - el.offsetHeight / 2 + "px");
      el.style.animationDelay = (dits.length - i) * 45 + "ms";
    });
    plusTard(() => $("neant").classList.add("vorace"), 700);
    plusTard(fin, 2300);
  }

  function fin() {
    const col = lireCollection();
    const nouvelles = [];
    const ajoute = (cle, item) => { if (!col.has(cle)) { col.add(cle); nouvelles.push(item); } };
    tirage.toutes.forEach((t) => ajoute("toute:" + t.mot, t));
    ajoute("deux:" + tirage.deux.mot, tirage.deux);
    ajoute("nom:" + tirage.nom.mot, tirage.nom);
    tirage.adjectifs.forEach((a) => ajoute("adj:" + a.mot, a));
    if (tirage.rafale) ajoute("special:rafale", { mot: "Rafale de 12 claquements", rarete: "legendaire" });
    sauverCollection(col);
    majCompteur();

    nouvelles.sort((a, b) => ORDRE.indexOf(a.rarete) - ORDRE.indexOf(b.rarete));
    tirage.nouvelles = nouvelles;
    $("qui-dit").textContent = $("au-revoir").textContent = "";
    $("adieu").classList.remove("cache", "visible");
    $("consigne-fin").classList.remove("cache", "visible");
    $("btn-silence").classList.add("cache");
    $("apres").classList.add("cache");
    montrer("ecran-fin");
    nettoyer();
    plusTard(() => {
      $("qui-dit").textContent = tirage.partant === TOUS ? "Tous ensemble, très sobrement" : `${tirage.dernier}, très sobrement`;
      $("au-revoir").textContent = "au revoir.";
      $("adieu").classList.add("visible");
    }, 500);
    plusTard(() => { $("btn-silence").classList.remove("cache"); $("btn-silence").focus({ preventScroll: true }); }, 1800);
    plusTard(() => $("consigne-fin").classList.add("visible"), 5000);
  }

  function apresLeNeant() {
    annulerMinuteries();
    const { nouvelles } = tirage;
    ["adieu", "consigne-fin", "btn-silence"].forEach((id) => $(id).classList.add("cache"));
    $("decouvertes").innerHTML = nouvelles.length
      ? `<p class="decouvertes-titre">${nouvelles.length > 1 ? "Nouvelles cartes" : "Nouvelle carte"}</p>` +
        nouvelles.map((n, i) => `<span class="carte retournee r-${n.rarete}" style="animation-delay:${i * 150}ms">${typo(n.mot)}</span>`).join("")
      : `<p class="petit">Aucune nouvelle carte. Le néant, encore.</p>`;
    $("apres").classList.remove("cache");
    $("btn-rejouer").focus({ preventScroll: true });
    const meilleure = rangMax(nouvelles);
    if (meilleure >= 2) plusTard(() => effetRarete($("decouvertes"), ORDRE[meilleure]), nouvelles.length * 150);
  }

  function texteAuRevoir() {
    const t = tirage;
    const neant = [elision(t.nom.mot), ...t.adjectifs.map((a) => a.mot)].join(" ");
    return typo(`${t.partant === TOUS ? "👉👈" : "👉"} ${nomCible(t.partant)}\n` +
      t.ordre.map(jeDis).join(" ") + "\n" +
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

  // Une carte inconnue garde la couleur de sa rareté : on sait ce qu'il reste à trouver
  const inconnue = (r) => `<span class="carte inconnue r-${r}"><span aria-hidden="true">???</span><span class="invisible">${RARETES[r].label} à découvrir</span></span>`;
  function afficherCollection() {
    const col = lireCollection(), total = totalCartes();
    $("progression").innerHTML = `${cartes(col.size)} ${col.size > 1 ? "découvertes" : "découverte"} sur ${total}<div class="barre"><div style="width:0"></div></div>`;
    let html = "";
    for (const c of CATEGORIES) {
      html += `<div class="categorie"><h3>${c.titre}</h3><div class="cartes">`;
      for (const r of ORDRE) for (const mot of c.table[r]) {
        html += col.has(`${c.id}:${mot}`) ? `<span class="carte r-${r}">${typo(mot)}</span>` : inconnue(r);
      }
      html += "</div></div>";
    }
    html += `<div class="categorie"><h3>Spécial</h3><div class="cartes">` +
      (col.has("special:rafale") ? `<span class="carte r-legendaire">Rafale de 12 claquements</span>` : inconnue("legendaire")) +
      "</div></div>";
    $("grille-collection").innerHTML = html;
    $("legende").innerHTML = ORDRE.map((r) => {
      const cles = CATEGORIES.flatMap((c) => c.table[r].map((mot) => `${c.id}:${mot}`)).concat(r === "legendaire" ? ["special:rafale"] : []);
      return `<li class="r-${r}">${RARETES[r].label} <b>${cles.filter((k) => col.has(k)).length}/${cles.length}</b></li>`;
    }).join("");
    montrer("ecran-collection");
    $("titre-collection").focus({ preventScroll: true });
    setTimeout(() => { $("progression").querySelector(".barre div").style.width = (100 * col.size / total) + "%"; }, 100);
  }
  const majCompteur = () => { $("compteur-collection").textContent = `${cartes(lireCollection().size)} sur ${totalCartes()}`; };

  // ---------- Initialisation ----------
  let dernierBouton;   // pour rendre le focus au bouton d'où l'on est parti
  const accueil = () => {
    montrer("ecran-accueil");
    if (dernierBouton) dernierBouton.focus({ preventScroll: true });
    document.querySelectorAll(".btn.frere").forEach((b) => { b.style.animation = "none"; void b.offsetWidth; b.style.animation = ""; });
  };
  // L'adresse suit l'écran : le bouton retour du téléphone ramène à l'accueil au lieu de quitter le site.
  const aller = (ancre) => history.pushState({ interne: true }, "", ancre);
  const viderAncre = () => history.replaceState(null, "", location.href.split("#")[0]);
  const retourAccueil = () => { if (history.state && history.state.interne) history.back(); else { viderAncre(); suivreAdresse(); } };
  function suivreAdresse() {
    nettoyer();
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
  $("btn-silence").onclick = apresLeNeant;
  $("btn-partager").onclick = partager;
  // La collection remplace la cérémonie dans l'historique : le retour mène à l'accueil
  $("btn-collection-fin").onclick = () => { annulerMinuteries(); particules = []; history.replaceState(history.state, "", "#collection"); afficherCollection(); };
  $("btn-accueil").onclick = retourAccueil;
  $("btn-collection").onclick = () => { annulerMinuteries(); dernierBouton = $("btn-collection"); aller("#collection"); afficherCollection(); };
  $("btn-retour-collection").onclick = retourAccueil;
  majCompteur();
  if (location.hash) suivreAdresse();
})();
