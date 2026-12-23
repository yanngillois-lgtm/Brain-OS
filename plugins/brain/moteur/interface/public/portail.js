/* Brain OS — le portail des raccourcis : ce qu'ouvrent le « + » et Ctrl + K. Tout l'écran, une recherche en haut, et dessous
   un raccourci par espace. Trois vues au choix, gardées sur cet ordinateur : les ronds de l'accueil (mais tous), des rangées
   de vignettes par univers, ou une vue 3D où les affiches tournent autour de soi (transformations CSS, rien à charger). La recherche trouve un espace, une idée,
   et propose de noter ce qu'on a tapé.
   Ce fichier se charge avant app.js, qui lui passe ses outils (h, icone, aller, garde, la liste des espaces) au démarrage. */
(function () {
  'use strict';
  window.BrainModules = window.BrainModules || [];
  window.BrainModules.push(function (ui) {
    const { h, icone, aller, bulle, garde } = ui;
    const calme = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
    const plat = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const modulo = (a, n) => ((a % n) + n) % n;
    let ouvert = false;

    // Une affiche : la grande icône de l'espace sur le dégradé de son univers, son nom dessous.
    function affiche(x) {
      const sous = x.sous || (x.masque ? `${x.nomAxe} · masqué` : x.nomAxe);
      return h('button', { class: `portail-affiche${x.note ? ' note' : ''}`, type: 'button', tabindex: '-1', 'data-axe': x.axe, 'aria-current': x.ici ? 'page' : null, 'aria-label': `${x.nom}, ${sous}${x.compte ? `, ${x.attente || `${x.compte} en attente`}` : ''}` },
        h('span', { class: 'portail-image', 'aria-hidden': 'true' }, h('span', { class: 'portail-fantome' }, icone(x.ic)), h('span', { class: 'portail-picto' }, icone(x.ic)), x.compte ? h('span', { class: 'portail-compte' }, x.compte > 99 ? '99+' : x.compte) : null),
        h('span', { class: 'portail-nom' }, x.nom), h('span', { class: 'portail-sous' }, sous));
    }

    // Un rond : le même bouton que sur l'accueil (icône dans un cercle, nom dessous).
    function rond(x, i) {
      const sous = x.masque ? `${x.nomAxe} · masqué` : x.nomAxe;
      return h('button', { class: `rond r${i % 6} portail-rond`, type: 'button', tabindex: '-1', title: x.compte && x.attente ? x.attente : null, 'aria-current': x.ici ? 'page' : null, 'aria-label': `${x.nom}, ${sous}${x.compte ? `, ${x.attente || `${x.compte} en attente`}` : ''}` },
        h('span', { class: 'rond-icone', 'aria-hidden': 'true' }, icone(x.ic), x.compte ? h('span', { class: 'pastille-n' }, x.compte > 99 ? '99+' : String(x.compte)) : null),
        h('span', { class: 'rond-nom' }, x.nom));
    }

    // ---------- La vue 3D : tu es au centre, les affiches tournent autour de toi sur un ou deux étages ----------
    function creerAnneau(liste, choisir, annoncer) {
      const n = liste.length; const etages = n > 14 ? 2 : 1; const parEtage = Math.ceil(n / etages);
      // Chaque étage répartit ses affiches sur tout le tour ; celles du bas sont décalées d'un demi-pas, en quinconce.
      const angles = liste.map((_, k) => { const bas = etages === 2 && k % 2; const combien = etages === 1 ? n : bas ? Math.floor(n / 2) : parEtage; return ((etages === 1 ? k : Math.floor(k / 2)) + (bas ? 0.5 : 0)) * (360 / combien); });
      const ordre = angles.map((_, k) => k).sort((a, b) => angles[a] - angles[b]); const pasDeg = 360 / n;
      const ecart = (a) => modulo(a + 180, 360) - 180;
      const cartes = liste.map((x, k) => { const c = affiche(x); c.classList.add('portail-carte'); c.style.animationDelay = `${-(k % 7) * 0.8}s`; return c; });
      const roue = h('div', { class: 'portail-roue' }, cartes);
      const scene = h('div', { class: 'portail-scene3d' }, roue);
      // Le décor : deux couches d'étoiles qui glissent quand on tourne, des halos qui dérivent, un sol quadrillé.
      const pres = h('span', { class: 'portail-etoiles' }); const loin = h('span', { class: 'portail-etoiles loin' });
      const ciel = h('div', { class: 'portail-ciel', 'aria-hidden': 'true' }, loin, pres, h('span', { class: 'portail-halo un' }), h('span', { class: 'portail-halo deux' }), h('span', { class: 'portail-halo trois' }), h('span', { class: 'portail-sol' }), h('span', { class: 'portail-horizon' }));
      const legende = h('p', { class: 'portail-legende', 'aria-hidden': 'true' });
      const fleche = (sens, nom) => h('button', { class: `portail-tourner ${sens < 0 ? 'gauche' : 'droite'}`, type: 'button', 'aria-label': nom, title: nom, onclick: () => pas(sens) }, icone('chevron'));
      const el = h('section', { class: 'portail-anneau', 'aria-label': 'Vue 3D : flèches gauche et droite pour tourner, Entrée pour ouvrir' }, ciel, scene,
        h('div', { class: 'portail-commandes' }, fleche(-1, 'Raccourci précédent'), legende, fleche(1, 'Raccourci suivant')),
        h('p', { class: 'portail-astuce' }, 'Glisse pour tourner, clique une affiche pour l\'ouvrir.'));
      let rayon = 0; let large = 240; let recul = 0; let retrait = 0; let vue = 600; let echelle = 1; let angle = 0; let cible = 0; let penche = 0; let rendu = null; let devant = -1; let vivant = true; let pause = 0; let survol = false; let glisse = null; let dernier = 0; let roulette = 0;
      // L'affiche d'en face : celle dont l'angle est le plus proche du regard.
      const versDevant = (a) => { let mieux = 0; let d = 999; angles.forEach((x, k) => { const e = Math.abs(ecart(x - a)); if (e < d) { d = e; mieux = k; } }); return mieux; };
      const viserAngle = (a, k) => a + ecart(angles[k] - a);
      const place = (k, gros) => `rotateY(${-angles[k]}deg) translateY(${etages === 1 ? 0 : (k % 2 ? 1 : -1) * recul}px) translateZ(${-rayon}px)${gros ? ' scale(1.1)' : ''}`;
      function mesurer() {
        large = cartes[0].offsetWidth || 240; const haut = cartes[0].offsetHeight || large * 0.78;
        rayon = Math.max(large * 1.5, (large * 1.16 * parEtage) / (2 * Math.PI));
        recul = haut * 0.56;
        // Les étages doivent tenir dans la hauteur : on recule le regard si l'écran est bas.
        echelle = Math.max(0.5, Math.min(1.05, ((scene.clientHeight || 520) * 0.86) / (haut * etages * 1.14)));
        // Le regard se tient un peu en retrait du centre : on voit plus d'affiches, et celles des côtés se déforment moins.
        retrait = rayon * 0.8; vue = (rayon + retrait) * echelle; scene.style.perspective = `${vue}px`;
        cartes.forEach((c, k) => { c.style.transform = place(k, k === devant); });
        rendu = null;
      }
      let entree = 0;
      function poser() {
        rendu = angle;
        roue.style.transform = `translateZ(${vue - retrait - entree}px) rotateX(${penche}deg) rotateY(${angle}deg)`;
        pres.style.transform = `translate3d(${-modulo(angle * 5, 260)}px, 0, 0)`; loin.style.transform = `translate3d(${-modulo(angle * 2, 180)}px, 0, 0)`;
        cartes.forEach((c, k) => {
          const d = (Math.abs(ecart(angles[k] - angle)) * Math.PI) / 180;
          // Ce qui passe sur les côtés s'efface en s'éloignant ; ce qui est derrière toi ne se dessine pas.
          const marge = (retrait + rayon * Math.cos(d) - (large / 2) * Math.sin(d)) / (rayon + retrait); const vu = d < 1.75 && marge > 0.3;
          c.style.opacity = vu ? String(Math.min(1, (marge - 0.3) / 0.25)) : '0'; c.classList.toggle('derriere', !vu);
        });
        const i = versDevant(angle);
        if (i !== devant) {
          if (cartes[devant]) { cartes[devant].classList.remove('devant'); cartes[devant].style.transform = place(devant, false); }
          devant = i; cartes[i].classList.add('devant'); cartes[i].style.transform = place(i, true);
          legende.replaceChildren(h('strong', null, liste[i].nom), ` · ${liste[i].nomAxe}`);
        }
      }
      // L'affiche d'en face est la seule atteignable par Tab : les flèches font tourner les autres jusqu'à elle.
      let vise = -1;
      function viser(i) {
        if (i === vise) return;
        vise = i; const dedans = roue.contains(document.activeElement);
        cartes.forEach((c, k) => { c.tabIndex = k === i ? 0 : -1; });
        if (dedans) cartes[i].focus({ preventScroll: true });
      }
      function pas(sens) {
        const i = ordre[modulo(ordre.indexOf(versDevant(cible)) + sens, n)]; let vers = viserAngle(cible, i);
        if (n > 2 && sens * (vers - cible) < 0) vers += sens * 360;
        cible = vers; pause = performance.now() + 6000; viser(i); annoncer(`${liste[i].nom}, ${liste[i].nomAxe}`);
      }
      function image(t) {
        if (!vivant) return;
        const dt = Math.min(64, t - (dernier || t)); dernier = t;
        if (!glisse && !survol && t > pause && !roue.contains(document.activeElement)) { cible += dt * 0.0035; viser(versDevant(cible)); }
        const avant = angle; const fond = entree;
        angle = glisse ? cible : angle + (cible - angle) * Math.min(1, dt * 0.009);
        if (Math.abs(cible - angle) < 0.02) angle = cible;
        if (entree) { entree *= Math.max(0, 1 - dt * 0.005); if (entree < 1) entree = 0; }
        if (angle !== rendu || angle !== avant || entree !== fond) poser();
        requestAnimationFrame(image);
      }
      // Glisser fait tourner (et penche un peu le regard) ; lâcher en plein élan laisse filer ; un simple clic ouvre l'affiche.
      scene.addEventListener('pointerdown', (e) => { if (e.button) return; glisse = { x: e.clientX, y: e.clientY, depart: cible, penche, bouge: false, id: e.pointerId, t: performance.now(), vx: 0, dernierX: e.clientX }; });
      scene.addEventListener('pointermove', (e) => {
        if (!glisse || e.pointerId !== glisse.id) return;
        const dx = e.clientX - glisse.x; const dy = e.clientY - glisse.y;
        if (!glisse.bouge && Math.abs(dx) + Math.abs(dy) > 6) { glisse.bouge = true; try { scene.setPointerCapture(e.pointerId); } catch { /* sans capture, le glissé marche quand même */ } scene.classList.add('glisse'); }
        if (!glisse.bouge) return;
        const parPixel = 57.3 / Math.max((rayon * vue) / (rayon + retrait), 1); const t = performance.now();
        cible = glisse.depart - dx * parPixel; penche = Math.max(-9, Math.min(9, glisse.penche - dy * 0.04));
        if (t > glisse.t) glisse.vx = glisse.vx * 0.6 + (((glisse.dernierX - e.clientX) * parPixel) / (t - glisse.t)) * 0.4;
        glisse.t = t; glisse.dernierX = e.clientX; rendu = null;
      });
      const lacher = (e) => {
        if (!glisse || e.pointerId !== glisse.id) return;
        const g = glisse; glisse = null; scene.classList.remove('glisse');
        if (!g.bouge) return;
        const elan = performance.now() - g.t < 90 ? Math.max(-3 * pasDeg, Math.min(3 * pasDeg, g.vx * 260)) : 0;
        const k = versDevant(cible + elan); cible = viserAngle(cible + elan, k); pause = performance.now() + 4000; viser(k);
        // Le clic qui suit un glissé n'ouvre rien.
        const avaler = (c) => { c.stopPropagation(); c.preventDefault(); }; scene.addEventListener('click', avaler, { capture: true, once: true }); setTimeout(() => scene.removeEventListener('click', avaler, true), 0);
      };
      scene.addEventListener('pointerup', lacher); scene.addEventListener('pointercancel', lacher);
      scene.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') survol = true; });
      scene.addEventListener('pointerleave', () => { survol = false; });
      scene.addEventListener('wheel', (e) => { e.preventDefault(); roulette += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Math.abs(roulette) >= 50) { pas(Math.sign(roulette)); roulette = 0; } }, { passive: false });
      cartes.forEach((c, i) => c.addEventListener('click', () => choisir(liste[i])));
      const retaille = () => { mesurer(); poser(); };
      window.addEventListener('resize', retaille);
      return {
        el, pas,
        // À l'ouverture, les affiches arrivent du fond en tournant.
        demarrer() { mesurer(); entree = rayon * 0.9; angle = cible - 50; viser(0); poser(); requestAnimationFrame(image); },
        devant: () => liste[versDevant(cible)],
        prendre: () => cartes[versDevant(cible)].focus({ preventScroll: true }),
        contient: (e) => roue.contains(e),
        arreter() { vivant = false; window.removeEventListener('resize', retaille); },
      };
    }

    function ouvrir() {
      if (ouvert) return;
      ouvert = true;
      const retour = document.activeElement;
      const cap = ui.capture ? ui.capture() : null;
      // Rangés par univers, dans l'ordre du menu.
      const axes = []; for (const x of ui.espaces()) if (!axes.includes(x.axe)) axes.push(x.axe);
      const tous = axes.flatMap((a) => ui.espaces().filter((x) => x.axe === a)); const visibles = tous.filter((x) => !x.masque);
      let vue = garde.lire('portail-vue', 'ronds'); if (!['ronds', 'vignettes', 'orbite'].includes(vue)) vue = 'ronds';
      // La 3D demande du mouvement et quelques affiches : sinon, les vignettes la remplacent.
      const vueReelle = () => (vue !== 'orbite' ? vue : !calme() && visibles.length > 2 ? 'orbite' : 'vignettes');
      let tuiles = []; let elements = []; let choix = -1; let anneau = null; let trouvees = []; let attente = null; let tour = 0;

      const champ = h('input', { class: 'portail-champ', type: 'text', role: 'searchbox', enterkeyhint: 'go', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: cap ? 'Chercher un espace, une idée…' : 'Chercher un espace…', 'aria-label': cap ? 'Chercher un espace ou une idée' : 'Chercher un espace' });
      const NOMS_VUES = { ronds: 'Ronds', vignettes: 'Vignettes', orbite: '3D' };
      const boutonsVues = Object.fromEntries(Object.entries(NOMS_VUES).map(([v, nom]) => [v, h('button', { class: 'portail-vue', type: 'button', title: v === 'orbite' ? 'Vue 3D' : `Vue ${nom.toLowerCase()}`, onclick: () => changerVue(v) }, icone(v), h('span', null, nom))]));
      const bFermer = h('button', { class: 'portail-fermer', type: 'button', title: 'Fermer (Échap)', 'aria-label': 'Fermer les raccourcis', onclick: () => fermer(true) }, icone('croix'));
      const corps = h('div', { class: 'portail-corps' });
      const annonce = h('p', { class: 'portail-annonce', role: 'status', 'aria-live': 'polite' });
      const aide = h('p', { class: 'portail-aide' });
      const voile = h('div', { class: 'portail', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Tous les raccourcis', tabindex: '-1' },
        h('header', { class: 'portail-tete' },
          h('div', { class: 'portail-recherche', role: 'search' }, icone('loupe'), champ),
          h('div', { class: 'portail-vues', role: 'group', 'aria-label': 'Affichage' }, Object.values(boutonsVues)),
          bFermer),
        corps, aide, annonce);
      const annoncer = (t) => { annonce.textContent = t; };

      function fermer(rendreLaMain) {
        if (!ouvert) return;
        ouvert = false; clearTimeout(attente); tour += 1;
        if (anneau) anneau.arreter();
        document.removeEventListener('keydown', clavier, true);
        for (const [e, avant] of figes) e.inert = avant;
        voile.remove();
        if (rendreLaMain) { const b = retour && retour.isConnected ? retour : document.querySelector('.raccourci-portail'); if (b && b.focus) b.focus(); }
      }
      function choisir(x) {
        fermer(false);
        if (x.idee) cap.ouvrirIdee(x.idee).catch((e) => bulle(e.message, true));
        else if (x.note) cap.noter(x.note).catch((e) => bulle(e.message, true));
        else { garde.ecrire('portail-recents', [x.id, ...recents().filter((id) => id !== x.id)].slice(0, 5)); aller(x.id); }
      }
      const recents = () => { const l = garde.lire('portail-recents', []); return Array.isArray(l) ? l.filter((id) => typeof id === 'string') : []; };

      // ---------- Le choix au clavier : une seule affiche atteignable par Tab, les flèches passent de l'une à l'autre ----------
      function marquer(i, voir) {
        if (tuiles[choix]) tuiles[choix].classList.remove('choisi');
        choix = i;
        tuiles.forEach((t, k) => { t.tabIndex = k === Math.max(i, 0) ? 0 : -1; });
        const t = tuiles[i]; if (!t) return;
        const surTuile = tuiles.includes(document.activeElement);
        if (voir) t.classList.add('choisi');
        if (surTuile) t.focus(); else if (voir && t.scrollIntoView) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      function deplacer(dx, dy) {
        if (!tuiles.length) return;
        if (choix < 0 || !tuiles[choix].classList.contains('choisi') && document.activeElement === champ) { marquer(Math.max(choix, 0), true); return; }
        const cadres = tuiles.map((t) => t.getBoundingClientRect()); const a = cadres[choix]; const cx = a.left + a.width / 2; const cy = a.top + a.height / 2;
        let mieux = -1; let score = Infinity;
        cadres.forEach((b, i) => {
          if (i === choix) return;
          const ex = b.left + b.width / 2 - cx; const ey = b.top + b.height / 2 - cy; let s;
          if (dx) { if (Math.sign(ex) !== dx || Math.abs(ey) > a.height * 0.5) return; s = Math.abs(ex); } else { if (Math.sign(ey) !== dy || Math.abs(ey) < a.height * 0.5) return; s = Math.abs(ey) * 4 + Math.abs(ex); }
          if (s < score) { score = s; mieux = i; }
        });
        // Au bout d'une rangée, on passe à l'affiche d'après ; tout en haut, on revient à la recherche.
        if (mieux < 0 && dx && tuiles[choix + dx]) mieux = choix + dx;
        if (mieux < 0 && dy < 0) { tuiles[choix].classList.remove('choisi'); champ.focus(); return; }
        if (mieux >= 0) marquer(mieux, true);
      }

      // ---------- Ce qu'on voit ----------
      function poserTuiles(liste, fabrique = affiche) {
        elements = liste; tuiles = liste.map((x, i) => { const t = fabrique(x, i); t.addEventListener('click', () => choisir(x)); t.addEventListener('focus', () => { const i = tuiles.indexOf(t); if (i !== choix || !t.classList.contains('choisi')) marquer(i, true); }); return t; });
        return tuiles;
      }
      function groupesParUnivers() {
        const groupes = []; const parAxe = new Map();
        for (const x of visibles) { if (!parAxe.has(x.axe)) { parAxe.set(x.axe, { titre: x.nomAxe, liste: [] }); groupes.push(parAxe.get(x.axe)); } parAxe.get(x.axe).liste.push(x); }
        const habitues = recents().map((id) => visibles.find((x) => x.id === id)).filter(Boolean);
        if (habitues.length > 1) groupes.unshift({ titre: 'Ouverts récemment', liste: habitues, large: true });
        return groupes;
      }
      const TOUT_MASQUE = 'Tous les espaces sont masqués : tu peux les remettre dans Réglages → Apparence.';
      // La vue « Ronds » : les ronds de l'accueil, mais tous, rangés par univers.
      function ronds() {
        const groupes = groupesParUnivers(); const t = poserTuiles(groupes.flatMap((g) => g.liste), rond); let k = 0;
        corps.replaceChildren(visibles.length ? h('div', { class: 'portail-ronds' }, groupes.map((g) => { const bande = t.slice(k, k + g.liste.length); k += g.liste.length; return h('section', { class: 'portail-cercle', 'aria-label': g.titre }, h('h2', null, g.titre), h('div', { class: 'portail-cercle-ligne' }, bande)); }))
          : h('p', { class: 'portail-vide' }, TOUT_MASQUE));
        aide.textContent = '← → ↑ ↓ pour choisir · Entrée pour ouvrir · Échap pour fermer';
      }
      function rangees() {
        const groupes = groupesParUnivers(); const liste = groupes.flatMap((g) => g.liste); const t = poserTuiles(liste); let k = 0;
        corps.replaceChildren(visibles.length ? h('div', { class: 'portail-rangees' }, groupes.map((g) => { const bande = t.slice(k, k + g.liste.length); k += g.liste.length; return h('section', { class: `portail-rangee${g.large ? ' large' : ''}${g.liste.length === 1 ? ' seule' : ''}`, 'aria-label': g.titre }, h('h2', null, g.titre, h('span', null, g.liste.length)), h('div', { class: 'portail-bande' }, bande)); }))
          : h('p', { class: 'portail-vide' }, TOUT_MASQUE));
        aide.textContent = '← → ↑ ↓ pour choisir · Entrée pour ouvrir · Échap pour fermer';
      }
      function orbite() {
        tuiles = []; elements = [];
        anneau = creerAnneau(visibles, choisir, annoncer);
        corps.replaceChildren(anneau.el); anneau.demarrer();
        aide.textContent = '← → pour tourner · Entrée pour ouvrir · Échap pour fermer';
      }
      function resultats(brut, q) {
        const liste = tous.filter((x) => plat(`${x.nom} ${x.origine} ${x.nomAxe}`).includes(q));
        if (brut.length >= 2) liste.push(...trouvees);
        // Ce qu'on a tapé peut aussi devenir une idée, sans quitter la page.
        if (cap && brut.length >= 3) liste.push({ note: brut, ic: 'plus', axe: 'note', nom: `Noter l'idée « ${brut.length > 60 ? `${brut.slice(0, 59)}…` : brut} »`, sous: 'Nouvelle idée' });
        const surTuile = tuiles.indexOf(document.activeElement); const garder = Math.min(Math.max(choix, 0), liste.length - 1);
        const t = poserTuiles(liste);
        corps.replaceChildren(liste.length ? h('section', { class: 'portail-trouve', 'aria-label': 'Résultats' }, h('h2', null, 'Résultats', h('span', null, liste.length)), h('div', { class: 'portail-grille' }, t))
          : h('p', { class: 'portail-vide' }, cap ? 'Aucun espace ni aucune idée ne porte ce nom.' : 'Aucun espace ne porte ce nom.'));
        choix = -1; if (liste.length) { marquer(garder, true); if (surTuile >= 0) tuiles[garder].focus(); }
        annoncer(liste.length ? `${liste.length} résultat${liste.length > 1 ? 's' : ''}` : 'Aucun résultat');
        aide.textContent = '↑ ↓ pour choisir · Entrée pour ouvrir · Échap pour fermer';
      }
      function dessiner() {
        if (anneau) { anneau.arreter(); anneau = null; }
        const brut = champ.value.trim(); const q = plat(brut); const reel = vueReelle();
        voile.dataset.vue = q ? 'recherche' : reel;
        for (const [v, b] of Object.entries(boutonsVues)) b.setAttribute('aria-pressed', String(reel === v));
        if (q) resultats(brut, q); else { choix = -1; if (reel === 'orbite') orbite(); else if (reel === 'ronds') ronds(); else rangees(); if (tuiles[0]) tuiles[0].tabIndex = 0; }
      }
      function changerVue(v) {
        if (v === 'orbite' && calme()) { annoncer('La vue 3D est coupée par le réglage « moins d\'animations » de ton appareil.'); bulle('La vue 3D est coupée par le réglage « moins d\'animations » de ton appareil.'); return; }
        vue = v; garde.ecrire('portail-vue', v);
        if (champ.value) { champ.value = ''; trouvees = []; }
        dessiner(); annoncer(`Vue ${NOMS_VUES[v]}`);
      }
      // Les idées qui contiennent ce qu'on tape : demandées un instant après la dernière lettre, jamais deux réponses mélangées.
      function chercherIdees() {
        clearTimeout(attente); const brut = champ.value.trim(); const moi = ++tour;
        if (!cap || !cap.chercher || brut.length < 2) { trouvees = []; return; }
        attente = setTimeout(async () => { try { const r = await cap.chercher(brut); if (moi !== tour || !ouvert) return; trouvees = (r.resultats || []).map((l) => ({ idee: l.id, ic: 'idee', axe: 'ideas', nom: l.titre, sous: 'Idée' })); if (champ.value.trim()) dessiner(); } catch { /* le portail reste utilisable sans la recherche d'idées */ } }, 250);
      }
      champ.addEventListener('input', () => { choix = 0; trouvees = []; chercherIdees(); dessiner(); });

      function clavier(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fermer(true); return; }
        const actif = document.activeElement; const dansChamp = actif === champ;
        if (e.key === 'Tab') {
          // Le focus reste dans le portail.
          const cibles = [...voile.querySelectorAll('input, button')].filter((b) => b.tabIndex >= 0 && !b.disabled && b.offsetParent !== null);
          const i = cibles.indexOf(actif); const suivant = i < 0 ? cibles[e.shiftKey ? cibles.length - 1 : 0] : cibles[modulo(i + (e.shiftKey ? -1 : 1), cibles.length)];
          if (i < 0 || (e.shiftKey ? i === 0 : i === cibles.length - 1)) { e.preventDefault(); if (suivant) suivant.focus(); }
          return;
        }
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const sens = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (anneau) {
          const surAnneau = anneau.contient(actif);
          if (!dansChamp && !surAnneau) return;
          if (sens && sens[0]) { if (dansChamp && champ.value) return; e.preventDefault(); anneau.pas(sens[0]); } else if (e.key === 'ArrowDown' && dansChamp) { e.preventDefault(); anneau.prendre(); } else if (e.key === 'ArrowUp' && surAnneau) { e.preventDefault(); champ.focus(); } else if (e.key === 'Enter' && dansChamp) { e.preventDefault(); choisir(anneau.devant()); }
          return;
        }
        const surTuile = tuiles.includes(actif);
        if (sens && (dansChamp || surTuile)) {
          if (dansChamp && sens[0] && champ.value) return;
          e.preventDefault();
          // Depuis la recherche, ↑ et ↓ parcourent les résultats un par un, comme une liste.
          if (dansChamp && champ.value) marquer(Math.max(0, Math.min(tuiles.length - 1, choix + sens[1])), true); else deplacer(sens[0], sens[1]);
        } else if (e.key === 'Enter' && dansChamp && elements.length) { e.preventDefault(); choisir(elements[Math.max(choix, 0)]); }
      }

      // Le reste de la page ne répond plus tant que le portail est ouvert.
      const figes = [...document.body.children].filter((e) => e.id !== 'bulle' && e.tagName !== 'SCRIPT').map((e) => [e, e.inert]);
      for (const [e] of figes) e.inert = true;
      document.body.append(voile); document.addEventListener('keydown', clavier, true);
      dessiner();
      // Au doigt, on ne fait pas monter le clavier d'office : il cacherait les affiches.
      let tactile = false; try { tactile = matchMedia('(hover: none)').matches; } catch { /* vieux navigateur : on vise la recherche */ }
      (tactile ? voile : champ).focus();
    }

    return { portail: { ouvrir } };
  });
})();
