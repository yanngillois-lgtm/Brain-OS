/* Brain OS — l'univers Planning : la vue par mois de l'agenda, et le planning stratégique (les cycles de l'année).
   Ce fichier se charge avant app.js, qui lui passe ses outils (h, appel, bulle…) au démarrage. */
(function () {
  'use strict';
  window.BrainModules = window.BrainModules || [];
  window.BrainModules.push(function (ui) {
    const { h, appel, bulle, entete, scene, etat, aller } = ui;
    const R = '/api/v1/planning';
    const deux = (n) => String(n).padStart(2, '0');
    const jourIso = (d) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
    const midi = (iso) => new Date(`${iso}T12:00:00`);
    const plusJours = (iso, n) => { const d = midi(iso); d.setDate(d.getDate() + n); return jourIso(d); };
    const heure = (iso) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const lienSur = (url) => (/^https:\/\//.test(String(url || '')) ? url : null);
    const couleurSure = (c) => (/^#[0-9a-fA-F]{6}$/.test(String(c || '')) ? c : '');
    const poser = (...enfants) => scene().replaceChildren(...enfants.flat().filter((x) => x !== null && x !== undefined && x !== false));
    const option = (valeur, nom, choisi) => { const o = h('option', { value: valeur }, nom); if (choisi) o.selected = true; return o; };
    const teinter = (e, c) => { e.style.setProperty('--c', couleurSure(c) || '#94a3b8'); return e; };
    const pastilleCycle = (c) => teinter(h('i', { class: 'plan-pastille' }), c);
    const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

    // ====================== L'agenda, vu par mois ======================
    const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
    async function agendaMois({ choixVue, retour }) {
      const auj = new Date();
      const mois = /^\d{4}-\d{2}$/.test(etat.agendaMois || '') ? etat.agendaMois : `${auj.getFullYear()}-${deux(auj.getMonth() + 1)}`;
      const d = await appel(`/api/agenda/mois?mois=${mois}`);
      if (etat.onglet !== 'agenda' || etat.agendaVue !== 'mois') return;
      const an = Number(mois.slice(0, 4)); const m = Number(mois.slice(5, 7));
      const allerAu = (a, mm) => { const x = new Date(a, mm - 1, 1); etat.agendaMois = `${x.getFullYear()}-${deux(x.getMonth() + 1)}`; etat.agendaJour = ''; retour().catch((e) => bulle(e.message, true)); };
      // Chaque jour de la grille, avec ses rendez-vous : ceux sur la journée d'abord, puis par heure.
      const parJour = new Map();
      for (let i = 0; i < d.jours; i += 1) parJour.set(plusJours(d.du, i), []);
      for (const e of d.evenements) {
        if (e.journee) { for (const k of parJour.keys()) if (k >= e.debut.slice(0, 10) && k < e.fin.slice(0, 10)) parJour.get(k).push(e); } else { const k = jourIso(new Date(e.debut)); if (parJour.has(k)) parJour.get(k).push(e); }
      }
      for (const l of parJour.values()) l.sort((x, y) => Number(y.journee) - Number(x.journee));
      const dansLeMois = (k) => k.slice(0, 7) === mois;
      if (!etat.agendaJour || !parJour.has(etat.agendaJour)) etat.agendaJour = dansLeMois(d.aujourdhui) ? d.aujourdhui : '';
      const detail = h('section', { class: 'carte', 'aria-live': 'polite' });
      const cases = [];
      const montrerJour = (k) => {
        etat.agendaJour = k;
        for (const c of cases) c.setAttribute('aria-pressed', String(c.dataset.jour === k));
        const l = parJour.get(k) || [];
        detail.replaceChildren(
          h('h2', null, midi(k).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })),
          l.length ? h('ul', { class: 'liste' }, l.map((e) => {
            const pastille = h('span', { class: 'point' }); if (couleurSure(e.couleur)) pastille.style.background = e.couleur;
            return h('li', { class: 'ligne rdv-ligne' },
              h('div', { class: 'heure' }, e.journee ? 'Journée' : `${heure(e.debut)}–${heure(e.fin)}`),
              h('div', { class: 'corps' }, h('div', { class: 'titre' }, e.titre, e.planning ? h('span', { class: 'etiquette accent' }, 'Planning') : e.type === 'webinaire' ? h('span', { class: 'etiquette accent' }, 'Webinaire') : null),
                h('div', { class: 'detail' }, pastille, [e.calendrier_nom, e.lieu].filter(Boolean).join(' · '))),
              h('div', { class: 'actions' },
                lienSur(e.visio) ? h('a', { class: 'relire', href: e.visio, target: '_blank', rel: 'noopener noreferrer' }, 'Rejoindre') : null,
                lienSur(e.lien) ? h('a', { class: 'relire', href: e.lien, target: '_blank', rel: 'noopener noreferrer' }, 'Ouvrir') : null));
          })) : h('p', { class: 'vide' }, 'Rien de prévu ce jour-là.'),
          h('div', { class: 'bas' }, h('button', { class: 'bouton', type: 'button', onclick: () => { etat.agendaVue = 'semaine'; etat.agendaDu = k; retour().catch((e) => bulle(e.message, true)); } }, 'Voir cette semaine : ajouter ou modifier')));
      };
      const grille = h('div', { class: 'calendrier mois-agenda' }, ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'].map((n) => h('div', { class: 'jour-nom' }, n)));
      for (const [k, l] of parJour) {
        const nombre = l.length;
        const c = h('button', { type: 'button', class: `jour${dansLeMois(k) ? '' : ' hors'}${k === d.aujourdhui ? ' aujourdhui' : ''}`, 'data-jour': k, 'aria-pressed': 'false',
          'aria-label': `${midi(k).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}, ${nombre ? `${nombre} rendez-vous` : 'rien de prévu'}`, onclick: () => { montrerJour(k); if (detail.scrollIntoView) detail.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } },
        h('span', { class: 'numero' }, Number(k.slice(8))),
        l.slice(0, 3).map((e) => { const suite = e.journee && k !== e.debut.slice(0, 10) && k !== d.du && midi(k).getDay() !== 1; const x = h('span', { class: `evenement${e.journee ? ' journee' : ''}${suite ? ' suite' : ''}`, title: e.titre }, suite ? '' : e.journee ? e.titre : `${heure(e.debut)} ${e.titre}`); if (e.journee && couleurSure(e.couleur)) x.style.background = `color-mix(in srgb, ${e.couleur} 55%, transparent)`; return x; }),
        nombre > 3 ? h('span', { class: 'encore' }, `+ ${nombre - 3}`) : null,
        nombre ? h('span', { class: 'points', 'aria-hidden': 'true' }, l.slice(0, 4).map((e) => { const p = h('i'); if (couleurSure(e.couleur)) p.style.background = e.couleur; return p; })) : null);
        cases.push(c); grille.append(c);
      }
      const anneeCourante = auj.getFullYear();
      const annees = []; for (let a = Math.min(an, anneeCourante) - 3; a <= Math.max(an, anneeCourante) + 5; a += 1) annees.push(a);
      const choixMois = h('select', { class: 'champ mini', 'aria-label': 'Mois' }, MOIS.map((n, i) => option(i + 1, n, i + 1 === m)));
      const choixAn = h('select', { class: 'champ mini', 'aria-label': 'Année' }, annees.map((a) => option(a, a, a === an)));
      choixMois.addEventListener('change', () => allerAu(an, Number(choixMois.value)));
      choixAn.addEventListener('change', () => allerAu(Number(choixAn.value), m));
      const nav = h('div', { class: 'formulaire large mois-choix' },
        h('button', { class: 'bouton', type: 'button', 'aria-label': 'Mois précédent', onclick: () => allerAu(an, m - 1) }, '‹'), choixMois, choixAn,
        h('button', { class: 'bouton', type: 'button', 'aria-label': 'Mois suivant', onclick: () => allerAu(an, m + 1) }, '›'),
        h('button', { class: 'bouton', type: 'button', onclick: () => allerAu(anneeCourante, auj.getMonth() + 1) }, 'Aujourd\'hui'));
      poser(entete('Agenda', `${MOIS[m - 1]} ${an}`, nav), choixVue(),
        d.incomplet && d.incomplet.length ? h('p', { class: 'alerte-ligne' }, `Je n'ai pas pu lire ce mois dans Google (${d.incomplet[0].email}) : il est peut-être incomplet. ${d.incomplet[0].erreur}`) : null,
        h('div', { class: 'grille g-2 mois-deux' }, h('section', { class: 'carte' }, grille), detail));
      if (etat.agendaJour) montrerJour(etat.agendaJour); else detail.replaceChildren(h('h2', null, 'Le détail d\'un jour'), h('p', { class: 'vide' }, 'Touche un jour pour voir ses rendez-vous.'));
    }

    // ====================== Le planning stratégique ======================
    etat.planId = etat.planId || '';
    const dateLisible = (iso, annee) => midi(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', ...(annee ? { year: 'numeric' } : {}) });
    const FORMES = [['bandeau', 'Bandeau sur toute la période'], ['repere', 'Repère le premier jour'], ['non', 'Ne pas envoyer']];
    const souci = (e) => bulle(e.message, true);

    // Les quatre découpages : la longueur permise, et le champ qui dit où le planning commence.
    const DECOUPAGES = {
      jour: { max: 92, defaut: 14, unite: 'jours', de: 'de jours' },
      semaine: { max: 53, defaut: 12, unite: 'semaines', de: 'de semaines' },
      mois: { max: 36, defaut: 12, unite: 'mois', de: 'de mois' },
      annee: { max: 20, defaut: 5, unite: 'années', de: 'd\'années' },
    };
    function champDebut(pas, valeur) {
      if (pas === 'annee') return h('input', { class: 'champ mini', type: 'number', min: '2000', max: '2100', step: '1', value: valeur, 'aria-label': 'Année de départ' });
      if (pas === 'mois') return h('input', { class: 'champ mini', type: 'month', value: valeur, 'aria-label': 'Mois de départ' });
      return h('input', { class: 'champ mini', type: 'date', value: valeur, 'aria-label': pas === 'jour' ? 'Jour de départ' : 'Semaine de départ (n\'importe quel jour de la semaine)' });
    }

    function formulaireNouveau(d, premier) {
      const auj = new Date();
      const nom = h('input', { class: 'champ', type: 'text', maxlength: '80', placeholder: 'Nom du planning (par exemple « Mon année 2027 »)', 'aria-label': 'Nom du planning' });
      const pas = h('select', { class: 'champ mini', 'aria-label': 'Découpage' }, option('jour', 'Par jour'), option('semaine', 'Par semaine'), option('mois', 'Par mois', true), option('annee', 'Par année'));
      let debut = champDebut('mois', `${auj.getFullYear()}-${deux(auj.getMonth() + 1)}`);
      const longueur = h('input', { class: 'champ mini', type: 'number', min: '1', max: '36', value: '12', 'aria-label': 'Nombre de mois' });
      const unite = h('span', { class: 'petit' }, 'mois');
      const domaine = d.domaines.length ? h('select', { class: 'champ mini', 'aria-label': 'Entreprise (facultatif)' }, option('', 'Toutes mes activités', true), d.domaines.map((x) => option(x.id, x.nom))) : null;
      const exemple = h('button', { class: 'bouton', type: 'button' }, 'Partir d\'un exemple');
      pas.addEventListener('change', () => {
        const u = DECOUPAGES[pas.value];
        const neuf = champDebut(pas.value, pas.value === 'annee' ? String(auj.getFullYear()) : pas.value === 'mois' ? `${auj.getFullYear()}-${deux(auj.getMonth() + 1)}` : jourIso(auj));
        debut.replaceWith(neuf); debut = neuf;
        longueur.max = String(u.max); longueur.value = String(u.defaut); longueur.setAttribute('aria-label', `Nombre ${u.de}`); unite.textContent = u.unite; exemple.hidden = pas.value !== 'mois';
      });
      const creer = async (avecExemple) => {
        try {
          const p = await appel(`${R}/creer`, { nom: nom.value.trim() || (avecExemple ? 'Mon année' : ''), pas: pas.value, debut: debut.value, longueur: Number(longueur.value), domaine: domaine ? domaine.value : '', exemple: avecExemple });
          etat.planId = p.id; etat.planNouveau = false; etat.planCase = null; etat.planCycle = ''; etat.planEnvoi = false;
          bulle(avecExemple ? 'Planning créé avec un exemple : adapte-le.' : 'Planning créé : ajoute ton premier cycle.'); await page();
        } catch (e) { souci(e); if (!nom.value.trim()) nom.focus(); }
      };
      exemple.addEventListener('click', () => creer(true));
      const f = h('form', { class: 'pile' }, nom,
        h('div', { class: 'formulaire large' }, pas, debut, longueur, unite, domaine),
        h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'submit' }, 'Créer le planning'), exemple, premier ? null : h('button', { class: 'bouton', type: 'button', onclick: () => { etat.planNouveau = false; page().catch(souci); } }, 'Annuler')));
      f.addEventListener('submit', (e) => { e.preventDefault(); creer(false); });
      return h('section', { class: 'carte' }, h('h2', null, premier ? 'Ton premier planning' : 'Nouveau planning'),
        h('p', { class: 'petit' }, 'Un planning, c\'est ton année (ou un lancement) vue d\'en haut : une ligne par cycle — saison commerciale, challenge, webinaire, lancement de produit — et une case par jour, par semaine, par mois ou par année.'), f);
    }

    function grillePlanning(p, modifiable, redessiner) {
      const tete = h('tr', null, h('th', { class: 'plan-coin', scope: 'col' }, 'Cycles'),
        p.colonnes.map((c) => h('th', { scope: 'col', class: c.repos ? 'plan-repos' : null, title: majuscule(c.nom) }, h('span', { class: 'plan-col' }, c.court), h('span', { class: 'plan-sous' }, c.sous || ' '))));
      const lignes = p.cycles.map((c) => {
        const titre = [h('span', { class: 'plan-nom' }, pastilleCycle(c.couleur), c.nom), c.detail ? h('span', { class: 'plan-detail' }, c.detail) : null];
        const nom = modifiable
          ? h('button', { type: 'button', class: 'plan-cycle-bouton', title: 'Modifier ce cycle', 'aria-pressed': String(etat.planCycle === c.id), onclick: () => { etat.planCycle = etat.planCycle === c.id ? '' : c.id; etat.planCase = null; redessiner(p); } }, titre)
          : h('div', { class: 'plan-cycle-bouton' }, titre);
        return h('tr', null, h('th', { class: 'plan-cycle', scope: 'row' }, nom), p.colonnes.map((col) => {
          const k = (c.cases || {})[col.i];
          const classe = `plan-case${k ? (k.d ? ' retrait' : ' plein') : ' vide'}`;
          const choisie = etat.planCase && etat.planCase.cycle === c.id && etat.planCase.col === col.i;
          if (!modifiable) return h('td', null, teinter(h('div', { class: classe }, k ? k.t : ''), c.couleur));
          return h('td', null, teinter(h('button', { type: 'button', class: classe, 'aria-pressed': String(Boolean(choisie)), 'aria-label': `${c.nom}, ${col.nom} : ${k ? k.t : 'vide'}`,
            onclick: () => { etat.planCase = { cycle: c.id, col: col.i }; etat.planCycle = ''; redessiner(p); } }, k ? k.t : h('span', { class: 'plan-plus', 'aria-hidden': 'true' }, '+')), c.couleur));
        }));
      });
      return h('div', { class: 'plan-zone', tabindex: '0', role: 'region', 'aria-label': 'Grille du planning' }, h('table', { class: `plan plan-${p.pas}` }, h('thead', null, tete), h('tbody', null, lignes)));
    }

    // Remplir une case : un mot court, Entrée, et on passe à la case suivante de la même ligne.
    function editeurCase(p, redessiner) {
      const sel = etat.planCase; const c = p.cycles.find((x) => x.id === sel.cycle); const col = p.colonnes[sel.col];
      if (!c || !col) { etat.planCase = null; return null; }
      const actuelle = (c.cases || {})[col.i]; const avant = (c.cases || {})[col.i - 1];
      const champ = h('input', { class: 'champ', type: 'text', maxlength: '24', placeholder: 'Un mot court : Fort, 5 j, Inscriptions…', 'aria-label': 'Texte de la case', value: actuelle ? actuelle.t : avant ? avant.t : '' });
      const retrait = h('input', { type: 'checkbox' }); retrait.checked = Boolean(actuelle ? actuelle.d : avant && avant.d);
      const deja = [...new Set(Object.values(c.cases || {}).map((x) => x.t))].slice(0, 8);
      const enregistrer = async (texte) => {
        try {
          const r = await appel(`${R}/case`, { id: p.id, cycle: c.id, colonne: col.i, texte, retrait: retrait.checked });
          etat.planCase = texte && col.i + 1 < p.longueur ? { cycle: c.id, col: col.i + 1 } : null;
          redessiner(r);
        } catch (e) { souci(e); }
      };
      const f = h('form', { class: 'pile serre' },
        h('div', { class: 'formulaire large' }, champ, h('button', { class: 'bouton plein', type: 'submit' }, 'Enregistrer'), actuelle ? h('button', { class: 'bouton', type: 'button', onclick: () => enregistrer('') }, 'Vider') : null, h('button', { class: 'bouton', type: 'button', onclick: () => { etat.planCase = null; redessiner(p); } }, 'Fermer')),
        deja.length ? h('div', { class: 'idees-categories' }, deja.map((t) => h('button', { type: 'button', class: 'puce', onclick: () => { champ.value = t; enregistrer(t); } }, t))) : null,
        h('label', { class: 'case' }, retrait, h('span', null, 'En retrait : une période creuse, en demi-teinte, jamais envoyée dans l\'agenda')));
      f.addEventListener('submit', (e) => { e.preventDefault(); enregistrer(champ.value.trim()); });
      setTimeout(() => { if (champ.isConnected) { champ.focus({ preventScroll: true }); champ.select(); } }, 0);
      return h('section', { class: 'carte plan-editeur' }, h('h2', null, `${c.nom} · ${col.nom}`), f, h('p', { class: 'petit' }, 'Entrée enregistre et passe à la case suivante.'));
    }

    function choixCouleur(p, valeur) {
      let choisie = valeur;
      const zone = h('div', { class: 'plan-couleurs', role: 'group', 'aria-label': 'Couleur du cycle' });
      const boutons = p.couleurs.map((c) => teinter(h('button', { type: 'button', 'aria-label': `Couleur ${c}`, 'aria-pressed': String(c === choisie), onclick: () => { choisie = c; for (const b of boutons) b.setAttribute('aria-pressed', String(b.dataset.c === c)); }, 'data-c': c }), c));
      zone.append(...boutons);
      return { zone, valeur: () => choisie };
    }
    function editeurCycle(p, redessiner) {
      const i = p.cycles.findIndex((x) => x.id === etat.planCycle); const c = p.cycles[i];
      if (!c) { etat.planCycle = ''; return null; }
      const nom = h('input', { class: 'champ', type: 'text', maxlength: '60', value: c.nom, 'aria-label': 'Nom du cycle' });
      const detail = h('input', { class: 'champ', type: 'text', maxlength: '120', value: c.detail || '', placeholder: 'Sous-titre (facultatif)', 'aria-label': 'Sous-titre du cycle' });
      const couleur = choixCouleur(p, c.couleur);
      const changer = async (corps, message) => { try { const r = await appel(`${R}/cycle/modifier`, { id: p.id, cycle: c.id, ...corps }); if (message) bulle(message); redessiner(r); } catch (e) { souci(e); } };
      const f = h('form', { class: 'pile serre' }, h('div', { class: 'formulaire large' }, nom, detail), couleur.zone,
        h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'submit' }, 'Enregistrer'),
          i > 0 ? h('button', { class: 'bouton', type: 'button', onclick: () => changer({ rang: i - 1 }) }, '↑ Monter') : null,
          i < p.cycles.length - 1 ? h('button', { class: 'bouton', type: 'button', onclick: () => changer({ rang: i + 1 }) }, '↓ Descendre') : null,
          h('button', { class: 'bouton', type: 'button', onclick: async () => {
            if (!window.confirm(`Retirer le cycle « ${c.nom} » et toutes ses cases ?`)) return;
            try { const r = await appel(`${R}/cycle/retirer`, { id: p.id, cycle: c.id }); etat.planCycle = ''; bulle('Cycle retiré.'); redessiner(r); } catch (e) { souci(e); }
          } }, 'Retirer ce cycle'),
          h('button', { class: 'bouton', type: 'button', onclick: () => { etat.planCycle = ''; redessiner(p); } }, 'Fermer')));
      f.addEventListener('submit', (e) => { e.preventDefault(); etat.planCycle = ''; changer({ nom: nom.value, detail: detail.value, couleur: couleur.valeur() }, 'Cycle modifié.'); });
      return h('section', { class: 'carte plan-editeur' }, h('h2', null, `Le cycle « ${c.nom} »`), f);
    }
    function ajoutCycle(p, redessiner) {
      const nom = h('input', { class: 'champ', type: 'text', maxlength: '60', placeholder: 'Nouveau cycle : Lancement de…, Webinaire, Challenge…', 'aria-label': 'Nom du nouveau cycle' });
      const detail = h('input', { class: 'champ', type: 'text', maxlength: '120', placeholder: 'Sous-titre (facultatif)', 'aria-label': 'Sous-titre du nouveau cycle' });
      const f = h('form', { class: 'formulaire large' }, nom, detail, h('button', { class: 'bouton plein', type: 'submit' }, 'Ajouter le cycle'));
      f.addEventListener('submit', async (e) => {
        e.preventDefault(); if (!nom.value.trim()) { nom.focus(); return; }
        try { const r = await appel(`${R}/cycle/ajouter`, { id: p.id, nom: nom.value, detail: detail.value }); bulle('Cycle ajouté : clique ses cases pour les remplir.'); redessiner(r); } catch (x) { souci(x); }
      });
      return h('section', { class: 'carte' }, h('h2', null, 'Ajouter un cycle'), f);
    }
    function reglages(p, redessiner) {
      const nom = h('input', { class: 'champ', type: 'text', maxlength: '80', value: p.nom, 'aria-label': 'Nom du planning' });
      const u = DECOUPAGES[p.pas] || DECOUPAGES.mois;
      const debut = champDebut(p.pas, p.debut);
      const longueur = h('input', { class: 'champ mini', type: 'number', min: '1', max: String(u.max), value: String(p.longueur), 'aria-label': `Nombre ${u.de}` });
      const valide = p.statut === 'valide'; debut.disabled = valide; longueur.disabled = valide;
      const f = h('form', { class: 'pile serre' }, nom, h('div', { class: 'formulaire large' }, debut, longueur, h('span', { class: 'petit' }, u.unite)),
        h('div', { class: 'bas' }, h('button', { class: 'bouton', type: 'submit' }, 'Enregistrer'),
          h('button', { class: 'bouton', type: 'button', onclick: async () => {
            if (!window.confirm(`Retirer le planning « ${p.nom} » ?\n\nIl part dans la corbeille de ton Brain : ton assistant peut le retrouver.`)) return;
            try { await appel(`${R}/retirer`, { id: p.id }); etat.planId = ''; bulle('Planning retiré.'); await page(); } catch (e) { souci(e); }
          } }, 'Retirer ce planning')),
        valide ? h('p', { class: 'petit' }, 'Le départ et la longueur se changent sur un brouillon.') : h('p', { class: 'petit' }, 'Changer le départ décale tout le planning : chaque case garde sa place dans la grille.'));
      f.addEventListener('submit', async (e) => {
        e.preventDefault(); const corps = { id: p.id };
        if (nom.value.trim() !== p.nom) corps.nom = nom.value;
        if (!valide && debut.value && debut.value !== p.debut) corps.debut = debut.value;
        if (!valide && Number(longueur.value) !== p.longueur) corps.longueur = Number(longueur.value);
        if (Object.keys(corps).length === 1) { bulle('Rien n\'a changé.'); return; }
        try { const r = await appel(`${R}/regler`, corps); bulle('C\'est noté.'); redessiner(r, true); } catch (x) { souci(x); }
      });
      return h('details', { class: 'carte plan-reglages' }, h('summary', null, 'Réglages du planning'), f);
    }

    // L'envoi dans Google Agenda : d'abord la liste exacte, ensuite seulement le bouton.
    function carteEnvoi(p, redessiner) {
      const zone = h('section', { class: 'carte plan-envoi' }, h('h2', null, 'Envoyer dans Google Agenda'), h('p', { class: 'attente' }, 'Je prépare la liste…'));
      const periode = (e) => (e.jours > 1 ? `du ${dateLisible(e.debut, e.debut.slice(0, 4) !== e.dernier.slice(0, 4))} au ${dateLisible(e.dernier, true)}` : `le ${dateLisible(e.debut, true)}`);
      const liste = (l) => h('ul', { class: 'liste' }, l.map((e) => { const c = p.cycles.find((x) => x.id === e.cycle); return h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, pastilleCycle(c && c.couleur), e.titre), h('div', { class: 'detail' }, majuscule(periode(e))))); }));
      const charger = async (compte, agenda) => {
        let a;
        try { a = await appel(`${R}/apercu?id=${encodeURIComponent(p.id)}&compte=${encodeURIComponent(compte || '')}&agenda=${encodeURIComponent(agenda || '')}`); } catch (e) { zone.replaceChildren(h('h2', null, 'Envoyer dans Google Agenda'), h('p', { class: 'alerte-ligne' }, e.message)); return; }
        const fermer = h('button', { class: 'bouton', type: 'button', onclick: () => { etat.planEnvoi = false; redessiner(p); } }, 'Fermer');
        if (!a.agendas.length) {
          zone.replaceChildren(h('h2', null, 'Envoyer dans Google Agenda'), h('p', null, 'Aucun agenda Google où écrire pour l\'instant. Relie ton compte Google dans l\'espace Agenda, puis reviens ici.'),
            h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'button', onclick: () => aller('agenda') }, 'Ouvrir l\'Agenda'), fermer));
          return;
        }
        const choix = h('select', { class: 'champ', 'aria-label': 'Agenda Google' }, a.agendas.map((x) => option(`${x.compte}|${x.id}`, `${x.nom} · ${x.compte}`, a.agenda && x.compte === a.agenda.compte && x.id === a.agenda.id)));
        choix.disabled = a.agenda_fige;
        choix.addEventListener('change', () => { const [c, g] = choix.value.split('|'); charger(c, g); });
        const formes = h('ul', { class: 'liste' }, a.cycles.map((c) => {
          const s = h('select', { class: 'champ mini', 'aria-label': `Comment envoyer « ${c.nom} »` }, FORMES.map(([v, n]) => option(v, n, v === c.forme)));
          s.addEventListener('change', async () => { try { const r = await appel(`${R}/cycle/modifier`, { id: p.id, cycle: c.id, forme: s.value }); p = r; await charger(a.agenda && a.agenda.compte, a.agenda && a.agenda.id); } catch (e) { souci(e); } });
          return h('li', { class: 'ligne plan-forme' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, pastilleCycle(c.couleur), c.nom)), s);
        }));
        const rien = !a.a_creer.length && !a.a_retirer.length;
        const quoi = [a.a_creer.length ? `créer ${pluriel(a.a_creer.length, 'repère')}` : '', a.a_retirer.length ? `retirer ${pluriel(a.a_retirer.length, 'repère')}` : ''].filter(Boolean).join(' et ');
        const envoyer = h('button', { class: 'bouton plein', type: 'button', disabled: rien || null }, rien ? 'Ton agenda est à jour' : `${majuscule(quoi)} dans Google Agenda`);
        envoyer.addEventListener('click', async () => {
          if (!window.confirm(`${majuscule(quoi)} dans l'agenda « ${a.agenda.nom} » (${a.agenda.compte}) ?\n\nCe sont des repères sur la journée : ils ne bloquent aucun créneau et personne n'est prévenu.`)) return;
          envoyer.disabled = true; envoyer.textContent = 'J\'écris dans ton agenda…';
          try {
            const r = await appel(`${R}/envoyer`, { id: p.id, compte: a.agenda.compte, agenda: a.agenda.id, empreinte: a.empreinte, accord: true });
            bulle(r.panne || `Ton agenda « ${r.agenda_nom} » est à jour : ${[r.crees ? `${pluriel(r.crees, 'repère')} créé${r.crees > 1 ? 's' : ''}` : '', r.retires ? `${pluriel(r.retires, 'repère')} retiré${r.retires > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ') || 'rien à changer'}.`, Boolean(r.panne));
            redessiner(r);
          } catch (e) { souci(e); await charger(a.agenda.compte, a.agenda.id); }
        });
        const retirerTout = p.google && p.google.elements ? h('button', { class: 'bouton', type: 'button', onclick: async () => {
          if (!window.confirm(`Retirer de l'agenda « ${p.google.agenda_nom || a.agenda.nom} » les ${p.google.elements} repères posés par ce planning ?\n\nSeuls ces repères partent (Google les garde 30 jours dans sa corbeille). Ton planning, lui, reste ici.`)) return;
          try { const r = await appel(`${R}/retirer-google`, { id: p.id, accord: true }); bulle(r.panne || `${pluriel(r.retires, 'repère')} retiré${r.retires > 1 ? 's' : ''} de ton agenda.`, Boolean(r.panne)); redessiner(r); } catch (e) { souci(e); }
        } }, 'Retirer de Google Agenda') : null;
        zone.replaceChildren(h('h2', null, 'Envoyer dans Google Agenda'),
          h('p', { class: 'petit' }, 'Rien ne part tant que tu n\'as pas cliqué le bouton en bas. Voici exactement ce qui sera écrit dans ton agenda.'),
          h('div', { class: 'pile' },
            h('div', null, h('p', { class: 'petit' }, a.agenda_fige ? 'L\'agenda où ce planning est déjà posé :' : 'Dans quel agenda ?'), choix),
            h('div', null, h('p', { class: 'petit' }, 'Pour chaque cycle : un bandeau qui couvre toute la période, un simple repère le premier jour, ou rien.'), formes),
            a.a_creer.length ? h('div', null, h('h3', null, `À créer · ${a.a_creer.length}`), liste(a.a_creer)) : null,
            a.a_retirer.length ? h('div', null, h('h3', null, `À retirer (ils ne sont plus dans ton planning) · ${a.a_retirer.length}`), liste(a.a_retirer)) : null,
            a.en_place ? h('p', { class: 'petit' }, `Déjà en place dans ton agenda : ${pluriel(a.en_place, 'repère')}.`) : null,
            h('p', { class: 'petit' }, 'Les cases en retrait ne sont pas envoyées. Les repères sont marqués « libre » : ils ne bloquent aucun créneau, et personne n\'est prévenu.'),
            h('div', { class: 'bas' }, envoyer, retirerTout, fermer)));
      };
      charger(p.google && p.google.compte, p.google && p.google.agenda);
      return zone;
    }

    async function page() {
      const d = await appel(R);
      if (etat.onglet !== 'strategie') return;
      const retourAgenda = h('button', { class: 'bouton', type: 'button', onclick: () => aller('agenda') }, '‹ Agenda');
      if (!d.plannings.length || etat.planNouveau) {
        poser(entete('Planning stratégique', 'Tes cycles de l\'année : lancements, webinaires, temps forts.', h('div', { class: 'formulaire' }, retourAgenda)), formulaireNouveau(d, !d.plannings.length));
        return;
      }
      if (!d.plannings.some((x) => x.id === etat.planId)) { etat.planId = d.plannings[0].id; etat.planCase = null; etat.planCycle = ''; etat.planEnvoi = false; }
      const p = await appel(`${R}/fiche?id=${encodeURIComponent(etat.planId)}`);
      if (etat.onglet !== 'strategie') return;
      const dessiner = (pl, listeChangee) => {
        if (listeChangee) { page().catch(souci); return; }
        const valide = pl.statut === 'valide';
        const choix = d.plannings.length > 1 ? h('select', { class: 'champ mini', 'aria-label': 'Planning affiché' }, d.plannings.map((x) => option(x.id, x.nom, x.id === pl.id))) : null;
        if (choix) choix.addEventListener('change', () => { etat.planId = choix.value; etat.planCase = null; etat.planCycle = ''; etat.planEnvoi = false; page().catch(souci); });
        const haut = h('div', { class: 'formulaire large' }, choix, h('button', { class: 'bouton', type: 'button', onclick: () => { etat.planNouveau = true; page().catch(souci); } }, 'Nouveau planning'), retourAgenda);
        const agir = async (chemin, message) => { try { const r = await appel(`${R}/${chemin}`, { id: pl.id }); etat.planCase = null; etat.planCycle = ''; if (chemin === 'rouvrir') etat.planEnvoi = false; bulle(message); dessiner(r); } catch (e) { souci(e); } };
        const dansGoogle = pl.google && pl.google.elements;
        const statut = h('section', { class: `carte plan-etat${valide ? ' valide' : ''}` },
          h('div', { class: 'plan-etat-texte' },
            h('span', { class: `etiquette${valide ? ' ok' : ''}` }, valide ? `Validé${pl.valide_le ? ` le ${dateLisible(pl.valide_le, true)}` : ''}` : 'Brouillon'),
            h('span', null, valide ? (dansGoogle ? `${pluriel(pl.google.elements, 'repère')} dans ton agenda « ${pl.google.agenda_nom} »${pl.google.envoye_le ? ` (dernier envoi le ${dateLisible(pl.google.envoye_le, true)})` : ''}.` : 'Tu peux maintenant l\'envoyer dans ton agenda Google.')
              : dansGoogle ? `Brouillon en cours de retouche. ${pluriel(pl.google.elements, 'repère')} de la version d'avant restent dans ton agenda jusqu'au prochain envoi.` : 'Clique une case pour la remplir. Rien ne part dans ton agenda tant que le planning n\'est pas validé.')),
          h('div', { class: 'bas' }, valide
            ? [h('button', { class: 'bouton plein', type: 'button', onclick: () => { etat.planEnvoi = true; dessiner(pl); } }, dansGoogle ? 'Mettre à jour Google Agenda' : 'Envoyer dans Google Agenda'), h('button', { class: 'bouton', type: 'button', onclick: () => agir('rouvrir', 'Repassé en brouillon : tu peux le modifier.') }, 'Repasser en brouillon')]
            : [h('button', { class: 'bouton plein', type: 'button', onclick: () => agir('valider', 'Planning validé.') }, 'Valider le planning'), h('button', { class: 'bouton', type: 'button', disabled: true, title: 'Valide d\'abord ton planning' }, 'Envoyer dans Google Agenda')]));
        const legende = pl.cycles.length ? h('div', { class: 'plan-legende', 'aria-label': 'Légende' }, pl.cycles.map((c) => h('span', null, pastilleCycle(c.couleur), c.nom))) : null;
        const grille = pl.cycles.length
          ? h('section', { class: 'carte plan-carte' }, grillePlanning(pl, !valide, dessiner), legende)
          : h('section', { class: 'carte' }, h('h2', null, 'Pas encore de cycle'), h('p', null, 'Ajoute ta première ligne juste en dessous : une saison commerciale, un lancement de produit, un webinaire régulier…'));
        const garde = document.querySelector('.plan-zone'); const glisse = garde ? garde.scrollLeft : 0; const hauteur = window.scrollY;
        poser(entete('Planning stratégique', `${pl.nom} · du ${dateLisible(pl.du, true)} au ${dateLisible(plusJours(pl.au, -1), true)}`, haut),
          statut, grille,
          !valide && etat.planCase ? editeurCase(pl, dessiner) : null,
          !valide && etat.planCycle ? editeurCycle(pl, dessiner) : null,
          valide && etat.planEnvoi ? carteEnvoi(pl, dessiner) : null,
          !valide ? ajoutCycle(pl, dessiner) : null,
          reglages(pl, dessiner));
        const zone = document.querySelector('.plan-zone'); if (zone) zone.scrollLeft = glisse;
        window.scrollTo(0, hauteur);
      };
      dessiner(p);
    }

    return { pages: { strategie: page }, agendaMois };
  });
})();
