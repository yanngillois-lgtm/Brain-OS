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
    const TRACES = { croix: 'M6 6l12 12 M18 6L6 18', plus: 'M12 5v14 M5 12h14', crayon: 'M4 20h4L19 9l-4-4L4 16z M13.5 6.5l4 4', boite: 'M4 7h16v4H4z M6 11v8h12v-8 M10 15h4', loupe: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M20 20l-4-4', etincelle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z', retour: 'M15 6l-6 6 6 6' };
    const trace = (nom) => svg('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, svg('path', { d: TRACES[nom] }));

    // ---------- L'état de la vue ----------
    let racine = null; let d = null; let sel = null; let scene3d = null; let lobeOuvert = null; let retourFocus = null; let jeton = 0;
    const fenetres = [];
    const NOM_GENRE = { agent: 'Agent', casquette: 'Casquette', projet: 'Projet', entreprise: 'Entreprise', memoire: 'Mémoire', decisions: 'Décisions', note: 'Note' };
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
      const toile = h('div', { class: 'cerveau-espace', 'aria-label': 'Cerveau numérique en 3D de ton Brain' });
      racine = h('div', { class: 'cerveau', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Le cerveau de ton Brain' },
        h('div', { class: 'cerveau-lueur' }), toile, h('div', { class: 'cerveau-infobulle', hidden: true }),
        h('div', { class: 'cerveau-tete' }), h('div', { class: 'cerveau-bas' }), h('p', { class: 'cerveau-attente' }, 'Le cerveau s\'éveille…'));
      document.body.append(racine);
      document.body.classList.add('cerveau-ouvert');
      document.addEventListener('keydown', surTouche, true);
      const moi = (jeton += 1);
      try {
        d = await appel('/api/v1/cerveau');
        if (!racine || moi !== jeton) return;
        lobeOuvert = lobeOuvert && d.lobes.some((l) => l.id === lobeOuvert) ? lobeOuvert : d.lobes[0].id;
        dessiner();
        try {
          const { creerScene } = await import('/cerveau-scene.js');
          if (!racine || moi !== jeton) return;
          scene3d = creerScene(toile, d.lobes, choisir, survol);
          scene3d.poser(d, suggestions());
        } catch (e) {
          // Sans 3D (carte graphique absente ou trop ancienne), tout reste utilisable par les zones et les listes.
          toile.replaceChildren(h('p', { class: 'cerveau-sans-3d' }, 'L\'animation 3D ne peut pas s\'afficher sur cet appareil. Tu peux quand même tout explorer avec les zones ci-dessous.'));
        }
        racine.querySelector('.cerveau-attente').remove();
        const fermeture = racine.querySelector('.cerveau-fermer'); if (fermeture) fermeture.focus();
      } catch (e) { fermer(); bulle(e.message, true); }
    }
    function fermer() {
      if (!racine) return;
      jeton += 1;
      document.removeEventListener('keydown', surTouche, true);
      if (scene3d) { try { scene3d.liberer(); } catch { /* la scène est déjà partie */ } scene3d = null; }
      racine.remove(); racine = null; sel = null; fenetres.length = 0;
      document.body.classList.remove('cerveau-ouvert');
      if (retourFocus && retourFocus.focus) retourFocus.focus();
    }
    function surTouche(e) {
      if (e.key !== 'Escape') return;
      e.preventDefault(); e.stopPropagation();
      if (fenetres.length) fenetres[fenetres.length - 1].demanderFermeture();
      else if (sel) choisir(null);
      else fermer();
    }
    async function recharger() {
      d = await appel('/api/v1/cerveau');
      if (!racine) return;
      if (sel && (sel.type === 'zone' ? !d.zones.some((z) => z.id === sel.id) : !neuroneDe(sel.id))) sel = null;
      if (scene3d) { scene3d.poser(d, suggestions()); scene3d.choisir(sel); }
      dessiner();
    }

    // ---------- Choisir une zone ou un neurone ----------
    function choisir(s) {
      if (!racine || fenetres.length) return;
      // Neurone suggéré (fantôme) : on ouvre la création avec son titre, sans changer de zone.
      if (s && s.type === 'fantome') { const [zone, titre] = s.id.split('|'); creation({ zone, titre }); return; }
      sel = s;
      if (sel && sel.type === 'zone') lobeOuvert = zoneDe(sel.id).lobe;
      if (scene3d) scene3d.choisir(sel);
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
      const actives = new Set(d.neurones.map((n) => zoneDe(n.zone).id)).size;
      const connexions = d.liens.length + d.liens_zones.length + d.neurones.length;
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
          d.total > d.neurones.length ? h('p', { class: 'cerveau-compte' }, `Ton Brain compte ${d.total} fichiers : les ${d.neurones.length} premiers sont affichés.`) : null),
        h('div', { class: 'cerveau-actions' },
          h('div', { class: 'cerveau-chercher' }, recherche, trouves),
          h('button', { class: 'cerveau-verre', type: 'button', title: 'Ajouter une zone à toi', onclick: nouvelleZone }, trace('etincelle'), h('span', null, 'Zone')),
          h('button', { class: 'cerveau-plein', type: 'button', onclick: () => creation({ zone: sel && sel.type === 'zone' ? sel.id : sel && neuroneDe(sel.id) ? zoneDe(neuroneDe(sel.id).zone).id : 'identite' }) }, trace('plus'), h('span', null, 'Nouveau neurone')),
          h('button', { class: 'cerveau-verre cerveau-fermer', type: 'button', title: 'Quitter le voyage (Échap)', 'aria-label': 'Quitter le voyage', onclick: fermer }, trace('croix'))));
      const bas = racine.querySelector('.cerveau-bas');
      bas.className = `cerveau-bas${sel ? ' panneau' : ''}`;
      if (!sel) bas.replaceChildren(rail());
      else if (sel.type === 'zone') bas.replaceChildren(cadre(panneauZone(zoneDe(sel.id))));
      else bas.replaceChildren(cadre(panneauNeurone(neuroneDe(sel.id))));
    }
    const cadre = (contenu) => h('div', { class: 'cerveau-panneau' }, h('button', { class: 'cerveau-panneau-fermer', type: 'button', 'aria-label': 'Fermer le panneau', onclick: () => choisir(null) }, trace('croix')), contenu);

    /** Barre de navigation : les lobes, puis les zones du lobe choisi (raccourcis de vol). */
    function rail() {
      const compte = (id) => deLaZone(id).length;
      return h('div', { class: 'cerveau-rail' },
        h('p', { class: 'cerveau-aide' }, 'Glisse pour voyager · pince ou molette pour plonger · touche une zone ou un neurone'),
        h('div', { class: 'cerveau-lobes', role: 'tablist', 'aria-label': 'Lobes du cerveau' }, d.lobes.map((l) => {
          const total = d.zones.filter((z) => z.lobe === l.id).reduce((n, z) => n + compte(z.id), 0);
          const b = h('button', { type: 'button', role: 'tab', class: 'cerveau-lobe', 'aria-selected': String(lobeOuvert === l.id), onclick: () => { lobeOuvert = l.id; dessiner(); } }, point(l.couleur), l.nom, h('span', { class: 'cerveau-nombre' }, total));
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
        h('div', { class: 'cerveau-puces' }, h('span', { class: 'cerveau-etiquette' }, NOM_GENRE[n.genre] || 'Note'), n.modifie ? h('span', { class: 'cerveau-etiquette' }, `Modifié le ${ui.jourLisible(n.modifie)}`) : null, n.lecture_seule ? h('span', { class: 'cerveau-etiquette' }, 'Lecture seule') : null),
        h('p', { class: 'cerveau-chemin' }, n.id),
        corps,
        h('p', { class: 'cerveau-surtitre' }, `Connexions · ${liens.length}`),
        liens.length ? h('div', { class: 'cerveau-liste' }, liens.map((l) => h('button', { type: 'button', class: 'cerveau-ligne', onclick: () => choisir({ type: 'neurone', id: l.id }) }, point(zoneDe(l.zone).couleur), h('span', { class: 'cerveau-ligne-titre' }, l.titre))))
          : h('p', { class: 'cerveau-vide' }, 'Écris un lien vers un autre fichier, par exemple [[son-nom]], pour créer une connexion.'),
        actions);
    }

    // ---------- Les fenêtres : modifier, créer, confirmer ----------
    function fenetre(titre, contenu, { large = false, avantFermeture } = {}) {
      const voile = h('div', { class: 'cerveau-voile' });
      const boite = h('div', { class: `cerveau-fenetre${large ? ' large' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': titre });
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

    /** L'éditeur d'un neurone : le texte Markdown du fichier, tel qu'il est sur le disque, et sa zone. */
    function editeur(n) {
      const texte = h('textarea', { class: 'cerveau-champ cerveau-texte-long', spellcheck: 'true', 'aria-label': 'Contenu du fichier (Markdown)' });
      texte.value = n.contenu;
      const zone = choixZone(zoneDe(n.zone).id);
      const zoneAvant = zone.value;
      const change = () => texte.value !== n.contenu || zone.value !== zoneAvant;
      fenetre(`Modifier · ${n.titre}`, (moi) => {
        const enregistrer = bouton('plein', 'Enregistrer', async () => {
          if (!change()) { moi.fermer(); return; }
          enregistrer.disabled = true;
          try {
            await appel('/api/v1/cerveau/enregistrer', { id: n.id, empreinte: n.empreinte, ...(texte.value !== n.contenu ? { contenu: texte.value } : {}), ...(zone.value !== zoneAvant ? { zone: zone.value } : {}) });
            n.contenu = texte.value; moi.fermer(); bulle('C\'est enregistré dans ton Brain.'); await recharger();
          } catch (e) { enregistrer.disabled = false; bulle(e.message, true); }
        });
        return h('div', { class: 'cerveau-formulaire' },
          h('p', { class: 'cerveau-chemin' }, n.id),
          etiquetteChamp('Zone du cerveau', zone),
          etiquetteChamp('Contenu (Markdown)', texte, 'C\'est le fichier tel qu\'il est dans ton dossier. Le bloc entre les lignes « --- » en haut sert au Brain : garde-le.'),
          h('div', { class: 'cerveau-boutons' }, enregistrer, bouton('', 'Annuler', () => moi.demanderFermeture())));
      }, { large: true, avantFermeture: async () => !change() || confirmer('Fermer sans enregistrer ?', 'Tes modifications ne sont pas enregistrées : elles seront perdues.', 'Fermer sans enregistrer', true) });
    }

    /** Où poser une note de cette zone : là où vivent déjà ses neurones, sinon la boîte de réception. */
    function dossierConseille(zoneId) {
      const comptes = {};
      for (const n of deLaZone(zoneId)) if (d.dossiers.includes(n.dossier)) comptes[n.dossier] = (comptes[n.dossier] || 0) + 1;
      const meilleur = Object.entries(comptes).sort((a, b) => b[1] - a[1])[0];
      return meilleur ? meilleur[0] : d.dossiers.find((x) => x.endsWith('boite-de-reception')) || d.dossiers[0] || '';
    }
    function creation({ zone, titre } = {}) {
      if (!racine || !d) return;
      const genres = [['note', 'Une note (fichier Markdown)'], ...(d.domaines.length ? [['projet', 'Un projet'], ['casquette', 'Une casquette (un rôle)']] : []), ...(d.casquettes.length ? [['agent', 'Un agent']] : [])];
      const genre = choix('Genre de neurone', genres, 'note');
      const champs = h('div', { class: 'cerveau-formulaire' });
      let lire = () => ({});
      const dessinerChamps = () => {
        if (genre.value === 'note') {
          const t = h('input', { class: 'cerveau-champ', type: 'text', maxlength: '120', placeholder: 'Le titre du neurone', 'aria-label': 'Titre' }); t.value = titre || '';
          const z = choixZone(zoneDe(zone || 'identite').id);
          const dossier = choix('Dossier', d.dossiers.map((x) => [x, x]), dossierConseille(z.value));
          z.addEventListener('change', () => { dossier.value = dossierConseille(z.value); });
          const c = h('textarea', { class: 'cerveau-champ cerveau-texte-moyen', placeholder: 'Ce que tu veux retenir (tu pourras compléter plus tard).', 'aria-label': 'Contenu' });
          champs.replaceChildren(etiquetteChamp('Titre', t), etiquetteChamp('Zone du cerveau', z), etiquetteChamp('Dossier du Brain', dossier, 'Le fichier sera créé dans ce dossier.'), etiquetteChamp('Contenu', c));
          lire = () => ({ genre: 'note', titre: t.value, zone: z.value, dossier: dossier.value, contenu: c.value });
          return;
        }
        const entreprise = choix('Entreprise', d.domaines.map((x) => [x.id, x.nom]));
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
            moi.fermer(); bulle('Un nouveau neurone est né.');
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

    return { cerveau: { ouvrir, icone: iconeCerveau } };
  });
})();
