// Brain OS — l'interface locale. Tout ce qui vient du Brain est écrit comme du texte, jamais comme du HTML.
(() => {
  'use strict';

  // ---------- Petits outils ----------
  const SVG = 'http://www.w3.org/2000/svg';
  const ICONES = {
    accueil: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    micro: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z M5 11a7 7 0 0 0 14 0 M12 18v3',
    idee: 'M9 18h6 M10 21h4 M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
    tache: 'M9 11l3 3 8-8 M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11',
    vues: 'M4 4h7v9H4z M13 4h7v5h-7z M13 11h7v9h-7z M4 15h7v5H4z',
    equipe: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 21a7 7 0 0 1 14 0 M17 11a3.5 3.5 0 1 0-1-6.8 M18 14.5a6 6 0 0 1 4 6.5',
    routine: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2',
    outil: 'M9 3v5 M15 3v5 M6 8h12v3a6 6 0 0 1-12 0z M12 17v4',
    reglage: 'M4 6h10 M18 6h2 M4 12h4 M12 12h8 M4 18h12 M16 4v4 M10 10v4 M18 16v4',
    bouclier: 'M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6z M9 12l2 2 4-4',
    envoyer: 'M4 12l16-8-6 16-3-7z',
    coche: 'M4 12l5 5L20 6',
    verrou: 'M6 11h12v9H6z M8 11V8a4 4 0 0 1 8 0v3',
    stop: 'M7 7h10v10H7z',
    chevron: 'M6 9l6 6 6-6',
    serveur: 'M4 5h16v6H4z M4 13h16v6H4z M7.5 8h.01 M7.5 16h.01 M11 8h5 M11 16h5',
    paquet: 'M3 8l9-5 9 5v8l-9 5-9-5z M3 8l9 5 9-5 M12 13v8',
    maj: 'M12 4v11 M7 11l5 5 5-5 M5 20h14',
    webinaire: 'M3 4h18v12H3z M10 7.5l5 2.5-5 2.5z M8 20h8 M12 16v4',
    visio: 'M3 7h12v10H3z M15 10.5l6-3.5v10l-6-3.5',
    plante: 'M12 21v-9 M12 12c0-4 3-6 7-6 0 4-3 6-7 6z M12 15c0-3-2.5-5-6-5 0 3 2.5 5 6 5z M7 21h10',
    cible: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z M12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2z',
    gateau: 'M4 21h16 M5 21v-8h14v8 M5 16c2 1.5 4 1.5 7 0s5-1.5 7 0 M12 13V9 M12 6.5c-.8-.8-.8-2 0-3.5.8 1.5.8 2.7 0 3.5z',
    agenda: 'M4 6h16v14H4z M4 10h16 M8 3v5 M16 3v5 M8 14h3 M13 14h3 M8 17h3',
    strategie: 'M3 4v16h18 M7 7h6 M10 11h8 M7 15h5 M15 15h4',
    mail: 'M3 6h18v12H3z M3 7l9 6 9-6',
    contacts: 'M5 3h13a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5z M5 3v18 M12 11a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M8 17a4 4 0 0 1 8 0 M2 7h3 M2 12h3 M2 17h3',
    croissance: 'M4 20V10 M10 20V4 M16 20v-7 M22 20H2 M15 6l3-3 3 3 M18 3v7',
    panneau: 'M4 5h16v14H4z M9 5v14 M15 10l-2 2 2 2',
    ouvrir: 'M4 5h16v14H4z M9 5v14 M13 10l2 2-2 2',
    dossier: 'M3 7h6l2 2h10v10H3z',
    coeur: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
    ecole: 'M3 9l9-5 9 5-9 5z M7 11.5V16c2.5 2 7.5 2 10 0v-4.5',
    boussole: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M15 9l-2 4-4 2 2-4z',
    cloche: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z M10 21h4',
    entonnoir: 'M3 4h18l-7 8.5V19l-4 2v-8.5z',
    loupe: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M20 20l-4-4',
    plus: 'M12 5v14 M5 12h14',
    image: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z M8.5 11a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z M21 16l-5-5-8 8',
    film: 'M4 5h16v14H4z M8 5v14 M16 5v14 M4 9.5h4 M4 14.5h4 M16 9.5h4 M16 14.5h4',
    note: 'M9 18V6l11-2v12 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
    fichier: 'M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7z M14 3v4h4 M9 13h6 M9 17h4',
    envoi: 'M12 16V4 M7 9l5-5 5 5 M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3',
    telecharger: 'M12 4v12 M7 11l5 5 5-5 M4 20h16',
    archive: 'M3 5h18v4H3z M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9 M10 13h4',
    sortie: 'M14 4h6v6 M20 4l-9 9 M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
    lecture: 'M8 5l11 7-11 7z',
    'chevron-gauche': 'M15 5l-7 7 7 7',
    'chevron-droite': 'M9 5l7 7-7 7',
    croix: 'M6 6l12 12 M18 6L6 18',
    synchro: 'M20 11a8 8 0 0 0-14.3-4.9L4 8 M4 4v4h4 M4 13a8 8 0 0 0 14.3 4.9L20 16 M20 20v-4h-4',
    ronds: 'M7 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M17 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M7 20a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M17 20a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    vignettes: 'M3 5h7v6H3z M14 5h7v6h-7z M3 15h7v4H3z M14 15h7v4h-7z',
    orbite: 'M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M3 12c0-2.2 4-4 9-4s9 1.8 9 4-4 4-9 4-9-1.8-9-4z M19 6.5l2-1.5 M5 17.5L3 19',
    livres: 'M4 4h4v16H4z M10 4h4v16h-4z M16.5 5.2l3.4-.9 3.1 15.4-3.4.7z M4 8h4 M10 8h4',
    mission: 'M5 6h5v4H5z M14 14h5v4h-5z M10 8h3a2 2 0 0 1 2 2v4 M5 18h5 M3 3v18',
    dirigeant: 'M3 21h18 M5 21V7l7-4 7 4v14 M9 21v-5h6v5 M9 10h.01 M15 10h.01 M12 10h.01',
  };
  function icone(nom) {
    const s = document.createElementNS(SVG, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '1.8'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(SVG, 'path'); p.setAttribute('d', ICONES[nom] || ''); s.append(p);
    return s;
  }
  function h(balise, props, ...enfants) {
    const e = document.createElement(balise);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'value') e.value = v;
      else if (v === true) e.setAttribute(k, '');
      else e.setAttribute(k, String(v));
    }
    for (const x of enfants.flat()) { if (x !== null && x !== undefined && x !== false) e.append(x.nodeType ? x : document.createTextNode(String(x))); }
    return e;
  }
  const garde = { lire(k, d) { try { const v = localStorage.getItem(`brain.${k}`); return v === null ? d : JSON.parse(v); } catch { return d; } }, ecrire(k, v) { try { localStorage.setItem(`brain.${k}`, JSON.stringify(v)); } catch { /* sans mémoire, tant pis */ } } };
  const fr = (n) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(n);
  function jourLisible(iso) {
    if (!iso) return '';
    const d = new Date(`${String(iso).slice(0, 10)}T12:00:00`);
    return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }
  function ilYA(iso) {
    if (!iso) return 'jamais';
    const jours = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
    if (Number.isNaN(jours)) return String(iso);
    return jours <= 0 ? 'aujourd\'hui' : jours === 1 ? 'hier' : `il y a ${jours} jours`;
  }
  // Un rendu très simple du texte du Brain : titres, listes, gras. Rien d'autre.
  function prose(texte) {
    const zone = h('div', { class: 'prose' });
    let liste = null;
    const enLigne = (cible, t) => {
      String(t).split(/(\*\*[^*]+\*\*)/g).forEach((m) => { if (/^\*\*[^*]+\*\*$/.test(m)) cible.append(h('strong', null, m.slice(2, -2))); else if (m) cible.append(m.replace(/`/g, '')); });
      return cible;
    };
    for (const brut of String(texte || '').split(/\r?\n/)) {
      const l = brut.trim();
      if (!l) { liste = null; continue; }
      const titre = /^#{1,6}\s+(.*)$/.exec(l); const puce = /^(?:[-*•]|\d+[.)])\s+(.*)$/.exec(l);
      if (titre) { liste = null; zone.append(enLigne(h('h3'), titre[1])); } else if (puce) { if (!liste) { liste = h('ul'); zone.append(liste); } liste.append(enLigne(h('li'), puce[1].replace(/^\[[ x]\]\s*/, ''))); } else { liste = null; zone.append(enLigne(h('p'), l)); }
    }
    return zone;
  }
  const pourLaVoix = (t) => String(t).replace(/[#*_`>|]/g, ' ').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim();

  let minuteurBulle;
  function bulle(texte, souci) {
    const b = document.getElementById('bulle');
    b.textContent = texte; b.hidden = false; b.classList.toggle('souci', Boolean(souci));
    clearTimeout(minuteurBulle); minuteurBulle = setTimeout(() => { b.hidden = true; }, souci ? 6000 : 2600);
  }

  // ---------- Le code d'accès et les appels ----------
  let code = '';
  try {
    const u = new URL(location.href);
    code = u.searchParams.get('code') || sessionStorage.getItem('brain.code') || '';
    if (u.searchParams.has('code')) { sessionStorage.setItem('brain.code', code); u.searchParams.delete('code'); history.replaceState(null, '', u.pathname + u.hash); }
  } catch { /* stockage indisponible : le code reste en mémoire */ }

  async function appel(chemin, corps, brut) {
    const options = { headers: { 'x-brain-code': code } };
    if (corps !== undefined) {
      options.method = 'POST';
      if (corps instanceof Blob) { options.body = corps; options.headers['content-type'] = 'audio/wav'; } else { options.body = JSON.stringify(corps); options.headers['content-type'] = 'application/json'; }
    }
    let r;
    try { r = await fetch(chemin, options); } catch { throw new Error('L\'interface ne répond plus. Est-elle toujours lancée sur ton ordinateur ?'); }
    if (r.status === 401) { porte(); throw new Error('Code d\'accès périmé.'); }
    if (!r.ok) { let m = 'Une erreur est survenue.'; try { m = (await r.json()).erreur || m; } catch { /* pas de détail */ } throw new Error(m); }
    if (corps !== undefined) surveillerPastilles();
    return brut ? r.blob() : r.json();
  }
  /** Envoie un fichier tel quel (un média, une miniature), avec sa progression. Ne relit pas les pastilles à chaque envoi. */
  function envoyer(chemin, corps, surProgres) {
    return new Promise((ok, ko) => {
      const x = new XMLHttpRequest();
      x.open('POST', chemin); x.setRequestHeader('x-brain-code', code); x.setRequestHeader('content-type', 'application/octet-stream');
      if (surProgres) x.upload.onprogress = (e) => { if (e.lengthComputable) surProgres(e.loaded / e.total); };
      x.onload = () => {
        let j = null; try { j = JSON.parse(x.responseText); } catch { /* pas de détail */ }
        if (x.status === 401) { porte(); return ko(new Error('Code d\'accès périmé.')); }
        return x.status >= 200 && x.status < 300 ? ok(j) : ko(new Error((j && j.erreur) || 'Une erreur est survenue.'));
      };
      x.onerror = () => ko(new Error('L\'interface ne répond plus. Est-elle toujours lancée sur ton ordinateur ?'));
      x.send(corps);
    });
  }
  /** L'adresse d'un fichier servi par le moteur, lisible par une balise image ou vidéo (qui ne sait pas envoyer d'en-tête). */
  const adresse = (chemin) => `${chemin}${chemin.includes('?') ? '&' : '?'}code=${code}`;
  function porte() {
    document.getElementById('app').replaceChildren(h('div', { class: 'porte' }, h('div', { class: 'carte' },
      h('div', { class: 'pastille' }), h('h1', null, 'La porte est fermée'),
      h('p', { class: 'petit' }, 'Cette page s\'ouvre avec le lien affiché quand tu lances l\'interface. Demande à ton assistant « lance l\'interface », ou relance le raccourci sur ton bureau, puis ouvre le nouveau lien.'))));
  }

  // ---------- L'état ----------
  const etat = { onglet: 'aujourdhui', agendaDu: '', vueMails: '', compteMails: '', rechercheMails: '', mailOuvert: null, packNeuf: '', general: null, session: '', fil: [], sousIdees: 'idees', vue: '', question: '', moisVue: null, registre: null, agendaVue: garde.lire('agenda-vue', 'semaine') === 'mois' ? 'mois' : 'semaine', agendaMois: '', agendaJour: '' };
  const ONGLETS = [
    ['aujourdhui', 'Aujourd\'hui', 'accueil'], ['agenda', 'Agenda', 'agenda'], ['reunions', 'Réunions', 'visio'], ['anniversaires', 'Anniversaires', 'gateau'], ['strategie', 'Planning stratégique', 'strategie'], ['annee', 'Mon année', 'plante'], ['objectif', 'Mon objectif', 'cible'], ['planner', 'Planner', 'agenda'], ['vision', 'Tableau de vision', 'image'], ['contacts', 'Contacts', 'contacts'], ['webinaires', 'Webinaires', 'webinaire'], ['mails', 'Mails', 'mail'], ['dirigeant', 'Dirigeant', 'dirigeant'], ['parler', 'Parler', 'micro'], ['idees', 'Idées', 'idee'], ['taches', 'Tâches', 'tache'], ['croissance', 'Croissance', 'croissance'], ['mediatheque', 'Médiathèque', 'image'], ['tunnels', 'Tunnels concurrents', 'entonnoir'],
    ['vues', 'Vues', 'vues'], ['alertes', 'Alertes', 'cloche'], ['equipe', 'Équipe', 'equipe'], ['routines', 'Routines', 'routine'], ['outils', 'Outils', 'outil'], ['confiance', 'Confiance', 'bouclier'], ['packs', 'Packs', 'paquet'], ['h24', '24 h sur 24', 'serveur'], ['maj', 'Mises à jour', 'maj'], ['reglages', 'Réglages', 'reglage'],
    ['projets', 'Projets', 'dossier'], ['life', 'Life', 'coeur'], ['skools', 'Skools', 'ecole'], ['coaching', 'Coaching', 'boussole'],
    ['competences', 'Compétences', 'livres'], ['missions', 'Missions', 'mission'],
  ];
  // Deux entrées, comme un tableau croisé : le menu du haut choisit l'univers, le menu de gauche montre les espaces de cet univers.
  // « Système » n'a pas d'onglet en haut : on y entre par le rond des réglages.
  const GROUPES = [
    ['dashboard', 'Dashboard', ['aujourdhui', 'vues']],
    ['life', 'Life', ['life']],
    ['work', 'Work', ['taches', 'mails', 'equipe', 'routines']],
    ['projects', 'Projects', ['projets']],
    ['gestion', 'Gestion', ['dirigeant', 'outils', 'confiance']],
    ['offers', 'Offers', ['webinaires']],
    ['content', 'Content', ['croissance', 'mediatheque', 'tunnels']],
    ['clients', 'Clients', ['contacts']],
    ['skools', 'Skools', ['skools']],
    ['ideas', 'Ideas', ['idees']],
    ['planning', 'Planning', ['agenda', 'reunions', 'anniversaires', 'strategie']],
    ['annee', 'Mon année', ['annee', 'objectif', 'planner', 'vision']],
    ['coaching', 'Coaching', ['coaching']],
    ['assistant', 'Bras droit', ['competences', 'missions']],
    ['systeme', 'Système', ['alertes', 'packs', 'h24', 'maj', 'reglages']],
  ];
  const ICONE_AXE = { dashboard: 'accueil', life: 'coeur', work: 'tache', projects: 'dossier', gestion: 'dirigeant', offers: 'webinaire', content: 'croissance', clients: 'contacts', skools: 'ecole', ideas: 'idee', planning: 'agenda', annee: 'plante', coaching: 'boussole', assistant: 'livres' };
  const axeDe = (id) => GROUPES.find((x) => x[2].includes(id));
  // Le dernier espace ouvert dans chaque univers : y revenir par le menu du haut ramène au même endroit.
  const dernierEspace = {};
  const SOUS_MENUS = {};
  // La capture rapide d'une idée (apportée par idees.js) : ouvrable de partout.
  let capture = null;
  // La vue par mois de l'agenda (apportée par planning.js).
  let agendaMois = null;
  // Le cerveau (apporté par cerveau.js) : le voyage en 3D dans les fichiers du Brain.
  let cerveau = null;
  // Le portail des raccourcis (apporté par portail.js) : ce qu'ouvrent le « + » et Ctrl + K.
  let portail = null;
  // La cloche des alertes (alertes.js) : si le module est là, elle remplace l'ancienne liste de messages.
  let clocheAlertes = null;
  let boutonSynchro = null;
  const replies = () => { const l = garde.lire('menu-replie', []); return Array.isArray(l) ? l : []; };
  const scene = () => document.getElementById('scene');

  // ---------- L'apparence : mode clair ou sombre, couleurs, noms choisis par la personne ----------
  const clairDuSysteme = () => { try { return matchMedia('(prefers-color-scheme: light)').matches; } catch { return false; } };
  const modeReel = (m) => (m === 'auto' ? (clairDuSysteme() ? 'clair' : 'sombre') : m === 'clair' ? 'clair' : 'sombre');
  // Le mode est gardé sur cet ordinateur pour être posé tout de suite, avant même que le Brain ait répondu.
  function poserMode(m) { document.documentElement.dataset.mode = modeReel(m); garde.ecrire('mode', m); }
  poserMode(garde.lire('mode', 'sombre'));
  try { matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => poserMode(garde.lire('mode', 'sombre'))); } catch { /* vieux navigateur : le mode reste celui choisi */ }
  const habillage = () => (etat.general && etat.general.apparence) || { mode: garde.lire('mode', 'sombre'), couleurs: {}, noms: { espaces: {}, axes: {} }, masques: [] };
  const nomOrigine = (id) => (ONGLETS.find((o) => o[0] === id) || [])[1] || id;
  const nomEspace = (id) => (habillage().noms.espaces || {})[id] || nomOrigine(id);
  const nomAxe = (cle) => (habillage().noms.axes || {})[cle] || (GROUPES.find((x) => x[0] === cle) || [])[1] || cle;
  function appliquerApparence(a) {
    const racine = document.documentElement; const c = (a && a.couleurs) || {};
    poserMode((a && a.mode) || 'sombre');
    const sombre = racine.dataset.mode === 'sombre';
    // Les trois couleurs du dégradé valent dans les deux modes ; un fond ou un texte choisi à la main ne vaut qu'en sombre.
    for (const k of ['debut', 'milieu', 'fin', 'fond', 'fond2', 'fond3', 'texte']) {
      const garder = /^#[0-9a-fA-F]{6}$/.test(c[k] || '') && (sombre || ['debut', 'milieu', 'fin'].includes(k));
      if (garder) racine.style.setProperty(`--${k}`, c[k]); else racine.style.removeProperty(`--${k}`);
    }
  }
  // Changer de mode se voit tout de suite ; le Brain l'enregistre derrière.
  async function changerMode(m) {
    if (etat.general && etat.general.apparence) { etat.general.apparence.mode = m; appliquerApparence(etat.general.apparence); } else poserMode(m);
    const clair = document.documentElement.dataset.mode === 'clair';
    for (const c of document.querySelectorAll('.bascule input')) c.checked = clair;
    for (const t of document.querySelectorAll('.nom-mode')) t.textContent = clair ? 'Mode clair' : 'Mode sombre';
    try { await appel('/api/apparence', { mode: m }); } catch (e) { bulle(e.message, true); }
  }
  function basculeJourNuit() {
    const c = h('input', { type: 'checkbox', role: 'switch', 'aria-label': 'Mode clair', onchange: () => { changerMode(c.checked ? 'clair' : 'sombre'); const s = document.getElementById('choix-mode'); if (s) s.value = c.checked ? 'clair' : 'sombre'; } });
    c.checked = document.documentElement.dataset.mode === 'clair';
    return h('label', { class: 'bascule', title: 'Mode clair / sombre' }, c,
      h('div', { class: 'piste' }, ['e1', 'e2', 'e3', 'e4'].map((x) => h('div', { class: `etoile ${x}` })), h('div', { class: 'nuage' }), h('div', { class: 'astre' }, ['c1', 'c2', 'c3'].map((x) => h('div', { class: `cratere ${x}` })))));
  }

  // ---------- Les pastilles : le petit chiffre posé sur un raccourci quand quelque chose attend ----------
  // Les comptes arrivent avec l'état général (`pastilles`) ; ici on ne fait que les poser. Elles se coupent dans Réglages › Apparence.
  function pastillesVisibles() {
    const p = (etat.general && etat.general.pastilles) || {};
    if (p.actif === false) return {};
    return Object.fromEntries((p.espaces || []).filter((x) => x.n > 0 && !x.coupe).map((x) => [x.id, x]));
  }
  // Le chiffre est caché aux lecteurs d'écran : c'est le nom du bouton qui le dit en toutes lettres (« Mails, 3 mails à traiter »).
  const pastille = (n) => (n > 0 ? h('span', { class: 'pastille-n', 'aria-hidden': 'true' }, n > 99 ? '99+' : String(n)) : null);
  // Après une action, et de temps en temps, les comptes sont relus ; le menu n'est redessiné que si un chiffre a bougé.
  let attentePastilles = null;
  const empreintePastilles = (g) => JSON.stringify([g && g.pastilles, g && (g.notifications || []).length, g && g.alertes && [g.alertes.non_lues, g.alertes.urgentes, (g.alertes.liste[0] || {}).id]]);
  function surveillerPastilles(delai = 700) {
    clearTimeout(attentePastilles);
    attentePastilles = setTimeout(async () => {
      if (!code || !etat.general || document.visibilityState !== 'visible') return;
      try {
        const avant = empreintePastilles(etat.general);
        const r = await fetch('/api/etat', { headers: { 'x-brain-code': code } });
        if (!r.ok) return;
        const g = await r.json();
        etat.general.pastilles = g.pastilles; etat.general.notifications = g.notifications; etat.general.alertes = g.alertes;
        if (empreintePastilles(etat.general) === avant) return;
        // On ne redessine pas sous les doigts : ni panneau ouvert, ni clavier posé dans le menu. Le prochain dessin sera juste.
        const actif = document.activeElement; const dansMenu = actif && actif.closest && actif.closest('#barre, #haut');
        if (!fermerPanneauHaut && !dansMenu) dessinerBarre();
      } catch { /* l'interface s'est arrêtée : rien à mettre à jour */ }
    }, delai);
  }

  // ---------- La navigation fluide ----------
  // Quand on change d'espace, le repère (la pastille claire sous l'espace ouvert) glisse de l'ancien au nouveau au lieu de sauter,
  // et la page arrive en cascade : le titre d'abord, puis chaque bloc l'un après l'autre. « Moins d'animations » coupe tout.
  const calme = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Où était le repère avant de redessiner, seulement s'il va changer de place (un simple rafraîchissement ne bouge rien).
  function repereAvant(el, ici) { return el && el.dataset.id !== ici ? el.getBoundingClientRect() : null; }
  function glisser(el, avant) {
    if (!el || !avant || calme() || typeof el.animate !== 'function') return;
    const apres = el.getBoundingClientRect();
    if (!apres.width || !apres.height || !avant.width || !avant.height) return;
    const dx = avant.left - apres.left; const dy = avant.top - apres.top;
    if ((!dx && !dy) || Math.abs(dx) > 900 || Math.abs(dy) > 700) return;
    const depart = `translate(${dx}px, ${dy}px) scale(${avant.width / apres.width}, ${avant.height / apres.height})`;
    try { el.animate([{ transform: depart }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::before' }); } catch { /* navigateur ancien : le repère apparaît sans glisser */ }
  }
  // Le rang de chaque bloc dans la cascade ; les blocs posés côte à côte (les grilles) arrivent un par un, eux aussi.
  const GRILLES = ['grille', 'g-2', 'g-3', 'g-4'];
  function rangerArrivee(s) {
    let rang = 0;
    for (const bloc of s.children) {
      bloc.style.setProperty('--rang', String(Math.min(rang, 10)));
      if (GRILLES.some((c) => bloc.classList.contains(c))) { let i = 0; for (const x of bloc.children) x.style.setProperty('--rang', String(Math.min(rang + 0.7 * i++, 12))); }
      rang++;
    }
    return Math.min(rang, 12);
  }

  // ---------- Le menu ----------
  const etroit = () => Boolean(garde.lire('menu-etroit', false));
  function plierMenu(v) { garde.ecrire('menu-etroit', Boolean(v)); dessinerBarre(); }
  function dessinerBarre() {
    const g = etat.general;
    const comptes = pastillesVisibles();
    const hab = habillage(); const masques = hab.masques || [];
    const reduit = etroit();
    document.getElementById('app').classList.toggle('etroit', reduit);
    const barre = document.getElementById('barre');
    const ancien = barre.querySelector('.menu'); const hauteur = ancien ? ancien.scrollTop : 0;
    const avantMenu = repereAvant(barre.querySelector('.onglet[aria-current="page"]'), etat.onglet);
    const fermes = replies();
    const bouton = ([id, , ic]) => { const nom = nomEspace(id); const p = comptes[id]; return h('button', { class: 'onglet', type: 'button', title: p ? `${nom} · ${p.texte}` : reduit ? nom : null, 'aria-label': p ? `${nom}, ${p.texte}` : null, 'aria-current': etat.onglet === id ? 'page' : null, 'data-id': id, onclick: () => aller(id) }, icone(ic), h('span', { class: 'nom-onglet' }, nom), p ? pastille(p.n) : null); };
    // Sous l'espace ouvert, ses entrées propres (pour les idées : la boîte, puis chaque catégorie).
    const sousMenu = (id) => {
      const m = SOUS_MENUS[id];
      if (!m || etat.onglet !== id || reduit) return [];
      return m.entrees(g && g[id]).map(([cle, nom, n]) => h('button', { class: 'onglet sous', type: 'button', 'aria-current': m.courant() === cle ? 'true' : null, onclick: () => { m.choisir(cle); aller(id); } }, h('span', { class: 'nom-onglet' }, nom), n ? h('span', { class: 'compte' }, n) : null));
    };
    const menu = h('nav', { class: 'menu', 'aria-label': 'Espaces' }, GROUPES.map(([cle, , tous]) => {
      // Un espace masqué disparaît du menu, sauf si on est dedans ; il reste joignable par « Aller à… ».
      const ids = tous.filter((id) => !masques.includes(id) || id === etat.onglet);
      if (!ids.length) return null;
      const groupe = h('div', { class: `groupe${fermes.includes(cle) ? ' replie' : ''}${ids.includes(etat.onglet) ? ' ici' : ''}` });
      // Replié, l'axe garde un signe s'il y a quelque chose à voir dedans (une mise à jour, des idées, des tâches).
      const signe = ids.includes('maj') && comptes.maj ? ' vif' : ids.some((id) => comptes[id]) ? '' : null;
      const tete = h('button', { class: 'groupe-titre', type: 'button', 'aria-expanded': String(!fermes.includes(cle)), 'aria-controls': `axe-${cle}`, onclick: () => {
        const ferme = groupe.classList.toggle('replie');
        tete.setAttribute('aria-expanded', String(!ferme));
        garde.ecrire('menu-replie', ferme ? [...new Set([...replies(), cle])] : replies().filter((x) => x !== cle));
      } }, h('span', null, nomAxe(cle)), signe !== null ? h('span', { class: `signe${signe}`, title: 'Du nouveau dans cette partie' }) : null, icone('chevron'));
      groupe.append(tete, h('div', { class: 'groupe-liste', id: `axe-${cle}` }, h('div', null, ids.flatMap((id) => [bouton(ONGLETS.find((o) => o[0] === id)), ...sousMenu(id)]))));
      return groupe;
    }));
    const touche = /Mac|iPhone|iPad/.test(navigator.platform || '') ? '⌘' : 'Ctrl';
    barre.replaceChildren(
      h('div', { class: 'marque' }, h('button', { class: 'pastille', type: 'button', title: `Parler à ${(g && g.assistant) || 'ton assistant'}`, 'aria-label': `Parler à ${(g && g.assistant) || 'ton assistant'}`, 'aria-current': etat.onglet === 'parler' ? 'page' : null, onclick: () => aller('parler') }, icone('micro')), h('div', null, h('div', { class: 'nom' }, (g && g.assistant) || 'Assistant'), h('div', { class: 'sous' }, (hab.noms && hab.noms.sous_titre) || 'Brain OS')),
        h('button', { class: 'plier', type: 'button', 'aria-expanded': String(!reduit), 'aria-controls': 'barre', title: `${reduit ? 'Ouvrir' : 'Réduire'} le menu (${touche} + B)`, 'aria-label': reduit ? 'Ouvrir le menu' : 'Réduire le menu', onclick: () => plierMenu(!reduit) }, icone(reduit ? 'ouvrir' : 'panneau'))),
      h('button', { class: 'chercher', type: 'button', title: `Aller à… (${touche} + K)`, 'aria-label': 'Aller à un espace', onclick: ouvrirPalette }, icone('loupe'), h('span', null, 'Aller à…'), h('kbd', null, `${touche} K`)),
      menu,
      // Le bouton « Synchroniser », toujours là, juste au-dessus de la bascule clair / sombre (synchro.js).
      boutonSynchro ? boutonSynchro() : null,
      h('div', { class: 'pied' }, h('div', { class: 'pied-mode' }, basculeJourNuit(), h('span', { class: 'nom-mode' }, document.documentElement.dataset.mode === 'clair' ? 'Mode clair' : 'Mode sombre')),
        h('div', { class: 'verrou' }, icone('verrou'), h('span', null, 'Visible depuis cet ordinateur seulement.')), g ? h('div', { class: 'version' }, `Version ${g.version}`) : null),
    );
    menu.scrollTop = hauteur;
    glisser(barre.querySelector('.onglet[aria-current="page"]'), avantMenu);
    dessinerHaut(comptes, masques);
  }
  // ---------- Le menu du haut : les espaces de tous les jours, et ce qui appelle (parler, messages de l'assistant, réglages) ----------
  let fermerPanneauHaut = null;
  function dessinerHaut(comptes, masques) {
    let haut = document.getElementById('haut');
    if (!haut) { haut = h('header', { class: 'haut', id: 'haut' }); document.getElementById('app').insertBefore(haut, scene()); }
    if (fermerPanneauHaut) fermerPanneauHaut();
    const g = etat.general;
    const ici = (axeDe(etat.onglet) || [''])[0];
    const ancien = haut.querySelector('.haut-onglets'); const glisse = ancien ? ancien.scrollLeft : 0;
    const avantHaut = repereAvant(haut.querySelector('.haut-onglet[aria-current="true"]'), ici);
    const onglets = h('nav', { class: 'haut-onglets', 'aria-label': 'Univers' }, GROUPES.filter(([cle]) => ICONE_AXE[cle]).map(([cle, , tous]) => {
      // Un univers dont tous les espaces sont masqués disparaît du menu, sauf si on est dedans.
      const ids = tous.filter((id) => !masques.includes(id));
      if (!ids.length && cle !== ici) return null;
      // Pas de pastille sur les univers du haut : la barre reste calme, les chiffres vivent dans le menu de gauche. Seule la cloche en garde une.
      const vers = ids.includes(dernierEspace[cle]) ? dernierEspace[cle] : (ids[0] || tous[0]);
      return h('button', { class: 'haut-onglet', type: 'button', 'aria-current': cle === ici ? 'true' : null, 'data-id': cle, onclick: () => aller(vers) }, icone(ICONE_AXE[cle]), h('span', null, nomAxe(cle)));
    }));
    // La cloche : les alertes du moteur (alertes.js) ; sans ce module, les derniers messages de l'assistant.
    let cloche; let panneau;
    if (clocheAlertes) ({ bouton: cloche, panneau } = clocheAlertes(g, { ouvert: (f) => { fermerPanneauHaut = f; }, ferme: () => { fermerPanneauHaut = null; } }));
    else {
    const notes = (g && g.notifications) || [];
    // Sa pastille compte les messages arrivés depuis la dernière fois qu'on l'a ouverte (retenu sur cet ordinateur).
    const moment = (n) => `${n.date} ${n.heure}`;
    const vus = String(garde.lire('cloche-vue', ''));
    const neufs = g && g.pastilles && g.pastilles.actif === false ? 0 : notes.filter((n) => moment(n) > vus).length;
    cloche = h('button', { class: 'haut-rond', type: 'button', title: 'Messages de ton assistant', 'aria-label': neufs ? `Messages de ton assistant, ${neufs} nouveau${neufs > 1 ? 'x' : ''}` : `Messages de ton assistant (${notes.length})`, 'aria-expanded': 'false' }, icone('cloche'), neufs ? pastille(neufs) : notes.length ? h('span', { class: 'point' }) : null);
    panneau = h('div', { class: 'haut-panneau', hidden: true }, h('h2', null, 'Messages de ton assistant'),
      notes.length ? h('ul', { class: 'liste' }, notes.slice(0, 6).map((n) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, n.titre), h('div', { class: 'detail' }, n.texte), h('div', { class: 'detail' }, `${jourLisible(n.date)} · ${n.heure}`)))))
        : h('p', { class: 'vide' }, 'Aucun message pour l\'instant.'));
    const dehors = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !panneau.contains(e.target) && !cloche.contains(e.target)) fermer(); };
    const fermer = () => { panneau.hidden = true; cloche.setAttribute('aria-expanded', 'false'); document.removeEventListener('click', dehors, true); document.removeEventListener('keydown', dehors, true); fermerPanneauHaut = null; };
    cloche.addEventListener('click', () => {
      if (!panneau.hidden) { fermer(); return; }
      panneau.hidden = false; cloche.setAttribute('aria-expanded', 'true'); fermerPanneauHaut = fermer;
      // Ouvrir la cloche, c'est avoir vu les messages : sa pastille s'éteint.
      if (notes.length) { garde.ecrire('cloche-vue', notes.map(moment).sort().pop()); const p = cloche.querySelector('.pastille-n'); if (p) p.replaceWith(h('span', { class: 'point' })); cloche.setAttribute('aria-label', `Messages de ton assistant (${notes.length})`); }
      document.addEventListener('click', dehors, true); document.addEventListener('keydown', dehors, true);
    });
    }
    const prenom = g && g.prenom && !/^à remplir$/i.test(g.prenom) ? g.prenom : '';
    haut.replaceChildren(onglets, h('div', { class: 'haut-actions' },
      cerveau ? h('button', { class: 'haut-rond raccourci-cerveau', type: 'button', title: 'Second cerveau : explorer ton Brain en 3D', 'aria-label': 'Ouvrir le second cerveau', onclick: () => cerveau.ouvrir() }, cerveau.icone(true)) : null,
      capture ? h('button', { class: 'haut-rond', type: 'button', title: 'Noter une idée (Ctrl+I)', 'aria-label': 'Noter une idée', onclick: () => capture.ouvrir() }, icone('idee')) : null,
      h('button', { class: 'haut-rond raccourci-portail', type: 'button', title: `Tous les raccourcis (${/Mac|iPhone|iPad/.test(navigator.platform || '') ? '⌘' : 'Ctrl'} + K)`, 'aria-label': 'Ouvrir tous les raccourcis', 'aria-haspopup': 'dialog', onclick: ouvrirPalette }, icone('plus')),
      h('button', { class: 'haut-rond vif micro-tel', type: 'button', title: `Parler à ${(g && g.assistant) || 'ton assistant'}`, 'aria-label': `Parler à ${(g && g.assistant) || 'ton assistant'}`, 'aria-current': etat.onglet === 'parler' ? 'page' : null, onclick: () => aller('parler') }, icone('micro')),
      cloche,
      h('button', { class: 'haut-rond avatar', type: 'button', title: nomEspace('reglages'), 'aria-label': nomEspace('reglages'), 'aria-current': ici === 'systeme' ? 'true' : null, onclick: () => aller('reglages') }, prenom ? prenom[0].toUpperCase() : icone('reglage')),
      panneau));
    onglets.scrollLeft = glisse;
    const courant = onglets.querySelector('[aria-current]'); if (courant && courant.scrollIntoView) courant.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    glisser(courant, avantHaut);
  }
  // Le « + » et Ctrl + K ouvrent le portail des raccourcis (portail.js) : tout l'écran, une recherche en haut, une affiche par espace.
  function ouvrirPalette() { if (portail) portail.ouvrir(); }
  // Ce que le portail montre : chaque espace avec son nom choisi, son univers, et s'il est masqué.
  // Les ronds de l'accueil tiennent sur une seule ligne : ceux qui dépassent sont retirés de la ligne (le « + » les garde tous).
  const largeurRonds = typeof ResizeObserver === 'function' ? new ResizeObserver((vus) => { for (const v of vus) { if (v.target.isConnected) ajusterRonds(v.target); else largeurRonds.unobserve(v.target); } }) : null;
  function ajusterRonds(nav) {
    const tous = [...nav.children]; const large = nav.clientWidth; if (!large || !tous.length) return;
    for (const r of tous) r.hidden = false;
    const pas = tous[0].offsetWidth + (parseFloat(getComputedStyle(nav).columnGap) || 0);
    const places = Math.max(2, Math.floor((large + (pas - tous[0].offsetWidth)) / Math.max(pas, 1)));
    tous.slice(0, -1).forEach((r, i) => { r.hidden = i >= places - 1; });
  }
  function uneLigneDeRonds(nav) { if (largeurRonds) largeurRonds.observe(nav); return nav; }
  function espacesDuPortail() {
    const masques = habillage().masques || [];
    // Les mêmes pastilles que dans le menu : un seul calcul, côté moteur.
    const comptes = pastillesVisibles();
    return GROUPES.flatMap(([cle, , ids]) => ids.map((id) => { const o = ONGLETS.find((x) => x[0] === id); return o && PAGES[id] ? { id, ic: o[2], nom: nomEspace(id), origine: o[1], axe: cle, nomAxe: nomAxe(cle), masque: masques.includes(id), compte: comptes[id] ? comptes[id].n : 0, attente: comptes[id] ? comptes[id].texte : '', ici: etat.onglet === id } : null; })).filter(Boolean)
      .concat(PAGES.parler && !GROUPES.some((x) => x[2].includes('parler')) ? [{ id: 'parler', ic: 'micro', nom: nomEspace('parler'), origine: 'Parler', axe: 'dashboard', nomAxe: nomAxe('dashboard'), masque: masques.includes('parler'), compte: 0, ici: false }] : []);
  }
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || !code) return;
    const k = String(e.key).toLowerCase();
    if (k === 'k') { e.preventDefault(); ouvrirPalette(); } else if (k === 'i' && capture) { e.preventDefault(); capture.ouvrir(); } else if (k === 'b') { e.preventDefault(); plierMenu(!etroit()); }
  });
  let finArrivee;
  async function aller(id, sansHistorique) {
    // « Parler » n'est plus une page : c'est une fenêtre qui s'ouvre par-dessus celle où l'on est.
    if (id === 'parler') { ouvrirVoix(); if (etat.pageFaite) return; id = 'aujourdhui'; }
    etat.pageFaite = true;
    etat.onglet = id;
    if (axeDe(id)) dernierEspace[axeDe(id)[0]] = id;
    // L'adresse suit l'espace ouvert : les flèches « précédent » et « suivant » du navigateur marchent, et recharger la page y revient.
    try { if (!sansHistorique && location.hash.slice(1) !== id) history.pushState(null, '', `#${id}`); } catch { /* sans historique, tant pis */ }
    document.title = `${nomEspace(id)} · ${(etat.general && etat.general.assistant) || 'Assistant'}`;
    // La rubrique ouverte reste visible : son axe se déplie s'il était replié, et le menu défile jusqu'à elle.
    const axe = GROUPES.find((x) => x[2].includes(id));
    if (axe && replies().includes(axe[0])) garde.ecrire('menu-replie', replies().filter((x) => x !== axe[0]));
    dessinerBarre();
    const courant = document.querySelector('.onglet[aria-current="page"]');
    if (courant && courant.scrollIntoView) courant.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    clearTimeout(finArrivee); scene().classList.add('arrive');
    scene().replaceChildren(h('p', { class: 'attente' }, 'Un instant…'));
    try { await PAGES[id](); } catch (e) { scene().replaceChildren(h('div', { class: 'carte' }, h('h2', null, 'Un souci'), h('p', null, e.message))); }
    if (etat.onglet === id) { window.scrollTo(0, 0); const rangs = rangerArrivee(scene()); finArrivee = setTimeout(() => scene().classList.remove('arrive'), 560 + rangs * 50); }
    scene().focus({ preventScroll: true });
  }
  window.addEventListener('popstate', () => { const id = location.hash.slice(1); if (PAGES[id] && id !== etat.onglet && code) aller(id, true); });
  async function rafraichir() { etat.general = await appel('/api/etat'); appliquerApparence(etat.general.apparence); document.title = `${nomEspace(etat.onglet)} · ${etat.general.assistant}`; dessinerBarre(); }
  // Le titre d'une page suit le nom que la personne a donné à l'espace.
  function entete(titre, sous, droite) { if (titre === nomOrigine(etat.onglet)) titre = nomEspace(etat.onglet); return h('header', { class: 'entete' }, h('div', null, h('h1', null, titre), sous ? h('p', { class: 'date' }, sous) : null), droite || null); }

  // ---------- Aujourd'hui ----------
  function etiquettesTache(t, aujourdhui) {
    return [
      t.priorite === 'haute' ? h('span', { class: 'etiquette haute' }, 'Priorité') : null,
      t.echeance ? h('span', { class: `etiquette${t.echeance < aujourdhui ? ' retard' : ''}` }, t.echeance < aujourdhui ? `En retard · ${jourLisible(t.echeance)}` : jourLisible(t.echeance)) : null,
      t.projet ? h('span', { class: 'etiquette' }, t.projet) : null,
    ];
  }
  async function marquerFaite(t) {
    await appel('/api/table/modifier', { table: 'taches', id: t.id, changement: { statut: 'fait' } });
    bulle('Tâche cochée.'); await rafraichir(); await PAGES[etat.onglet]();
  }
  // Les relances : ce que l'assistant a préparé. La personne répond d'un clic ; envoyer reste une demande à part.
  function carteRelances(g) {
    const liste = (g.relances && g.relances.liste) || [];
    if (!liste.length) return null;
    const repondre = async (r, reponse, jusqua) => { try { await appel('/api/relance/repondre', { id: r.id, reponse, jusqua }); bulle(reponse === 'reporter' ? 'Je te la rappellerai.' : reponse === 'faite' ? 'Relance fermée.' : reponse === 'ecartee' ? 'Je n\'y reviendrai pas.' : 'C\'est noté.'); await pageAujourdhui(); } catch (e) { bulle(e.message, true); } };
    return h('section', { class: 'carte relances' }, h('h2', null, `Ce que j'ai préparé pour toi · ${liste.length}`),
      h('div', { class: 'pile' }, liste.map((r) => {
        const zone = h('div', { class: 'brouillon', hidden: true });
        const plusTard = h('select', { class: 'champ mini', 'aria-label': 'Me le rappeler' }, [['', 'Plus tard…'], ['ce-soir', 'Ce soir'], ['demain', 'Demain matin'], ['semaine', 'Lundi prochain']].map(([v, n]) => h('option', { value: v }, n)));
        plusTard.addEventListener('change', () => { if (plusTard.value) repondre(r, 'reporter', plusTard.value); });
        const voir = h('button', { class: 'bouton plein', type: 'button', onclick: async () => {
          if (!zone.hidden) { zone.hidden = true; voir.textContent = 'Montre-moi'; return; }
          try {
            const d = await appel(`/api/relance?id=${encodeURIComponent(r.id)}`);
            zone.replaceChildren(d.brouillon ? prose(d.brouillon) : h('p', { class: 'petit' }, 'Pas de brouillon pour cette relance.'), h('p', { class: 'petit' }, 'Pour l\'envoyer, dis-le à ton assistant : il te demandera ton accord au moment d\'agir.'));
            zone.hidden = false; voir.textContent = 'Replier';
          } catch (e) { bulle(e.message, true); }
        } }, 'Montre-moi');
        return h('article', { class: 'fiche' },
          h('div', { class: 'titre' }, r.titre, r.statut === 'reportee' ? h('span', { class: 'etiquette' }, ` rappel ${jourLisible(r.rappel)}`) : null),
          h('div', null, `${r.constat}${r.question ? ` ${r.question}` : ''}`),
          zone,
          h('div', { class: 'bas' }, r.brouillon ? voir : null,
            h('button', { class: 'bouton', type: 'button', onclick: () => repondre(r, 'faite') }, 'C\'est fait'),
            plusTard,
            h('button', { class: 'bouton', type: 'button', onclick: () => repondre(r, 'ecartee') }, 'Pas intéressé'),
            h('button', { class: 'relire', type: 'button', onclick: () => repondre(r, 'pas-utile') }, 'Ce n\'était pas utile')));
      })));
  }
  // ---------- Agenda et mails : petits outils communs ----------
  // Pose le contenu de la page ; une partie absente (null) est simplement laissée de côté.
  const poser = (...enfants) => scene().replaceChildren(...enfants.filter((x) => x !== null && x !== undefined && x !== false));
  const heureDe = (iso) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const dureeLisible = (a, b) => { const m = Math.round((new Date(b) - new Date(a)) / 60000); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`; };
  const jourIso = (d) => d.toLocaleDateString('sv-SE');
  const ajouterJours = (iso, n) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return jourIso(d); };
  const initiales = (de) => { const nom = String(de || '').replace(/<[^>]*>/g, '').replace(/["']/g, '').trim() || '?'; const m = nom.split(/[\s@.]+/).filter(Boolean); return ((m[0] || '?')[0] + ((m[1] || '')[0] || '')).toUpperCase(); };
  const nomDe = (de) => String(de || '').replace(/<[^>]*>/g, '').replace(/"/g, '').trim() || String(de || '');
  function quand(iso) {
    const d = new Date(iso); const auj = new Date();
    if (d.toDateString() === auj.toDateString()) return heureDe(iso);
    const hier = new Date(); hier.setDate(hier.getDate() - 1);
    if (d.toDateString() === hier.toDateString()) return 'Hier';
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }
  function dansCombien(iso) {
    const m = Math.round((new Date(iso) - Date.now()) / 60000);
    if (m < 0 || m > 180) return '';
    return m < 1 ? 'Maintenant' : m < 60 ? `Dans ${m} min` : `Dans ${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
  }
  const lienSur = (url) => (/^https:\/\//.test(String(url || '')) ? url : null);
  const PRIORITE = { urgent: ['Urgent', 'haute'], important: ['Important', ''], normal: ['', ''], faible: ['', ''] };
  const CATEGORIE = { client: 'Client', prospect: 'Prospect', partenaire: 'Partenaire', fournisseur: 'Fournisseur', facture: 'Facture', contrat: 'Contrat', administration: 'Administration', personnel: 'Perso', information: 'Info', notification: 'Notification', newsletter: 'Newsletter', spam: 'Indésirable' };
  function etiquettesMail(m) {
    const [p, cls] = PRIORITE[m.priorite] || ['', ''];
    return [
      p ? h('span', { class: `etiquette ${cls}` }, p) : null,
      m.categorie && CATEGORIE[m.categorie] ? h('span', { class: 'etiquette' }, CATEGORIE[m.categorie]) : null,
      m.analyse && m.analyse.a_repondre ? h('span', { class: 'etiquette accent' }, 'À répondre') : null,
      m.analyse && m.analyse.suspect ? h('span', { class: 'etiquette danger', title: 'Ce mail demande une action sensible : vérifie l\'expéditeur avant tout.' }, 'Suspect') : null,
    ];
  }

  // Relier Google : le pas-à-pas, puis le bouton qui ouvre la page de Google.
  async function carteGoogle(apres) {
    const g = await appel('/api/google');
    const recharger = async () => { await (apres || (() => aller(etat.onglet)))(); };
    const fichier = h('input', { type: 'file', accept: '.json,application/json', class: 'champ' });
    fichier.addEventListener('change', async () => {
      const f = fichier.files && fichier.files[0]; if (!f) return;
      try { await appel('/api/google/client', { texte: await f.text() }); bulle('Accès Google préparé. Relie maintenant ton compte.'); await recharger(); } catch (e) { bulle(e.message, true); }
    });
    const connecter = async () => {
      try {
        const r = await appel('/api/google/connecter', { domaine: '' });
        const fenetre = window.open(r.url, '_blank', 'noopener,noreferrer');
        bulle(fenetre === null ? 'Ouvre la page de Google avec le lien affiché.' : 'Dis oui sur la page de Google, puis reviens ici.');
        zone.replaceChildren(h('p', null, 'En attente de ton accord sur la page de Google… '), h('a', { href: r.url, target: '_blank', rel: 'noopener noreferrer', class: 'relire' }, 'Rouvrir la page de Google'));
        const debut = Date.now();
        const suivre = setInterval(async () => {
          try {
            const x = await appel('/api/google');
            if (x.connexion.etat === 'reliee') { clearInterval(suivre); bulle(`${x.connexion.email} est relié. Je recopie ton agenda et tes mails…`); await recharger(); }
            else if (x.connexion.etat === 'echec') { clearInterval(suivre); bulle(x.connexion.erreur, true); await recharger(); }
            else if (Date.now() - debut > 11 * 60000) clearInterval(suivre);
          } catch { clearInterval(suivre); }
        }, 2500);
      } catch (e) { bulle(e.message, true); }
    };
    const zone = h('div', { class: 'pile' });
    if (!g.client) {
      zone.append(
        h('p', null, 'Une seule fois : crée ton accès Google (10 minutes). Il reste à toi : ni Brain OS ni personne d\'autre ne passe par lui.'),
        h('ol', { class: 'etapes' },
          h('li', null, 'Ouvre ', h('a', { href: 'https://console.cloud.google.com/projectcreate', target: '_blank', rel: 'noopener noreferrer' }, 'Google Cloud'), ' avec ton compte Google et crée un projet nommé « Brain OS ».'),
          h('li', null, 'Dans « API et services » → « Bibliothèque », active « Gmail API » puis « Google Calendar API ».'),
          h('li', null, 'Dans « Google Auth Platform » (écran de consentement) : type « Externe », nom « Brain OS », ton adresse. Dans « Audience », ajoute ton adresse comme utilisateur test, puis clique « Publier l\'application » : sans cela, l\'accès s\'arrête au bout de 7 jours.'),
          h('li', null, 'Dans « Clients » (ou « Identifiants ») : « Créer un client » → type « Application de bureau » → nom « Brain OS » → « Télécharger le JSON ».'),
          h('li', null, 'Donne ce fichier ici :')),
        fichier,
        h('p', { class: 'petit' }, 'Le fichier reste sur cet ordinateur, dans ton dossier privé. Il n\'est jamais copié dans ton Brain ni sur GitHub.'));
    } else {
      zone.append(
        g.comptes.length ? h('ul', { class: 'liste' }, g.comptes.map((c) => {
          const ag = g.agendas.find((x) => x.email === c.email);
          return h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, c.email),
            h('div', { class: 'detail' }, `${(c.services || []).map((s) => (s === 'mails' ? 'Mails' : 'Agenda')).join(' + ')}${c.domaine ? ` · ${c.domaine}` : ''} · ${c.statut === 'a-reconnecter' ? 'à reconnecter' : ag && ag.derniere ? `synchronisé ${quand(ag.derniere)}` : 'pas encore synchronisé'}`)),
          c.statut === 'a-reconnecter' ? h('button', { class: 'bouton', type: 'button', onclick: connecter }, 'Reconnecter') : null,
          h('button', { class: 'relire', type: 'button', onclick: async () => {
            if (!window.confirm(`Retirer ${c.email} ?\n\nGoogle oubliera l'accès de ton assistant, et la copie de cet agenda et de ces mails sera effacée de cet ordinateur. Rien n'est effacé dans Gmail ni dans Google Agenda.`)) return;
            try { await appel('/api/google/deconnecter', { email: c.email }); bulle('Compte retiré.'); await recharger(); } catch (e) { bulle(e.message, true); }
          } }, 'Retirer'));
        })) : h('p', null, 'L\'accès Google est prêt. Relie ton compte : la page de Google s\'ouvre, tu choisis ton compte et tu dis oui.'),
        h('div', { class: 'bas' }, h('button', { class: g.comptes.length ? 'bouton' : 'bouton plein', type: 'button', onclick: connecter }, g.comptes.length ? 'Relier un autre compte Google' : 'Relier mon compte Google')),
        h('p', { class: 'petit' }, 'Ton assistant lit ton agenda et tes mails depuis cet ordinateur. Il n\'envoie rien et n\'efface rien définitivement : chaque geste part d\'un clic de ta part.'));
    }
    return h('section', { class: 'carte' }, h('h2', null, 'Relier Google (Agenda et Gmail)'), zone);
  }
  const resynchroniser = async (bouton, ensuite) => {
    bouton.disabled = true; bouton.textContent = 'Synchronisation…';
    try { const r = await appel('/api/synchroniser', {}); if (r.erreurs && r.erreurs.length) bulle(r.erreurs[0].erreur, true); else bulle('À jour.'); } catch (e) { bulle(e.message, true); }
    await ensuite();
  };
  const ligneSynchro = (s, ensuite) => {
    const b = h('button', { class: 'relire', type: 'button' }, 'Synchroniser');
    b.addEventListener('click', () => resynchroniser(b, ensuite));
    const souci = s && s.erreurs && s.erreurs.length ? s.erreurs[0] : null;
    const quandOk = s && s.derniere ? (quand(s.derniere) === heureDe(s.derniere) ? `à ${heureDe(s.derniere)}` : quand(s.derniere)) : '';
    return h('p', { class: 'petit synchro' }, quandOk ? `Dernière synchronisation réussie ${quandOk} · ` : 'Pas encore synchronisé · ', b,
      souci ? h('span', { class: 'alerte-ligne' }, ` · La dernière tentative a échoué${souci.email ? ` (${souci.email})` : ''} : ${souci.erreur}`) : null);
  };

  // ---------- Les prochaines réunions du jour, en tête de l'accueil ----------
  // Le décompte se recalcule à chaque affichage (la page se redessine chaque minute) à partir de l'heure de début.
  function decompteReunion(r) {
    const m = Math.round((new Date(r.debut) - Date.now()) / 60000);
    if (m <= 0) return { texte: `En cours · finit à ${heureDe(r.fin)}`, vif: true };
    if (m < 60) return { texte: `Dans ${m} min`, vif: m <= 15 };
    return { texte: `Dans ${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`, vif: false };
  }
  // Un petit encart au bord droit de l'accueil : fermé, il montre le nombre de réunions qui restent (et la prochaine
  // dans sa bulle) ; ouvert, il déplie la liste. Les rendez-vous viennent de l'agenda Google relié (copie locale).
  function encartReunions(j) {
    if (!j || !j.relie) return null;
    const liste = j.reunions || [];
    const n = liste.length;
    const prochaine = liste[0];
    const bulleTexte = n
      ? `${n} réunion${n > 1 ? 's' : ''} encore aujourd'hui · ${prochaine.minutes_avant <= 0 || new Date(prochaine.debut) <= new Date() ? `en cours : ${prochaine.titre}` : `prochaine à ${heureDe(prochaine.debut)} : ${prochaine.titre}`}`
      : 'Plus de réunion aujourd\'hui';
    const panneau = h('aside', { class: 'reunions-panneau', id: 'panneau-reunions', 'aria-labelledby': 'titre-reunions-jour', hidden: !etat.reunionsOuvert },
      h('div', { class: 'tete' }, h('h2', { id: 'titre-reunions-jour' }, 'Réunions du jour'),
        h('button', { class: 'fermer-panneau', type: 'button', 'aria-label': 'Fermer les réunions', title: 'Fermer', onclick: () => basculer(false) }, icone('croix'))),
      n ? listeReunions(liste) : h('p', { class: 'vide' }, 'Plus de réunion aujourd\'hui.'),
      fraicheurAgenda(j),
      h('button', { class: 'relire', type: 'button', onclick: () => aller('agenda') }, 'Tout l\'agenda'));
    const bouton = h('button', { class: `reunions-encart${n && decompteReunion(prochaine).vif ? ' imminente' : ''}`, type: 'button', title: bulleTexte, 'aria-label': `Réunions : ${bulleTexte}`, 'aria-expanded': String(Boolean(etat.reunionsOuvert)), 'aria-controls': 'panneau-reunions', onclick: () => basculer(!etat.reunionsOuvert) },
      icone('visio'), h('span', { class: 'reunions-nombre', 'aria-hidden': 'true' }, String(n)));
    function basculer(ouvert) {
      etat.reunionsOuvert = ouvert;
      panneau.hidden = !ouvert;
      bouton.setAttribute('aria-expanded', String(ouvert));
      if (ouvert) { const f = panneau.querySelector('a, button'); if (f) f.focus(); } else bouton.focus();
    }
    panneau.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); basculer(false); } });
    return h('div', { class: 'reunions-bord' }, bouton, panneau);
  }
  // La copie de l'agenda vieillit si Google ne répond plus (accès périmé, agenda en erreur) : on le dit, au lieu de montrer
  // une liste incomplète sans prévenir. Au-delà de 30 minutes (la copie se refait toutes les 10 minutes), c'est un souci.
  function fraicheurAgenda(j) {
    if (!j.agenda_relu) return h('p', { class: 'petit reunions-fraicheur souci' }, 'Ton agenda Google n\'a pas encore été relu.');
    const minutes = Math.round((Date.now() - new Date(j.agenda_relu).getTime()) / 60000);
    const souci = j.synchro && j.synchro.erreurs && j.synchro.erreurs.length ? j.synchro.erreurs[0].erreur : '';
    if (minutes <= 30) return h('p', { class: 'petit reunions-fraicheur' }, `Agenda relu à ${heureDe(j.agenda_relu)}.`);
    const quandTexte = minutes < 120 ? `il y a ${minutes} min` : minutes < 2880 ? `il y a ${Math.round(minutes / 60)} h` : `le ${new Date(j.agenda_relu).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`;
    return h('p', { class: 'petit reunions-fraicheur souci', role: 'status' }, `Attention : ton agenda Google a été relu pour la dernière fois ${quandTexte}. Les rendez-vous créés depuis n'apparaissent pas.${souci ? ` ${souci}` : ''} `,
      h('button', { class: 'relire', type: 'button', onclick: () => aller('agenda') }, 'Voir l\'agenda'));
  }
  function listeReunions(liste) {
    const ligne = (r, i) => {
      const d = decompteReunion(r);
      const p = r.participants || { noms: [], total: 0 };
      const autres = p.total - p.noms.length;
      const avec = p.total ? `Avec ${p.noms.join(', ')}${autres > 0 ? ` et ${autres} autre${autres > 1 ? 's' : ''}` : ''}` : 'Sans invité';
      const visio = r.visio && lienSur(r.visio.lien) ? r.visio : null;
      return h('li', { class: `reunion${i === 0 ? ' premiere' : ''}${d.vif ? ' imminente' : ''}` },
        h('div', { class: 'reunion-heure' }, h('strong', null, heureDe(r.debut)), h('span', { class: 'reunion-decompte' }, d.texte)),
        h('div', { class: 'corps' },
          h('div', { class: 'titre' }, r.titre),
          h('div', { class: 'detail' }, [visio ? visio.outil : '', !visio && r.lieu ? r.lieu : '', dureeLisible(r.debut, r.fin)].filter(Boolean).join(' · ')),
          h('div', { class: 'detail participants' }, avec)),
        visio ? h('a', { class: `bouton${i === 0 ? ' plein' : ''} rejoindre`, href: visio.lien, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Rejoindre « ${r.titre} » sur ${visio.outil} (s'ouvre dans un nouvel onglet)` }, icone('visio'), 'Rejoindre') : null);
    };
    return h('ul', { class: 'liste reunions' }, liste.map(ligne));
  }

  // ---------- Aujourd'hui : la journée en un coup d'œil ----------
  async function pageAujourdhui() {
    await rafraichir();
    const g = etat.general; const j = g.journee || { relie: false };
    const heure = new Date().getHours();
    const salut = heure < 5 ? 'Bonne nuit' : heure < 18 ? 'Bonjour' : 'Bonsoir';
    const prenom = g.prenom && !/^à remplir$/i.test(g.prenom) ? ` ${g.prenom}` : '';
    const prioritaires = g.priorites;
    const rdv = (j.rendez_vous || []);
    const prochain = rdv.find((e) => !e.journee && new Date(e.fin) > new Date());
    const recap = g.brief ? g.brief.texte.split(/\r?\n/).filter((l) => l.trim() && !/^#/.test(l.trim())).slice(0, 4).join('\n') : '';
    const colonneRdv = h('section', { class: 'carte colonne' }, h('div', { class: 'tete' }, h('h2', null, 'Rendez-vous'), h('span', { class: 'petit' }, 'Aujourd\'hui')),
      !j.relie ? h('div', { class: 'pile' }, h('p', { class: 'vide' }, 'Relie ton agenda pour voir tes rendez-vous ici.'), h('button', { class: 'bouton', type: 'button', onclick: () => aller('agenda') }, 'Relier mon agenda'))
        : rdv.length ? h('ul', { class: 'liste rdv' }, rdv.map((e) => {
          const actuel = prochain && e.id === prochain.id && e.compte === prochain.compte;
          const bientot = actuel ? dansCombien(e.debut) : '';
          return h('li', { class: `ligne${actuel ? ' actuel' : ''}${new Date(e.fin) < new Date() ? ' passe' : ''}` },
            h('div', { class: 'heure' }, e.journee ? 'Journée' : heureDe(e.debut)),
            h('div', { class: 'corps' }, h('div', { class: 'titre' }, e.titre),
              h('div', { class: 'detail' }, [e.type === 'webinaire' ? 'Webinaire' : e.visio ? (e.visio_outil || 'Visio') : e.lieu ? e.lieu : '', e.journee ? '' : dureeLisible(e.debut, e.fin)].filter(Boolean).join(' · ')),
              h('div', { class: 'bas' }, h('span', { class: 'etiquette' }, e.calendrier_nom), bientot ? h('span', { class: 'bientot' }, bientot) : null)));
        })) : h('p', { class: 'vide' }, 'Aucun rendez-vous aujourd\'hui.'),
      j.conflits ? h('p', { class: 'alerte-ligne' }, `${j.conflits} chevauchement${j.conflits > 1 ? 's' : ''} aujourd'hui`, ' · ', h('button', { class: 'relire', type: 'button', onclick: () => aller('agenda') }, 'voir')) : null);
    const colonneTaches = h('section', { class: 'carte colonne' }, h('div', { class: 'tete' }, h('h2', null, 'Tâches prioritaires'), h('span', { class: 'petit' }, `${prioritaires.length}`)),
      prioritaires.length ? h('ul', { class: 'liste' }, prioritaires.map((t) => h('li', { class: 'ligne' },
        h('button', { class: 'coche', type: 'button', title: 'Marquer comme faite', 'aria-label': `Marquer « ${t.titre} » comme faite`, onclick: () => marquerFaite(t).catch((e) => bulle(e.message, true)) }, icone('coche')),
        h('div', { class: 'corps' }, h('div', { class: 'titre' }, t.titre)),
        t.priorite === 'haute' || (t.echeance && t.echeance <= g.date) ? h('span', { class: 'etiquette haute' }, 'Urgent') : t.priorite === 'moyenne' ? h('span', { class: 'etiquette' }, 'Important') : null)))
        : h('p', { class: 'vide' }, 'Rien d\'ouvert. Profite.'));
    const importants = (j.courrier && j.courrier.importants) || [];
    const colonneMails = h('section', { class: 'carte colonne' }, h('div', { class: 'tete' }, h('h2', null, 'E-mails importants'), h('span', { class: 'petit' }, 'À traiter')),
      !j.relie ? h('div', { class: 'pile' }, h('p', { class: 'vide' }, 'Relie ta boîte Gmail pour que je trie tes mails.'), h('button', { class: 'bouton', type: 'button', onclick: () => aller('mails') }, 'Relier mes mails'))
        : importants.length ? h('ul', { class: 'liste' }, importants.map((m) => h('li', { class: 'ligne mail' },
          h('div', { class: `avatar${m.priorite === 'urgent' ? ' vif' : ''}` }, initiales(m.de)),
          h('div', { class: 'corps' }, h('div', { class: 'titre' }, nomDe(m.de), h('span', { class: 'quand' }, quand(m.date))),
            h('div', { class: 'objet' }, m.objet), h('div', { class: 'detail' }, m.analyse && m.analyse.resume ? m.analyse.resume : m.extrait),
            h('div', { class: 'bas' }, etiquettesMail(m), h('button', { class: 'relire', type: 'button', onclick: () => { etat.mailOuvert = { compte: m.compte, id: m.id }; aller('mails'); } }, 'Répondre'))))))
          : h('p', { class: 'vide' }, 'Rien d\'important en attente.'));
    // La question du jour : ce que la personne écrit ici part chez l'assistant, dans l'espace Parler.
    const masques = habillage().masques || [];
    const champQ = h('input', { type: 'text', class: 'question-champ', placeholder: 'Sur quoi on travaille aujourd\'hui ?', 'aria-label': `Demander à ${g.assistant}`, enterkeyhint: 'send' });
    const poserQuestion = () => { const t = champQ.value.trim(); if (t) etat.question = t; aller('parler'); };
    champQ.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); poserQuestion(); } });
    const question = h('div', { class: 'question', role: 'search' }, icone('loupe'), champQ,
      h('button', { class: 'question-micro', type: 'button', title: `Parler à ${g.assistant}`, 'aria-label': `Parler à ${g.assistant}`, onclick: poserQuestion }, icone('micro')));
    // Les raccourcis : un rond par espace utile au quotidien. Un espace masqué dans les réglages n'y figure pas.
    const ronds = ['agenda', 'mails', 'taches', 'idees', 'mediatheque', 'contacts', 'webinaires', 'croissance', 'competences', 'dirigeant', 'outils'].filter((id) => PAGES[id] && !masques.includes(id))
      .map((id, i) => { const p = pastillesVisibles()[id]; return h('button', { class: `rond r${i % 6}`, type: 'button', title: p ? p.texte : null, 'aria-label': p ? `${nomEspace(id)}, ${p.texte}` : null, onclick: () => aller(id) }, h('span', { class: 'rond-icone' }, icone((ONGLETS.find((o) => o[0] === id) || [])[2]), p ? pastille(p.n) : null), h('span', { class: 'rond-nom' }, nomEspace(id))); });
    ronds.push(h('button', { class: 'rond plus', type: 'button', 'aria-haspopup': 'dialog', 'aria-label': 'Plus : ouvrir tous les raccourcis', onclick: ouvrirPalette }, h('span', { class: 'rond-icone' }, icone('plus')), h('span', { class: 'rond-nom' }, 'Plus')));
    // Le prochain webinaire inscrit à l'agenda, avec son décompte.
    const w = j.prochain_webinaire;
    const joursAvant = w ? Math.round((new Date(`${String(w.debut).slice(0, 10)}T12:00:00`) - new Date(`${g.date}T12:00:00`)) / 86400000) : 0;
    const webinaire = w ? h('button', { class: 'prochain-webinaire', type: 'button', onclick: () => aller(PAGES.webinaires && !masques.includes('webinaires') ? 'webinaires' : 'agenda') },
      h('span', { class: 'decompte' }, joursAvant <= 0 ? 'Aujourd\'hui' : `J-${joursAvant}`),
      h('span', null, h('span', { class: 'surtitre' }, 'Prochain webinaire'), h('strong', null, w.titre), h('span', { class: 'petit' }, ` · ${new Date(w.debut).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à ${heureDe(w.debut)}`))) : null;
    const entreprises = g.entreprises || [];
    const carteEntreprises = entreprises.length ? h('section', { class: 'carte' }, h('div', { class: 'tete' }, h('h2', null, entreprises.length > 1 ? 'Mes entreprises' : 'Mon entreprise'),
      PAGES.dirigeant && !masques.includes('dirigeant') ? h('button', { class: 'relire', type: 'button', onclick: () => aller('dirigeant') }, 'Tout voir') : null),
      h('div', { class: 'grille entreprises' }, entreprises.map((e) => h('article', { class: 'fiche' },
        h('div', { class: 'titre' }, e.nom),
        e.resume ? h('div', { class: 'detail' }, e.resume) : null,
        e.projets.length ? h('div', { class: 'bas' }, e.projets.map((p) => h('span', { class: 'etiquette' }, p))) : h('div', { class: 'detail' }, 'Aucun projet ouvert.'))))) : null;
    poser(
      h('header', { class: 'accueil' },
        h('p', { class: 'surtitre' }, new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })),
        h('h1', null, `${salut}${prenom}, `, h('span', { class: 'degrade' }, 'voici ta journée.')),
        question,
        webinaire),
      encartReunions(j) || h('div', { hidden: true }),
      uneLigneDeRonds(h('nav', { class: 'ronds', 'aria-label': 'Raccourcis' }, ronds)),
      instrumentsAccueil(g, j),
      h('section', { class: 'carte recap' }, h('div', { class: 'icone-ronde' }, icone('routine')),
        h('div', null, h('h2', null, 'Ton récap du matin', g.brief ? h('span', { class: 'petit' }, ` · préparé ${jourLisible(g.brief.date) === jourLisible(g.date) ? 'ce matin' : `le ${jourLisible(g.brief.date)}`}`) : null),
          recap ? prose(recap) : h('p', { class: 'vide' }, `Pas encore de récap. Il arrive chaque matin avec la routine « brief-du-matin », ou demande-le à ${g.assistant}.`),
          h('div', { class: 'bas' }, g.brief ? h('button', { class: 'relire', type: 'button', onclick: () => lire(g.brief.texte) }, 'Lire à voix haute') : null,
            h('button', { class: 'relire', type: 'button', onclick: () => aller('parler') }, `Parler à ${g.assistant}`)))),
      h('div', { class: 'grille g-3 journee-colonnes' }, colonneRdv, colonneTaches, colonneMails),
      carteRelances(g) || h('div', { hidden: true }),
      carteEntreprises,
      h('div', { class: 'grille g-2' },
        h('section', { class: 'carte' }, h('h2', null, 'Notifications'),
          g.notifications.length ? h('ul', { class: 'liste' }, g.notifications.slice(0, 6).map((n) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, n.titre), h('div', { class: 'detail' }, n.texte), h('div', { class: 'detail' }, `${jourLisible(n.date)} · ${n.heure}`)))))
            : h('p', { class: 'vide' }, 'Aucun message pour l\'instant.')),
        carteEtatBrain(g)),
    );
  }
  // ---------- Les instruments de l'accueil : ce que les pastilles des ronds ne disent pas ----------
  // Les pastilles comptent ce qui attend. Ici : le prochain pas, la tendance de la semaine, le rythme du budget,
  // l'avancée du mois et ce qui demande une décision. Chaque carte mène à sa page ; une carte sans donnée le dit simplement.
  function trace(balise, attributs = {}, ...enfants) {
    const e = document.createElementNS(SVG, balise);
    for (const [k, v] of Object.entries(attributs)) if (v !== null && v !== undefined) e.setAttribute(k, String(v));
    for (const x of enfants) if (x) e.append(x);
    return e;
  }
  const svgDessin = (largeur, hauteur, ...enfants) => trace('svg', { viewBox: `0 0 ${largeur} ${hauteur}`, preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' }, ...enfants);
  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  const versPage = (id, repli) => (PAGES[id] ? id : repli);
  function instrument({ ton, icon, surtitre, vers, nomAction, classe = '' }, ...corps) {
    // Toute la carte est cliquable : le bouton du bas s'étire par-dessus elle ; les autres boutons restent au-dessus.
    return h('section', { class: `instrument i-${ton}${classe ? ` ${classe}` : ''}` },
      h('div', { class: 'i-tete' }, h('span', { class: 'i-pastille' }, icone(icon)), h('span', { class: 'i-surtitre' }, surtitre)),
      ...corps,
      h('button', { class: 'i-aller', type: 'button', onclick: () => aller(vers) }, nomAction, h('span', { 'aria-hidden': 'true' }, ' →')));
  }
  function joursAvantTexte(n) {
    if (n < -1) return `En retard de ${n * -1} jours`;
    if (n === -1) return 'En retard d\'un jour';
    if (n === 0) return 'Aujourd\'hui';
    if (n === 1) return 'Demain';
    return `Dans ${n} jours`;
  }

  // 1. Et maintenant ? Le prochain rendez-vous (avec la visio), sinon la prochaine échéance, sinon la tâche la plus prioritaire.
  function instrumentMaintenant(g, j) {
    const ins = g.instruments || {};
    const r = j.relie ? (j.reunions || [])[0] : null;
    const e = ins.echeance;
    const coche = (t) => h('button', { class: 'bouton i-devant', type: 'button', onclick: () => marquerFaite(t).catch((x) => bulle(x.message, true)) }, icone('coche'), 'C\'est fait');
    if (r) {
      const d = decompteReunion(r);
      const visio = r.visio && lienSur(r.visio.lien) ? r.visio : null;
      const p = r.participants || { noms: [], total: 0 };
      return instrument({ ton: 'maintenant', icon: 'visio', surtitre: 'Prochain rendez-vous', vers: 'agenda', nomAction: 'Tout l\'agenda', classe: `i-grand${d.vif ? ' i-vif' : ''}` },
        h('p', { class: 'i-decompte' }, d.texte),
        h('p', { class: 'i-titre' }, r.titre),
        h('p', { class: 'i-detail' }, [`${heureDe(r.debut)} – ${heureDe(r.fin)}`, visio ? visio.outil : r.lieu || '', p.total ? `avec ${p.noms.slice(0, 2).join(', ')}${p.total > 2 ? ` et ${p.total - 2} autre${p.total > 3 ? 's' : ''}` : ''}` : ''].filter(Boolean).join(' · ')),
        h('div', { class: 'i-actions' },
          visio ? h('a', { class: 'bouton plein i-devant', href: visio.lien, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Rejoindre « ${r.titre} » sur ${visio.outil} (s'ouvre dans un nouvel onglet)` }, icone('visio'), 'Rejoindre') : null),
        e ? h('p', { class: 'i-ensuite' }, h('span', null, 'Échéance · '), `${e.titre} (${joursAvantTexte(e.jours).toLowerCase()})`) : null);
    }
    if (e) {
      return instrument({ ton: 'maintenant', icon: 'tache', surtitre: 'Prochaine échéance', vers: 'taches', nomAction: 'Toutes mes tâches', classe: `i-grand${e.jours <= 0 ? ' i-vif' : ''}` },
        h('p', { class: 'i-decompte' }, joursAvantTexte(e.jours)),
        h('p', { class: 'i-titre' }, e.titre),
        h('p', { class: 'i-detail' }, [new Date(`${e.echeance}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }), e.priorite === 'haute' ? 'priorité haute' : ''].filter(Boolean).join(' · ')),
        h('div', { class: 'i-actions' }, coche(e)));
    }
    const t = (g.priorites || [])[0];
    if (t) {
      return instrument({ ton: 'maintenant', icon: 'tache', surtitre: 'À faire en premier', vers: 'taches', nomAction: 'Toutes mes tâches', classe: 'i-grand' },
        h('p', { class: 'i-decompte' }, t.priorite === 'haute' ? 'Priorité haute' : 'Sans échéance'),
        h('p', { class: 'i-titre' }, t.titre),
        h('p', { class: 'i-detail' }, j.relie ? 'Aucun autre rendez-vous aujourd\'hui, et aucune tâche n\'a d\'échéance.' : 'Aucune tâche n\'a d\'échéance. Relie ton agenda pour voir aussi tes rendez-vous ici.'),
        h('div', { class: 'i-actions' }, coche(t)));
    }
    return instrument({ ton: 'maintenant', icon: 'coche', surtitre: 'Et maintenant ?', vers: 'taches', nomAction: 'Ajouter une tâche', classe: 'i-grand i-calme' },
      h('p', { class: 'i-decompte' }, 'Rien de prévu'),
      h('p', { class: 'i-detail' }, j.relie ? 'Plus de rendez-vous aujourd\'hui et aucune tâche ouverte.' : 'Aucune tâche ouverte. Relie ton agenda pour voir aussi tes rendez-vous ici.'));
  }

  // 2. Ta semaine : les tâches terminées chaque jour, et l'écart avec les 7 jours d'avant.
  function instrumentSemaine(s) {
    if (!s) return instrument({ ton: 'semaine', icon: 'tache', surtitre: 'Ta semaine', vers: 'taches', nomAction: 'Mes tâches' }, h('p', { class: 'i-vide' }, 'Je n\'arrive pas à relire tes tâches pour l\'instant.'));
    const max = Math.max(1, ...s.jours.map((x) => x.faites));
    const L = 140; const H = 46; const pas = L / 7; const large = pas * 0.56;
    const barres = s.jours.map((x, i) => {
      const hb = x.faites ? Math.max(4, (x.faites / max) * (H - 4)) : 2;
      return trace('rect', { x: (i * pas + (pas - large) / 2).toFixed(1), y: (H - hb).toFixed(1), width: large.toFixed(1), height: hb.toFixed(1), rx: 3, class: `${x.faites ? 'plein' : 'creux'}${i === 6 ? ' ajd' : ''}` });
    });
    const initiales = s.jours.map((x, i) => h('span', { class: i === 6 ? 'ajd' : null }, new Date(`${x.jour}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'narrow' })));
    const ecart = s.ecart > 0 ? h('span', { class: 'i-ecart monte' }, `+${s.ecart} vs 7 jours d'avant`) : s.ecart < 0 ? h('span', { class: 'i-ecart baisse' }, `${s.ecart} vs 7 jours d'avant`) : s.total ? h('span', { class: 'i-ecart' }, 'autant que les 7 jours d\'avant') : null;
    const resume = `${pluriel(s.total, 'tâche')} terminée${s.total > 1 ? 's' : ''} ces 7 derniers jours : ${s.jours.map((x) => `${new Date(`${x.jour}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long' })} ${x.faites}`).join(', ')}.`;
    return instrument({ ton: 'semaine', icon: 'tache', surtitre: 'Ta semaine', vers: 'taches', nomAction: 'Mes tâches' },
      h('p', { class: 'i-valeur' }, String(s.total), h('small', null, ` tâche${s.total > 1 ? 's' : ''} terminée${s.total > 1 ? 's' : ''}`)),
      ecart,
      h('figure', { class: 'i-graphe', role: 'img', 'aria-label': resume }, svgDessin(L, H, ...barres), h('div', { class: 'i-jours', 'aria-hidden': 'true' }, initiales)),
      s.total ? null : h('p', { class: 'i-vide' }, s.avant ? `Aucune cette semaine, ${s.avant} la semaine d'avant.` : 'Aucune tâche terminée ces 14 derniers jours.'));
  }

  // 3. Budget IA : la dépense cumulée du mois face au rythme du plafond, et l'estimation de fin de mois.
  function instrumentBudget(b) {
    const vers = 'confiance';
    if (!b) return instrument({ ton: 'budget', icon: 'bouclier', surtitre: 'Budget IA du mois', vers, nomAction: 'Le détail' }, h('p', { class: 'i-vide' }, 'Je n\'arrive pas à relire tes dépenses pour l\'instant.'));
    const L = 140; const H = 46;
    const haut = Math.max(b.plafond || 0, b.estimation || 0, b.depense, 0.01);
    const x = (jour) => (jour / b.jours_du_mois) * L; const y = (v) => H - 2 - (v / haut) * (H - 6);
    const points = [[0, y(0)], ...b.cumuls.map((v, i) => [x(i + 1), y(v)])];
    const ligne = points.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`).join(' ');
    const dessin = svgDessin(L, H,
      b.plafond ? trace('line', { x1: 0, y1: y(0).toFixed(1), x2: L, y2: y(b.plafond).toFixed(1), class: 'rythme' }) : null,
      b.plafond ? trace('line', { x1: 0, y1: y(b.plafond).toFixed(1), x2: L, y2: y(b.plafond).toFixed(1), class: 'plafond' }) : null,
      trace('path', { d: `${ligne} L${x(b.jour).toFixed(1)} ${H} L0 ${H} Z`, class: 'aire' }),
      trace('path', { d: ligne, class: 'courbe' }));
    // Le point d'aujourd'hui est un rond HTML posé par-dessus : dans le dessin étiré, il deviendrait une ellipse.
    const point = h('span', { class: 'i-point' });
    point.style.left = `${((x(b.jour) / L) * 100).toFixed(1)}%`; point.style.top = `${((y(b.depense) / H) * 100).toFixed(1)}%`;
    const allure = { 'dans-le-rythme': ['Dans le rythme', 'monte'], 'en-avance': ['Plus vite que le plafond', 'attention'], 'plafond-atteint': ['Plafond atteint', 'baisse'] }[b.allure];
    const resume = `${fr(b.depense)} $ dépensés depuis le 1er${b.plafond ? ` sur un plafond de ${fr(b.plafond)} $` : ''}${b.estimation !== null ? `, environ ${fr(b.estimation)} $ attendus à la fin du mois` : ''}.`;
    return instrument({ ton: 'budget', icon: 'bouclier', surtitre: 'Budget IA du mois', vers, nomAction: 'Le détail' },
      h('p', { class: 'i-valeur' }, `${fr(b.depense)} $`, h('small', null, b.plafond ? ` sur ${fr(b.plafond)} $` : ' ce mois-ci')),
      allure ? h('span', { class: `i-ecart ${allure[1]}` }, allure[0]) : h('span', { class: 'i-ecart' }, 'Pas de plafond fixé'),
      b.executions ? h('figure', { class: 'i-graphe', role: 'img', 'aria-label': resume }, h('div', { class: 'i-trace' }, dessin, point)) : h('p', { class: 'i-vide' }, 'Aucune dépense ce mois-ci.'),
      b.estimation !== null ? h('p', { class: 'i-detail' }, `Fin du mois : vers ${fr(b.estimation)} $`) : b.executions ? h('p', { class: 'i-detail' }, 'L\'estimation de fin de mois arrive après 3 jours.') : null);
  }

  // 4. Mon mois : l'avancée du palier de « Mon année », avec la plante, et la prochaine action.
  function instrumentMois(m) {
    const vers = versPage('objectif', versPage('annee', 'dirigeant'));
    if (!m || !m.defini) {
      return instrument({ ton: 'mois', icon: 'plante', surtitre: 'Mon mois', vers: versPage('annee', vers), nomAction: 'Fixer mon objectif', classe: 'i-calme' },
        h('p', { class: 'i-vide' }, m ? `Aucun objectif fixé pour ${m.annee}. Fixe-le dans « Mon année » : je suivrai ton palier de chaque mois ici.` : 'Je n\'arrive pas à relire « Mon année » pour l\'instant.'));
    }
    const pc = Math.max(0, Math.min(100, Math.round((m.ratio || 0) * 100)));
    const R = 26; const C = 2 * Math.PI * R;
    const anneau = trace('svg', { viewBox: '0 0 64 64', class: 'i-anneau', 'aria-hidden': 'true', focusable: 'false' },
      trace('circle', { cx: 32, cy: 32, r: R, class: 'fond' }),
      trace('circle', { cx: 32, cy: 32, r: R, class: 'plein', 'stroke-dasharray': `${((C * pc) / 100).toFixed(1)} ${C.toFixed(1)}`, transform: 'rotate(-90 32 32)' }));
    const nomMois = m.nom ? m.nom.charAt(0).toUpperCase() + m.nom.slice(1) : '';
    return instrument({ ton: 'mois', icon: 'plante', surtitre: `Mon mois · ${nomMois}`, vers, nomAction: 'Mon objectif', classe: m.fleurit ? 'i-fleur' : '' },
      h('div', { class: 'i-rang' },
        h('div', { class: 'i-cercle', role: 'img', 'aria-label': `Palier du mois avancé à ${pc} %` }, anneau, h('span', { class: 'i-pc' }, `${pc} %`)),
        h('div', null,
          h('p', { class: 'i-titre petit-titre' }, m.objectif.titre),
          h('p', { class: 'i-detail' }, m.fleurit ? 'Palier atteint : la plante fleurit.' : m.theme ? `Thème : ${m.theme}` : `Palier : ${fr(m.objectif.montant)}${m.objectif.unite ? ` ${m.objectif.unite}` : ''}`))),
      h('p', { class: 'i-ensuite' }, h('span', null, 'Prochaine action · '), m.prochaine_action || 'pas encore choisie'));
  }

  // 5. À décider : les accords en attente, les alertes urgentes, la sauvegarde trop ancienne.
  function instrumentDecider(d) {
    if (!d) return instrument({ ton: 'decider', icon: 'cloche', surtitre: 'À décider', vers: 'confiance', nomAction: 'Voir' }, h('p', { class: 'i-vide' }, 'Je n\'arrive pas à relire ce qui t\'attend pour l\'instant.'));
    const actions = { envoyer: 'envoyer', publier: 'publier', payer: 'payer', supprimer: 'supprimer' };
    const lignes = [];
    if (d.accords) lignes.push(h('li', null, h('strong', null, pluriel(d.accords, 'action')), ` attend${d.accords > 1 ? 'ent' : ''} ton oui`, d.premier_accord ? h('span', { class: 'i-detail' }, ` · ${actions[d.premier_accord.action] || d.premier_accord.action}${d.premier_accord.cible ? ` ${d.premier_accord.cible}` : ''}`) : null));
    if (d.urgentes) lignes.push(h('li', null, h('strong', null, `${d.urgentes} alerte${d.urgentes > 1 ? 's' : ''} urgente${d.urgentes > 1 ? 's' : ''}`), d.premiere_alerte ? h('span', { class: 'i-detail' }, ` · ${d.premiere_alerte.titre}`) : null));
    if (d.sauvegarde_ancienne) lignes.push(h('li', null, h('strong', null, 'Sauvegarde'), h('span', { class: 'i-detail' }, d.sauvegarde ? ` · faite ${ilYA(d.sauvegarde)}` : ' · jamais faite')));
    const vers = d.accords ? 'confiance' : d.urgentes ? versPage('alertes', 'confiance') : d.sauvegarde_ancienne ? 'reglages' : 'confiance';
    if (!lignes.length) {
      return instrument({ ton: 'decider', icon: 'coche', surtitre: 'À décider', vers, nomAction: 'Mes accords', classe: 'i-calme' },
        h('p', { class: 'i-valeur' }, 'Rien', h('small', null, ' n\'attend ta décision')),
        h('p', { class: 'i-detail' }, 'Aucun accord en attente, aucune alerte urgente, sauvegarde à jour.'));
    }
    return instrument({ ton: 'decider', icon: 'cloche', surtitre: 'À décider', vers, nomAction: d.accords ? 'Répondre' : 'Voir', classe: 'i-vif' },
      h('ul', { class: 'i-liste' }, lignes));
  }

  function instrumentsAccueil(g, j) {
    const ins = g.instruments || {};
    return h('div', { class: 'grille instruments', role: 'region', 'aria-label': 'Tes instruments du jour' },
      instrumentMaintenant(g, j), instrumentSemaine(ins.semaine), instrumentBudget(ins.budget), instrumentMois(ins.mois), instrumentDecider(ins.decider));
  }

  function carteEtatBrain(g) {
    const b = g.budget; const c = g.compteurs;
    const jauge = h('div', { class: 'jauge' }, h('i')); jauge.firstChild.style.width = `${Math.min(100, b.pourcent || 0)}%`;
    return h('section', { class: 'carte' }, h('h2', null, 'L\'état de ton Brain'),
      h('div', { class: 'paire' }, h('span', null, 'Idées à trier'), h('button', { class: 'relire', type: 'button', onclick: () => aller('idees') }, String(c.idees))),
      h('div', { class: 'paire' }, h('span', null, 'Tâches ouvertes'), h('span', null, c.en_retard ? `${c.taches} (${c.en_retard} en retard)` : String(c.taches))),
      h('div', { class: 'paire' }, h('span', null, 'Budget IA du mois'), h('span', null, b.plafond ? `${fr(b.depense)} $ sur ${fr(b.plafond)} $` : `${fr(b.depense)} $`)), jauge,
      b.alerte ? h('p', { class: 'petit' }, b.alerte) : null,
      h('div', { class: 'paire' }, h('span', null, 'Dernière sauvegarde chiffrée'), h('span', null, g.sauvegarde.derniere ? ilYA(g.sauvegarde.derniere) : 'pas encore')),
      h('div', { class: 'paire' }, h('span', null, 'Téléphone'), h('span', null, g.telegram.associe ? 'relié' : 'non relié')),
      g.actions_incertaines ? h('div', { class: 'paire' }, h('span', null, 'Actions à vérifier'), h('button', { class: 'relire', type: 'button', onclick: () => aller('confiance') }, `${g.actions_incertaines} au résultat incertain`)) : null,
      g.mise_a_jour ? h('div', { class: 'paire' }, h('span', null, 'Mise à jour'), h('span', null, `version ${g.mise_a_jour} disponible`)) : null);
  }

  // ---------- Contacts : la base générale, toutes entreprises confondues ----------
  async function pageContacts() {
    const f = etat.contactsFiltre || (etat.contactsFiltre = { q: '', domaine: '', accord: '' });
    const d = await appel(`/api/contacts?q=${encodeURIComponent(f.q)}&domaine=${encodeURIComponent(f.domaine)}&accord=${encodeURIComponent(f.accord || '')}`);
    const e = d.etat; const relancer = () => pageContacts().catch((x) => bulle(x.message, true));
    const choixDomaine = (valeur, vide) => h('select', { class: 'champ', 'aria-label': 'Entreprise' }, h('option', { value: '' }, vide), e.domaines.map((x) => h('option', { value: x.dossier, selected: x.dossier === valeur || null }, x.nom)));
    // Chercher et filtrer
    const cherche = h('input', { class: 'champ', type: 'search', placeholder: 'Chercher un nom, un mail, une société…', value: f.q, 'aria-label': 'Chercher un contact' });
    let minuteur = null;
    cherche.addEventListener('input', () => { clearTimeout(minuteur); minuteur = setTimeout(() => { f.q = cherche.value; pageContacts().then(() => { const c = document.querySelector('.contacts-cherche input'); if (c) { c.focus(); c.setSelectionRange(c.value.length, c.value.length); } }).catch((x) => bulle(x.message, true)); }, 350); });
    const filtre = choixDomaine(f.domaine, 'Toutes les entreprises'); filtre.append(h('option', { value: 'sans', selected: f.domaine === 'sans' || null }, 'Sans entreprise'));
    filtre.addEventListener('change', () => { f.domaine = filtre.value; relancer(); });
    // L'accord email vient des cockpits : le filtre n'apparaît que si au moins un cockpit le donne.
    const accordsConnus = e.cockpits.some((k) => k.accords_connus);
    const filtreAccord = accordsConnus ? h('select', { class: 'champ', 'aria-label': 'Accord email' },
      [['', 'Avec ou sans accord email'], ['oui', 'Acceptent mes emails'], ['non', 'Ne les reçoivent pas']].map(([v, t]) => h('option', { value: v, selected: v === (f.accord || '') || null }, t))) : null;
    if (filtreAccord) filtreAccord.addEventListener('change', () => { f.accord = filtreAccord.value; relancer(); });
    // Pourquoi une entreprise ne peut pas (ou plus) écrire à ce contact, avec les mots du cockpit.
    const REFUS = { desabonne: 'Désabonné', plainte: 'A signalé un email', rebond: 'Adresse en erreur', aucun: 'Sans accord email' };
    const pastillesAccord = (c) => {
      const plusieurs = new Set(c.liens.filter((l) => l.source === 'cockpit').map((l) => l.entreprise)).size > 1;
      return c.liens.filter((l) => l.peut_recevoir === true || l.peut_recevoir === false).map((l) => {
        const texte = l.peut_recevoir ? 'Accepte tes emails' : (REFUS[l.accord] || 'Ne reçoit pas tes emails');
        return h('span', { class: `etiquette ${l.peut_recevoir ? 'ok' : 'retard'}` }, plusieurs && l.entreprise ? `${texte} · ${l.entreprise}` : texte);
      });
    };
    // Une fiche
    const ligne = (c) => {
      const zone = h('div', { class: 'brouillon', hidden: true });
      const voirRdv = async () => {
        if (!zone.hidden && zone.dataset.vue === 'rdv') { zone.hidden = true; return; }
        try {
          const r = await appel(`/api/contacts/rendez-vous?email=${encodeURIComponent(c.email)}`);
          zone.dataset.vue = 'rdv';
          zone.replaceChildren(r.rendez_vous.length ? h('ul', { class: 'liste' }, r.rendez_vous.map((x) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, x.titre),
            h('div', { class: 'detail' }, `${new Date(x.debut).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · ${heureDe(x.debut)} · ${x.agenda || (x.origine === 'cockpit' ? 'Cockpit' : 'Agenda')}`)))))
            : h('p', { class: 'petit' }, 'Aucun rendez-vous connu avec ce contact (sur les 7 derniers jours et les 90 prochains).'));
          zone.hidden = false;
        } catch (x) { bulle(x.message, true); }
      };
      const modifier = () => {
        if (!zone.hidden && zone.dataset.vue === 'fiche') { zone.hidden = true; return; }
        const direct = c.liens.find((l) => l.source === 'direct') || {};
        const nom = h('input', { class: 'champ', value: c.nom, 'aria-label': 'Nom' }); const mail = h('input', { class: 'champ', type: 'email', value: c.email, placeholder: 'Adresse mail', 'aria-label': 'Adresse mail' });
        const tel = h('input', { class: 'champ', value: c.telephone, placeholder: 'Téléphone', 'aria-label': 'Téléphone' }); const soc = h('input', { class: 'champ', value: c.societe, placeholder: 'Société', 'aria-label': 'Société' });
        const dom = choixDomaine(direct.domaine || '', 'Sans entreprise'); const note = h('textarea', { class: 'champ', rows: 2, placeholder: 'Note', 'aria-label': 'Note' }); note.value = c.note || '';
        zone.dataset.vue = 'fiche';
        zone.replaceChildren(h('div', { class: 'pile serre' }, nom, mail, h('div', { class: 'formulaire' }, tel, soc), dom, note, h('div', { class: 'bas' },
          h('button', { class: 'bouton plein', type: 'button', onclick: async () => { try { await appel('/api/contacts/modifier', { id: c.id, nom: nom.value, email: mail.value, telephone: tel.value, societe: soc.value, domaine: dom.value, note: note.value }); bulle('Contact modifié.'); await pageContacts(); } catch (x) { bulle(x.message, true); } } }, 'Enregistrer'),
          h('button', { class: 'bouton', type: 'button', onclick: () => { zone.hidden = true; } }, 'Fermer'))));
        zone.hidden = false;
      };
      const retirer = async () => {
        if (!window.confirm(`Retirer « ${c.nom} » de tes contacts ?\n\nIl part dans la corbeille du tableau : rien n'est effacé.`)) return;
        try { await appel('/api/contacts/retirer', { id: c.id }); bulle('Contact retiré.'); await pageContacts(); } catch (x) { bulle(x.message, true); }
      };
      const entreprises = [...new Set(c.liens.map((l) => l.entreprise).filter(Boolean))];
      return h('li', { class: 'ligne rdv-ligne contact' },
        h('div', { class: 'avatar' }, initiales(c.nom)),
        h('div', { class: 'corps' },
          h('div', { class: 'titre' }, c.nom, entreprises.map((n) => h('span', { class: 'etiquette accent' }, n)), c.liens.some((l) => l.source === 'direct') ? h('span', { class: 'etiquette' }, 'Ajouté ici') : null, pastillesAccord(c)),
          h('div', { class: 'detail' }, [c.email, c.telephone, c.societe, ...c.etiquettes].filter(Boolean).join(' · ') || 'Aucune coordonnée'),
          c.note ? h('div', { class: 'detail note' }, c.note) : null),
        h('div', { class: 'actions' },
          c.email ? h('button', { class: 'relire', type: 'button', onclick: () => { etat.invitesPre = [c.email]; aller('agenda'); } }, 'Inviter') : null,
          c.email ? h('button', { class: 'relire', type: 'button', onclick: voirRdv }, 'Rendez-vous') : null,
          c.modifiable ? h('button', { class: 'relire', type: 'button', onclick: modifier }, 'Modifier') : null,
          c.modifiable ? h('button', { class: 'relire', type: 'button', onclick: retirer }, 'Retirer') : null),
        zone);
    };
    const MONTRES = 200;
    const liste = h('section', { class: 'carte' }, h('h2', null, `Contacts · ${d.contacts.length}`),
      h('div', { class: 'formulaire contacts-cherche' }, cherche, filtre, filtreAccord),
      d.contacts.length ? h('ul', { class: 'liste' }, d.contacts.slice(0, MONTRES).map(ligne)) : h('p', { class: 'vide' }, e.total ? 'Aucun contact ne correspond.' : 'Aucun contact pour l\'instant. Importe ceux de tes cockpits, ou ajoute-en un à droite.'),
      d.contacts.length > MONTRES ? h('p', { class: 'petit' }, `Les ${MONTRES} premiers sont affichés : affine ta recherche pour voir les autres.`) : null);
    // Nouveau contact
    const nNom = h('input', { class: 'champ', placeholder: 'Nom', 'aria-label': 'Nom' }); const nMail = h('input', { class: 'champ', type: 'email', placeholder: 'Adresse mail', 'aria-label': 'Adresse mail' });
    const nTel = h('input', { class: 'champ', placeholder: 'Téléphone (facultatif)', 'aria-label': 'Téléphone' }); const nSoc = h('input', { class: 'champ', placeholder: 'Société (facultatif)', 'aria-label': 'Société' });
    const nDom = choixDomaine(f.domaine && f.domaine !== 'sans' ? f.domaine : '', 'Sans entreprise'); const nNote = h('textarea', { class: 'champ', rows: 2, placeholder: 'Note (facultatif)', 'aria-label': 'Note' });
    const nouveau = h('section', { class: 'carte' }, h('h2', null, 'Nouveau contact'), h('div', { class: 'pile' }, nNom, nMail, nTel, nSoc, nDom, nNote,
      h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'button', onclick: async () => { try { await appel('/api/contacts/ajouter', { nom: nNom.value, email: nMail.value, telephone: nTel.value, societe: nSoc.value, domaine: nDom.value, note: nNote.value }); bulle('Contact ajouté.'); await pageContacts(); } catch (x) { bulle(x.message, true); } } }, 'Ajouter')),
      h('p', { class: 'petit' }, 'Un contact ajouté ici est gardé dans ton Brain. Tu peux ensuite l\'inviter à un rendez-vous depuis l\'agenda.')));
    // D'où viennent les contacts
    const importer = async (ev) => {
      const b = ev.currentTarget; b.disabled = true;
      try { const r = await appel('/api/contacts/synchroniser', {}); const n = r.faits.reduce((t, x) => t + x.contacts, 0); bulle(r.erreurs.length ? r.erreurs.map((x) => x.erreur).join(' ') : `${n} contact${n > 1 ? 's' : ''} importé${n > 1 ? 's' : ''} de ${r.faits.length} cockpit${r.faits.length > 1 ? 's' : ''}.`, r.erreurs.length > 0 && !r.faits.length); await pageContacts(); } catch (x) { bulle(x.message, true); b.disabled = false; }
    };
    const sources = h('section', { class: 'carte' }, h('h2', null, 'D\'où ils viennent'),
      e.cockpits.length ? h('ul', { class: 'liste' }, e.cockpits.map((k) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, k.nom),
        h('div', { class: 'detail' }, k.releve_le ? `${k.contacts} contact${k.contacts > 1 ? 's' : ''} · mis à jour le ${new Date(k.releve_le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} à ${heureDe(k.releve_le)}` : 'Pas encore importés'),
        k.dernier_changement && k.dernier_changement.phrase ? h('div', { class: 'detail' }, `Dernier changement, le ${new Date(k.dernier_changement.le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} : ${k.dernier_changement.phrase}.`) : null,
        k.releve_le && !k.accords_connus && k.contacts ? h('div', { class: 'detail' }, 'Ce cockpit ne dit pas qui accepte de recevoir tes emails.') : null,
        k.erreur ? h('div', { class: 'detail note' }, `Dernier essai, le ${new Date(k.erreur.le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} à ${heureDe(k.erreur.le)} : ${k.erreur.message}`) : null))))
        : h('p', { class: 'vide' }, 'Aucun cockpit relié. Relie le cockpit d\'une entreprise dans la page Dirigeant.'),
      e.cockpits.length ? h('div', { class: 'bas' }, h('button', { class: 'bouton', type: 'button', onclick: importer }, 'Importer depuis mes cockpits')) : null,
      h('p', { class: 'petit' }, 'Les contacts d\'un cockpit sont une copie gardée sur cet ordinateur : ils se modifient dans le cockpit de leur entreprise, qui fait foi. La copie se met à jour toute seule quand cette page est ouverte, et toutes les heures avec la routine « contacts-des-cockpits » (page Routines).'));
    const chiffres = h('section', { class: 'carte' }, h('h2', null, 'Par entreprise'),
      e.entreprises.length ? h('ul', { class: 'liste' }, e.entreprises.map((x) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, x.nom)), h('span', { class: 'etiquette' }, String(x.contacts))))) : h('p', { class: 'vide' }, 'Rien à compter pour l\'instant.'));
    poser(entete('Contacts', `${e.total} contact${e.total > 1 ? 's' : ''}, dont ${e.avec_mail} avec une adresse mail.${accordsConnus ? ` ${e.peuvent_recevoir} ${e.peuvent_recevoir > 1 ? 'acceptent' : 'accepte'} tes emails${e.ne_recoivent_pas ? `, ${e.ne_recoivent_pas} ne les ${e.ne_recoivent_pas > 1 ? 'reçoivent' : 'reçoit'} pas` : ''}.` : ''}`),
      h('div', { class: 'grille g-2' }, h('div', { class: 'pile' }, liste), h('div', { class: 'pile' }, nouveau, sources, chiffres)));
  }

  // ---------- Webinaires (pack Webinaire) : Jarvis pilote le serveur de webinaire de la personne ----------
  const JOURS_WBN = [[1, 'Lun'], [2, 'Mar'], [3, 'Mer'], [4, 'Jeu'], [5, 'Ven'], [6, 'Sam'], [0, 'Dim']];
  const RAPPELS_WBN = [['confirmation', 'À l\'inscription'], ['veille', 'La veille'], ['heure', 'Une heure avant'], ['debut', 'Au début'], ['replay', 'Le replay, après']];
  const PHASES_WBN = { avant: 'À venir', direct: 'En direct', termine: 'Terminé' };
  const dateWbn = (iso) => (iso ? `${new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à ${heureDe(iso)}` : '');
  const localWbn = (iso) => { const d = iso ? new Date(iso) : new Date(Date.now() + 7 * 864e5); if (!iso) d.setHours(20, 0, 0, 0); return `${jourIso(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  async function copierWbn(texte, dit = 'Lien copié.') { try { await navigator.clipboard.writeText(texte); bulle(dit); } catch { bulle(texte); } }

  async function pageWebinaires() {
    const st = etat.wbn || (etat.wbn = { vue: 'liste', slug: '', edition: '', mode: 'direct' });
    st.jeton = (st.jeton || 0) + 1;
    const d = await appel('/api/webinaires');
    const relancer = () => pageWebinaires().catch((x) => bulle(x.message, true));
    if (!d.lien.relie) return poser(entete('Webinaires', 'Tes webinaires, pilotés depuis ici.'), carteRelierWbn(relancer));
    if (d.erreur) return poser(entete('Webinaires', d.lien.adresse), h('section', { class: 'carte' }, h('h2', null, 'Le serveur ne répond pas'), h('p', null, d.erreur),
      h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'button', onclick: relancer }, 'Réessayer'), boutonDelierWbn(relancer))));
    const w = d.webinaires.find((x) => x.slug === st.slug);
    if (st.vue === 'regie' && w) return vueRegieWbn(d, w, st, relancer);
    if (st.vue === 'inscrits' && w) return vueInscritsWbn(d, w, st, relancer);
    st.vue = 'liste';
    const lienPublic = (x) => `${d.reglages.adresse || d.lien.adresse}/w/${x.slug}`;
    const ligne = (x) => {
      const quand = x.mode === 'direct' ? dateWbn(x.debut) : (x.prochaines[0] ? `Prochaine séance ${dateWbn(x.prochaines[0])}` : 'Aucune séance prévue');
      return h('li', { class: 'ligne rdv-ligne' },
        h('div', { class: 'corps' },
          h('div', { class: 'titre' }, x.titre, h('span', { class: `etiquette${x.mode === 'direct' && x.etat.phase === 'direct' ? ' ok' : ' accent'}` }, x.mode === 'direct' ? PHASES_WBN[x.etat.phase] || 'À venir' : 'Automatisé')),
          h('div', { class: 'detail' }, `${quand} · ${x.bilan.inscrits} inscrit${x.bilan.inscrits > 1 ? 's' : ''}${x.bilan.presents ? ` · ${x.bilan.presents} venu${x.bilan.presents > 1 ? 's' : ''}` : ''}${x.presents ? ` · ${x.presents} en ligne` : ''}`)),
        h('div', { class: 'actions' },
          h('button', { class: 'relire', type: 'button', onclick: () => { st.vue = 'regie'; st.slug = x.slug; relancer(); } }, 'Régie'),
          h('button', { class: 'relire', type: 'button', onclick: () => { st.vue = 'inscrits'; st.slug = x.slug; relancer(); } }, 'Inscrits'),
          h('button', { class: 'relire', type: 'button', onclick: () => copierWbn(lienPublic(x), 'Lien d\'inscription copié.') }, 'Copier le lien'),
          h('button', { class: 'relire', type: 'button', onclick: () => { st.edition = x.slug; relancer(); } }, 'Modifier'),
          h('button', { class: 'relire', type: 'button', onclick: async () => {
            if (!window.confirm(`Retirer « ${x.titre} » de la mise en ligne ?\n\nSa page d'inscription et sa salle ne seront plus accessibles. Ses inscrits restent gardés sur ton serveur.`)) return;
            try { await appel('/api/webinaires/archiver', { slug: x.slug }); bulle('Webinaire retiré.'); relancer(); } catch (e) { bulle(e.message, true); }
          } }, 'Retirer')));
    };
    const liste = h('section', { class: 'carte' }, h('h2', null, `Mes webinaires · ${d.webinaires.length}`),
      d.webinaires.length ? h('ul', { class: 'liste' }, d.webinaires.map(ligne)) : h('p', { class: 'vide' }, 'Aucun webinaire pour l\'instant. Crée le premier à droite.'));
    const enEdition = d.webinaires.find((x) => x.slug === st.edition);
    poser(entete('Webinaires', `Serveur relié : ${d.lien.adresse}`),
      h('div', { class: 'grille g-2' }, h('div', { class: 'pile' }, liste, carteServeurWbn(d, relancer)), h('div', { class: 'pile' }, formulaireWbn(d, enEdition, st, relancer))));
  }

  function boutonDelierWbn(relancer) {
    return h('button', { class: 'bouton', type: 'button', onclick: async () => {
      if (!window.confirm('Délier ce serveur de webinaire ?\n\nJarvis oublie son adresse et sa clé. Le serveur et ses webinaires continuent de tourner.')) return;
      try { await appel('/api/webinaires/delier', {}); relancer(); } catch (e) { bulle(e.message, true); }
    } }, 'Délier ce serveur');
  }
  function carteRelierWbn(relancer) {
    const adresse = h('input', { class: 'champ', type: 'url', placeholder: 'https://webinaire.mon-site.fr', 'aria-label': 'Adresse du serveur de webinaire' });
    const cle = h('input', { class: 'champ', type: 'password', autocomplete: 'off', placeholder: 'Clé de régie (wbn_…)', 'aria-label': 'Clé de régie' });
    return h('div', { class: 'grille g-2' },
      h('section', { class: 'carte' }, h('h2', null, 'Comment ça marche'),
        h('ol', { class: 'etapes' },
          h('li', null, 'Tes participants ont besoin d\'une page sur internet : elle tourne sur un petit serveur à toi (VPS), pas sur cet ordinateur.'),
          h('li', null, 'Installe le pack « Webinaire » dans la page Packs, puis dis à ton assistant : « installe mon serveur de webinaire ». Il te guide pas à pas.'),
          h('li', null, 'À la fin, le serveur affiche une clé de régie. Colle-la ici avec l\'adresse du serveur.'),
          h('li', null, 'Ensuite tout se fait d\'ici : créer un webinaire, lancer le direct, animer le chat, montrer ton offre, voir qui est venu.')),
        h('p', { class: 'petit' }, 'La vidéo du direct passe par YouTube Live, affichée dans ta salle à toi : pas de limite de participants, rien à payer pour la diffusion.')),
      h('section', { class: 'carte' }, h('h2', null, 'Relier mon serveur de webinaire'),
        h('div', { class: 'pile' }, adresse, cle,
          h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'button', onclick: async (ev) => { const b = ev.currentTarget; b.disabled = true; try { await appel('/api/webinaires/relier', { adresse: adresse.value, cle: cle.value }); bulle('Serveur relié.'); relancer(); } catch (e) { bulle(e.message, true); b.disabled = false; } } }, 'Relier')),
          h('p', { class: 'petit' }, 'La clé est gardée dans le dossier privé de cet ordinateur, jamais dans ton Brain ni sur GitHub.'))));
  }
  function carteServeurWbn(d, relancer) {
    const R = d.reglages;
    const adresse = h('input', { class: 'champ', type: 'url', value: R.adresse || '', placeholder: 'https://webinaire.mon-site.fr', 'aria-label': 'Adresse publique' });
    const nom = h('input', { class: 'champ', value: R.expediteur_nom || '', placeholder: 'Nom affiché dans les mails', 'aria-label': 'Nom de l\'expéditeur' });
    const mail = h('input', { class: 'champ', type: 'email', value: R.expediteur_mail || '', placeholder: 'Adresse d\'expédition', 'aria-label': 'Adresse d\'expédition' });
    const mots = h('textarea', { class: 'champ', rows: 2, placeholder: 'Mots refusés dans le chat, séparés par des virgules', 'aria-label': 'Mots refusés dans le chat' }); mots.value = (R.mots_bannis || []).join(', ');
    const essai = h('input', { class: 'champ', type: 'email', placeholder: 'Ton adresse, pour un mail d\'essai', 'aria-label': 'Adresse du mail d\'essai' });
    return h('section', { class: 'carte' }, h('h2', null, 'Mon serveur de webinaire'),
      h('div', { class: 'pile serre' },
        h('p', { class: 'petit' }, d.courrier.pret ? `Mails : prêts, envoyés par ${d.courrier.service}.` : 'Mails : aucun service d\'envoi réglé sur le serveur, donc aucun rappel ne part. Demande à ton assistant : « règle les mails de mon serveur de webinaire ».'),
        adresse, h('div', { class: 'formulaire' }, nom, mail), mots,
        h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'button', onclick: async () => { try { await appel('/api/webinaires/regler', { adresse: adresse.value, expediteur_nom: nom.value, expediteur_mail: mail.value, mots_bannis: mots.value }); bulle('Réglages enregistrés.'); relancer(); } catch (e) { bulle(e.message, true); } } }, 'Enregistrer'), boutonDelierWbn(relancer)),
        d.courrier.pret ? h('div', { class: 'formulaire' }, essai, h('button', { class: 'bouton', type: 'button', onclick: async () => { try { await appel('/api/webinaires/essai-mail', { a: essai.value }); bulle('Mail d\'essai envoyé.'); } catch (e) { bulle(e.message, true); } } }, 'Envoyer un essai')) : null,
        h('p', { class: 'petit' }, `Version du serveur : ${d.version || 'inconnue'}.`)));
  }

  function formulaireWbn(d, w, st, relancer) {
    const mode = w ? w.mode : st.mode; const o = (w && w.offre) || {}; const rp = (w && w.rappels) || {};
    const champ = (attributs, valeur) => { const e = h(attributs.rows ? 'textarea' : 'input', { class: 'champ', ...attributs }); e.value = valeur ?? ''; return e; };
    const titre = champ({ placeholder: 'Titre du webinaire', 'aria-label': 'Titre', maxLength: 140 }, w && w.titre);
    const sous = champ({ placeholder: 'Sous-titre : la promesse en une phrase (facultatif)', 'aria-label': 'Sous-titre', maxLength: 200 }, w && w.sous_titre);
    const description = champ({ rows: 4, placeholder: 'Ce que les participants vont apprendre (facultatif)', 'aria-label': 'Description' }, w && w.description);
    const animateur = champ({ placeholder: 'Animé par… (ton prénom, ton nom)', 'aria-label': 'Animateur', maxLength: 100 }, w && w.animateur);
    const debut = champ({ type: 'datetime-local', 'aria-label': 'Date et heure du direct' }, localWbn(w && w.debut));
    const duree = champ({ type: 'number', min: 5, max: 720, 'aria-label': 'Durée en minutes' }, (w && w.duree_min) || 60);
    const heures = champ({ placeholder: 'Heures des séances, par exemple 12:30, 20:00', 'aria-label': 'Heures des séances' }, w && w.seances ? w.seances.heures.join(', ') : '20:00');
    const joursChoisis = new Set(w && w.seances && w.seances.jours.length ? w.seances.jours : JOURS_WBN.map(([n]) => n));
    const jours = h('div', { class: 'sous-onglets', role: 'group', 'aria-label': 'Jours des séances' }, JOURS_WBN.map(([n, nom]) => h('button', { type: 'button', 'aria-pressed': String(joursChoisis.has(n)), onclick: (ev) => { if (joursChoisis.has(n)) joursChoisis.delete(n); else joursChoisis.add(n); ev.currentTarget.setAttribute('aria-pressed', String(joursChoisis.has(n))); } }, nom)));
    const video = champ({ placeholder: mode === 'direct' ? 'Lien YouTube du direct (tu peux le coller plus tard)' : 'Lien YouTube de la vidéo enregistrée', 'aria-label': 'Lien YouTube' }, w && w.video ? `https://youtu.be/${w.video}` : '');
    const oTitre = champ({ placeholder: 'Titre de l\'offre (facultatif)', 'aria-label': 'Titre de l\'offre', maxLength: 120 }, o.titre);
    const oTexte = champ({ rows: 2, placeholder: 'Une ou deux phrases sur l\'offre', 'aria-label': 'Texte de l\'offre' }, o.texte);
    const oBouton = champ({ placeholder: 'Texte du bouton', 'aria-label': 'Texte du bouton', maxLength: 40 }, o.bouton || 'J\'en profite');
    const oLien = champ({ type: 'url', placeholder: 'Lien de paiement ou de prise de rendez-vous (https://…)', 'aria-label': 'Lien de l\'offre' }, o.url);
    const oMinute = champ({ type: 'number', min: 0, max: 720, 'aria-label': 'Minute où l\'offre apparaît' }, o.minute || 0);
    const boite = (coche) => h('input', { type: 'checkbox', checked: Boolean(coche) });
    const rappels = Object.fromEntries(RAPPELS_WBN.map(([id]) => [id, boite(rp[id])]));
    const telephone = boite(w && w.demander_telephone); const presents = boite(w && w.montrer_presents); const chat = boite(w ? w.chat : true); const replay = boite(w ? w.replay : true);
    const options = () => (st.domaines || []).map((x) => h('option', { value: x.dossier, selected: (w && w.domaine) === x.dossier || null }, x.nom));
    const domaine = h('select', { class: 'champ', 'aria-label': 'Entreprise' }, h('option', { value: '' }, 'Sans entreprise'), options());
    if (!st.domaines) appel('/api/contacts?source=aucune').then((r) => { st.domaines = r.etat.domaines; domaine.append(...options()); }).catch(() => {});
    const heuresPropres = () => heures.value.split(/[,;\s]+/).map((x) => x.trim().replace(/^(\d{1,2})h(\d{2})?$/i, (_, a, m) => `${a}:${m || '00'}`).replace(/^(\d):/, '0$1:')).filter(Boolean);
    const envoyer = async (ev) => {
      const b = ev.currentTarget;
      const corps = { titre: titre.value, sous_titre: sous.value, description: description.value, animateur: animateur.value, domaine: domaine.value, mode, duree_min: Number(duree.value), video: video.value,
        debut: mode === 'direct' && debut.value ? new Date(debut.value).toISOString() : '', seances: { jours: [...joursChoisis], heures: heuresPropres() },
        offre: { titre: oTitre.value, texte: oTexte.value, bouton: oBouton.value, url: oLien.value, minute: Number(oMinute.value) || 0 },
        rappels: Object.fromEntries(Object.entries(rappels).map(([k, e]) => [k, e.checked])), demander_telephone: telephone.checked, montrer_presents: presents.checked, chat: chat.checked, replay: replay.checked };
      const mails = Object.values(corps.rappels).some(Boolean);
      if (!w && !window.confirm(`Mettre en ligne « ${corps.titre} » ?\n\nSa page d'inscription sera ouverte à toute personne qui a le lien.${mails ? '\nLes mails cochés partiront tout seuls aux inscrits, au moment prévu.' : ''}`)) return;
      b.disabled = true;
      try { await appel(w ? '/api/webinaires/modifier' : '/api/webinaires/creer', w ? { slug: w.slug, ...corps } : corps); bulle(w ? 'Webinaire modifié.' : 'Webinaire en ligne.'); st.edition = ''; relancer(); } catch (e) { bulle(e.message, true); b.disabled = false; }
    };
    const bascule = w ? null : h('div', { class: 'sous-onglets', role: 'group', 'aria-label': 'Type de webinaire' }, [['direct', 'En direct'], ['automatise', 'Automatisé']].map(([id, nom]) => h('button', { type: 'button', 'aria-pressed': String(mode === id), onclick: () => { st.mode = id; relancer(); } }, nom)));
    return h('section', { class: 'carte' }, h('h2', null, w ? `Modifier « ${w.titre} »` : 'Nouveau webinaire'),
      h('div', { class: 'pile serre' }, bascule,
        h('p', { class: 'petit' }, mode === 'direct' ? 'Tu animes en direct : la vidéo vient de ton direct YouTube, et tu pilotes la salle depuis la régie.' : 'Une vidéo enregistrée est rejouée aux heures choisies, comme un direct : chacun s\'inscrit à une séance.'),
        titre, sous, description, animateur, domaine,
        mode === 'direct' ? h('div', { class: 'formulaire' }, debut, h('label', { class: 'case' }, duree, h('span', null, 'min'))) : h('div', { class: 'pile serre' }, heures, jours, h('label', { class: 'case' }, duree, h('span', null, 'minutes : la durée de la vidéo'))),
        video,
        h('h3', { class: 'wbn-sous' }, 'L\'offre'), oTitre, oTexte, h('div', { class: 'formulaire' }, oBouton, oLien),
        mode === 'automatise' ? h('label', { class: 'case' }, oMinute, h('span', null, 'minute où l\'offre apparaît')) : h('p', { class: 'petit' }, 'En direct, tu montres l\'offre depuis la régie, au moment que tu choisis.'),
        h('h3', { class: 'wbn-sous' }, 'Les mails envoyés aux inscrits'),
        h('div', { class: 'wbn-cases' }, RAPPELS_WBN.map(([id, nom]) => h('label', { class: 'case' }, rappels[id], h('span', null, nom)))),
        h('p', { class: 'petit' }, d.courrier.pret ? 'Chaque mail coché part tout seul, une seule fois, avec un lien pour ne plus en recevoir.' : 'Aucun mail ne partira tant que l\'envoi de mails n\'est pas réglé sur ton serveur.'),
        h('h3', { class: 'wbn-sous' }, 'La salle'),
        h('div', { class: 'wbn-cases' }, h('label', { class: 'case' }, chat, h('span', null, 'Chat ouvert')), h('label', { class: 'case' }, replay, h('span', null, 'Replay après la fin')), h('label', { class: 'case' }, presents, h('span', null, 'Montrer le nombre de personnes en ligne')), h('label', { class: 'case' }, telephone, h('span', null, 'Demander le téléphone à l\'inscription'))),
        h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'button', onclick: envoyer }, w ? 'Enregistrer' : 'Mettre en ligne'), w ? h('button', { class: 'bouton', type: 'button', onclick: () => { st.edition = ''; relancer(); } }, 'Annuler') : null)));
  }

  // La régie : construite une fois, puis tenue à jour toutes les quatre secondes sans toucher à ce que la personne tape.
  function vueRegieWbn(d, w0, st, relancer) {
    const jeton = st.jeton; let dernier = 0; const vus = new Set(); let w = w0; let cleSondage = null;
    const direct = w.mode === 'direct';
    const commande = async (nom, donnees = {}, dit = '') => { try { const r = await appel('/api/webinaires/regie', { slug: w.slug, commande: nom, ...donnees }); if (r.webinaire) { w = r.webinaire; peindre(); } if (dit) bulle(dit); return r; } catch (e) { bulle(e.message, true); return null; } };
    const phase = h('span', { class: 'etiquette' }); const tuiles = h('div', { class: 'tuiles' });
    const bDemarrer = h('button', { class: 'bouton plein', type: 'button', onclick: () => { if (window.confirm(`Démarrer « ${w.titre} » ?\n\nLa salle s'ouvre pour tous les inscrits et la vidéo YouTube s'affiche.`)) commande('demarrer', {}, 'Le direct est ouvert.'); } }, 'Démarrer le direct');
    const bTerminer = h('button', { class: 'bouton', type: 'button', onclick: () => { if (window.confirm('Terminer le direct ?\n\nLa salle se ferme pour tout le monde (le replay prend la suite s\'il est activé).')) commande('terminer', {}, 'Direct terminé.'); } }, 'Terminer');
    const bRouvrir = h('button', { class: 'bouton', type: 'button', onclick: () => commande('rouvrir', {}, 'Le webinaire est de nouveau « à venir ».') }, 'Remettre « à venir »');
    const bOffre = h('button', { class: 'bouton', type: 'button', onclick: () => commande('offre', { visible: !w.etat.offre_visible }, w.etat.offre_visible ? 'Offre cachée.' : 'Offre affichée à toute la salle.') });
    const video = h('input', { class: 'champ', placeholder: 'Lien YouTube du direct', 'aria-label': 'Lien YouTube du direct' }); video.value = w.video ? `https://youtu.be/${w.video}` : '';
    const bVideo = h('button', { class: 'bouton', type: 'button', onclick: async () => { try { const r = await appel('/api/webinaires/modifier', { slug: w.slug, video: video.value }); w = r.webinaire; bulle('Lien du direct enregistré.'); peindre(); } catch (e) { bulle(e.message, true); } } }, 'Enregistrer le lien');
    const epingle = h('input', { class: 'champ', maxLength: 300, placeholder: 'Message épinglé en haut de la salle', 'aria-label': 'Message épinglé' }); epingle.value = w.etat.epingle || '';
    const question = h('input', { class: 'champ', maxLength: 200, placeholder: 'Question du sondage', 'aria-label': 'Question du sondage' });
    const choix = h('textarea', { class: 'champ', rows: 3, placeholder: 'Une réponse par ligne (2 à 6)', 'aria-label': 'Réponses du sondage' });
    const zoneSondage = h('div', { class: 'pile serre' });
    const fil = h('div', { class: 'wbn-fil', role: 'log', 'aria-label': 'Chat de la salle' });
    const ecrire = h('input', { class: 'champ', maxLength: 400, placeholder: `Écrire en tant que ${w.animateur || 'animateur'}…`, 'aria-label': 'Ton message' });
    const dire = async () => { const t = ecrire.value.trim(); if (!t) return; ecrire.value = ''; await commande('message', { texte: t }); tour(); };
    ecrire.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); dire(); } });
    function peindre() {
      const e = w.etat; const b = w.bilan;
      phase.textContent = direct ? PHASES_WBN[e.phase] : 'Automatisé'; phase.className = `etiquette${direct && e.phase === 'direct' ? ' ok' : ' accent'}`;
      tuiles.replaceChildren(...[[w.presents, 'en ligne'], [b.inscrits, 'inscrits'], [b.presents, 'venus'], [b.clics_offre, 'clics sur l\'offre'], [b.messages, 'messages']].map(([n, nom]) => h('div', { class: 'tuile' }, h('strong', null, String(n)), h('span', null, nom))));
      bDemarrer.hidden = !direct || e.phase !== 'avant'; bTerminer.hidden = !direct || e.phase !== 'direct'; bRouvrir.hidden = !direct || e.phase !== 'termine';
      bOffre.hidden = !direct || e.phase !== 'direct' || !(w.offre && w.offre.url); bOffre.textContent = e.offre_visible ? 'Cacher l\'offre' : 'Montrer l\'offre'; bOffre.className = `bouton${e.offre_visible ? '' : ' plein'}`;
      const sd = e.sondage; const cle = JSON.stringify(sd);
      if (cle === cleSondage) return;
      cleSondage = cle;
      if (!sd) { zoneSondage.replaceChildren(question, choix, h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'button', onclick: async () => { const r = await commande('sondage', { question: question.value, choix: choix.value.split('\n') }, 'Sondage lancé.'); if (r) { question.value = ''; choix.value = ''; } } }, 'Lancer le sondage'))); return; }
      zoneSondage.replaceChildren(h('strong', null, sd.question),
        ...sd.choix.map((c, k) => { const part = sd.total ? Math.round((sd.resultats[k] / sd.total) * 100) : 0; const i = h('i'); i.style.width = `${part}%`; return h('div', { class: 'wbn-barre' }, i, h('span', null, c), h('span', null, `${sd.resultats[k]} · ${part} %`)); }),
        h('div', { class: 'bas' }, sd.ouvert ? h('button', { class: 'bouton', type: 'button', onclick: () => commande('fermer-sondage', {}, 'Vote fermé : la salle voit les résultats.') }, 'Fermer le vote') : h('span', { class: 'petit' }, 'Vote fermé.'), h('button', { class: 'bouton', type: 'button', onclick: () => commande('retirer-sondage') }, 'Retirer de la salle')));
    }
    const ajouter = (m) => {
      if (vus.has(m.id)) return; vus.add(m.id); dernier = Math.max(dernier, m.id);
      const p = h('p', { class: `${m.animateur ? 'animateur' : ''}${m.masque ? ' masque' : ''}` }, h('b', null, m.de), m.texte, ' ', h('span', { class: 'petit' }, heureDe(m.heure)));
      if (!m.animateur) p.append(' ', h('button', { class: 'relire', type: 'button', onclick: async (ev) => { const b = ev.currentTarget; const cache = !p.classList.contains('masque'); if (await commande('masquer', { message: m.id, masque: cache })) { p.classList.toggle('masque', cache); b.textContent = cache ? 'Remontrer' : 'Masquer'; } } }, m.masque ? 'Remontrer' : 'Masquer'),
        ' ', h('button', { class: 'relire', type: 'button', onclick: async () => { if (!window.confirm(`Exclure ${m.de} du chat ?\n\nSes messages sont masqués et il ne peut plus écrire. Il continue de voir le webinaire.`)) return; if (await commande('bannir', { inscrit: m.inscrit }, `${m.de} ne peut plus écrire.`)) for (const x of fil.querySelectorAll('p')) if (x.dataset.inscrit === m.inscrit) x.classList.add('masque'); } }, 'Exclure'));
      p.dataset.inscrit = m.inscrit || ''; const enBas = fil.scrollHeight - fil.scrollTop - fil.clientHeight < 60; fil.append(p); if (enBas) fil.scrollTop = fil.scrollHeight;
    };
    const vivant = () => jeton === st.jeton && etat.onglet === 'webinaires';
    async function tour() {
      if (!vivant()) return;
      try { const r = await appel(`/api/webinaires/direct?slug=${encodeURIComponent(w.slug)}&depuis=${dernier}`); if (!vivant()) return; w = r.webinaire; peindre(); r.messages.forEach(ajouter); } catch { /* le prochain tour réessaiera */ }
    }
    const boucle = () => { if (!vivant()) return; tour().finally(() => setTimeout(boucle, 4000)); };
    const lienPublic = `${d.reglages.adresse || d.lien.adresse}/w/${w.slug}`;
    poser(entete(w.titre, direct ? dateWbn(w.debut) : 'Webinaire automatisé : il se déroule tout seul, tu gardes la main sur le chat.', h('button', { class: 'bouton', type: 'button', onclick: () => { st.vue = 'liste'; relancer(); } }, 'Retour aux webinaires')),
      h('div', { class: 'grille g-2' },
        h('div', { class: 'pile' },
          h('section', { class: 'carte' }, h('h2', null, 'Le direct ', phase), tuiles,
            h('div', { class: 'bas wbn-actions' }, bDemarrer, bOffre, bTerminer, bRouvrir, h('button', { class: 'bouton', type: 'button', onclick: () => copierWbn(lienPublic, 'Lien d\'inscription copié.') }, 'Copier le lien d\'inscription')),
            direct ? h('div', { class: 'formulaire' }, video, bVideo) : null,
            direct ? h('p', { class: 'petit' }, 'Lance ton direct dans YouTube (non répertorié, intégration autorisée), colle son lien ici, puis démarre. La régie ne diffuse pas la vidéo : YouTube s\'en charge.') : null),
          h('section', { class: 'carte' }, h('h2', null, 'Message épinglé'), h('div', { class: 'formulaire' }, epingle, h('button', { class: 'bouton', type: 'button', onclick: () => commande('epingler', { texte: epingle.value }, epingle.value.trim() ? 'Message épinglé.' : 'Message retiré.') }, 'Épingler')),
            h('p', { class: 'petit' }, 'Vide le champ puis « Épingler » pour le retirer.')),
          h('section', { class: 'carte' }, h('h2', null, 'Sondage'), zoneSondage)),
        h('div', { class: 'pile' }, h('section', { class: 'carte' }, h('h2', null, 'Chat de la salle'), fil, h('div', { class: 'formulaire' }, ecrire, h('button', { class: 'bouton plein', type: 'button', onclick: dire }, 'Envoyer'))))));
    peindre(); boucle();
  }

  async function vueInscritsWbn(d, w, st, relancer) {
    const r = await appel(`/api/webinaires/inscrits?slug=${encodeURIComponent(w.slug)}`); const b = r.bilan;
    const tri = [...r.inscrits].sort((a, x) => x.score - a.score || a.prenom.localeCompare(x.prenom));
    const verser = async (presents) => { try { const v = await appel('/api/webinaires/contacts', { slug: w.slug, presents }); bulle(`${v.ajoutes} contact${v.ajoutes > 1 ? 's' : ''} ajouté${v.ajoutes > 1 ? 's' : ''}${v.deja ? `, ${v.deja} déjà là` : ''}.`); } catch (e) { bulle(e.message, true); } };
    const csv = () => copierWbn(['Prénom;Nom;Mail;Téléphone;Séance;Venu;Minutes;Part vue;Clics;Messages;Score', ...tri.map((i) => [i.prenom, i.nom, i.email, i.telephone, i.seance, i.present ? 'oui' : 'non', i.minutes, `${i.part_vue} %`, i.clics, i.messages, i.score].map((v) => String(v ?? '').replace(/[;\n]/g, ' ')).join(';'))].join('\n'), 'Liste copiée : colle-la dans un tableur.');
    const tuile = ([n, nom]) => h('div', { class: 'tuile' }, h('strong', null, String(n)), h('span', null, nom));
    const fiche = (i) => h('li', { class: 'ligne rdv-ligne' },
      h('div', { class: 'avatar' }, initiales(`${i.prenom} ${i.nom}`)),
      h('div', { class: 'corps' },
        h('div', { class: 'titre' }, `${i.prenom} ${i.nom}`.trim(), i.present ? h('span', { class: 'etiquette ok' }, 'Venu') : null, i.clics ? h('span', { class: 'etiquette accent' }, 'A cliqué l\'offre') : null, i.banni ? h('span', { class: 'etiquette' }, 'Exclu du chat') : null, i.desinscrit ? h('span', { class: 'etiquette' }, 'Ne veut plus de mails') : null),
        h('div', { class: 'detail' }, [i.email, i.telephone, i.seance ? `séance ${dateWbn(i.seance)}` : '', i.present ? `${i.minutes} min · ${i.part_vue} % vu` : `inscrit le ${new Date(i.inscrit_le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`, i.messages ? `${i.messages} message${i.messages > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · '))),
      h('div', { class: 'actions' }, h('span', { class: 'etiquette', title: 'Score d\'engagement sur 100' }, `${i.score}`),
        h('button', { class: 'relire', type: 'button', onclick: () => { etat.invitesPre = [i.email]; aller('agenda'); } }, 'Inviter'),
        h('button', { class: 'relire', type: 'button', onclick: async () => { if (!window.confirm(`Effacer ${i.prenom} (${i.email}) de ce webinaire ?\n\nSon inscription et ses messages sont effacés du serveur. Cela ne peut pas être annulé.`)) return; try { await appel('/api/webinaires/retirer-inscrit', { slug: w.slug, id: i.id }); bulle('Inscrit effacé.'); relancer(); } catch (e) { bulle(e.message, true); } } }, 'Effacer')));
    poser(entete(`Inscrits · ${w.titre}`, `${b.inscrits} inscrit${b.inscrits > 1 ? 's' : ''}, ${b.presents} venu${b.presents > 1 ? 's' : ''}.`, h('button', { class: 'bouton', type: 'button', onclick: () => { st.vue = 'liste'; relancer(); } }, 'Retour aux webinaires')),
      h('section', { class: 'carte' },
        h('div', { class: 'tuiles' }, [[b.inscrits, 'inscrits'], [`${b.taux_presence} %`, 'sont venus'], [`${b.minutes_moyennes} min`, 'en moyenne'], [b.clics_offre, 'ont cliqué l\'offre'], [`${b.taux_clic} %`, 'des venus ont cliqué'], [b.messages, 'messages']].map(tuile)),
        h('div', { class: 'bas wbn-actions' }, h('button', { class: 'bouton plein', type: 'button', onclick: () => verser(false) }, 'Ajouter tous les inscrits à mes contacts'), h('button', { class: 'bouton', type: 'button', onclick: () => verser(true) }, 'Seulement ceux qui sont venus'), h('button', { class: 'bouton', type: 'button', onclick: csv }, 'Copier la liste')),
        tri.length ? h('ul', { class: 'liste' }, tri.slice(0, 500).map(fiche)) : h('p', { class: 'vide' }, 'Personne ne s\'est encore inscrit. Partage le lien d\'inscription.'),
        tri.length > 500 ? h('p', { class: 'petit' }, 'Les 500 premiers sont affichés ; « Copier la liste » les donne tous.') : null,
        h('p', { class: 'petit' }, 'Le score va de 0 à 100 : la part du webinaire vue compte le plus, puis le clic sur l\'offre, les messages et les votes.')));
  }

  // ---------- Agenda ----------
  async function pageAgenda() {
    const debut = etat.agendaDu || jourIso(new Date());
    const d = await appel(`/api/agenda?du=${debut}&jours=7`);
    const comptes = d.agendas;
    if (!comptes.length) {
      poser(entete('Agenda', 'Tous tes agendas dans une seule vue.'), await carteGoogle(pageAgenda));
      return;
    }
    // Deux vues : la semaine (pour ajouter et modifier) et le mois (pour voir loin). Le planning stratégique est à un clic.
    const choixVue = () => h('div', { class: 'agenda-vues' },
      h('div', { class: 'sous-onglets', role: 'group', 'aria-label': 'Vue de l\'agenda' }, [['semaine', 'Semaine'], ['mois', 'Mois']].map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(etat.agendaVue === v), onclick: () => { etat.agendaVue = v; garde.ecrire('agenda-vue', v); pageAgenda().catch((e) => bulle(e.message, true)); } }, n))),
      h('button', { class: 'bouton', type: 'button', onclick: () => aller('strategie') }, icone('strategie'), 'Planning stratégique'));
    if (etat.agendaVue === 'mois' && agendaMois) { await agendaMois({ choixVue, retour: pageAgenda }); return; }
    const naviguer = (n) => { etat.agendaDu = n === 0 ? jourIso(new Date()) : ajouterJours(debut, n); pageAgenda().catch((e) => bulle(e.message, true)); };
    const parJour = new Map();
    for (let i = 0; i < 7; i += 1) parJour.set(ajouterJours(debut, i), []);
    for (const e of d.evenements) {
      if (e.journee) { for (const k of parJour.keys()) if (k >= e.debut.slice(0, 10) && k < e.fin.slice(0, 10)) parJour.get(k).push(e); } else { const k = jourIso(new Date(e.debut)); if (parJour.has(k)) parJour.get(k).push(e); }
    }
    const enConflit = new Set(d.conflits.flatMap((c) => [`${c.a.compte}|${c.a.id}`, `${c.b.compte}|${c.b.id}`]));
    const modifiables = comptes.flatMap((c) => c.calendriers.filter((x) => ['owner', 'writer'].includes(x.acces)).map((x) => ({ compte: c.email, id: x.id, nom: x.nom, principal: x.principal })));
    // Les invités : une adresse par ligne, ou séparées par des virgules. Rien ne part sans la case cochée ET la confirmation.
    let carnet = [];
    try { carnet = (await appel('/api/contacts')).contacts.filter((c) => c.email); } catch { carnet = []; }
    const lireAdresses = (texte) => [...new Set(String(texte || '').split(/[\s,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean))];
    const mauvaiseAdresse = (liste) => liste.find((a) => !/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z0-9-]{2,}$/.test(a));
    const REPONSES = { accepted: 'a accepté', declined: 'a refusé', tentative: 'peut-être', needsAction: 'pas encore répondu' };
    const quand = (d, f) => `${d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} de ${heureDe(d.toISOString())} à ${heureDe(f.toISOString())}`;
    const champsInvites = (depart, texteCase) => {
      const zoneInvites = h('textarea', { class: 'champ', rows: 3, placeholder: 'Invités : une adresse mail par ligne, ou séparées par des virgules', 'aria-label': 'Invités' }); zoneInvites.value = depart.join('\n');
      const boite = h('input', { type: 'checkbox', checked: true });
      const ligne = h('label', { class: 'case', hidden: true }, boite, h('span', null, texteCase));
      const voir = () => { ligne.hidden = !lireAdresses(zoneInvites.value).length && !depart.length; };
      zoneInvites.addEventListener('input', voir); voir();
      // Choisir dans la base de contacts, ou en ajouter un tout de suite.
      const inviter = (adresse) => { const l = lireAdresses(zoneInvites.value); if (!l.includes(adresse)) { zoneInvites.value = [...l, adresse].join('\n'); voir(); } };
      const cherche = h('input', { class: 'champ', type: 'search', placeholder: 'Chercher dans mes contacts…', 'aria-label': 'Chercher un contact à inviter' });
      const propositions = h('div', { class: 'propositions' });
      const proposer = () => {
        const q = cherche.value.trim().toLowerCase();
        const dejaLa = lireAdresses(zoneInvites.value);
        const trouves = q ? carnet.filter((c) => !dejaLa.includes(c.email) && `${c.nom} ${c.email} ${c.societe}`.toLowerCase().includes(q)).slice(0, 6) : [];
        propositions.replaceChildren(...trouves.map((c) => h('button', { class: 'proposition', type: 'button', onclick: () => { inviter(c.email); cherche.value = ''; proposer(); cherche.focus(); } },
          h('strong', null, c.nom), h('span', null, [c.email, ...new Set(c.liens.map((l) => l.entreprise).filter(Boolean))].join(' · ')))),
        ...(q && !trouves.length ? [h('p', { class: 'petit' }, 'Aucun contact trouvé : ajoute-le avec « Nouveau contact ».')] : []));
      };
      cherche.addEventListener('input', proposer);
      const nNom = h('input', { class: 'champ', placeholder: 'Nom', 'aria-label': 'Nom du nouveau contact' }); const nMail = h('input', { class: 'champ', type: 'email', placeholder: 'Adresse mail', 'aria-label': 'Adresse mail du nouveau contact' });
      const fiche = h('div', { class: 'pile serre', hidden: true }, h('div', { class: 'formulaire' }, nNom, nMail), h('div', { class: 'bas' }, h('button', { class: 'bouton', type: 'button', onclick: async () => {
        try { const r = await appel('/api/contacts/ajouter', { nom: nNom.value, email: nMail.value }); const c = r.ajoute; if (!c.email) { bulle('Donne son adresse mail pour pouvoir l\'inviter.', true); return; }
          carnet.push({ nom: c.nom, email: c.email, societe: '', liens: [] }); inviter(c.email); nNom.value = ''; nMail.value = ''; fiche.hidden = true; bulle('Contact ajouté et mis en invité.');
        } catch (x) { bulle(x.message, true); }
      } }, 'Ajouter et inviter')));
      const carnetZone = h('div', { class: 'pile serre' }, h('div', { class: 'formulaire' }, cherche, h('button', { class: 'bouton', type: 'button', onclick: () => { fiche.hidden = !fiche.hidden; if (!fiche.hidden) { if (cherche.value.includes('@')) nMail.value = cherche.value.trim(); else nNom.value = cherche.value.trim(); nNom.focus(); } } }, 'Nouveau contact')), propositions, fiche);
      return { zoneInvites, boite, ligne, carnetZone };
    };
    const ligneRdv = (e) => {
      const zone = h('div', { class: 'brouillon', hidden: true });
      const modifier = () => {
        if (!zone.hidden) { zone.hidden = true; return; }
        const titreM = h('input', { class: 'champ', value: e.titre, 'aria-label': 'Titre' });
        const jour = h('input', { class: 'champ mini', type: 'date', value: jourIso(new Date(e.debut)), 'aria-label': 'Date' });
        const de = h('input', { class: 'champ mini', type: 'time', value: heureDe(e.debut), 'aria-label': 'Heure de début' });
        const a = h('input', { class: 'champ mini', type: 'time', value: heureDe(e.fin), 'aria-label': 'Heure de fin' });
        const web = e.type === 'webinaire';
        const lieuM = web ? h('input', { class: 'champ', type: 'url', value: e.visio, placeholder: 'Lien de connexion (https://…)', 'aria-label': 'Lien de connexion du webinaire' }) : h('input', { class: 'champ', value: e.lieu, placeholder: 'Lieu (facultatif)', 'aria-label': 'Lieu' });
        const descM = h('textarea', { class: 'champ', rows: 3, placeholder: 'Description (facultatif)', 'aria-label': 'Description' }); descM.value = e.description || '';
        const avant = (e.invites || []).map((x) => x.email.toLowerCase());
        const inv = champsInvites(avant, 'Prévenir les invités par mail');
        const enregistrer = async (ev) => {
          const bouton = ev.currentTarget; const corps = { compte: e.compte, agenda: e.calendrier, id: e.id };
          if (titreM.value.trim() !== e.titre) corps.titre = titreM.value;
          const nd = new Date(`${jour.value}T${de.value}:00`); const nf = new Date(`${jour.value}T${a.value}:00`);
          const bouge = !e.journee && (nd.getTime() !== new Date(e.debut).getTime() || nf.getTime() !== new Date(e.fin).getTime());
          if (bouge) { corps.debut = nd.toISOString(); corps.fin = nf.toISOString(); }
          if (web) { if (lieuM.value.trim() !== e.visio) corps.lien = lieuM.value.trim(); } else if (lieuM.value.trim() !== (e.lieu || '')) corps.lieu = lieuM.value.trim();
          if (descM.value.trim() !== String(e.description || '').trim()) corps.description = descM.value;
          const liste = lireAdresses(inv.zoneInvites.value); const faux = mauvaiseAdresse(liste);
          if (faux) { bulle(`« ${faux} » n'est pas une adresse mail.`, true); inv.zoneInvites.focus(); return; }
          const ajoutes = liste.filter((x) => !avant.includes(x)); const retires = avant.filter((x) => !liste.includes(x));
          if (ajoutes.length || retires.length) corps.invites = liste;
          if (Object.keys(corps).length === 3) { bulle('Rien n\'a changé.'); return; }
          const concernes = [...new Set([...liste, ...retires])];
          corps.prevenir = inv.boite.checked && concernes.length > 0;
          if (corps.prevenir && !window.confirm(`Enregistrer « ${titreM.value.trim() || e.titre} » et prévenir par mail, en ton nom :\n\n${concernes.join('\n')}\n\nGoogle envoie le mail tout de suite.`)) return;
          bouton.disabled = true;
          try { const r = await appel('/api/agenda/modifier', corps); bulle(r.prevenus ? 'Rendez-vous modifié, les invités sont prévenus.' : 'Rendez-vous modifié (aucun mail envoyé).'); await pageAgenda(); } catch (x) { bulle(x.message, true); bouton.disabled = false; }
        };
        zone.replaceChildren(h('div', { class: 'pile serre' }, titreM, e.journee ? null : h('div', { class: 'formulaire' }, jour, de, a), lieuM, descM, inv.carnetZone, inv.zoneInvites, inv.ligne,
          h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'button', onclick: enregistrer }, 'Enregistrer'), h('button', { class: 'bouton', type: 'button', onclick: () => { zone.hidden = true; } }, 'Fermer'))));
        zone.hidden = false; titreM.focus();
      };
      const supprimer = async () => {
        if (!window.confirm(`Supprimer « ${e.titre} » de ton agenda ?${e.participants > 1 ? `\n\nGoogle préviendra les ${e.participants} participants.` : ''}\n\nGoogle le garde 30 jours dans la corbeille de l'agenda.`)) return;
        try { await appel('/api/agenda/annuler', { compte: e.compte, agenda: e.calendrier, id: e.id }); bulle('Rendez-vous supprimé.'); await pageAgenda(); } catch (x) { bulle(x.message, true); }
      };
      const pastille = h('span', { class: 'point' }); if (/^#[0-9a-fA-F]{6}$/.test(e.couleur || '')) pastille.style.background = e.couleur;
      return h('li', { class: `ligne rdv-ligne${enConflit.has(`${e.compte}|${e.id}`) ? ' conflit' : ''}${!e.journee && new Date(e.fin) < new Date() ? ' passe' : ''}` },
        h('div', { class: 'heure' }, e.journee ? 'Journée' : `${heureDe(e.debut)}–${heureDe(e.fin)}`),
        h('div', { class: 'corps' }, h('div', { class: 'titre' }, e.titre, e.type === 'webinaire' ? h('span', { class: 'etiquette accent' }, 'Webinaire') : e.type === 'meet' ? h('span', { class: 'etiquette' }, 'Google Meet') : null, e.reponse === 'needsAction' ? h('span', { class: 'etiquette' }, ' à confirmer') : null, e.reponse === 'declined' ? h('span', { class: 'etiquette' }, ' refusé') : null),
          h('div', { class: 'detail' }, pastille, [e.calendrier_nom, e.lieu, e.aussi.length ? `aussi dans ${e.aussi.length} autre${e.aussi.length > 1 ? 's' : ''} agenda${e.aussi.length > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ')),
          e.description ? h('div', { class: 'detail note' }, e.description.length > 160 ? `${e.description.slice(0, 160)}…` : e.description) : null,
          (e.invites || []).length ? h('div', { class: 'detail' }, `Invités : ${e.invites.slice(0, 4).map((x) => `${x.nom || x.email} (${REPONSES[x.reponse] || 'pas encore répondu'})`).join(', ')}${e.invites.length > 4 ? ` et ${e.invites.length - 4} de plus` : ''}`) : null),
        h('div', { class: 'actions' },
          lienSur(e.visio) ? h('a', { class: 'relire', href: e.visio, target: '_blank', rel: 'noopener noreferrer' }, 'Rejoindre') : null,
          lienSur(e.lien) ? h('a', { class: 'relire', href: e.lien, target: '_blank', rel: 'noopener noreferrer' }, 'Ouvrir') : null,
          e.modifiable && !e.recurrent ? h('button', { class: 'relire', type: 'button', onclick: modifier }, 'Modifier') : null,
          e.modifiable && !e.recurrent ? h('button', { class: 'relire', type: 'button', onclick: supprimer }, 'Supprimer') : null),
        zone);
    };
    // Nouveau rendez-vous : simple, avec une salle Google Meet, ou un webinaire avec ton lien de connexion.
    const choixAgenda = h('select', { class: 'champ', 'aria-label': 'Agenda' }, modifiables.map((x) => h('option', { value: `${x.compte}|${x.id}`, selected: x.principal || null }, `${x.nom} · ${x.compte}`)));
    const TYPES_RDV = { 'rendez-vous': ['Rendez-vous', 'Titre du rendez-vous'], meet: ['Google Meet', 'Titre de la visio'], webinaire: ['Webinaire', 'Titre du webinaire'] };
    etat.typeRdv = TYPES_RDV[etat.typeRdv] ? etat.typeRdv : 'rendez-vous';
    const titre = h('input', { class: 'champ', 'aria-label': 'Titre' });
    const jourNouveau = h('input', { class: 'champ mini', type: 'date', value: debut, 'aria-label': 'Date' });
    const deNouveau = h('input', { class: 'champ mini', type: 'time', value: '10:00', 'aria-label': 'Heure de début' });
    const aNouveau = h('input', { class: 'champ mini', type: 'time', value: '11:00', 'aria-label': 'Heure de fin' });
    const lieu = h('input', { class: 'champ', placeholder: 'Lieu (facultatif)', 'aria-label': 'Lieu' });
    const lienWebinaire = h('input', { class: 'champ', type: 'url', inputmode: 'url', placeholder: 'Lien de connexion (https://…)', 'aria-label': 'Lien de connexion du webinaire' });
    const descNouveau = h('textarea', { class: 'champ', rows: 3, placeholder: 'Description (facultatif)', 'aria-label': 'Description' });
    const invNouveau = champsInvites(Array.isArray(etat.invitesPre) ? etat.invitesPre : [], 'Envoyer l\'invitation par mail'); etat.invitesPre = null;
    const aideType = h('p', { class: 'petit' });
    const resultat = h('div', { class: 'pile' });
    const choixType = h('div', { class: 'sous-onglets', role: 'group', 'aria-label': 'Type de rendez-vous' }, Object.entries(TYPES_RDV).map(([id, [nom]]) => h('button', { type: 'button', 'data-type': id, onclick: () => { etat.typeRdv = id; poserType(); } }, nom)));
    function poserType() {
      const t = etat.typeRdv;
      for (const b of choixType.children) b.setAttribute('aria-pressed', String(b.getAttribute('data-type') === t));
      titre.placeholder = TYPES_RDV[t][1];
      lieu.hidden = t !== 'rendez-vous'; lienWebinaire.hidden = t !== 'webinaire';
      aideType.textContent = t === 'meet' ? 'Google crée la salle Google Meet et son lien. Les invités le reçoivent dans leur invitation.'
        : t === 'webinaire' ? 'Colle le lien de ta salle (Zoom, Livestorm, YouTube, Google Meet…). Il est rangé dans le rendez-vous et dans l\'invitation : un clic suffira pour rejoindre.'
          : 'Sans invité, ou la case décochée, aucun mail ne part.';
    }
    poserType();
    const creer = h('section', { class: 'carte' }, h('h2', null, 'Nouveau rendez-vous'),
      modifiables.length ? h('div', { class: 'pile' }, choixType, titre, h('div', { class: 'formulaire' }, jourNouveau, deNouveau, aNouveau), lieu, lienWebinaire, descNouveau, invNouveau.carnetZone, invNouveau.zoneInvites, invNouveau.ligne, choixAgenda,
        h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'button', onclick: async (ev) => {
          const [compte, agenda] = choixAgenda.value.split('|'); const t = etat.typeRdv; const bouton = ev.currentTarget;
          if (t === 'webinaire' && !/^https:\/\/\S+$/.test(lienWebinaire.value.trim())) { bulle('Colle le lien de connexion du webinaire : il commence par https://', true); lienWebinaire.focus(); return; }
          const liste = lireAdresses(invNouveau.zoneInvites.value); const faux = mauvaiseAdresse(liste);
          if (faux) { bulle(`« ${faux} » n'est pas une adresse mail.`, true); invNouveau.zoneInvites.focus(); return; }
          const nd = new Date(`${jourNouveau.value}T${deNouveau.value}:00`); const nf = new Date(`${jourNouveau.value}T${aNouveau.value}:00`);
          if (!titre.value.trim()) { bulle('Donne un titre.', true); titre.focus(); return; }
          const inviter = liste.length > 0 && invNouveau.boite.checked;
          if (inviter && !window.confirm(`Ajouter « ${titre.value.trim()} », ${quand(nd, nf)}, et envoyer l'invitation par mail, en ton nom, à :\n\n${liste.join('\n')}\n\nGoogle envoie le mail tout de suite.`)) return;
          bouton.disabled = true;
          try {
            const r = await appel('/api/agenda/creer', { compte, agenda, type: t, description: descNouveau.value, invites: liste, inviter, titre: titre.value, lieu: t === 'rendez-vous' ? lieu.value : '', lien: t === 'webinaire' ? lienWebinaire.value.trim() : '', debut: new Date(`${jourNouveau.value}T${deNouveau.value}:00`).toISOString(), fin: new Date(`${jourNouveau.value}T${aNouveau.value}:00`).toISOString() });
            etat.rdvCree = r; bulle(r.attention || (r.invitations_envoyees ? `Ajouté. Invitation envoyée à ${r.invitations_envoyees} personne${r.invitations_envoyees > 1 ? 's' : ''}.` : r.invites ? 'Ajouté avec ses invités, sans mail envoyé.' : t === 'meet' ? 'Visio ajoutée : le lien Google Meet est prêt.' : t === 'webinaire' ? 'Webinaire ajouté, avec son lien.' : 'Rendez-vous ajouté.'), Boolean(r.attention)); await pageAgenda();
          } catch (x) { bulle(x.message, true); bouton.disabled = false; }
        } }, 'Ajouter')),
        aideType, resultat)
        : h('p', { class: 'vide' }, 'Aucun agenda où tu peux écrire.'));
    // Juste après une création en ligne : le lien, prêt à être copié pour le partager.
    if (etat.rdvCree && lienSur(etat.rdvCree.visio)) {
      const r = etat.rdvCree; etat.rdvCree = null;
      resultat.append(h('div', { class: 'rassure' }, icone('coche'), h('div', { class: 'pile' }, h('strong', null, `« ${r.titre} » est dans ton agenda.`),
        h('div', { class: 'a-copier' }, h('div', { class: 'code' }, r.visio), h('button', { class: 'bouton', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(r.visio); bulle('Lien copié.'); } catch { bulle('Sélectionne le lien et copie-le à la main.', true); } } }, 'Copier le lien')))));
    } else etat.rdvCree = null;
    // Créneaux libres
    const jourLibre = h('input', { class: 'champ mini', type: 'date', value: jourIso(new Date()) });
    const duree = h('select', { class: 'champ mini' }, [30, 45, 60, 90, 120].map((m) => h('option', { value: m }, m < 60 ? `${m} min` : `${m / 60} h`)));
    const libres = h('div', { class: 'pile' });
    const chercher = async () => {
      try { const r = await appel(`/api/agenda/creneaux?date=${jourLibre.value}&duree=${duree.value}`); libres.replaceChildren(r.libres.length ? h('ul', { class: 'liste' }, r.libres.map((x) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, `${heureDe(x.debut)} – ${heureDe(x.fin)}`), h('div', { class: 'detail' }, `${dureeLisible(x.debut, x.fin)} de libre`))))) : h('p', { class: 'vide' }, 'Aucun créneau libre ce jour-là entre 9 h et 18 h.')); } catch (x) { bulle(x.message, true); }
    };
    const carteLibres = h('section', { class: 'carte' }, h('h2', null, 'Trouver un créneau libre'), h('div', { class: 'formulaire' }, jourLibre, duree, h('button', { class: 'bouton', type: 'button', onclick: chercher }, 'Chercher')), libres);
    // Agendas suivis
    const suivis = h('section', { class: 'carte' }, h('h2', null, 'Agendas suivis'), h('div', { class: 'pile' }, comptes.map((c) => h('div', null, h('p', { class: 'petit' }, c.email),
      h('ul', { class: 'liste' }, c.calendriers.map((x) => {
        const boite = h('input', { type: 'checkbox', checked: x.suivi || null });
        boite.addEventListener('change', async () => { try { await appel('/api/agenda/suivre', { email: c.email, id: x.id, suivi: boite.checked }); bulle('C\'est noté : je resynchronise.'); await appel('/api/synchroniser', { analyser: false }); await pageAgenda(); } catch (e) { bulle(e.message, true); } });
        return h('li', { class: 'ligne' }, h('label', { class: 'case' }, boite, h('span', null, x.nom)));
      }))))));
    poser(
      entete('Agenda', `Du ${new Date(`${debut}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} au ${new Date(`${ajouterJours(debut, 6)}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`,
        h('div', { class: 'formulaire' }, h('button', { class: 'bouton', type: 'button', onclick: () => naviguer(-7) }, '‹ Semaine'), h('button', { class: 'bouton', type: 'button', onclick: () => naviguer(0) }, 'Aujourd\'hui'), h('button', { class: 'bouton', type: 'button', onclick: () => naviguer(7) }, 'Semaine ›'))),
      choixVue(),
      ligneSynchro(d.synchro, pageAgenda),
      d.conflits.length ? h('section', { class: 'carte alerte' }, h('h2', null, `Chevauchements · ${d.conflits.length}`),
        h('ul', { class: 'liste' }, d.conflits.map((c) => h('li', { class: 'ligne' }, h('div', { class: 'corps' },
          h('div', { class: 'titre' }, `${c.a.titre}  ×  ${c.b.titre}`),
          h('div', { class: 'detail' }, `${new Date(c.b.debut).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' })} · ${c.minutes} min en commun · ${c.a.calendrier_nom} / ${c.b.calendrier_nom}`))))),
        h('p', { class: 'petit' }, 'Je ne déplace rien tout seul : choisis lequel bouger avec « Modifier ».')) : null,
      h('div', { class: 'grille g-2' },
        h('div', { class: 'pile' }, [...parJour].map(([jour, l]) => h('section', { class: `carte jour${jour === jourIso(new Date()) ? ' ici' : ''}` },
          h('h2', null, new Date(`${jour}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })),
          l.length ? h('ul', { class: 'liste' }, l.map(ligneRdv)) : h('p', { class: 'vide' }, 'Rien de prévu.')))),
        h('div', { class: 'pile' }, creer, carteLibres, suivis, await carteGoogle(pageAgenda))),
    );
  }

  // ---------- Mails ----------
  async function pageMails() {
    const g = await appel('/api/google');
    if (!g.comptes.some((c) => (c.services || []).includes('mails'))) {
      poser(entete('Mails', 'Toutes tes boîtes, triées par ton assistant.'), await carteGoogle(pageMails));
      return;
    }
    if (etat.vueMails === 'grand-tri') { await pageGrandTri(); return; }
    const vue = etat.vueMails || 'prioritaires';
    const recherche = etat.rechercheMails || '';
    const d = await appel(`/api/courrier?vue=${encodeURIComponent(vue)}${etat.compteMails ? `&compte=${encodeURIComponent(etat.compteMails)}` : ''}${recherche ? `&recherche=${encodeURIComponent(recherche)}` : ''}`);
    const choisis = new Set();
    const cle = (m) => `${m.compte}|${m.id}`;
    const agir = async (action, cibles, avertir) => {
      if (!cibles.length) { bulle('Choisis au moins un mail.', true); return; }
      const comptes = [...new Set(cibles.map((c) => c.compte))];
      if (avertir !== false && !window.confirm(`${cibles.length} mail${cibles.length > 1 ? 's' : ''} · ${comptes.join(', ')}\n\nGeste : ${d.gestes[action]}.\n\nOn y va ?`)) return;
      try { const r = await appel('/api/courrier/agir', { action, cibles }); bulle(`C'est fait : ${r.faits} mail${r.faits > 1 ? 's' : ''}.${r.ignores ? ` ${r.ignores} laissé${r.ignores > 1 ? 's' : ''} (pas encore analysé${r.ignores > 1 ? 's' : ''}).` : ''}`); await pageMails(); } catch (e) { bulle(e.message, true); }
    };
    const selection = () => d.messages.filter((m) => choisis.has(cle(m))).map((m) => ({ compte: m.compte, id: m.id }));
    const barreSelection = h('div', { class: 'formulaire selection' },
      h('button', { class: 'bouton', type: 'button', onclick: () => agir('lu', selection(), false) }, 'Marquer lu'),
      h('button', { class: 'bouton', type: 'button', onclick: () => agir('archiver', selection()) }, 'Archiver'),
      h('button', { class: 'bouton', type: 'button', onclick: () => agir('ranger', selection()) }, 'Ranger'),
      vue === 'corbeille' ? h('button', { class: 'bouton', type: 'button', onclick: () => agir('restaurer', selection()) }, 'Sortir de la corbeille')
        : h('button', { class: 'bouton', type: 'button', onclick: () => agir('corbeille', selection()) }, 'Corbeille'),
      vue === 'archives' ? h('button', { class: 'bouton', type: 'button', onclick: () => agir('boite', selection()) }, 'Remettre dans la boîte') : null);
    const lecteur = h('section', { class: 'carte lecteur' }, h('p', { class: 'vide' }, 'Choisis un mail pour le lire ici.'));
    const ouvrir = async (m) => {
      lecteur.replaceChildren(h('p', { class: 'attente' }, 'Je lis le mail…'));
      try {
        const x = await appel(`/api/courrier/message?compte=${encodeURIComponent(m.compte)}&id=${encodeURIComponent(m.id)}`);
        const reponse = h('textarea', { class: 'champ', rows: 8, placeholder: 'Ta réponse…' });
        const consigne = h('input', { class: 'champ', placeholder: 'Ce que tu veux répondre (facultatif) : « oui pour mardi 14 h »' });
        const zoneReponse = h('div', { class: 'pile', hidden: true }, consigne,
          h('div', { class: 'bas' }, h('button', { class: 'bouton', type: 'button', onclick: async (ev) => {
            ev.target.disabled = true; ev.target.textContent = 'J\'écris…';
            try { const r = await appel('/api/courrier/proposer-reponse', { compte: m.compte, id: m.id, consigne: consigne.value }); reponse.value = r.texte; } catch (e) { bulle(e.message, true); }
            ev.target.disabled = false; ev.target.textContent = 'Proposer une réponse';
          } }, 'Proposer une réponse')),
          reponse,
          h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'button', onclick: async () => {
            try { const r = await appel('/api/courrier/brouillon', { compte: m.compte, id: m.id, texte: reponse.value }); bulle(`Brouillon rangé dans Gmail, pour ${r.pour}. Relis-le et envoie-le depuis Gmail.`); } catch (e) { bulle(e.message, true); }
          } }, 'Ranger en brouillon dans Gmail')),
          h('p', { class: 'petit' }, 'Rien n\'est envoyé : tu relis et tu envoies toi-même depuis Gmail.'));
        const gmail = `https://mail.google.com/mail/u/?authuser=${encodeURIComponent(m.compte)}#all/${encodeURIComponent(x.fil)}`;
        lecteur.replaceChildren(
          h('div', { class: 'tete-mail' }, h('div', { class: 'avatar' }, initiales(x.de)), h('div', { class: 'corps' }, h('div', { class: 'titre' }, nomDe(x.de)), h('div', { class: 'detail' }, `${new Date(x.date).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })} · ${m.compte}`))),
          h('h3', null, x.objet), h('div', { class: 'bas' }, etiquettesMail(x)),
          x.analyse ? h('div', { class: 'analyse' }, h('strong', null, `${d.reglages.mode === 'observation' ? 'Mon analyse' : 'Mon avis'} : `), x.analyse.resume, x.analyse.pourquoi ? h('span', { class: 'petit' }, ` (${x.analyse.pourquoi})`) : null,
            x.analyse.suspect ? h('p', { class: 'alerte-ligne' }, 'Ce mail demande une action sensible. Vérifie l\'expéditeur par un autre moyen avant de faire quoi que ce soit.') : null) : null,
          h('pre', { class: 'texte-mail' }, x.texte || x.extrait),
          x.pieces_jointes.length ? h('p', { class: 'petit' }, `Pièces jointes : ${x.pieces_jointes.map((p) => p.nom).join(', ')} (à ouvrir depuis Gmail)`) : null,
          h('div', { class: 'bas' },
            h('button', { class: 'bouton plein', type: 'button', onclick: () => { zoneReponse.hidden = !zoneReponse.hidden; } }, 'Répondre'),
            m.non_lu ? h('button', { class: 'bouton', type: 'button', onclick: () => agir('lu', [{ compte: m.compte, id: m.id }], false) }, 'Marquer lu') : null,
            x.boite ? h('button', { class: 'bouton', type: 'button', onclick: () => agir('archiver', [{ compte: m.compte, id: m.id }], false) }, 'Archiver') : null,
            !x.corbeille ? h('button', { class: 'bouton', type: 'button', onclick: () => agir('corbeille', [{ compte: m.compte, id: m.id }]) }, 'Corbeille') : null,
            h('a', { class: 'relire', href: gmail, target: '_blank', rel: 'noopener noreferrer' }, 'Ouvrir dans Gmail')),
          zoneReponse);
      } catch (e) { lecteur.replaceChildren(h('p', { class: 'vide' }, e.message)); }
    };
    const lignes = d.messages.map((m) => {
      const boite = h('input', { type: 'checkbox', 'aria-label': `Choisir « ${m.objet} »` });
      boite.addEventListener('change', () => { if (boite.checked) choisis.add(cle(m)); else choisis.delete(cle(m)); });
      return h('li', { class: `ligne mail${m.non_lu ? ' non-lu' : ''}` }, boite, h('div', { class: 'avatar' }, initiales(m.de)),
        h('button', { class: 'corps ouvrir', type: 'button', onclick: () => ouvrir(m) },
          h('div', { class: 'titre' }, nomDe(m.de), h('span', { class: 'quand' }, quand(m.date))),
          h('div', { class: 'objet' }, m.objet),
          h('div', { class: 'detail' }, m.analyse && m.analyse.resume ? m.analyse.resume : m.extrait),
          h('div', { class: 'bas' }, etiquettesMail(m), d.comptes.length > 1 ? h('span', { class: 'etiquette' }, m.compte.split('@')[0]) : null)));
    });
    const toutChoisir = h('input', { type: 'checkbox', 'aria-label': 'Tout choisir' });
    toutChoisir.addEventListener('change', () => { for (const li of document.querySelectorAll('.liste-mails input[type=checkbox]')) { li.checked = toutChoisir.checked; li.dispatchEvent(new Event('change')); } });
    const champRecherche = h('input', { class: 'champ', type: 'search', placeholder: 'Chercher (expéditeur, objet…)', value: recherche });
    champRecherche.addEventListener('keydown', (e) => { if (e.key === 'Enter') { etat.rechercheMails = champRecherche.value; pageMails().catch((x) => bulle(x.message, true)); } });
    const choixCompte = d.comptes.length > 1 ? h('select', { class: 'champ mini' }, [h('option', { value: '' }, 'Tous les comptes'), ...d.comptes.map((c) => h('option', { value: c.email, selected: c.email === etat.compteMails || null }, c.email))]) : null;
    if (choixCompte) choixCompte.addEventListener('change', () => { etat.compteMails = choixCompte.value; pageMails().catch((x) => bulle(x.message, true)); });
    const mode = h('select', { class: 'champ mini', 'aria-label': 'Mode de l\'assistant' }, [['observation', 'Mode observation : je classe, je ne touche à rien'], ['assiste', 'Mode assisté : je propose un tri, tu valides']].map(([v, n]) => h('option', { value: v, selected: d.reglages.mode === v || null }, n)));
    mode.addEventListener('change', async () => { try { await appel('/api/courrier/reglages', { mode: mode.value }); bulle('Mode changé.'); await pageMails(); } catch (e) { bulle(e.message, true); } });
    const analyser = h('button', { class: 'bouton', type: 'button', onclick: async () => {
      analyser.disabled = true; analyser.textContent = 'J\'analyse…';
      try { const r = await appel('/api/courrier/analyser', {}); bulle(r.raison ? `Pas d'analyse : ${r.raison}.` : `${r.analyses} mail${r.analyses > 1 ? 's' : ''} analysé${r.analyses > 1 ? 's' : ''}.`); await pageMails(); } catch (e) { bulle(e.message, true); analyser.disabled = false; analyser.textContent = 'Analyser les nouveaux'; }
    } }, d.non_analyses ? `Analyser ${Math.min(25, d.non_analyses)} nouveau${d.non_analyses > 1 ? 'x' : ''}` : 'Analyser les nouveaux');
    poser(
      entete('Mails', `${d.boite} dans la boîte · ${d.non_lus} non lus · ${d.a_traiter} à traiter${d.suspects ? ` · ${d.suspects} suspect${d.suspects > 1 ? 's' : ''}` : ''}`, h('div', { class: 'formulaire' }, analyser)),
      ligneSynchro(d.synchro, pageMails),
      h('div', { class: 'formulaire' }, mode, choixCompte, champRecherche),
      d.propositions.length ? h('section', { class: 'carte relances' }, h('h2', null, 'Le tri que je te propose'),
        h('ul', { class: 'liste' }, d.propositions.map((p) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, p.titre)),
          h('button', { class: 'bouton', type: 'button', onclick: () => agir(p.action, p.cibles) }, 'Valider')))),
        h('p', { class: 'petit' }, 'Rien n\'est fait sans ton clic. La corbeille de Gmail garde tout 30 jours.')) : null,
      h('div', { class: 'sous-onglets defile', role: 'group', 'aria-label': 'Vues' }, d.vues.map((v) => h('button', { type: 'button', 'aria-pressed': String(v.id === vue), onclick: () => { etat.vueMails = v.id; pageMails().catch((x) => bulle(x.message, true)); } }, v.titre)),
        h('button', { type: 'button', 'aria-pressed': 'false', class: 'vers-tri', onclick: () => { etat.vueMails = 'grand-tri'; pageMails().catch((x) => bulle(x.message, true)); } }, 'Grand tri de toute la boîte')),
      h('div', { class: 'grille g-2 mails' },
        h('section', { class: 'carte' }, h('div', { class: 'tete' }, h('label', { class: 'case' }, toutChoisir, h('span', null, `${d.messages.length} mail${d.messages.length > 1 ? 's' : ''}`)), barreSelection),
          d.messages.length ? h('ul', { class: 'liste liste-mails' }, lignes) : h('p', { class: 'vide' }, vue === 'prioritaires' ? 'Rien d\'important en attente. Bravo.' : 'Aucun mail ici.')),
        h('div', { class: 'pile' }, lecteur, await carteGoogle(pageMails))),
    );
    if (etat.mailOuvert) { const m = d.messages.find((x) => x.compte === etat.mailOuvert.compte && x.id === etat.mailOuvert.id) || { ...etat.mailOuvert, non_lu: false }; etat.mailOuvert = null; ouvrir(m); }
  }

  // ---------- Le grand tri : toute la boîte, par expéditeur et par paquets ----------
  const GESTES_TRI = { archiver: 'Archiver', lu: 'Marquer lus', corbeille: 'Corbeille' };
  const EXPLIQUE_TRI = {
    archiver: 'sortir de la boîte de réception (ils restent dans Gmail, dans « Tous les messages »)',
    lu: 'marquer comme lus',
    corbeille: 'mettre à la corbeille de Gmail (récupérables 30 jours ; les mails suivis d\'une étoile ou jugés importants par Gmail ne sont pas touchés)',
  };
  const nombre = (n) => Number(n || 0).toLocaleString('fr-FR');
  async function pageGrandTri() {
    const jeton = {}; etat.triJeton = jeton;
    const recherche = etat.rechercheTri || '';
    const d = await appel(`/api/tri${recherche ? `?recherche=${encodeURIComponent(recherche)}` : ''}`);
    const ici = () => etat.triJeton === jeton && etat.onglet === 'mails' && etat.vueMails === 'grand-tri';
    const recharger = () => pageGrandTri().catch((x) => bulle(x.message, true));
    const geste = async (compte, cible, action, bouton) => {
      const libelle = cible.expediteur ? `de ${cible.nom || cible.expediteur}` : `du paquet « ${cible.titre} »`;
      const avant = bouton.textContent; bouton.disabled = true; bouton.textContent = 'Je compte…';
      try {
        const c = await appel('/api/tri/compter', { compte, expediteur: cible.expediteur, paquet: cible.paquet, action });
        if (!c.nombre) { bulle('Aucun mail à changer ici.'); return; }
        if (!window.confirm(`${nombre(c.nombre)} mail${c.nombre > 1 ? 's' : ''} ${libelle}\n\nGeste : ${EXPLIQUE_TRI[action]}.\n\nTu pourras annuler ce geste juste après. On y va ?`)) return;
        bouton.textContent = 'Je range…';
        const r = await appel('/api/tri/agir', { compte, expediteur: cible.expediteur, paquet: cible.paquet, action, attendu: c.nombre });
        bulle(`C'est fait : ${nombre(r.faits)} mail${r.faits > 1 ? 's' : ''}.`);
        await recharger();
      } catch (e) { bulle(e.message, true); } finally { bouton.disabled = false; bouton.textContent = avant; }
    };
    const boutons = (compte, cible) => h('div', { class: 'formulaire' }, Object.entries(GESTES_TRI).map(([action, nom]) => {
      const b = h('button', { class: 'bouton', type: 'button' }, nom);
      b.addEventListener('click', () => geste(compte, cible, action, b));
      return b;
    }));
    const champ = h('input', { class: 'champ', type: 'search', placeholder: 'Chercher un expéditeur (nom ou adresse)…', value: recherche });
    champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') { etat.rechercheTri = champ.value; recharger(); } });
    let attendre = false;
    const blocs = d.comptes.map((c) => {
      const lancer = h('button', { class: 'bouton plein', type: 'button' }, c.inventaire ? 'Refaire l\'inventaire' : 'Faire l\'inventaire de toute ma boîte');
      lancer.addEventListener('click', async () => {
        lancer.disabled = true;
        try { await appel('/api/tri/inventaire', { compte: c.email }); bulle('Inventaire lancé : quelques minutes pour des milliers de mails.'); await recharger(); } catch (e) { bulle(e.message, true); lancer.disabled = false; }
      });
      const erreurTri = d.erreurs && d.erreurs[c.email];
      if (c.en_cours) attendre = true;
      const enCours = c.en_cours ? h('section', { class: 'carte' }, h('h2', null, `Inventaire de ${c.email} en cours`),
        h('p', null, c.en_cours.etape === 'liste' ? 'Je liste tous tes mails…' : c.en_cours.etape === 'paquets' ? 'Je compte les paquets…' : `${nombre(c.en_cours.lus)} mails lus sur ${nombre(c.en_cours.total)}.`),
        c.en_cours.total ? h('progress', { max: c.en_cours.total, value: c.en_cours.lus }) : null,
        h('p', { class: 'petit' }, 'Je ne garde que l\'adresse de chaque expéditeur et des chiffres, jamais le contenu de tes mails. Tu peux changer de page, ça continue.')) : null;
      const dernier = c.dernier ? h('section', { class: 'carte' }, h('div', { class: 'tete' }, h('div', null, h('strong', null, 'Dernier geste : '),
        `${GESTES_TRI[c.dernier.action].toLowerCase()} ${nombre(c.dernier.nombre)} mail${c.dernier.nombre > 1 ? 's' : ''} (${c.dernier.cible}), ${quand(c.dernier.date)}`),
        h('button', { class: 'bouton', type: 'button', onclick: async (ev) => {
          if (!window.confirm('Annuler ce dernier geste ? Les mails reviennent comme avant.')) return;
          ev.target.disabled = true;
          try { const r = await appel('/api/tri/annuler', { compte: c.email }); bulle(`Annulé : ${nombre(r.nombre)} mails remis comme avant.`); await recharger(); } catch (e) { bulle(e.message, true); ev.target.disabled = false; }
        } }, 'Annuler'))) : null;
      if (!c.inventaire) {
        return [enCours, dernier, c.en_cours ? null : h('section', { class: 'carte' }, h('h2', null, `Le grand tri de ${c.email}`),
          h('p', null, 'Je passe en revue toute ta boîte Gmail (hors corbeille et indésirables), puis je te montre qui t\'écrit le plus et les grands paquets (promotions, réseaux sociaux, vieux mails jamais lus…). Tu ranges ensuite par paquets entiers, d\'un clic.'),
          h('p', { class: 'petit' }, 'Compte quelques minutes pour 10 000 mails. Rien ne bouge pendant l\'inventaire.'),
          erreurTri ? h('p', { class: 'alerte-ligne' }, `Le dernier inventaire a échoué : ${erreurTri}`) : null,
          h('div', { class: 'bas' }, lancer))];
      }
      const inv = c.inventaire;
      const paquets = h('section', { class: 'carte' }, h('h2', null, 'Les grands paquets'),
        h('ul', { class: 'liste' }, inv.paquets.filter((p) => p.total).map((p) => h('li', { class: 'ligne' },
          h('div', { class: 'corps' }, h('div', { class: 'titre' }, p.titre), h('div', { class: 'detail' }, `${nombre(p.total)} mails · ${nombre(p.boite)} dans la boîte de réception`)),
          boutons(c.email, { paquet: p.id, titre: p.titre })))));
      const expediteurs = h('section', { class: 'carte' }, h('h2', null, 'Qui t\'écrit le plus'), champ,
        inv.expediteurs.length ? h('ul', { class: 'liste' }, inv.expediteurs.map((e) => h('li', { class: 'ligne' },
          h('div', { class: 'avatar' }, initiales(e.nom)),
          h('div', { class: 'corps' }, h('div', { class: 'titre' }, e.nom, e.liste ? h('span', { class: 'etiquette' }, 'liste de diffusion') : null),
            h('div', { class: 'detail' }, `${e.adresse} · ${nombre(e.total)} mails · ${nombre(e.non_lus)} non lus · ${nombre(e.boite)} dans la boîte · depuis ${new Date(e.plus_ancien).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })}`)),
          boutons(c.email, { expediteur: e.adresse, nom: e.nom })))) : h('p', { class: 'vide' }, 'Aucun expéditeur ne correspond.'));
      return [enCours, dernier,
        h('section', { class: 'carte' }, h('div', { class: 'tete' }, h('div', null, h('h2', null, c.email),
          h('p', { class: 'petit' }, `${nombre(inv.total)} mails${inv.complet ? '' : ' (les 50 000 plus récents)'} · ${nombre(inv.nb_expediteurs)} expéditeurs · inventaire ${quand(inv.date)}`)), c.en_cours ? null : lancer),
          erreurTri ? h('p', { class: 'alerte-ligne' }, `Le dernier inventaire a échoué : ${erreurTri}`) : null),
        h('div', { class: 'grille g-2' }, paquets, expediteurs)];
    }).flat();
    poser(
      entete('Grand tri', 'Toute ta boîte, rangée par paquets entiers.', h('div', { class: 'formulaire' }, h('button', { class: 'bouton', type: 'button', onclick: () => { etat.vueMails = 'prioritaires'; pageMails().catch((x) => bulle(x.message, true)); } }, 'Revenir aux mails'))),
      ...blocs,
      h('p', { class: 'petit' }, 'Rien n\'est jamais effacé définitivement. Chaque geste dit d\'abord combien de mails il touche, et le dernier peut être annulé.'),
    );
    if (attendre) setTimeout(() => { if (ici()) recharger(); }, 3000);
  }

  // ---------- Parler ----------
  const voix = { reco: null, ecoute: false, audio: null, surParole: null };
  const signalerParole = (oui) => { if (voix.surParole) voix.surParole(oui); };
  function arreterLecture() { try { speechSynthesis.cancel(); } catch { /* rien */ } if (voix.audio) { voix.audio.pause(); voix.audio = null; } signalerParole(false); }
  async function lire(texte) {
    arreterLecture();
    const t = pourLaVoix(texte); if (!t) return;
    const g = etat.general;
    if (g && g.voix.parole_locale) {
      try { const son = await appel('/api/voix/dire', { texte: t }, true); const a = new Audio(URL.createObjectURL(son)); voix.audio = a; a.addEventListener('ended', () => { URL.revokeObjectURL(a.src); if (voix.audio === a) signalerParole(false); }); await a.play(); signalerParole(true); return; } catch { bulle('La voix locale n\'a pas pu être lue : j\'utilise la voix du navigateur.', true); }
    }
    if (!('speechSynthesis' in window)) { bulle('Ce navigateur ne sait pas lire à voix haute.', true); return; }
    const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; u.rate = Number(garde.lire('vitesse', 1)) || 1;
    const choisie = garde.lire('voix', ''); const dispo = speechSynthesis.getVoices();
    const v = dispo.find((x) => x.name === choisie) || dispo.find((x) => x.lang === 'fr-FR' && x.localService) || dispo.find((x) => x.lang && x.lang.startsWith('fr'));
    if (v) u.voice = v;
    voix.enonce = u; u.addEventListener('start', () => signalerParole(true)); u.addEventListener('end', () => signalerParole(false)); u.addEventListener('error', () => signalerParole(false));
    speechSynthesis.speak(u);
  }
  // Enregistrement en WAV 16 kHz mono, pour l'écoute locale (Whisper).
  function versWav(echantillons, frequence) {
    const tampon = new ArrayBuffer(44 + echantillons.length * 2); const vue = new DataView(tampon);
    const ecrire = (o, s) => { for (let i = 0; i < s.length; i += 1) vue.setUint8(o + i, s.charCodeAt(i)); };
    ecrire(0, 'RIFF'); vue.setUint32(4, 36 + echantillons.length * 2, true); ecrire(8, 'WAVEfmt '); vue.setUint32(16, 16, true); vue.setUint16(20, 1, true); vue.setUint16(22, 1, true);
    vue.setUint32(24, frequence, true); vue.setUint32(28, frequence * 2, true); vue.setUint16(32, 2, true); vue.setUint16(34, 16, true); ecrire(36, 'data'); vue.setUint32(40, echantillons.length * 2, true);
    for (let i = 0; i < echantillons.length; i += 1) { const x = Math.max(-1, Math.min(1, echantillons[i])); vue.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true); }
    return new Blob([tampon], { type: 'audio/wav' });
  }
  async function enregistrementLocal(surFin, surFlux) {
    const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (surFlux) surFlux(flux);
    const enr = new MediaRecorder(flux); const morceaux = [];
    enr.addEventListener('dataavailable', (e) => morceaux.push(e.data));
    enr.addEventListener('stop', async () => {
      flux.getTracks().forEach((p) => p.stop());
      try {
        const brut = await new Blob(morceaux).arrayBuffer();
        const ctx = new AudioContext(); const decode = await ctx.decodeAudioData(brut); await ctx.close();
        const hors = new OfflineAudioContext(1, Math.ceil(decode.duration * 16000), 16000);
        const source = hors.createBufferSource(); source.buffer = decode; source.connect(hors.destination); source.start();
        const rendu = await hors.startRendering();
        const r = await appel('/api/voix/ecouter', versWav(rendu.getChannelData(0), 16000));
        surFin(r.texte || '');
      } catch (e) { bulle(e.message, true); surFin(''); }
    });
    enr.start();
    return () => enr.stop();
  }

  // La conversation vocale s'ouvre dans une fenêtre au centre de l'écran, par-dessus la page où l'on est :
  // un hologramme qui respire, écoute, réfléchit et parle. Elle remplace l'ancienne page « Parler ».
  function ouvrirVoix() {
    if (document.querySelector('.holo-voile')) return;
    if (!etat.general) { rafraichir().then(ouvrirVoix).catch((e) => bulle(e.message, true)); return; }
    const g = etat.general;
    const calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const prenom = g.prenom && !/^à remplir$/i.test(g.prenom) ? g.prenom : '';
    const salut = `${new Date().getHours() >= 18 ? 'Bonsoir' : 'Bonjour'}${prenom ? ` ${prenom}` : ''}`;
    const accueil = `${salut}, comment je peux vous aider aujourd'hui ?`;

    // --- L'hologramme : un cœur lumineux, trois anneaux, une couronne de traits qui suit la voix.
    const TRAITS = 56;
    const traits = Array.from({ length: TRAITS }, (_, i) => { const t = h('span', { class: 'holo-trait' }, h('i')); t.style.transform = `rotate(${(360 / TRAITS) * i}deg)`; return t; });
    const plan = h('span', { class: 'holo-plan' }, h('span', { class: 'holo-anneau a' }), h('span', { class: 'holo-anneau b' }), h('span', { class: 'holo-anneau c' }), h('span', { class: 'holo-couronne' }, traits), h('span', { class: 'holo-coeur' }, h('span', { class: 'holo-iris' })));
    const holo = h('button', { class: 'holo', type: 'button', 'aria-label': `Parler à ${g.assistant}` }, h('span', { class: 'holo-faisceau' }), plan, h('span', { class: 'holo-socle' }));
    const gros = h('div', { class: 'holo-etat', 'aria-live': 'polite' });
    const fin = h('div', { class: 'holo-aide' });
    const dit = h('p', { class: 'holo-dit' });
    const reponse = h('div', { class: 'holo-reponse' });
    const fil = h('div', { class: 'fil holo-fil', hidden: true });
    const champ = h('textarea', { class: 'champ', rows: '1', placeholder: 'Ou écris ici… (Entrée pour envoyer)', 'aria-label': 'Ton message' });
    const envoyerB = h('button', { class: 'bouton plein', type: 'button', 'aria-label': 'Envoyer' }, icone('envoyer'));
    const auto = h('input', { type: 'checkbox' }); auto.checked = garde.lire('lecture_auto', true);
    auto.addEventListener('change', () => { garde.ecrire('lecture_auto', auto.checked); if (!auto.checked) arreterLecture(); });
    const avis = h('div');
    const voirFil = h('button', { class: 'relire', type: 'button', 'aria-expanded': 'false' }, 'Voir la conversation');
    const taire = h('button', { class: 'relire', type: 'button', hidden: true, onclick: () => arreterLecture() }, 'Arrêter la lecture');

    let ouverte = true; let etatVoix = 'repos'; let pense = false; let parle = false; let arreterLocal = null; let mesure = null;
    const dernier = (de) => [...etat.fil].reverse().find((m) => m.de === de);
    const dessiner = () => {
      const moi = dernier('moi'); const lui = dernier('lui');
      dit.textContent = moi ? `« ${moi.texte} »` : ''; dit.hidden = !moi;
      reponse.replaceChildren(...(lui && etat.fil.indexOf(lui) > etat.fil.indexOf(moi) ? [lui.souci ? h('p', { class: 'holo-souci' }, lui.texte) : prose(lui.texte), lui.souci ? null : h('button', { class: 'relire', type: 'button', onclick: () => lire(lui.texte) }, 'Réécouter')].filter(Boolean) : []));
      fil.replaceChildren(...etat.fil.map((m) => h('div', { class: `message ${m.de}${m.souci ? ' souci' : ''}` }, m.de === 'lui' && !m.souci ? prose(m.texte) : m.texte)));
      fil.scrollTop = fil.scrollHeight; voirFil.hidden = etat.fil.length < 3;
    };
    const mode = () => {
      etatVoix = voix.ecoute ? 'ecoute' : pense ? 'pense' : parle ? 'parle' : 'repos';
      for (const m of ['repos', 'ecoute', 'pense', 'parle']) holo.classList.toggle(m, m === etatVoix);
      gros.textContent = { ecoute: 'Je t\'écoute…', pense: 'Je réfléchis…', parle: `${g.assistant} te répond`, repos: etat.fil.length && !saluer ? 'Je suis là.' : accueil }[etatVoix];
      fin.textContent = { ecoute: 'Touche l\'hologramme quand tu as fini.', pense: 'Ça peut prendre quelques secondes.', parle: 'Touche l\'hologramme pour me couper et reprendre la parole.', repos: 'Touche l\'hologramme pour parler, ou écris ci-dessous.' }[etatVoix];
      holo.setAttribute('aria-label', etatVoix === 'ecoute' ? 'Arrêter l\'écoute' : `Parler à ${g.assistant}`);
      envoyerB.disabled = pense; taire.hidden = !parle; fin.classList.remove('souci');
    };
    const peutEcouter = () => g.voix.ecoute_locale || ((window.SpeechRecognition || window.webkitSpeechRecognition) && garde.lire('dictee_ok', false));
    let saluer = false; let apresSalut = null;
    const ecouterApresSalut = () => { clearTimeout(apresSalut); apresSalut = null; if (!saluer) return; saluer = false; if (ouverte && !voix.ecoute && !pense && peutEcouter()) basculerEcoute(); };
    voix.surParole = (oui) => { const avantParole = parle; parle = oui; if (!ouverte) return; mode(); if (avantParole && !oui) ecouterApresSalut(); };

    // --- Le souffle : un niveau entre 0 et 1 que suivent le cœur et la couronne. Au micro local, c'est le vrai volume de la voix.
    let niveau = 0; let image = 0; const grains = traits.map(() => Math.random() * 6.28);
    const battre = (t) => {
      if (!ouverte) return;
      const s = t / 1000; let cible;
      if (etatVoix === 'ecoute' && mesure) { mesure.analyseur.getByteTimeDomainData(mesure.donnees); let somme = 0; for (const x of mesure.donnees) somme += ((x - 128) / 128) ** 2; cible = Math.min(1, Math.sqrt(somme / mesure.donnees.length) * 5); }
      else if (etatVoix === 'ecoute') cible = 0.3 + 0.2 * Math.abs(Math.sin(s * 3.1));
      else if (etatVoix === 'parle') cible = 0.35 + 0.5 * Math.abs(Math.sin(s * 7.3) * Math.sin(s * 2.9 + 1) + 0.25 * Math.sin(s * 13.7));
      else if (etatVoix === 'pense') cible = 0.2 + 0.1 * Math.sin(s * 5);
      else cible = 0.1 + 0.07 * Math.sin(s * 1.4);
      niveau += (Math.max(0, Math.min(1, cible)) - niveau) * 0.22;
      holo.style.setProperty('--n', niveau.toFixed(3));
      traits.forEach((el, i) => { const onde = etatVoix === 'pense' ? 0.5 + 0.5 * Math.sin(s * 6 - i * 0.45) : 0.5 + 0.5 * Math.sin(s * (etatVoix === 'repos' ? 1.2 : 6.5) + grains[i]); el.style.setProperty('--h', (niveau * (0.25 + 0.75 * onde)).toFixed(3)); });
      image = requestAnimationFrame(battre);
    };
    // L'hologramme se tourne un peu vers le pointeur : il te regarde.
    const regarder = (e) => { const r = holo.getBoundingClientRect(); const x = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (window.innerWidth / 2))); const y = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (window.innerHeight / 2))); holo.style.setProperty('--rx', `${(x * 14).toFixed(1)}deg`); holo.style.setProperty('--ry', `${(-y * 12).toFixed(1)}deg`); holo.style.setProperty('--ix', `${(x * 7).toFixed(1)}px`); holo.style.setProperty('--iy', `${(y * 7).toFixed(1)}px`); };

    async function envoyer(texte) {
      const t = String(texte || '').trim(); if (!t || pense) return;
      arreterLecture(); champ.value = ''; champ.style.height = 'auto';
      etat.fil.push({ de: 'moi', texte: t }); pense = true; dessiner(); mode();
      try {
        const r = await appel('/api/demande', { texte: t, session: etat.session });
        etat.session = r.session || etat.session;
        etat.fil.push({ de: 'lui', texte: r.texte });
        if (ouverte && auto.checked) lire(r.texte);
        rafraichir().catch(() => {});
      } catch (e) { etat.fil.push({ de: 'lui', texte: e.message, souci: true }); }
      pense = false; if (ouverte) { dessiner(); mode(); }
    }
    let guet = null; let garde2 = null;
    const finMesure = () => { clearInterval(guet); guet = null; clearTimeout(garde2); garde2 = null; if (mesure) { mesure.ctx.close().catch(() => {}); mesure = null; } };
    // Au micro local, personne ne dit « j'ai fini » : on écoute le volume. Une fois que tu as parlé, 1,5 s de silence termine la phrase.
    const finirLocal = () => { if (!voix.ecoute || !arreterLocal) return; voix.ecoute = false; arreterLocal(); arreterLocal = null; pense = true; finMesure(); mode(); gros.textContent = 'Je transcris…'; };
    const guetterSilence = () => {
      const debut = Date.now(); let bruit = 0; let n = 0; let parole = 0; let dernier = 0;
      guet = setInterval(() => {
        if (!mesure || !voix.ecoute) return;
        mesure.analyseur.getByteTimeDomainData(mesure.donnees); let somme = 0; for (const x of mesure.donnees) somme += ((x - 128) / 128) ** 2;
        const v = Math.sqrt(somme / mesure.donnees.length); const t = Date.now();
        // Les premières 400 ms donnent le bruit de la pièce.
        if (t - debut < 400) { bruit = (bruit * n + v) / (n + 1); n += 1; return; }
        const seuil = Math.max(0.018, bruit * 2.5);
        if (v > seuil) { parole += 100; dernier = t; }
        if (parole >= 300 && t - dernier > 1500) finirLocal();
        else if (parole < 300 && t - debut > 9000) finirLocal();
        else if (t - debut > 90000) finirLocal();
      }, 100);
    };
    async function basculerEcoute() {
      arreterLecture();
      if (voix.ecoute) { voix.ecoute = false; if (arreterLocal) { arreterLocal(); arreterLocal = null; pense = true; } else if (voix.reco) voix.reco.stop(); finMesure(); mode(); return; }
      if (pense) return;
      if (g.voix.ecoute_locale) {
        try {
          arreterLocal = await enregistrementLocal((t) => { pense = false; if (!ouverte) return; mode(); if (t) envoyer(t); else { fin.textContent = 'Je n\'ai rien entendu. Touche l\'hologramme et réessaie, ou écris ton message.'; fin.classList.add('souci'); } }, (flux) => {
            try { const ctx = new AudioContext(); const analyseur = ctx.createAnalyser(); analyseur.fftSize = 512; ctx.createMediaStreamSource(flux).connect(analyseur); mesure = { ctx, analyseur, donnees: new Uint8Array(analyseur.fftSize) }; } catch { mesure = null; }
          });
          voix.ecoute = true; mode(); fin.textContent = 'Parle, je m\'arrête toute seule quand tu as fini.'; guetterSilence();
        } catch { bulle('Le micro n\'est pas accessible. Autorise-le dans ton navigateur.', true); fin.textContent = 'Le micro n\'est pas accessible. Autorise-le dans ton navigateur, ou écris ton message.'; fin.classList.add('souci'); }
        return;
      }
      const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Reco) { bulle('Ce navigateur ne propose pas la dictée. Écris ton message, ou utilise Chrome ou Edge.', true); champ.focus(); return; }
      if (!garde.lire('dictee_ok', false)) {
        avis.replaceChildren(h('div', { class: 'avis' },
          h('strong', null, 'Avant d\'utiliser le micro'),
          h('p', null, 'Avec la dictée du navigateur, ta voix est envoyée au service de ton navigateur (Google pour Chrome, Microsoft pour Edge) pour être transformée en texte. Elle ne reste donc pas sur ton ordinateur. Pour une écoute 100 % locale, demande à ton assistant d\'installer la voix locale.'),
          h('div', { class: 'actions' },
            h('button', { class: 'bouton plein', type: 'button', onclick: () => { garde.ecrire('dictee_ok', true); avis.replaceChildren(); basculerEcoute(); } }, 'J\'ai compris, utiliser le micro'),
            h('button', { class: 'bouton', type: 'button', onclick: () => { avis.replaceChildren(); champ.focus(); } }, 'Je préfère écrire'))));
        return;
      }
      const r = new Reco(); voix.reco = r; r.lang = 'fr-FR'; r.interimResults = true; r.continuous = false;
      let entendu = '';
      const veiller = () => { clearTimeout(garde2); garde2 = setTimeout(() => { if (!voix.ecoute || voix.reco !== r) return; if (!entendu.trim()) souci = 'La dictée de ce navigateur n\'a rien renvoyé. Elle ne marche bien que dans Chrome, avec Internet : ouvre Jarvis dans Chrome, ou demande-moi d\'installer l\'écoute locale.'; try { r.stop(); } catch { /* rien */ } setTimeout(() => { if (voix.ecoute && voix.reco === r) { try { r.abort(); } catch { /* rien */ } r.dispatchEvent(new Event('end')); } }, 1500); }, 10000); };
      r.addEventListener('result', (e) => { veiller(); entendu = Array.from(e.results).map((x) => x[0].transcript).join(' '); dit.hidden = false; dit.textContent = `« ${entendu} »`; champ.value = entendu; reponse.replaceChildren(); });
      let souci = '';
      r.addEventListener('error', (e) => {
        souci = { 'not-allowed': 'Le micro n\'est pas autorisé pour cette page : clique sur le cadenas à gauche de l\'adresse, puis autorise le micro.', 'service-not-allowed': 'Ce navigateur bloque la dictée. Ouvre Jarvis dans Chrome, ou écris ton message.', 'audio-capture': 'Je ne trouve pas de micro. Vérifie qu\'il est branché et choisi dans Windows.', network: 'La dictée de ce navigateur ne répond pas (il lui faut Internet, et elle marche mal hors de Chrome). Ouvre Jarvis dans Chrome, ou demande l\'écoute locale.', 'no-speech': 'Je n\'ai rien entendu. Touche l\'hologramme et parle un peu plus près du micro.', 'language-not-supported': 'Ce navigateur ne sait pas écouter le français. Ouvre Jarvis dans Chrome.' }[e.error] || (e.error === 'aborted' ? '' : `La dictée s'est arrêtée (${e.error}). Écris ton message, ou réessaie.`);
      });
      r.addEventListener('end', () => {
        clearTimeout(garde2); if (!voix.ecoute && voix.reco !== r) return; voix.reco = null;
        voix.ecoute = false; if (!ouverte) return; mode();
        if (entendu.trim()) { envoyer(entendu); return; }
        if (!souci) souci = 'Je n\'ai rien entendu. Touche l\'hologramme et réessaie, ou écris ton message.';
        fin.textContent = souci; fin.classList.add('souci');
      });
      try { r.start(); voix.ecoute = true; mode(); veiller(); } catch { bulle('La dictée n\'a pas pu démarrer.', true); }
    }

    // Le test du micro : il ouvre le micro 6 secondes, montre le niveau du son et dit ce qui ne va pas, en clair.
    const diag = h('div', { class: 'holo-diag', hidden: true, 'aria-live': 'polite' });
    let testEnCours = false; let arreterTest = null;
    async function testerMicro() {
      if (testEnCours) return; testEnCours = true;
      saluer = false; clearTimeout(apresSalut); arreterLecture();
      if (voix.ecoute) { if (arreterLocal) { voix.ecoute = false; arreterLocal(); arreterLocal = null; finMesure(); } else if (voix.reco) { try { voix.reco.abort(); } catch { /* rien */ } } }
      const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
      const lignes = []; const barre = h('span', { class: 'holo-niveau' }, h('i')); const verdict = h('p', { class: 'holo-verdict' }, 'J\'ouvre ton micro…');
      const ligne = (nom, valeur, bon) => lignes.push(h('li', { class: bon === false ? 'non' : bon ? 'oui' : '' }, h('b', null, nom), ' ', valeur));
      const poser = () => diag.replaceChildren(h('strong', null, 'Test du micro'), h('ul', null, lignes), barre, verdict, h('button', { class: 'relire', type: 'button', onclick: () => { if (arreterTest) arreterTest(); diag.hidden = true; } }, 'Fermer le test'));
      diag.hidden = false;
      ligne('Façon d\'écouter :', g.voix.ecoute_locale ? 'écoute locale, sur ton ordinateur' : Reco ? 'dictée du navigateur (elle passe par Internet)' : 'ce navigateur ne sait pas dicter : utilise Chrome', g.voix.ecoute_locale || Reco ? null : false);
      if (!g.voix.ecoute_locale) ligne('Internet :', navigator.onLine ? 'connecté' : 'pas de connexion : la dictée du navigateur ne peut pas marcher', navigator.onLine);
      try { const p = await navigator.permissions.query({ name: 'microphone' }); ligne('Autorisation du navigateur :', { granted: 'accordée', denied: 'refusée', prompt: 'pas encore demandée' }[p.state] || p.state, p.state === 'denied' ? false : p.state === 'granted'); } catch { /* ce navigateur ne le dit pas */ }
      poser();
      let flux;
      try { flux = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) {
        verdict.textContent = { NotAllowedError: 'Le micro est refusé. Dans Chrome : clique sur l\'icône à gauche de l\'adresse (cadenas ou réglages), mets « Micro » sur Autoriser, puis recharge la page. Si c\'est déjà autorisé : Windows → Paramètres → Confidentialité et sécurité → Microphone, et active « Autoriser les applications de bureau à accéder au micro ».', NotFoundError: 'Aucun micro trouvé. Windows → Paramètres → Système → Son → Entrée : vérifie qu\'un micro est listé et activé.', NotReadableError: 'Le micro est pris par une autre application (visio, enregistreur…) ou bloqué par Windows. Ferme-la, puis réessaie.' }[e.name] || `Le micro ne s'ouvre pas (${e.name}).`;
        verdict.classList.add('non'); testEnCours = false; return;
      }
      const piste = flux.getAudioTracks()[0];
      ligne('Micro utilisé :', piste.label || 'micro par défaut', true); poser();
      const ctx = new AudioContext(); const analyseur = ctx.createAnalyser(); analyseur.fftSize = 512; ctx.createMediaStreamSource(flux).connect(analyseur);
      const donnees = new Uint8Array(analyseur.fftSize); let max = 0; const debut = Date.now();
      verdict.textContent = 'Parle maintenant, pendant quelques secondes : la barre doit bouger.';
      const finir = () => {
        clearInterval(tic); arreterTest = null; flux.getTracks().forEach((p) => p.stop()); ctx.close().catch(() => {}); testEnCours = false;
        if (!diag.isConnected) return;
        if (max > 0.03) { verdict.textContent = g.voix.ecoute_locale || Reco ? 'Ton micro capte bien ta voix. Ferme ce test et touche l\'hologramme pour parler.' : 'Ton micro capte bien ta voix, mais ce navigateur ne sait pas dicter : ouvre Jarvis dans Chrome.'; verdict.classList.add('oui'); }
        else if (piste.muted || max < 0.004) { verdict.textContent = 'Ton micro est ouvert mais n\'envoie aucun son. Il est sûrement coupé : appuie sur la touche micro du clavier (souvent F4 ou une touche avec un micro barré), ou va dans Windows → Paramètres → Système → Son → Entrée, choisis ton micro et monte le volume.'; verdict.classList.add('non'); }
        else { verdict.textContent = 'Ton micro capte un son très faible. Windows → Paramètres → Système → Son → Entrée : monte le volume du micro, et parle plus près.'; verdict.classList.add('non'); }
      };
      const tic = setInterval(() => {
        analyseur.getByteTimeDomainData(donnees); let somme = 0; for (const x of donnees) somme += ((x - 128) / 128) ** 2;
        const v = Math.sqrt(somme / donnees.length); max = Math.max(max, v); barre.firstChild.style.width = `${Math.min(100, Math.round(v * 400))}%`;
        if (Date.now() - debut > 6000) finir();
      }, 80);
      arreterTest = finir;
    }
    const testB = h('button', { class: 'relire', type: 'button', onclick: () => { testerMicro().catch((e) => { testEnCours = false; bulle(e.message, true); }); } }, 'Tester mon micro');

    const avant = document.activeElement;
    const fermer = () => {
      if (!ouverte) return; ouverte = false; saluer = false; clearTimeout(apresSalut);
      cancelAnimationFrame(image); document.removeEventListener('keydown', clavier, true); window.removeEventListener('pointermove', regarder);
      if (voix.ecoute) { voix.ecoute = false; if (voix.reco) { try { voix.reco.abort(); } catch { /* rien */ } } if (arreterLocal) { arreterLocal(); arreterLocal = null; } }
      if (arreterTest) arreterTest(); finMesure(); arreterLecture(); voix.surParole = null;
      voile.classList.add('part'); setTimeout(() => voile.remove(), calme ? 0 : 220);
      if (avant && avant.focus && document.contains(avant)) avant.focus({ preventScroll: true });
    };
    const clavier = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fermer(); return; }
      if (e.key !== 'Tab') return;
      // Le clavier reste dans la fenêtre tant qu'elle est ouverte.
      const cibles = [...boite.querySelectorAll('button, textarea, input, a[href]')].filter((x) => !x.disabled && x.offsetParent !== null); if (!cibles.length) return;
      const premier = cibles[0]; const fin2 = cibles[cibles.length - 1];
      if (e.shiftKey && document.activeElement === premier) { e.preventDefault(); fin2.focus(); } else if (!e.shiftKey && document.activeElement === fin2) { e.preventDefault(); premier.focus(); }
    };
    holo.addEventListener('click', () => { saluer = false; clearTimeout(apresSalut); basculerEcoute(); });
    envoyerB.addEventListener('click', () => envoyer(champ.value));
    champ.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); envoyer(champ.value); } });
    champ.addEventListener('input', () => { champ.style.height = 'auto'; champ.style.height = `${Math.min(120, champ.scrollHeight)}px`; });
    voirFil.addEventListener('click', () => { fil.hidden = !fil.hidden; voirFil.setAttribute('aria-expanded', String(!fil.hidden)); voirFil.textContent = fil.hidden ? 'Voir la conversation' : 'Masquer la conversation'; reponse.hidden = !fil.hidden; dit.hidden = !fil.hidden || !dernier('moi'); fil.scrollTop = fil.scrollHeight; });

    const boite = h('div', { class: 'holo-boite', role: 'dialog', 'aria-modal': 'true', 'aria-label': `Parler à ${g.assistant}` },
      h('button', { class: 'holo-fermer', type: 'button', title: 'Fermer (Échap)', 'aria-label': 'Fermer', onclick: fermer }, '×'),
      h('div', { class: 'holo-nom' }, g.assistant),
      holo, gros, fin, avis, diag, dit, reponse, fil,
      h('div', { class: 'saisie' }, champ, envoyerB),
      h('div', { class: 'holo-pied' }, h('label', { class: 'case' }, auto, 'Lire les réponses à voix haute'), taire, voirFil, testB));
    const voile = h('div', { class: 'holo-voile' }, boite);
    voile.addEventListener('mousedown', (e) => { if (e.target === voile) fermer(); });
    document.body.append(voile);
    document.addEventListener('keydown', clavier, true);
    dessiner(); mode();
    if (!calme) { window.addEventListener('pointermove', regarder); image = requestAnimationFrame(battre); } else holo.style.setProperty('--n', '0.2');
    holo.focus({ preventScroll: true });
    // Une question posée depuis l'accueil part toute seule ; sinon l'écoute démarre dès l'ouverture, quand le micro a déjà été accepté.
    if (etat.question) { const q = etat.question; etat.question = ''; envoyer(q); }
    else if (auto.checked) {
      // Elle dit bonjour, puis elle écoute. Si la voix ne part pas (navigateur muet), l'écoute démarre quand même.
      saluer = true; mode(); gros.textContent = accueil;
      lire(accueil).catch(() => {});
      apresSalut = setTimeout(() => { if (!parle) ecouterApresSalut(); }, 2500);
    } else if (peutEcouter()) basculerEcoute();
  }

  // ---------- Idées et contenus ----------
  function selectStatut(table, ligne, statuts, apres) {
    const s = h('select', { class: 'champ mini', 'aria-label': 'Statut' }, [...new Set([ligne.statut || statuts[0], ...statuts])].map((x) => h('option', { value: x }, x)));
    s.value = ligne.statut || statuts[0];
    s.addEventListener('change', async () => { try { await appel('/api/table/modifier', { table, id: ligne.id, changement: { statut: s.value } }); bulle('C\'est noté.'); await apres(); } catch (e) { bulle(e.message, true); } });
    return s;
  }
  function formulaireAjout(placeholder, surAjout) {
    const champ = h('input', { class: 'champ', type: 'text', placeholder, maxlength: '300', 'aria-label': placeholder });
    const f = h('form', { class: 'formulaire' }, champ, h('button', { class: 'bouton plein', type: 'submit' }, 'Ajouter'));
    f.addEventListener('submit', async (e) => { e.preventDefault(); const t = champ.value.trim(); if (!t) return; try { await surAjout(t); champ.value = ''; } catch (err) { bulle(err.message, true); } });
    return f;
  }
  // La page des idées vit dans idees.js (l'univers Ideas).

  // ---------- Tâches ----------
  const ordrePriorite = (t) => ({ haute: 0, moyenne: 1, basse: 2 })[t.priorite] ?? 1;
  // Des colonnes de cartes. Avec `depot`, une carte se déplace d'une colonne à l'autre en cliquer-glisser ;
  // le menu de chaque carte reste là pour le clavier et les écrans tactiles, où le glisser n'existe pas.
  function colonnes(groupes, rendu, depot) {
    let glisse = null;
    return h('div', { class: 'colonnes' }, groupes.map(([nom, lignes, cle = nom]) => {
      const colonne = h('section', { class: 'colonne' }, h('header', null, h('span', null, nom), h('span', { class: 'etiquette' }, lignes.length)),
        lignes.length ? lignes.map((l) => {
          const carte = rendu(l);
          if (!depot) return carte;
          carte.draggable = true;
          carte.addEventListener('dragstart', (e) => { glisse = { ligne: l, de: cle }; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(l.id || '')); carte.classList.add('glisse'); });
          carte.addEventListener('dragend', () => { glisse = null; carte.classList.remove('glisse'); document.querySelectorAll('.colonne.cible').forEach((c) => c.classList.remove('cible')); });
          return carte;
        }) : h('p', { class: 'petit' }, depot ? 'Dépose une carte ici' : 'Vide'));
      if (depot) {
        const accepte = () => glisse && glisse.de !== cle && depot.accepte(cle);
        colonne.addEventListener('dragover', (e) => { if (!accepte()) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; colonne.classList.add('cible'); });
        colonne.addEventListener('dragleave', (e) => { if (!colonne.contains(e.relatedTarget)) colonne.classList.remove('cible'); });
        colonne.addEventListener('drop', (e) => {
          if (!accepte()) return;
          e.preventDefault(); colonne.classList.remove('cible');
          const { ligne } = glisse; glisse = null;
          depot.deposer(ligne, cle);
        });
      }
      return colonne;
    }));
  }
  // Les tâches : trois étapes. « À faire » et « En cours » sont toutes deux des tâches ouvertes ; seule l'étape change.
  const ETAPES = { 'a-faire': ['À faire', { statut: 'ouvert', etape: 'a-faire' }], 'en-cours': ['En cours', { statut: 'ouvert', etape: 'en-cours' }], fait: ['Fait', { statut: 'fait' }], abandonnee: ['Abandonnée', { statut: 'abandonnee' }] };
  const etapeDe = (t) => (t.statut === 'fait' ? 'fait' : t.statut === 'abandonnee' ? 'abandonnee' : (t.etape === 'en-cours' || t.statut === 'en-cours') ? 'en-cours' : 'a-faire');
  async function pageTaches() {
    if (!etat.general) await rafraichir();
    const aujourdhui = etat.general.date;
    const lignes = await appel('/api/table?nom=taches');
    const retard = (t) => Boolean(t.echeance && t.echeance < aujourdhui);
    // Dans une colonne : ce qui est en retard d'abord, puis les priorités, puis par échéance.
    const ordre = (a, b) => Number(retard(b)) - Number(retard(a)) || ordrePriorite(a) - ordrePriorite(b) || String(a.echeance || '9').localeCompare(String(b.echeance || '9'));
    const de = (etape) => lignes.filter((t) => etapeDe(t) === etape);
    const faites = de('fait').sort((a, b) => String(b.maj || '').localeCompare(String(a.maj || ''))).slice(0, 12);
    const deplacer = async (t, etape) => {
      try {
        await appel('/api/table/modifier', { table: 'taches', id: t.id, changement: ETAPES[etape][1] });
        bulle(etape === 'fait' ? 'Tâche faite.' : `Passée dans « ${ETAPES[etape][0]} ».`);
        await rafraichir(); await pageTaches();
      } catch (e) { bulle(e.message, true); }
    };
    const carte = (t) => {
      const menu = h('select', { class: 'champ mini', 'aria-label': 'Étape de la tâche' }, Object.entries(ETAPES).map(([cle, [nom]]) => h('option', { value: cle }, nom)));
      menu.value = etapeDe(t);
      menu.addEventListener('change', () => deplacer(t, menu.value));
      return h('article', { class: 'fiche' },
        h('div', { class: 'titre' }, t.titre || '(sans titre)'),
        h('div', { class: 'bas' }, etiquettesTache(t, aujourdhui), t.delegue_a ? h('span', { class: 'etiquette' }, `→ ${t.delegue_a}`) : null),
        menu);
    };
    const ouvertes = de('a-faire').length + de('en-cours').length;
    scene().replaceChildren(
      entete('Tes tâches', `${ouvertes} ouverte${ouvertes > 1 ? 's' : ''}`),
      h('div', { class: 'pile' },
        formulaireAjout('Une chose à faire ?', async (t) => { await appel('/api/table/ajouter', { table: 'taches', ligne: { titre: t, statut: 'ouvert', etape: 'a-faire', priorite: 'moyenne', origine: 'interface' } }); bulle('Tâche ajoutée.'); await rafraichir(); await pageTaches(); }),
        h('p', { class: 'petit aide-glisser' }, 'Glisse une carte d\'une colonne à l\'autre pour la faire avancer.'),
        colonnes([['À faire', de('a-faire').sort(ordre), 'a-faire'], ['En cours', de('en-cours').sort(ordre), 'en-cours'], ['Fait', faites, 'fait']], carte,
          { accepte: () => true, deposer: deplacer })));
  }

  // ---------- Croissance : la marque, les campagnes et la semaine de contenu, entreprise par entreprise ----------
  const cr = { entreprise: garde.lire('croissance-entreprise', ''), vue: 'semaine', du: '', ouvert: '', plan: null, base: null, jeton: 0, studio: { media: '', montage: '', filtre: '', enregistreur: false, contenu: '', flux: null } };
  const nomJour = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' });
  const zoneTexte = (valeur, lignes, aide) => { const t = h('textarea', { class: 'champ', rows: String(lignes), placeholder: aide || '', maxlength: '20000' }); t.value = valeur || ''; return t; };
  const jauge = (fait, objectif) => { const j = h('div', { class: 'jauge' }, h('i')); j.firstChild.style.width = `${objectif ? Math.min(100, Math.round((fait / objectif) * 100)) : 0}%`; return j; };
  const etiquetteStatut = (c) => h('span', { class: `etiquette${['script-a-valider', 'revue'].includes(c.statut) ? ' accent' : ['a-corriger', 'bloque', 'echec-publication'].includes(c.statut) ? ' retard' : ['approuve', 'publie', 'programme', 'analyse'].includes(c.statut) ? ' ok' : ''}` }, c.statut_nom);
  async function pageCroissance() {
    const jeton = ++cr.jeton;
    const recharger = () => pageCroissance().catch((e) => bulle(e.message, true));
    const faire = async (chemin, corps, message) => { try { const r = await appel(chemin, { entreprise: cr.entreprise, ...corps }); if (message) bulle(message); await recharger(); return r; } catch (e) { bulle(e.message, true); return null; } };
    const base = await appel(`/api/croissance${cr.du ? `?du=${cr.du}` : ''}`);
    cr.base = base;
    if (cr.entreprise && !base.entreprises.some((e) => e.id === cr.entreprise)) cr.entreprise = '';
    const choix = h('select', { class: 'champ mini', 'aria-label': 'Entreprise' }, h('option', { value: '' }, 'Toutes les entreprises'), base.entreprises.map((e) => h('option', { value: e.id }, e.nom)));
    choix.value = cr.entreprise;
    choix.addEventListener('change', () => { cr.entreprise = choix.value; cr.ouvert = ''; cr.plan = null; cr.vue = 'semaine'; garde.ecrire('croissance-entreprise', cr.entreprise); recharger(); });
    if (!base.entreprises.length) {
      return poser(entete('Croissance', 'Tes contenus de la semaine, entreprise par entreprise.'), h('div', { class: 'carte' }, h('p', { class: 'vide' }, 'Aucune entreprise dans ce Brain pour l\'instant. Dis à ton assistant « nouvelle entreprise » pour en créer une.')));
    }

    // --- Toutes les entreprises : des compteurs seulement, jamais les contenus de l'une à côté de l'autre.
    if (!cr.entreprise) {
      return poser(entete('Croissance', 'Où en est la semaine de chaque entreprise.', choix),
        h('div', { class: 'grille g-3' }, base.ensemble.map((e) => {
          const fiche = base.entreprises.find((x) => x.id === e.id) || {};
          return h('article', { class: 'carte' },
            h('div', { class: 'tete' }, h('h2', null, e.nom), fiche.cockpit ? h('span', { class: 'etiquette accent', title: 'Cette entreprise a son cockpit relié' }, 'Cockpit relié') : null),
            fiche.configure
              ? h('div', null, h('p', null, h('strong', null, `${e.prevus} contenu${e.prevus > 1 ? 's' : ''} prévu${e.prevus > 1 ? 's' : ''}`), e.objectif ? ` sur ${e.objectif} cette semaine` : ' cette semaine'), jauge(e.prevus, e.objectif),
                h('p', { class: 'petit' }, `${e.a_placer} à placer · ${e.a_valider} à valider${e.conflits ? ` · ${e.conflits} conflit${e.conflits > 1 ? 's' : ''}` : ''} · fiche de marque ${e.marque.remplies}/${e.marque.total}`))
              : h('p', { class: 'petit' }, 'Pas encore réglée : choisis ses plateformes et son rythme pour commencer.'),
            h('div', { class: 'bas' }, h('button', { class: fiche.configure ? 'bouton' : 'bouton plein', type: 'button', onclick: () => { cr.entreprise = e.id; cr.vue = fiche.configure ? 'semaine' : 'reglages'; garde.ecrire('croissance-entreprise', e.id); recharger(); } }, fiche.configure ? 'Ouvrir' : 'Configurer')));
        })),
        h('p', { class: 'petit' }, 'Chaque entreprise garde ses contenus, sa marque et ses réglages dans son propre dossier. Rien ne part vers un réseau sans que tu le programmes toi-même, contenu par contenu.'));
    }

    const d = await appel(`/api/croissance/entreprise?id=${encodeURIComponent(cr.entreprise)}${cr.du ? `&du=${cr.du}` : ''}`);
    const org = await appel(`/api/croissance/organique?id=${encodeURIComponent(cr.entreprise)}`);
    if (jeton !== cr.jeton) return undefined;
    const ent = base.entreprises.find((e) => e.id === cr.entreprise);
    if (!d.reglages.configure && cr.vue === 'semaine') cr.vue = 'demarrer';
    const onglets = h('div', { class: 'sous-onglets defile', role: 'group', 'aria-label': 'Parties' }, [['demarrer', 'Démarrer'], ['semaine', 'Semaine'], ['campagnes', 'Idées et campagnes'], ['studio', 'Studio'], ['publier', 'Publier'], ['concurrents', 'Concurrents'], ['publicite', 'Publicité'], ['marche', 'Ce qui marche'], ['marque', `Marque ${d.marque.remplies}/${d.blason.total}`], ['reglages', 'Réglages']]
      .map(([id, nom]) => h('button', { type: 'button', 'aria-pressed': String(cr.vue === id), onclick: () => { cr.vue = id; cr.ouvert = ''; recharger(); } }, nom)));
    const tete = entete('Croissance', `${ent.nom}${ent.cockpit ? ' · cockpit relié' : ''}`, choix);
    const tous = [...d.semaine.jours.flatMap((j) => j.contenus), ...d.semaine.a_placer];
    const enCours = d.travaux.filter((t) => ['attente', 'en-cours'].includes(t.etat));
    // Un travail tourne (l'assistant écrit) : la page se remet à jour toute seule tant qu'on y reste.
    if (enCours.length && cr.vue !== 'studio') setTimeout(() => { if (jeton === cr.jeton && etat.onglet === 'croissance' && !cr.ouvert) recharger(); }, 5000);
    const bandeauTravaux = d.travaux.length ? h('section', { class: 'carte' }, h('h2', null, 'Ce que fait ton assistant'), h('ul', { class: 'liste' }, d.travaux.slice(0, 5).map((t) => h('li', { class: 'ligne' },
      h('div', { class: 'corps' }, h('div', { class: 'titre' }, t.titre || t.type),
        h('div', { class: 'detail' }, t.etat === 'termine' ? `Terminé${t.resultat && t.resultat.ecrits ? ` : ${t.resultat.ecrits} script${t.resultat.ecrits > 1 ? 's' : ''} à valider` : ''}` : t.etat === 'echec' ? `Échec après ${t.essais} essais : ${t.erreur}` : t.etat === 'en-cours' ? 'En cours…' : t.erreur ? `Nouvel essai à ${heureDe(t.prochain_essai)} : ${t.erreur}` : 'En attente…')),
      t.etat === 'echec' ? h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/croissance/travail/relancer', { id: t.id }, 'C\'est relancé.') }, 'Réessayer') : null)))) : null;

    // --- La fiche d'un contenu : son script, sa validation, sa place dans la semaine.
    const ficheContenu = (c) => {
      const camp = d.campagnes.find((x) => x.id === c.campagne); const dec = camp ? camp.declinaisons.find((x) => x.id === c.id) : null;
      if (!dec) return null;
      const script = zoneTexte(dec.script, 12, 'Le script de ce contenu. Écris-le, ou demande-le à ton assistant.');
      const fige = !['idee', 'a-strategier', 'brief-valide', 'script-a-produire', 'script-a-valider', 'a-corriger'].includes(dec.statut);
      script.readOnly = fige;
      const date = h('input', { class: 'champ mini', type: 'date', 'aria-label': 'Jour' }); date.value = c.date || '';
      const heure = h('input', { class: 'champ mini', type: 'time', 'aria-label': 'Heure' }); heure.value = c.heure || d.reglages.heure;
      const statut = h('select', { class: 'champ mini', 'aria-label': 'Étape' }, base.statuts.filter((s) => s.id !== 'echec-publication').map((s) => h('option', { value: s.id }, s.nom))); statut.value = dec.statut;
      statut.addEventListener('change', () => faire('/api/croissance/statut', { id: dec.id, statut: statut.value }, 'Étape changée.'));
      const format = h('select', { class: 'champ mini', 'aria-label': 'Décliner en' }, h('option', { value: '' }, 'Décliner en…'), base.formats.filter((f) => f.id !== dec.format).map((f) => h('option', { value: f.id }, f.nom)));
      format.addEventListener('change', () => { if (format.value) faire('/api/croissance/decliner', { id: dec.id, format: format.value }, 'Nouveau format ajouté à la campagne.'); });
      // --- Publier ce contenu : seulement une fois approuvé, et seulement sur un compte relié à CETTE entreprise.
      const blocPublication = (() => {
        if (!['approuve', 'programme', 'publie', 'echec-publication'].includes(dec.statut)) return null;
        const plateforme = (base.formats.find((f) => f.id === dec.format) || {}).plateforme;
        const fichePlateforme = org.plateformes.find((p) => p.id === plateforme) || { nom: plateforme, pret: false };
        const compte = org.comptes.find((k) => k.plateforme === plateforme);
        const titre = h('h3', null, 'Publication');
        if (c.envoi === 'publiee') return h('div', { class: 'bloc-publication' }, titre, h('p', null, `Publié${compte ? ` sur @${compte.compte}` : ''}.`), c.lien ? h('a', { class: 'bouton', href: c.lien, target: '_blank', rel: 'noopener noreferrer' }, 'Voir la publication') : null);
        // L'heure est venue (ou « publier maintenant ») : la fiche se remet à jour toute seule jusqu'au résultat.
        const enRoute = c.envoi === 'en-cours' || (c.envoi === 'programmee' && new Date(`${c.date}T${c.heure || '00:00'}:00`).getTime() <= Date.now() + 60000);
        if (enRoute) setTimeout(() => { if (jeton === cr.jeton && etat.onglet === 'croissance' && cr.ouvert === c.id) recharger(); }, 4000);
        if (enRoute) return h('div', { class: 'bloc-publication' }, titre, h('p', null, 'Envoi en cours… Si la connexion a coupé, Brain OS reprend tout seul sans publier deux fois.'));
        if (c.envoi === 'programmee') return h('div', { class: 'bloc-publication' }, titre, h('p', null, `Programmé pour le ${new Date(`${c.date}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à ${c.heure}${compte ? ` sur @${compte.compte}` : ''}. Il partira si Jarvis est ouvert sur cet ordinateur à ce moment-là.`), c.legende ? h('p', { class: 'petit legende-vue' }, c.legende) : null,
          h('div', { class: 'bas' }, h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/croissance/annuler', { id: c.publication }, 'Programmation annulée.') }, 'Annuler la programmation')));
        if (!fichePlateforme.pret) return h('div', { class: 'bloc-publication' }, titre, h('p', { class: 'petit' }, `${fichePlateforme.nom} n'est pas encore relié à Brain OS : ce contenu se publie à la main pour l'instant.`));
        if (!(fichePlateforme.capacites.publier || []).includes(dec.format)) return h('div', { class: 'bloc-publication' }, titre, h('p', { class: 'petit' }, `Sur ${fichePlateforme.nom}, Brain OS publie pour l'instant seulement les reels. Ce format se publie à la main.`));
        if (!compte || compte.etat !== 'relie') return h('div', { class: 'bloc-publication' }, titre, h('p', { class: 'petit' }, compte ? `Le compte @${compte.compte} est à relier de nouveau.` : `Aucun compte ${fichePlateforme.nom} n'est relié à cette entreprise.`),
          h('div', { class: 'bas' }, h('button', { class: 'bouton', type: 'button', onclick: () => { cr.vue = 'publier'; cr.ouvert = ''; recharger(); } }, 'Relier le compte')));
        const legende = h('textarea', { class: 'champ', rows: '4', maxlength: '2200', placeholder: 'La légende qui accompagnera la vidéo (texte et mots-dièse).' }); legende.value = c.legende || '';
        const jour = h('input', { class: 'champ mini', type: 'date', 'aria-label': 'Jour de publication' }); jour.value = c.date || '';
        const hh = h('input', { class: 'champ mini', type: 'time', 'aria-label': 'Heure de publication' }); hh.value = c.heure || d.reglages.heure;
        return h('div', { class: 'bloc-publication' }, titre,
          c.erreur_envoi ? h('p', { class: 'alerte-ligne' }, `La dernière tentative a échoué : ${c.erreur_envoi}`) : null,
          h('p', { class: 'petit' }, `Partira sur @${compte.compte}. Rien n'est envoyé tant que tu n'as pas cliqué.`), legende,
          h('div', { class: 'bas reglage-ligne' }, jour, hh,
            h('button', { class: 'bouton plein', type: 'button', onclick: () => { if (!jour.value) { bulle('Choisis un jour.', true); return; } faire('/api/croissance/programmer', { id: dec.id, date: jour.value, heure: hh.value, legende: legende.value }, 'Publication programmée.'); } }, 'Programmer'),
            h('button', { class: 'bouton', type: 'button', onclick: () => { if (window.confirm(`Publier maintenant sur @${compte.compte} ? Une fois en ligne, cela ne s'annule pas d'ici.`)) faire('/api/croissance/programmer', { id: dec.id, maintenant: true, legende: legende.value }, 'C\'est parti : la vidéo est en cours d\'envoi.'); } }, 'Publier maintenant')));
      })();
      const note = h('input', { class: 'champ', type: 'text', placeholder: 'Ce qu\'il faut corriger (facultatif)', maxlength: '600' });
      return h('section', { class: 'carte fiche-contenu' },
        h('div', { class: 'tete' }, h('h2', null, dec.titre), h('button', { class: 'relire', type: 'button', onclick: () => { cr.ouvert = ''; recharger(); } }, 'Fermer')),
        h('div', { class: 'bas' }, h('span', { class: 'etiquette' }, c.format_nom), etiquetteStatut(c), c.pole === 'publicite' ? h('span', { class: 'etiquette haute' }, 'Publicité') : null, camp ? h('span', { class: 'etiquette' }, `Campagne : ${camp.titre}`) : null, camp && camp.idee ? h('span', { class: 'etiquette' }, `Idée ${camp.idee}`) : null),
        dec.a_corriger ? h('p', { class: 'alerte-ligne' }, `À corriger : ${dec.a_corriger}`) : null,
        (dec.accroches || []).length ? h('div', null, h('p', { class: 'petit' }, 'Accroches proposées'), h('ul', null, dec.accroches.map((a) => h('li', null, a)))) : null,
        script,
        fige ? h('p', { class: 'petit' }, 'Ce script est validé. Pour le réécrire, passe l\'étape à « À corriger ».') : null,
        dec.montage ? h('div', { class: 'bas reglage-ligne' }, h('span', { class: 'petit' }, dec.statut === 'revue' ? 'Une vidéo est rattachée : regarde-la avant de valider.' : 'Une vidéo est rattachée à ce contenu.'), h('button', { class: 'bouton', type: 'button', onclick: () => { cr.vue = 'studio'; cr.studio.montage = dec.montage; cr.studio.media = ''; cr.ouvert = ''; recharger(); } }, 'Voir la vidéo')) : null,
        h('div', { class: 'bas' },
          !fige ? h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/croissance/script', { id: dec.id, script: script.value }, 'Script enregistré : il attend ta validation.') }, 'Enregistrer le script') : null,
          !fige && camp ? h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/croissance/scripts', { campagne: camp.id }, 'Ton assistant écrit. Tu peux fermer la page : il continue.') }, dec.script ? 'Faire réécrire par mon assistant' : 'Faire écrire par mon assistant') : null,
          dec.statut === 'script-a-valider' ? h('button', { class: 'bouton plein', type: 'button', onclick: async () => { if (script.value.trim() !== (dec.script || '').trim()) { bulle('Tu as modifié le script : enregistre-le avant de le valider.', true); return; } await faire('/api/croissance/valider', { id: dec.id, type: 'script', decision: 'approuve' }, 'Script validé.'); } }, 'Valider ce script') : null,
          dec.statut === 'revue' ? h('button', { class: 'bouton plein', type: 'button', onclick: () => faire('/api/croissance/valider', { id: dec.id, type: 'revue', decision: 'approuve' }, 'Contenu approuvé.') }, 'Approuver ce contenu') : null),
        ['script-a-valider', 'revue'].includes(dec.statut) ? h('div', { class: 'formulaire' }, note, h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/croissance/valider', { id: dec.id, type: dec.statut === 'revue' ? 'revue' : 'script', decision: 'a-corriger', note: note.value }, 'Renvoyé en correction.') }, 'Demander une correction')) : null,
        h('div', { class: 'bas reglage-ligne' }, h('span', { class: 'petit' }, 'Dans la semaine :'), date, heure,
          h('button', { class: 'bouton', type: 'button', onclick: () => { if (!date.value) { bulle('Choisis un jour.', true); return; } faire('/api/croissance/planifier', { id: dec.id, date: date.value, heure: heure.value }, 'Placé dans la semaine.'); } }, c.publication ? 'Déplacer' : 'Placer'),
          c.publication ? h('button', { class: 'relire', type: 'button', onclick: () => faire('/api/croissance/retirer', { id: c.publication }, 'Retiré de la semaine.') }, 'Retirer de la semaine') : null),
        blocPublication,
        h('div', { class: 'bas reglage-ligne' }, h('span', { class: 'petit' }, 'Étape :'), statut, format,
          h('button', { class: 'relire', type: 'button', onclick: () => faire('/api/croissance/dupliquer', { id: dec.id }, 'Variante créée.') }, 'Créer une variante')));
    };
    const carteContenu = (c) => h('article', { class: `fiche contenu${cr.ouvert === c.id ? ' ouvert' : ''}`, tabindex: '0', role: 'button', onclick: () => { cr.ouvert = cr.ouvert === c.id ? '' : c.id; recharger(); }, onkeydown: (e) => { if (e.key === 'Enter') { cr.ouvert = c.id; recharger(); } } },
      h('div', { class: 'titre' }, c.titre),
      h('div', { class: 'bas' }, c.heure ? h('span', { class: 'etiquette' }, c.heure) : null, h('span', { class: 'etiquette' }, c.format_nom), etiquetteStatut(c), c.pole === 'publicite' ? h('span', { class: 'etiquette haute' }, 'Pub') : null));

    // --- Semaine
    if (cr.vue === 'semaine') {
      const s = d.semaine;
      const cetteSemaine = !cr.du;
      const nav = h('div', { class: 'formulaire' },
        h('button', { class: 'bouton', type: 'button', onclick: () => { cr.du = ajouterJours(s.du, -7); cr.plan = null; recharger(); } }, '← Semaine d\'avant'),
        cetteSemaine ? null : h('button', { class: 'bouton', type: 'button', onclick: () => { cr.du = ''; cr.plan = null; recharger(); } }, 'Cette semaine'),
        h('button', { class: 'bouton', type: 'button', onclick: () => { cr.du = ajouterJours(s.du, 7); cr.plan = null; recharger(); } }, 'Semaine d\'après →'),
        h('button', { class: 'bouton plein', type: 'button', onclick: async () => { try { cr.plan = await appel('/api/croissance/plan', { entreprise: cr.entreprise, du: s.du }); await recharger(); } catch (e) { bulle(e.message, true); } } }, 'Proposer un plan'));
      const plan = cr.plan && cr.plan.du === s.du ? h('section', { class: 'carte' }, h('h2', null, 'Plan proposé pour cette semaine'),
        cr.plan.propositions.length ? h('ul', { class: 'liste' }, cr.plan.propositions.map((x) => h('li', { class: 'ligne' }, h('div', { class: 'heure' }, x.heure), h('div', { class: 'corps' }, h('div', { class: 'titre' }, x.titre), h('div', { class: 'detail' }, `${nomJour(x.date)} · ${x.format_nom} · ${x.statut_nom}`)))))
          : h('p', { class: 'vide' }, 'Aucun contenu en attente à placer.'),
        cr.plan.manques.length ? h('p', { class: 'alerte-ligne' }, `Il manque ${cr.plan.manques.map((m) => `${m.manque} contenu${m.manque > 1 ? 's' : ''} pour ${m.nom}`).join(', ')} pour tenir ton rythme.`) : null,
        cr.plan.idees.length ? h('p', { class: 'petit' }, `Idées à transformer : ${cr.plan.idees.map((i) => i.titre).join(' · ')}`) : null,
        h('div', { class: 'bas' },
          cr.plan.propositions.length ? h('button', { class: 'bouton plein', type: 'button', onclick: async () => { const r = await faire('/api/croissance/plan', { du: s.du, appliquer: true }, 'Plan appliqué.'); if (r) cr.plan = null; } }, 'Appliquer ce plan') : null,
          cr.plan.manques.length ? h('button', { class: 'bouton', type: 'button', onclick: () => { cr.vue = 'campagnes'; cr.plan = null; recharger(); } }, 'Transformer des idées') : null,
          h('button', { class: 'relire', type: 'button', onclick: () => { cr.plan = null; recharger(); } }, 'Fermer'))) : null;
      const ouvert = cr.ouvert ? tous.find((c) => c.id === cr.ouvert) : null;
      return poser(tete, onglets,
        h('div', { class: 'pile' },
          h('section', { class: 'carte' }, h('div', { class: 'tete' }, h('h2', null, `Semaine du ${jourLisible(s.du)} au ${jourLisible(s.au)}`), nav),
            s.rythme.length ? h('div', { class: 'grille g-3' }, s.rythme.map((r) => h('div', null, h('p', null, h('strong', null, r.nom), ` · ${r.prevus} sur ${r.objectif}`), jauge(r.prevus, r.objectif)))) : h('p', { class: 'petit' }, 'Aucune plateforme choisie : va dans Réglages.'),
            s.conflits.map((c) => h('p', { class: 'alerte-ligne' }, c.texte)),
            h('p', { class: 'petit aide-glisser' }, 'Glisse une carte d\'un jour à l\'autre, ou clique dessus pour l\'ouvrir.')),
          plan, bandeauTravaux, ouvert ? ficheContenu(ouvert) : null,
          colonnes([['À placer', s.a_placer, ''], ...s.jours.map((j) => [nomJour(j.date), j.contenus, j.date])], carteContenu, {
            accepte: () => true,
            deposer: (c, jour) => (jour ? faire('/api/croissance/planifier', { id: c.id, date: jour, heure: c.heure || undefined }, 'Déplacé.') : c.publication ? faire('/api/croissance/retirer', { id: c.publication }, 'Retiré de la semaine.') : null),
          })));
    }

    // --- Idées et campagnes
    if (cr.vue === 'campagnes') {
      const cases = base.formats.map((f) => { const c = h('input', { type: 'checkbox', value: f.id }); c.checked = ['reel', 'carrousel'].includes(f.id); return [f, c]; });
      const choisis = () => cases.filter(([, c]) => c.checked).map(([f]) => f.id);
      const titre = h('input', { class: 'champ', type: 'text', placeholder: 'Ou écris une idée ici', maxlength: '200', 'aria-label': 'Nouvelle idée' });
      const creer = async (corps) => {
        if (!choisis().length) { bulle('Coche au moins un format.', true); return; }
        const r = await faire('/api/croissance/campagne', { ...corps, formats: choisis(), ecrire: true }, 'Campagne créée. Ton assistant écrit les scripts : tu peux fermer la page, il continue.');
        if (r) titre.value = '';
      };
      const ouvert = cr.ouvert ? d.campagnes.flatMap((c) => c.declinaisons).find((x) => x.id === cr.ouvert) : null;
      const commeCarte = (x) => tous.find((c) => c.id === x.id) || { id: x.id, titre: x.titre, format: x.format, format_nom: (base.formats.find((f) => f.id === x.format) || {}).nom || x.format, plateforme: x.plateforme, pole: x.pole, statut: x.statut, statut_nom: (base.statuts.find((s) => s.id === x.statut) || {}).nom || x.statut, campagne: x.campagne, publication: '', date: '', heure: '' };
      return poser(tete, onglets, h('div', { class: 'pile' },
        h('section', { class: 'carte' }, h('h2', null, 'Transformer une idée en contenus'),
          h('p', { class: 'petit' }, 'Coche les formats voulus, puis choisis une idée. Chaque format aura son propre script, écrit pour sa plateforme.'),
          h('div', { class: 'bas formats' }, cases.map(([f, c]) => h('label', { class: 'case' }, c, h('span', null, f.nom), f.pole === 'publicite' ? h('span', { class: 'etiquette haute' }, 'Pub') : null))),
          h('div', { class: 'formulaire' }, titre, h('button', { class: 'bouton plein', type: 'button', onclick: () => { if (!titre.value.trim()) { bulle('Écris l\'idée.', true); return; } creer({ titre: titre.value.trim() }); } }, 'Créer la campagne')),
          d.idees.length ? h('ul', { class: 'liste' }, d.idees.slice(0, 30).map((i) => h('li', { class: 'ligne' },
            h('div', { class: 'corps' }, h('div', { class: 'titre' }, i.titre), h('div', { class: 'detail' }, [i.signal > 1 ? `revenue ${i.signal} fois` : '', i.priorite ? `priorité ${i.priorite}` : '', i.projet, i.a_rattacher ? 'pas encore rattachée à une entreprise' : ''].filter(Boolean).join(' · '))),
            h('button', { class: 'bouton', type: 'button', onclick: () => creer({ idee: i.id }) }, 'En faire une campagne'))))
            : h('p', { class: 'vide' }, 'Aucune idée en attente pour cette entreprise. Ajoute-en dans « Idées », ou écris-en une ci-dessus.')),
        bandeauTravaux, ouvert ? ficheContenu(commeCarte(ouvert)) : null,
        h('section', { class: 'carte' }, h('h2', null, 'Les campagnes'),
          d.campagnes.length ? h('div', { class: 'pile' }, d.campagnes.map((c) => h('div', { class: 'campagne' },
            h('div', { class: 'tete' }, h('strong', null, c.titre), h('span', { class: 'petit' }, `${c.idee ? `idée ${c.idee} · ` : ''}créée le ${jourLisible(c.cree)}`),
              c.declinaisons.some((x) => ['script-a-produire', 'a-corriger'].includes(x.statut)) ? h('button', { class: 'relire', type: 'button', onclick: () => faire('/api/croissance/scripts', { campagne: c.id }, 'Ton assistant écrit les scripts manquants.') }, 'Faire écrire les scripts manquants') : null),
            h('div', { class: 'grille g-3' }, c.declinaisons.map((x) => carteContenu(commeCarte(x)))))))
            : h('p', { class: 'vide' }, 'Pas encore de campagne.'))));
    }

    // --- Studio : médias, montage, passages, miniatures, enregistreur
    if (cr.vue === 'studio') {
      const st = cr.studio;
      const s = await appel(`/api/croissance/studio?id=${encodeURIComponent(cr.entreprise)}`);
      if (jeton !== cr.jeton) return undefined;
      const lien = (id) => `/api/croissance/media?entreprise=${encodeURIComponent(cr.entreprise)}&id=${encodeURIComponent(id)}&code=${code}`;
      const mmss = (t) => { const n = Math.max(0, Math.round(Number(t) || 0)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
      const poids = (o) => (o > 1e9 ? `${(o / 1e9).toFixed(1)} Go` : o > 1e6 ? `${Math.round(o / 1e6)} Mo` : `${Math.max(1, Math.round(o / 1e3))} Ko`);
      const NOMS_DROITS = { 'a-moi': 'À moi', licence: 'Sous licence', 'a-verifier': 'Droits à vérifier' };
      const NOMS_ORIGINE = { import: 'Importé', enregistrement: 'Prise', rendu: 'Rendu', miniature: 'Miniature' };
      const media = st.media ? s.medias.find((m) => m.id === st.media) : null;
      const montage = st.montage ? s.montages.find((m) => m.id === st.montage) : null;
      const contenus = d.campagnes.flatMap((c) => c.declinaisons.map((x) => ({ ...x, campagne_titre: c.titre })));
      const arreterFlux = () => { if (st.flux) { st.flux.getTracks().forEach((p) => p.stop()); st.flux = null; } };
      if (!st.enregistreur) arreterFlux();
      // Un travail tourne (transcription, rendu…) : on regarde sans redessiner la page, et on la remet à jour quand il finit.
      const actifs = s.travaux.filter((t) => ['attente', 'en-cours'].includes(t.etat)).length;
      if (actifs) {
        const veiller = () => setTimeout(async () => {
          if (jeton !== cr.jeton || etat.onglet !== 'croissance' || cr.vue !== 'studio') return;
          try { const n = await appel(`/api/croissance/studio?id=${encodeURIComponent(cr.entreprise)}`); if (jeton !== cr.jeton) return; if (n.travaux.filter((t) => ['attente', 'en-cours'].includes(t.etat)).length !== actifs && !st.enregistreur) { recharger(); return; } } catch { /* on réessaie */ }
          veiller();
        }, 4000);
        veiller();
      }
      const resultat = (t) => { const r = t.resultat || {}; return t.type === 'transcription' ? `${r.mots || 0} mots` : t.type === 'rendu' ? `vidéo de ${mmss(r.duree)}` : t.type === 'clips' ? `${r.clips || 0} passage${r.clips > 1 ? 's' : ''} proposé${r.clips > 1 ? 's' : ''}` : t.type === 'consigne' ? (r.resume || (r.change ? 'nouvelle version' : 'rien à changer')) : ''; };
      const travauxStudio = s.travaux.filter((t) => t.type !== 'scripts');
      const bandeau = travauxStudio.length ? h('section', { class: 'carte' }, h('h2', null, 'En cours dans le Studio'), h('ul', { class: 'liste' }, travauxStudio.slice(0, 5).map((t) => h('li', { class: 'ligne' },
        h('div', { class: 'corps' }, h('div', { class: 'titre' }, t.titre || t.type),
          h('div', { class: 'detail' }, t.etat === 'termine' ? `Terminé${resultat(t) ? ` : ${resultat(t)}` : ''}` : t.etat === 'echec' ? `Échec : ${t.erreur}` : t.etat === 'en-cours' ? 'En cours… tu peux fermer la page, ça continue.' : t.erreur ? `Nouvel essai bientôt : ${t.erreur}` : 'En attente')),
        t.etat === 'echec' ? h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/croissance/travail/relancer', { id: t.id }, 'C\'est relancé.') }, 'Réessayer') : null)))) : null;

      const outils = [
        !s.outils.video.pret ? h('p', { class: 'alerte-ligne' }, s.outils.video.aide) : null,
        !s.outils.transcription.pret ? h('div', { class: 'bas reglage-ligne' }, h('span', { class: 'petit' }, s.outils.transcription.aide),
          h('button', { class: 'bouton', type: 'button', onclick: () => { if (window.confirm('Installer la transcription ?\n\nTon ordinateur télécharge le programme officiel whisper.cpp et un modèle de parole (environ 500 Mo, une seule fois). C\'est gratuit, et ensuite rien ne part sur Internet.')) faire('/api/croissance/studio/installer-transcription', {}, 'Installation lancée : quelques minutes.'); } }, 'Installer la transcription')) : null,
      ].filter(Boolean);

      const envoyer = async (fichier, { nom, ext, origine, contenu }) => {
        const q = new URLSearchParams({ entreprise: cr.entreprise, nom, ext, origine }); if (contenu) q.set('contenu', contenu);
        let r;
        try { r = await fetch(`/api/croissance/studio/televerser?${q}`, { method: 'POST', headers: { 'x-brain-code': code, 'content-type': 'application/octet-stream' }, body: fichier }); } catch { throw new Error('L\'envoi a été interrompu.'); }
        if (!r.ok) { let m = 'L\'envoi a échoué.'; try { m = (await r.json()).erreur || m; } catch { /* pas de détail */ } throw new Error(m); }
        return r.json();
      };

      // --- L'enregistreur : caméra ou écran, micro, prompteur, plusieurs prises
      const enregistreur = () => {
        const source = h('select', { class: 'champ mini', 'aria-label': 'Source' }, h('option', { value: 'camera' }, 'Caméra + micro'), h('option', { value: 'ecran' }, 'Écran + micro'));
        const pour = h('select', { class: 'champ mini', 'aria-label': 'Contenu' }, h('option', { value: '' }, 'Sans prompteur'), contenus.filter((x) => x.script).map((x) => h('option', { value: x.id }, `${x.titre} · ${(base.formats.find((f) => f.id === x.format) || {}).nom || x.format}`)));
        pour.value = st.contenu || '';
        const vitesse = h('input', { type: 'range', min: '10', max: '80', value: '30', 'aria-label': 'Vitesse du prompteur' });
        const apercu = h('video', { class: 'lecteur', muted: true, playsinline: true });
        const texte = h('div', { class: 'prompteur-texte' }); const prompteur = h('div', { class: 'prompteur' }, texte);
        const ecrire = () => { const x = contenus.find((c) => c.id === pour.value); texte.textContent = x ? x.script : ''; prompteur.hidden = !x; prompteur.scrollTop = 0; st.contenu = pour.value; };
        pour.addEventListener('change', ecrire); ecrire();
        const etatPrise = h('span', { class: 'petit' }, 'Prêt.');
        const demarrer = h('button', { class: 'bouton plein', type: 'button' }, 'Démarrer la prise');
        const arreter = h('button', { class: 'bouton', type: 'button', disabled: true }, 'Arrêter');
        const prises = h('div', { class: 'pile' });
        let enregistreurMedia = null; let morceaux = []; let defile = null; let debut = 0; let chrono = null; let numero = 0;
        const ouvrir = async () => {
          arreterFlux();
          if (source.value === 'ecran') {
            const ecran = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
            let micro = null; try { micro = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { /* sans micro */ }
            st.flux = new MediaStream([...ecran.getVideoTracks(), ...(micro ? micro.getAudioTracks() : [])]);
          } else st.flux = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: true });
          apercu.srcObject = st.flux; await apercu.play().catch(() => {});
        };
        demarrer.addEventListener('click', async () => {
          try { await ouvrir(); } catch { bulle('Je n\'ai pas accès à la caméra, au micro ou à l\'écran. Autorise-les quand le navigateur le demande.', true); return; }
          const type = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
          if (!type) { bulle('Ce navigateur ne sait pas enregistrer.', true); arreterFlux(); return; }
          morceaux = []; enregistreurMedia = new MediaRecorder(st.flux, { mimeType: type });
          enregistreurMedia.ondataavailable = (e) => { if (e.data && e.data.size) morceaux.push(e.data); };
          enregistreurMedia.onstop = () => {
            clearInterval(defile); clearInterval(chrono); arreterFlux(); apercu.srcObject = null;
            demarrer.disabled = false; arreter.disabled = true; etatPrise.textContent = 'Prise terminée : garde-la ou refais-en une.';
            const blob = new Blob(morceaux, { type }); numero += 1; const n = numero; const adresse = URL.createObjectURL(blob);
            const x = contenus.find((c) => c.id === pour.value);
            const garder = h('button', { class: 'bouton plein', type: 'button' }, 'Garder cette prise');
            const carte = h('div', { class: 'prise' }, h('video', { class: 'lecteur', src: adresse, controls: true, playsinline: true }),
              h('div', { class: 'bas' }, h('span', { class: 'petit' }, `Prise ${n} · ${poids(blob.size)}`), garder,
                h('button', { class: 'relire', type: 'button', onclick: () => { URL.revokeObjectURL(adresse); carte.remove(); } }, 'Jeter')));
            garder.addEventListener('click', async () => {
              garder.disabled = true; garder.textContent = 'Envoi…';
              try { await envoyer(blob, { nom: `Prise ${n}${x ? ` · ${x.titre}` : ''}`, ext: type.includes('mp4') ? '.mp4' : '.webm', origine: 'enregistrement', contenu: x ? x.id : '' }); garder.textContent = 'Gardée ✓'; bulle('Prise rangée dans la médiathèque.'); } catch (e) { garder.disabled = false; garder.textContent = 'Garder cette prise'; bulle(e.message, true); }
            });
            prises.prepend(carte);
          };
          enregistreurMedia.start(1000); debut = Date.now(); demarrer.disabled = true; arreter.disabled = false;
          chrono = setInterval(() => { etatPrise.textContent = `● Enregistrement ${mmss((Date.now() - debut) / 1000)}`; }, 500);
          prompteur.scrollTop = 0; defile = setInterval(() => { prompteur.scrollTop += Number(vitesse.value) / 20; }, 50);
        });
        arreter.addEventListener('click', () => { if (enregistreurMedia && enregistreurMedia.state !== 'inactive') enregistreurMedia.stop(); });
        return h('section', { class: 'carte' },
          h('div', { class: 'tete' }, h('h2', null, 'Enregistrer'), h('button', { class: 'relire', type: 'button', onclick: () => { if (enregistreurMedia && enregistreurMedia.state !== 'inactive') enregistreurMedia.stop(); st.enregistreur = false; recharger(); } }, 'Fermer et voir mes prises')),
          h('p', { class: 'petit' }, 'La vidéo reste sur ton ordinateur. Choisis un contenu pour lire son script pendant la prise.'),
          h('div', { class: 'bas reglage-ligne' }, source, pour, h('label', { class: 'petit' }, 'Vitesse du texte ', vitesse)),
          h('div', { class: 'studio-scene' }, apercu, prompteur),
          h('div', { class: 'bas reglage-ligne' }, demarrer, arreter, etatPrise), prises);
      };

      // --- La fiche d'un média
      const ficheMedia = async (m) => {
        const lecteur = m.type === 'video' ? h('video', { class: 'lecteur', src: lien(m.id), controls: true, playsinline: true, preload: 'metadata' }) : m.type === 'son' ? h('audio', { class: 'lecteur-son', src: lien(m.id), controls: true, preload: 'metadata' }) : h('img', { class: 'lecteur', src: lien(m.id), alt: m.nom });
        const aller = (t) => { if (lecteur.currentTime !== undefined) { lecteur.currentTime = t; lecteur.play().catch(() => {}); } };
        const droits = h('select', { class: 'champ mini', 'aria-label': 'Droits' }, s.droits.map((x) => h('option', { value: x }, NOMS_DROITS[x]))); droits.value = m.droits;
        const personnes = h('input', { type: 'checkbox' }); personnes.checked = Boolean(m.personnes);
        const etiquettes = h('input', { class: 'champ', type: 'text', placeholder: 'Étiquettes, séparées par des virgules', maxlength: '300', value: (m.etiquettes || []).join(', ') });
        const cadre = h('select', { class: 'champ mini', 'aria-label': 'Cadre' }, s.cadres.map((c) => h('option', { value: c.id }, c.nom)));
        const accroche = h('input', { class: 'champ', type: 'text', placeholder: 'Titre d\'accroche affiché au début (facultatif)', maxlength: '120' });
        const texteMini = h('input', { class: 'champ', type: 'text', placeholder: 'Texte de la miniature (6 mots au plus)', maxlength: '80' });
        const modele = h('select', { class: 'champ mini', 'aria-label': 'Modèle' }, s.modeles.map((c) => h('option', { value: c.id }, c.nom)));
        const miniature = (variantes) => faire('/api/croissance/studio/miniature', { id: m.id, t: lecteur.currentTime || 0, texte: texteMini.value, modele: modele.value, variantes }, variantes ? 'Trois miniatures créées : elles sont dans la médiathèque.' : 'Miniature créée : elle est dans la médiathèque.');
        const transcription = m.transcrit ? await appel(`/api/croissance/studio/transcription?id=${encodeURIComponent(cr.entreprise)}&media=${m.id}`).catch(() => ({ phrases: [] })) : { phrases: [] };
        const clips = s.clips.filter((c) => c.media === m.id);
        const parle = ['video', 'son'].includes(m.type);
        return h('section', { class: 'carte' },
          h('div', { class: 'tete' }, h('h2', null, m.nom), h('button', { class: 'relire', type: 'button', onclick: () => { st.media = ''; recharger(); } }, 'Fermer')),
          h('div', { class: 'bas' }, h('span', { class: 'etiquette' }, NOMS_ORIGINE[m.origine] || m.origine), m.duree ? h('span', { class: 'etiquette' }, mmss(m.duree)) : null, m.largeur ? h('span', { class: 'etiquette' }, `${m.largeur} × ${m.hauteur}`) : null, h('span', { class: 'etiquette' }, poids(m.poids)),
            h('span', { class: `etiquette${m.droits === 'a-verifier' ? ' haute' : ''}` }, NOMS_DROITS[m.droits] || m.droits), m.transcrit ? h('span', { class: 'etiquette accent' }, 'Transcrit') : null),
          h('div', { class: 'studio-scene' }, lecteur),
          h('div', { class: 'bas reglage-ligne' }, h('span', { class: 'petit' }, 'Droits :'), droits, h('label', { class: 'case' }, personnes, h('span', null, 'On reconnaît quelqu\'un')), etiquettes,
            h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/croissance/studio/media', { id: m.id, changement: { droits: droits.value, personnes: personnes.checked, etiquettes: etiquettes.value } }, 'Fiche enregistrée.') }, 'Enregistrer')),
          m.type === 'video' ? h('div', { class: 'bloc' }, h('h3', null, 'Monter un court'),
            h('p', { class: 'petit' }, `Les silences sont coupés tout seuls${m.transcrit ? ', les sous-titres sont ajoutés' : ' (transcris d\'abord la vidéo pour avoir les sous-titres)'}. La vidéo d'origine n'est pas modifiée.`),
            h('div', { class: 'formulaire' }, cadre, accroche, h('button', { class: 'bouton plein', type: 'button', onclick: async () => { const r = await faire('/api/croissance/studio/montage', { id: m.id, cadre: cadre.value, accroche: accroche.value, contenu: m.declinaison || '' }); if (r) { st.montage = r.id; st.media = ''; bulle('Montage créé.'); recharger(); } } }, 'Créer le montage'))) : null,
          m.type !== 'son' ? h('div', { class: 'bloc' }, h('h3', null, 'Miniature (1280 × 720)'),
            h('p', { class: 'petit' }, m.type === 'video' ? 'Mets la vidéo en pause sur la bonne image, écris le texte, choisis un modèle.' : 'Écris le texte, choisis un modèle.'),
            h('div', { class: 'formulaire' }, texteMini, modele, h('button', { class: 'bouton', type: 'button', onclick: () => miniature(false) }, 'Créer'), h('button', { class: 'bouton', type: 'button', onclick: () => miniature(true) }, 'Les 3 modèles'))) : null,
          parle ? h('div', { class: 'bloc' }, h('h3', null, 'Ce qui est dit'),
            m.transcrit ? h('div', { class: 'transcription' }, transcription.phrases.map((p, i) => h('div', { class: 'phrase' }, h('button', { class: 'temps', type: 'button', onclick: () => aller(p.de) }, mmss(p.de)), h('span', null, p.texte),
              h('button', { class: 'relire', type: 'button', onclick: () => { const t = window.prompt('Corrige cette phrase :', p.texte); if (t && t.trim() && t.trim() !== p.texte) faire('/api/croissance/studio/phrase', { id: m.id, index: i, texte: t.trim() }, 'Phrase corrigée.'); } }, 'Corriger'))))
              : h('p', { class: 'petit' }, 'Pas encore transcrit.'),
            h('div', { class: 'bas' }, s.outils.transcription.pret ? h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/croissance/studio/transcrire', { id: m.id }, 'Transcription lancée. Tu peux fermer la page : ça continue.') }, m.transcrit ? 'Refaire la transcription' : 'Transcrire') : h('span', { class: 'petit' }, 'Installe la transcription (en haut de la page) pour continuer.'),
              m.transcrit && m.duree >= 60 ? h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/croissance/studio/clips', { id: m.id }, 'Ton assistant lit la vidéo et cherche les meilleurs passages.') }, clips.length ? 'Chercher d\'autres passages' : 'Trouver les passages à extraire') : null)) : null,
          clips.length ? h('div', { class: 'bloc' }, h('h3', null, 'Passages proposés'), h('ul', { class: 'liste' }, clips.map((c) => h('li', { class: 'ligne' },
            h('div', { class: 'corps' }, h('div', { class: 'titre' }, `${c.titre} · ${mmss(c.de)} → ${mmss(c.a)} (${Math.round(c.a - c.de)} s)`), h('div', { class: 'detail' }, [c.accroche ? `« ${c.accroche} »` : '', c.raison].filter(Boolean).join(' — '))),
            h('span', { class: 'etiquette accent', title: 'Note de 0 à 100 donnée par ton assistant' }, `${c.score}/100`),
            h('button', { class: 'relire', type: 'button', onclick: () => aller(c.de) }, 'Voir'),
            c.montage ? h('button', { class: 'bouton', type: 'button', onclick: () => { st.montage = c.montage; st.media = ''; recharger(); } }, 'Ouvrir le montage')
              : h('button', { class: 'bouton', type: 'button', onclick: async () => { const r = await faire('/api/croissance/studio/clip-retenir', { id: c.id }); if (r) { st.montage = r.id; st.media = ''; bulle('Montage créé à partir de ce passage.'); recharger(); } } }, 'En faire un montage'),
            c.montage ? null : h('button', { class: 'relire', type: 'button', onclick: () => faire('/api/croissance/studio/clip-ecarter', { id: c.id }, 'Passage écarté.') }, 'Écarter'))))) : null,
          h('div', { class: 'bas' }, h('button', { class: 'relire', type: 'button', onclick: () => { if (window.confirm(`Archiver « ${m.nom} » ?\n\nIl quitte la médiathèque et son fichier part dans le dossier archives/ du Brain. Rien n'est supprimé.`)) { st.media = ''; faire('/api/croissance/studio/archiver', { id: m.id }, 'Archivé.'); } } }, 'Archiver ce média')));
      };

      // --- La fiche d'un montage
      const ficheMontage = (m) => {
        const source = s.medias.find((x) => x.id === m.media);
        const aJour = Boolean(m.rendu) && m.rendu_version === m.version;
        const lecteur = m.rendu && s.medias.some((x) => x.id === m.rendu) ? h('video', { class: 'lecteur', src: lien(m.rendu), controls: true, playsinline: true, preload: 'metadata' }) : null;
        const cadre = h('select', { class: 'champ mini', 'aria-label': 'Cadre' }, s.cadres.map((c) => h('option', { value: c.id }, c.nom))); cadre.value = m.cadre;
        const accroche = h('input', { class: 'champ', type: 'text', placeholder: 'Titre d\'accroche (facultatif)', maxlength: '120', value: m.accroche || '' });
        const sousTitres = h('input', { type: 'checkbox' }); sousTitres.checked = Boolean(m.sous_titres);
        const son = h('input', { type: 'checkbox' }); son.checked = m.son !== false;
        const consigne = h('input', { class: 'champ', type: 'text', placeholder: 'Ex. : enlève l\'introduction, garde 30 secondes, change l\'accroche', maxlength: '1000' });
        const commentaire = h('input', { class: 'champ', type: 'text', placeholder: 'Un commentaire à cet instant de la vidéo', maxlength: '600' });
        const cible = h('select', { class: 'champ mini', 'aria-label': 'Contenu' }, h('option', { value: '' }, 'Choisir un contenu…'), contenus.filter((x) => !['approuve', 'programme', 'publie', 'analyse', 'annule'].includes(x.statut)).map((x) => h('option', { value: x.id }, `${x.titre} · ${(base.formats.find((f) => f.id === x.format) || {}).nom || x.format}`)));
        cible.value = m.declinaison && [...cible.options].some((o) => o.value === m.declinaison) ? m.declinaison : '';
        const lie = m.declinaison ? contenus.find((x) => x.id === m.declinaison) : null;
        return h('section', { class: 'carte' },
          h('div', { class: 'tete' }, h('h2', null, m.titre), h('button', { class: 'relire', type: 'button', onclick: () => { st.montage = ''; recharger(); } }, 'Fermer')),
          h('div', { class: 'bas' }, h('span', { class: 'etiquette' }, `Version ${m.version}`), h('span', { class: 'etiquette' }, mmss(m.duree)), h('span', { class: 'etiquette' }, `${m.segments.length} passage${m.segments.length > 1 ? 's' : ''}`), source ? h('span', { class: 'etiquette' }, `Source : ${source.nom}`) : null,
            aJour ? h('span', { class: 'etiquette accent' }, 'Rendu à jour') : m.rendu ? h('span', { class: 'etiquette haute' }, `Rendu de la version ${m.rendu_version}`) : h('span', { class: 'etiquette haute' }, 'Pas encore rendu'), lie ? h('span', { class: 'etiquette' }, `Contenu : ${lie.titre}`) : null),
          m.consigne ? h('p', { class: 'petit' }, `Dernier changement : ${m.consigne}`) : null,
          lecteur ? h('div', { class: 'studio-scene' }, lecteur) : h('p', { class: 'vide' }, 'Lance le rendu pour voir la vidéo.'),
          h('div', { class: 'bas' }, h('button', { class: aJour ? 'bouton' : 'bouton plein', type: 'button', disabled: !s.outils.video.pret, onclick: () => faire('/api/croissance/studio/rendre', { id: m.id }, 'Rendu lancé. Tu peux fermer la page : ça continue.') }, aJour ? 'Refaire le rendu' : 'Faire le rendu')),
          h('div', { class: 'bloc' }, h('h3', null, 'Réglages'),
            h('div', { class: 'bas reglage-ligne' }, cadre, h('label', { class: 'case' }, sousTitres, h('span', null, 'Sous-titres')), h('label', { class: 'case' }, son, h('span', null, 'Son'))),
            h('div', { class: 'formulaire' }, accroche, h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/croissance/studio/modifier', { id: m.id, changement: { cadre: cadre.value, accroche: accroche.value, sous_titres: sousTitres.checked, son: son.checked } }, 'Réglages enregistrés : refais le rendu pour les voir.') }, 'Enregistrer'))),
          h('div', { class: 'bloc' }, h('h3', null, 'Demander une retouche'),
            h('div', { class: 'formulaire' }, consigne, h('button', { class: 'bouton', type: 'button', onclick: () => { if (!consigne.value.trim()) { bulle('Dis ce que tu veux changer.', true); return; } faire('/api/croissance/studio/consigne', { id: m.id, texte: consigne.value.trim() }, 'Ton assistant prépare une nouvelle version.'); } }, 'Demander à mon assistant'))),
          h('div', { class: 'bloc' }, h('h3', null, 'Passages gardés'),
            h('ul', { class: 'liste' }, m.segments.map((x, i) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, `${mmss(x.de)} → ${mmss(x.a)}`), h('div', { class: 'detail' }, `${(x.a - x.de).toFixed(1)} s de la vidéo d'origine`)),
              m.segments.length > 1 ? h('button', { class: 'relire', type: 'button', onclick: () => faire('/api/croissance/studio/modifier', { id: m.id, changement: { segments: m.segments.filter((_, j) => j !== i) } }, 'Passage retiré : nouvelle version.') }, 'Retirer') : null)))),
          lecteur ? h('div', { class: 'bloc' }, h('h3', null, 'Relecture'),
            h('div', { class: 'formulaire' }, commentaire, h('button', { class: 'bouton', type: 'button', onclick: () => { if (!commentaire.value.trim()) { bulle('Écris le commentaire.', true); return; } faire('/api/croissance/studio/commenter', { id: m.id, t: lecteur.currentTime || 0, texte: commentaire.value.trim() }, 'Commentaire noté.'); } }, 'Commenter à cet instant')),
            m.commentaires.length ? h('ul', { class: 'liste' }, m.commentaires.map((c) => { const fait = h('input', { type: 'checkbox', 'aria-label': 'Traité' }); fait.checked = Boolean(c.traite); fait.addEventListener('change', () => faire('/api/croissance/studio/commentaire', { id: c.id, traite: fait.checked }));
              return h('li', { class: 'ligne' }, fait, h('button', { class: 'temps', type: 'button', onclick: () => { lecteur.currentTime = c.t; lecteur.play().catch(() => {}); } }, mmss(c.t)), h('div', { class: 'corps' }, h('div', { class: c.traite ? 'titre barre' : 'titre' }, c.texte), h('div', { class: 'detail' }, `version ${c.version}`))); })) : null,
            m.commentaires.some((c) => !c.traite) ? h('div', { class: 'bas' }, h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/croissance/studio/consigne', { id: m.id, texte: `Applique ces remarques de relecture : ${m.commentaires.filter((c) => !c.traite).map((c) => `à ${mmss(c.t)} du montage : ${c.texte}`).join(' ; ')}` }, 'Ton assistant applique tes remarques dans une nouvelle version.') }, 'Faire appliquer mes remarques')) : null) : null,
          h('div', { class: 'bloc' }, h('h3', null, 'Rattacher à un contenu de la semaine'),
            h('p', { class: 'petit' }, 'Le contenu passera « À relire » : c\'est toi qui l\'approuves, sur la vidéo que tu as vue.'),
            h('div', { class: 'formulaire' }, cible, h('button', { class: 'bouton', type: 'button', disabled: !aJour, onclick: async () => { if (!cible.value) { bulle('Choisis un contenu.', true); return; } const r = await faire('/api/croissance/studio/attacher', { id: m.id, contenu: cible.value }); if (r) bulle(r.message); } }, 'Rattacher'),
              lie ? h('button', { class: 'bouton', type: 'button', onclick: () => { cr.vue = 'campagnes'; cr.ouvert = lie.id; recharger(); } }, 'Ouvrir le contenu') : null)),
          (m.versions || []).length ? h('div', { class: 'bloc' }, h('h3', null, 'Versions précédentes'), h('ul', { class: 'liste' }, [...m.versions].reverse().map((v) => h('li', { class: 'ligne' },
            h('div', { class: 'corps' }, h('div', { class: 'titre' }, `Version ${v.n}`), h('div', { class: 'detail' }, `${v.segments.length} passage${v.segments.length > 1 ? 's' : ''} · ${jourLisible(String(v.le).slice(0, 10))}`)),
            h('button', { class: 'relire', type: 'button', onclick: () => faire('/api/croissance/studio/revenir', { id: m.id, version: v.n }, `Retour à la version ${v.n}.`) }, 'Revenir à cette version'))))) : null);
      };

      const fichier = h('input', { type: 'file', accept: 'video/*,audio/*,image/*', hidden: true });
      fichier.addEventListener('change', async () => {
        const f = fichier.files[0]; if (!f) return;
        const point = f.name.lastIndexOf('.'); bulle(`Envoi de « ${f.name} »…`);
        try { const m = await envoyer(f, { nom: point > 0 ? f.name.slice(0, point) : f.name, ext: point > 0 ? f.name.slice(point).toLowerCase() : '', origine: 'import' }); st.media = m.id; bulle('Ajouté à la médiathèque. Vérifie ses droits.'); recharger(); } catch (e) { bulle(e.message, true); }
      });
      const filtres = [['', 'Tout'], ['video', 'Vidéos'], ['image', 'Images'], ['son', 'Sons']];
      const visibles = s.medias.filter((m) => !st.filtre || m.type === st.filtre);
      const carteMedia = (m) => h('article', { class: `fiche contenu${st.media === m.id ? ' ouvert' : ''}`, tabindex: '0', role: 'button', onclick: () => { st.media = st.media === m.id ? '' : m.id; st.montage = ''; recharger(); }, onkeydown: (e) => { if (e.key === 'Enter') { st.media = m.id; st.montage = ''; recharger(); } } },
        m.type === 'image' ? h('img', { class: 'vignette', src: lien(m.id), alt: '', loading: 'lazy' }) : null,
        h('div', { class: 'titre' }, m.nom),
        h('div', { class: 'bas' }, h('span', { class: 'etiquette' }, NOMS_ORIGINE[m.origine] || m.origine), m.duree ? h('span', { class: 'etiquette' }, mmss(m.duree)) : null, m.orientation ? h('span', { class: 'etiquette' }, m.orientation) : null, m.transcrit ? h('span', { class: 'etiquette accent' }, 'Transcrit') : null, m.droits === 'a-verifier' ? h('span', { class: 'etiquette haute' }, 'Droits à vérifier') : null));
      const carteMontage = (m) => h('article', { class: `fiche contenu${st.montage === m.id ? ' ouvert' : ''}`, tabindex: '0', role: 'button', onclick: () => { st.montage = st.montage === m.id ? '' : m.id; st.media = ''; recharger(); }, onkeydown: (e) => { if (e.key === 'Enter') { st.montage = m.id; st.media = ''; recharger(); } } },
        h('div', { class: 'titre' }, m.titre),
        h('div', { class: 'bas' }, h('span', { class: 'etiquette' }, `v${m.version}`), h('span', { class: 'etiquette' }, mmss(m.duree)), m.rendu && m.rendu_version === m.version ? h('span', { class: 'etiquette accent' }, 'Rendu') : h('span', { class: 'etiquette haute' }, 'À rendre'), m.declinaison ? h('span', { class: 'etiquette' }, 'Rattaché') : null));
      const couleur = h('input', { type: 'color', value: s.couleur, 'aria-label': 'Couleur des titres' });
      couleur.addEventListener('change', () => faire('/api/croissance/studio/couleur', { couleur: couleur.value }, 'Couleur enregistrée.'));

      return poser(tete, onglets, h('div', { class: 'pile' },
        outils.length ? h('section', { class: 'carte' }, h('h2', null, 'À installer'), outils) : null,
        bandeau,
        st.enregistreur ? enregistreur() : null,
        media ? await ficheMedia(media) : null,
        montage ? ficheMontage(montage) : null,
        s.montages.length ? h('section', { class: 'carte' }, h('h2', null, 'Mes montages'), h('div', { class: 'grille g-3' }, s.montages.map(carteMontage))) : null,
        h('section', { class: 'carte' },
          h('div', { class: 'tete' }, h('h2', null, 'Médiathèque'), h('div', { class: 'bas' }, fichier,
            h('button', { class: 'bouton plein', type: 'button', onclick: () => fichier.click() }, 'Importer un fichier'),
            st.enregistreur ? null : h('button', { class: 'bouton', type: 'button', onclick: () => { st.enregistreur = true; st.media = ''; st.montage = ''; recharger(); } }, 'Enregistrer une vidéo'))),
          h('div', { class: 'sous-onglets', role: 'group', 'aria-label': 'Filtre' }, filtres.map(([id, nom]) => h('button', { type: 'button', 'aria-pressed': String((st.filtre || '') === id), onclick: () => { st.filtre = id; recharger(); } }, nom))),
          visibles.length ? h('div', { class: 'grille g-3' }, visibles.map(carteMedia)) : h('p', { class: 'vide' }, 'Rien ici pour l\'instant. Importe une vidéo ou enregistre-toi : tout reste sur ton ordinateur.'),
          h('p', { class: 'petit' }, 'Les vidéos sont trop lourdes pour la sauvegarde GitHub : elles sont couvertes par ta sauvegarde chiffrée.')),
        h('section', { class: 'carte' }, h('h2', null, 'Couleur des titres'), h('div', { class: 'bas reglage-ligne' }, couleur, h('span', { class: 'petit' }, 'Utilisée pour le titre d\'accroche et les miniatures de cette entreprise.'))),
        s.outils.atelier.present ? h('p', { class: 'petit' }, s.outils.atelier.aide) : null));
    }

    // --- Marque
    // --- Publier : les comptes reliés à cette entreprise, et ce que donnent les contenus publiés.
    if (cr.vue === 'publier') {
      const carteCompte = (p) => {
        const compte = org.comptes.find((k) => k.plateforme === p.id);
        if (!p.pret) return h('article', { class: 'carte' }, h('div', { class: 'tete' }, h('h2', null, p.nom), h('span', { class: 'etiquette' }, 'Pas encore')), h('p', { class: 'petit' }, 'La publication automatique n\'est pas encore faite pour ce réseau. Tes contenus s\'y publient à la main.'));
        const champ = h('input', { class: 'champ', type: 'password', autocomplete: 'off', spellcheck: 'false', placeholder: 'Colle ici le jeton d\'accès', 'aria-label': `Jeton d'accès ${p.nom}` });
        const relier = h('div', { class: 'formulaire' }, champ, h('button', { class: 'bouton plein', type: 'button', onclick: async () => { const jeton = champ.value.trim(); champ.value = ''; if (!jeton) { bulle('Colle d\'abord le jeton.', true); return; } await faire('/api/croissance/compte/relier', { plateforme: p.id, jeton }, 'Compte relié.'); } }, compte ? 'Relier de nouveau' : 'Relier'));
        const guide = h('details', { class: 'guide' }, h('summary', null, 'Comment obtenir le jeton (5 étapes, gratuit)'), h('ol', null, p.etapes.map((e) => h('li', null, e))));
        if (compte && !compte.etat.startsWith('a-')) guide.open = false; else guide.open = true;
        return h('article', { class: 'carte' },
          h('div', { class: 'tete' }, h('h2', null, p.nom), compte ? h('span', { class: `etiquette ${compte.etat === 'relie' ? 'ok' : 'retard'}` }, compte.etat === 'relie' ? 'Relié' : 'À relier de nouveau') : h('span', { class: 'etiquette' }, 'Non relié')),
          compte ? h('p', null, h('strong', null, `@${compte.compte}`), Number.isFinite(compte.abonnes) ? ` · ${nombre(compte.abonnes)} abonnés` : '') : h('p', { class: 'petit' }, 'Relie le compte de cette entreprise pour programmer ses reels et suivre leurs résultats.'),
          compte && compte.souci ? h('p', { class: 'alerte-ligne' }, compte.souci) : null,
          compte && compte.expire ? h('p', { class: 'petit' }, `Accès valable jusqu'au ${new Date(compte.expire).toLocaleDateString('fr-FR')} ; Brain OS le prolonge tout seul.`) : null,
          h('p', { class: 'petit' }, `Publié tout seul : ${(p.capacites.publier || []).join(', ')}. À la main pour l'instant : ${(p.capacites.a_la_main || []).join(', ')}.`),
          guide, (!compte || compte.etat !== 'relie') ? relier : h('details', { class: 'guide' }, h('summary', null, 'Changer de jeton'), relier),
          h('p', { class: 'petit' }, 'Le jeton reste dans le dossier privé de cet ordinateur, hors du Brain. Il n\'est jamais réaffiché.'),
          compte ? h('div', { class: 'bas' }, h('button', { class: 'relire', type: 'button', onclick: () => { if (window.confirm(`Retirer le compte @${compte.compte} de cette entreprise ? Ses publications programmées ne partiront plus.`)) faire('/api/croissance/compte/retirer', { plateforme: p.id }, 'Compte retiré.'); } }, 'Retirer ce compte')) : null);
      };
      const b = org.bilan;
      const val = (v) => (Number.isFinite(v) ? nombre(v) : '—');
      const tuile = (nom, v) => h('div', { class: 'tuile' }, h('strong', null, val(v)), h('span', null, nom));
      const audience = Object.values(b.audience);
      const resultats = h('section', { class: 'carte' },
        h('div', { class: 'tete' }, h('h2', null, 'Résultats'), org.comptes.length ? h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/croissance/mesures', {}, 'Je relève les chiffres : reviens dans une minute.') }, 'Relever maintenant') : null),
        !b.contenus.length ? h('p', { class: 'vide' }, 'Aucun contenu publié depuis Brain OS pour l\'instant. Les chiffres apparaîtront ici, relevés une fois par jour.') : h('div', null,
          h('div', { class: 'tuiles' }, tuile('vues', b.totaux.vues), tuile('comptes touchés', b.totaux.comptes_touches), tuile('enregistrements', b.totaux.enregistrements), tuile('partages', b.totaux.partages)),
          audience.length ? h('p', { class: 'petit' }, audience.map((a) => `@${a.compte} : ${val(a.abonnes)} abonnés${a.evolution !== null ? ` (${a.evolution >= 0 ? '+' : ''}${nombre(a.evolution)} depuis le ${a.depuis})` : ''}`).join(' · ')) : null,
          h('div', { class: 'tableau-zone' }, h('table', { class: 'tableau' },
            h('thead', null, h('tr', null, ['Contenu', 'Publié le', 'Vues', 'Touchés', 'Enregistrés', 'Partages', 'Par rapport à d\'habitude'].map((t) => h('th', null, t)))),
            h('tbody', null, b.contenus.map((x) => h('tr', null,
              h('td', null, x.lien ? h('a', { href: x.lien, target: '_blank', rel: 'noopener noreferrer' }, x.titre) : x.titre),
              h('td', null, x.publie_le ? new Date(x.publie_le).toLocaleDateString('fr-FR') : ''),
              ...['vues', 'comptes_touches', 'enregistrements', 'partages'].map((k) => h('td', { class: 'nombre' }, x.valeurs ? val(x.valeurs[k]) : '—')),
              h('td', { class: 'nombre' }, x.ecart !== null ? `× ${String(x.ecart).replace('.', ',')}` : '—')))))),
          h('p', { class: 'petit' }, b.fiable ? `« Par rapport à d'habitude » compare les vues à ta médiane (${val(b.mediane_vues)} vues sur ${b.echantillon} contenus).` : `La comparaison « par rapport à d'habitude » s'affichera à partir de 5 contenus mesurés (${b.echantillon} pour l'instant) : avant, elle ne voudrait rien dire.`)));
      return poser(tete, onglets, bandeauTravaux, h('div', { class: 'grille g-3' }, org.plateformes.map(carteCompte)), resultats);
    }

    // --- Démarrer : ce que cet ordinateur sait faire, qui publie, et la prochaine étape pour cette entreprise.
    if (cr.vue === 'demarrer') {
      const dm = await appel(`/api/croissance/demarrage?id=${encodeURIComponent(cr.entreprise)}`);
      if (jeton !== cr.jeton) return undefined;
      const p = dm.entreprises[0]; const o = dm.ordinateur; const pb = dm.publication;
      const aller = (vue) => { cr.vue = vue; recharger(); };
      const marque = { fait: ['Fait', 'ok'], 'a-faire': ['À faire', 'retard'], facultatif: ['Facultatif', ''] };
      const carteParcours = h('section', { class: 'carte' },
        h('div', { class: 'tete' }, h('h2', null, 'Ton parcours'), h('span', { class: `etiquette ${p.termine ? 'ok' : ''}` }, `${p.faites} étape${p.faites > 1 ? 's' : ''} sur ${p.total}`)),
        jauge(p.faites, p.total),
        p.suivante ? h('p', null, h('strong', null, 'La prochaine étape : '), `${p.suivante.titre}. `, h('span', { class: 'petit' }, p.suivante.aide)) : h('p', null, 'Tout l\u2019essentiel est en place.'),
        p.suivante ? h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'button', onclick: () => aller(p.suivante.ou) }, 'J\u2019y vais')) : null,
        h('ul', { class: 'liste' }, p.etapes.map((e) => h('li', { class: 'ligne' },
          h('div', { class: 'corps' }, h('div', { class: 'titre' }, e.titre, ' ', h('span', { class: `etiquette ${marque[e.etat][1]}` }, marque[e.etat][0])), h('div', { class: 'detail' }, e.etat === 'fait' ? (e.detail || 'C\u2019est en place.') : `${e.aide}${e.detail ? ` (${e.detail})` : ''}`)),
          e.etat === 'fait' ? null : h('button', { class: 'relire', type: 'button', onclick: () => aller(e.ou) }, 'Ouvrir')))));
      const dec = (n) => String(n).replace('.', ',');
      const carteOrdinateur = h('section', { class: 'carte' },
        h('div', { class: 'tete' }, h('h2', null, 'Cet ordinateur'), h('span', { class: 'etiquette' }, o.profil_nom)),
        h('p', { class: 'petit' }, `${o.systeme} · ${dec(o.memoire_go)} Go de mémoire · ${o.coeurs} cœurs${o.disque_libre_go === null ? '' : ` · ${dec(o.disque_libre_go)} Go libres`} · Node ${o.node}`),
        h('ul', { class: 'liste' }, o.possible.map((x) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, x.quoi, ' ', h('span', { class: `etiquette ${x.pret ? 'ok' : 'retard'}` }, x.pret ? 'Possible' : `Il manque ${x.manque}`)), x.note ? h('div', { class: 'detail' }, x.note) : null)))),
        o.conseils.length ? h('div', { class: 'pile' }, o.conseils.map((c) => h('p', { class: 'alerte-ligne' }, c))) : null);
      const choixMode = h('select', { class: 'champ', 'aria-label': 'Qui publie' }, Object.entries(pb.modes).map(([id, nom]) => h('option', { value: id }, nom))); choixMode.value = pb.mode;
      const cartePublication = h('section', { class: 'carte' },
        h('div', { class: 'tete' }, h('h2', null, 'Qui publie à l\u2019heure dite'), h('span', { class: `etiquette ${pb.publie ? 'ok' : ''}` }, pb.publie ? 'Cette machine publie' : 'Cette machine ne publie pas')),
        h('p', null, pb.explication),
        h('div', { class: 'formulaire large' }, choixMode, h('button', { class: 'bouton', type: 'button', onclick: () => { if (choixMode.value === pb.mode) return; if (choixMode.value === 'hybride' && !window.confirm('En mode hybride, cet ordinateur ne publiera plus : seul ton serveur le fera. Si tu n\u2019as pas de serveur prêt, rien ne partira. Continuer ?')) { choixMode.value = pb.mode; return; } faire('/api/croissance/mode', { mode: choixMode.value }, 'C\u2019est noté.'); } }, 'Enregistrer')),
        h('p', { class: 'petit' }, 'Le mode hybride demande le pack « 24 h sur 24 » : un serveur à toi, sur lequel tu lances une fois « brain croissance poste serveur » et où tu relies aussi tes comptes. Une seule machine publie, pour qu\u2019un contenu ne parte jamais deux fois.'));
      const carteSavoir = h('section', { class: 'carte' }, h('h2', null, 'Ce qui est à toi'), h('ul', null, dm.a_savoir.map((t) => h('li', null, t))));
      return poser(tete, onglets, carteParcours, carteOrdinateur, cartePublication, carteSavoir);
    }

    // --- Ce qui marche : des constats comptés sur les contenus publiés, avec leur fiabilité, leurs preuves, et « observé » séparé de « supposé ».
    if (cr.vue === 'marche') {
      const an = await appel(`/api/croissance/intelligence?id=${encodeURIComponent(cr.entreprise)}`);
      if (jeton !== cr.jeton) return undefined;
      const couleur = { forte: 'ok', moyenne: 'ok', faible: '', insuffisante: 'retard' };
      const badge = (f) => h('span', { class: `etiquette ${couleur[f] || ''}` }, an.fiabilites[f]);
      const un = (r) => String(Math.round(r * 10) / 10).replace('.', ',');
      const foisTxt = (r) => (r >= 1 ? `${un(r)} fois plus` : `${un(1 / r)} fois moins`);
      const carteTete = h('section', { class: 'carte' },
        h('div', { class: 'tete' }, h('h2', null, 'Sur quoi repose cette page'), badge(an.fiabilite)),
        h('div', { class: 'tuiles' },
          h('div', { class: 'tuile' }, h('strong', null, nombre(an.echantillon)), h('span', null, `contenu${an.echantillon > 1 ? 's' : ''} publié${an.echantillon > 1 ? 's' : ''} et mesuré${an.echantillon > 1 ? 's' : ''}${an.sans_mesure ? ` · ${an.sans_mesure} sans mesure` : ''}`)),
          h('div', { class: 'tuile' }, h('strong', null, an.mediane_vues === null ? '—' : nombre(Math.round(an.mediane_vues))), h('span', null, 'vues pour ton contenu du milieu')),
          h('div', { class: 'tuile' }, h('strong', null, nombre(an.recommandations.length)), h('span', null, `recommandation${an.recommandations.length > 1 ? 's' : ''}${an.ecartees ? ` · ${an.ecartees} écartée${an.ecartees > 1 ? 's' : ''}` : ''}`))),
        an.message ? h('p', { class: 'alerte-ligne' }, an.message) : null,
        h('p', { class: 'petit' }, `Tout est compté à partir de tes propres contenus, rien n'est deviné. « Observé » : ce que disent les chiffres. « Supposé » : l'explication probable, à vérifier. Une piste repose sur 3 ou 4 contenus ; à partir de 5 c'est assez fiable, à partir de 10 c'est fiable.`),
        h('details', { class: 'guide' }, h('summary', null, 'Ce que cette page ne sait pas faire'), h('ul', null, an.limites.map((l) => h('li', null, l)))));
      // Les recommandations
      const carteRecos = h('section', { class: 'carte' }, h('h2', null, 'Recommandations'),
        an.recommandations.length ? h('ul', { class: 'liste' }, an.recommandations.map((r) => h('li', { class: 'ligne' },
          h('div', { class: 'corps' },
            h('div', { class: 'titre' }, r.titre, ' ', h('span', { class: `etiquette ${couleur[r.fiabilite] || ''}` }, r.fiabilite_nom), r.etat === 'suivie' ? h('span', { class: 'etiquette ok' }, 'Gardée') : null),
            h('div', { class: 'detail' }, h('strong', null, 'Observé : '), r.observe),
            r.suppose ? h('div', { class: 'detail' }, h('strong', null, 'Supposé : '), r.suppose) : null,
            h('div', { class: 'petit' }, `Repose sur : ${r.donnees.slice(0, 4).map((d) => `« ${d.titre} »${Number.isFinite(d.vues) ? ` (${nombre(d.vues)} vues)` : ''}`).join(', ')}${r.donnees.length > 4 ? ` et ${r.donnees.length - 4} autre${r.donnees.length > 5 ? 's' : ''}` : ''}.`)),
          r.etat === 'suivie' ? null : h('button', { class: 'bouton plein', type: 'button', onclick: async () => { try { const x = await appel('/api/croissance/intelligence/suivre', { entreprise: cr.entreprise, cle: r.cle }); bulle(x.message); await recharger(); } catch (e) { bulle(e.message, true); } } }, r.action ? r.action.libelle : 'Je la garde'),
          h('button', { class: 'relire', type: 'button', onclick: () => faire('/api/croissance/intelligence/ecarter', { cle: r.cle }, 'Recommandation écartée.') }, 'Écarter'))))
          : h('p', { class: 'vide' }, an.echantillon < an.seuils.minimum ? 'Pas encore assez de contenus mesurés pour recommander quoi que ce soit.' : 'Rien ne se détache nettement pour l’instant : aucune recommandation, plutôt qu’une recommandation inventée.'));
      // Les comparaisons, dimension par dimension
      const utiles = an.dimensions.filter((d) => d.lignes.length > 1);
      const carteDimensions = utiles.length ? h('section', { class: 'carte' }, h('h2', null, 'Les comparaisons'),
        h('p', { class: 'petit' }, 'Chaque ligne est comparée à tous les autres contenus. Sans au moins 3 contenus de chaque côté, la comparaison n’est pas faite.'),
        utiles.map((d) => h('div', { class: 'tableau-zone' }, h('table', { class: 'tableau' },
          h('thead', null, h('tr', null, [d.nom, 'Contenus', 'Vues au milieu', 'Par rapport au reste', 'Fiabilité'].map((t) => h('th', null, t)))),
          h('tbody', null, d.lignes.map((l) => h('tr', null, h('td', null, l.valeur_nom), h('td', { class: 'nombre' }, nombre(l.n)), h('td', { class: 'nombre' }, l.mediane === null ? '—' : nombre(Math.round(l.mediane))),
            h('td', { class: 'nombre' }, l.rapport === null ? '—' : l.sens === 'pareil' ? `${foisTxt(l.rapport)} · pas de différence nette` : foisTxt(l.rapport)), h('td', null, badge(l.fiabilite))))))))) : null;
      // Les essais A/B
      const choix = () => h('select', { class: 'champ' }, an.choix.map((c) => h('option', { value: c.id }, `${c.titre} · ${c.format_nom}`)));
      const eA = choix(); const eB = choix(); eA.setAttribute('aria-label', 'Contenu A'); eB.setAttribute('aria-label', 'Contenu B'); if (an.choix.length > 1) eB.value = an.choix[1].id;
      const eHyp = h('input', { class: 'champ', type: 'text', maxlength: '300', placeholder: 'Ce que tu veux vérifier, en une phrase', 'aria-label': 'Hypothèse' });
      const eVar = h('select', { class: 'champ', 'aria-label': 'Ce qui change' }, Object.entries(an.variables).map(([id, nom]) => h('option', { value: id }, `Ce qui change : ${nom.toLowerCase()}`)));
      const eInd = h('select', { class: 'champ', 'aria-label': 'Chiffre qui départage' }, Object.entries(an.indicateurs).map(([id, nom]) => h('option', { value: id }, `Départagé par : ${nom.toLowerCase()}`)));
      const eJours = h('input', { class: 'champ mini', type: 'text', inputmode: 'numeric', 'aria-label': 'Durée en jours' }); eJours.value = '7';
      const etats = { conclu: ['Terminé', 'ok'], 'en-cours': ['En cours', ''], attente: ['En attente de publication', ''], 'sans-mesure': ['Sans mesure', 'retard'], abandonne: ['Arrêté', ''] };
      const carteEssais = h('section', { class: 'carte' }, h('h2', null, 'Essais A/B'),
        h('p', { class: 'petit' }, 'Deux contenus qui ne diffèrent que par une chose. Chacun est mesuré le même nombre de jours après sa publication, et un écart de moins de 20 % ne compte pas.'),
        an.choix.length < 2 ? h('p', { class: 'vide' }, 'Il faut au moins deux contenus pour lancer un essai.') : h('div', { class: 'formulaire large' }, eHyp, eA, eB, eVar, eInd, eJours, h('span', { class: 'petit' }, 'jours'),
          h('button', { class: 'bouton plein', type: 'button', onclick: () => faire('/api/croissance/intelligence/essai', { hypothese: eHyp.value, a: eA.value, b: eB.value, variable: eVar.value, indicateur: eInd.value, jours: eJours.value }, 'Essai créé.') }, 'Créer l’essai')),
        an.essais.length ? h('ul', { class: 'liste' }, an.essais.map((e) => { const et = etats[e.resultat.etat] || [e.resultat.etat, '']; return h('li', { class: 'ligne' },
          h('div', { class: 'corps' }, h('div', { class: 'titre' }, e.hypothese, ' ', h('span', { class: `etiquette ${et[1]}` }, et[0])),
            h('div', { class: 'petit' }, `A : « ${e.a_titre} » · B : « ${e.b_titre} » · ${e.variable_nom.toLowerCase()} · ${e.indicateur_nom.toLowerCase()} à ${e.jours} jours`),
            e.resultat.observe ? h('div', { class: 'detail' }, h('strong', null, 'Observé : '), e.resultat.observe) : null,
            e.resultat.suppose ? h('div', { class: 'detail' }, h('strong', null, 'Supposé : '), e.resultat.suppose) : null),
          ['en-cours', 'attente'].includes(e.resultat.etat) ? h('button', { class: 'relire', type: 'button', onclick: () => faire('/api/croissance/intelligence/essai-arreter', { id: e.id }, 'Essai arrêté.') }, 'Arrêter') : null); })) : null);
      // Les contenus publiés et leur bilan
      const zoneBilan = h('div', null);
      const ouvrirBilan = async (c) => { try { const b = await appel(`/api/croissance/intelligence/contenu?id=${encodeURIComponent(cr.entreprise)}&contenu=${encodeURIComponent(c.declinaison)}`); zoneBilan.replaceChildren(h('div', { class: 'guide' }, h('strong', null, `Bilan de « ${b.titre} »`), h('ul', null, b.points.map((p) => h('li', null, p.observe, p.suppose ? h('span', { class: 'petit' }, ` Supposé : ${p.suppose}`) : null))), b.accroche ? h('p', { class: 'petit' }, `Accroche : « ${b.accroche} »`) : null)); zoneBilan.scrollIntoView({ block: 'nearest' }); } catch (e) { bulle(e.message, true); } };
      const nChoix = choix(); nChoix.setAttribute('aria-label', 'Contenu publié à la main');
      const nDate = h('input', { class: 'champ mini', type: 'date', 'aria-label': 'Jour de publication' });
      const chiffre = (nom) => h('input', { class: 'champ mini', type: 'text', inputmode: 'numeric', placeholder: nom, 'aria-label': nom });
      const nVues = chiffre('Vues'); const nEnr = chiffre('Enregistrements'); const nPart = chiffre('Partages');
      const carteContenus = h('section', { class: 'carte' }, h('h2', null, 'Tes contenus publiés'),
        an.contenus.length ? h('ul', { class: 'liste' }, an.contenus.map((c) => h('li', { class: 'ligne' },
          h('div', { class: 'corps' }, h('div', { class: 'titre' }, c.titre), h('div', { class: 'detail' }, `${c.format_nom} · publié le ${new Date(c.publie_le).toLocaleDateString('fr-FR')}${c.a_la_main ? ' · noté à la main' : ''} · ${c.vues === null ? 'pas encore mesuré' : `${nombre(c.vues)} vues`}${c.ecart !== null ? ` · ${un(c.ecart)} fois ton contenu du milieu` : ''}`)),
          h('button', { class: 'relire', type: 'button', onclick: () => ouvrirBilan(c) }, 'Bilan')))) : h('p', { class: 'vide' }, 'Aucun contenu publié pour l’instant.'),
        zoneBilan,
        h('details', { class: 'guide' }, h('summary', null, 'Noter les chiffres d’un contenu publié à la main'),
          h('p', { class: 'petit' }, 'Pour un carrousel, un TikTok, un post : tout ce que Brain OS ne publie pas lui-même. Le jour de publication se donne la première fois ; ensuite, seulement les chiffres du jour.'),
          an.choix.length ? h('div', { class: 'formulaire large' }, nChoix, nDate, nVues, nEnr, nPart, h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/croissance/intelligence/resultat', { id: nChoix.value, date: nDate.value, vues: nVues.value, enregistrements: nEnr.value, partages: nPart.value }, 'Chiffres notés.') }, 'Noter')) : h('p', { class: 'vide' }, 'Crée d’abord un contenu dans « Idées et campagnes ».')));
      return poser(tete, onglets, carteTete, carteRecos, carteDimensions, carteEssais, carteContenus);
    }

    // --- Publicité : le compte Meta Ads de cette entreprise, ses garde-fous, ses campagnes. Lecture seule par défaut.
    if (cr.vue === 'publicite') {
      const pu = await appel(`/api/croissance/publicite?id=${encodeURIComponent(cr.entreprise)}`);
      if (jeton !== cr.jeton) return undefined;
      const g = pu.garde; const devise = (pu.compte && pu.compte.devise) || '';
      let monnaie = null; try { if (devise) monnaie = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: devise }); } catch { monnaie = null; }
      const argent = (n) => (Number.isFinite(n) ? (monnaie ? monnaie.format(n) : `${nombre(n)} ${devise}`) : '—');
      const val = (n) => (Number.isFinite(n) ? nombre(n) : '—');
      // Le compte
      const champJeton = h('input', { class: 'champ', type: 'password', autocomplete: 'off', spellcheck: 'false', placeholder: 'Colle ici le jeton Meta', 'aria-label': 'Jeton Meta Ads' });
      const champCompte = h('input', { class: 'champ', type: 'text', inputmode: 'numeric', placeholder: 'Numéro du compte publicitaire', 'aria-label': 'Numéro du compte publicitaire', maxlength: '24' });
      if (pu.compte) champCompte.value = pu.compte.identifiant.replace('act_', '');
      const relier = h('div', { class: 'formulaire large' }, champCompte, champJeton, h('button', { class: 'bouton plein', type: 'button', onclick: async () => { const j = champJeton.value.trim(); champJeton.value = ''; if (!j || !champCompte.value.trim()) { bulle('Donne le numéro du compte et le jeton.', true); return; } await faire('/api/croissance/pub/relier', { jeton: j, compte: champCompte.value.trim() }, 'Compte publicitaire relié, en lecture seule.'); } }, pu.compte ? 'Relier de nouveau' : 'Relier'));
      const guide = h('details', { class: 'guide' }, h('summary', null, 'Comment obtenir le jeton et le numéro'), h('ol', null, pu.etapes.map((e) => h('li', null, e))));
      guide.open = !pu.compte;
      const carteCompte = h('section', { class: 'carte' },
        h('div', { class: 'tete' }, h('h2', null, 'Compte publicitaire Meta'), pu.compte ? h('span', { class: `etiquette ${pu.compte.etat === 'relie' ? 'ok' : 'retard'}` }, pu.compte.etat === 'relie' ? 'Relié' : 'À relier de nouveau') : h('span', { class: 'etiquette' }, 'Non relié')),
        pu.compte ? h('p', null, h('strong', null, pu.compte.nom), ` · ${pu.compte.identifiant} · ${pu.compte.devise}${pu.compte.actif ? '' : ' · compte non actif chez Meta'}`) : h('p', { class: 'petit' }, 'Relie le compte publicitaire de cette entreprise pour voir ses campagnes ici. Brain OS commence en lecture seule : il ne touche à rien tant que tu n\'as pas changé le niveau d\'autonomie.'),
        pu.compte && pu.compte.souci ? h('p', { class: 'alerte-ligne' }, pu.compte.souci) : null,
        guide, pu.compte && pu.compte.etat === 'relie' ? h('details', { class: 'guide' }, h('summary', null, 'Changer de jeton'), relier) : relier,
        h('p', { class: 'petit' }, 'Le jeton reste dans le dossier privé de cet ordinateur, hors du Brain. Il n\'est jamais réaffiché.'),
        pu.compte ? h('div', { class: 'bas' }, h('button', { class: 'relire', type: 'button', onclick: () => { if (window.confirm('Retirer ce compte publicitaire de Brain OS ? Tes campagnes chez Meta ne sont pas touchées.')) faire('/api/croissance/pub/retirer', {}, 'Compte publicitaire retiré.'); } }, 'Retirer ce compte')) : null);
      // L'arrêt d'urgence
      const carteArret = h('section', { class: `carte${g.arret_urgence ? ' alerte-carte' : ''}` },
        h('div', { class: 'tete' }, h('h2', null, 'Arrêt d\'urgence'), g.arret_urgence ? h('span', { class: 'etiquette retard' }, 'Actif') : null),
        g.arret_urgence
          ? h('div', null, h('p', null, 'Toutes les modifications depuis Brain OS sont bloquées. Tes campagnes actives ont été mises en pause.'), h('div', { class: 'bas' }, h('button', { class: 'bouton', type: 'button', onclick: () => { if (window.confirm('Lever l\'arrêt d\'urgence ? Rien n\'est relancé : tes campagnes restent en pause.')) faire('/api/croissance/pub/lever', {}, 'Arrêt levé. Tes campagnes restent en pause.'); } }, 'Lever l\'arrêt')))
          : h('div', null, h('p', { class: 'petit' }, 'Un clic met en pause toutes les campagnes actives de ce compte et bloque toute modification depuis Brain OS.'), h('div', { class: 'bas' }, h('button', { class: 'bouton danger', type: 'button', onclick: async () => { if (!window.confirm('Mettre en pause TOUTES les campagnes actives de ce compte, maintenant ?')) return; try { const r = await appel('/api/croissance/pub/arret', { entreprise: cr.entreprise }); bulle(r.message, r.echecs.length > 0); await recharger(); } catch (e) { bulle(e.message, true); } } }, 'Tout mettre en pause'))));
      // Les garde-fous
      const niveau = h('select', { class: 'champ', 'aria-label': 'Niveau d\'autonomie' }, Object.entries(pu.niveaux).map(([id, nom]) => h('option', { value: id }, `${id} · ${nom}`))); niveau.value = String(g.niveau);
      const montant = (nom, v) => { const c = h('input', { class: 'champ mini', type: 'text', inputmode: 'decimal', 'aria-label': nom }); c.value = v ? String(v).replace('.', ',') : ''; return c; };
      const pJour = montant('Plafond par jour', g.plafond_jour); const pMois = montant('Plafond par mois', g.plafond_mois); const pCamp = montant('Plafond par campagne', g.plafond_campagne); const pVar = montant('Hausse maximale', g.variation_max_pct);
      const cases = Object.entries(pu.actions).map(([id, nom]) => { const c = h('input', { type: 'checkbox' }); c.checked = g.actions_auto.includes(id); return [id, c, h('label', { class: 'case' }, c, ` ${nom}`)]; });
      const carteGarde = h('section', { class: 'carte' }, h('h2', null, 'Garde-fous'),
        h('p', { class: 'petit' }, 'Vérifiés par Brain OS avant chaque modification. Ils ne limitent pas ce que tu fais toi-même dans le Gestionnaire de publicités de Meta.'),
        h('label', { class: 'rubrique' }, h('span', null, 'Ce que Brain OS a le droit de faire'), niveau),
        h('div', { class: 'bas reglage-ligne' }, h('span', { class: 'petit' }, 'Par jour, toutes campagnes'), pJour, h('span', { class: 'petit' }, `${devise} · par campagne et par jour`), pCamp, h('span', { class: 'petit' }, `${devise} · par mois`), pMois, h('span', { class: 'petit' }, `${devise} · hausse d'un budget, au plus`), pVar, h('span', { class: 'petit' }, '% à la fois')),
        h('div', { class: 'pile' }, h('p', { class: 'petit' }, 'Au niveau 3 seulement, ton assistant peut faire seul :'), cases.map((x) => x[2])),
        h('p', { class: 'petit' }, 'Créer une campagne demande toujours ton clic, et elle est créée en pause. Brain OS ne lance jamais une campagne : tu la mets en route toi-même chez Meta.'),
        h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'button', onclick: () => faire('/api/croissance/pub/garde-fous', { changement: { niveau: Number(niveau.value), plafond_jour: pJour.value || '0', plafond_mois: pMois.value || '0', plafond_campagne: pCamp.value || '0', variation_max_pct: pVar.value, actions_auto: cases.filter((x) => x[1].checked).map((x) => x[0]) } }, 'Garde-fous enregistrés.') }, 'Enregistrer')));
      if (!pu.compte) return poser(tete, onglets, carteCompte, carteGarde);
      // Ce que l'assistant propose
      const attente = pu.propositions.filter((p) => p.etat === 'a-approuver');
      const cartePropositions = attente.length ? h('section', { class: 'carte' }, h('h2', null, 'Ton assistant propose'), h('ul', { class: 'liste' }, attente.map((p) => h('li', { class: 'ligne' },
        h('div', { class: 'corps' }, h('div', { class: 'titre' }, p.action === 'pause' ? `Mettre en pause « ${p.campagne_nom || p.campagne} »` : `Passer « ${p.campagne_nom || p.campagne} » à ${argent(p.valeur)} par jour`), p.raison ? h('div', { class: 'detail' }, p.raison) : null, p.erreur ? h('div', { class: 'alerte-ligne' }, p.erreur) : null),
        h('button', { class: 'bouton plein', type: 'button', onclick: () => faire('/api/croissance/pub/approuver', { id: p.id }, 'C\'est fait.') }, 'Approuver'),
        h('button', { class: 'relire', type: 'button', onclick: () => faire('/api/croissance/pub/ecarter', { id: p.id }, 'Proposition écartée.') }, 'Écarter'))))) : null;
      // Les campagnes
      const r = pu.releve;
      const periode = h('select', { class: 'champ mini', 'aria-label': 'Période' }, [['7j', '7 derniers jours'], ['30j', '30 derniers jours'], ['mois', 'Ce mois-ci']].map(([id, nom]) => h('option', { value: id }, nom))); periode.value = (r && r.periode) || '7j';
      const relever = () => faire('/api/croissance/pub/relever', { periode: periode.value }, 'Chiffres à jour.');
      periode.addEventListener('change', relever);
      const peutAgir = g.niveau >= 2 && pu.compte.etat === 'relie';
      const noms = { ACTIVE: ['Active', 'ok'], PAUSED: ['En pause', ''], CAMPAIGN_PAUSED: ['En pause', ''], WITH_ISSUES: ['Problème', 'retard'], IN_PROCESS: ['En cours de traitement', ''], ARCHIVED: ['Archivée', ''], DELETED: ['Supprimée', ''] };
      const ligne = (c) => { const m = c.mesures || {}; const e = noms[c.etat] || [c.etat, '']; return h('tr', null,
        h('td', null, h('div', null, c.nom), h('span', { class: `etiquette ${e[1]}` }, e[0])),
        h('td', { class: 'nombre' }, c.budget_jour !== null ? argent(c.budget_jour) : 'par ensemble'),
        h('td', { class: 'nombre' }, argent(m.depense)), h('td', { class: 'nombre' }, val(m.impressions)), h('td', { class: 'nombre' }, val(m.clics)),
        h('td', { class: 'nombre' }, Number.isFinite(m.ctr) ? `${String(Math.round(m.ctr * 100) / 100).replace('.', ',')} %` : '—'), h('td', { class: 'nombre' }, argent(m.cpc)),
        h('td', null, peutAgir ? h('div', { class: 'bas' },
          c.etat === 'ACTIVE' ? h('button', { class: 'relire', type: 'button', onclick: () => { if (window.confirm(`Mettre en pause « ${c.nom} » ?`)) faire('/api/croissance/pub/pause', { id: c.id }, 'Campagne en pause.'); } }, 'Pause') : null,
          c.budget_jour !== null && !g.arret_urgence ? h('button', { class: 'relire', type: 'button', onclick: () => { const v = window.prompt(`Nouveau budget par jour pour « ${c.nom} » (aujourd'hui ${argent(c.budget_jour)}) :`, String(c.budget_jour).replace('.', ',')); if (v) faire('/api/croissance/pub/budget', { id: c.id, montant: v }, 'Budget changé.'); } }, 'Budget') : null) : null)); };
      const carteCampagnes = h('section', { class: 'carte' },
        h('div', { class: 'tete' }, h('h2', null, 'Campagnes'), h('div', { class: 'bas' }, periode, h('button', { class: 'bouton', type: 'button', onclick: relever }, 'Actualiser'))),
        !r ? h('p', { class: 'vide' }, 'Clique sur « Actualiser » pour lire tes campagnes chez Meta.') : h('div', null,
          h('div', { class: 'tuiles' }, h('div', { class: 'tuile' }, h('strong', null, argent(r.depense.jour)), h('span', null, `dépensés aujourd'hui${g.plafond_jour ? ` · plafond ${argent(g.plafond_jour)}` : ''}`)), h('div', { class: 'tuile' }, h('strong', null, argent(r.depense.mois)), h('span', null, `ce mois-ci${g.plafond_mois ? ` · plafond ${argent(g.plafond_mois)}` : ''}`)), h('div', { class: 'tuile' }, h('strong', null, argent(r.budgets_actifs)), h('span', null, `par jour, campagnes actives${r.budgets_inconnus ? ` (+ ${r.budgets_inconnus} réglée${r.budgets_inconnus > 1 ? 's' : ''} par ensemble)` : ''}`))),
          g.plafond_mois ? jauge(r.depense.mois, g.plafond_mois) : null,
          r.campagnes.length ? h('div', { class: 'tableau-zone' }, h('table', { class: 'tableau' }, h('thead', null, h('tr', null, ['Campagne', 'Budget par jour', 'Dépensé', 'Affichages', 'Clics', 'Taux de clic', 'Coût par clic', ''].map((t) => h('th', null, t)))), h('tbody', null, r.campagnes.map(ligne)))) : h('p', { class: 'vide' }, 'Aucune campagne sur ce compte.'),
          h('p', { class: 'petit' }, `Relevé chez Meta le ${new Date(r.quand).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}. Un tiret veut dire que Meta n'a pas donné ce chiffre.${g.niveau === 1 ? ' Lecture seule : pour agir d\'ici, passe au niveau 2 dans les garde-fous.' : ''}`)));
      // Préparer une campagne à partir d'un contenu approuvé
      const choixContenu = h('select', { class: 'champ', 'aria-label': 'Contenu' }, pu.contenus.map((c) => h('option', { value: c.id }, c.titre)));
      const choixObjectif = h('select', { class: 'champ', 'aria-label': 'Objectif' }, Object.entries(pu.objectifs).map(([id, nom]) => h('option', { value: id }, nom)));
      const budgetJour = h('input', { class: 'champ mini', type: 'text', inputmode: 'decimal', placeholder: 'par jour', 'aria-label': 'Budget par jour' });
      const cartePreparer = h('section', { class: 'carte' }, h('h2', null, 'Préparer une campagne à partir d\'un contenu'),
        h('p', { class: 'petit' }, 'Brain OS crée la campagne chez Meta, en pause, avec son objectif et son budget par jour. Il ne crée pas encore l\'audience ni l\'annonce : tu les ajoutes dans le Gestionnaire de publicités, puis tu la lances toi-même. Tant que tu ne l\'as pas fait, elle ne dépense rien.'),
        g.niveau === 1 ? h('p', { class: 'petit' }, 'Passe au niveau 2 dans les garde-fous pour préparer une campagne d\'ici.')
          : !pu.contenus.length ? h('p', { class: 'vide' }, 'Aucun contenu approuvé à transformer en publicité pour l\'instant.')
            : h('div', { class: 'formulaire large' }, choixContenu, choixObjectif, budgetJour, h('span', { class: 'petit' }, devise), h('button', { class: 'bouton plein', type: 'button', onclick: () => { if (!budgetJour.value) { bulle('Donne le budget par jour.', true); return; } if (window.confirm(`Créer chez Meta une campagne EN PAUSE à ${budgetJour.value} ${devise} par jour ?`)) faire('/api/croissance/pub/preparer', { id: choixContenu.value, objectif: choixObjectif.value, budget_jour: budgetJour.value }, 'Campagne créée en pause chez Meta.'); } }, 'Créer en pause')),
        pu.preparees.length ? h('ul', { class: 'liste' }, pu.preparees.map((x) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, x.nom || x.declinaison), h('div', { class: 'detail' }, x.etat === 'en-pause' ? `Créée en pause chez Meta · ${argent(x.budget_jour)} par jour` : x.etat === 'incertain' ? 'La réponse de Meta s\'est perdue : clique de nouveau sur « Créer en pause », Brain OS la retrouvera sans la créer deux fois.' : 'Pas encore créée chez Meta'))))) : null);
      return poser(tete, onglets, carteArret, cartePropositions, carteCampagnes, cartePreparer, carteGarde, carteCompte);
    }

    // --- Mes concurrents : ce qui marche chez eux, pour s'inspirer du mécanisme (jamais du texte).
    if (cr.vue === 'concurrents') {
      const v = org.veille;
      const champ = (type, aide, max) => h('input', { class: 'champ', type, placeholder: aide, maxlength: String(max || 200) });
      const nom = champ('text', '@compte', 80); const lien = champ('url', 'Lien du compte (facultatif)', 400); const abonnes = champ('number', 'Abonnés (facultatif)');
      const choixC = h('select', { class: 'champ', 'aria-label': 'Compte' }, v.concurrents.map((c) => h('option', { value: c.id }, `@${c.nom}`)));
      const rLien = champ('url', 'Lien du contenu', 400); const rVues = champ('number', 'Nombre de vues'); const rDate = h('input', { class: 'champ', type: 'date', 'aria-label': 'Date du contenu' });
      // --- La passerelle Treg : facultative, payante à l'usage, avec des plafonds. Sans elle, tout se note à la main.
      const tg = org.treg;
      const dollars = (n) => `${String(n).replace('.', ',')} $`;
      const relever = async (c, accord) => {
        try {
          const r = await appel('/api/croissance/concurrent/relever', { entreprise: cr.entreprise, id: c.id, accord });
          if (r.accord_requis) { if (window.confirm(`Relever les reels de @${c.nom} coûte d'habitude environ ${dollars(r.accord_requis.environ)} sur ton solde Treg, et jamais plus de ${dollars(r.accord_requis.au_plus)} cette fois. Continuer ?`)) await relever(c, true); return; }
          bulle(`${r.ajoutes} contenu${r.ajoutes > 1 ? 's' : ''} ajouté${r.ajoutes > 1 ? 's' : ''}, ${r.mis_a_jour} mis à jour${r.ignores ? `, ${r.ignores} illisible${r.ignores > 1 ? 's' : ''}` : ''}. Coût : ${r.cout === null ? `non précisé par Treg (environ ${dollars(r.annonce)})` : dollars(r.cout)}.`);
          await recharger();
        } catch (e) { bulle(e.message, true); }
      };
      const carteTreg = (() => {
        const noms = { 'non-relie': ['Non relié', ''], relie: ['Relié', 'ok'], desactive: ['Désactivé', ''], 'a-reconnecter': ['À relier de nouveau', 'retard'] };
        const cle = h('input', { class: 'champ', type: 'password', autocomplete: 'off', spellcheck: 'false', placeholder: 'Colle ici ta clé Treg', 'aria-label': 'Clé Treg' });
        const formulaire = h('div', { class: 'formulaire' }, cle, h('button', { class: 'bouton plein', type: 'button', onclick: async () => { const jeton = cle.value.trim(); cle.value = ''; if (!jeton) { bulle('Colle d\'abord la clé.', true); return; } await faire('/api/croissance/treg/relier', { jeton }, 'Treg est relié.'); } }, tg.etat === 'non-relie' ? 'Relier' : 'Relier de nouveau'));
        const guide = h('details', { class: 'guide' }, h('summary', null, 'Comment relier Treg'), h('ol', null, tg.etapes.map((e) => h('li', null, e))));
        guide.open = tg.etat === 'non-relie';
        const plafond = (nom, valeur) => { const c = h('input', { class: 'champ mini', type: 'text', inputmode: 'decimal', 'aria-label': nom }); c.value = String(valeur).replace('.', ','); return c; };
        const pAppel = plafond('Plafond par appel', tg.plafonds.appel); const pMois = plafond('Plafond par mois', tg.plafonds.mois); const pSeuil = plafond('Sans demander en dessous de', tg.plafonds.sans_demander);
        const verdict = h('p', { class: 'petit' }, '');
        return h('section', { class: 'carte' },
          h('div', { class: 'tete' }, h('h2', null, 'Collecte automatique (Treg)'), h('span', { class: `etiquette ${noms[tg.etat][1]}` }, noms[tg.etat][0])),
          h('p', { class: 'petit' }, 'Facultatif. Treg est un service extérieur payant à l\'usage : il sait lire les reels publics d\'un compte Instagram, pour t\'éviter de les noter un par un. Sans lui, cette page marche pareil, à la main.'),
          tg.souci ? h('p', { class: 'alerte-ligne' }, tg.souci) : null,
          tg.etat !== 'non-relie' ? h('p', null, h('strong', null, `${dollars(tg.depense_mois)} dépensés ce mois-ci`), ` sur ${dollars(tg.plafonds.mois)} autorisés · ${tg.appels_mois} appel${tg.appels_mois > 1 ? 's' : ''}`) : null,
          tg.etat !== 'non-relie' ? jauge(tg.depense_mois, tg.plafonds.mois) : null,
          h('div', { class: 'bas reglage-ligne' }, h('span', { class: 'petit' }, 'Par appel, au plus'), pAppel, h('span', { class: 'petit' }, '$ · par mois, au plus'), pMois, h('span', { class: 'petit' }, '$ · sans me demander en dessous de'), pSeuil, h('span', { class: 'petit' }, '$'),
            h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/croissance/treg/plafonds', { changement: { appel: pAppel.value, mois: pMois.value, sans_demander: pSeuil.value } }, 'Plafonds enregistrés.') }, 'Enregistrer')),
          h('p', { class: 'petit' }, 'Un outil dont le prix est inconnu n\'est jamais appelé. Au-dessus d\'un plafond, l\'appel est refusé. Entre le seuil et le plafond, Jarvis te demande.'),
          guide, tg.etat === 'relie' || tg.etat === 'desactive' ? h('details', { class: 'guide' }, h('summary', null, 'Changer de clé'), formulaire) : formulaire,
          tg.etat !== 'non-relie' ? h('div', { class: 'bas' },
            h('button', { class: 'bouton', type: 'button', onclick: async () => { verdict.textContent = 'Je vérifie…'; try { const r = await appel('/api/croissance/treg/diagnostic'); verdict.textContent = r.message; } catch (e) { verdict.textContent = e.message; } } }, 'Vérifier la connexion'),
            tg.etat === 'desactive' ? h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/croissance/treg/activer', { actif: true }, 'Treg est réactivé.') }, 'Réactiver') : tg.etat === 'relie' ? h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/croissance/treg/activer', { actif: false }, 'Treg est désactivé : plus aucun appel ne part.') }, 'Désactiver') : null,
            h('button', { class: 'relire', type: 'button', onclick: () => { if (window.confirm('Retirer Treg de cet ordinateur ? La clé est effacée ici ; ton compte Treg n\'est pas touché.')) faire('/api/croissance/treg/retirer', {}, 'Treg est retiré.'); } }, 'Retirer Treg')) : null,
          verdict,
          tg.derniers.length ? h('details', { class: 'guide' }, h('summary', null, 'Les derniers appels'), h('ul', null, tg.derniers.map((x) => h('li', null, `${new Date(x.quand).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · ${x.outil} · annoncé ${dollars(x.annonce)} · ${x.issue === 'refuse' ? 'refusé, rien facturé' : x.reel === null ? 'prix réel non précisé' : `facturé ${dollars(x.reel)}`}`)))) : null);
      })();
      const rAccroche = champ('text', 'Son accroche (les premiers mots)', 300); const rMeca = champ('text', 'Pourquoi ça marche, selon toi (le mécanisme)', 300);
      return poser(tete, onglets,
        h('section', { class: 'carte' }, h('h2', null, 'Les comptes que tu suis'),
          h('p', { class: 'petit' }, 'Tu notes ici ce que tu vois chez eux, ou tu fais relever leurs reels par Treg (plus bas). Brain OS calcule ce qui sort de leur ordinaire.'),
          v.concurrents.length ? h('ul', { class: 'liste' }, v.concurrents.map((c) => h('li', { class: 'ligne' },
            h('div', { class: 'corps' }, h('div', { class: 'titre' }, `@${c.nom}`), h('div', { class: 'detail' }, `${c.plateforme_nom}${Number.isFinite(c.abonnes) ? ` · ${nombre(c.abonnes)} abonnés` : ''} · ${c.contenus} contenu${c.contenus > 1 ? 's' : ''} noté${c.contenus > 1 ? 's' : ''}${c.mediane_vues ? ` · médiane ${nombre(c.mediane_vues)} vues` : ''}${c.fiable ? '' : ' · il en faut 5 pour un score fiable'}`)),
            tg.etat === 'relie' && c.plateforme === 'instagram' ? h('button', { class: 'bouton', type: 'button', title: c.releve_le ? `Dernier relevé : ${c.releve_le}` : 'Par Treg, payant : le prix est vérifié avant', onclick: () => relever(c, false) }, 'Relever ses reels') : null,
            h('button', { class: 'relire', type: 'button', onclick: () => faire('/api/croissance/concurrent/retirer', { id: c.id }, 'Compte retiré de ta liste.') }, 'Retirer')))) : h('p', { class: 'vide' }, 'Aucun compte suivi pour l\'instant.'),
          h('div', { class: 'formulaire large' }, nom, lien, abonnes, h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/croissance/concurrent', { nom: nom.value, lien: lien.value, abonnes: abonnes.value }, 'Compte ajouté.') }, 'Ajouter'))),
        v.concurrents.length ? h('section', { class: 'carte' }, h('h2', null, 'Noter un contenu vu chez eux'),
          h('div', { class: 'formulaire large' }, choixC, rVues, rDate, rLien), h('div', { class: 'formulaire large' }, rAccroche, rMeca,
            h('button', { class: 'bouton plein', type: 'button', onclick: () => faire('/api/croissance/repere', { id: choixC.value, lien: rLien.value, vues: rVues.value, date: rDate.value, accroche: rAccroche.value, mecanisme: rMeca.value }, 'Contenu noté.') }, 'Noter'))) : null,
        v.reperes.length ? h('section', { class: 'carte' }, h('div', { class: 'tete' }, h('h2', null, 'Ce qui sort de leur ordinaire'), v.hors_norme ? h('span', { class: 'etiquette accent' }, `${v.hors_norme} au-dessus de × 3`) : null),
          h('ul', { class: 'liste' }, v.reperes.map((r) => h('li', { class: 'ligne' },
            h('div', { class: 'corps' },
              h('div', { class: 'titre' }, r.score !== null ? h('span', { class: `etiquette ${r.score >= 3 ? 'accent' : ''}` }, `× ${String(r.score).replace('.', ',')}`) : null, ` ${r.accroche || 'Sans accroche notée'}`),
              h('div', { class: 'detail' }, `@${r.concurrent_nom} · ${nombre(r.vues)} vues${r.date ? ` · ${r.date}` : ''}${r.score === null ? ' · pas encore de score (un seul contenu noté)' : r.fiable ? '' : ` · score sur ${r.echantillon} contenus seulement`}${r.recent ? ' · récent : ses vues montent encore' : ''}`),
              r.mecanisme ? h('div', { class: 'detail' }, `Mécanisme : ${r.mecanisme}`) : null),
            r.lien ? h('a', { class: 'relire', href: r.lien, target: '_blank', rel: 'noopener noreferrer' }, 'Voir') : null,
            r.idee ? h('span', { class: 'etiquette ok' }, 'Adapté') : h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/croissance/adapter', { id: r.id }, 'Idée ajoutée : retrouve-la dans « Idées et campagnes ».') }, 'Adapter à mon entreprise')))),
          h('p', { class: 'petit' }, 'Le score dit combien de fois ce contenu dépasse la médiane des contenus notés du même compte. On s\'inspire du mécanisme, on ne recopie pas le texte.')) : null,
        carteTreg);
    }

    if (cr.vue === 'marque') {
      const champs = base.rubriques.map((r) => [r, zoneTexte(d.marque[r.id], 3, r.aide)]);
      return poser(tete, onglets, h('section', { class: 'carte' }, h('h2', null, 'La fiche de marque'),
        h('p', { class: 'petit' }, 'Ton assistant la lit avant d\'écrire un contenu pour cette entreprise. Ce qui n\'y est pas, il ne l\'invente pas. Les couleurs et le logo restent dans la charte de l\'entreprise.'),
        h('div', { class: 'pile' }, champs.map(([r, c]) => h('label', { class: 'rubrique' }, h('span', null, r.nom), c))),
        h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'button', onclick: () => faire('/api/croissance/marque', { changement: Object.fromEntries(champs.map(([r, c]) => [r.id, c.value])) }, 'Fiche de marque enregistrée.') }, 'Enregistrer'),
          d.marque.maj ? h('span', { class: 'petit' }, `Dernière modification ${jourLisible(d.marque.maj)}`) : null)));
    }

    // --- Réglages
    const r = d.reglages;
    const objectif = h('select', { class: 'champ' }, h('option', { value: '' }, 'Choisir…'), Object.entries(base.objectifs).map(([id, nom]) => h('option', { value: id }, nom))); objectif.value = r.objectif;
    const lignes = Object.entries(base.plateformes).map(([id, nom]) => {
      const c = h('input', { type: 'checkbox' }); c.checked = r.plateformes.includes(id);
      const n = h('input', { class: 'champ mini', type: 'number', min: '0', max: '14', 'aria-label': `Contenus par semaine sur ${nom}` }); n.value = String(r.rythme[id] ?? 3);
      return { id, nom, c, n };
    });
    const organique = h('select', { class: 'champ' }, Object.entries(base.plateformes).map(([id, nom]) => h('option', { value: id }, nom))); organique.value = r.source_organique || 'instagram';
    const pub = h('select', { class: 'champ' }, h('option', { value: '' }, 'Pas de publicité pour l\'instant'), Object.entries(base.sources_pub).map(([id, nom]) => h('option', { value: id }, nom))); pub.value = r.source_publicite;
    const heure = h('input', { class: 'champ mini', type: 'time' }); heure.value = r.heure;
    const enregistrer = async () => {
      const plateformes = lignes.filter((l) => l.c.checked).map((l) => l.id);
      if (!plateformes.length) { bulle('Coche au moins une plateforme.', true); return; }
      const ok = await faire('/api/croissance/regler', { changement: { objectif: objectif.value, plateformes, rythme: Object.fromEntries(lignes.filter((l) => l.c.checked).map((l) => [l.id, Number(l.n.value) || 0])), source_organique: plateformes.includes(organique.value) ? organique.value : plateformes[0], source_publicite: pub.value, heure: heure.value || '18:00' } }, 'Réglages enregistrés.');
      if (ok && !r.configure) { cr.vue = d.marque.remplies ? 'semaine' : 'marque'; recharger(); }
    };
    return poser(tete, onglets, h('div', { class: 'pile' },
      !r.configure ? h('section', { class: 'carte' }, h('h2', null, `Configurer ${ent.nom}`), h('p', null, 'Trois choix, et ta semaine de contenu est prête : ton objectif, tes plateformes, ton rythme. Tu pourras tout changer ensuite.')) : null,
      h('section', { class: 'carte' }, h('h2', null, 'Objectif et rythme'),
        h('label', { class: 'rubrique' }, h('span', null, 'Ton objectif principal'), objectif),
        h('p', { class: 'petit' }, 'Tes plateformes, et le nombre de contenus par semaine sur chacune (3 à 5 est un bon départ ; mets ce que tu peux vraiment tenir).'),
        h('ul', { class: 'liste' }, lignes.map((l) => h('li', { class: 'ligne' }, h('label', { class: 'case corps' }, l.c, h('span', null, l.nom)), l.n, h('span', { class: 'petit' }, 'par semaine')))),
        h('label', { class: 'rubrique' }, h('span', null, 'Heure habituelle de publication'), heure)),
      h('section', { class: 'carte' }, h('h2', null, 'Les deux pôles'),
        h('div', { class: 'grille g-3' },
          h('label', { class: 'rubrique' }, h('span', null, 'Organique : source principale'), organique),
          h('label', { class: 'rubrique' }, h('span', null, 'Publicité : source principale'), pub)),
        h('p', { class: 'petit' }, 'Les comptes eux-mêmes ne sont pas encore reliés : la connexion des réseaux et de la régie publicitaire arrive dans une prochaine version. D\'ici là, rien n\'est publié ni dépensé depuis ici.'),
        h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'button', onclick: enregistrer }, 'Enregistrer')))));
  }

  // ---------- Vues ----------
  function celluleValeur(v) { return v === undefined || v === null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); }
  function rendreVue(d) {
    const v = d.vue; const cols = Array.isArray(v.colonnes) && v.colonnes.length ? v.colonnes.map(String) : Object.keys(d.lignes[0] || {}).filter((k) => !['id', 'cree', 'maj'].includes(k)).slice(0, 6);
    const haut = d.chiffres.length ? h('div', { class: 'grille g-4' }, d.chiffres.map((c) => h('div', { class: 'chiffre fixe' }, h('span', { class: 'valeur' }, `${fr(c.valeur)}${c.unite ? ` ${c.unite}` : ''}`), h('span', { class: 'titre' }, c.titre)))) : null;
    const titreDe = (l) => celluleValeur(l[cols[0]] ?? l.titre ?? l.nom ?? l.id);
    let corps;
    if (!d.lignes.length) corps = h('div', { class: 'carte' }, h('p', { class: 'vide' }, `Le tableau « ${v.tableau} » est vide pour cette vue.`));
    else if (v.type === 'kanban' && v.grouper_par) {
      const k = String(v.grouper_par); const ordre = Array.isArray(v.ordre) ? v.ordre.map(String) : [];
      const valeurs = [...new Set([...ordre, ...d.lignes.map((l) => celluleValeur(l[k]) || 'sans')])];
      corps = colonnes(valeurs.map((x) => [x, d.lignes.filter((l) => (celluleValeur(l[k]) || 'sans') === x)]), (l) => {
        const s = h('select', { class: 'champ mini', 'aria-label': k }, valeurs.filter((x) => x !== 'sans').map((x) => h('option', { value: x }, x))); s.value = celluleValeur(l[k]);
        s.addEventListener('change', async () => { try { await appel('/api/table/modifier', { table: v.tableau, id: l.id, changement: { [k]: s.value } }); bulle('C\'est noté.'); await ouvrirVue(v.nom); } catch (e) { bulle(e.message, true); } });
        return h('article', { class: 'fiche' }, h('div', { class: 'titre' }, titreDe(l)), h('div', { class: 'champs' }, cols.slice(1).filter((c) => c !== k && l[c] !== undefined && l[c] !== '').map((c) => h('div', null, `${c} : ${typeof l[c] === 'number' ? fr(l[c]) : celluleValeur(l[c])}`))), s);
      }, {
        accepte: (cle) => cle !== 'sans',
        deposer: async (l, cle) => { try { await appel('/api/table/modifier', { table: v.tableau, id: l.id, changement: { [k]: cle } }); bulle(`Passée dans « ${cle} ».`); await ouvrirVue(v.nom); } catch (e) { bulle(e.message, true); } },
      });
    } else if (v.type === 'calendrier' && v.date) {
      const cle = String(v.date); const auj0 = etat.general ? etat.general.date : '';
      if (!etat.moisVue) {
        // Par défaut : le mois en cours s'il contient quelque chose, sinon le mois du prochain élément daté.
        const dates = d.lignes.map((l) => String(l[cle] || '').slice(0, 10)).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)).sort();
        const prochaine = dates.some((x) => x.slice(0, 7) === auj0.slice(0, 7)) ? '' : dates.find((x) => x >= auj0);
        etat.moisVue = prochaine ? new Date(Number(prochaine.slice(0, 4)), Number(prochaine.slice(5, 7)) - 1, 1) : new Date();
      }
      const base = etat.moisVue; const an = base.getFullYear(); const mois = base.getMonth();
      const premier = new Date(an, mois, 1); const decalage = (premier.getDay() + 6) % 7; const nb = new Date(an, mois + 1, 0).getDate();
      const iso = (j) => `${an}-${String(mois + 1).padStart(2, '0')}-${String(j).padStart(2, '0')}`;
      const auj = etat.general ? etat.general.date : '';
      const cases = [];
      ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'].forEach((n) => cases.push(h('div', { class: 'jour-nom' }, n)));
      for (let i = 0; i < decalage; i += 1) cases.push(h('div', { class: 'jour hors' }));
      for (let j = 1; j <= nb; j += 1) cases.push(h('div', { class: `jour${iso(j) === auj ? ' aujourdhui' : ''}` }, h('div', { class: 'numero' }, j), d.lignes.filter((l) => String(l[cle] || '').slice(0, 10) === iso(j)).map((l) => h('div', { class: 'evenement', title: titreDe(l) }, titreDe(l)))));
      const sansDate = d.lignes.filter((l) => !l[cle]).length;
      const bouger = (n) => { etat.moisVue = new Date(an, mois + n, 1); ouvrirVue(v.nom); };
      corps = h('div', { class: 'pile' },
        h('div', { class: 'mois-nav' }, h('button', { class: 'bouton', type: 'button', 'aria-label': 'Mois précédent', onclick: () => bouger(-1) }, '←'), h('strong', null, premier.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })), h('button', { class: 'bouton', type: 'button', 'aria-label': 'Mois suivant', onclick: () => bouger(1) }, '→')),
        h('div', { class: 'calendrier' }, cases), sansDate ? h('p', { class: 'petit' }, `${sansDate} élément(s) sans date.`) : null);
    } else if (v.type === 'chiffres') corps = null;
    else {
      corps = h('div', { class: 'tableau-zone' }, h('table', { class: 'tableau' },
        h('thead', null, h('tr', null, cols.map((c) => h('th', { scope: 'col' }, c.replace(/_/g, ' '))))),
        h('tbody', null, d.lignes.map((l) => h('tr', null, cols.map((c) => h('td', { class: typeof l[c] === 'number' ? 'nombre' : null }, typeof l[c] === 'number' ? fr(l[c]) : celluleValeur(l[c]))))))));
    }
    return h('div', { class: 'pile' }, haut, corps);
  }
  async function ouvrirVue(nom) { etat.vue = nom; await pageVues(); }
  async function pageVues() {
    if (!etat.general) await rafraichir();
    const liste = await appel('/api/vues');
    if (!liste.length) {
      scene().replaceChildren(entete('Tes vues'), h('div', { class: 'carte' }, h('h2', null, 'Pas encore de vue'), h('p', null, 'Une vue, c\'est une façon de regarder un tableau de ton Brain : un pipeline de ventes, un calendrier de contenus, tes clients. Demande à ton assistant : « fais-moi une vue de mon pipeline ».'), h('p', { class: 'petit' }, 'Les vues font partie du pack ERP.')));
      return;
    }
    if (!liste.some((v) => v.nom === etat.vue)) etat.vue = liste[0].nom;
    const d = await appel(`/api/vue?nom=${encodeURIComponent(etat.vue)}`);
    const choix = h('div', { class: 'sous-onglets', role: 'group', 'aria-label': 'Vues' }, liste.map((v) => h('button', { type: 'button', 'aria-pressed': String(v.nom === etat.vue), onclick: () => { etat.moisVue = null; ouvrirVue(v.nom); } }, `${v.icone ? `${v.icone} ` : ''}${v.titre}`)));
    scene().replaceChildren(entete(d.vue.titre || d.vue.nom, `${d.lignes.length} ligne(s) · tableau « ${d.vue.tableau} »`), h('div', { class: 'outils-haut' }, choix), rendreVue(d));
  }

  // ---------- Équipe ----------
  async function pageEquipe() {
    const r = await appel('/api/registre'); etat.registre = r;
    let equipes = []; try { equipes = await appel('/api/equipes'); } catch { /* ancienne version du serveur */ }
    const eur = (n) => `${String(Number(n || 0).toFixed(2)).replace('.', ',')} €`;
    // Le budget de chaque agent : ce mois-ci, et ce qu'une mission peut coûter. Régler se fait ici, par toi.
    const ligneBudget = (a) => {
      const b = (r.budgets || []).find((x) => x.agent === a.nom);
      if (!b) return null;
      const zone = h('div', { class: 'petit' });
      const texte = b.budget ? `Ce mois : ${eur(b.depense)} sur ${eur(b.budget)}` : `Ce mois : ${eur(b.depense)} (pas de plafond)`;
      const etiq = b.atteint ? h('span', { class: 'etiquette danger' }, 'Budget atteint') : b.alerte ? h('span', { class: 'etiquette retard' }, `${b.pourcent} %`) : null;
      const regler = h('button', { class: 'relire', type: 'button', onclick: () => {
        const mois = h('input', { type: 'number', min: '0', step: '0.5', value: b.budget || '', placeholder: 'par mois (vide = aucun)', 'aria-label': 'Budget du mois en euros' });
        const mission = h('input', { type: 'number', min: '0', step: '0.1', value: b.par_mission || '', placeholder: 'par mission', 'aria-label': 'Budget par mission en euros' });
        zone.replaceChildren(h('label', { class: 'petit' }, 'Par mois (€, vide = aucun plafond)', mois), h('label', { class: 'petit' }, 'Par mission (€)', mission), h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'button', onclick: async () => {
          try { await appel('/api/budgets/agent', { agent: a.nom, mois: mois.value === '' ? 0 : mois.value, mission: mission.value }); bulle('Budget enregistré.'); await pageEquipe(); } catch (x) { bulle(x.message, true); }
        } }, 'Enregistrer')));
      } }, 'Régler');
      zone.append(`${texte}${b.par_mission ? ` · ${eur(b.par_mission)} par mission` : ''} `, etiq || '', ' ', regler, ' ', boutonJournal(a));
      return zone;
    };
    const STATUT_MISSION = { 'en-cours': 'en cours', terminee: 'terminée', abandonnee: 'abandonnée' };
    // Ce que l'agent a fait sur 30 jours : ses missions, ses actions, ses demandes d'accord.
    const boutonJournal = (a) => {
      const zone = h('div', { class: 'pile' });
      const b = h('button', { class: 'relire', type: 'button', onclick: async () => {
        if (zone.childNodes.length) { zone.replaceChildren(); return; }
        try {
          const j = await appel(`/api/agents/journal?agent=${encodeURIComponent(a.nom)}`);
          const lignes = [
            ...j.missions.slice(0, 5).map((m) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, `Mission : ${m.titre}`), h('div', { class: 'detail' }, `${STATUT_MISSION[m.statut] || m.statut}${m.cout ? ` · ${m.cout} €` : ''}`)))),
            ...j.actions.slice(0, 8).map((x) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, `${x.action}${x.cible ? ` → ${x.cible}` : ''}`), h('div', { class: 'detail' }, `${jourLisible(x.date)} · ${x.statut}${x.mission ? ` · ${x.mission}` : ''}`)))),
            ...j.accords.filter((x) => x.statut === 'en-attente').map((x) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, `Attend ton accord : ${x.action}${x.cible ? ` → ${x.cible}` : ''}`), h('div', { class: 'detail' }, 'page Confiance')))),
          ];
          zone.replaceChildren(h('p', { class: 'petit' }, `30 derniers jours : ${j.resume.missions} mission(s), ${j.resume.actions} action(s), ${j.resume.accords} demande(s) d'accord.`), lignes.length ? h('ul', { class: 'liste' }, lignes) : h('p', { class: 'vide' }, 'Rien pour l\'instant.'));
        } catch (x) { bulle(x.message, true); }
      } }, 'Journal');
      return h('span', null, b, zone);
    };
    // Les équipes d'agents prêtes : un écosystème entier (casquettes, agents, process, règles) en un clic.
    const carteEquipes = () => {
      if (!equipes.length) return null;
      return h('section', { class: 'carte' }, h('h3', null, 'Équipes d\'agents prêtes à l\'emploi'),
        h('p', { class: 'petit' }, 'Une équipe installe d\'un coup ses casquettes, ses agents, leur process et leurs règles de prudence. Rien ne part sans ton oui.'),
        h('div', { class: 'pile' }, equipes.map((e) => h('div', { class: 'casquette' },
          h('h4', null, e.titre, e.installee ? h('span', { class: 'etiquette' }, 'installée') : null),
          e.resume ? h('p', { class: 'petit' }, e.resume) : null,
          (e.agents || []).length ? h('ul', { class: 'liste' }, e.agents.map((a) => h('li', { class: 'petit' }, `${a.nom} : ${a.role}${a.agit ? ' (prépare des envois, avec ton accord)' : ''}`))) : null,
          (e.outils_conseilles || []).length ? h('p', { class: 'petit' }, `Outils conseillés : ${e.outils_conseilles.join(', ')}`) : null,
          e.installee
            ? h('div', null, h('p', { class: 'petit' }, `Installée le ${e.installee.le}${e.essayer ? ` · essaie : « ${e.essayer} »` : ''}`), h('button', { class: 'relire', type: 'button', onclick: async () => {
              if (!window.confirm(`Retirer l'équipe « ${e.titre} » ?\n\nSes agents partent dans les archives avec leurs missions, son process aussi, et ses règles de prudence sont retirées. Rien n'est effacé.`)) return;
              try { await appel('/api/equipes/retirer', { id: e.id }); bulle('Équipe retirée.'); pageEquipe(); } catch (x) { bulle(x.message, true); }
            } }, 'Retirer'))
            : h('button', { class: 'principal', type: 'button', onclick: async () => {
              if (!window.confirm(`Installer l'équipe « ${e.titre} » ?\n\n${(e.agents || []).length} agents, ${(e.process || []).length} process et ${(e.regles || []).length} règle(s) de prudence seront ajoutés à ton Brain. Un agent qui existe déjà est gardé tel quel.`)) return;
              try { const x = await appel('/api/equipes/installer', { id: e.id }); bulle(`Équipe installée : ${x.installe.agents.length} agent(s).`); pageEquipe(); } catch (x) { bulle(x.message, true); }
            } }, 'Installer')))));
    };
    if (!r.domaines.length) { scene().replaceChildren(entete('Ton équipe'), h('div', { class: 'carte' }, h('p', { class: 'vide' }, 'Aucun domaine pour l\'instant. Dis à ton assistant : « crée mon entreprise ».'))); return; }
    scene().replaceChildren(entete('Ton équipe', `${r.casquettes.length} casquettes · ${r.agents.length} agents · ${r.projets.length} projets`),
      h('div', { class: 'pile' }, r.domaines.map((d) => {
        const casq = r.casquettes.filter((c) => c.domaine === d.dossier); const proj = r.projets.filter((p) => p.domaine === d.dossier);
        return h('section', { class: 'carte domaine' },
          h('header', null, h('h3', null, d.nom), d.niveau ? h('span', { class: 'etiquette' }, d.niveau) : null, d.resume ? h('span', { class: 'petit' }, d.resume) : null),
          casq.length ? h('div', { class: 'grille g-3' }, casq.map((c) => {
            const agents = r.agents.filter((a) => a.domaine === d.dossier && a.casquette === c.id && a.statut !== 'archive');
            return h('div', { class: 'casquette' }, h('h4', null, c.nom), c.resume ? h('p', { class: 'petit' }, c.resume) : null,
              agents.map((a) => h('div', { class: 'agent' }, h('span', { class: 'rond' }), h('div', null, h('div', { class: 'titre' }, a.nom), h('div', { class: 'petit' }, a.role), h('div', { class: 'petit' }, `${a.missions || 0} mission(s) · ${a.exemples || 0} exemple(s) réussi(s)`), ligneBudget(a)))));
          })) : h('p', { class: 'vide' }, 'Pas encore de casquette.'),
          proj.length ? h('p', { class: 'petit' }, `Projets : ${proj.map((p) => p.nom || p.dossier).join(' · ')}`) : null);
      }), carteEquipes()));
  }

  // ---------- Routines ----------
  function quandLisible(q) {
    return String(q || '').replace('chaque-jour', 'chaque jour à').replace('toutes-les', 'toutes les').replace('chaque-semaine', 'chaque').replace('chaque-mois', 'chaque mois, le').replace('chaque-trimestre', 'chaque trimestre, jour').replace('chaque-annee', 'chaque année, le').replace('a-la-demande', 'à la demande');
  }
  async function pageRoutines() {
    const r = await appel('/api/registre');
    const etiq = (x) => (!x.actif ? h('span', { class: 'etiquette' }, 'En pause') : x.dernier_statut === 'echec' ? h('span', { class: 'etiquette danger' }, 'Dernier essai raté') : x.dernier ? h('span', { class: 'etiquette ok' }, 'OK') : h('span', { class: 'etiquette' }, 'Pas encore lancée'));
    scene().replaceChildren(entete('Tes routines', 'Ce que ton assistant fait tout seul, et quand.'),
      h('section', { class: 'carte' }, r.routines.length ? h('ul', { class: 'liste' }, r.routines.map((x) => h('li', { class: 'ligne' },
        h('div', { class: 'corps' }, h('div', { class: 'titre' }, x.nom.replace(/-/g, ' ')), h('div', { class: 'detail' }, `${quandLisible(x.quand)}${x.moteur ? ' · sans IA' : ''}${x.dernier ? ` · dernier passage ${ilYA(x.dernier)}` : ''}`)), etiq(x))))
        : h('p', { class: 'vide' }, 'Aucune routine.')),
      h('p', { class: 'petit' }, 'Pour créer, régler ou mettre en pause une routine, demande-le à ton assistant : « mets le brief à 7 h 30 », « mets le pouls en pause ».'));
  }

  // ---------- Outils et applis ----------
  // ---------- Outils : la stack technique (outils, coûts, factures, audit) et ce qui est branché à l'assistant ----------
  const euros = (n) => `${new Intl.NumberFormat('fr-FR', { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(Number(n) || 0)} €`;
  const jourCourt = (j) => (j ? new Date(`${j}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
  const moisCourt = (p) => new Date(`${p}-15T12:00:00`).toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '');
  const moisLong = (p) => new Date(`${p}-15T12:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  const SUFFIXES = { mensuel: '/ mois', trimestriel: '/ trimestre', annuel: '/ an', 'a-vie': 'une fois' };
  const ONGLETS_STACK = [['stack', 'Ma stack'], ['couts', 'Coûts & abonnements'], ['factures', 'Factures'], ['audit', 'Audit'], ['connexions', 'Connexions']];
  function logoOutil(o, taille) {
    const b = h('span', { class: `stk-logo${taille ? ` ${taille}` : ''}${o.logo ? ' image' : ''}`, 'aria-hidden': 'true' });
    b.style.setProperty('--teinte', o.couleur || '#94a3b8');
    if (o.logo) { const i = h('img', { alt: '' }); i.src = o.logo; b.append(i); } else b.textContent = String(o.nom || '?').replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase() || '?';
    return b;
  }
  const choix = (liste, valeur, etiquette, vide) => { const s = h('select', { class: 'champ', 'aria-label': etiquette }, vide ? h('option', { value: '' }, vide) : null, liste.map((x) => h('option', { value: x.id }, x.nom))); s.value = valeur || ''; return s; };
  const champ = (etiquette, el) => h('label', { class: 'rubrique' }, h('span', { class: 'petit' }, etiquette), el);
  const saisie = (valeur, props) => h('input', { class: 'champ', type: 'text', value: valeur === undefined || valeur === null ? '' : String(valeur), ...props });

  async function pageOutils() {
    const vue = ONGLETS_STACK.some((o) => o[0] === etat.stackVue) ? etat.stackVue : 'stack';
    const d = await appel('/api/stack');
    const L = d.listes; const t = d.totaux;
    const changer = (v) => { etat.stackVue = v; etat.stackFiche = ''; etat.stackAjout = false; pageOutils(); };
    const faire = async (chemin, corps, message) => { try { const r = await appel(chemin, corps); if (message) bulle(message); await pageOutils(); return r; } catch (e) { bulle(e.message, true); return null; } };
    const onglets = h('div', { class: 'stk-onglets', role: 'tablist' }, ONGLETS_STACK.map(([id, nom]) => h('button', { class: 'stk-onglet', type: 'button', role: 'tab', 'aria-selected': String(id === vue), onclick: () => changer(id) }, nom)));
    const tuile = (valeur, titre, note) => h('div', { class: 'chiffre fixe' }, h('span', { class: 'valeur stk-valeur' }, valeur), h('span', { class: 'titre' }, titre), note ? h('span', { class: 'petit' }, note) : null);
    const prochain = t.prochain ? `${t.prochain.outil} · ${jourCourt(t.prochain.date)} · ${t.prochain.jours === 0 ? 'aujourd’hui' : `dans ${t.prochain.jours} j`}` : 'Aucune date renseignée';
    let corps;

    // ----- La fiche d'un outil -----
    const fiche = (o) => {
      const nom = saisie(o.nom, { maxlength: '80', 'aria-label': 'Nom' }); const site = saisie(o.site, { placeholder: 'canva.com', 'aria-label': 'Adresse web' });
      const admin = saisie(o.admin, { placeholder: 'Facultatif', 'aria-label': 'Adresse d’administration' }); const phrase = saisie(o.phrase, { maxlength: '90', 'aria-label': 'Ce que fait l’outil' });
      const type = choix(L.types, o.type || 'outil', 'C’est…'); const categorie = choix(L.categories, o.categorie, 'Usage', 'Non classé'); const usage = choix(L.usages, o.usage, 'Je l’utilise', 'À renseigner');
      const domaine = choix(L.domaines, o.domaine, 'Entreprise', 'Toutes mes entreprises'); const notes = h('textarea', { class: 'champ', rows: '2', maxlength: '2000', 'aria-label': 'Notes personnelles' }); notes.value = o.notes || '';
      const formule = choix(L.formules, o.formule, 'Formule', 'À renseigner'); const montant = saisie(o.montant || '', { inputmode: 'decimal', placeholder: '0', 'aria-label': 'Montant' });
      const pack = saisie(o.annees_pack || 2, { type: 'number', min: '2', max: '10', 'aria-label': 'Durée du pack en années' });
      const prelevement = saisie(o.prelevement, { type: 'date', 'aria-label': 'Date d’un prélèvement' }); const debut = saisie(o.debut, { type: 'date', 'aria-label': 'Abonné depuis' });
      const statut = choix(L.statuts, o.statut || 'actif', 'Statut'); const plan = saisie(o.plan, { maxlength: '40', placeholder: 'Pro, Starter…', 'aria-label': 'Nom de la formule' });
      const releve = saisie(o.releve, { maxlength: '60', placeholder: 'CANVA* 0423', 'aria-label': 'Intitulé sur le relevé bancaire' });
      const promoPrix = saisie(o.promo ? o.promo.montant : '', { inputmode: 'decimal', 'aria-label': 'Prix en promo' }); const promoFin = saisie(o.promo ? o.promo.jusqu_au : '', { type: 'date', 'aria-label': 'Promo jusqu’au' }); const promoNom = saisie(o.promo ? o.promo.nom : '', { maxlength: '40', 'aria-label': 'Nom de la promo' });
      const libMontant = h('span', { class: 'petit' }); const lignePack = champ('Durée du pack (années)', pack);
      const accorder = () => { libMontant.textContent = formule.value === 'pack' ? 'Prix du pack' : formule.value === 'a-vie' ? 'Prix payé une fois' : 'Montant par période'; lignePack.hidden = formule.value !== 'pack'; };
      formule.addEventListener('change', accorder); accorder();
      const fichier = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/svg+xml', hidden: true, 'aria-label': `Logo de ${o.nom}` });
      fichier.addEventListener('change', async () => { const f = fichier.files[0]; if (!f) return; try { const image = await logoReduit(f); await faire('/api/stack/logo', { id: o.id, image }, 'Logo enregistré.'); } catch (e) { bulle(e.message, true); } });
      const enregistrer = () => faire('/api/stack/modifier', { id: o.id, nom: nom.value, site: site.value, admin: admin.value, phrase: phrase.value, type: type.value, categorie: categorie.value, usage: usage.value, domaine: domaine.value, notes: notes.value,
        formule: formule.value, montant: montant.value, annees_pack: pack.value, prelevement: prelevement.value, debut: debut.value, statut: statut.value, plan: plan.value, releve: releve.value,
        promo: promoFin.value && promoPrix.value !== '' ? { montant: promoPrix.value, jusqu_au: promoFin.value, nom: promoNom.value } : null }, `${nom.value || o.nom} est à jour.`).then((r) => { if (r) { etat.stackFiche = ''; pageOutils(); } });
      const siennes = d.factures.filter((f) => f.outil === o.id);
      return h('section', { class: 'carte pile' },
        h('header', { class: 'etage' }, h('div', { class: 'stk-titre' }, logoOutil(o, 'grand'), h('div', null, h('h2', { class: 'stk-nom' }, o.nom), h('p', { class: 'petit' }, [o.hote, o.categorie_nom].filter(Boolean).join(' · ')))),
          h('button', { class: 'bouton', type: 'button', onclick: () => { etat.stackFiche = ''; pageOutils(); } }, 'Retour à ma stack')),
        h('div', { class: 'rangee' }, fichier,
          h('button', { class: 'bouton', type: 'button', onclick: (e) => { e.currentTarget.disabled = true; faire('/api/stack/logos', { id: o.id }).then((r) => { if (r) bulle(r.trouves ? 'Logo officiel récupéré.' : 'Pas de logo trouvé pour ce site : importe une image.', !r.trouves); }); } }, 'Logo officiel'),
          h('button', { class: 'bouton', type: 'button', onclick: () => fichier.click() }, 'Importer une image')),
        h('h3', { class: 'wbn-sous' }, 'Général'),
        h('div', { class: 'stk-deux' }, champ('Nom', nom), champ('Adresse web', site), champ('Ce que fait l’outil, en une ligne', phrase), champ('Adresse d’administration', admin), champ('C’est…', type), champ('Usage', categorie), champ('Je l’utilise', usage), L.domaines.length ? champ('Pour quelle entreprise', domaine) : null),
        champ('Notes personnelles', notes),
        h('h3', { class: 'wbn-sous' }, 'Tarif et abonnement'),
        h('div', { class: 'stk-deux' }, champ('Formule', formule), h('label', { class: 'rubrique' }, libMontant, montant), lignePack, champ('Date d’un prélèvement', prelevement), champ('Abonné depuis (ou acheté le)', debut), champ('Statut', statut), champ('Nom de la formule', plan), champ('Intitulé sur le relevé bancaire', releve)),
        h('p', { class: 'petit' }, 'Une seule date de prélèvement suffit : les suivantes sont calculées. Jamais de numéro de compte ni de carte ici.'),
        h('details', null, h('summary', null, 'Promo de départ'), h('div', { class: 'stk-deux' }, champ('Prix en promo', promoPrix), champ('Jusqu’au', promoFin), champ('Nom', promoNom))),
        o.abonnement ? h('p', { class: 'petit' }, `Sur les 12 prochains mois : ${euros(o.sur_12_mois)}.`) : null,
        (o.anciens_tarifs || []).length ? h('p', { class: 'petit' }, `Anciens tarifs : ${o.anciens_tarifs.map((a) => `${euros(a.montant)} jusqu’au ${jourCourt(a.jusqu_au)}`).join(' · ')}`) : null,
        h('div', { class: 'rangee' }, h('button', { class: 'bouton plein', type: 'button', onclick: enregistrer }, 'Enregistrer'),
          h('button', { class: 'relire', type: 'button', onclick: () => faire('/api/stack/modifier', { id: o.id, archive: !o.archive }, o.archive ? 'Outil remis dans ta stack.' : 'Outil archivé : il reste dans tes archives.').then(() => { etat.stackFiche = ''; pageOutils(); }) }, o.archive ? 'Sortir des archives' : 'Archiver (fin de souscription)'),
          h('button', { class: 'relire', type: 'button', onclick: () => { if (window.confirm(`Retirer ${o.nom} de ta stack ? Ses factures restent, et il est gardé dans les archives de ton Brain.`)) { etat.stackFiche = ''; faire('/api/stack/retirer', { id: o.id }, `${o.nom} est retiré.`); } } }, 'Retirer de ma stack')),
        h('h3', { class: 'wbn-sous' }, `Factures (${siennes.length})`),
        siennes.length ? h('p', { class: 'petit' }, `${siennes.length} facture(s), ${euros(siennes.reduce((s, f) => s + (f.montant || 0), 0))} au total. Tout est dans l’onglet Factures.`) : h('p', { class: 'petit' }, 'Aucune facture pour cet outil. Va dans l’onglet Factures → « Chercher dans mes mails ».'));
    };

    // ----- Ajouter à ma stack -----
    const ajout = async () => {
      const mode = ['catalogue', 'autre', 'app'].includes(etat.stackAjout) ? etat.stackAjout : 'catalogue';
      const modes = h('div', { class: 'stk-onglets' }, [['catalogue', 'Catalogue'], ['autre', 'Autre outil'], ['app', 'Mon app']].map(([id, nom]) => h('button', { class: 'stk-onglet', type: 'button', 'aria-selected': String(id === mode), onclick: () => { etat.stackAjout = id; pageOutils(); } }, nom)));
      let contenu;
      if (mode === 'catalogue') {
        const zone = h('div', { class: 'stk-grille' }); const q = saisie('', { type: 'search', placeholder: 'Canva, emailing, tunnel de vente…', 'aria-label': 'Chercher dans le catalogue' });
        const montrer = async () => {
          const r = await appel(`/api/stack/catalogue?q=${encodeURIComponent(q.value)}`);
          zone.replaceChildren(...(r.outils.length ? r.outils.map((c) => h('article', { class: 'stk-carte' }, h('div', { class: 'stk-titre' }, logoOutil({ nom: c.nom, couleur: c.couleur }), h('div', null, h('div', { class: 'stk-nom-court' }, c.nom), h('div', { class: 'petit' }, c.site))),
            h('p', { class: 'petit' }, c.phrase),
            c.dans_la_stack ? h('span', { class: 'etiquette ok' }, 'Dans ma stack') : h('button', { class: 'bouton', type: 'button', onclick: async (e) => { e.currentTarget.disabled = true; try { const o = await appel('/api/stack/ajouter', { catalogue: c.slug }); bulle(`${o.nom} est dans ta stack. Renseigne son tarif.`); etat.stackAjout = false; etat.stackFiche = o.id; await pageOutils(); } catch (err) { bulle(err.message, true); e.currentTarget.disabled = false; } } }, 'Ajouter')))
            : [h('p', { class: 'vide' }, 'Rien dans le catalogue. Passe par « Autre outil ».')]));
        };
        let minuteur; q.addEventListener('input', () => { clearTimeout(minuteur); minuteur = setTimeout(montrer, 200); });
        await montrer(); contenu = [q, zone];
      } else {
        const nom = saisie('', { maxlength: '80', placeholder: mode === 'app' ? 'Le nom de ton app' : 'Le nom de l’outil', 'aria-label': 'Nom' }); const site = saisie('', { placeholder: 'son-site.com', 'aria-label': 'Adresse web' });
        contenu = [h('div', { class: 'stk-deux' }, champ('Nom', nom), champ('Adresse web', site)),
          h('div', null, h('button', { class: 'bouton plein', type: 'button', onclick: async (e) => { e.currentTarget.disabled = true; try { const o = await appel('/api/stack/ajouter', { nom: nom.value, site: site.value, type: mode === 'app' ? 'app' : 'outil' }); bulle(`${o.nom} est dans ta stack.`); etat.stackAjout = false; etat.stackFiche = o.id; await pageOutils(); } catch (err) { bulle(err.message, true); e.currentTarget.disabled = false; } } }, mode === 'app' ? 'Ajouter mon app' : 'Ajouter l’outil'))];
      }
      return h('section', { class: 'carte pile' }, h('header', { class: 'etage' }, h('h2', null, 'Ajouter à ma stack'), h('button', { class: 'bouton', type: 'button', onclick: () => { etat.stackAjout = false; pageOutils(); } }, 'Retour à ma stack')), modes, ...contenu);
    };

    // ----- Ma stack -----
    const carteOutil = (o) => {
      let prix;
      if (o.abonnement) prix = h('div', { class: 'stk-prix' }, h('span', { class: 'petit' }, 'Prochain prélèvement'), h('span', { class: 'stk-montant' }, euros(o.prochain ? o.prochain.montant : o.prix), h('small', null, ` ${o.formule === 'pack' ? `pour ${o.annees_pack || 2} ans` : SUFFIXES[o.formule] || ''}`)),
        h('span', { class: 'petit' }, o.prochain ? `${jourCourt(o.prochain.date)} · ${o.prochain.jours === 0 ? 'aujourd’hui' : `dans ${o.prochain.jours} j`}` : 'date à renseigner'), h('span', { class: 'petit' }, `${euros(o.sur_12_mois)} sur 12 mois`),
        o.promo && o.promo.jusqu_au > new Date().toLocaleDateString('sv-SE') ? h('span', { class: 'etiquette accent' }, `Promo jusqu’au ${jourCourt(o.promo.jusqu_au)} → ${euros(o.montant)}`) : null);
      else if (o.a_vie) prix = h('div', { class: 'stk-prix' }, h('span', { class: 'etiquette ok' }, 'Payé à vie'), o.montant ? h('span', { class: 'petit' }, euros(o.montant)) : null);
      else if (o.formule === 'gratuit') prix = h('div', { class: 'stk-prix' }, h('span', { class: 'etiquette' }, 'Gratuit'));
      else if (o.type === 'app') prix = h('div', { class: 'stk-prix' }, h('span', { class: 'etiquette' }, 'Mon app'));
      else if (o.statut && o.statut !== 'actif') prix = h('div', { class: 'stk-prix' }, h('span', { class: 'etiquette retard' }, o.statut === 'pause' ? 'En pause' : 'Résilié'));
      else prix = h('div', { class: 'stk-prix' }, h('button', { class: 'relire', type: 'button', onclick: () => { etat.stackFiche = o.id; pageOutils(); } }, 'Renseigner le tarif'));
      const a = h('article', { class: 'stk-carte' },
        h('div', { class: 'stk-titre' }, logoOutil(o), h('div', { class: 'stk-qui' }, h('div', { class: 'stk-nom-court' }, o.nom), h('div', { class: 'petit' }, o.hote || '')),
          h('button', { class: `stk-coeur${o.favori ? ' oui' : ''}`, type: 'button', 'aria-pressed': String(Boolean(o.favori)), 'aria-label': o.favori ? `Retirer ${o.nom} des favoris` : `Mettre ${o.nom} en favori`, onclick: () => faire('/api/stack/modifier', { id: o.id, favori: !o.favori }) }, o.favori ? '♥' : '♡')),
        h('p', { class: 'petit stk-phrase' }, o.phrase || 'Ajoute une description d’une ligne'),
        h('div', { class: 'rangee' }, h('span', { class: 'etiquette' }, o.categorie_nom), o.usage === 'rarement' && o.abonnement ? h('span', { class: 'etiquette retard' }, 'Peu utilisé') : null, o.domaine ? h('span', { class: 'etiquette' }, (L.domaines.find((x) => x.id === o.domaine) || { nom: '' }).nom) : null),
        prix,
        h('div', { class: 'rangee' }, h('button', { class: 'relire', type: 'button', onclick: () => { etat.stackFiche = o.id; pageOutils(); } }, 'Modifier'), o.site ? h('a', { class: 'relire', href: o.site, target: '_blank', rel: 'noopener noreferrer' }, 'Ouvrir') : null));
      a.style.setProperty('--teinte', o.couleur); return a;
    };
    const maStack = () => {
      const actifs = d.outils.filter((o) => !o.archive);
      const FILTRES = [['tout', 'Tout', () => true], ['abonnements', 'Abonnements', (o) => o.abonnement], ['a-vie', 'Payés à vie', (o) => o.a_vie], ['gratuits', 'Gratuits', (o) => o.formule === 'gratuit'], ['apps', 'Mes apps', (o) => o.type === 'app'], ['favoris', 'Favoris', (o) => o.favori], ['peu', 'Peu ou plus utilisés', (o) => o.usage === 'rarement' || (o.statut && o.statut !== 'actif')]];
      const zone = h('div', { class: 'pile' }); const q = saisie(etat.stackRecherche || '', { type: 'search', placeholder: 'Rechercher un outil ou une app…', 'aria-label': 'Rechercher un outil' });
      const cat = choix(L.categories, etat.stackCategorie, 'Filtrer par usage', 'Tous les usages');
      const pastilles = h('div', { class: 'stk-pastilles', role: 'group', 'aria-label': 'Filtrer' });
      const section = (titre, liste, note) => (liste.length ? h('section', { class: 'pile serre' }, h('h3', { class: 'wbn-sous' }, `${titre} (${liste.length})${note ? ` · ${note}` : ''}`), h('div', { class: 'stk-grille' }, liste.map(carteOutil))) : null);
      const dessiner = () => {
        const f = FILTRES.find((x) => x[0] === etat.stackFiltre) || FILTRES[0]; const n = q.value.trim().toLowerCase();
        const garde = (o) => f[2](o) && (!cat.value || o.categorie === cat.value) && (!n || `${o.nom} ${o.hote} ${o.phrase || ''} ${o.categorie_nom}`.toLowerCase().includes(n));
        pastilles.replaceChildren(...FILTRES.map(([id, nom, test]) => h('button', { class: 'stk-pastille', type: 'button', 'aria-pressed': String(id === f[0]), onclick: () => { etat.stackFiltre = id; dessiner(); } }, `${nom} `, h('b', null, String(actifs.filter(test).length)))));
        const l = actifs.filter(garde); const tri = (a, b) => (a.prochain ? a.prochain.date : '9999').localeCompare(b.prochain ? b.prochain.date : '9999') || b.mensuel - a.mensuel;
        const autres = l.filter((o) => !o.abonnement && !o.a_vie && o.formule !== 'gratuit' && o.type !== 'app');
        const blocs = [section('Abonnements', l.filter((o) => o.abonnement).sort(tri), `${euros(l.reduce((s, o) => s + o.mensuel, 0))} par mois`), section('Payés à vie', l.filter((o) => o.a_vie)), section('Gratuits', l.filter((o) => o.formule === 'gratuit' && o.type !== 'app')),
          section('Tarif à renseigner ou en pause', autres, 'Gratuit, abonnement ou payé à vie ?'), section('Mes apps', l.filter((o) => o.type === 'app' && !o.abonnement && !o.a_vie)), section('Archives', f[0] === 'tout' && !n && !cat.value ? d.outils.filter((o) => o.archive) : [])].filter(Boolean);
        zone.replaceChildren(...(blocs.length ? blocs : [h('div', { class: 'carte' }, h('p', { class: 'vide' }, actifs.length ? 'Aucun outil ne correspond.' : 'Compose ta stack technique : ajoute les outils que tu utilises, leur coût et leurs factures.'), actifs.length ? null : h('button', { class: 'bouton plein', type: 'button', onclick: () => { etat.stackAjout = 'catalogue'; pageOutils(); } }, 'Ajouter mes outils'))]));
      };
      q.addEventListener('input', () => { etat.stackRecherche = q.value; dessiner(); }); cat.addEventListener('change', () => { etat.stackCategorie = cat.value; dessiner(); }); dessiner();
      return [h('div', { class: 'grille g-4' }, tuile(euros(t.mensuel), 'Coût par mois', `${euros(t.annuel)} par an`), tuile(t.prochain ? euros(t.prochain.montant) : '—', 'Prochain prélèvement', prochain), tuile(String(actifs.filter((o) => o.type !== 'app').length), 'Outils', `${t.abonnements} abonnement(s) · ${t.a_vie} à vie · ${t.gratuits} gratuit(s)`), tuile(String(t.apps), 'Mes apps', 'Les apps que tu as créées')),
        h('div', { class: 'stk-barre' }, q, cat, h('button', { class: 'bouton plein', type: 'button', onclick: () => { etat.stackAjout = 'catalogue'; pageOutils(); } }, 'Ajouter')),
        pastilles,
        d.sans_logo ? h('div', { class: 'stk-bandeau' }, h('span', null, `${d.sans_logo} outil(s) sans logo.`), h('button', { class: 'bouton', type: 'button', onclick: (e) => { e.currentTarget.disabled = true; e.currentTarget.textContent = 'Recherche…'; faire('/api/stack/logos', {}).then((r) => { if (r) bulle(r.trouves ? `${r.trouves} logo(s) récupéré(s).` : 'Aucun logo trouvé : importe une image depuis la fiche de l’outil.', !r.trouves); }); } }, 'Récupérer les logos officiels')) : null,
        zone];
    };

    // ----- Coûts & abonnements -----
    const barre = (part, couleur) => { const b = h('span', { class: 'stk-jauge' }, h('i')); b.firstChild.style.width = `${Math.max(2, Math.round(part * 100))}%`; if (couleur) b.firstChild.style.background = couleur; return b; };
    const couts = () => {
      const p = d.previsionnel; const maxP = Math.max(1, ...p.lignes.map((l) => l.total)); const charge = p.lignes.reduce((a, b) => (b.total > a.total ? b : a), p.lignes[0]);
      const ouvert = p.lignes.find((l) => l.periode === etat.stackMois) || null;
      const colonnes = h('div', { class: 'stk-colonnes' }, p.lignes.map((l) => { const c = h('button', { class: `stk-colonne${ouvert && ouvert.periode === l.periode ? ' choisie' : ''}`, type: 'button', title: `${moisLong(l.periode)} : ${euros(l.total)}`, 'aria-label': `${moisLong(l.periode)} : ${euros(l.total)}`, onclick: () => { etat.stackMois = etat.stackMois === l.periode ? '' : l.periode; pageOutils(); } }, h('i'), h('span', null, moisCourt(l.periode))); c.firstChild.style.height = `${Math.max(3, Math.round((l.total / maxP) * 100))}%`; return c; }));
      const maxC = Math.max(1, ...d.par_categorie.map((c) => c.montant)); const abos = d.outils.filter((o) => o.abonnement).sort((a, b) => b.mensuel - a.mensuel); const maxO = Math.max(1, ...abos.map((o) => o.mensuel));
      const maxD = Math.max(1, ...d.depenses.map((x) => Math.max(x.reel, x.prevu)));
      return [h('div', { class: 'grille g-4' }, tuile(euros(t.mensuel), 'Par mois'), tuile(euros(t.sur_12_mois), 'Par an', '12 prochains mois, promos comprises'), tuile(String(t.abonnements), 'Abonnements', t.paye_a_vie ? `${euros(t.paye_a_vie)} déjà payés à vie` : ''), tuile(t.prochain ? euros(t.prochain.montant) : '—', 'Prochain prélèvement', prochain)),
        h('div', { class: 'grille g-2' },
          h('section', { class: 'carte' }, h('h2', null, 'Par usage'), d.par_categorie.length ? h('ul', { class: 'liste' }, d.par_categorie.map((c) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, c.nom), barre(c.montant / maxC, c.couleur)), h('b', null, euros(c.montant))))) : h('p', { class: 'vide' }, 'Aucun abonnement payant pour le moment.')),
          h('section', { class: 'carte' }, h('h2', null, 'Par outil'), abos.length ? h('ul', { class: 'liste' }, abos.slice(0, 10).map((o) => h('li', { class: 'ligne' }, logoOutil(o, 'mini'), h('div', { class: 'corps' }, h('div', { class: 'titre' }, o.nom), barre(o.mensuel / maxO, o.couleur)), h('b', null, `${euros(o.mensuel)} / mois`)))) : h('p', { class: 'vide' }, 'Renseigne le tarif de tes outils dans « Ma stack ».'))),
        h('section', { class: 'carte pile' }, h('h2', null, 'Prévisionnel des prélèvements'), h('p', { class: 'petit' }, `${euros(p.total)} sur 12 mois. Mois le plus chargé : ${moisLong(charge.periode)} (${euros(charge.total)}). Clique sur un mois pour voir le détail.`), colonnes,
          ouvert ? h('div', null, h('h3', { class: 'wbn-sous' }, `${moisLong(ouvert.periode)} · ${euros(ouvert.total)}`), ouvert.postes.length ? h('ul', { class: 'liste' }, ouvert.postes.map((x) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, x.outil), h('div', { class: 'detail' }, jourCourt(x.date))), h('b', null, euros(x.montant))))) : h('p', { class: 'vide' }, 'Aucun prélèvement ce mois-là.')) : null,
          p.sans_date.length ? h('p', { class: 'petit' }, `Sans date de prélèvement, donc absents du prévisionnel : ${p.sans_date.map((x) => `${x.outil} (${euros(x.mensuel)} / mois)`).join(', ')}.`) : null),
        h('section', { class: 'carte pile' }, h('h2', null, '12 derniers mois'), h('p', { class: 'petit' }, 'Ce que disent tes factures, à côté du coût prévu.'),
          h('ul', { class: 'liste' }, d.depenses.map((x) => h('li', { class: 'ligne' }, h('div', { class: 'stk-mois' }, moisLong(x.periode)), h('div', { class: 'corps' }, barre(x.reel / maxD), h('div', { class: 'detail' }, `Prévu : ${euros(x.prevu)}`)), h('b', null, euros(x.reel)))))),
        h('section', { class: 'carte' }, h('h2', null, 'Mes abonnements'), abos.length ? h('ul', { class: 'liste' }, abos.map((o) => h('li', { class: 'ligne' }, logoOutil(o, 'mini'), h('div', { class: 'corps' }, h('div', { class: 'titre' }, o.nom), h('div', { class: 'detail' }, [L.formules.find((x) => x.id === o.formule).nom, o.plan, o.prochain ? `prochain prélèvement le ${jourCourt(o.prochain.date)}` : 'date à renseigner', o.releve ? `relevé : ${o.releve}` : ''].filter(Boolean).join(' · '))),
          h('b', null, `${euros(o.mensuel)} / mois`), h('button', { class: 'relire', type: 'button', onclick: () => { etat.stackVue = 'stack'; etat.stackFiche = o.id; pageOutils(); } }, 'Modifier')))) : h('p', { class: 'vide' }, 'Aucun abonnement.'))];
    };

    // ----- Factures -----
    const factures = () => {
      const tous = [{ id: '', nom: 'À attribuer' }, ...d.outils.map((o) => ({ id: o.id, nom: o.nom }))];
      const trouvees = etat.stackTrouvees; let recherche = null;
      if (trouvees) {
        const lignes = trouvees.trouvees.map((x) => {
          const coche = h('input', { type: 'checkbox', disabled: x.deja, 'aria-label': `Récupérer ${x.nom_fichier}` }); coche.checked = !x.deja && Boolean(x.outil);
          const outil = h('select', { class: 'champ mini', 'aria-label': 'Outil' }, tous.map((o) => h('option', { value: o.id }, o.nom))); outil.value = x.outil || '';
          const mois = saisie(x.periode, { type: 'month', class: 'champ mini', 'aria-label': 'Mois' }); const montant = saisie(x.montant || '', { class: 'champ mini stk-etroit', inputmode: 'decimal', placeholder: '€', 'aria-label': 'Montant TTC' });
          return { x, coche, outil, mois, montant, el: h('li', { class: 'ligne haut' }, coche, h('div', { class: 'corps' }, h('div', { class: 'titre' }, x.nom_fichier, x.deja ? h('span', { class: 'etiquette ok' }, 'Déjà récupérée') : null), h('div', { class: 'detail' }, `${x.de.replace(/<[^>]*>/g, '').trim()} · ${x.objet} · ${jourCourt(x.date)} · ${x.compte}`),
            x.deja ? null : h('div', { class: 'bas' }, outil, mois, montant))) };
        });
        const prendre = h('button', { class: 'bouton plein', type: 'button', onclick: async () => {
          const c = lignes.filter((l) => l.coche.checked).map((l) => ({ compte: l.x.compte, message: l.x.message, piece: l.x.piece, nom_fichier: l.x.nom_fichier, outil: l.outil.value, periode: l.mois.value, montant: l.montant.value }));
          if (!c.length) { bulle('Coche au moins une facture.', true); return; }
          prendre.disabled = true; prendre.textContent = 'Récupération…';
          try { const r = await appel('/api/stack/factures/recuperer', { choix: c }); bulle(`${r.rangees.length} facture(s) rangée(s) dans ton Brain${r.ecartees.length ? `, ${r.ecartees.length} écartée(s) : ${r.ecartees.map((e) => e.raison).join(' ; ')}` : ''}.`, !r.rangees.length); etat.stackTrouvees = null; await pageOutils(); } catch (e) { bulle(e.message, true); prendre.disabled = false; prendre.textContent = 'Récupérer les factures cochées'; }
        } }, 'Récupérer les factures cochées');
        recherche = h('section', { class: 'carte pile' }, h('header', { class: 'etage' }, h('h2', null, `Trouvé dans tes mails (${trouvees.trouvees.length})`), h('button', { class: 'relire', type: 'button', onclick: () => { etat.stackTrouvees = null; pageOutils(); } }, 'Fermer')),
          h('p', { class: 'petit' }, trouvees.comptes.length ? `Boîtes regardées : ${trouvees.comptes.join(', ')}. Rien n’est téléchargé tant que tu n’as pas cliqué sur « Récupérer ». Le montant est une proposition : relis-le.` : 'Aucune boîte mail n’est reliée à Jarvis. Relie-la dans Mails.'),
          trouvees.erreurs.map((e) => h('p', { class: 'etiquette retard' }, `${e.compte} : ${e.message}`)),
          lignes.length ? h('ul', { class: 'liste' }, lignes.map((l) => l.el)) : h('p', { class: 'vide' }, 'Aucune pièce jointe qui ressemble à une facture sur les 12 derniers mois.'),
          lignes.some((l) => !l.x.deja) ? h('div', null, prendre) : null);
      }
      const chercher = h('button', { class: 'bouton plein', type: 'button', onclick: async () => { chercher.disabled = true; chercher.textContent = 'Je regarde tes mails…'; try { etat.stackTrouvees = await appel('/api/stack/factures/chercher'); await pageOutils(); } catch (e) { bulle(e.message, true); chercher.disabled = false; chercher.textContent = 'Chercher dans mes mails'; } } }, 'Chercher dans mes mails');
      const depot = h('input', { type: 'file', accept: 'application/pdf,image/png,image/jpeg,image/webp', multiple: true, hidden: true, 'aria-label': 'Déposer des factures' });
      depot.addEventListener('change', async () => {
        let faites = 0;
        for (const f of [...depot.files].slice(0, 20)) {
          const m = /(20\d{2})[-_. ]?(0[1-9]|1[0-2])/.exec(f.name); const periode = m ? `${m[1]}-${m[2]}` : new Date(f.lastModified || Date.now()).toLocaleDateString('sv-SE').slice(0, 7);
          try { const r = await fetch(`/api/stack/factures/deposer?${new URLSearchParams({ nom: f.name, periode })}`, { method: 'POST', headers: { 'x-brain-code': code, 'content-type': 'application/octet-stream' }, body: f }); const j = await r.json(); if (!r.ok) throw new Error(j.erreur || 'Dépôt refusé.'); faites += 1; } catch (e) { bulle(`${f.name} : ${e.message}`, true); }
        }
        if (faites) bulle(`${faites} facture(s) déposée(s). Attribue-les à un outil.`); await pageOutils();
      });
      const annees = [...new Set(d.factures.map((f) => f.periode.slice(0, 4)))].sort().reverse();
      const an = h('select', { class: 'champ mini', 'aria-label': 'Année' }, h('option', { value: '' }, 'Toutes les années'), annees.map((a) => h('option', { value: a }, a))); an.value = annees.includes(etat.stackAn) ? etat.stackAn : '';
      const quel = h('select', { class: 'champ mini', 'aria-label': 'Outil' }, h('option', { value: '*' }, 'Tous les outils'), tous.map((o) => h('option', { value: o.id }, o.nom))); quel.value = etat.stackQuel === undefined ? '*' : etat.stackQuel;
      const q = saisie(etat.stackFactureQ || '', { type: 'search', placeholder: 'Retrouver une facture : outil, fournisseur, mois, montant…', 'aria-label': 'Retrouver une facture' });
      const zone = h('div');
      const dessiner = () => {
        const n = q.value.trim().toLowerCase();
        const l = d.factures.filter((f) => (!an.value || f.periode.startsWith(an.value)) && (quel.value === '*' || f.outil === quel.value) && (!n || `${f.outil_nom} ${f.fournisseur} ${f.nom_fichier} ${f.periode} ${moisLong(f.periode)} ${f.montant}`.toLowerCase().includes(n)));
        zone.replaceChildren(h('p', { class: 'petit' }, `${l.length} facture(s) · ${euros(l.reduce((s, f) => s + (f.montant || 0), 0))}`),
          l.length ? h('ul', { class: 'liste' }, l.map((f) => {
            if (etat.stackFacture === f.id) {
              const outil = h('select', { class: 'champ mini', 'aria-label': 'Outil' }, tous.map((o) => h('option', { value: o.id }, o.nom))); outil.value = f.outil || '';
              const mois = saisie(f.periode, { type: 'month', class: 'champ mini', 'aria-label': 'Mois' }); const montant = saisie(f.montant || '', { class: 'champ mini stk-etroit', inputmode: 'decimal', 'aria-label': 'Montant TTC' });
              return h('li', { class: 'ligne haut' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, f.nom_fichier), h('div', { class: 'bas' }, outil, mois, montant,
                h('button', { class: 'bouton', type: 'button', onclick: () => { etat.stackFacture = ''; faire('/api/stack/factures/modifier', { id: f.id, outil: outil.value, periode: mois.value, montant: montant.value }, 'Facture mise à jour.'); } }, 'Enregistrer'), h('button', { class: 'relire', type: 'button', onclick: () => { etat.stackFacture = ''; dessiner(); } }, 'Annuler'))));
            }
            const o = d.outils.find((x) => x.id === f.outil);
            return h('li', { class: 'ligne' }, o ? logoOutil(o, 'mini') : logoOutil({ nom: f.outil_nom || '?', couleur: '#94a3b8' }, 'mini'),
              h('div', { class: 'corps' }, h('div', { class: 'titre' }, o ? o.nom : (f.outil_nom || 'À attribuer'), !f.outil ? h('span', { class: 'etiquette retard' }, 'À attribuer') : null), h('div', { class: 'detail' }, [moisLong(f.periode), f.nom_fichier, f.source === 'mail' ? 'reçue par mail' : 'déposée'].filter(Boolean).join(' · '))),
              h('b', null, f.montant ? euros(f.montant) : '—'),
              h('span', { class: 'actions' }, f.a_un_fichier ? h('a', { class: 'relire', href: `/api/stack/facture?id=${encodeURIComponent(f.id)}&code=${code}`, target: '_blank', rel: 'noopener noreferrer' }, 'Ouvrir') : null,
                h('button', { class: 'relire', type: 'button', onclick: () => { etat.stackFacture = f.id; dessiner(); } }, 'Modifier'),
                h('button', { class: 'relire', type: 'button', onclick: () => { if (window.confirm(`Retirer ${f.nom_fichier} de la liste ? Le fichier est gardé dans les archives de ton Brain.`)) faire('/api/stack/factures/retirer', { id: f.id }, 'Facture retirée.'); } }, 'Retirer')));
          })) : h('p', { class: 'vide' }, d.factures.length ? 'Aucune facture ne correspond.' : 'Aucune facture pour le moment. Clique sur « Chercher dans mes mails » : Jarvis retrouve celles que tu as reçues.'));
      };
      an.addEventListener('change', () => { etat.stackAn = an.value; dessiner(); }); quel.addEventListener('change', () => { etat.stackQuel = quel.value; dessiner(); }); q.addEventListener('input', () => { etat.stackFactureQ = q.value; dessiner(); }); dessiner();
      return [h('div', { class: 'rangee' }, chercher, depot, h('button', { class: 'bouton', type: 'button', onclick: () => depot.click() }, 'Déposer des factures'), h('span', { class: 'petit' }, 'Les factures sont rangées dans ton Brain, par année.')), recherche,
        h('section', { class: 'carte pile' }, h('h2', null, 'Mes factures'), h('div', { class: 'stk-barre' }, q, an, quel), zone)];
    };

    // ----- Audit -----
    const NIVEAUX = { alerte: ['Alerte', 'danger'], surveiller: ['À surveiller', 'retard'], economie: ['Économie possible', 'accent'], 'a-faire': ['À faire', ''], info: ['À savoir', ''], bien: ['Bien', 'ok'] };
    const auditVue = async () => {
      const a = await appel('/api/stack/audit');
      const ca = saisie(a.chiffre_affaires || '', { inputmode: 'decimal', placeholder: '0', 'aria-label': 'Ton chiffre d’affaires mensuel en euros' });
      const jauge = h('div', { class: `stk-score${a.score >= 80 ? ' bon' : a.score >= 60 ? ' moyen' : ' bas'}` }, h('b', null, String(a.score)), h('span', null, '/ 100'));
      return [h('div', { class: 'grille g-2' },
        h('section', { class: 'carte pile' }, h('h2', null, 'Santé de ta stack technique'), jauge, h('p', { class: 'petit' }, 'Le score baisse avec les doublons payants, les outils payés mais peu utilisés, et une stack trop lourde pour ton chiffre d’affaires.')),
        h('section', { class: 'carte pile' }, h('h2', null, 'Ton repère'), champ('Ton chiffre d’affaires mensuel (€)', ca), h('div', null, h('button', { class: 'bouton', type: 'button', onclick: () => faire('/api/stack/chiffre-affaires', { montant: ca.value }, 'Repère mis à jour.') }, 'Enregistrer')),
          h('div', { class: 'paire' }, h('span', null, 'Stack / mois'), h('span', null, euros(a.mensuel))), h('div', { class: 'paire' }, h('span', null, 'Budget repère (10 %)'), h('span', null, a.chiffre_affaires ? euros(a.budget) : '—')), h('div', { class: 'paire' }, h('span', null, 'Marge'), h('span', null, a.chiffre_affaires ? euros(a.marge) : '—')),
          a.economie_possible ? h('div', { class: 'paire' }, h('span', null, 'Économie possible'), h('span', null, `${euros(a.economie_possible)} / mois`)) : null)),
        h('section', { class: 'carte' }, h('h2', null, 'Constats'), h('ul', { class: 'liste' }, a.constats.map((c) => h('li', { class: 'ligne haut' }, h('span', { class: `etiquette ${NIVEAUX[c.niveau][1]}` }, NIVEAUX[c.niveau][0]), h('div', { class: 'corps' }, h('div', { class: 'titre' }, c.titre), h('div', { class: 'detail' }, c.detail))))))];
    };

    // ----- Connexions : ce qui est branché à l'assistant, et les applis du registre -----
    const connexions = async () => {
      const [r, applis] = await Promise.all([appel('/api/registre'), appel('/api/applis')]);
      const classe = (e) => (e === 'connecte' ? 'ok' : e === 'expire' ? 'danger' : '');
      return [h('div', { class: 'grille g-2' },
        h('section', { class: 'carte' }, h('h2', null, 'Outils connectés'), r.outils.length ? h('ul', { class: 'liste' }, r.outils.map((o) => h('li', { class: 'ligne' },
          h('div', { class: 'corps' }, h('div', { class: 'titre' }, o.nom), h('div', { class: 'detail' }, o.sert_a || o['sert-a'] || '')), h('span', { class: `etiquette ${classe(o.etat)}` }, o.etat === 'connecte' ? 'Connecté' : o.etat === 'expire' ? 'Expiré' : 'À finir'))))
          : h('p', { class: 'vide' }, 'Aucun outil connecté. Dis à ton assistant : « connecte mes outils ».')),
        h('section', { class: 'carte' }, h('h2', null, 'Applis'), applis.length ? h('ul', { class: 'liste' }, applis.map((a) => h('li', { class: 'ligne' },
          h('div', { class: 'corps' }, h('div', { class: 'titre' }, a.titre), h('div', { class: 'detail' }, [a.plateforme, a.statut, a.cout_mensuel ? `${fr(a.cout_mensuel)} € / mois` : ''].filter(Boolean).join(' · '))),
          a.adresse ? h('a', { class: 'lien', href: a.adresse, target: '_blank', rel: 'noopener noreferrer' }, 'Ouvrir') : null)))
          : h('p', { class: 'vide' }, 'Aucune appli enregistrée. Le registre des applis fait partie du pack ERP.')))];
    };

    const ouverte = d.outils.find((o) => o.id === etat.stackFiche);
    if (vue === 'stack' && ouverte) corps = [fiche(ouverte)];
    else if (vue === 'stack' && etat.stackAjout) corps = [await ajout()];
    else if (vue === 'stack') corps = maStack();
    else if (vue === 'couts') corps = couts();
    else if (vue === 'factures') corps = factures();
    else if (vue === 'audit') corps = await auditVue();
    else corps = await connexions();
    scene().replaceChildren(...[entete('Mes outils', 'Ta stack technique : les outils que tu utilises et les apps que tu as créées, leur coût, tes factures et l’audit pour éviter les doublons.'), onglets, ...corps].filter(Boolean));
  }

  // ---------- Confiance : ses règles, et ce que l'assistant a fait dans ses applications ----------
  const ACTION = { envoyer: 'Envoyer', publier: 'Publier', payer: 'Payer', supprimer: 'Supprimer', modifier: 'Modifier', lire: 'Lire', brouillon: 'Brouillon', regles: 'Tes règles', tout: 'Toute action' };
  const STATUT = { fait: ['Fait', 'ok'], question: ['Demandé', ''], 'sans-suite': ['Demandé, pas parti', ''], refuse: ['Refusé', ''], echec: ['Erreur, pas parti', ''], incertain: ['Incertain : à vérifier', 'retard'], 'en-cours': ['En cours', ''], 'pas-fait': ['Vérifié : pas parti', ''] };
  async function pageConfiance() {
    if (!etat.general) await rafraichir();
    const c = await appel('/api/confiance'); const g = etat.general;
    const outilLisible = (o) => String(o).replace(/^mcp__/, '').replace(/__/g, ' · ').replace(/_/g, ' ');
    const pause = h('input', { type: 'checkbox' }); pause.checked = !c.pause;
    pause.addEventListener('change', async () => { try { await appel('/api/relances/pause', { pause: !pause.checked }); bulle(pause.checked ? 'Les relances reprennent.' : 'Relances en pause.'); } catch (e) { bulle(e.message, true); pause.checked = !pause.checked; } });
    const ACCORD = { 'en-attente': ['Attend ton accord', 'haute'], approuve: ['Oui : part une fois', 'ok'], refuse: ['Non', ''], utilise: ['Parti', 'ok'], expire: ['Expiré', ''] };
    const repondreAccord = async (a, oui) => {
      try { await appel('/api/accords/repondre', { id: a.id, oui }); bulle(oui ? 'Oui : l\'action pourra partir une fois, dans les 48 heures.' : 'Non : l\'action ne partira pas.'); await pageConfiance(); } catch (x) { bulle(x.message, true); }
    };
    const ligneAccord = (a) => { const [nom, classe] = ACCORD[a.statut] || [a.statut, '']; return h('li', { class: 'ligne' }, h('div', { class: 'corps' },
      h('div', { class: 'titre' }, `${ACTION[a.action] || a.action}${a.cible ? ` → ${a.cible}` : ''}`),
      h('div', { class: 'detail' }, `${jourLisible(a.date)} · ${outilLisible(a.outil)} · ${a.origine}${a.mission ? ` · mission ${a.mission.split('/').pop()}` : ''}`),
      a.pourquoi ? h('div', { class: 'detail' }, a.pourquoi) : null,
      a.statut === 'en-attente' && a.apercu ? h('details', null, h('summary', null, 'Voir exactement ce qui partira'), h('pre', { class: 'code' }, a.apercu)) : null,
      a.statut === 'en-attente' ? h('div', { class: 'bas' },
        h('button', { class: 'bouton plein', type: 'button', onclick: () => repondreAccord(a, true) }, a.action === 'payer' ? 'Oui (je confirmerai le paiement)' : 'Oui, une fois'),
        h('button', { class: 'bouton', type: 'button', onclick: () => repondreAccord(a, false) }, 'Non')) : null),
      h('span', { class: `etiquette ${classe}` }, nom)); };
    const enAttente = (c.accords || []).filter((a) => a.statut === 'en-attente');
    const ligneRegle = (r) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, `« ${r.texte} »`), h('div', { class: 'detail' }, [ACTION[r.action] || r.action, r.outil, r.cible].filter(Boolean).join(' · '))), h('span', { class: `etiquette${r.effet === 'demander' ? ' haute' : ' ok'}` }, r.effet === 'demander' ? 'Toujours demander' : 'Sans demander'));
    scene().replaceChildren(entete('Confiance', `Ce que ${g.assistant} a le droit de faire, et ce qu'il a fait.`),
      h('section', { class: 'carte' }, h('h2', null, `En attente de ton accord${enAttente.length ? ` · ${enAttente.length}` : ''}`),
        (c.accords || []).length ? h('ul', { class: 'liste' }, c.accords.slice(0, 15).map(ligneAccord)) : h('p', { class: 'vide' }, 'Rien n\'attend ton accord. Quand une routine ou un agent prépare un envoi, une publication, un paiement ou une suppression sans toi, il arrive ici.'),
        h('p', { class: 'petit' }, 'Un oui laisse partir exactement cette action, une seule fois, dans les 48 heures. Un paiement te redemande toujours de confirmer. Sans réponse, la demande expire au bout de 7 jours.')),
      h('div', { class: 'grille g-2' },
        h('div', { class: 'pile' },
          h('section', { class: 'carte' }, h('h2', null, 'La règle de base'),
            h('ul', { class: 'liste' }, ['Lire et préparer : oui.', 'Envoyer, publier, supprimer : ton accord, à chaque fois.', 'Payer : ton accord, toujours.', 'Seul, dans une routine : il prépare et propose, il n\'agit pas.'].map((t) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, t))))),
          h('section', { class: 'carte' }, h('h2', null, 'Tes règles'),
            c.regles.length ? h('ul', { class: 'liste' }, c.regles.map(ligneRegle)) : h('p', { class: 'vide' }, 'Aucune règle pour l\'instant : la règle de base s\'applique.'),
            h('p', { class: 'petit' }, `Pour en ajouter ou en retirer une, dis-le à ${g.assistant} dans Claude Code : « demande-moi toujours avant de… », « tu peux… sans me demander ». Tu valides chaque changement.`)),
          h('section', { class: 'carte' }, h('h2', null, 'Ce qu\'il fait tout seul'),
            c.consignes.length ? h('ul', { class: 'liste' }, c.consignes.map((x) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, `« ${x.texte} »`), h('div', { class: 'detail' }, [ACTION[x.action] || x.action, x.outil, x.cible].filter(Boolean).join(' · '))), h('span', { class: `etiquette${x.actif === false ? '' : ' ok'}` }, x.actif === false ? 'En pause' : 'Active'))))
              : h('p', { class: 'vide' }, 'Aucune consigne permanente : seul, il n\'agit dans aucune de tes applications.'),
            h('div', { class: 'paire' }, h('span', null, 'Applications que ses routines peuvent lire'), h('span', null, c.lecture_auto.length ? c.lecture_auto.join(', ') : 'aucune')),
            h('label', { class: 'case' }, pause, 'Me préparer des relances'))),
        h('section', { class: 'carte' }, h('h2', null, 'Ce qu\'il a fait dans tes applications · 14 jours'),
          c.actions.length ? h('ul', { class: 'liste' }, c.actions.map((a) => { const [nom, classe] = STATUT[a.statut] || [a.statut, '']; return h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, `${ACTION[a.action] || a.action}${a.cible ? ` → ${a.cible}` : ''}`), h('div', { class: 'detail' }, `${jourLisible(a.date)} · ${outilLisible(a.outil)} · ${a.par === 'defaut' ? 'règle de base' : a.par === 'lecture-auto' ? 'lecture ouverte aux routines' : `ta ${a.par.replace(/^regle /, 'règle ')}`}${a.origine !== 'session' ? ` · ${a.origine}` : ''}${a.agent ? ` · agent ${a.agent}` : ''}${a.mission ? ` · mission ${a.mission.split('/').pop()}` : ''}`)), h('span', { class: `etiquette ${classe}` }, nom)); }))
            : h('p', { class: 'vide' }, 'Rien pour l\'instant. Chaque envoi, publication, suppression ou changement dans une application connectée s\'inscrira ici, sans son contenu.'),
          h('p', { class: 'petit' }, 'Une action « incertaine » n\'est jamais relancée toute seule : vérifie dans l\'application, puis dis-le à ton assistant.'))));
  }

  // ---------- Mises à jour ----------
  const TYPE_MAJ = { nouveau: ['Nouveau', ''], amelioration: ['Amélioration', ''], securite: ['Sécurité · recommandé', 'haute'] };
  function aCopier(texte) {
    const ligne = h('code', { class: 'code' }, texte);
    const choisir = () => { const r = document.createRange(); r.selectNodeContents(ligne); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); };
    return h('div', { class: 'a-copier' }, ligne, h('button', { class: 'bouton', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(texte); bulle('Copié.'); } catch { choisir(); bulle('Sélectionné : fais Ctrl + C pour copier.'); } } }, 'Copier'));
  }
  function etapes(liste) { return h('ol', { class: 'etapes' }, liste.map((x) => h('li', null, h('div', null, x)))); }
  // Après une installation, l'interface redémarre avec le nouveau moteur : on attend qu'elle réponde de nouveau.
  async function attendreRelance(avant) {
    for (let i = 0; i < 45; i += 1) {
      await new Promise((ok) => { setTimeout(ok, 1000); });
      try { const r = await fetch('/api/etat', { headers: { 'x-brain-code': code } }); if (r.ok && (await r.json()).lancement !== avant) return true; } catch { /* elle redémarre */ }
    }
    return false;
  }
  async function installerEtRelancer(chemin, corps, enCours, memo) {
    const avant = etat.general && etat.general.lancement;
    scene().replaceChildren(entete('Mises à jour'), h('section', { class: 'carte attente-maj' }, h('div', { class: 'pastille tourne' }), h('h2', null, enCours), h('p', null, 'Ça peut prendre une minute. Garde cette page ouverte : elle revient toute seule.'), h('p', { class: 'petit' }, 'Tes fichiers, ta mémoire et tes données ne sont pas touchés.')));
    let r;
    try { r = await appel(chemin, corps); } catch (e) { bulle(e.message, true); await pageMaj(); return; }
    garde.ecrire('apres-maj', memo(r));
    if (await attendreRelance(avant)) { location.reload(); return; }
    scene().replaceChildren(entete('Mises à jour'), h('section', { class: 'carte' }, h('h2', null, 'C\'est installé, mais l\'interface ne s\'est pas relancée seule'), h('p', null, 'Ferme la fenêtre de l\'interface, puis relance-la : avec le raccourci de ton bureau, ou en disant à ton assistant « lance l\'interface ».'), h('p', { class: 'petit' }, 'Si elle ne redémarre pas, dis à ton assistant dans Claude Code : « reviens à la version d\'avant ».')));
  }
  function cartePlugins(m) {
    const liste = m.plugins || [];
    const enRetard = liste.filter((p) => !p.a_jour);
    const zone = h('div', { class: 'pile' });
    const guide = () => h('div', { class: 'pile' },
      h('p', null, 'Le plus simple : dans Claude Code, dis « mets à jour Brain OS ».'),
      h('p', { class: 'petit' }, 'Ou colle ces lignes dans un terminal, une par une, puis ferme et rouvre Claude Code :'),
      m.commandes.map(aCopier));
    const lancer = h('button', { class: 'bouton plein', type: 'button', onclick: async () => {
      lancer.disabled = true; lancer.textContent = 'Mise à jour des skills…';
      try {
        const r = await appel('/api/maj/plugins', {});
        if (r.cli && r.ok) { bulle('Skills à jour.'); await pageMaj(); garde.ecrire('redemarrer-claude', true); zoneRedemarrer(); return; }
        zone.replaceChildren(h('p', null, r.cli ? 'Claude Code n\'a pas tout mis à jour d\'ici.' : 'Je ne peux pas piloter Claude Code depuis cette page.'), guide());
      } catch (e) { bulle(e.message, true); }
      lancer.disabled = false; lancer.textContent = 'Mettre à jour les skills';
    } }, 'Mettre à jour les skills');
    if (liste.some((p) => p.retire)) zone.append(h('p', { class: 'petit' }, 'Un pack retiré du kit se désinstalle avec la mise à jour des skills. Ce que tu as rangé dans ton Brain reste en place.'));
    if (!m.plugins) zone.append(h('p', { class: 'petit' }, 'Je ne vois pas d\'ici quels plugins sont installés dans Claude Code.'), guide());
    else if (enRetard.length && m.a_jour) zone.append(m.claude ? h('div', null, lancer) : guide());
    return h('section', { class: 'carte pile' }, h('h2', null, 'Les skills, dans Claude Code'),
      h('p', { class: 'petit' }, 'Les savoir-faire de ton assistant et le contrôle de ses actions vivent dans Claude Code. Ils se mettent à jour avec le moteur.'),
      liste.length ? h('ul', { class: 'liste' }, liste.map((p) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, p.titre || p.nom), h('div', { class: 'detail' }, `version ${p.version || 'inconnue'}`)), h('span', { class: `etiquette${p.a_jour ? ' ok' : ' retard'}` }, p.retire ? 'Retiré du kit' : p.a_jour ? 'À jour' : 'À mettre à jour')))) : null,
      zone);
  }
  function zoneRedemarrer() {
    const z = document.getElementById('redemarrer-claude');
    if (z) z.hidden = !garde.lire('redemarrer-claude', false);
  }
  async function pageMaj() {
    await rafraichir();
    const m = await appel('/api/maj'); const g = etat.general;
    const memo = garde.lire('apres-maj', null); if (memo) garde.ecrire('apres-maj', null);
    const verifier = h('button', { class: 'bouton', type: 'button', onclick: async () => {
      verifier.disabled = true; verifier.textContent = 'Je regarde…';
      try { const r = await appel('/api/maj/verifier', {}); bulle(!r.joignable ? 'Je n\'ai pas pu joindre le dépôt.' : r.a_jour ? 'Tu es à jour.' : `Brain OS ${r.disponible} est disponible.`, !r.joignable); } catch (e) { bulle(e.message, true); }
      await pageMaj();
    } }, 'Vérifier maintenant');

    // Ce qui vient d'être fait
    let bandeau = null;
    if (memo) {
      const pl = memo.plugins;
      bandeau = h('section', { class: 'carte reussite pile' }, h('h2', null, memo.retour ? 'Retour effectué' : 'Mise à jour installée'),
        h('p', { class: 'grand' }, memo.retour ? `Tu es revenu à la version ${memo.vers}.` : `Tu es passé de la version ${memo.de} à la ${memo.vers}.`),
        h('p', null, 'Tes fichiers, ta mémoire et tes données n\'ont pas bougé.'),
        memo.actions && memo.actions.length ? h('ul', { class: 'liste' }, memo.actions.map((a) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, a)))) : null,
        pl && pl.cli && pl.ok ? h('p', null, h('strong', null, 'Dernière étape : '), 'ferme puis rouvre Claude Code, pour que ton assistant prenne ses nouveaux skills.') : null,
        pl && !(pl.cli && pl.ok) ? h('p', null, h('strong', null, 'Dernière étape : '), 'mets à jour les skills dans Claude Code (voir plus bas).') : null);
    }

    // L'état : à jour, nouvelle version, ou dépôt injoignable
    let principal;
    if (!m.a_jour) {
      const choisis = new Map();
      const lignes = m.elements.map((el) => {
        const [nom, classe] = TYPE_MAJ[el.type] || ['Nouveau', ''];
        const aChoisir = (el.actions || []).length > 0 && el.deja !== 'installe';
        let devant = h('span', { class: 'inclus', title: 'Compris dans le nouveau moteur' }, icone('coche'));
        if (aChoisir) {
          const c = h('input', { type: 'checkbox', 'aria-label': `Ajouter : ${el.titre}` });
          c.checked = el.deja !== 'jamais' && el.pack_actif; choisis.set(el, c); devant = c;
        }
        return h('li', { class: 'ligne haut' }, h('label', { class: 'choix' }, devant, h('span', { class: 'corps' },
          h('span', { class: `etiquette ${classe}` }, nom), ' ', el.titre,
          !el.pack_actif ? h('span', { class: 'detail' }, ` Pour le pack ${el.pack}, que tu n'as pas encore.`) : null,
          aChoisir ? h('span', { class: 'detail' }, el.type === 'securite' ? ' Recommandé. Tu peux le décocher, mais ce n\'est pas conseillé.' : ' Ajoute un fichier à ton Brain : à toi de choisir.') : null)));
      });
      const installer = h('button', { class: 'bouton plein', type: 'button', onclick: () => {
        const elements = []; const refuses = [];
        for (const [el, c] of choisis) { if (c.checked) elements.push(el.id); else if (el.type === 'securite') refuses.push(el.id); }
        installerEtRelancer('/api/maj/appliquer', { elements, refuses }, `J'installe Brain OS ${m.disponible}…`, (r) => ({ de: r.de, vers: r.vers, actions: r.actions, plugins: r.plugins }));
      } }, icone('maj'), `Installer la version ${m.disponible}`);
      const plusTard = h('button', { class: 'bouton', type: 'button', onclick: async () => { try { const r = await appel('/api/maj/reporter', { jours: 7 }); bulle(`Je t'en reparle le ${jourLisible(r.rappel)}.`); await pageMaj(); } catch (e) { bulle(e.message, true); } } }, 'Plus tard');
      principal = h('section', { class: 'carte relances pile' }, h('h2', null, 'Nouvelle version'),
        h('p', { class: 'grand' }, 'Brain OS ', h('span', { class: 'degrade' }, m.disponible), ' est disponible.'),
        h('p', { class: 'rassure' }, icone('bouclier'), h('span', null, m.rassurance)),
        lignes.length ? h('ul', { class: 'liste' }, lignes) : null,
        choisis.size ? h('p', { class: 'petit' }, 'Ce que tu décoches reste de côté : tu pourras l\'ajouter plus tard, ici même.') : null,
        h('div', { class: 'rangee' }, installer, plusTard),
        h('p', { class: 'petit' }, `Tu as la version ${m.installee}. Elle est gardée de côté : tu pourras y revenir.${m.rappel && m.rappel > g.date ? ` Rappel prévu le ${jourLisible(m.rappel)}.` : ''}`));
    } else if (!m.joignable) {
      principal = h('section', { class: 'carte pile' }, h('h2', null, 'Je n\'ai pas pu regarder'),
        h('p', null, m.raison || 'Le dépôt de Brain OS est injoignable.'),
        h('p', { class: 'petit' }, 'Brain OS arrive depuis un dépôt GitHub privé : cet ordinateur doit être connecté à internet, et à un compte GitHub invité sur ce dépôt. Si tu viens de recevoir l\'invitation, accepte-la, puis clique sur « Vérifier maintenant ».'),
        h('div', { class: 'paire' }, h('span', null, 'Version installée'), h('span', null, m.installee)));
    } else {
      principal = h('section', { class: 'carte pile' }, h('h2', null, 'Ton Brain'),
        h('p', { class: 'grand' }, h('span', { class: 'rond-ok' }, icone('coche')), 'Tu es à jour.'),
        h('div', { class: 'paire' }, h('span', null, 'Version installée'), h('span', null, m.installee)),
        h('div', { class: 'paire' }, h('span', null, 'Dernière vérification'), h('span', null, m.verifiee ? ilYA(m.verifiee) : 'jamais')),
        h('p', { class: 'petit' }, 'Chaque jour, une routine regarde si une nouvelle version est sortie et te prévient. Rien ne s\'installe sans toi.'));
    }

    const attente = m.en_attente && m.en_attente.length ? h('section', { class: 'carte' }, h('h2', null, 'Mis de côté'),
      h('ul', { class: 'liste' }, m.en_attente.map((el) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', null, el.titre), h('div', { class: 'detail' }, `Arrivé avec la version ${el.version}`)),
        h('button', { class: 'bouton', type: 'button', onclick: async (e) => { e.currentTarget.disabled = true; try { await appel('/api/maj/ajouter', { element: el.id }); bulle('Ajouté à ton Brain.'); await pageMaj(); } catch (err) { bulle(err.message, true); } } }, 'Ajouter'))))) : null;

    // L'historique, et le retour en arrière en deux temps (pas de fenêtre de confirmation).
    let retour = null;
    if (m.retour_possible) {
      const non = h('button', { class: 'bouton', type: 'button', hidden: true, onclick: () => { oui.textContent = 'Revenir à la version d\'avant'; non.hidden = true; arme = false; } }, 'Annuler');
      let arme = false;
      const oui = h('button', { class: 'bouton', type: 'button', onclick: () => {
        if (!arme) { arme = true; oui.textContent = `Oui, revenir à la version ${m.historique[0].de}`; non.hidden = false; return; }
        installerEtRelancer('/api/maj/revenir', {}, 'Je remets la version d\'avant…', (r) => ({ retour: true, vers: r.revenu_a }));
      } }, 'Revenir à la version d\'avant');
      retour = h('div', { class: 'rangee' }, oui, non);
    }
    const historique = h('section', { class: 'carte pile' }, h('h2', null, 'Historique'),
      m.historique.length ? h('ul', { class: 'liste' }, m.historique.map((x) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, `${x.de} → ${x.vers}`), h('div', { class: 'detail' }, jourLisible(x.date))), h('span', { class: 'etiquette' }, x.retour ? 'Retour' : 'Mise à jour'))))
        : h('p', { class: 'vide' }, 'Aucune mise à jour installée pour l\'instant.'),
      retour, retour ? h('p', { class: 'petit' }, 'Le retour ne change que le moteur. Tes données ne bougent ni dans un sens ni dans l\'autre.') : null);

    const redemarrer = h('section', { class: 'carte reussite', id: 'redemarrer-claude', hidden: true }, h('p', null, h('strong', null, 'Skills à jour. '), 'Ferme puis rouvre Claude Code pour que ton assistant les prenne.'),
      h('p', null, h('button', { class: 'relire', type: 'button', onclick: () => { garde.ecrire('redemarrer-claude', false); zoneRedemarrer(); } }, 'C\'est fait')));

    scene().replaceChildren(...[entete('Mises à jour', 'Ton Brain évolue comme un logiciel : tu choisis quand.', verifier),
      bandeau, redemarrer,
      h('div', { class: 'grille g-2' }, h('div', { class: 'pile' }, principal, attente), h('div', { class: 'pile' }, cartePlugins(m), historique))].filter(Boolean));
    zoneRedemarrer();
  }

  // ---------- Packs ----------
  // Le bouton « Installer » d'un pack et ce qui s'affiche dessous : le résultat, ou la ligne à copier.
  function installationPack(x, p, recharger) {
    const g = etat.general;
    const suite = h('div', { class: 'pile suite' });
    const essayer = () => h('p', { class: 'essai' }, 'Pour l\'essayer, dis à ', g.assistant, ' : ', h('strong', null, `« ${x.essayer} »`));
    const aLaMain = (raison) => { suite.replaceChildren(...[raison ? h('p', { class: 'petit' }, raison) : null, h('p', { class: 'petit' }, 'Colle cette ligne dans un terminal, puis ferme et rouvre Claude Code :'), aCopier(x.commande), h('p', { class: 'petit' }, `Ou, dans Claude Code, dis : « installe le pack ${x.titre} ».`)].filter(Boolean)); };
    const bouton = h('button', { class: 'bouton plein', type: 'button', onclick: async () => {
      if (!p.claude) { aLaMain(''); return; }
      bouton.disabled = true; bouton.textContent = 'Installation…';
      try {
        const r = await appel('/api/packs/installer', { pack: x.id });
        if (r.installe) { bulle(`Pack ${x.titre} installé.`); etat.packNeuf = x.id; await recharger(); return; }
        aLaMain(r.cli ? `Claude Code n'a pas pu l'installer d'ici${r.raison ? ` (${r.raison})` : ''}.` : '');
      } catch (e) { bulle(e.message, true); }
      bouton.disabled = false; bouton.textContent = 'Installer';
    } }, 'Installer');
    if (x.installe) { if (etat.packNeuf === x.id) suite.append(h('p', { class: 'essai neuf' }, h('strong', null, 'Installé. '), 'Ferme puis rouvre Claude Code, et il est prêt.')); suite.append(essayer()); }
    return { bouton: x.installe ? null : h('div', { class: 'rangee' }, bouton), suite };
  }
  const etatPack = (x) => (x.installe ? h('span', { class: 'etiquette ok' }, `Installé${x.version ? ` · ${x.version}` : ''}`) : x.installe === null ? h('span', { class: 'etiquette' }, 'État inconnu') : h('span', { class: 'etiquette' }, 'Pas installé'));
  const savoirFaire = (x) => h('ul', { class: 'liste' }, x.skills.map((k) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, k.nom.replace(/-/g, ' ')), h('div', { class: 'detail' }, k.resume)))));

  async function pagePacks() {
    if (!etat.general) await rafraichir();
    const p = await appel('/api/packs'); const g = etat.general;
    const autres = p.packs.filter((x) => !x.a_part); const aPart = p.packs.find((x) => x.a_part);
    const cartes = autres.map((x) => {
      const { bouton, suite } = installationPack(x, p, pagePacks);
      return h('article', { class: `carte pack${x.installe ? ' la' : ''}` },
        h('header', null, h('span', { class: 'embleme', 'aria-hidden': 'true' }, x.icone), h('div', { class: 'corps' }, h('h3', null, x.titre), h('div', { class: 'petit' }, `${x.skills.length} savoir-faire`)),
          x.installe === false ? null : etatPack(x)),
        h('p', null, x.pour_qui),
        h('details', null, h('summary', null, 'Ce qu\'il ajoute à ton assistant'), savoirFaire(x)),
        bouton, suite);
    });
    const guide = p.claude
      ? ['Choisis un pack et clique sur « Installer ». Rien d\'autre ne change dans ton Brain.', 'Ferme puis rouvre Claude Code : c\'est là que ton assistant prend ses nouveaux savoir-faire.', 'Dis la phrase d\'essai du pack à ton assistant. C\'est tout.']
      : ['Choisis un pack et clique sur « Installer » : la ligne à copier s\'affiche. Colle-la dans un terminal — ou demande à ton assistant, dans Claude Code : « installe le pack… ».', 'Ferme puis rouvre Claude Code : c\'est là que ton assistant prend ses nouveaux savoir-faire.', 'Dis la phrase d\'essai du pack à ton assistant. C\'est tout.'];
    scene().replaceChildren(entete('Packs', `Des métiers en plus pour ${g.assistant}, à ajouter quand tu en as besoin.`),
      h('div', { class: 'grille g-2' },
        h('section', { class: 'carte' }, h('h2', null, 'Installer un pack, en trois étapes'), etapes(guide)),
        h('section', { class: 'carte pile' }, h('h2', null, 'Bon à savoir'),
          h('div', { class: 'paire' }, h('span', null, 'Le socle (essentiel)'), h('span', null, p.essentiel ? `installé · ${p.essentiel}` : p.etat_connu ? 'pas vu dans Claude Code' : 'état inconnu')),
          h('div', { class: 'paire' }, h('span', null, 'Packs installés'), h('span', null, p.etat_connu ? `${autres.filter((x) => x.installe).length} sur ${autres.length}` : 'état inconnu')),
          aPart ? h('div', { class: 'paire' }, h('span', null, `Le pack ${aPart.titre}`), h('span', null, h('button', { class: 'relire', type: 'button', onclick: () => aller('h24') }, 'dans son onglet'))) : null,
          h('p', { class: 'petit' }, 'Un pack n\'ajoute que des savoir-faire. Tes fichiers, ta mémoire et tes données restent tels quels, et un pack se retire quand tu veux : dis « retire le pack… » à ton assistant.'),
          p.claude ? null : h('p', { class: 'petit' }, 'Cette page ne peut pas piloter Claude Code sur cet ordinateur : l\'installation se fait avec une ligne à copier.'))),
      h('div', { class: 'grille packs' }, cartes));
  }

  // ---------- 24 h sur 24 : le téléphone et le serveur, à part des autres packs ----------
  async function page24h() {
    await rafraichir();
    const p = await appel('/api/packs'); const g = etat.general;
    const x = p.packs.find((k) => k.a_part);
    if (!x) { scene().replaceChildren(entete('24 h sur 24'), h('div', { class: 'carte' }, h('p', { class: 'vide' }, 'Ce pack n\'est pas dans le catalogue de cette version.'))); return; }
    const { bouton, suite } = installationPack(x, p, page24h);
    const tel = g.telegram.associe ? ['Relié', 'ok'] : g.telegram.jeton ? ['Jeton enregistré : reste à associer', 'haute'] : ['Pas encore relié', ''];
    const points = (liste) => h('ul', { class: 'liste' }, liste.map((t) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, t))));
    scene().replaceChildren(entete('24 h sur 24', `${g.assistant} sur ton téléphone, et des routines qui tournent même ordinateur éteint.`),
      h('div', { class: 'grille g-2' },
        h('div', { class: 'pile' },
          h('section', { class: 'carte relances pile' }, h('h2', null, 'Un pack à part'),
            h('p', { class: 'grand' }, h('span', { class: 'embleme', 'aria-hidden': 'true' }, x.icone), h('span', null, 'Ton assistant, même loin de ton ordinateur.')),
            h('p', null, 'Les autres packs ajoutent des savoir-faire. Celui-ci fait sortir ton assistant de ton ordinateur : sur ton téléphone d\'abord, sur un serveur ensuite si tu en as besoin. C\'est pour ça qu\'il a son propre espace.'),
            h('div', { class: 'paire' }, h('span', null, 'Le pack'), etatPack(x)),
            bouton, suite),
          h('section', { class: 'carte pile' }, h('header', { class: 'etage' }, h('h2', null, 'Étape 1 · Ton téléphone'), h('span', { class: `etiquette ${tel[1]}` }, tel[0])),
            etapes([
              'Installe le pack, puis ferme et rouvre Claude Code.',
              'Dans Telegram, crée ton bot avec @BotFather. Colle son jeton dans les Réglages de cette page, jamais dans la conversation.',
              'Envoie « bonjour » à ton bot, puis clique sur « Associer » dans les Réglages.',
            ]),
            h('div', { class: 'rangee' }, h('button', { class: 'bouton', type: 'button', onclick: () => aller('reglages') }, icone('reglage'), 'Ouvrir les réglages')),
            h('p', { class: 'petit' }, 'Tu reçois alors ton brief et tes alertes sur ton téléphone. Pour qu\'il te réponde quand tu lui écris, dis-lui dans Claude Code : « je veux te parler depuis mon téléphone ». Sans serveur, il répond tant que ton ordinateur est allumé.'),
            h('p', { class: 'petit' }, 'WhatsApp : un guide de mise en place seulement, pas encore branché.')),
          h('section', { class: 'carte pile' }, h('header', { class: 'etage' }, h('h2', null, 'Étape 2 · Un serveur, si tu en as besoin'), g.serveur ? h('span', { class: 'etiquette ok' }, 'Noté dans ton Brain') : h('span', { class: 'etiquette' }, 'Facultatif')),
            points([
              'C\'est une petite machine louée chez un hébergeur : un abonnement en plus, et une machine de plus à entretenir.',
              'Une copie de ton Brain y vit. Tes parties sensibles n\'y montent pas : elles restent scellées, et la clé reste sur ton ordinateur.',
              'Rien n\'est ouvert sur internet : le serveur reste fermé, cette interface aussi.',
              'Ton abonnement Claude ne suffit pas toujours pour tourner seul sur un serveur : ton assistant vérifie ce point avec toi avant de commencer.',
            ]),
            h('p', { class: 'essai' }, 'Quand tu es prêt, dis à ', g.assistant, ' dans Claude Code : ', h('strong', null, '« installe mon Brain sur un serveur »'), '. Il te guide étape par étape, et tu valides chacune.'))),
        h('div', { class: 'pile' },
          h('section', { class: 'carte' }, h('h2', null, 'En as-tu besoin ?'), points([
            'Ton ordinateur allumé la journée suffit à la plupart : les routines rattrapent leur retard au démarrage.',
            'Le téléphone sert pour recevoir ton brief et tes alertes, déposer une idée ou poser une question loin de ton ordinateur.',
            'Le serveur sert pour avoir ton brief avant d\'allumer l\'ordinateur, une réponse sur Telegram la nuit, ou des routines à heure fixe.',
          ])),
          h('section', { class: 'carte' }, h('h2', null, 'Ce qui te protège'), points([
            'Depuis ton téléphone, il lit ton Brain, te répond, range une idée ou une tâche. Il n\'envoie rien, ne paie rien, ne supprime rien : ça se valide depuis ton ordinateur.',
            'Ton bot ne répond qu\'à toi.',
            'Une alerte ne contient ni montant, ni donnée de santé, ni nom de client.',
            'Téléphone perdu ? Révoque le jeton dans BotFather : tout est coupé tout de suite.',
          ])),
          h('section', { class: 'carte' }, h('h2', null, 'Ce qu\'il ajoute à ton assistant'), savoirFaire(x)))));
  }


  // ---------- Dirigeant : toutes les entreprises et toutes les IA ----------
  // Chaque entreprise reliée est pilotée par son cockpit (il fait foi) ; le Brain en montre le dernier relevé et ce qui
  // attend une décision. Les clés des cockpits restent dans le dossier privé de l'ordinateur : cette page ne les relit jamais.
  const ETATS_COCKPIT = { ok: ['À jour', 'ok'], 'jamais-lu': ['Pas encore lu', ''], injoignable: ['Injoignable', 'retard'], 'cle-refusee': ['Clé refusée', 'danger'], 'sans-cle': ['Clé absente ici', 'danger'], 'arret-urgence': ['Arrêt d\'urgence', 'danger'], 'droit-manquant': ['Droit manquant', 'retard'], 'limite-du-jour': ['Limite du jour', 'retard'], erreur: ['Erreur', 'retard'] };
  const valeurCockpit = (c) => (c.unite === 'eur' ? `${fr(c.valeur / 100)} €` : c.unite === 'pct' ? `${fr(c.valeur)} %` : c.unite === 'note' ? `${fr(c.valeur)}/5` : fr(c.valeur));
  // Un logo choisi est ramené à 256 px au plus avant d'être envoyé : léger, et toujours en PNG.
  function logoReduit(f) {
    return new Promise((ok, ko) => {
      if (f.size > 8 * 1024 * 1024) { ko(new Error('Cette image est trop lourde : 8 Mo au plus.')); return; }
      const adresse = URL.createObjectURL(f); const img = new Image();
      img.onload = () => {
        try {
          const cote = 256; const l0 = img.naturalWidth || cote; const h0 = img.naturalHeight || cote; const r = Math.min(1, cote / Math.max(l0, h0));
          const toile = document.createElement('canvas'); toile.width = Math.max(1, Math.round(l0 * r)); toile.height = Math.max(1, Math.round(h0 * r));
          toile.getContext('2d').drawImage(img, 0, 0, toile.width, toile.height);
          ok(toile.toDataURL('image/png'));
        } catch { ko(new Error('Image illisible.')); } finally { URL.revokeObjectURL(adresse); }
      };
      img.onerror = () => { URL.revokeObjectURL(adresse); ko(new Error('Image illisible : choisis un PNG, un JPEG, un WebP ou un SVG.')); };
      img.src = adresse;
    });
  }
  async function pageDirigeant() {
    const d = await appel('/api/dirigeant');
    const actualiser = h('button', { class: 'bouton plein', type: 'button', onclick: async (e) => {
      e.currentTarget.disabled = true;
      try { await appel('/api/dirigeant/actualiser', {}); bulle('Cockpits relus.'); await pageDirigeant(); } catch (err) { bulle(err.message, true); e.currentTarget.disabled = false; }
    } }, 'Relire les cockpits');
    const a = d.a_arbitrer;
    const tuile = (valeur, titre) => h('div', { class: 'chiffre fixe' }, h('span', { class: 'valeur' }, String(valeur)), h('span', { class: 'titre' }, titre));
    // Chaque entreprise a son identité : son logo (ou son sigle), sa couleur, sa phrase, son site.
    const marque = (e, taille) => {
      const i = e.identite; const b = h('span', { class: `blason${taille ? ` ${taille}` : ''}${i.logo ? ' avec-logo' : ''}`, 'aria-hidden': 'true' });
      b.style.setProperty('--blason', i.couleur);
      if (i.logo) { const img = h('img', { alt: '' }); img.src = i.logo; b.append(img); } else b.textContent = i.sigle;
      return b;
    };
    const reglage = (e) => {
      const i = e.identite;
      const envoyer = async (chemin, corps, message) => { try { await appel(chemin, { domaine: e.domaine, ...corps }); bulle(message); await pageDirigeant(); } catch (err) { bulle(err.message, true); } };
      const couleur = h('input', { type: 'color', value: i.couleur, 'aria-label': `Couleur de ${e.nom}` });
      const sigle = h('input', { class: 'champ', type: 'text', maxlength: '3', value: i.sigle_choisi ? i.sigle : '', placeholder: i.sigle, 'aria-label': 'Sigle, 3 lettres au plus' });
      const phrase = h('input', { class: 'champ', type: 'text', maxlength: '120', value: i.phrase, placeholder: 'Ce que fait cette entreprise, en une phrase', 'aria-label': 'Phrase de présentation' });
      const site = h('input', { class: 'champ', type: 'text', maxlength: '200', value: i.site, placeholder: 'Son site (facultatif)', 'aria-label': 'Adresse du site' });
      const fichier = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/svg+xml', hidden: true, 'aria-label': `Logo de ${e.nom}` });
      fichier.addEventListener('change', async () => {
        const f = fichier.files[0]; if (!f) return;
        try { const image = await logoReduit(f); await envoyer('/api/entreprises/logo', { image }, 'Logo enregistré.'); } catch (err) { bulle(err.message, true); }
      });
      return h('div', { class: 'blason-reglage' },
        h('div', { class: 'rangee' }, fichier,
          h('button', { class: 'bouton', type: 'button', onclick: () => fichier.click() }, i.a_un_logo ? 'Changer le logo' : 'Choisir un logo'),
          i.a_un_logo ? h('button', { class: 'relire', type: 'button', onclick: () => envoyer('/api/entreprises/logo/retirer', {}, 'Logo retiré. Il est gardé dans les archives de la charte.') }, 'Retirer le logo') : null,
          h('label', { class: 'teinte' }, couleur, 'Sa couleur'),
          i.couleur_choisie ? h('button', { class: 'relire', type: 'button', onclick: () => envoyer('/api/entreprises/identite', { couleur: '' }, 'Couleur d’origine.') }, 'Couleur d’origine') : null),
        h('div', { class: 'deux' },
          h('label', { class: 'rubrique' }, h('span', { class: 'petit' }, 'Sigle (sans logo)'), sigle),
          h('label', { class: 'rubrique' }, h('span', { class: 'petit' }, 'Son site'), site)),
        h('label', { class: 'rubrique' }, h('span', { class: 'petit' }, 'Sa phrase'), phrase),
        h('div', { class: 'rangee' },
          h('button', { class: 'bouton plein', type: 'button', onclick: () => envoyer('/api/entreprises/identite', { couleur: couleur.value, sigle: sigle.value, phrase: phrase.value, site: site.value }, `${e.nom} est à jour.`) }, 'Enregistrer'),
          h('span', { class: 'petit' }, 'Rangé avec sa charte, dans ton Brain : ça te suit sur un autre ordinateur.')));
    };
    const enTeteEntreprise = (e, etiquette) => {
      const i = e.identite; let hote = '';
      try { hote = i.site ? new URL(i.site).hostname.replace(/^www\./, '') : ''; } catch { hote = ''; }
      const ouvert = etat.dirigeantReglage === e.domaine;
      return [h('header', { class: 'etage' },
        h('div', { class: 'blason-titre' }, marque(e), h('div', null, h('h2', { class: 'blason-nom' }, e.nom),
          i.phrase ? h('p', { class: 'petit' }, i.phrase) : null,
          hote ? h('a', { class: 'blason-site', href: i.site, target: '_blank', rel: 'noopener noreferrer' }, hote) : null)),
        h('div', { class: 'rangee' }, etiquette,
          h('button', { class: 'relire', type: 'button', 'aria-expanded': String(ouvert), onclick: () => { etat.dirigeantReglage = ouvert ? '' : e.domaine; pageDirigeant(); } }, ouvert ? 'Fermer' : 'Personnaliser'))),
        ouvert ? reglage(e) : null];
    };
    const carteMarquee = (e, ...enfants) => { const a = h('article', { class: 'carte pile entreprise' }, ...enfants); a.style.setProperty('--blason', e.identite.couleur); return a; };
    const carteEntreprise = (e) => {
      const c = e.cockpit;
      if (!c) {
        return carteMarquee(e, ...enTeteEntreprise(e, h('span', { class: 'etiquette' }, 'Pilotée dans le Brain')),
          h('p', { class: 'petit' }, 'Pas encore de cockpit relié. Ses clients, ventes et tâches vivent dans ton Brain.'),
          e.agents_brain ? h('div', { class: 'paire' }, h('span', null, 'Agents du Brain'), h('span', null, e.agents_brain)) : null);
      }
      const [libelle, ton] = ETATS_COCKPIT[c.statut] || [c.statut, ''];
      const t = c.travail || {}; const ia = c.ia || { agents: {}, automatisations_en_erreur: [] };
      return carteMarquee(e,
        ...enTeteEntreprise(e, h('span', { class: `etiquette ${ton}` }, libelle)),
        h('p', { class: 'petit' }, c.releve_le ? `Relevé ${ilYA(c.releve_le)}${c.periode ? ` · ${c.periode.days} derniers jours` : ''}${c.statut !== 'ok' && c.message ? ` · ${c.message}` : ''}` : 'Clique sur « Relire les cockpits » pour un premier relevé.'),
        c.arret_urgence ? h('p', { class: 'etiquette danger' }, 'Le cockpit est à l\'arrêt d\'urgence : ses agents sont en pause.') : null,
        (c.chiffres_cles || []).length ? h('div', null, c.chiffres_cles.map((k) => h('div', { class: 'paire' }, h('span', null, k.label), h('span', null, valeurCockpit(k))))) : null,
        c.travail ? h('div', null,
          h('div', { class: 'paire' }, h('span', null, 'Tâches ouvertes'), h('span', null, `${t.taches_ouvertes || 0}${t.taches_en_retard ? ` · ${t.taches_en_retard} en retard` : ''}`)),
          h('div', { class: 'paire' }, h('span', null, 'À valider ou arbitrer'), h('span', null, (t.validations_en_attente || 0) + (t.missions_a_arbitrer || 0))),
          h('div', { class: 'paire' }, h('span', null, 'IA du cockpit'), h('span', null, `${ia.agents.actifs || 0} active(s)${ia.agents.en_pause ? ` · ${ia.agents.en_pause} en pause` : ''}${ia.automatisations_en_erreur.length ? ` · ${ia.automatisations_en_erreur.length} automatisation(s) en erreur` : ''}`)),
          e.agents_brain ? h('div', { class: 'paire' }, h('span', null, 'Agents du Brain'), h('span', null, e.agents_brain)) : null) : null,
        (c.alertes || []).length ? h('ul', { class: 'liste' }, c.alertes.slice(0, 5).map((x) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, x.titre), x.priorite === 'haute' ? h('span', { class: 'etiquette haute' }, 'Haute') : null))) : null);
    };
    // Relier un cockpit : la clé est collée ici, envoyée à ce seul ordinateur, puis rangée dans son dossier privé.
    const libres = d.entreprises.filter((e) => !e.cockpit);
    let formulaire = null;
    if (libres.length) {
      const domaine = h('select', { class: 'champ', 'aria-label': 'Entreprise' }, libres.map((e) => h('option', { value: e.domaine }, e.nom)));
      const url = h('input', { class: 'champ', type: 'url', autocomplete: 'off', placeholder: 'Adresse du pont (page « Connexion du Brain » du cockpit)', 'aria-label': 'Adresse du pont' });
      const cle = h('input', { class: 'champ', type: 'password', autocomplete: 'off', placeholder: 'La clé ckb_… créée dans le cockpit', 'aria-label': 'Clé du cockpit' });
      formulaire = h('section', { class: 'carte pile' }, h('h2', null, 'Relier un cockpit'),
        h('p', { class: 'petit' }, 'Un cockpit = une entreprise = un nom de domaine. Crée la clé dans le cockpit, puis colle-la ici, jamais dans la conversation : elle est gardée dans le dossier privé de cet ordinateur.'),
        domaine, url, cle,
        h('div', null, h('button', { class: 'bouton plein', type: 'button', onclick: async (e) => {
          e.currentTarget.disabled = true;
          try { const r = await appel('/api/cockpits/ajouter', { domaine: domaine.value, url: url.value.trim(), cle: cle.value.trim() }); cle.value = ''; bulle(`${r.nom} est relié.`); await appel('/api/dirigeant/actualiser', {}); await pageDirigeant(); }
          catch (err) { bulle(err.message, true); e.currentTarget.disabled = false; }
        } }, 'Relier')));
    }
    // Avec plusieurs entreprises, une rangée de pastilles permet de n'en regarder qu'une.
    const vue = d.entreprises.some((e) => e.domaine === etat.dirigeantVue) ? etat.dirigeantVue : '';
    const voir = (domaine) => { etat.dirigeantVue = domaine; pageDirigeant(); };
    const pastilles = d.entreprises.length > 1 ? h('div', { class: 'blasons', role: 'group', 'aria-label': 'Choisir une entreprise' },
      h('button', { class: 'blason-choix', type: 'button', 'aria-pressed': String(!vue), onclick: () => voir('') }, 'Toutes'),
      d.entreprises.map((e) => h('button', { class: 'blason-choix', type: 'button', 'aria-pressed': String(vue === e.domaine), onclick: () => voir(e.domaine) }, marque(e, 'mini'), e.nom))) : null;
    const montrees = vue ? d.entreprises.filter((e) => e.domaine === vue) : d.entreprises;
    const relies = d.cockpits.length ? h('section', { class: 'carte' }, h('h2', null, 'Cockpits reliés'), d.cockpits.map((c) => h('div', { class: 'paire' },
      h('span', null, `${c.nom} · ${c.cle}`),
      h('span', null, h('button', { class: 'relire', type: 'button', onclick: async () => {
        if (!window.confirm(`Retirer le lien avec le cockpit de ${c.nom} ? Pense aussi à révoquer sa clé dans le cockpit.`)) return;
        try { await appel('/api/cockpits/retirer', { id: c.id }); bulle('Cockpit retiré.'); await pageDirigeant(); } catch (err) { bulle(err.message, true); }
      } }, 'Retirer'))))) : null;
    scene().replaceChildren(...[
      entete('Dirigeant', 'Toutes tes entreprises et toutes tes IA, au même endroit. Chaque cockpit fait foi pour son entreprise.', d.cockpits.length ? actualiser : null),
      h('div', { class: 'grille g-4' }, tuile(a.validations + a.missions, 'À valider ou arbitrer'), tuile(a.alertes_hautes, 'Alertes hautes'), tuile(d.ia.brain.agents + d.ia.cockpits.reduce((s, c) => s + c.agents_actifs, 0), 'IA à ton service'), tuile(d.entreprises.length, 'Entreprises')),
      a.arrets_urgence ? h('p', { class: 'etiquette danger' }, `${a.arrets_urgence} cockpit(s) à l'arrêt d'urgence.`) : null,
      pastilles,
      h('div', { class: 'grille g-2' },
        h('div', { class: 'pile' }, d.entreprises.length ? montrees.map(carteEntreprise) : h('div', { class: 'carte' }, h('p', { class: 'vide' }, 'Aucune entreprise dans ton Brain pour le moment. Dis « nouvelle entreprise : … » à ton assistant.'))),
        h('div', { class: 'pile' }, formulaire, relies,
          h('section', { class: 'carte' }, h('h2', null, 'Qui fait quoi'), h('ul', { class: 'liste' }, [
            'Toi et ton assistant : les priorités entre tes entreprises, ta vie et ton patrimoine.',
            'Le cockpit d\'une entreprise : ses clients, ses ventes, ses processus et ses agents. Il fait foi.',
            'Le Super Agent d\'un cockpit : les missions qui traversent plusieurs pôles de cette entreprise.',
            'Ton assistant lit l\'état de chaque cockpit et y dépose des tâches ; il ne recopie rien et ne pilote pas ses agents.',
          ].map((x) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, x))))),
          d.autres_domaines.length ? h('section', { class: 'carte' }, h('h2', null, 'Pilotés dans le Brain'), d.autres_domaines.map((x) => h('div', { class: 'paire' }, h('span', null, x.nom), h('span', null, 'jamais dans un cockpit')))) : null)),
    ].filter(Boolean));
  }

  // ---------- Réglages : l'apparence ----------
  function carteApparence(g) {
    const hab = g.apparence; const racine = document.documentElement;
    const enregistrer = async (changement, message) => { try { await appel('/api/apparence', changement); bulle(message || 'C’est enregistré.'); await pageReglages(); } catch (e) { bulle(e.message, true); } };
    const mode = h('select', { class: 'champ', id: 'choix-mode', 'aria-label': 'Mode de l’interface' }, [['sombre', 'Sombre'], ['clair', 'Clair'], ['auto', 'Comme mon ordinateur']].map(([v, n]) => h('option', { value: v }, n)));
    mode.value = hab.mode; mode.addEventListener('change', () => changerMode(mode.value));
    const nom = h('input', { class: 'champ', type: 'text', maxlength: hab.longueur_nom, value: hab.noms.assistant, placeholder: g.assistant, 'aria-label': 'Nom de l’assistant' });
    const sous = h('input', { class: 'champ', type: 'text', maxlength: hab.longueur_nom, value: hab.noms.sous_titre, placeholder: 'Brain OS', 'aria-label': 'Ligne sous le nom' });
    // Couleurs : un jeu tout prêt, ou trois couleurs choisies. On voit le résultat avant d'enregistrer.
    const origine = hab.palettes[0];
    const teintes = [['debut', 'Début'], ['milieu', 'Milieu'], ['fin', 'Fin']].map(([k, n]) => {
      const c = h('input', { type: 'color', value: hab.couleurs[k] || origine[k], 'aria-label': `Couleur : ${n.toLowerCase()} du dégradé` });
      c.addEventListener('input', () => racine.style.setProperty(`--${k}`, c.value));
      c.addEventListener('change', () => enregistrer({ couleurs: { [k]: c.value } }, 'Couleur enregistrée.'));
      return h('label', { class: 'teinte' }, c, n);
    });
    const palettes = h('div', { class: 'palettes', role: 'group', 'aria-label': 'Jeux de couleurs' }, hab.palettes.map((p) => {
      const b = h('button', { class: 'palette-choix', type: 'button', 'aria-pressed': String(hab.palette === p.id), onclick: () => enregistrer({ palette: p.id }, `Couleurs « ${p.nom} ».`) }, h('i'), p.nom);
      b.firstChild.style.background = `linear-gradient(115deg, ${p.debut}, ${p.milieu} 52%, ${p.fin})`;
      return b;
    }));
    // Les espaces : un nom à soi pour chacun, et la case décochée le retire du menu.
    const champsAxes = {}; const champsEspaces = {}; const cases = {};
    const liste = h('div', { class: 'espaces-noms' }, GROUPES.map(([cle, titre, ids]) => {
      champsAxes[cle] = h('input', { class: 'champ', type: 'text', maxlength: hab.longueur_nom, value: hab.noms.axes[cle] || '', placeholder: titre, 'aria-label': `Nom de la partie « ${titre} »` });
      return h('div', { class: 'axe' }, champsAxes[cle], ids.map((id) => {
        const o = ONGLETS.find((x) => x[0] === id); const fixe = hab.toujours_la.includes(id);
        cases[id] = h('input', { type: 'checkbox', disabled: fixe, title: fixe ? 'Cet espace reste toujours affiché' : 'Afficher dans le menu', 'aria-label': `Afficher « ${o[1]} » dans le menu` });
        cases[id].checked = !hab.masques.includes(id);
        champsEspaces[id] = h('input', { class: 'champ', type: 'text', maxlength: hab.longueur_nom, value: hab.noms.espaces[id] || '', placeholder: o[1], 'aria-label': `Nom de l’espace « ${o[1]} »` });
        return h('div', { class: 'espace-ligne' }, cases[id], icone(o[2]), champsEspaces[id]);
      }));
    }));
    // Les pastilles : tout couper d'un geste, ou espace par espace. Chaque ligne dit ce que son chiffre compte.
    const past = g.pastilles || { actif: true, espaces: [] };
    const pastOui = h('input', { type: 'checkbox', role: 'switch' }); pastOui.checked = past.actif !== false;
    const pastCases = past.espaces.map((p) => { const c = h('input', { type: 'checkbox', disabled: past.actif === false }); c.checked = !p.coupe; return [p, c]; });
    const sansPastille = () => pastCases.filter(([, c]) => !c.checked).map(([p]) => p.id);
    pastOui.addEventListener('change', () => enregistrer({ pastilles: { actif: pastOui.checked } }, pastOui.checked ? 'Pastilles affichées.' : 'Pastilles coupées.'));
    for (const [, c] of pastCases) c.addEventListener('change', () => enregistrer({ pastilles: { sans: sansPastille() } }, 'C’est enregistré.'));
    const pastDetails = h('details', null, h('summary', null, 'Pastilles de notification sur le menu'),
      h('p', { class: 'petit' }, 'Un petit chiffre se pose sur un raccourci quand quelque chose t’attend, comme sur les applications d’un téléphone. Rien à traiter : pas de pastille.'),
      h('label', { class: 'case' }, pastOui, 'Afficher les pastilles'),
      h('div', { class: 'pastilles-reglage' }, pastCases.map(([p, c]) => h('label', { class: 'case' }, c, h('span', null, h('strong', null, nomEspace(p.id)), h('span', { class: 'petit' }, ` · ${p.quoi}`), p.n ? h('span', { class: 'petit' }, ` (${p.n} en ce moment)`) : null)))));
    pastDetails.open = Boolean(etat.pastillesOuvertes); pastDetails.addEventListener('toggle', () => { etat.pastillesOuvertes = pastDetails.open; });
    const tout = () => ({ noms: { assistant: nom.value, sous_titre: sous.value, axes: Object.fromEntries(Object.entries(champsAxes).map(([k, c]) => [k, c.value])), espaces: Object.fromEntries(Object.entries(champsEspaces).map(([k, c]) => [k, c.value])) }, masques: Object.entries(cases).filter(([, c]) => !c.checked).map(([k]) => k) });
    // Revenir à l'origine demande deux clics : le premier prévient, le second le fait.
    let pret = false;
    const remettre = h('button', { class: 'bouton', type: 'button', onclick: async () => {
      if (!pret) { pret = true; remettre.textContent = 'Clique encore pour confirmer'; setTimeout(() => { pret = false; remettre.textContent = 'Revenir à l’apparence d’origine'; }, 4000); return; }
      try { await appel('/api/apparence/remettre', {}); bulle('Apparence d’origine. L’ancienne est gardée dans 00_systeme/interface.avant.json.'); await pageReglages(); } catch (e) { bulle(e.message, true); }
    } }, 'Revenir à l’apparence d’origine');
    const details = h('details', null, h('summary', null, 'Renommer ou masquer les espaces du menu'),
      h('p', { class: 'petit' }, 'Un champ vide garde le nom d’origine. Un espace décoché quitte le menu, mais reste joignable par « Aller à… ». Renommer ne change que l’affichage : tes dossiers et tes commandes restent les mêmes.'), liste);
    details.open = Boolean(etat.espacesOuverts); details.addEventListener('toggle', () => { etat.espacesOuverts = details.open; });
    return h('section', { class: 'carte apparence' }, h('h2', null, 'Apparence'),
      h('div', { class: 'deux' },
        h('div', { class: 'rubrique' }, h('span', { class: 'petit' }, 'Mode'), h('div', { class: 'ligne-mode' }, basculeJourNuit(), mode)),
        h('div', { class: 'rubrique' }, h('span', { class: 'petit' }, 'Couleurs'), palettes, h('div', { class: 'teintes' }, teintes)),
        h('label', { class: 'rubrique' }, h('span', { class: 'petit' }, 'Nom de ton assistant'), nom),
        h('label', { class: 'rubrique' }, h('span', { class: 'petit' }, 'Ligne sous le nom'), sous)),
      h('p', { class: 'petit' }, 'Le nom change ici, dans l’interface. Pour qu’il se présente aussi sous ce nom dans Claude Code, dis-lui « change ton nom ».'),
      details,
      h('div', { class: 'rangee' }, h('button', { class: 'bouton plein', type: 'button', onclick: () => enregistrer(tout(), 'Noms et espaces enregistrés.') }, 'Enregistrer les noms'), remettre),
      pastDetails,
      h('p', { class: 'petit' }, 'Ton apparence est gardée dans ton Brain (00_systeme/interface.json) : elle te suit sur un autre ordinateur.'));
  }

  // ---------- Réglages ----------
  async function pageReglages() {
    await rafraichir(); const g = etat.general;
    const listeVoix = h('select', { class: 'champ', 'aria-label': 'Voix' });
    const remplirVoix = () => {
      const v = ('speechSynthesis' in window ? speechSynthesis.getVoices() : []).filter((x) => x.lang && x.lang.startsWith('fr'));
      listeVoix.replaceChildren(h('option', { value: '' }, 'Voix française par défaut'), ...v.map((x) => h('option', { value: x.name }, `${x.name}${x.localService ? ' · sur cet ordinateur' : ' · en ligne'}`)));
      listeVoix.value = garde.lire('voix', '');
    };
    remplirVoix(); if ('speechSynthesis' in window) speechSynthesis.addEventListener('voiceschanged', remplirVoix, { once: true });
    listeVoix.addEventListener('change', () => { garde.ecrire('voix', listeVoix.value); lire(`Bonjour, je suis ${g.assistant}.`); });
    const vitesse = h('select', { class: 'champ', 'aria-label': 'Vitesse' }, [['0.85', 'Posée'], ['1', 'Normale'], ['1.15', 'Vive'], ['1.3', 'Rapide']].map(([v, n]) => h('option', { value: v }, n)));
    vitesse.value = String(garde.lire('vitesse', 1)); vitesse.addEventListener('change', () => garde.ecrire('vitesse', Number(vitesse.value)));

    const jeton = h('input', { class: 'champ', type: 'password', autocomplete: 'off', placeholder: 'Le jeton donné par BotFather', 'aria-label': 'Jeton du bot Telegram' });
    const action = (texte, fait) => h('button', { class: 'bouton', type: 'button', onclick: async (e) => { e.currentTarget.disabled = true; try { await fait(); } catch (err) { bulle(err.message, true); } e.currentTarget.disabled = false; } }, texte);
    scene().replaceChildren(entete('Réglages'),
      carteApparence(g),
      h('div', { class: 'grille g-2' },
        h('div', { class: 'pile' },
          h('section', { class: 'carte pile' }, h('h2', null, 'La voix'),
            g.voix.parole_locale ? h('p', null, 'La voix locale (Piper) est installée : les réponses sont lues sur ton ordinateur.') : h('div', { class: 'pile' }, h('p', { class: 'petit' }, 'Voix du navigateur. Les voix marquées « sur cet ordinateur » ne sortent pas de ta machine.'), listeVoix, vitesse),
            h('p', { class: 'petit' }, g.voix.ecoute_locale ? 'L\'écoute locale (Whisper) est installée : ta voix reste sur ton ordinateur.' : 'Micro : dictée du navigateur. Ta voix est alors envoyée au service de ton navigateur pour être transcrite. Pour une écoute locale, demande à ton assistant d\'installer la voix locale.'),
            h('div', null, h('button', { class: 'bouton', type: 'button', onclick: () => lire(`Bonjour${g.prenom ? ` ${g.prenom}` : ''}, je suis ${g.assistant}. Je suis prêt.`) }, 'Essayer la voix'))),
          h('section', { class: 'carte pile' }, h('h2', null, 'Ton téléphone (Telegram)'),
            h('p', { class: 'petit' }, g.telegram.associe ? 'Ton bot est relié : tu reçois le brief et les alertes sur ton téléphone.' : g.telegram.jeton ? 'Le jeton est enregistré. Envoie « bonjour » à ton bot dans Telegram, puis clique sur « Associer ».' : 'Crée ton bot avec @BotFather dans Telegram, puis colle son jeton ici. Il est gardé dans le dossier privé de cet ordinateur, jamais dans ton Brain.'),
            h('div', { class: 'formulaire' }, jeton, action('Enregistrer', async () => { if (!jeton.value.trim()) return; await appel('/api/reglages/telegram', { jeton: jeton.value.trim() }); jeton.value = ''; bulle('Jeton enregistré.'); await pageReglages(); })),
            h('div', { class: 'formulaire' }, action('Associer', async () => { await appel('/api/reglages/telegram/associer', {}); bulle('Téléphone relié.'); await pageReglages(); }), g.telegram.associe ? action('Envoyer un test', async () => { await appel('/api/reglages/telegram/tester', {}); bulle('Message envoyé.'); }) : null))),
        h('div', { class: 'pile' },
          h('section', { class: 'carte' }, h('h2', null, 'Ce que cette page peut faire'),
            h('ul', { class: 'liste' }, [
              'Elle n\'est visible que depuis cet ordinateur : rien n\'est ouvert sur internet.',
              `Ici, ${g.assistant} lit ton Brain, te répond, et range une idée ou une tâche.`,
              'Il ne modifie rien d\'autre, n\'envoie rien, ne paie rien et ne supprime rien : pour ça, tu passes par Claude Code.',
              'Les parties sensibles (santé, vie perso, finances, patrimoine, introspection) ne s\'affichent jamais ici.',
            ].map((t) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, t))))),
          h('section', { class: 'carte' }, h('h2', null, 'À propos'),
            h('div', { class: 'paire' }, h('span', null, 'Brain OS'), h('span', null, `version ${g.version}`)),
            h('div', { class: 'paire' }, h('span', null, 'Mises à jour'), h('span', null, h('button', { class: 'relire', type: 'button', onclick: () => aller('maj') }, g.mise_a_jour ? `${g.mise_a_jour} disponible : voir` : 'ouvrir'))),
            h('div', { class: 'paire' }, h('span', null, 'Raccourcis'), h('span', null, 'Ctrl + K : aller à… · Ctrl + B : réduire le menu'))))));
  }

  // ---------- Projets : les projets ouverts de chaque entreprise, lus dans le Brain ----------
  async function pageProjets() {
    const r = await appel('/api/registre');
    if (!etat.general) await rafraichir();
    const projets = r.projets || [];
    const clos = (p) => /^(archiv|termin|clos|abandon)/i.test(p.statut);
    const parDomaine = (r.domaines || []).map((d) => ({ d, liste: projets.filter((p) => p.domaine === d.dossier) })).filter((x) => x.liste.length);
    poser(entete('Projets', `${projets.filter((p) => !clos(p)).length} en cours`),
      parDomaine.length ? null : h('section', { class: 'carte' }, h('p', { class: 'vide' }, `Aucun projet pour l'instant. Demande à ${etat.general.assistant} : « crée un projet … ».`)),
      ...parDomaine.map(({ d, liste }) => h('section', { class: 'carte' }, h('h2', null, d.nom),
        h('ul', { class: 'liste' }, liste.map((p) => h('li', { class: `ligne${clos(p) ? ' passe' : ''}` }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, p.nom), h('div', { class: 'detail' }, p.chemin)),
          p.echeance ? h('span', { class: `etiquette${!clos(p) && p.echeance < etat.general.date ? ' retard' : ''}` }, jourLisible(p.echeance)) : null,
          h('span', { class: 'etiquette' }, p.statut)))))));
  }
  // ---------- Les univers pas encore construits : la page le dit simplement ----------
  async function pageAVenir() {
    if (!etat.general) await rafraichir();
    const g = etat.general;
    poser(entete(nomOrigine(etat.onglet), 'Bientôt'),
      h('section', { class: 'carte' }, h('h2', null, 'Cet espace arrive'),
        h('p', null, 'Il n\'est pas encore construit : il arrivera dans une prochaine version de Brain OS.'),
        h('p', { class: 'petit' }, `En attendant, tu peux en parler à ${g.assistant}, ou retirer cet onglet du menu dans les réglages.`),
        h('div', { class: 'bas' }, h('button', { class: 'bouton plein', type: 'button', onclick: () => aller('parler') }, `Parler à ${g.assistant}`), h('button', { class: 'bouton', type: 'button', onclick: () => aller('reglages') }, 'Ouvrir les réglages'))));
  }
  const PAGES = { projets: pageProjets, life: pageAVenir, skools: pageAVenir, coaching: pageAVenir, aujourdhui: pageAujourdhui, agenda: pageAgenda, contacts: pageContacts, webinaires: pageWebinaires, mails: pageMails, dirigeant: pageDirigeant, parler: pageAujourdhui, taches: pageTaches, croissance: pageCroissance, vues: pageVues, equipe: pageEquipe, routines: pageRoutines, outils: pageOutils, confiance: pageConfiance, packs: pagePacks, h24: page24h, maj: pageMaj, reglages: pageReglages };
  // Les modules chargés avant ce fichier (idees.js) apportent leurs pages et le sous-menu de leur espace.
  for (const module of window.BrainModules || []) {
    const m = module({ h, appel, bulle, entete, scene, etat, aller, rafraichir, colonnes, jourLisible, icone, prose, garde, envoyer, adresse, espaces: espacesDuPortail, capture: () => capture, pages: () => PAGES });
    Object.assign(PAGES, m.pages || {}); Object.assign(SOUS_MENUS, m.sousMenus || {}); if (m.capture) capture = m.capture; if (m.agendaMois) agendaMois = m.agendaMois; if (m.cerveau) cerveau = m.cerveau; if (m.portail) portail = m.portail; if (m.cloche) clocheAlertes = m.cloche; if (m.synchro) boutonSynchro = m.synchro;
  }

  // ---------- Départ ----------
  if (!code) porte();
  else {
    dessinerBarre();
    if (capture) document.body.append(h('button', { class: 'capture-flottante', type: 'button', title: 'Noter une idée', 'aria-label': 'Noter une idée', onclick: () => capture.ouvrir() }, icone('idee')));
    if (cerveau) document.body.append(h('button', { class: 'cerveau-flottant', type: 'button', title: 'Second cerveau', 'aria-label': 'Ouvrir le second cerveau', onclick: () => cerveau.ouvrir() }, cerveau.icone(true)));
    rafraichir().then(() => { const voulu = location.hash.slice(1); return aller(garde.lire('apres-maj', null) ? 'maj' : PAGES[voulu] ? voulu : 'aujourdhui', true); }).catch((e) => { if (document.getElementById('scene')) scene().replaceChildren(h('div', { class: 'carte' }, h('h2', null, 'Un souci'), h('p', null, e.message))); });
    // Les nouvelles notifications arrivent sans recharger la page.
    setInterval(() => { if (document.visibilityState === 'visible' && etat.onglet === 'aujourdhui') pageAujourdhui().catch(() => {}); }, 60000);
    // Ailleurs que sur l'accueil, seules les pastilles du menu sont relues : chaque minute, et quand on revient sur la page.
    setInterval(() => { if (etat.onglet !== 'aujourdhui') surveillerPastilles(0); }, 60000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') surveillerPastilles(0); });
  }
})();
