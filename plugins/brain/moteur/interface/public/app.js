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
    if (u.searchParams.has('code')) { sessionStorage.setItem('brain.code', code); u.searchParams.delete('code'); history.replaceState(null, '', u.pathname); }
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
    return brut ? r.blob() : r.json();
  }
  function porte() {
    document.getElementById('app').replaceChildren(h('div', { class: 'porte' }, h('div', { class: 'carte' },
      h('div', { class: 'pastille' }), h('h1', null, 'La porte est fermée'),
      h('p', { class: 'petit' }, 'Cette page s\'ouvre avec le lien affiché quand tu lances l\'interface. Demande à ton assistant « lance l\'interface », ou relance le raccourci sur ton bureau, puis ouvre le nouveau lien.'))));
  }

  // ---------- L'état ----------
  const etat = { onglet: 'aujourdhui', general: null, session: '', fil: [], sousIdees: 'idees', vue: '', moisVue: null, registre: null };
  const ONGLETS = [
    ['aujourdhui', 'Aujourd\'hui', 'accueil'], ['parler', 'Parler', 'micro'], ['idees', 'Idées', 'idee'], ['taches', 'Tâches', 'tache'],
    ['vues', 'Vues', 'vues'], ['equipe', 'Équipe', 'equipe'], ['routines', 'Routines', 'routine'], ['outils', 'Outils', 'outil'], ['confiance', 'Confiance', 'bouclier'], ['reglages', 'Réglages', 'reglage'],
  ];
  const scene = () => document.getElementById('scene');

  function appliquerTheme(t) {
    const c = (t && t.couleurs) || {};
    for (const [k, v] of Object.entries(c)) if (/^#[0-9a-fA-F]{6}$/.test(v)) document.documentElement.style.setProperty(`--${k}`, v);
  }
  function dessinerBarre() {
    const g = etat.general; const c = (g && g.compteurs) || {};
    const comptes = { idees: c.idees, taches: c.taches };
    document.getElementById('barre').replaceChildren(
      h('div', { class: 'marque' }, h('div', { class: 'pastille' }), h('div', null, h('div', { class: 'nom' }, (g && g.assistant) || 'Assistant'), h('div', { class: 'sous' }, 'Brain OS'))),
      ...ONGLETS.map(([id, nom, ic]) => h('button', { class: 'onglet', type: 'button', 'aria-current': etat.onglet === id ? 'page' : null, onclick: () => aller(id) }, icone(ic), h('span', null, nom), comptes[id] ? h('span', { class: 'compte' }, comptes[id]) : null)),
      h('div', { class: 'pied' }, h('div', { class: 'verrou' }, icone('verrou'), h('span', null, 'Visible depuis cet ordinateur seulement.')), g ? h('div', null, `Version ${g.version}`) : null),
    );
  }
  async function aller(id) {
    etat.onglet = id; dessinerBarre();
    scene().replaceChildren(h('p', { class: 'attente' }, 'Un instant…'));
    try { await PAGES[id](); } catch (e) { scene().replaceChildren(h('div', { class: 'carte' }, h('h2', null, 'Un souci'), h('p', null, e.message))); }
    scene().focus({ preventScroll: true });
  }
  async function rafraichir() { etat.general = await appel('/api/etat'); appliquerTheme(etat.general.theme); document.title = etat.general.assistant; dessinerBarre(); }
  function entete(titre, sous, droite) { return h('header', { class: 'entete' }, h('div', null, h('h1', null, titre), sous ? h('p', { class: 'date' }, sous) : null), droite || null); }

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
  async function pageAujourdhui() {
    await rafraichir();
    const g = etat.general; const c = g.compteurs; const b = g.budget;
    const heure = new Date().getHours();
    const salut = heure < 5 ? 'Bonne nuit' : heure < 18 ? 'Bonjour' : 'Bonsoir';
    const tuile = (valeur, titre, note, vers) => h('button', { class: 'chiffre', type: 'button', onclick: () => aller(vers) }, h('span', { class: 'valeur' }, valeur), h('span', { class: 'titre' }, titre), h('span', { class: 'note' }, note || ''));
    const jauge = h('div', { class: 'jauge' }, h('i')); jauge.firstChild.style.width = `${Math.min(100, b.pourcent || 0)}%`;
    scene().replaceChildren(
      entete(h('span', null, `${salut}${g.prenom && !/^à remplir$/i.test(g.prenom) ? ` ${g.prenom}` : ''}`, h('span', { class: 'degrade' }, '.')), new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }),
        h('button', { class: 'bouton plein', type: 'button', onclick: () => aller('parler') }, icone('micro'), `Parler à ${g.assistant}`)),
      h('div', { class: 'grille g-4' },
        tuile(c.taches, 'tâches ouvertes', c.en_retard ? `${c.en_retard} en retard` : '', 'taches'),
        tuile(c.idees, 'idées à trier', '', 'idees'),
        tuile(c.agents, c.agents > 1 ? 'agents' : 'agent', '', 'equipe'),
        tuile(c.routines, 'routines actives', '', 'routines')),
      carteRelances(g),
      h('div', { class: 'grille g-2', }, h('div', { class: 'pile' },
        h('section', { class: 'carte' }, h('h2', null, g.brief ? `Le brief · ${jourLisible(g.brief.date)}` : 'Le brief'),
          g.brief ? prose(g.brief.texte) : h('p', { class: 'vide' }, `Pas encore de brief. Il arrive chaque matin avec la routine « brief-du-matin », ou demande-le à ${g.assistant}.`),
          g.brief ? h('p', null, h('button', { class: 'bouton', type: 'button', onclick: () => lire(g.brief.texte) }, 'Lire à voix haute')) : null),
        h('section', { class: 'carte' }, h('h2', null, 'Tes priorités'),
          g.priorites.length ? h('ul', { class: 'liste' }, g.priorites.map((t) => h('li', { class: 'ligne' },
            h('button', { class: 'coche', type: 'button', title: 'Marquer comme faite', 'aria-label': `Marquer « ${t.titre} » comme faite`, onclick: () => marquerFaite(t).catch((e) => bulle(e.message, true)) }, icone('coche')),
            h('div', { class: 'corps' }, h('div', { class: 'titre' }, t.titre), h('div', { class: 'detail' }, etiquettesTache(t, g.date))))))
            : h('p', { class: 'vide' }, 'Rien d\'ouvert. Profite.'))),
      h('div', { class: 'pile' },
        h('section', { class: 'carte' }, h('h2', null, 'Notifications'),
          g.notifications.length ? h('ul', { class: 'liste' }, g.notifications.slice(0, 6).map((n) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, n.titre), h('div', { class: 'detail' }, n.texte), h('div', { class: 'detail' }, `${jourLisible(n.date)} · ${n.heure}`)))))
            : h('p', { class: 'vide' }, 'Aucun message pour l\'instant.')),
        h('section', { class: 'carte' }, h('h2', null, 'L\'état de ton Brain'),
          h('div', { class: 'paire' }, h('span', null, 'Budget IA du mois'), h('span', null, b.plafond ? `${fr(b.depense)} $ sur ${fr(b.plafond)} $` : `${fr(b.depense)} $`)), jauge,
          b.alerte ? h('p', { class: 'petit' }, b.alerte) : null,
          h('div', { class: 'paire' }, h('span', null, 'Dernière sauvegarde chiffrée'), h('span', null, g.sauvegarde.derniere ? ilYA(g.sauvegarde.derniere) : 'pas encore')),
          h('div', { class: 'paire' }, h('span', null, 'Téléphone'), h('span', null, g.telegram.associe ? 'relié' : 'non relié')),
          g.actions_incertaines ? h('div', { class: 'paire' }, h('span', null, 'Actions à vérifier'), h('button', { class: 'relire', type: 'button', onclick: () => aller('confiance') }, `${g.actions_incertaines} au résultat incertain`)) : null,
          g.mise_a_jour ? h('div', { class: 'paire' }, h('span', null, 'Mise à jour'), h('span', null, `version ${g.mise_a_jour} disponible`)) : null))),
    );
  }

  // ---------- Parler ----------
  const voix = { reco: null, ecoute: false, audio: null };
  function arreterLecture() { try { speechSynthesis.cancel(); } catch { /* rien */ } if (voix.audio) { voix.audio.pause(); voix.audio = null; } }
  async function lire(texte) {
    arreterLecture();
    const t = pourLaVoix(texte); if (!t) return;
    const g = etat.general;
    if (g && g.voix.parole_locale) {
      try { const son = await appel('/api/voix/dire', { texte: t }, true); const a = new Audio(URL.createObjectURL(son)); voix.audio = a; a.addEventListener('ended', () => URL.revokeObjectURL(a.src)); await a.play(); return; } catch { bulle('La voix locale n\'a pas pu être lue : j\'utilise la voix du navigateur.', true); }
    }
    if (!('speechSynthesis' in window)) { bulle('Ce navigateur ne sait pas lire à voix haute.', true); return; }
    const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; u.rate = Number(garde.lire('vitesse', 1)) || 1;
    const choisie = garde.lire('voix', ''); const dispo = speechSynthesis.getVoices();
    const v = dispo.find((x) => x.name === choisie) || dispo.find((x) => x.lang === 'fr-FR' && x.localService) || dispo.find((x) => x.lang && x.lang.startsWith('fr'));
    if (v) u.voice = v;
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
  async function enregistrementLocal(surFin) {
    const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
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

  async function pageParler() {
    if (!etat.general) await rafraichir();
    const g = etat.general;
    const orbe = h('button', { class: 'orbe', type: 'button', 'aria-label': 'Parler' }, icone('micro'));
    const gros = h('div', { class: 'gros' }, `Parle à ${g.assistant}`);
    const fin = h('div', { class: 'fin' }, 'Appuie sur le rond, ou écris ci-dessous.');
    const fil = h('div', { class: 'fil', 'aria-live': 'polite' });
    const champ = h('textarea', { class: 'champ', rows: '1', placeholder: 'Écris ici… (Entrée pour envoyer)', 'aria-label': 'Ton message' });
    const envoyerB = h('button', { class: 'bouton plein', type: 'button', 'aria-label': 'Envoyer' }, icone('envoyer'));
    const auto = h('input', { type: 'checkbox' }); auto.checked = garde.lire('lecture_auto', true);
    auto.addEventListener('change', () => { garde.ecrire('lecture_auto', auto.checked); if (!auto.checked) arreterLecture(); });
    const avis = h('div');

    const dessinerFil = () => {
      fil.replaceChildren(...etat.fil.map((m) => h('div', { class: `message ${m.de}${m.souci ? ' souci' : ''}` }, m.de === 'lui' && !m.souci ? prose(m.texte) : m.texte,
        m.de === 'lui' && !m.souci ? h('button', { class: 'relire', type: 'button', onclick: () => lire(m.texte) }, 'Réécouter') : null)));
      if (!etat.fil.length) fil.append(h('p', { class: 'petit' }, `Demande par exemple : « Où j'en suis cette semaine ? », « Note une idée : … », « Qu'est-ce qui traîne ? ». Ici, ${g.assistant} lit ton Brain et range une idée ou une tâche. Pour modifier, envoyer ou supprimer quelque chose, c'est dans Claude Code.`));
      fil.scrollTop = fil.scrollHeight;
    };
    const mode = (m) => {
      orbe.classList.toggle('ecoute', m === 'ecoute'); orbe.classList.toggle('pense', m === 'pense');
      orbe.replaceChildren(icone(m === 'ecoute' ? 'stop' : 'micro'));
      gros.textContent = m === 'ecoute' ? 'Je t\'écoute…' : m === 'pense' ? `${g.assistant} réfléchit…` : `Parle à ${g.assistant}`;
      fin.textContent = m === 'ecoute' ? 'Appuie de nouveau quand tu as fini.' : m === 'pense' ? 'Ça peut prendre quelques secondes.' : 'Appuie sur le rond, ou écris ci-dessous.';
      envoyerB.disabled = m === 'pense';
    };
    async function envoyer(texte) {
      const t = String(texte || '').trim(); if (!t || envoyerB.disabled) return;
      arreterLecture(); champ.value = '';
      etat.fil.push({ de: 'moi', texte: t }); dessinerFil(); mode('pense');
      try {
        const r = await appel('/api/demande', { texte: t, session: etat.session });
        etat.session = r.session || etat.session;
        etat.fil.push({ de: 'lui', texte: r.texte }); dessinerFil();
        if (auto.checked) lire(r.texte);
        rafraichir().catch(() => {});
      } catch (e) { etat.fil.push({ de: 'lui', texte: e.message, souci: true }); dessinerFil(); }
      mode('repos');
    }
    let arreterLocal = null;
    async function basculerEcoute() {
      arreterLecture();
      if (voix.ecoute) { voix.ecoute = false; if (arreterLocal) { arreterLocal(); arreterLocal = null; } else if (voix.reco) voix.reco.stop(); return; }
      if (g.voix.ecoute_locale) {
        try { arreterLocal = await enregistrementLocal((t) => { mode('repos'); if (t) envoyer(t); }); voix.ecoute = true; mode('ecoute'); } catch { bulle('Le micro n\'est pas accessible. Autorise-le dans ton navigateur.', true); }
        return;
      }
      const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Reco) { bulle('Ce navigateur ne propose pas la dictée. Écris ton message, ou utilise Chrome ou Edge.', true); return; }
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
      let dit = '';
      r.addEventListener('result', (e) => { dit = Array.from(e.results).map((x) => x[0].transcript).join(' '); champ.value = dit; });
      r.addEventListener('error', (e) => { if (e.error === 'not-allowed') bulle('Le micro n\'est pas autorisé pour cette page.', true); });
      r.addEventListener('end', () => { voix.ecoute = false; mode('repos'); if (dit.trim()) envoyer(dit); });
      try { r.start(); voix.ecoute = true; mode('ecoute'); } catch { bulle('La dictée n\'a pas pu démarrer.', true); }
    }
    orbe.addEventListener('click', () => { basculerEcoute(); });
    envoyerB.addEventListener('click', () => envoyer(champ.value));
    champ.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); envoyer(champ.value); } });
    champ.addEventListener('input', () => { champ.style.height = 'auto'; champ.style.height = `${Math.min(160, champ.scrollHeight)}px`; });

    scene().replaceChildren(h('div', { class: 'parler' },
      h('div', { class: 'pile' }, h('div', { class: 'orbe-zone' }, orbe, h('div', { class: 'orbe-texte' }, gros, fin)), avis),
      fil,
      h('div', { class: 'pile' }, h('div', { class: 'saisie' }, champ, envoyerB), h('label', { class: 'case' }, auto, 'Lire les réponses à voix haute'))));
    dessinerFil();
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
  async function pageIdees() {
    const table = etat.sousIdees;
    const lignes = await appel(`/api/table?nom=${table}`);
    const statuts = table === 'idees' ? ['nouvelle', 'gardee', 'planifiee', 'realisee', 'en-sommeil', 'abandonnee'] : ['idee', 'en-production', 'pret', 'publie', 'abandonnee'];
    const actives = lignes.filter((l) => !['realisee', 'abandonnee', 'publie'].includes(l.statut)).sort((a, b) => (b.signal || 1) - (a.signal || 1) || String(b.cree || '').localeCompare(String(a.cree || '')));
    const bascule = h('div', { class: 'sous-onglets', role: 'group', 'aria-label': 'Type' }, [['idees', 'Idées'], ['contenus', 'Contenus']].map(([id, nom]) => h('button', { type: 'button', 'aria-pressed': String(table === id), onclick: () => { etat.sousIdees = id; pageIdees(); } }, nom)));
    scene().replaceChildren(
      entete(table === 'idees' ? 'Tes idées' : 'Ta banque de contenus', `${actives.length} en cours · ${lignes.length} en tout`, bascule),
      h('div', { class: 'pile' },
        formulaireAjout(table === 'idees' ? 'Une idée ? Écris-la, ton assistant la rangera.' : 'Une idée de contenu ?', async (t) => {
          const r = await appel('/api/table/ajouter', { table, ligne: table === 'idees' ? { titre: t, statut: 'nouvelle', a_confirmer: true, source: 'interface' } : { titre: t, statut: 'idee', source: 'moi' } });
          bulle(r.doublons && r.doublons.length ? 'Cette idée existait déjà : son signal monte.' : 'Idée rangée.'); await rafraichir(); await pageIdees();
        }),
        actives.length ? h('div', { class: 'grille g-3' }, actives.map((l) => h('article', { class: 'fiche' },
          h('div', { class: 'titre' }, l.titre || '(sans titre)'),
          l.accroche || l.prochain_pas ? h('div', { class: 'champs' }, l.accroche || l.prochain_pas) : null,
          h('div', { class: 'bas' },
            l.priorite === 'haute' ? h('span', { class: 'etiquette haute' }, 'Priorité') : null,
            (l.signal || 1) > 1 ? h('span', { class: 'etiquette' }, `Revenue ${l.signal} fois`) : null,
            l.format ? h('span', { class: 'etiquette' }, l.format) : null,
            l.projet ? h('span', { class: 'etiquette' }, l.projet) : null,
            l.date_prevue ? h('span', { class: 'etiquette' }, jourLisible(l.date_prevue)) : null,
            l.a_confirmer ? h('span', { class: 'etiquette' }, 'À rattacher') : null),
          selectStatut(table, l, statuts, pageIdees))))
          : h('div', { class: 'carte' }, h('p', { class: 'vide' }, 'Rien ici pour l\'instant. Dis « j\'ai une idée » à ton assistant, ou écris-la ci-dessus.'))));
  }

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
    if (!r.domaines.length) { scene().replaceChildren(entete('Ton équipe'), h('div', { class: 'carte' }, h('p', { class: 'vide' }, 'Aucun domaine pour l\'instant. Dis à ton assistant : « crée mon entreprise ».'))); return; }
    scene().replaceChildren(entete('Ton équipe', `${r.casquettes.length} casquettes · ${r.agents.length} agents · ${r.projets.length} projets`),
      h('div', { class: 'pile' }, r.domaines.map((d) => {
        const casq = r.casquettes.filter((c) => c.domaine === d.dossier); const proj = r.projets.filter((p) => p.domaine === d.dossier);
        return h('section', { class: 'carte domaine' },
          h('header', null, h('h3', null, d.nom), d.niveau ? h('span', { class: 'etiquette' }, d.niveau) : null, d.resume ? h('span', { class: 'petit' }, d.resume) : null),
          casq.length ? h('div', { class: 'grille g-3' }, casq.map((c) => {
            const agents = r.agents.filter((a) => a.domaine === d.dossier && a.casquette === c.id && a.statut !== 'archive');
            return h('div', { class: 'casquette' }, h('h4', null, c.nom), c.resume ? h('p', { class: 'petit' }, c.resume) : null,
              agents.map((a) => h('div', { class: 'agent' }, h('span', { class: 'rond' }), h('div', null, h('div', { class: 'titre' }, a.nom), h('div', { class: 'petit' }, a.role), h('div', { class: 'petit' }, `${a.missions || 0} mission(s) · ${a.exemples || 0} exemple(s) réussi(s)`)))));
          })) : h('p', { class: 'vide' }, 'Pas encore de casquette.'),
          proj.length ? h('p', { class: 'petit' }, `Projets : ${proj.map((p) => p.nom || p.dossier).join(' · ')}`) : null);
      })));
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
  async function pageOutils() {
    const [r, applis] = await Promise.all([appel('/api/registre'), appel('/api/applis')]);
    const classe = (e) => (e === 'connecte' ? 'ok' : e === 'expire' ? 'danger' : '');
    scene().replaceChildren(entete('Tes outils', 'Ce qui est branché à ton assistant, et tes applis.'),
      h('div', { class: 'grille g-2' },
        h('section', { class: 'carte' }, h('h2', null, 'Outils connectés'), r.outils.length ? h('ul', { class: 'liste' }, r.outils.map((o) => h('li', { class: 'ligne' },
          h('div', { class: 'corps' }, h('div', { class: 'titre' }, o.nom), h('div', { class: 'detail' }, o.sert_a || o['sert-a'] || '')), h('span', { class: `etiquette ${classe(o.etat)}` }, o.etat === 'connecte' ? 'Connecté' : o.etat === 'expire' ? 'Expiré' : 'À finir'))))
          : h('p', { class: 'vide' }, 'Aucun outil connecté. Dis à ton assistant : « connecte mes outils ».')),
        h('section', { class: 'carte' }, h('h2', null, 'Applis'), applis.length ? h('ul', { class: 'liste' }, applis.map((a) => h('li', { class: 'ligne' },
          h('div', { class: 'corps' }, h('div', { class: 'titre' }, a.titre), h('div', { class: 'detail' }, [a.plateforme, a.statut, a.cout_mensuel ? `${fr(a.cout_mensuel)} € / mois` : ''].filter(Boolean).join(' · '))),
          a.adresse ? h('a', { class: 'lien', href: a.adresse, target: '_blank', rel: 'noopener noreferrer' }, 'Ouvrir') : null)))
          : h('p', { class: 'vide' }, 'Aucune appli enregistrée. Le registre des applis fait partie du pack ERP.'))));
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
    const ligneRegle = (r) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, `« ${r.texte} »`), h('div', { class: 'detail' }, [ACTION[r.action] || r.action, r.outil, r.cible].filter(Boolean).join(' · '))), h('span', { class: `etiquette${r.effet === 'demander' ? ' haute' : ' ok'}` }, r.effet === 'demander' ? 'Toujours demander' : 'Sans demander'));
    scene().replaceChildren(entete('Confiance', `Ce que ${g.assistant} a le droit de faire, et ce qu'il a fait.`),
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
          c.actions.length ? h('ul', { class: 'liste' }, c.actions.map((a) => { const [nom, classe] = STATUT[a.statut] || [a.statut, '']; return h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, `${ACTION[a.action] || a.action}${a.cible ? ` → ${a.cible}` : ''}`), h('div', { class: 'detail' }, `${jourLisible(a.date)} · ${outilLisible(a.outil)} · ${a.par === 'defaut' ? 'règle de base' : a.par === 'lecture-auto' ? 'lecture ouverte aux routines' : `ta ${a.par.replace(/^regle /, 'règle ')}`}${a.origine !== 'session' ? ` · ${a.origine}` : ''}`)), h('span', { class: `etiquette ${classe}` }, nom)); }))
            : h('p', { class: 'vide' }, 'Rien pour l\'instant. Chaque envoi, publication, suppression ou changement dans une application connectée s\'inscrira ici, sans son contenu.'),
          h('p', { class: 'petit' }, 'Une action « incertaine » n\'est jamais relancée toute seule : vérifie dans l\'application, puis dis-le à ton assistant.'))));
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
            g.mise_a_jour ? h('div', { class: 'paire' }, h('span', null, 'Mise à jour'), h('span', null, `${g.mise_a_jour} disponible — dis « mets à jour »`)) : null,
            h('div', { class: 'paire' }, h('span', null, 'Couleurs'), h('span', null, 'dans 00_systeme/interface.json'))))));
  }

  const PAGES = { aujourdhui: pageAujourdhui, parler: pageParler, idees: pageIdees, taches: pageTaches, vues: pageVues, equipe: pageEquipe, routines: pageRoutines, outils: pageOutils, confiance: pageConfiance, reglages: pageReglages };

  // ---------- Départ ----------
  if (!code) porte();
  else {
    dessinerBarre();
    rafraichir().then(() => aller('aujourdhui')).catch((e) => { if (document.getElementById('scene')) scene().replaceChildren(h('div', { class: 'carte' }, h('h2', null, 'Un souci'), h('p', null, e.message))); });
    // Les nouvelles notifications arrivent sans recharger la page.
    setInterval(() => { if (document.visibilityState === 'visible' && etat.onglet === 'aujourdhui') pageAujourdhui().catch(() => {}); }, 60000);
  }
})();
