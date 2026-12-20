/* Brain OS — le cerveau : un voyage en 3D dans les fichiers du Brain. Chaque neurone est un fichier Markdown, rangé dans une
   zone ; on l'ouvre, on le modifie, on en ajoute, on en retire (il part dans archives/).
   Ce fichier se charge avant app.js, qui lui passe ses outils (h, appel, bulle, prose) au démarrage.
   La scène 3D (cerveau-scene.js et Three.js) n'est chargée qu'à la première ouverture. */
(function () {
  'use strict';
  window.BrainModules = window.BrainModules || [];
  window.BrainModules.push(function (ui) {
    const { h, appel, bulle, prose } = ui;
    const SVG = 'http://www.w3.org/2000/svg';
    const calme = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

    // ---------- L'icône du raccourci : le cerveau au dégradé qui défile ----------
    const TRAITS = ['M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z', 'M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z', 'M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4', 'M17.599 6.5a3 3 0 0 0 .399-1.375', 'M6.003 5.125A3 3 0 0 0 6.401 6.5', 'M3.477 10.896a4 4 0 0 1 .585-.396', 'M19.938 10.5a4 4 0 0 1 .585.396', 'M6 18a4 4 0 0 1-1.967-.516', 'M19.967 17.484A4 4 0 0 1 18 18'];
    const svg = (balise, attributs, ...enfants) => { const e = document.createElementNS(SVG, balise); for (const [k, v] of Object.entries(attributs || {})) e.setAttribute(k, v); e.append(...enfants); return e; };
    function poserDegrade() {
      if (document.getElementById('cerveau-degrade')) return;
      const arrets = [['0', 'c1'], ['0.25', 'c2'], ['0.5', 'c3'], ['0.75', 'c2'], ['1', 'c1']].map(([offset, classe]) => svg('stop', { offset, class: classe }));
      const degrade = svg('linearGradient', { id: 'cerveau-degrade', x1: '0', y1: '0', x2: '48', y2: '0', gradientUnits: 'userSpaceOnUse' }, ...arrets);
      if (!calme()) degrade.append(svg('animateTransform', { attributeName: 'gradientTransform', type: 'translate', from: '0 0', to: '-24 0', dur: '4s', repeatCount: 'indefinite' }));
      document.body.append(svg('svg', { class: 'cerveau-defs', 'aria-hidden': 'true', focusable: 'false' }, svg('defs', null, degrade)));
    }
    function iconeCerveau(anime) {
      if (anime) poserDegrade();
      return svg('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: anime ? 'url(#cerveau-degrade)' : 'currentColor', 'stroke-width': '1.9', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: anime ? 'cerveau-icone' : '' }, ...TRAITS.map((d) => svg('path', { d })));
    }
    const TRACES = { croix: 'M6 6l12 12 M18 6L6 18', plus: 'M12 5v14 M5 12h14', crayon: 'M4 20h4L19 9l-4-4L4 16z M13.5 6.5l4 4', boite: 'M4 7h16v4H4z M6 11v8h12v-8 M10 15h4', loupe: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M20 20l-4-4', etincelle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z', retour: 'M15 6l-6 6 6 6', dossier: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', grille: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z', liste: 'M8 6h12 M8 12h12 M8 18h12 M4 6h.01 M4 12h.01 M4 18h.01', colonnes: 'M4 4h4v16H4z M10 4h4v10h-4z M16 4h4v13h-4z', fichier: 'M6 3h8l4 4v14H6z M14 3v4h4 M9 13h6 M9 17h6' };
    const trace = (nom) => svg('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, svg('path', { d: TRACES[nom] }));

    // ---------- L'état de la vue ----------
    let racine = null; let d = null; let brut = null; let filtre = ''; let mode = 'accueil';
    try { filtre = localStorage.getItem('brain.cerveau.entreprise') || ''; } catch { /* pas de mémoire locale : on montre tout */ } let sel = null; let scene3d = null; let lobeOuvert = null; let retourFocus = null; let jeton = 0;
    const fenetres = [];
    const NOM_GENRE = { agent: 'Agent', casquette: 'Casquette', projet: 'Projet', entreprise: 'Entreprise', memoire: 'Mémoire', decisions: 'Décisions', note: 'Note' };
    // ---------- Le filtre par entreprise ----------
    /** L'entreprise d'un fichier, d'après son dossier ; vide pour ce qui sert à toutes (profil, règles, partage, journal…). */
    const entrepriseDe = (id) => { const m = /^01_domaines\/([^/]+)\//.exec(id); return m ? m[1] : ''; };
    /** La carte telle qu'on la regarde : tout le Brain, ou une seule entreprise avec ce qui est commun à toutes. */
    function vue(carte) {
      if (!filtre || !carte.domaines.some((x) => x.id === filtre)) return carte;
      const garde = (id) => { const e = entrepriseDe(id); return !e || e === filtre; };
      const neurones = carte.neurones.filter((n) => garde(n.id)); const ids = new Set(neurones.map((n) => n.id));
      return { ...carte, neurones, liens: carte.liens.filter(([a, b]) => ids.has(a) && ids.has(b)), dossiers: carte.dossiers.filter((x) => garde(`${x}/`)) };
    }
    function filtrer(id) {
      filtre = id;
      try { if (id) localStorage.setItem('brain.cerveau.entreprise', id); else localStorage.removeItem('brain.cerveau.entreprise'); } catch { /* le choix vaudra pour cette visite */ }
      d = vue(brut);
      if (sel && (sel.type === 'dossier' ? entrepriseDe(`${sel.id}/`) && entrepriseDe(`${sel.id}/`) !== filtre && filtre : !existeEncore(sel))) sel = null;
      if (scene3d) { scene3d.poser(d, suggestions()); montrer(); }
      dessiner();
    }
    const zoneDe = (id) => d.zones.find((z) => z.id === id) || d.zones.find((z) => z.id === 'autre') || d.zones[0];
    const neuroneDe = (id) => d.neurones.find((n) => n.id === id);
    const deLaZone = (id) => d.neurones.filter((n) => zoneDe(n.zone).id === id);
    const point = (couleur, classe) => { const p = h('span', { class: classe || 'cerveau-point' }); p.style.setProperty('--c', couleur); return p; };
    const bouton = (classe, texte, action, props) => h('button', { class: `cerveau-bouton${classe ? ` ${classe}` : ''}`, type: 'button', onclick: action, ...(props || {}) }, texte);
    const sansEnTete = (texte) => String(texte || '').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
    /** Les neurones suggérés d'une zone que le Brain n'a pas encore (comparaison sur le titre). */
    function suggestions() {
      const s = {};
      for (const z of d.zones) { const titres = new Set(deLaZone(z.id).map((n) => n.titre.trim().toLowerCase())); s[z.id] = (z.suggestions || []).filter((t) => !titres.has(t.toLowerCase())); }
      return s;
    }
    const liensDe = (id) => { const ids = new Set(d.liens.filter((l) => l.includes(id)).flat()); ids.delete(id); return d.neurones.filter((n) => ids.has(n.id)); };
    const zonesLiees = (id) => d.liens_zones.filter((l) => l.includes(id)).map(([a, b]) => (a === id ? b : a)).filter((x) => d.zones.some((z) => z.id === x));

    // ---------- Ouvrir et fermer ----------
    async function ouvrir() {
      if (racine) return;
      retourFocus = document.activeElement;
      racine = h('div', { class: 'cerveau en-accueil', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Le cerveau de ton Brain' },
        h('div', { class: 'cerveau-lueur' }), h('div', { class: 'cerveau-espace', 'aria-label': 'Cerveau numérique en 3D de ton Brain' }), h('div', { class: 'cerveau-infobulle', hidden: true }),
        h('div', { class: 'cerveau-tete' }), h('div', { class: 'cerveau-bas' }), h('p', { class: 'cerveau-attente' }, 'Ton cerveau s\'ouvre…'));
      document.body.append(racine);
      document.body.classList.add('cerveau-ouvert');
      document.addEventListener('keydown', surTouche, true);
      const moi = (jeton += 1);
      try {
        brut = await appel('/api/v1/cerveau'); d = vue(brut);
        if (!racine || moi !== jeton) return;
        lobeOuvert = lobeOuvert && d.lobes.some((l) => l.id === lobeOuvert) ? lobeOuvert : d.lobes[0].id;
        racine.querySelector('.cerveau-attente').remove();
        // On arrive toujours sur l'accueil : la page simple, en vignettes. Le voyage 3D se lance de là.
        mode = 'accueil'; nav.lobe = ''; nav.zone = ''; nav.dossier = ''; texteCherche = '';
        dessinerAccueil();
        const fermeture = racine.querySelector('.cerveau-fermer'); if (fermeture) fermeture.focus();
      } catch (e) { fermer(); bulle(e.message, true); }
    }
    /** Lance la scène 3D (chargée seulement ici : l'accueil n'en a pas besoin). */
    async function eveiller() {
      const toile = racine.querySelector('.cerveau-espace');
      const moi = jeton;
      try {
        const { creerScene } = await import('/cerveau-scene.js');
        if (!racine || moi !== jeton || mode !== 'voyage' || scene3d) return;
        scene3d = creerScene(toile, d.lobes, choisir, survol);
        scene3d.poser(d, suggestions());
        montrer();
      } catch (e) {
        // Sans 3D (carte graphique absente ou trop ancienne), tout reste utilisable par les zones et les listes.
        toile.replaceChildren(h('p', { class: 'cerveau-sans-3d' }, 'L\'animation 3D ne peut pas s\'afficher sur cet appareil. Tu peux quand même tout explorer avec les zones ci-dessous, ou depuis l\'accueil.'));
      }
    }
    function eteindre() {
      if (scene3d) { try { scene3d.liberer(); } catch { /* la scène est déjà partie */ } scene3d = null; }
      if (racine) racine.querySelector('.cerveau-espace').replaceChildren();
    }
    /** De l'accueil au voyage 3D ; `vers` choisit d'avance une zone, un lobe ou un neurone. */
    function voyager(vers) {
      if (!racine || !d) return;
      mode = 'voyage'; racine.classList.remove('en-accueil');
      const page = racine.querySelector('.cerveau-accueil'); if (page) page.remove();
      sel = vers && existeEncore(vers) ? vers : null;
      if (sel && sel.type === 'zone') lobeOuvert = zoneDe(sel.id).lobe;
      if (sel && sel.type === 'lobe') lobeOuvert = sel.id;
      dessiner();
      eveiller();
    }
    /** Du voyage 3D à l'accueil : la scène est rendue à la machine (elle pèse lourd). */
    function accueillir() {
      if (!racine || !d) return;
      mode = 'accueil'; sel = null;
      eteindre();
      racine.querySelector('.cerveau-infobulle').hidden = true;
      racine.querySelector('.cerveau-tete').replaceChildren(); racine.querySelector('.cerveau-bas').replaceChildren();
      dessinerAccueil();
    }
    function fermer() {
      if (!racine) return;
      jeton += 1;
      document.removeEventListener('keydown', surTouche, true);
      eteindre();
      racine.remove(); racine = null; sel = null; fenetres.length = 0; mode = 'accueil';
      document.body.classList.remove('cerveau-ouvert');
      if (retourFocus && retourFocus.focus) retourFocus.focus();
    }
    function surTouche(e) {
      if (e.key !== 'Escape') return;
      e.preventDefault(); e.stopPropagation();
      if (fenetres.length) fenetres[fenetres.length - 1].demanderFermeture();
      else if (mode === 'accueil') { if (!remonter()) fermer(); }
      else if (sel) choisir(null);
      else accueillir();
    }
    async function recharger() {
      brut = await appel('/api/v1/cerveau'); d = vue(brut);
      if (!racine) return;
      if (sel && !existeEncore(sel)) sel = null;
      if (scene3d) { scene3d.poser(d, suggestions()); montrer(); }
      dessiner();
    }

    // ---------- Choisir un lobe, une zone, un neurone ou un dossier ----------
    const existeEncore = (s) => (s.type === 'zone' ? d.zones.some((z) => z.id === s.id) : s.type === 'lobe' ? d.lobes.some((l) => l.id === s.id) : s.type === 'dossier' ? true : !!neuroneDe(s.id));
    /** La caméra suit le choix : elle vole vers la zone ou le neurone, ou vers le milieu d'un lobe entier. */
    function montrer() {
      if (!scene3d) return;
      if (sel && sel.type === 'lobe') scene3d.viser(d.zones.filter((z) => z.lobe === sel.id).map((z) => z.id));
      else scene3d.choisir(sel && sel.type !== 'dossier' ? sel : null);
    }
    /** Où ranger un nouveau neurone, d'après ce qui est ouvert. */
    const contexte = () => (mode === 'accueil' ? contexteAccueil() : !sel ? { zone: 'identite' } : sel.type === 'zone' ? { zone: sel.id } : sel.type === 'lobe' ? { zone: (d.zones.find((z) => z.lobe === sel.id) || d.zones[0]).id } : sel.type === 'dossier' ? { dossier: sel.id } : { zone: zoneDe((neuroneDe(sel.id) || {}).zone).id });
    function choisir(s) {
      if (!racine || fenetres.length) return;
      if (mode === 'accueil') { allerA(s); return; }
      // Neurone suggéré (fantôme) : on ouvre la création avec son titre, sans changer de zone.
      if (s && s.type === 'fantome') { const [zone, titre] = s.id.split('|'); creation({ zone, titre }); return; }
      sel = s;
      if (sel && sel.type === 'zone') lobeOuvert = zoneDe(sel.id).lobe;
      if (sel && sel.type === 'lobe') lobeOuvert = sel.id;
      montrer();
      dessiner();
    }
    function survol(s) {
      if (!racine) return;
      const bulleInfo = racine.querySelector('.cerveau-infobulle');
      const texte = !s ? '' : s.type === 'zone' ? zoneDe(s.id).nom : s.type === 'fantome' ? `Créer « ${s.id.split('|')[1]} »` : (neuroneDe(s.id) || {}).titre;
      if (!texte) { bulleInfo.hidden = true; return; }
      bulleInfo.textContent = texte; bulleInfo.hidden = false;
      bulleInfo.style.left = `${s.x}px`; bulleInfo.style.top = `${s.y - 14}px`;
    }

    // ---------- L'en-tête, la barre des zones, le panneau ----------
    function dessiner() {
      if (!racine || !d) return;
      if (mode === 'accueil') { dessinerAccueil(); return; }
      const actives = new Set(d.neurones.map((n) => zoneDe(n.zone).id)).size;
      const connexions = d.liens.length + d.liens_zones.length + d.neurones.length;
      const choisie = filtre && brut.domaines.find((x) => x.id === filtre);
      const communs = choisie ? d.neurones.filter((n) => !entrepriseDe(n.id)).length : 0;
      const entreprises = brut.domaines.length > 1 ? choix('Voir une seule entreprise', [['', 'Toutes les entreprises'], ...brut.domaines.map((x) => [x.id, x.nom])], choisie ? filtre : '') : null;
      if (entreprises) { entreprises.classList.add('cerveau-filtre'); entreprises.classList.toggle('actif', Boolean(choisie)); entreprises.addEventListener('change', () => filtrer(entreprises.value)); }
      const recherche = h('input', { class: 'cerveau-champ cerveau-recherche', type: 'search', placeholder: 'Chercher un neurone…', 'aria-label': 'Chercher un neurone', maxlength: '80' });
      const trouves = h('div', { class: 'cerveau-trouves', hidden: true });
      recherche.addEventListener('input', () => {
        const q = recherche.value.trim().toLowerCase();
        const liste = q.length < 2 ? [] : d.neurones.filter((n) => n.titre.toLowerCase().includes(q) || n.id.toLowerCase().includes(q)).slice(0, 8);
        trouves.hidden = q.length < 2;
        trouves.replaceChildren(...(liste.length ? liste.map((n) => h('button', { type: 'button', class: 'cerveau-ligne', onclick: () => { recherche.value = ''; trouves.hidden = true; choisir({ type: 'neurone', id: n.id }); } }, point(zoneDe(n.zone).couleur), h('span', { class: 'cerveau-ligne-titre' }, n.titre), h('span', { class: 'cerveau-ligne-detail' }, n.dossier))) : [h('p', { class: 'cerveau-vide' }, 'Aucun neurone ne porte ce nom.')]));
      });
      racine.querySelector('.cerveau-tete').replaceChildren(
        h('div', { class: 'cerveau-titre' },
          h('p', { class: 'cerveau-surtitre' }, iconeCerveau(false), 'Second cerveau'),
          h('h2', null, 'Voyage dans ton Brain'),
          h('p', { class: 'cerveau-compte' }, `${d.neurones.length} neurone${d.neurones.length > 1 ? 's' : ''} · ${connexions} connexion${connexions > 1 ? 's' : ''} · ${actives}/${d.zones.length} zones actives`),
          choisie ? h('p', { class: 'cerveau-compte cerveau-filtre-dit' }, `${choisie.nom} seulement, avec ${communs} neurone${communs > 1 ? 's' : ''} commun${communs > 1 ? 's' : ''} à toutes tes entreprises.`) : null,
          brut.total > brut.neurones.length ? h('p', { class: 'cerveau-compte' }, `Ton Brain compte ${brut.total} fichiers : les ${brut.neurones.length} premiers sont affichés.`) : null),
        h('div', { class: 'cerveau-actions' },
          entreprises,
          h('div', { class: 'cerveau-chercher' }, recherche, trouves),
          h('button', { class: 'cerveau-verre', type: 'button', title: 'Revenir à l\'accueil, en vignettes', onclick: accueillir }, trace('grille'), h('span', null, 'Accueil')),
          h('button', { class: 'cerveau-verre', type: 'button', title: 'Ajouter une zone à toi', onclick: nouvelleZone }, trace('etincelle'), h('span', null, 'Zone')),
          h('button', { class: 'cerveau-plein', type: 'button', onclick: () => creation(contexte()) }, trace('plus'), h('span', null, 'Nouveau neurone')),
          h('button', { class: 'cerveau-verre cerveau-fermer', type: 'button', title: 'Quitter le voyage (Échap)', 'aria-label': 'Quitter le voyage', onclick: fermer }, trace('croix'))));
      const bas = racine.querySelector('.cerveau-bas');
      bas.className = `cerveau-bas${sel ? ' panneau' : ''}`;
      if (!sel) bas.replaceChildren(rail());
      else if (sel.type === 'lobe') bas.replaceChildren(cadre(panneauLobe(d.lobes.find((l) => l.id === sel.id))));
      else if (sel.type === 'dossier') bas.replaceChildren(cadre(panneauDossier(sel.id)));
      else if (sel.type === 'zone') bas.replaceChildren(cadre(panneauZone(zoneDe(sel.id))));
      else bas.replaceChildren(cadre(panneauNeurone(neuroneDe(sel.id))));
    }
    const cadre = (contenu) => h('div', { class: 'cerveau-panneau' }, h('button', { class: 'cerveau-panneau-fermer', type: 'button', 'aria-label': 'Fermer le panneau', onclick: () => choisir(null) }, trace('croix')), contenu);

    /** Barre de navigation : les lobes, puis les zones du lobe choisi (raccourcis de vol). */
    function rail() {
      const compte = (id) => deLaZone(id).length;
      return h('div', { class: 'cerveau-rail' },
        h('p', { class: 'cerveau-aide' }, 'Glisse pour voyager · pince ou molette pour plonger · touche un raccourci, une zone ou un neurone pour l\'ouvrir'),
        h('div', { class: 'cerveau-lobes', role: 'tablist', 'aria-label': 'Lobes du cerveau' }, d.lobes.map((l) => {
          const total = d.zones.filter((z) => z.lobe === l.id).reduce((n, z) => n + compte(z.id), 0);
          const b = h('button', { type: 'button', role: 'tab', class: 'cerveau-lobe', 'aria-selected': String(lobeOuvert === l.id), onclick: () => choisir({ type: 'lobe', id: l.id }) }, point(l.couleur), l.nom, h('span', { class: 'cerveau-nombre' }, total));
          b.style.setProperty('--c', l.couleur);
          return b;
        })),
        h('div', { class: 'cerveau-zones' }, d.zones.filter((z) => z.lobe === lobeOuvert).map((z) => h('button', { type: 'button', class: 'cerveau-zone', onclick: () => choisir({ type: 'zone', id: z.id }) }, point(z.couleur, 'cerveau-point brille'), z.nom, h('span', { class: 'cerveau-nombre' }, compte(z.id))))));
    }

    function listeNeurones(liste) {
      const filtre = liste.length > 10 ? h('input', { class: 'cerveau-champ', type: 'search', placeholder: 'Filtrer…', 'aria-label': 'Filtrer les neurones de la zone' }) : null;
      const boite = h('div', { class: 'cerveau-liste' });
      const remplir = () => {
        const q = filtre ? filtre.value.trim().toLowerCase() : '';
        const vus = liste.filter((n) => !q || n.titre.toLowerCase().includes(q) || n.id.toLowerCase().includes(q));
        boite.replaceChildren(...(vus.length ? vus.slice(0, 200).map((n) => h('button', { type: 'button', class: 'cerveau-ligne', onclick: () => choisir({ type: 'neurone', id: n.id }) }, h('span', { class: 'cerveau-ligne-titre' }, n.titre), h('span', { class: 'cerveau-ligne-detail' }, n.dossier || 'racine du Brain'))) : [h('p', { class: 'cerveau-vide' }, 'Rien ne correspond.')]));
      };
      if (filtre) filtre.addEventListener('input', remplir);
      remplir();
      return [filtre, boite];
    }

    function panneauZone(z) {
      const liste = deLaZone(z.id);
      const manquants = suggestions()[z.id] || [];
      const lobe = d.lobes.find((l) => l.id === z.lobe);
      return h('div', { class: 'cerveau-fiche' },
        h('p', { class: 'cerveau-surtitre' }, point(z.couleur), `Zone du cerveau · ${lobe ? lobe.nom : ''}`),
        h('h3', null, z.nom),
        z.aide ? h('p', { class: 'cerveau-texte' }, z.aide) : null,
        h('p', { class: 'cerveau-surtitre' }, `Neurones · ${liste.length}`),
        liste.length ? listeNeurones(liste) : h('p', { class: 'cerveau-vide' }, 'Aucun neurone dans cette zone.'),
        manquants.length ? [h('p', { class: 'cerveau-surtitre' }, trace('etincelle'), 'Neurones suggérés'),
          h('div', { class: 'cerveau-puces' }, manquants.map((t) => h('button', { type: 'button', class: 'cerveau-puce tirets', onclick: () => creation({ zone: z.id, titre: t }) }, trace('plus'), t)))] : null,
        zonesLiees(z.id).length ? [h('p', { class: 'cerveau-surtitre' }, 'Zones connectées'),
          h('div', { class: 'cerveau-puces' }, zonesLiees(z.id).map((id) => h('button', { type: 'button', class: 'cerveau-puce', onclick: () => choisir({ type: 'zone', id }) }, point(zoneDe(id).couleur), zoneDe(id).nom)))] : null,
        h('div', { class: 'cerveau-boutons' },
          bouton('plein', [trace('plus'), 'Ajouter un neurone'], () => creation({ zone: z.id })),
          z.perso ? bouton('', 'Retirer cette zone', () => retirerZone(z)) : null));
    }

    /** Un lobe entier : ses zones et tous ses neurones, ouverts d'un clic sur son raccourci. */
    function panneauLobe(l) {
      const zones = d.zones.filter((z) => z.lobe === l.id);
      const liste = d.neurones.filter((n) => zoneDe(n.zone).lobe === l.id);
      return h('div', { class: 'cerveau-fiche' },
        h('p', { class: 'cerveau-surtitre' }, point(l.couleur), 'Lobe du cerveau'),
        h('h3', null, l.nom),
        h('p', { class: 'cerveau-surtitre' }, `Zones · ${zones.length}`),
        h('div', { class: 'cerveau-puces' }, zones.map((z) => h('button', { type: 'button', class: 'cerveau-puce', onclick: () => choisir({ type: 'zone', id: z.id }) }, point(z.couleur), z.nom, h('span', { class: 'cerveau-nombre' }, deLaZone(z.id).length)))),
        h('p', { class: 'cerveau-surtitre' }, `Neurones · ${liste.length}`),
        liste.length ? listeNeurones(liste) : h('p', { class: 'cerveau-vide' }, 'Aucun neurone dans ce lobe pour l\'instant.'),
        h('div', { class: 'cerveau-boutons' }, bouton('plein', [trace('plus'), 'Ajouter un neurone'], () => creation({ zone: zones[0].id }))));
    }

    /** Le fil d'Ariane d'un dossier du Brain : chaque étage se touche pour voir ce qu'il contient. */
    function fil(dossier, fichier, inerte) {
      const morceaux = dossier ? dossier.split('/') : [];
      const etage = (nom, id, premier) => (inerte ? h('span', { class: 'cerveau-etage' }, premier ? trace('dossier') : null, nom) : h('button', { type: 'button', class: 'cerveau-etage', title: 'Voir ce dossier', onclick: () => choisir({ type: 'dossier', id }) }, premier ? trace('dossier') : null, nom));
      const fleche = () => h('span', { class: 'cerveau-etage-fleche', 'aria-hidden': 'true' }, '›');
      const e = [etage(d.brain || 'Brain', '', true)];
      morceaux.forEach((m, i) => e.push(fleche(), etage(m, morceaux.slice(0, i + 1).join('/'))));
      if (fichier) e.push(fleche(), h('span', { class: 'cerveau-etage fichier' }, fichier));
      return h('nav', { class: 'cerveau-fil', 'aria-label': 'Emplacement dans le Brain' }, e);
    }
    /** Où vit le fichier d'un neurone : son chemin, étage par étage, et ce qui l'entoure. */
    function emplacement(n) {
      const voisins = d.neurones.filter((x) => x.dossier === n.dossier && x.id !== n.id).length;
      return h('div', { class: 'cerveau-emplacement' },
        h('p', { class: 'cerveau-surtitre' }, trace('dossier'), 'Emplacement du fichier'),
        fil(n.dossier, n.id.split('/').pop()),
        h('div', { class: 'cerveau-boutons' },
          bouton('petit', `Voir le dossier${voisins ? ` (${voisins} autre${voisins > 1 ? 's' : ''} fichier${voisins > 1 ? 's' : ''})` : ''}`, () => choisir({ type: 'dossier', id: n.dossier })),
          bouton('petit', 'Copier le chemin', async () => { try { await navigator.clipboard.writeText(n.id); bulle('Chemin copié.'); } catch { bulle('La copie n\'a pas marché : sélectionne le chemin à la main.', true); } })));
    }
    /** Un dossier du Brain : ses sous-dossiers et ses fichiers, comme dans l'explorateur. */
    function panneauDossier(id) {
      const prefixe = id ? `${id}/` : '';
      const noms = new Set();
      for (const x of [...d.neurones.map((n) => n.dossier), ...d.dossiers]) if (x && x !== id && x.startsWith(prefixe)) noms.add(x.slice(prefixe.length).split('/')[0]);
      const dedans = (p) => d.neurones.filter((n) => n.dossier === p || n.dossier.startsWith(`${p}/`)).length;
      const fichiers = d.neurones.filter((n) => n.dossier === id);
      const sousDossiers = [...noms].sort();
      return h('div', { class: 'cerveau-fiche' },
        h('p', { class: 'cerveau-surtitre' }, trace('dossier'), 'Dossier du Brain'),
        h('h3', null, id ? id.split('/').pop() : (d.brain || 'Ton Brain')),
        fil(id),
        sousDossiers.length ? [h('p', { class: 'cerveau-surtitre' }, `Sous-dossiers · ${sousDossiers.length}`),
          h('div', { class: 'cerveau-liste' }, sousDossiers.map((nom) => { const p = prefixe + nom; const c = dedans(p); return h('button', { type: 'button', class: 'cerveau-ligne', onclick: () => choisir({ type: 'dossier', id: p }) }, trace('dossier'), h('span', { class: 'cerveau-ligne-titre' }, nom), h('span', { class: 'cerveau-ligne-detail' }, `${c} neurone${c > 1 ? 's' : ''}`)); }))] : null,
        h('p', { class: 'cerveau-surtitre' }, `Fichiers · ${fichiers.length}`),
        fichiers.length ? h('div', { class: 'cerveau-liste' }, fichiers.map((n) => h('button', { type: 'button', class: 'cerveau-ligne', onclick: () => choisir({ type: 'neurone', id: n.id }) }, point(zoneDe(n.zone).couleur), h('span', { class: 'cerveau-ligne-titre' }, n.titre), h('span', { class: 'cerveau-ligne-detail' }, n.id.split('/').pop()))))
          : h('p', { class: 'cerveau-vide' }, 'Aucun fichier Markdown directement dans ce dossier.'),
        d.dossiers.includes(id) ? h('div', { class: 'cerveau-boutons' }, bouton('plein', [trace('plus'), 'Ajouter un neurone ici'], () => creation({ dossier: id })))
          : h('p', { class: 'cerveau-vide' }, 'Ce dossier est tenu par le Brain : on n\'y pose pas de note depuis ici.'));
    }

    function panneauNeurone(n) {
      const z = zoneDe(n.zone);
      const liens = liensDe(n.id);
      const corps = h('div', { class: 'cerveau-contenu' }, h('p', { class: 'cerveau-vide' }, 'Lecture…'));
      const actions = h('div', { class: 'cerveau-boutons' });
      const moi = n.id;
      appel(`/api/v1/cerveau/neurone?id=${encodeURIComponent(n.id)}`).then((complet) => {
        if (!racine || !sel || sel.id !== moi) return;
        const texte = sansEnTete(complet.contenu).trim();
        corps.replaceChildren(texte ? prose(texte) : h('p', { class: 'cerveau-vide' }, 'Ce fichier est vide pour l\'instant.'));
        actions.replaceChildren(...[
          complet.lecture_seule ? h('p', { class: 'cerveau-vide' }, 'Ce fichier est tenu par le moteur : il se lit ici, mais ne se modifie pas à la main.') : bouton('plein', [trace('crayon'), 'Modifier'], () => editeur(complet)),
          complet.retirable || complet.genre === 'agent' ? bouton('', [trace('boite'), 'Retirer (archiver)'], () => retirer(complet)) : null].filter(Boolean));
      }).catch((e) => { corps.replaceChildren(h('p', { class: 'cerveau-vide' }, e.message)); });
      return h('div', { class: 'cerveau-fiche' },
        h('button', { type: 'button', class: 'cerveau-surtitre vers-zone', onclick: () => choisir({ type: 'zone', id: z.id }) }, point(z.couleur), z.nom),
        h('h3', null, n.titre),
        h('div', { class: 'cerveau-puces' }, h('span', { class: 'cerveau-etiquette' }, NOM_GENRE[n.genre] || 'Note'), h('span', { class: 'cerveau-etiquette' }, entrepriseDe(n.id) ? (brut.domaines.find((x) => x.id === entrepriseDe(n.id)) || { nom: entrepriseDe(n.id) }).nom : 'Commun à toutes les entreprises'), n.modifie ? h('span', { class: 'cerveau-etiquette' }, `Modifié le ${ui.jourLisible(n.modifie)}`) : null, n.lecture_seule ? h('span', { class: 'cerveau-etiquette' }, 'Lecture seule') : null),
        emplacement(n),
        corps,
        h('p', { class: 'cerveau-surtitre' }, `Connexions · ${liens.length}`),
        liens.length ? h('div', { class: 'cerveau-liste' }, liens.map((l) => h('button', { type: 'button', class: 'cerveau-ligne', onclick: () => choisir({ type: 'neurone', id: l.id }) }, point(zoneDe(l.zone).couleur), h('span', { class: 'cerveau-ligne-titre' }, l.titre))))
          : h('p', { class: 'cerveau-vide' }, 'Écris un lien vers un autre fichier, par exemple [[son-nom]], pour créer une connexion.'),
        actions);
    }

    // ---------- Les fenêtres : modifier, créer, confirmer ----------
    function fenetre(titre, contenu, { large = false, atelier = false, avantFermeture } = {}) {
      const voile = h('div', { class: 'cerveau-voile' });
      const boite = h('div', { class: `cerveau-fenetre${large ? ' large' : ''}${atelier ? ' atelier' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': titre });
      const moi = {
        fermer() { const i = fenetres.indexOf(moi); if (i >= 0) fenetres.splice(i, 1); voile.remove(); },
        async demanderFermeture() { if (!avantFermeture || await avantFermeture()) moi.fermer(); },
      };
      boite.append(h('div', { class: 'cerveau-fenetre-tete' }, h('h3', null, titre), h('button', { class: 'cerveau-verre', type: 'button', 'aria-label': 'Fermer', onclick: () => moi.demanderFermeture() }, trace('croix'))), contenu(moi));
      voile.append(boite);
      voile.addEventListener('pointerdown', (e) => { if (e.target === voile) moi.demanderFermeture(); });
      racine.append(voile);
      fenetres.push(moi);
      const premier = boite.querySelector('input, textarea, select'); if (premier) premier.focus();
      return moi;
    }
    /** Une question à deux réponses, dans la vue (pas la boîte du navigateur). Rend vrai si la personne confirme. */
    function confirmer(titre, texte, oui, danger) {
      return new Promise((reponse) => {
        let dit = false;
        const f = fenetre(titre, (moi) => h('div', { class: 'cerveau-formulaire' }, h('p', { class: 'cerveau-texte' }, texte),
          h('div', { class: 'cerveau-boutons' }, bouton(danger ? 'danger' : 'plein', oui, () => { dit = true; moi.fermer(); reponse(true); }), bouton('', 'Annuler', () => moi.demanderFermeture()))),
        { avantFermeture: async () => { if (!dit) reponse(false); return true; } });
        void f;
      });
    }
    const etiquetteChamp = (nom, champ, aide) => h('label', { class: 'cerveau-etiquette-champ' }, h('span', null, nom), champ, aide ? h('span', { class: 'cerveau-aide-champ' }, aide) : null);
    function choixZone(valeur) {
      const s = h('select', { class: 'cerveau-champ', 'aria-label': 'Zone du cerveau' }, d.lobes.map((l) => { const g = h('optgroup', { label: l.nom }); g.append(...d.zones.filter((z) => z.lobe === l.id).map((z) => h('option', { value: z.id }, z.nom))); return g; }));
      s.value = valeur;
      return s;
    }
    const choix = (label, entrees, valeur) => { const s = h('select', { class: 'cerveau-champ', 'aria-label': label }, entrees.map(([v, n]) => h('option', { value: v }, n))); if (valeur !== undefined) s.value = valeur; return s; };

    /** L'éditeur d'un neurone : un atelier plein écran, le texte Markdown du fichier à gauche, son aperçu à droite. */
    function editeur(n) {
      const texte = h('textarea', { class: 'cerveau-champ cerveau-atelier-texte', spellcheck: 'true', 'aria-label': 'Contenu du fichier (Markdown)' });
      texte.value = n.contenu;
      const zone = choixZone(zoneDe(n.zone).id);
      const zoneAvant = zone.value;
      const change = () => texte.value !== n.contenu || zone.value !== zoneAvant;
      const apercu = h('div', { class: 'cerveau-atelier-apercu cerveau-contenu' });
      const etat = h('span', { class: 'cerveau-atelier-etat', role: 'status' });
      const rafraichir = () => {
        const t = sansEnTete(texte.value).trim();
        apercu.replaceChildren(t ? prose(t) : h('p', { class: 'cerveau-vide' }, 'L\'aperçu de ton texte apparaît ici.'));
        const mots = t ? t.split(/\s+/).length : 0;
        etat.textContent = `${mots} mot${mots > 1 ? 's' : ''} · ${change() ? 'modifications non enregistrées' : 'rien à enregistrer'}`;
        etat.classList.toggle('attente', change());
      };
      let minuterie = 0;
      texte.addEventListener('input', () => { clearTimeout(minuterie); minuterie = setTimeout(rafraichir, 250); });
      zone.addEventListener('change', rafraichir);
      rafraichir();
      fenetre(`Modifier · ${n.titre}`, (moi) => {
        const enregistrer = bouton('plein', 'Enregistrer', async () => {
          if (!change()) { moi.fermer(); return; }
          enregistrer.disabled = true;
          try {
            await appel('/api/v1/cerveau/enregistrer', { id: n.id, empreinte: n.empreinte, ...(texte.value !== n.contenu ? { contenu: texte.value } : {}), ...(zone.value !== zoneAvant ? { zone: zone.value } : {}) });
            n.contenu = texte.value; moi.fermer(); bulle('C\'est enregistré dans ton Brain.'); await recharger();
          } catch (e) { enregistrer.disabled = false; bulle(e.message, true); }
        });
        texte.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); enregistrer.click(); } });
        const corps = h('div', { class: 'cerveau-atelier-corps' },
          h('div', { class: 'cerveau-atelier-colonne ecrire' }, h('p', { class: 'cerveau-surtitre' }, trace('crayon'), 'Texte du fichier (Markdown)'), texte),
          h('div', { class: 'cerveau-atelier-colonne voir' }, h('p', { class: 'cerveau-surtitre' }, 'Aperçu'), apercu));
        corps.dataset.vue = 'ecrire';
        // Sur un petit écran, une seule colonne à la fois : deux onglets pour passer de l'une à l'autre.
        const onglets = [['ecrire', 'Écrire'], ['voir', 'Aperçu']].map(([v, nom]) => h('button', { type: 'button', class: 'cerveau-onglet', 'aria-pressed': String(v === 'ecrire'), onclick: () => { clearTimeout(minuterie); rafraichir(); corps.dataset.vue = v; onglets.forEach((o, i) => o.setAttribute('aria-pressed', String((i === 0) === (v === 'ecrire')))); } }, nom));
        return h('div', { class: 'cerveau-atelier' },
          h('div', { class: 'cerveau-atelier-haut' },
            fil(n.dossier, n.id.split('/').pop(), true),
            h('div', { class: 'cerveau-atelier-reglages' }, etiquetteChamp('Zone du cerveau', zone), h('div', { class: 'cerveau-onglets', role: 'group', 'aria-label': 'Écrire ou voir l\'aperçu' }, onglets))),
          corps,
          h('div', { class: 'cerveau-atelier-bas' },
            h('div', { class: 'cerveau-atelier-notes' }, etat, h('span', { class: 'cerveau-aide-champ' }, 'Le bloc entre les lignes « --- » en haut sert au Brain : garde-le. Ctrl + S enregistre.')),
            h('div', { class: 'cerveau-boutons' },
              n.retirable || n.genre === 'agent' ? bouton('', [trace('boite'), 'Retirer (archiver)'], () => { if (change()) { bulle('Enregistre ou annule d\'abord tes modifications.', true); return; } moi.fermer(); retirer(n); }) : null,
              mode === 'accueil' ? bouton('', [iconeCerveau(false), 'Voir en 3D'], () => { if (change()) { bulle('Enregistre ou annule d\'abord tes modifications.', true); return; } moi.fermer(); voyager({ type: 'neurone', id: n.id }); }) : null,
              bouton('', 'Annuler', () => moi.demanderFermeture()), enregistrer)));
      }, { atelier: true, avantFermeture: async () => !change() || confirmer('Fermer sans enregistrer ?', 'Tes modifications ne sont pas enregistrées : elles seront perdues.', 'Fermer sans enregistrer', true) });
      texte.focus(); texte.setSelectionRange(0, 0); texte.scrollTop = 0;
    }

    /** Où poser une note de cette zone : là où vivent déjà ses neurones, sinon la boîte de réception. */
    function dossierConseille(zoneId) {
      const comptes = {};
      for (const n of deLaZone(zoneId)) if (d.dossiers.includes(n.dossier)) comptes[n.dossier] = (comptes[n.dossier] || 0) + 1;
      const meilleur = Object.entries(comptes).sort((a, b) => b[1] - a[1])[0];
      return meilleur ? meilleur[0] : d.dossiers.find((x) => x.endsWith('boite-de-reception')) || d.dossiers[0] || '';
    }
    /** Le nom de dossier que le moteur donnera (même règle que lui : minuscules, sans accents, des tirets). */
    const nomDossier = (v) => v.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    function creation({ zone, titre, dossier: dossierVoulu } = {}) {
      if (!racine || !d) return;
      const genres = [['note', 'Une note (fichier Markdown)'], ...(d.domaines.length ? [['projet', 'Un projet'], ['casquette', 'Une casquette (un rôle)']] : []), ...(d.casquettes.length ? [['agent', 'Un agent']] : [])];
      const genre = choix('Genre de neurone', genres, 'note');
      const champs = h('div', { class: 'cerveau-formulaire' });
      let lire = () => ({});
      const dessinerChamps = () => {
        if (genre.value === 'note') {
          const t = h('input', { class: 'cerveau-champ', type: 'text', maxlength: '120', placeholder: 'Le titre du neurone', 'aria-label': 'Titre' }); t.value = titre || '';
          const z = choixZone(zoneDe(zone || 'identite').id);
          const impose = dossierVoulu !== undefined && d.dossiers.includes(dossierVoulu);
          const dossier = choix('Dossier', d.dossiers.map((x) => [x, x]), impose ? dossierVoulu : dossierConseille(z.value));
          const sousDossier = h('input', { class: 'cerveau-champ', type: 'text', maxlength: '60', placeholder: 'Laisse vide pour ranger dans le dossier choisi', 'aria-label': 'Nouveau sous-dossier (facultatif)' });
          const ou = h('p', { class: 'cerveau-chemin' });
          const direOu = () => { const s = nomDossier(sousDossier.value); ou.textContent = `Sera créé dans : ${d.brain || 'Brain'}/${dossier.value}${s ? `/${s}  (nouveau dossier)` : ''}`; };
          z.addEventListener('change', () => { if (!impose) dossier.value = dossierConseille(z.value); direOu(); });
          dossier.addEventListener('change', direOu); sousDossier.addEventListener('input', direOu); direOu();
          const c = h('textarea', { class: 'cerveau-champ cerveau-texte-moyen', placeholder: 'Ce que tu veux retenir (tu pourras compléter plus tard).', 'aria-label': 'Contenu' });
          champs.replaceChildren(etiquetteChamp('Titre', t), etiquetteChamp('Zone du cerveau', z), etiquetteChamp('Dossier du Brain', dossier), etiquetteChamp('Nouveau sous-dossier (facultatif)', sousDossier, 'Écris un nom pour créer un dossier à l\'intérieur du dossier choisi.'), ou, etiquetteChamp('Contenu', c));
          lire = () => ({ genre: 'note', titre: t.value, zone: z.value, dossier: dossier.value, ...(sousDossier.value.trim() ? { sous_dossier: sousDossier.value } : {}), contenu: c.value });
          return;
        }
        const entreprise = choix('Entreprise', d.domaines.map((x) => [x.id, x.nom]), filtre && d.domaines.some((x) => x.id === filtre) ? filtre : undefined);
        const nom = h('input', { class: 'cerveau-champ', type: 'text', maxlength: '80', placeholder: genre.value === 'agent' ? 'Par exemple : veille-pubs' : 'Son nom', 'aria-label': 'Nom' });
        if (genre.value !== 'agent') {
          champs.replaceChildren(etiquetteChamp('Entreprise', entreprise), etiquetteChamp('Nom', nom), h('p', { class: 'cerveau-aide-champ' }, 'Créé par le moteur, avec ses fichiers et son inscription au registre.'));
          lire = () => ({ genre: genre.value, domaine: entreprise.value, nom: nom.value });
          return;
        }
        const casquette = h('select', { class: 'cerveau-champ', 'aria-label': 'Casquette' });
        const remplir = () => casquette.replaceChildren(...d.casquettes.filter((c) => c.domaine === entreprise.value).map((c) => h('option', { value: c.id }, c.nom)));
        entreprise.addEventListener('change', remplir); remplir();
        const role = h('input', { class: 'cerveau-champ', type: 'text', maxlength: '300', placeholder: 'Ce qu\'il fait, en une phrase', 'aria-label': 'Rôle' });
        champs.replaceChildren(etiquetteChamp('Entreprise', entreprise), etiquetteChamp('Casquette', casquette), etiquetteChamp('Nom de l\'agent', nom), etiquetteChamp('Rôle', role),
          h('p', { class: 'cerveau-aide-champ' }, 'Créé par le moteur, inscrit au registre. Un agent créé ici ne peut ni envoyer, ni payer, ni supprimer.'));
        lire = () => ({ genre: 'agent', domaine: entreprise.value, casquette: casquette.value, nom: nom.value, role: role.value });
      };
      genre.addEventListener('change', dessinerChamps);
      dessinerChamps();
      fenetre('Nouveau neurone', (moi) => {
        const creer = bouton('plein', 'Créer le neurone', async () => {
          creer.disabled = true;
          try {
            const r = await appel('/api/v1/cerveau/creer', { neurone: lire() });
            moi.fermer(); bulle(r.dossier_cree ? `Un nouveau neurone est né, dans le nouveau dossier ${r.dossier_cree}.` : 'Un nouveau neurone est né.');
            await recharger();
            if (neuroneDe(r.cree)) choisir({ type: 'neurone', id: r.cree });
          } catch (e) { creer.disabled = false; bulle(e.message, true); }
        });
        return h('div', { class: 'cerveau-formulaire' }, genres.length > 1 ? etiquetteChamp('Genre', genre) : null, champs, h('div', { class: 'cerveau-boutons' }, creer, bouton('', 'Annuler', () => moi.fermer())));
      });
    }

    async function retirer(n) {
      const agent = n.genre === 'agent';
      const ok = await confirmer(agent ? 'Archiver cet agent ?' : 'Retirer ce neurone ?',
        agent ? `L'agent « ${n.titre.replace(/^Agent · /, '')} » part tout entier dans le dossier archives/ de ton Brain, avec ses missions. Rien n'est effacé.` : `« ${n.titre} » quitte le cerveau et part dans le dossier archives/ de ton Brain. Rien n'est effacé : ton assistant peut le remettre.`,
        'Archiver', true);
      if (!ok) return;
      try { const r = await appel('/api/v1/cerveau/archiver', { id: n.id, confirme: true }); bulle(`Rangé dans ${r.archive}.`); sel = null; await recharger(); } catch (e) { bulle(e.message, true); }
    }

    function nouvelleZone() {
      if (!racine || !d) return;
      const nom = h('input', { class: 'cerveau-champ', type: 'text', maxlength: '60', placeholder: 'Par exemple : Chantiers, Podcast, Jardin…', 'aria-label': 'Nom de la zone' });
      const lobe = choix('Lobe', d.lobes.map((l) => [l.id, l.nom]), lobeOuvert);
      const aide = h('input', { class: 'cerveau-champ', type: 'text', maxlength: '200', placeholder: 'Ce qu\'on y range (facultatif)', 'aria-label': 'Description' });
      fenetre('Nouvelle zone', (moi) => {
        const creer = bouton('plein', 'Ajouter la zone', async () => {
          creer.disabled = true;
          try { const z = await appel('/api/v1/cerveau/zone', { nom: nom.value, lobe: lobe.value, aide: aide.value }); moi.fermer(); bulle('La zone est ajoutée.'); await recharger(); choisir({ type: 'zone', id: z.id }); } catch (e) { creer.disabled = false; bulle(e.message, true); }
        });
        return h('div', { class: 'cerveau-formulaire' },
          h('p', { class: 'cerveau-texte' }, 'Les zones sont les types de neurones. Ajoute les tiennes : elles se rangent dans un des lobes du cerveau.'),
          etiquetteChamp('Nom de la zone', nom), etiquetteChamp('Lobe', lobe), etiquetteChamp('Description', aide),
          h('div', { class: 'cerveau-boutons' }, creer, bouton('', 'Annuler', () => moi.fermer())));
      });
    }
    async function retirerZone(z) {
      const ok = await confirmer('Retirer cette zone ?', `La zone « ${z.nom} » disparaît du cerveau. Ses neurones ne bougent pas : ils retournent dans la zone que leur dossier indique.`, 'Retirer la zone', true);
      if (!ok) return;
      try { await appel('/api/v1/cerveau/retirer-zone', { id: z.id }); bulle('La zone est retirée.'); sel = null; await recharger(); } catch (e) { bulle(e.message, true); }
    }

    // ---------- L'accueil : la mémoire en vignettes, en liste ou en tableau, avant le voyage 3D ----------
    const VUES = [['vignettes', 'Vignettes', 'grille'], ['liste', 'Liste', 'liste'], ['tableau', 'Tableau', 'colonnes']];
    const RANGEMENTS = [['zones', 'Catégories', 'etincelle'], ['dossiers', 'Dossiers', 'dossier']];
    const PERIODES = [['', 'Modifié : toujours'], ['1', 'Modifié aujourd\'hui'], ['7', 'Modifié depuis 7 jours'], ['30', 'Modifié depuis 30 jours'], ['90', 'Modifié depuis 3 mois']];
    const PREFS = 'brain.cerveau.accueil';
    const reglages = { vue: 'vignettes', rangement: 'zones', genre: '', periode: '' };
    try {
      const v = JSON.parse(localStorage.getItem(PREFS) || '{}') || {};
      if (VUES.some((x) => x[0] === v.vue)) reglages.vue = v.vue;
      if (RANGEMENTS.some((x) => x[0] === v.rangement)) reglages.rangement = v.rangement;
      if (typeof v.genre === 'string' && (v.genre === '' || NOM_GENRE[v.genre])) reglages.genre = v.genre;
      if (PERIODES.some((x) => x[0] === v.periode)) reglages.periode = v.periode;
    } catch { /* pas de mémoire locale : les réglages de base */ }
    const retenir = () => { try { localStorage.setItem(PREFS, JSON.stringify(reglages)); } catch { /* vaudra pour cette visite */ } };
    const nav = { lobe: '', zone: '', dossier: '' };
    let texteCherche = '';
    const tri = { col: 'modifie', sens: -1 };

    const genreDe = (n) => (NOM_GENRE[n.genre] ? n.genre : 'note');
    const nomEntreprise = (id) => { const e = entrepriseDe(id); return e ? (brut.domaines.find((x) => x.id === e) || { nom: e }).nom : 'Commun'; };
    const dansDossier = (n, p) => !p || n.dossier === p || n.dossier.startsWith(`${p}/`);
    const filtreActif = () => Boolean(reglages.genre || reglages.periode || texteCherche.trim());
    function filtres(liste) {
      const q = texteCherche.trim().toLowerCase();
      const depuis = reglages.periode ? new Date(Date.now() - (Number(reglages.periode) - 1) * 86400000).toISOString().slice(0, 10) : '';
      return liste.filter((n) => (!reglages.genre || genreDe(n) === reglages.genre) && (!depuis || String(n.modifie || '') >= depuis) && (!q || n.titre.toLowerCase().includes(q) || n.id.toLowerCase().includes(q)));
    }
    /** Les fichiers de l'endroit où l'on est, une fois les filtres passés. */
    function portee() {
      if (reglages.rangement === 'dossiers') return filtres(d.neurones.filter((n) => dansDossier(n, nav.dossier)));
      return filtres(d.neurones.filter((n) => { const z = zoneDe(n.zone); return nav.zone ? z.id === nav.zone : nav.lobe ? z.lobe === nav.lobe : true; }));
    }
    const contexteAccueil = () => (reglages.rangement === 'dossiers' ? (d.dossiers.includes(nav.dossier) ? { dossier: nav.dossier } : {}) : { zone: nav.zone || (d.zones.find((z) => z.lobe === nav.lobe) || { id: 'identite' }).id });

    /** Se déplacer dans l'accueil, comme dans ses fichiers. */
    function allerA(s) {
      if (!s) { nav.lobe = ''; nav.zone = ''; nav.dossier = ''; }
      else if (s.type === 'fantome') { const [zone, titre] = s.id.split('|'); creation({ zone, titre }); return; }
      else if (s.type === 'neurone') {
        const n = neuroneDe(s.id);
        if (n && reglages.rangement === 'dossiers') nav.dossier = n.dossier;
        else if (n) { nav.zone = zoneDe(n.zone).id; nav.lobe = zoneDe(n.zone).lobe; }
        dessinerAccueil();
        if (n) ouvrirFichier(n.id);
        return;
      } else if (s.type === 'dossier') { reglages.rangement = 'dossiers'; nav.dossier = s.id; retenir(); }
      else if (s.type === 'lobe') { reglages.rangement = 'zones'; nav.lobe = s.id; nav.zone = ''; retenir(); }
      else if (s.type === 'zone') { reglages.rangement = 'zones'; nav.zone = s.id; nav.lobe = zoneDe(s.id).lobe; retenir(); }
      dessinerAccueil();
      const page = racine && racine.querySelector('.cerveau-accueil'); if (page) page.scrollTop = 0;
    }
    /** Un étage plus haut (touche Échap). Rend faux quand on est déjà tout en haut. */
    function remonter() {
      if (reglages.rangement === 'dossiers') { if (!nav.dossier) return false; nav.dossier = nav.dossier.includes('/') ? nav.dossier.slice(0, nav.dossier.lastIndexOf('/')) : ''; }
      else if (nav.zone) nav.zone = '';
      else if (nav.lobe) nav.lobe = '';
      else return false;
      dessinerAccueil();
      return true;
    }

    /** Ouvre un fichier pour y travailler : l'atelier de modification, ou la lecture seule s'il est tenu par le moteur. */
    async function ouvrirFichier(id) {
      if (!racine || fenetres.length) return;
      try {
        const complet = await appel(`/api/v1/cerveau/neurone?id=${encodeURIComponent(id)}`);
        if (!racine || fenetres.length) return;
        if (complet.lecture_seule) lecture(complet); else editeur(complet);
      } catch (e) { bulle(e.message, true); }
    }
    function lecture(n) {
      const texte = sansEnTete(n.contenu).trim();
      fenetre(n.titre, (moi) => h('div', { class: 'cerveau-atelier' },
        h('div', { class: 'cerveau-atelier-haut' }, fil(n.dossier, n.id.split('/').pop(), true)),
        h('div', { class: 'cerveau-atelier-apercu cerveau-contenu' }, texte ? prose(texte) : h('p', { class: 'cerveau-vide' }, 'Ce fichier est vide pour l\'instant.')),
        h('div', { class: 'cerveau-atelier-bas' },
          h('div', { class: 'cerveau-atelier-notes' }, h('span', { class: 'cerveau-aide-champ' }, 'Ce fichier est tenu par le moteur : il se lit ici, mais ne se modifie pas à la main.')),
          h('div', { class: 'cerveau-boutons' }, bouton('plein', 'Fermer', () => moi.fermer())))), { atelier: true });
    }
    /** Change la catégorie d'un fichier (carte glissée d'une colonne à l'autre dans le tableau). */
    async function deplacer(id, zone) {
      const n = neuroneDe(id);
      if (!n || zoneDe(n.zone).id === zone || !d.zones.some((z) => z.id === zone)) return;
      try {
        const complet = await appel(`/api/v1/cerveau/neurone?id=${encodeURIComponent(id)}`);
        if (complet.lecture_seule) { bulle('Ce fichier est tenu par le moteur : sa catégorie ne se change pas ici.', true); return; }
        await appel('/api/v1/cerveau/enregistrer', { id, empreinte: complet.empreinte, zone });
        bulle(`« ${n.titre} » est rangé dans « ${zoneDe(zone).nom} ».`);
        await recharger();
      } catch (e) { bulle(e.message, true); }
    }

    const segments = (label, entrees, valeur, surChoix) => h('div', { class: 'cerveau-segments', role: 'group', 'aria-label': label }, entrees.map(([v, nom, icone]) => h('button', { type: 'button', class: 'cerveau-onglet', 'aria-pressed': String(v === valeur), title: nom, onclick: () => surChoix(v) }, icone ? trace(icone) : null, h('span', null, nom))));
    function ariane() {
      const fleche = () => h('span', { class: 'cerveau-etage-fleche', 'aria-hidden': 'true' }, '›');
      const e = [h('button', { type: 'button', class: 'cerveau-etage', onclick: () => allerA(null) }, trace('grille'), 'Accueil')];
      if (reglages.rangement === 'dossiers') {
        const m = nav.dossier ? nav.dossier.split('/') : [];
        m.forEach((nom, i) => e.push(fleche(), h('button', { type: 'button', class: 'cerveau-etage', onclick: () => allerA({ type: 'dossier', id: m.slice(0, i + 1).join('/') }) }, nom)));
      } else {
        const l = nav.lobe && d.lobes.find((x) => x.id === nav.lobe);
        if (l) e.push(fleche(), h('button', { type: 'button', class: 'cerveau-etage', onclick: () => allerA({ type: 'lobe', id: l.id }) }, point(l.couleur), l.nom));
        if (nav.zone) e.push(fleche(), h('button', { type: 'button', class: 'cerveau-etage', onclick: () => allerA({ type: 'zone', id: nav.zone }) }, point(zoneDe(nav.zone).couleur), zoneDe(nav.zone).nom));
      }
      e[e.length - 1].classList.add('ici');
      return h('nav', { class: 'cerveau-fil', 'aria-label': 'Où tu es dans ton cerveau' }, e);
    }

    function dessinerAccueil() {
      if (!racine || !d) return;
      if (nav.zone && !d.zones.some((z) => z.id === nav.zone)) nav.zone = '';
      if (nav.lobe && !d.lobes.some((l) => l.id === nav.lobe)) nav.lobe = '';
      let page = racine.querySelector('.cerveau-accueil');
      if (!page) { page = h('div', { class: 'cerveau-accueil' }); racine.append(page); }
      racine.classList.add('en-accueil');
      const haut = page.scrollTop;
      const choisie = filtre && brut.domaines.find((x) => x.id === filtre);
      const entreprises = brut.domaines.length > 1 ? choix('Voir une seule entreprise', [['', 'Toutes les entreprises'], ...brut.domaines.map((x) => [x.id, x.nom])], choisie ? filtre : '') : null;
      if (entreprises) { entreprises.classList.add('cerveau-filtre'); entreprises.classList.toggle('actif', Boolean(choisie)); entreprises.addEventListener('change', () => filtrer(entreprises.value)); }
      const recherche = h('input', { class: 'cerveau-champ cerveau-recherche', type: 'search', placeholder: 'Chercher un fichier…', 'aria-label': 'Chercher un fichier', maxlength: '80' });
      recherche.value = texteCherche;
      recherche.addEventListener('input', () => { texteCherche = recherche.value; dessinerCorps(); });
      const genres = choix('Type de fichier', [['', 'Tous les types'], ...Object.entries(NOM_GENRE)], reglages.genre);
      genres.classList.add('cerveau-filtre'); genres.classList.toggle('actif', Boolean(reglages.genre));
      genres.addEventListener('change', () => { reglages.genre = genres.value; retenir(); dessinerAccueil(); });
      const periodes = choix('Date de modification', PERIODES, reglages.periode);
      periodes.classList.add('cerveau-filtre'); periodes.classList.toggle('actif', Boolean(reglages.periode));
      periodes.addEventListener('change', () => { reglages.periode = periodes.value; retenir(); dessinerAccueil(); });
      const actives = new Set(d.neurones.map((n) => zoneDe(n.zone).id)).size;
      const ici = reglages.rangement === 'zones' && nav.zone ? { type: 'zone', id: nav.zone } : reglages.rangement === 'zones' && nav.lobe ? { type: 'lobe', id: nav.lobe } : null;
      page.replaceChildren(
        h('header', { class: 'cerveau-accueil-tete' },
          h('div', { class: 'cerveau-titre' },
            h('p', { class: 'cerveau-surtitre' }, iconeCerveau(false), 'Second cerveau'),
            h('h2', null, 'La mémoire de ton entreprise'),
            h('p', { class: 'cerveau-compte' }, `${d.neurones.length} fichier${d.neurones.length > 1 ? 's' : ''} · ${actives} catégorie${actives > 1 ? 's' : ''} remplie${actives > 1 ? 's' : ''}${choisie ? ` · ${choisie.nom} et ce qui est commun à toutes` : ''}`)),
          h('div', { class: 'cerveau-actions' },
            h('div', { class: 'cerveau-chercher' }, recherche),
            h('button', { class: 'cerveau-plein', type: 'button', onclick: () => creation(contexte()) }, trace('plus'), h('span', null, 'Nouveau')),
            h('button', { class: 'cerveau-verre cerveau-vers-3d', type: 'button', title: 'Lancer le voyage en 3D dans ton cerveau', onclick: () => voyager(ici) }, iconeCerveau(true), h('span', null, 'Voyage 3D')),
            h('button', { class: 'cerveau-verre cerveau-fermer', type: 'button', title: 'Fermer (Échap)', 'aria-label': 'Fermer le cerveau', onclick: fermer }, trace('croix')))),
        h('div', { class: 'cerveau-accueil-outils' },
          ariane(),
          h('div', { class: 'cerveau-accueil-reglages' },
            segments('Ranger par', RANGEMENTS, reglages.rangement, (v) => { reglages.rangement = v; retenir(); dessinerAccueil(); }),
            segments('Vue', VUES, reglages.vue, (v) => { reglages.vue = v; retenir(); dessinerAccueil(); }),
            entreprises, genres, periodes,
            reglages.genre || reglages.periode ? h('button', { type: 'button', class: 'cerveau-puce', onclick: () => { reglages.genre = ''; reglages.periode = ''; retenir(); dessinerAccueil(); } }, trace('croix'), 'Enlever les filtres') : null)),
        h('div', { class: 'cerveau-accueil-corps' }));
      dessinerCorps();
      page.scrollTop = haut;
    }

    // Un dessin par catégorie : des traits simples, tracés par la page (rien à télécharger). Une catégorie ajoutée par
    // la personne reçoit l'étincelle.
    const DESSINS = {
      identite: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0',
      niche: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
      marque: 'M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3A4.7 4.7 0 0 0 21 9.8C21 6 17 3 12 3z M7.5 11.5h.01 M9.5 7.5h.01 M14.5 7.5h.01',
      objectifs: 'M5 21V4 M5 4h13l-3 4 3 4H5',
      offres: 'M4 11h16v9H4z M3 7h18v4H3z M12 7v13 M12 7c-1.5-3-5-3-5-1s2.5 1 5 1z M12 7c1.5-3 5-3 5-1s-2.5 1-5 1z',
      produits: 'M12 3l8 4.5v9L12 21l-8-4.5v-9z M4 7.5l8 4.5 8-4.5 M12 12v9',
      prix: 'M3 12V4h8l10 10-8 8z M7.5 8.5h.01',
      preuves: 'M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z',
      clients: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M2.5 20a6.5 6.5 0 0 1 13 0 M16 4.3a3.5 3.5 0 0 1 0 6.4 M18 14.5a6.5 6.5 0 0 1 3.5 5.5',
      concurrence: 'M4 8h13 M14 4l4 4-4 4 M20 16H7 M10 12l-4 4 4 4',
      faq: 'M4 5h16v11H10l-6 4z M10 9a2 2 0 1 1 3 1.7c-.6.4-1 .8-1 1.3 M12 14h.01',
      experience: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
      contenu: 'M4 5h16v14H4z M4 10h16 M9 10v9 M12.5 13.5h4 M12.5 16h3',
      acquisition: 'M4 10v4h3l8 4V6l-8 4z M18 9a4 4 0 0 1 0 6 M7 14v4h3',
      tunnels: 'M3 5h18l-7 8v6l-4-2v-4z',
      emailing: 'M3 6h18v12H3z M3 7l9 6 9-6',
      site: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M3 12h18 M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z',
      lancement: 'M12 3c3 2 5 5.5 5 9.5L15 16H9l-2-3.5C7 8.5 9 5 12 3z M12 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z M9 16l-2 4 3-1 M15 16l2 4-3-1 M12 16v4',
      vente: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
      process: 'M4 12a8 8 0 0 1 14-5.3L20 9 M20 4v5h-5 M20 12a8 8 0 0 1-14 5.3L4 15 M4 20v-5h5',
      equipe: 'M12 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M19 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M12 8v4 M12 12l-5 3.2 M12 12l5 3.2',
      outils: 'M4 7h10 M18 7h2 M16 5v4 M4 17h4 M12 17h8 M10 15v4 M4 12h2 M10 12h10 M8 10v4',
      ia: 'M6 8h12v10H6z M12 8V4 M12 4h.01 M3 12v3 M21 12v3 M9.5 12.5h.01 M14.5 12.5h.01 M9.5 15.5h5',
      finances: 'M4 20V4 M4 20h16 M8 16v-4 M12 16V8 M16 16v-6 M20 16v-9',
      juridique: 'M12 4v16 M7 20h10 M5 7h14 M5 7l-2.5 6a2.5 2.5 0 0 0 5 0z M19 7l-2.5 6a2.5 2.5 0 0 0 5 0z',
      ressources: 'M5 4h13a1 1 0 0 1 1 1v15H7a2 2 0 0 1 0-4h12 M5 18V6a2 2 0 0 1 2-2 M9 8h6',
      autre: 'M4 4h7v7H4z M17 20a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M17.5 4l3.5 6h-7z M4 16h7 M4 19.5h5',
    };
    const dessin = (zone, fond) => svg('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: fond ? 'cerveau-dessin fond' : 'cerveau-dessin' }, svg('path', { d: DESSINS[zone] || TRACES.etincelle }));
    /** L'image d'une catégorie : son dessin, en grand au fond et net devant, sur un aplat à sa couleur. */
    const image = (z, classe, ...enfants) => colore(h('span', { class: classe, 'aria-hidden': 'true' }, dessin(z.id, true), dessin(z.id, false), ...enfants), z.couleur);

    // Les vignettes.
    const colore = (e, couleur) => { e.style.setProperty('--c', couleur); return e; };
    const carteFichier = (n, glisse) => {
      const z = zoneDe(n.zone);
      const b = colore(h('button', { type: 'button', class: 'cerveau-carte fichier', title: n.id, onclick: () => ouvrirFichier(n.id) },
        h('span', { class: 'cerveau-carte-sur' }, point(z.couleur), z.nom),
        h('strong', null, n.titre),
        h('span', { class: 'cerveau-carte-bas' }, h('span', { class: 'cerveau-etiquette' }, NOM_GENRE[genreDe(n)]), h('span', { class: 'cerveau-etiquette' }, nomEntreprise(n.id)), n.modifie ? h('span', { class: 'cerveau-carte-date' }, ui.jourLisible(n.modifie)) : null)), z.couleur);
      if (glisse) { b.draggable = true; b.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', n.id); e.dataTransfer.effectAllowed = 'move'; }); }
      return b;
    };
    const carteZone = (z, nombre) => colore(h('button', { type: 'button', class: `cerveau-carte zone${nombre ? '' : ' vide'}`, onclick: () => allerA({ type: 'zone', id: z.id }) },
      image(z, 'cerveau-carte-image', nombre ? null : h('span', { class: 'cerveau-carte-ruban' }, 'À remplir')),
      h('strong', null, z.nom),
      z.aide ? h('span', { class: 'cerveau-carte-aide' }, z.aide) : null,
      h('span', { class: 'cerveau-carte-bas' }, h('span', { class: 'cerveau-carte-date' }, nombre ? `${nombre} fichier${nombre > 1 ? 's' : ''}` : 'Aucun fichier pour l\'instant'))), z.couleur);
    const carteDossier = (chemin, nom, nombre) => colore(h('button', { type: 'button', class: 'cerveau-carte dossier', title: chemin, onclick: () => allerA({ type: 'dossier', id: chemin }) },
      h('span', { class: 'cerveau-carte-pastille' }, trace('dossier')), h('strong', null, nom),
      h('span', { class: 'cerveau-carte-bas' }, h('span', { class: 'cerveau-carte-date' }, `${nombre} fichier${nombre > 1 ? 's' : ''}`))), '#a5b4fc');
    const carteAjout = (texte, action) => h('button', { type: 'button', class: 'cerveau-carte ajout', onclick: action }, trace('plus'), h('span', null, texte));
    const section = (nom, couleur, nombre, action) => h('div', { class: 'cerveau-section' }, action ? h('button', { type: 'button', class: 'cerveau-section-titre', onclick: action }, point(couleur), nom, h('span', { class: 'cerveau-etage-fleche', 'aria-hidden': 'true' }, '›')) : h('p', { class: 'cerveau-section-titre' }, point(couleur), nom), h('span', { class: 'cerveau-nombre' }, nombre));
    const grille = (cartes, large) => h('div', { class: large ? 'cerveau-grille large' : 'cerveau-grille' }, cartes);
    const rien = (texte) => h('p', { class: 'cerveau-vide cerveau-accueil-vide' }, texte);
    /** Les sous-dossiers directs d'un dossier : [chemin, nom]. */
    function sousDossiers(p) {
      const prefixe = p ? `${p}/` : ''; const noms = new Set();
      for (const x of [...d.neurones.map((n) => n.dossier), ...d.dossiers]) if (x && x !== p && x.startsWith(prefixe)) noms.add(x.slice(prefixe.length).split('/')[0]);
      return [...noms].sort().map((nom) => [prefixe + nom, nom]);
    }

    function vueVignettes(liste) {
      if (reglages.rangement === 'dossiers') {
        const p = nav.dossier;
        const dossiers = sousDossiers(p).map(([chemin, nom]) => [chemin, nom, liste.filter((n) => dansDossier(n, chemin)).length]).filter((x) => !filtreActif() || x[2]);
        const ici = liste.filter((n) => n.dossier === p);
        const ajout = d.dossiers.includes(p) && !filtreActif() ? carteAjout('Nouveau fichier ici', () => creation({ dossier: p })) : null;
        return [dossiers.length ? [section('Dossiers', '#a5b4fc', dossiers.length), grille(dossiers.map((x) => carteDossier(...x)))] : null,
          section('Fichiers', '#a5b4fc', ici.length),
          ici.length || ajout ? grille([...ici.map((n) => carteFichier(n)), ajout]) : rien(filtreActif() ? 'Aucun fichier de ce dossier ne correspond aux filtres.' : 'Aucun fichier Markdown directement dans ce dossier.')];
      }
      if (nav.zone) {
        const z = zoneDe(nav.zone); const manquants = filtreActif() ? [] : (suggestions()[z.id] || []);
        return [h('div', { class: 'cerveau-bandeau' }, image(z, 'cerveau-bandeau-image'), h('div', { class: 'cerveau-bandeau-texte' }, h('h3', null, z.nom), z.aide ? h('p', null, z.aide) : null, h('span', { class: 'cerveau-carte-date' }, `${liste.length} fichier${liste.length > 1 ? 's' : ''}`))),
          grille([...liste.map((n) => carteFichier(n)), carteAjout('Nouveau fichier', () => creation({ zone: z.id }))]),
          !liste.length && filtreActif() ? rien('Aucun fichier de cette catégorie ne correspond aux filtres.') : null,
          manquants.length ? [section('Idées de fichiers à créer', z.couleur, manquants.length), grille(manquants.map((titre) => carteAjout(titre, () => creation({ zone: z.id, titre }))))] : null,
          z.perso ? h('div', { class: 'cerveau-boutons' }, bouton('', 'Retirer cette catégorie', () => retirerZone(z))) : null];
      }
      if (filtreActif()) return [section('Résultats', '#a5b4fc', liste.length), liste.length ? grille(liste.slice(0, 150).map((n) => carteFichier(n))) : rien('Aucun fichier ne correspond.')];
      const parZone = (id) => liste.filter((n) => zoneDe(n.zone).id === id).length;
      return d.lobes.filter((l) => !nav.lobe || l.id === nav.lobe).map((l) => {
        const zones = d.zones.filter((z) => z.lobe === l.id);
        return [section(l.nom, l.couleur, zones.reduce((s, z) => s + parZone(z.id), 0), nav.lobe ? null : () => allerA({ type: 'lobe', id: l.id })), grille([...zones.map((z) => carteZone(z, parZone(z.id))), nav.lobe ? carteAjout('Nouvelle catégorie', nouvelleZone) : null], true)];
      });
    }

    function vueListe(liste) {
      const colonnes = [['titre', 'Titre'], ['zone', 'Catégorie'], ['entreprise', 'Entreprise'], ['genre', 'Type'], ['dossier', 'Dossier'], ['modifie', 'Modifié']];
      const valeur = { titre: (n) => n.titre.toLowerCase(), zone: (n) => zoneDe(n.zone).nom.toLowerCase(), entreprise: (n) => nomEntreprise(n.id).toLowerCase(), genre: (n) => NOM_GENRE[genreDe(n)], dossier: (n) => n.dossier, modifie: (n) => String(n.modifie || '') };
      if (!liste.length) return [rien(filtreActif() ? 'Aucun fichier ne correspond.' : 'Aucun fichier ici pour l\'instant.')];
      const tries = [...liste].sort((a, b) => { const x = valeur[tri.col](a); const y = valeur[tri.col](b); return x === y ? a.titre.localeCompare(b.titre) : (x < y ? -1 : 1) * tri.sens; });
      const MAX = 400;
      const tete = h('tr', null, colonnes.map(([c, nom]) => h('th', { scope: 'col', class: `col-${c}`, 'aria-sort': tri.col === c ? (tri.sens > 0 ? 'ascending' : 'descending') : 'none' },
        h('button', { type: 'button', onclick: () => { if (tri.col === c) tri.sens = -tri.sens; else { tri.col = c; tri.sens = c === 'modifie' ? -1 : 1; } dessinerCorps(); } }, nom, tri.col === c ? h('span', { 'aria-hidden': 'true' }, tri.sens > 0 ? ' ↑' : ' ↓') : null))));
      const lignes = tries.slice(0, MAX).map((n) => {
        const z = zoneDe(n.zone);
        return h('tr', { onclick: () => ouvrirFichier(n.id) },
          h('td', { class: 'col-titre' }, h('button', { type: 'button', title: n.id, onclick: (e) => { e.stopPropagation(); ouvrirFichier(n.id); } }, n.titre)),
          h('td', { class: 'col-zone' }, h('span', { class: 'cerveau-table-zone' }, point(z.couleur), z.nom)),
          h('td', { class: 'col-entreprise' }, nomEntreprise(n.id)),
          h('td', { class: 'col-genre' }, NOM_GENRE[genreDe(n)]),
          h('td', { class: 'col-dossier' }, n.dossier || 'racine du Brain'),
          h('td', { class: 'col-modifie' }, n.modifie ? ui.jourLisible(n.modifie) : ''));
      });
      return [h('div', { class: 'cerveau-table-cadre' }, h('table', { class: 'cerveau-table' }, h('thead', null, tete), h('tbody', null, lignes))),
        tries.length > MAX ? rien(`Les ${MAX} premiers fichiers sur ${tries.length} : affine avec la recherche ou les filtres.`) : null];
    }

    function vueTableau(liste) {
      let colonnes; let aide = '';
      if (reglages.rangement === 'dossiers') {
        const p = nav.dossier; const ici = liste.filter((n) => n.dossier === p);
        colonnes = [...(ici.length ? [{ nom: 'Dans ce dossier', couleur: '#ffffff', cartes: ici }] : []), ...sousDossiers(p).map(([chemin, nom]) => ({ nom, couleur: '#a5b4fc', cartes: liste.filter((n) => dansDossier(n, chemin)), action: () => allerA({ type: 'dossier', id: chemin }) }))];
      } else if (nav.zone) {
        colonnes = [{ nom: 'Commun à toutes', couleur: '#ffffff', cartes: liste.filter((n) => !entrepriseDe(n.id)) }, ...brut.domaines.filter((x) => !filtre || x.id === filtre).map((x) => ({ nom: x.nom, couleur: '#a5b4fc', cartes: liste.filter((n) => entrepriseDe(n.id) === x.id) }))];
      } else if (nav.lobe) {
        colonnes = d.zones.filter((z) => z.lobe === nav.lobe).map((z) => ({ nom: z.nom, couleur: z.couleur, zone: z.id, cartes: liste.filter((n) => zoneDe(n.zone).id === z.id), action: () => allerA({ type: 'zone', id: z.id }) }));
        aide = 'Glisse une carte d\'une colonne à l\'autre pour la changer de catégorie.';
      } else {
        colonnes = d.lobes.map((l) => ({ nom: l.nom, couleur: l.couleur, cartes: liste.filter((n) => zoneDe(n.zone).lobe === l.id), action: () => allerA({ type: 'lobe', id: l.id }) }));
        aide = 'Ouvre une colonne pour ranger ses fichiers par catégorie.';
      }
      if (filtreActif()) colonnes = colonnes.filter((c) => c.cartes.length);
      if (!colonnes.length) return [rien(filtreActif() ? 'Aucun fichier ne correspond.' : 'Rien à ranger ici pour l\'instant.')];
      const MAX = 40;
      return [aide && !filtreActif() ? h('p', { class: 'cerveau-vide cerveau-accueil-aide' }, aide) : null,
        h('div', { class: 'cerveau-tableau' }, colonnes.map((c) => {
          const col = colore(h('section', { class: c.zone ? 'cerveau-colonne par-zone' : 'cerveau-colonne' },
            h('header', null, c.action ? h('button', { type: 'button', class: 'cerveau-section-titre', onclick: c.action }, point(c.couleur), c.nom) : h('p', { class: 'cerveau-section-titre' }, point(c.couleur), c.nom), h('span', { class: 'cerveau-nombre' }, c.cartes.length)),
            h('div', { class: 'cerveau-colonne-cartes' }, c.cartes.slice(0, MAX).map((n) => carteFichier(n, Boolean(c.zone))),
              c.cartes.length > MAX ? h('p', { class: 'cerveau-vide' }, `+ ${c.cartes.length - MAX} autres : ouvre la colonne, ou passe en liste.`) : null,
              !c.cartes.length ? h('p', { class: 'cerveau-vide' }, c.zone ? 'Dépose une carte ici.' : 'Vide.') : null)), c.couleur);
          if (c.zone) {
            col.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; col.classList.add('cible'); });
            col.addEventListener('dragleave', (e) => { if (!col.contains(e.relatedTarget)) col.classList.remove('cible'); });
            col.addEventListener('drop', (e) => { e.preventDefault(); col.classList.remove('cible'); deplacer(e.dataTransfer.getData('text/plain'), c.zone); });
          }
          return col;
        }))];
    }

    function dessinerCorps() {
      const corps = racine && racine.querySelector('.cerveau-accueil-corps');
      if (!corps) return;
      const liste = portee();
      const blocs = reglages.vue === 'liste' ? vueListe(liste) : reglages.vue === 'tableau' ? vueTableau(liste) : vueVignettes(liste);
      corps.className = `cerveau-accueil-corps vue-${reglages.vue}`;
      corps.replaceChildren(...blocs.flat(3).filter(Boolean));
    }

    return { cerveau: { ouvrir, icone: iconeCerveau } };
  });
})();
