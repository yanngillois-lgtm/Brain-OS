/* Brain OS — l'univers Ideas : la boîte « à trier », un tableau par catégorie, et la fiche d'une idée.
   Ce fichier se charge avant app.js, qui lui passe ses outils (h, appel, bulle…) au démarrage. */
(function () {
  'use strict';
  window.BrainModules = window.BrainModules || [];
  window.BrainModules.push(function (ui) {
    const { h, appel, bulle, entete, scene, etat, rafraichir, colonnes } = ui;
    const TOUTES = 'toutes'; const A_TRIER = 'a-trier';
    etat.ideesCategorie = etat.ideesCategorie || TOUTES;
    etat.ideesVue = etat.ideesVue || 'tableau';
    etat.ideesDomaine = etat.ideesDomaine || '';
    etat.ideeOuverte = etat.ideeOuverte || null;

    const FINIS = ['realisee', 'abandonnee', 'publie'];
    const NOM_STATUT = { nouvelle: 'Nouvelle', gardee: 'Gardée', planifiee: 'Planifiée', realisee: 'Réalisée', 'en-sommeil': 'En sommeil', abandonnee: 'Abandonnée', 'a-trier': 'À trier', idee: 'Idée', 'en-production': 'En production', pret: 'Prêt', publie: 'Publié' };
    const tableDe = (l) => (String(l.id).startsWith('c-') ? 'contenus' : 'idees');
    const court = (t, n) => { const s = String(t || ''); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };
    const option = (valeur, nom, choisi) => { const o = h('option', { value: valeur }, nom); if (choisi) o.selected = true; return o; };
    const liste = (classe, valeur, choix, label) => { const s = h('select', { class: classe, 'aria-label': label }, choix.map(([v, n]) => option(v, n, v === valeur))); s.value = valeur; return s; };
    async function changer(id, changement, message) {
      try { await appel('/api/v1/idees/modifier', { id, changement }); bulle(message || 'C\'est noté.'); await rafraichir(); await page(); } catch (e) { bulle(e.message, true); }
    }
    const ouvrir = (id) => { etat.ideeOuverte = id; etat.ideesTri = false; page(); };
    // Ranger une idée : dans une catégorie, ou en idée de contenu (qui demande une entreprise).
    async function enContenu(l, domaine) {
      try { const r = await appel('/api/v1/idees/en-contenu', { id: l.id, domaine }); bulle(r.doublon ? 'Ce contenu existait déjà : son signal monte.' : 'Passée dans les contenus.'); await rafraichir(); await page(); return r; } catch (e) { bulle(e.message, true); return null; }
    }
    /** L'entreprise d'une idée de contenu si elle est évidente, sinon rien (il faut la demander). */
    const entrepriseEvidente = (l, d) => l.domaine || etat.ideesDomaine || (d.domaines.length === 1 ? d.domaines[0].id : '');

    // ---------- La liste : boîte, toutes, ou une catégorie ----------
    function puces(d) {
      const t = d.tableau;
      const entrees = [[TOUTES, 'Toutes', t.total], [A_TRIER, 'À trier', t.a_trier], ...t.categories.map((c) => [c.id, c.nom, c.en_cours])];
      return h('div', { class: 'idees-categories', role: 'group', 'aria-label': 'Catégories' }, entrees.map(([id, nom, n]) => h('button', { type: 'button', class: 'puce', 'aria-pressed': String(etat.ideesCategorie === id), onclick: () => { etat.ideesCategorie = id; etat.ideeOuverte = null; etat.ideesTri = false; rafraichir().then(page); } }, nom, n ? h('span', { class: 'compte' }, n) : null)));
    }
    function capture(d, categorie) {
      const champ = h('input', { class: 'champ', type: 'text', maxlength: '300', placeholder: categorie ? `Une idée pour « ${categorie.nom} » ?` : 'Une idée ? Écris-la, tu la rangeras ensuite.', 'aria-label': 'Nouvelle idée' });
      // Une idée de contenu se rattache toujours à une entreprise : on la demande ici.
      const entreprise = categorie && categorie.entreprise_obligatoire ? liste('champ', etat.ideesDomaine || (d.domaines[0] && d.domaines[0].id) || '', d.domaines.map((x) => [x.id, x.nom]), 'Entreprise') : null;
      const f = h('form', { class: 'formulaire' }, champ, entreprise, h('button', { class: 'bouton plein', type: 'submit' }, 'Ajouter'));
      f.addEventListener('submit', async (e) => {
        e.preventDefault(); const titre = champ.value.trim(); if (!titre) return;
        const idee = { titre, ...(categorie ? { categorie: categorie.id } : {}), ...(entreprise ? { domaine: entreprise.value } : etat.ideesDomaine ? { domaine: etat.ideesDomaine } : {}) };
        try {
          const r = await appel('/api/v1/idees/ajouter', { idee });
          bulle(r.doublons.length ? 'Cette idée existait déjà : son signal monte.' : categorie ? 'Idée rangée.' : 'Idée notée, à trier.');
          champ.value = ''; await rafraichir(); await page();
        } catch (err) { bulle(err.message, true); }
      });
      return f;
    }
    function etiquettes(l, d) {
      const domaine = d.domaines.find((x) => x.id === l.domaine);
      return [
        l.priorite === 'haute' ? h('span', { class: 'etiquette haute' }, 'Priorité') : null,
        (l.signal || 1) > 1 ? h('span', { class: 'etiquette' }, `Revenue ${l.signal} fois`) : null,
        domaine ? h('span', { class: 'etiquette' }, domaine.nom) : null,
        l.projet ? h('span', { class: 'etiquette' }, l.projet) : null,
        l.a_confirmer ? h('span', { class: 'etiquette' }, 'À rattacher') : null,
      ];
    }
    const nomSous = (categorie, id) => { const s = categorie && categorie.sous.find((x) => x.id === id); return s ? s.nom : (id || ''); };
    const titreCliquable = (l) => h('button', { type: 'button', class: 'lien-idee', onclick: () => ouvrir(l.id) }, l.titre || '(sans titre)');

    // La boîte : chaque idée se range d'un geste dans sa catégorie.
    function boite(d, lignes) {
      const sansSousIdee = (l) => !d.idees.some((x) => x.parent === l.id);
      return h('div', { class: 'grille g-3' }, lignes.map((l) => {
        const rangeables = d.tableau.categories.filter((c) => !c.entreprise_obligatoire || (d.domaines.length && sansSousIdee(l)));
        const s = liste('champ mini', '', [['', 'Ranger dans…'], ...rangeables.map((c) => [c.id, c.nom])], 'Ranger dans une catégorie');
        s.addEventListener('change', () => {
          if (!s.value) return;
          const c = d.tableau.categories.find((x) => x.id === s.value);
          if (!c.entreprise_obligatoire) { changer(l.id, { categorie: s.value }, 'Idée rangée.'); return; }
          const ou = entrepriseEvidente(l, d);
          if (ou) { enContenu(l, ou); return; }
          // Plusieurs entreprises : on demande laquelle, à la place de la liste.
          const e = liste('champ mini', '', [['', 'Pour quelle entreprise ?'], ...d.domaines.map((x) => [x.id, x.nom])], 'Entreprise du contenu');
          e.addEventListener('change', () => { if (e.value) enContenu(l, e.value); });
          s.replaceWith(e); e.focus();
        });
        return h('article', { class: 'fiche' }, h('div', { class: 'titre' }, titreCliquable(l)), l.prochain_pas ? h('div', { class: 'champs' }, l.prochain_pas) : null, h('div', { class: 'bas' }, etiquettes(l, d)), s);
      }));
    }
    // Le tableau : ses colonnes dépendent de la catégorie (ses trois premiers champs propres).
    function tableau(d, lignes, categorie) {
      const propres = categorie ? categorie.champs.slice(0, 3) : [];
      const tout = !categorie;
      const nomCategorie = (id) => { const c = d.tableau.categories.find((x) => x.id === id); return c ? c.nom : 'À trier'; };
      const titres = ['Idée', tout ? 'Catégorie' : 'Sorte', 'Étape', 'Priorité', 'Entreprise', ...propres.map((c) => c.nom), 'Sous-idées'];
      const parId = new Map(d.idees.map((x) => [x.id, x]));
      return h('div', { class: 'tableau-zone' }, h('table', { class: 'tableau idees-tableau' },
        h('thead', null, h('tr', null, titres.map((t) => h('th', { scope: 'col' }, t)))),
        h('tbody', null, lignes.map((l) => {
          const statuts = d.statuts[tableDe(l)].filter((x) => x !== 'a-trier' || l.statut === 'a-trier');
          const etape = liste('champ mini', l.statut || statuts[0], statuts.map((x) => [x, NOM_STATUT[x] || x]), 'Étape');
          etape.addEventListener('change', () => changer(l.id, { statut: etape.value }));
          const priorite = liste('champ mini', l.priorite || '', [['', '—'], ...d.priorites.map((x) => [x, x])], 'Priorité');
          priorite.addEventListener('change', () => changer(l.id, { priorite: priorite.value || null }));
          const parent = l.parent && parId.get(l.parent);
          const domaine = d.domaines.find((x) => x.id === l.domaine);
          const cat = d.tableau.categories.find((x) => x.id === l.categorie);
          return h('tr', null,
            h('td', null, titreCliquable(l), parent ? h('div', { class: 'petit' }, `↳ ${court(parent.titre, 60)}`) : null, (l.signal || 1) > 1 ? h('span', { class: 'etiquette' }, `×${l.signal}`) : null),
            h('td', null, tout ? nomCategorie(l.categorie) : nomSous(cat, l.sous_categorie)),
            h('td', null, etape), h('td', null, priorite),
            h('td', null, domaine ? domaine.nom : '', l.projet ? h('div', { class: 'petit' }, l.projet) : null),
            propres.map((c) => h('td', null, court((l.champs && l.champs[c.id]) || '', 90))),
            h('td', null, d.idees.filter((x) => x.parent === l.id).length || ''));
        }))));
    }
    // Le kanban : une colonne par étape, les cartes se glissent d'une étape à l'autre.
    function kanban(d, lignes, table) {
      const etapes = d.statuts[table].filter((x) => x !== 'a-trier' && x !== 'abandonnee');
      return colonnes(etapes.map((s) => [NOM_STATUT[s] || s, lignes.filter((l) => (l.statut || etapes[0]) === s || (s === etapes[0] && l.statut === 'a-trier')), s]),
        (l) => h('article', { class: 'fiche' }, h('div', { class: 'titre' }, titreCliquable(l)), h('div', { class: 'bas' }, etiquettes(l, d))),
        { accepte: () => true, deposer: (l, cle) => changer(l.id, { statut: cle }, `Passée dans « ${NOM_STATUT[cle] || cle} ».`) });
    }

    // Le tri une par une : une idée à l'écran, une touche ou un clic pour la ranger.
    const passees = new Set(); let clavierTri = null;
    const lacherClavier = () => { if (clavierTri) { document.removeEventListener('keydown', clavierTri); clavierTri = null; } };
    function triRapide(d, lignes) {
      const reste = lignes.filter((l) => !passees.has(l.id));
      const finir = () => { etat.ideesTri = false; passees.clear(); page(); };
      if (!reste.length) return h('div', { class: 'carte tri-idee' }, h('p', { class: 'tri-titre' }, lignes.length ? 'Tu as fait le tour.' : 'Tout est rangé.'), h('p', { class: 'petit' }, lignes.length ? `${lignes.length} idée${lignes.length > 1 ? 's' : ''} passée${lignes.length > 1 ? 's' : ''} : elles restent dans la boîte.` : 'La boîte est vide.'), h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'button', onclick: finir }, 'Terminer')));
      const l = reste[0];
      const categories = d.tableau.categories.filter((c) => !c.entreprise_obligatoire || (d.domaines.length && !d.idees.some((x) => x.parent === l.id)));
      const zone = h('div', { class: 'tri-choix' });
      const passer = () => { passees.add(l.id); page(); };
      const choisir = (c) => {
        if (!c.entreprise_obligatoire) { changer(l.id, { categorie: c.id }, `Rangée dans « ${c.nom} ».`); return; }
        const ou = entrepriseEvidente(l, d);
        if (ou) { enContenu(l, ou); return; }
        lacherClavier();
        zone.replaceChildren(h('p', { class: 'petit' }, 'Pour quelle entreprise ?'), ...d.domaines.map((x) => h('button', { class: 'bouton', type: 'button', onclick: () => enContenu(l, x.id) }, x.nom)));
      };
      zone.replaceChildren(...categories.map((c, i) => h('button', { class: 'bouton', type: 'button', onclick: () => choisir(c) }, i < 9 ? h('kbd', null, String(i + 1)) : null, c.nom)));
      clavierTri = (e) => {
        if (etat.onglet !== 'idees' || !etat.ideesTri) { lacherClavier(); return; }
        if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || document.querySelector('.palette')) return;
        if (/^[1-9]$/.test(e.key) && categories[Number(e.key) - 1]) { e.preventDefault(); choisir(categories[Number(e.key) - 1]); } else if (e.key === 'ArrowRight') { e.preventDefault(); passer(); } else if (e.key === 'Escape') { e.preventDefault(); finir(); }
      };
      document.addEventListener('keydown', clavierTri);
      return h('div', { class: 'carte tri-idee' },
        h('p', { class: 'petit' }, `Idée ${lignes.length - reste.length + 1} sur ${lignes.length}`),
        h('p', { class: 'tri-titre' }, l.titre || '(sans titre)'),
        l.prochain_pas ? h('p', { class: 'petit' }, l.prochain_pas) : null,
        h('div', { class: 'bas' }, etiquettes(l, d)),
        zone,
        h('div', { class: 'bas' }, h('button', { class: 'bouton', type: 'button', onclick: passer }, 'Passer →'), h('button', { class: 'bouton', type: 'button', onclick: () => ouvrir(l.id) }, 'Ouvrir la fiche'), h('button', { class: 'bouton', type: 'button', onclick: finir }, 'Terminer')),
        h('p', { class: 'petit tri-aide' }, 'Touches 1 à 9 pour ranger · → pour passer · Échap pour terminer'));
    }

    // ---------- Les idées qui se ressemblent ----------
    /** Une paire d'idées jumelles : garder l'une, garder l'autre, ou dire que ce sont deux idées. Rien ne part sans un clic. */
    function paire(p, apres) {
      const agir = async (chemin, corps, message) => { try { await appel(chemin, corps); bulle(message); await rafraichir(); await apres(); } catch (e) { bulle(e.message, true); } };
      const garder = (g, o) => h('button', { class: 'bouton', type: 'button', title: `Garde « ${g.titre} » et y verse l'autre. L'autre part dans la corbeille des idées.`, onclick: () => agir('/api/v1/idees/fusionner', { garde: g.id, autre: o.id }, 'Fusionnées : l\'autre est dans la corbeille des idées.') }, `Garder « ${court(g.titre, 28)} »`);
      return h('li', { class: 'paire' },
        h('div', { class: 'paire-titres' }, titreCliquable(p.a), h('span', { class: 'petit' }, 'et'), titreCliquable(p.b), h('span', { class: 'etiquette' }, `${Math.round(p.ressemblance * 100)} % pareil`)),
        h('div', { class: 'bas' }, garder(p.a, p.b), garder(p.b, p.a),
          h('button', { class: 'bouton', type: 'button', onclick: () => agir('/api/v1/idees/distinctes', { a: p.a.id, b: p.b.id }, 'Noté : ce sont deux idées différentes.') }, 'Ce sont deux idées')));
    }
    function carteJumelles(jumelles, titre, apres) {
      if (!jumelles || !jumelles.length) return null;
      return h('section', { class: 'carte fiche-idee' }, h('h2', null, titre),
        h('p', { class: 'petit' }, 'Fusionner garde une idée, y ajoute ce que l\'autre avait en plus (sous-idées, pièces jointes, signal) et range l\'autre dans la corbeille.'),
        h('ul', { class: 'liste-paires' }, jumelles.map((p) => paire(p, apres))));
    }
    /** Les résultats d'une recherche, à la place du tableau. */
    function resultats(r) {
      if (!r.resultats.length) return h('div', { class: 'carte' }, h('p', { class: 'vide' }, 'Aucune idée ne contient ces mots.'));
      return h('section', { class: 'carte' },
        h('p', { class: 'petit' }, `${r.total} idée${r.total > 1 ? 's' : ''}${r.partiel ? ' qui contiennent une partie de tes mots' : ''}${r.total > r.resultats.length ? ` · les ${r.resultats.length} premières` : ''}`),
        h('ul', { class: 'liste-sous-idees' }, r.resultats.map((l) => h('li', null,
          h('div', null, titreCliquable(l), l.extrait ? h('div', { class: 'petit' }, l.extrait) : null),
          h('span', { class: 'etiquette' }, (nomsCategories[l.categorie] || (l.categorie === A_TRIER ? 'À trier' : l.categorie)) + (FINIS.includes(l.statut) ? ` · ${NOM_STATUT[l.statut] || l.statut}` : ''))))));
    }
    let nomsCategories = {};

    async function pageListe() {
      lacherClavier();
      const id = etat.ideesCategorie;
      const q = (etat.ideesRecherche || '').trim();
      const [d, trouve, proches] = await Promise.all([appel('/api/v1/idees'), q ? appel(`/api/v1/idees/chercher?q=${encodeURIComponent(q)}&limite=50`) : null, !q && id === TOUTES ? appel('/api/v1/idees/jumelles') : null]);
      nomsCategories = Object.fromEntries(d.tableau.categories.map((c) => [c.id, c.nom]));
      let categorie = d.tableau.categories.find((c) => c.id === id) || null;
      if (!categorie && id !== TOUTES && id !== A_TRIER) { etat.ideesCategorie = TOUTES; }
      const choix = etat.ideesCategorie;
      let lignes = d.idees.filter((l) => (choix === TOUTES ? true : l.categorie === choix) && (!etat.ideesDomaine || l.domaine === etat.ideesDomaine));
      const finies = lignes.filter((l) => FINIS.includes(l.statut)).length;
      const kanbanPossible = choix !== A_TRIER && choix !== TOUTES;
      const enKanban = kanbanPossible && etat.ideesVue === 'kanban';
      if (!enKanban) lignes = lignes.filter((l) => !FINIS.includes(l.statut));
      else lignes = lignes.filter((l) => l.statut !== 'abandonnee');
      lignes.sort((a, b) => (b.signal || 1) - (a.signal || 1) || String(b.cree || '').localeCompare(String(a.cree || '')) || String(b.id).localeCompare(String(a.id)));
      const recherche = h('input', { class: 'champ mini', type: 'search', placeholder: 'Chercher une idée…', 'aria-label': 'Chercher dans toutes tes idées', maxlength: '200', value: q });
      let attente = null;
      const lancer = () => { clearTimeout(attente); if (recherche.value.trim() === q) return; etat.ideesRecherche = recherche.value; etat.ideesTri = false; page().then(() => { const c = document.querySelector('.idees-outils input[type=search]'); if (c) { c.focus(); c.setSelectionRange(c.value.length, c.value.length); } }); };
      recherche.addEventListener('input', () => { clearTimeout(attente); attente = setTimeout(lancer, 350); });
      recherche.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); lancer(); } else if (e.key === 'Escape' && recherche.value) { e.preventDefault(); recherche.value = ''; lancer(); } });
      if (q) {
        scene().replaceChildren(entete(`Recherche : « ${court(q, 50)} »`, 'Dans toutes tes idées, celles qui sont terminées comprises', h('div', { class: 'idees-outils' }, recherche, h('button', { class: 'bouton', type: 'button', onclick: () => { etat.ideesRecherche = ''; page(); } }, 'Effacer'))), h('div', { class: 'pile' }, resultats(trouve)));
        return;
      }
      const titre = choix === TOUTES ? 'Toutes tes idées' : choix === A_TRIER ? 'À trier' : categorie.nom;
      const sous = choix === A_TRIER ? `${lignes.length} idée${lignes.length > 1 ? 's' : ''} à ranger dans une catégorie` : `${lignes.length} en cours${finies ? ` · ${finies} terminée${finies > 1 ? 's' : ''} ou abandonnée${finies > 1 ? 's' : ''}` : ''}${categorie && categorie.resume ? ` · ${categorie.resume}` : ''}`;
      const entreprise = liste('champ mini', etat.ideesDomaine, [['', 'Toutes les entreprises'], ...d.domaines.map((x) => [x.id, x.nom])], 'Entreprise');
      entreprise.addEventListener('change', () => { etat.ideesDomaine = entreprise.value; page(); });
      const enTri = choix === A_TRIER && etat.ideesTri;
      const boutonTri = choix === A_TRIER && lignes.length && !enTri ? h('button', { class: 'bouton plein', type: 'button', onclick: () => { etat.ideesTri = true; passees.clear(); page(); } }, 'Trier une par une') : null;
      const bascule = kanbanPossible ? h('div', { class: 'sous-onglets', role: 'group', 'aria-label': 'Affichage' }, [['tableau', 'Tableau'], ['kanban', 'Étapes']].map(([v, nom]) => h('button', { type: 'button', 'aria-pressed': String(etat.ideesVue === v), onclick: () => { etat.ideesVue = v; page(); } }, nom))) : null;
      const vide = h('div', { class: 'carte' }, h('p', { class: 'vide' }, choix === A_TRIER ? 'Rien à trier : toutes tes idées ont leur catégorie.' : 'Rien ici pour l\'instant. Écris ta première idée ci-dessus.'));
      scene().replaceChildren(
        entete(titre, sous, h('div', { class: 'idees-outils' }, recherche, d.domaines.length > 1 ? entreprise : null, bascule, boutonTri)),
        h('div', { class: 'pile' }, puces(d), enTri ? null : capture(d, categorie), proches ? carteJumelles(proches.jumelles, `${proches.jumelles.length > 1 ? `${proches.jumelles.length} paires d'idées se ressemblent` : 'Deux idées se ressemblent'}`, page) : null,
          enTri ? triRapide(d, lignes) : !lignes.length ? vide : choix === A_TRIER ? boite(d, lignes) : enKanban ? kanban(d, lignes, categorie.id === 'contenu' ? 'contenus' : 'idees') : tableau(d, lignes, categorie)));
    }

    // ---------- La fiche d'une idée ----------
    async function pageFiche(id) {
      lacherClavier();
      const [f, d] = await Promise.all([appel(`/api/v1/idees/fiche?id=${encodeURIComponent(id)}`), appel('/api/v1/idees')]);
      const l = f.idee; const table = tableDe(l); const contenu = table === 'contenus';
      const categories = d.tableau.categories.filter((c) => (contenu ? c.id === 'contenu' : !c.entreprise_obligatoire));
      const ligneChamp = (nom, champ) => h('label', { class: 'ligne-champ' }, h('span', null, nom), champ);
      const texte = (valeur, max) => h('input', { class: 'champ', type: 'text', maxlength: String(max || 300), value: valeur || '' });
      const titre = texte(l.titre, 300);
      const resume = h('textarea', { class: 'champ', rows: '3', maxlength: '4000' }); resume.value = l.resume || '';
      const prochain = texte(l.prochain_pas, 300);
      const categorie = liste('champ', l.categorie === A_TRIER ? '' : l.categorie, [...(contenu ? [] : [['', 'À trier']]), ...categories.map((c) => [c.id, c.nom])], 'Catégorie');
      const statuts = d.statuts[table].filter((x) => x !== 'a-trier' || l.statut === 'a-trier');
      const statut = liste('champ', l.statut || statuts[0], statuts.map((x) => [x, NOM_STATUT[x] || x]), 'Étape');
      const priorite = liste('champ', l.priorite || '', [['', '—'], ...d.priorites.map((x) => [x, x])], 'Priorité');
      const domaine = liste('champ', l.domaine || '', [...(contenu && l.domaine ? [] : [['', 'Aucune']]), ...d.domaines.map((x) => [x.id, x.nom])], 'Entreprise');
      const zoneSous = h('div'); const zoneProjet = h('div'); const zoneChamps = h('div', { class: 'grille-champs' });
      let sous; let projet; let propres = {};
      const dessinerDependants = () => {
        const c = d.tableau.categories.find((x) => x.id === categorie.value);
        sous = liste('champ', c && c.id === l.categorie ? (l.sous_categorie || '') : '', [['', '—'], ...((c && c.sous) || []).map((x) => [x.id, x.nom])], 'Sorte');
        zoneSous.replaceChildren(c && c.sous.length ? ligneChamp('Sorte', sous) : '');
        propres = {};
        zoneChamps.replaceChildren(...((c && c.champs) || []).map((x) => { const i = texte(c.id === l.categorie && l.champs ? l.champs[x.id] : '', 1000); propres[x.id] = i; return ligneChamp(x.nom, i); }));
        const projets = d.projets.filter((p) => !domaine.value || p.domaine === domaine.value);
        projet = liste('champ', projets.some((p) => p.id === l.projet) ? l.projet : '', [['', 'Aucun'], ...projets.map((p) => [p.id, p.nom])], 'Projet');
        zoneProjet.replaceChildren(projets.length ? ligneChamp('Projet', projet) : '');
      };
      dessinerDependants();
      categorie.addEventListener('change', dessinerDependants);
      domaine.addEventListener('change', dessinerDependants);
      const fermer = () => { etat.ideeOuverte = null; page(); };
      const enregistrer = async () => {
        // On n'envoie que ce qui a changé.
        const c = {};
        const voir = (cle, neuf, ancien) => { if ((neuf || '') !== (ancien || '')) c[cle] = neuf || null; };
        voir('titre', titre.value.trim(), l.titre); voir('resume', resume.value.trim(), l.resume); voir('prochain_pas', prochain.value.trim(), l.prochain_pas);
        voir('categorie', categorie.value, l.categorie === A_TRIER ? '' : l.categorie);
        voir('sous_categorie', sous.value, categorie.value === l.categorie ? l.sous_categorie : '');
        voir('statut', statut.value, l.statut); voir('priorite', priorite.value, l.priorite);
        voir('domaine', domaine.value, l.domaine); voir('projet', projet.value, l.projet);
        const champs = {}; const anciens = (categorie.value === l.categorie && l.champs) || {};
        for (const [cle, i] of Object.entries(propres)) if (i.value.trim() !== (anciens[cle] || '')) champs[cle] = i.value.trim() || null;
        if (Object.keys(champs).length) c.champs = champs;
        if ('titre' in c && !c.titre) { bulle('Le titre ne peut pas être vide.', true); return; }
        if (!Object.keys(c).length) { bulle('Rien n\'a changé.'); return; }
        try { await appel('/api/v1/idees/modifier', { id: l.id, changement: c }); bulle('Enregistré.'); await rafraichir(); await page(); } catch (e) { bulle(e.message, true); }
      };
      const nouvelle = h('input', { class: 'champ', type: 'text', maxlength: '300', placeholder: 'Une sous-idée…', 'aria-label': 'Nouvelle sous-idée' });
      const formSous = h('form', { class: 'formulaire' }, nouvelle, h('button', { class: 'bouton', type: 'submit' }, 'Ajouter'));
      formSous.addEventListener('submit', async (e) => {
        e.preventDefault(); const t = nouvelle.value.trim(); if (!t) return;
        try { await appel('/api/v1/idees/sous-idee', { parent: l.id, idee: { titre: t } }); bulle('Sous-idée ajoutée.'); await rafraichir(); await page(); } catch (err) { bulle(err.message, true); }
      });
      // Les pièces jointes : des liens, et des fichiers rangés dans le dossier du cloud de la personne.
      const rangement = f.rangement || { dossier: '', disponible: false, clouds: [], plafond_brain: 0, plafond_envoi: 0 };
      const poids = (o) => (o >= 1048576 ? `${(o / 1048576).toFixed(1).replace('.', ',')} Mo` : `${Math.max(1, Math.round(o / 1024))} Ko`);
      const ETAT_PIECE = { introuvable: 'Introuvable', modifie: 'Modifié depuis', ailleurs: 'Sur un autre ordinateur' };
      const ouvrirPiece = async (p) => {
        if (p.genre === 'lien') { window.open(p.url, '_blank', 'noopener,noreferrer'); return; }
        try { await appel('/api/v1/idees/ouvrir-piece', { id: p.id }); bulle('Ouvert sur ton ordinateur.'); } catch (e) { bulle(e.message, true); }
      };
      const detacher = async (p) => { try { await appel('/api/v1/idees/detacher-piece', { id: p.id }); bulle(p.genre === 'lien' ? 'Lien détaché.' : 'Pièce détachée. Le fichier reste où il est.'); await page(); } catch (e) { bulle(e.message, true); } };
      const envoyerFichiers = async (fichiers) => {
        let n = 0; const refus = [];
        for (const x of fichiers) {
          if (rangement.plafond_envoi && x.size > rangement.plafond_envoi) { refus.push(`« ${x.name} » est trop lourd : range-le dans ton cloud, puis colle son lien.`); continue; }
          try { await appel(`/api/v1/idees/joindre-fichier?idee=${encodeURIComponent(l.id)}&nom=${encodeURIComponent(x.name)}`, x); n += 1; } catch (e) { refus.push(`« ${x.name} » : ${e.message}`); }
        }
        if (n) await page();
        // Un refus se lit en dernier : il ne doit pas être caché par le message de réussite.
        if (refus.length) bulle(`${n ? `${n} joint${n > 1 ? 's' : ''}. ` : ''}${refus.join(' ')}`, true); else if (n) bulle(n > 1 ? `${n} fichiers joints.` : 'Fichier joint.');
      };
      const choixFichier = h('input', { type: 'file', multiple: true, hidden: true, 'aria-label': 'Choisir des fichiers à joindre' });
      choixFichier.addEventListener('change', () => { if (choixFichier.files.length) envoyerFichiers([...choixFichier.files]); });
      const zoneDepot = h('div', { class: 'depot-pieces' }, h('span', null, 'Glisse un fichier ici, ou'), h('button', { class: 'bouton', type: 'button', onclick: () => choixFichier.click() }, 'Choisir un fichier'), choixFichier);
      zoneDepot.addEventListener('dragover', (e) => { e.preventDefault(); zoneDepot.classList.add('survol'); });
      zoneDepot.addEventListener('dragleave', () => zoneDepot.classList.remove('survol'));
      zoneDepot.addEventListener('drop', (e) => { e.preventDefault(); zoneDepot.classList.remove('survol'); const fichiers = [...((e.dataTransfer && e.dataTransfer.files) || [])]; if (fichiers.length) envoyerFichiers(fichiers); });
      const champLien = h('input', { class: 'champ', type: 'url', maxlength: '2000', placeholder: 'Ou colle un lien (https://…)', 'aria-label': 'Lien à joindre' });
      const formLien = h('form', { class: 'formulaire' }, champLien, h('button', { class: 'bouton', type: 'submit' }, 'Joindre le lien'));
      formLien.addEventListener('submit', async (e) => {
        e.preventDefault(); const u = champLien.value.trim(); if (!u) return;
        try { await appel('/api/v1/idees/joindre-lien', { idee: l.id, url: u }); bulle('Lien joint.'); await page(); } catch (err) { bulle(err.message, true); }
      });
      const reglerDossier = async (dossier) => { try { await appel('/api/v1/idees/dossier-pieces', { dossier }); bulle(dossier ? 'Dossier réglé : tes fichiers iront là.' : 'Réglage retiré.'); await page(); } catch (e) { bulle(e.message, true); } };
      const champDossier = h('input', { class: 'champ', type: 'text', maxlength: '500', value: rangement.dossier || '', placeholder: 'Chemin complet du dossier, par exemple G:\\Mon Drive\\Brain OS\\Idées', 'aria-label': 'Dossier de ton cloud sur cet ordinateur' });
      const formDossier = h('form', { class: 'formulaire', hidden: true }, champDossier, h('button', { class: 'bouton', type: 'submit' }, 'Enregistrer'));
      formDossier.addEventListener('submit', (e) => { e.preventDefault(); reglerDossier(champDossier.value.trim()); });
      const autre = h('button', { class: 'lien-idee petit', type: 'button', onclick: () => { formDossier.hidden = !formDossier.hidden; if (!formDossier.hidden) champDossier.focus(); } }, rangement.dossier ? 'Changer de dossier' : 'Choisir un autre dossier');
      const ou = rangement.dossier
        ? h('p', { class: 'petit' }, rangement.disponible ? `Tes fichiers sont rangés dans ${rangement.dossier} : ton cloud les envoie tout seul. ` : `Ton dossier ${rangement.dossier} ne répond pas : démarre ton cloud sur cet ordinateur. `, autre)
        : h('div', { class: 'rangement-pieces' }, h('p', { class: 'petit' }, `Sans dossier de cloud, seuls les petits fichiers (jusqu'à ${poids(rangement.plafond_brain)}) sont gardés, dans le Brain. Choisis où ranger les autres :`),
          h('div', { class: 'bas' }, rangement.clouds.map((c) => h('button', { class: 'bouton', type: 'button', title: c.dossier, onclick: () => reglerDossier(c.dossier) }, `Ranger dans ${c.nom}`)), autre));
      const sectionPieces = h('section', { class: 'carte fiche-idee' }, h('h2', null, `Pièces jointes${f.pieces && f.pieces.length ? ` (${f.pieces.length})` : ''}`),
        f.pieces && f.pieces.length ? h('ul', { class: 'liste-sous-idees' }, f.pieces.map((p) => h('li', null,
          h('span', { class: 'piece-nom' }, h('button', { type: 'button', class: 'lien-idee', onclick: () => ouvrirPiece(p) }, p.nom), h('span', { class: 'petit' }, p.genre === 'lien' ? 'Lien' : `${poids(p.taille || 0)} · ${p.ou === 'brain' ? 'dans le Brain' : 'dans ton cloud'}`)),
          h('span', { class: 'bas' }, ETAT_PIECE[p.etat] ? h('span', { class: 'etiquette retard' }, ETAT_PIECE[p.etat]) : null, h('button', { class: 'bouton', type: 'button', onclick: () => detacher(p) }, 'Détacher')))))
          : h('p', { class: 'vide' }, 'Aucune pièce pour l\'instant : un devis, une photo, une page à garder…'),
        zoneDepot, formLien, ou, formDossier);

      // Le découpage proposé par l'assistant : il propose, la personne coche ce qu'elle garde.
      const zoneDecoupage = h('div', { class: 'decoupage' });
      const peutDecouper = f.ancetres.length + 2 <= 4;
      const boutonDecoupage = h('button', { class: 'bouton', type: 'button' }, 'Proposer un découpage');
      const reposDecoupage = () => zoneDecoupage.replaceChildren(boutonDecoupage, h('span', { class: 'petit' }, 'Ton assistant propose des sous-idées, tu choisis. Chaque proposition utilise un peu de ton budget IA.'));
      boutonDecoupage.addEventListener('click', async () => {
        boutonDecoupage.disabled = true; boutonDecoupage.textContent = 'Ton assistant réfléchit…';
        try {
          const r = await appel('/api/v1/idees/decouper', { id: l.id });
          const cases = r.propositions.map((p) => { const c = h('input', { type: 'checkbox' }); c.checked = true; return [c, p]; });
          const garder = h('button', { class: 'bouton plein', type: 'button' }, 'Garder les sous-idées cochées');
          garder.addEventListener('click', async () => {
            const choisies = cases.filter(([c]) => c.checked).map(([, p]) => p);
            if (!choisies.length) { bulle('Coche au moins une sous-idée, ou choisis « Rien de tout ça ».', true); return; }
            garder.disabled = true;
            try { const a = await appel('/api/v1/idees/garder-decoupage', { id: l.id, sous_idees: choisies }); bulle(`${a.ajoutees.length} sous-idée${a.ajoutees.length > 1 ? 's' : ''} ajoutée${a.ajoutees.length > 1 ? 's' : ''}.`); await rafraichir(); await page(); } catch (e) { garder.disabled = false; bulle(e.message, true); }
          });
          zoneDecoupage.replaceChildren(
            h('p', { class: 'petit' }, 'Proposé par ton assistant. Rien n\'est ajouté tant que tu n\'as pas choisi.'),
            h('ul', { class: 'liste-propositions' }, cases.map(([c, p]) => h('li', null, h('label', null, c, h('span', null, h('strong', null, p.titre), p.resume ? h('span', { class: 'petit' }, p.resume) : null))))),
            h('div', { class: 'bas' }, garder, h('button', { class: 'bouton', type: 'button', onclick: () => { boutonDecoupage.disabled = false; boutonDecoupage.textContent = 'Proposer un découpage'; reposDecoupage(); } }, 'Rien de tout ça')));
        } catch (e) { boutonDecoupage.disabled = false; boutonDecoupage.textContent = 'Proposer un découpage'; bulle(e.message, true); }
      });
      if (peutDecouper) reposDecoupage();
      const fil = h('nav', { class: 'fil-idee', 'aria-label': 'Où est cette idée' }, h('button', { type: 'button', class: 'lien-idee', onclick: fermer }, '← Retour'),
        f.ancetres.map((a) => [h('span', { class: 'petit' }, '›'), h('button', { type: 'button', class: 'lien-idee', onclick: () => ouvrir(a.id) }, court(a.titre, 40))]));
      scene().replaceChildren(
        entete(court(l.titre, 80), `${l.id} · créée le ${ui.jourLisible(l.cree)}${(l.signal || 1) > 1 ? ` · revenue ${l.signal} fois` : ''}${l.phrase_origine ? ` · « ${court(l.phrase_origine, 120)} »` : ''}`, h('button', { class: 'bouton plein', type: 'button', onclick: enregistrer }, 'Enregistrer')),
        h('div', { class: 'pile' }, fil,
          h('section', { class: 'carte fiche-idee' }, h('h2', null, 'L\'idée'), ligneChamp('Titre', titre), ligneChamp('En quelques mots', resume), ligneChamp('Prochain pas', prochain)),
          h('section', { class: 'carte fiche-idee' }, h('h2', null, 'Son rangement'), h('div', { class: 'grille-champs' }, ligneChamp('Catégorie', categorie), zoneSous, ligneChamp('Étape', statut), ligneChamp('Priorité', priorite), ligneChamp('Entreprise', domaine), zoneProjet),
            !contenu && !f.sous_idees.length && d.domaines.length ? h('div', { class: 'bas' }, h('button', { class: 'bouton', type: 'button', onclick: async () => { if (!domaine.value) { bulle('Choisis d\'abord l\'entreprise de ce contenu.', true); return; } etat.ideeOuverte = null; const r = await enContenu(l, domaine.value); if (r && r.contenu) ouvrir(r.contenu.id); } }, 'En faire une idée de contenu')) : null),
          h('section', { class: 'carte fiche-idee' }, h('h2', null, 'Ce qui est propre à cette catégorie'), zoneChamps, h('p', { class: 'petit' }, 'Ces cases changent avec la catégorie. Laisse vide ce que tu ne sais pas encore.')),
          carteJumelles(f.jumelles, 'Une idée proche existe déjà', async () => { try { await appel(`/api/v1/idees/fiche?id=${encodeURIComponent(id)}`); } catch { etat.ideeOuverte = null; } await page(); }),
          sectionPieces,
          h('section', { class: 'carte fiche-idee' }, h('h2', null, `Sous-idées${f.sous_idees.length ? ` (${f.sous_idees.length})` : ''}`),
            f.sous_idees.length ? h('ul', { class: 'liste-sous-idees' }, f.sous_idees.map((s) => h('li', null, titreCliquable(s), h('span', { class: 'etiquette' }, NOM_STATUT[s.statut] || s.statut || '')))) : h('p', { class: 'vide' }, 'Cette idée est trop large ? Découpe-la en sous-idées.'),
            peutDecouper ? formSous : h('p', { class: 'petit' }, 'Cette idée est au dernier niveau : elle ne se découpe pas plus bas.'), zoneDecoupage)));
    }

    // ---------- La capture rapide : de n'importe quel espace ----------
    async function noter(texte, categorie) {
      const r = await appel('/api/v1/idees/capturer', { texte, ...(categorie ? { categorie } : {}) });
      const n = r.ajoutees.length; const dj = r.doublons.length;
      bulle(n ? `${n > 1 ? `${n} idées notées` : 'Idée notée'}${categorie ? '' : ', à trier'}${dj ? ` · ${dj} déjà connue${dj > 1 ? 's' : ''}` : ''}.` : 'Déjà notée : son signal monte.');
      await rafraichir(); if (etat.onglet === 'idees' && !etat.ideeOuverte) await page();
      return r;
    }
    function ouvrirCapture() {
      if (document.querySelector('.palette')) return;
      const resume = (etat.general && etat.general.idees) || { categories: [] };
      const texte = h('textarea', { class: 'champ', rows: '3', maxlength: '6000', placeholder: 'Ton idée… (une par ligne si tu en as plusieurs)', 'aria-label': 'Tes idées, une par ligne' });
      const ou = liste('champ mini', '', [['', 'À trier plus tard'], ...resume.categories.filter((c) => c.id !== 'contenu').map((c) => [c.id, c.nom])], 'Catégorie');
      const compte = h('span', { class: 'petit' }, '');
      const bouton = h('button', { class: 'bouton plein', type: 'submit' }, 'Noter');
      const nombre = () => texte.value.split('\n').filter((x) => x.trim()).length;
      const fermer = () => { voile.remove(); document.removeEventListener('keydown', clavier, true); };
      const clavier = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fermer(); } };
      const envoyer = async () => {
        if (!texte.value.trim() || bouton.disabled) return;
        bouton.disabled = true;
        try { await noter(texte.value, ou.value); fermer(); } catch (e) { bouton.disabled = false; bulle(e.message, true); }
      };
      const f = h('form', { class: 'capture' }, h('h2', null, 'Noter une idée'), texte, h('div', { class: 'capture-bas' }, ou, compte, bouton), h('p', { class: 'petit' }, 'Entrée pour noter · Maj+Entrée pour une autre ligne · Échap pour fermer'));
      f.addEventListener('submit', (e) => { e.preventDefault(); envoyer(); });
      texte.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); envoyer(); } });
      texte.addEventListener('input', () => { const n = nombre(); compte.textContent = n > 1 ? `${n} idées` : ''; });
      const voile = h('div', { class: 'palette', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Noter une idée', onclick: (e) => { if (e.target === voile) fermer(); } }, h('div', { class: 'palette-boite' }, f));
      document.body.append(voile); document.addEventListener('keydown', clavier, true); texte.focus();
    }

    async function page() {
      if (etat.ideeOuverte) { try { await pageFiche(etat.ideeOuverte); return; } catch (e) { etat.ideeOuverte = null; bulle(e.message, true); } }
      await pageListe();
    }
    /** Les entrées du menu de gauche, sous « Idées » : la boîte, puis chaque catégorie. */
    function sousMenu(resume) {
      if (!resume) return [];
      return [[TOUTES, 'Toutes', resume.total], [A_TRIER, 'À trier', resume.a_trier], ...resume.categories.map((c) => [c.id, c.nom, c.en_cours])];
    }
    const chercher = (q) => appel(`/api/v1/idees/chercher?q=${encodeURIComponent(q)}&limite=6`);
    const ouvrirIdee = async (id) => { etat.ideeOuverte = id; etat.ideesRecherche = ''; if (etat.onglet === 'idees') await page(); else await ui.aller('idees'); };
    return { capture: { ouvrir: ouvrirCapture, noter, chercher, ouvrirIdee }, pages: { idees: page }, sousMenus: { idees: { entrees: sousMenu, courant: () => (etat.ideeOuverte ? null : etat.ideesCategorie), choisir: (id) => { etat.ideesCategorie = id; etat.ideeOuverte = null; etat.ideesTri = false; etat.ideesRecherche = ''; } } } };
  });
})();
