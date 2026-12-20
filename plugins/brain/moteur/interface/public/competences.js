/* Brain OS — l'univers « Bras droit » : la bibliothèque des compétences (tous les skills, rangés par rayon, à filtrer)
   et les missions (des compétences qui s'enchaînent, dessinées en Gantt comme une chaîne de nœuds).
   Ce fichier se charge avant app.js, qui lui passe ses outils (h, appel, bulle…) au démarrage.
   Tout texte venu d'un skill ou d'une mission s'affiche comme du texte, jamais comme du HTML. */
(function () {
  'use strict';
  window.BrainModules = window.BrainModules || [];
  window.BrainModules.push(function (ui) {
    const { h, appel, bulle, entete, scene, etat, aller, icone, prose, garde, rafraichir } = ui;
    const R = '/api/v1/competences';
    const poser = (...enfants) => scene().replaceChildren(...enfants.flat().filter((x) => x !== null && x !== undefined && x !== false));
    const pluriel = (n, mot, pl) => `${n} ${n > 1 ? (pl || `${mot}s`) : mot}`;
    const sans = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const assistant = () => (etat.general && etat.general.assistant) || 'ton assistant';
    const ICONE_TYPE = { outil: 'outil', connaissance: 'livres', process: 'mission' };
    let biblio = null; // la bibliothèque, gardée le temps de la page

    async function chargerBiblio(force) { if (!biblio || force) biblio = await appel(R); return biblio; }
    const titreDe = (liste, id) => (liste.find((x) => x.id === id) || { titre: id }).titre;
    // Dire une phrase à l'assistant : la fenêtre « Parler » s'ouvre et l'envoie.
    function direA(phrase) { etat.question = phrase; aller('parler'); }

    // ====================== La fiche d'une compétence ======================
    let fermerFiche = null;
    function ouvrirFiche(c, depuis) {
      if (fermerFiche) fermerFiche();
      const b = biblio;
      const corps = h('div', { class: 'comp-pas' }, h('p', { class: 'petit' }, 'Lecture du détail…'));
      const missions = b.competences.filter((x) => x.mission && x.mission.skills.includes(c.nom));
      const essai = c.essayer && !/…/.test(c.essayer) ? c.essayer : '';
      const titreId = `fiche-${c.nom}`;
      const fermer = h('button', { class: 'comp-fermer', type: 'button', 'aria-label': 'Fermer la fiche' }, icone('croix'));
      const boite = h('div', { class: 'comp-fiche', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titreId, 'data-rayon': c.categorie },
        h('header', { class: 'comp-fiche-tete' },
          h('span', { class: 'comp-dos', 'aria-hidden': 'true' }, icone(ICONE_TYPE[c.type] || 'livres')),
          h('div', null, h('h2', { id: titreId }, c.titre), h('p', { class: 'petit' }, `${titreDe(b.categories, c.categorie)}${c.type ? ` · ${titreDe(b.types, c.type)}` : ''} · ${c.origine_titre}`)),
          fermer),
        h('div', { class: 'comp-fiche-corps' },
          h('p', { class: 'comp-resume' }, c.resume),
          h('div', { class: 'rangee comp-etiquettes' }, etiquetteEtat(c), c.type ? h('span', { class: `etiquette comp-type t-${c.type}` }, titreDe(b.types, c.type)) : null, h('span', { class: 'etiquette' }, c.nom)),
          c.quand ? h('section', null, h('h3', null, 'Quand l\'utiliser'), h('p', null, c.quand.replace(/^À utiliser pour\s*/, 'Pour '))) : null,
          c.essayer ? h('section', null, h('h3', null, 'Pour la déclencher, dis'), h('p', { class: 'comp-essai' }, `« ${c.essayer} »`)) : null,
          c.installe === false ? h('section', { class: 'comp-absente' }, h('h3', null, 'Pas encore installée'),
            h('p', null, `Elle arrive avec le ${c.origine_titre}. Installe-le depuis l'espace Packs, ou colle cette ligne dans un terminal :`),
            h('code', { class: 'comp-commande' }, c.commande)) : null,
          missions.length ? h('section', null, h('h3', null, 'Utilisée dans tes missions'), h('ul', { class: 'liste' }, missions.map((m) => h('li', null, h('button', { class: 'relire', type: 'button', onclick: () => { fermerFiche(); ouvrirMission(m.nom); } }, m.titre))))) : null,
          h('section', null, h('h3', null, 'Ce qu\'elle fait, pas à pas'), corps)),
        h('footer', { class: 'rangee comp-fiche-pied' },
          c.mission ? h('button', { class: 'bouton plein', type: 'button', onclick: () => { fermerFiche(); ouvrirMission(c.nom); } }, 'Ouvrir le plan') : null,
          c.mission ? h('button', { class: 'bouton', type: 'button', onclick: () => { fermerFiche(); direA(`Lance la mission « ${c.titre} »`); } }, 'Lancer la mission') : null,
          !c.mission && essai && c.installe !== false ? h('button', { class: 'bouton plein', type: 'button', onclick: () => { fermerFiche(); direA(essai); } }, `Le dire à ${assistant()}`) : null,
          c.installe === false ? h('button', { class: 'bouton plein', type: 'button', onclick: () => { fermerFiche(); aller('packs'); } }, 'Voir les packs') : null));
      const voile = h('div', { class: 'comp-voile', onclick: (e) => { if (e.target === voile) fermerFiche(); } }, boite);
      const clavier = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); fermerFiche(); return; }
        if (e.key !== 'Tab') return;
        const f = [...boite.querySelectorAll('button, [href], input, select, textarea, summary')].filter((x) => !x.disabled);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      };
      fermerFiche = () => { voile.remove(); document.removeEventListener('keydown', clavier, true); fermerFiche = null; if (depuis && depuis.isConnected) depuis.focus(); };
      fermer.addEventListener('click', () => fermerFiche());
      document.addEventListener('keydown', clavier, true);
      document.body.append(voile); fermer.focus();
      appel(`${R}/fiche?nom=${encodeURIComponent(c.nom)}`).then((f) => {
        if (!voile.isConnected) return;
        corps.replaceChildren(f.corps ? prose(f.corps) : h('p', { class: 'petit' }, c.installe === false ? 'Le détail se lit une fois le pack installé dans Claude Code.' : 'Le détail n\'est pas lisible depuis ici.'));
      }).catch((e) => corps.replaceChildren(h('p', { class: 'petit' }, e.message)));
    }
    function etiquetteEtat(c) {
      if (c.origine === 'perso') return h('span', { class: 'etiquette accent' }, c.mission ? 'Ta mission' : 'Créée pour toi');
      if (c.installe === true) return h('span', { class: 'etiquette ok' }, 'Installée');
      if (c.installe === false) return h('span', { class: 'etiquette' }, 'Disponible');
      return h('span', { class: 'etiquette' }, 'État inconnu');
    }

    // ====================== La bibliothèque ======================
    const FILTRES_VIDES = { q: '', categorie: '', type: '', origine: '', etat: '' };
    const filtres = { ...FILTRES_VIDES, ...(garde.lire('competences-filtres', {}) || {}), q: '' };
    function garde_filtres() { const { q, ...reste } = filtres; garde.ecrire('competences-filtres', reste); void q; }
    function correspond(c) {
      if (filtres.categorie && c.categorie !== filtres.categorie) return false;
      if (filtres.type && c.type !== filtres.type) return false;
      if (filtres.origine && c.origine !== filtres.origine) return false;
      if (filtres.etat === 'installees' && c.installe === false) return false;
      if (filtres.etat === 'disponibles' && c.installe !== false) return false;
      const q = sans(filtres.q).trim();
      return !q || q.split(/\s+/).every((m) => sans(`${c.titre} ${c.nom} ${c.resume} ${c.quand} ${c.origine_titre}`).includes(m));
    }

    async function pageCompetences() {
      if (!etat.general) await rafraichir();
      const b = await chargerBiblio(true);
      if (etat.onglet !== 'competences') return;
      const total = b.competences.length;
      const resultats = h('div', { class: 'comp-rayons' });
      const annonce = h('p', { class: 'comp-compte', role: 'status', 'aria-live': 'polite' });
      const champ = h('input', { class: 'champ comp-champ', type: 'search', placeholder: 'Chercher une compétence : vidéo, facture, mémoire…', 'aria-label': 'Chercher une compétence', value: filtres.q });
      champ.addEventListener('input', () => { filtres.q = champ.value; dessiner(); });
      const choix = (cle, nom, options) => {
        const s = h('select', { class: 'champ mini comp-choix', 'aria-label': nom }, h('option', { value: '' }, nom), options.map(([v, t]) => { const o = h('option', { value: v }, t); if (filtres[cle] === v) o.selected = true; return o; }));
        s.addEventListener('change', () => { filtres[cle] = s.value; garde_filtres(); dessiner(); });
        return s;
      };
      const puces = h('div', { class: 'comp-puces', role: 'group', 'aria-label': 'Rayons' });
      const dessinerPuces = () => puces.replaceChildren(...[['', 'Tous les rayons'], ...b.categories.map((c) => [c.id, c.titre])].map(([id, t]) => {
        const n = b.competences.filter((c) => !id || c.categorie === id).length;
        return h('button', { class: 'comp-puce', type: 'button', 'data-rayon': id || null, 'aria-pressed': String(filtres.categorie === id), onclick: () => { filtres.categorie = id; garde_filtres(); dessinerPuces(); dessiner(); } }, t, h('span', { class: 'comp-n' }, String(n)));
      }));
      dessinerPuces();
      const effacer = h('button', { class: 'relire', type: 'button', onclick: () => { Object.assign(filtres, FILTRES_VIDES); garde_filtres(); pageCompetences().catch((e) => bulle(e.message, true)); } }, 'Tout afficher');

      function vignette(c) {
        const v = h('button', { class: `comp-vignette${c.installe === false ? ' absente' : ''}`, type: 'button', 'data-rayon': c.categorie, 'aria-haspopup': 'dialog' },
          h('span', { class: 'comp-dos', 'aria-hidden': 'true' }, icone(ICONE_TYPE[c.type] || 'livres')),
          h('span', { class: 'comp-texte' },
            h('span', { class: 'comp-titre' }, c.titre),
            h('span', { class: 'comp-resume-court' }, c.resume),
            c.essayer ? h('span', { class: 'comp-essai' }, `« ${c.essayer} »`) : null,
            h('span', { class: 'comp-etiquettes' }, c.type ? h('span', { class: `etiquette comp-type t-${c.type}` }, titreDe(b.types, c.type)) : null, h('span', { class: 'etiquette' }, c.origine === 'perso' ? 'Ce Brain' : c.origine === 'essentiel' ? 'Essentiel' : titreDe(b.origines, c.origine).replace(/^Pack /, '')), c.installe === false ? h('span', { class: 'etiquette' }, 'À installer') : null)));
        v.addEventListener('click', () => ouvrirFiche(c, v));
        return v;
      }
      function dessiner() {
        const trouvees = b.competences.filter(correspond);
        annonce.textContent = trouvees.length === total ? `${pluriel(total, 'compétence')} dans la bibliothèque` : `${pluriel(trouvees.length, 'compétence trouvée', 'compétences trouvées')} sur ${total}`;
        const rayons = b.categories.map((r) => ({ r, l: trouvees.filter((c) => c.categorie === r.id) })).filter((x) => x.l.length);
        resultats.replaceChildren(...(rayons.length ? rayons.map(({ r, l }) => h('section', { class: 'comp-rayon', 'data-rayon': r.id, 'aria-labelledby': `rayon-${r.id}` },
          h('header', { class: 'comp-rayon-tete' }, h('h2', { id: `rayon-${r.id}` }, r.titre, h('span', null, String(l.length))), h('p', { class: 'petit' }, r.aide)),
          h('div', { class: 'comp-etagere' }, l.map(vignette))))
          : [h('div', { class: 'carte comp-rien' }, h('p', null, 'Aucune compétence ne correspond.'), effacer)]));
      }
      dessiner();
      const installees = b.competences.filter((c) => c.installe !== false).length;
      poser(entete('Compétences', `La bibliothèque de ${assistant()} : ${pluriel(total, 'compétence')}, rangées par rayon.`,
        h('button', { class: 'bouton', type: 'button', onclick: () => aller('missions') }, icone('mission'), 'Mes missions')),
        h('section', { class: 'carte comp-barre' },
          h('div', { class: 'comp-recherche', role: 'search' }, icone('loupe'), champ),
          puces,
          h('div', { class: 'rangee comp-filtres' },
            choix('type', 'Tous les types', b.types.map((t) => [t.id, t.titre])),
            choix('origine', 'Toutes les origines', b.origines.map((o) => [o.id, o.titre])),
            choix('etat', 'Installées et disponibles', [['installees', 'Installées'], ['disponibles', 'À installer']]),
            effacer),
          h('div', { class: 'rangee comp-legende' }, annonce,
            b.etat_connu ? h('span', { class: 'petit' }, `${installees} prêtes à servir`) : h('span', { class: 'petit' }, 'Les packs installés ne sont pas lisibles d\'ici : l\'état reste inconnu.'))),
        resultats);
    }

    // ====================== Les missions ======================
    etat.missionOuverte = etat.missionOuverte || '';
    function ouvrirMission(id) { etat.missionOuverte = id; etat.brouillonMission = null; if (etat.onglet === 'missions') pageMissions().catch((e) => bulle(e.message, true)); else aller('missions'); }

    // Le Gantt : une étape commence quand toutes celles qu'elle attend sont finies (le même calcul que le moteur).
    function calculer(etapes) {
      const parId = new Map(etapes.map((e) => [e.id, e])); const debut = new Map(); const enCours = new Set();
      const visiter = (e) => {
        if (debut.has(e.id)) return debut.get(e.id) + e.duree;
        if (enCours.has(e.id)) throw new Error('boucle');
        enCours.add(e.id); let d = 0;
        for (const a of e.apres) if (parId.has(a)) d = Math.max(d, visiter(parId.get(a)));
        enCours.delete(e.id); debut.set(e.id, d); return d + e.duree;
      };
      etapes.forEach(visiter);
      const liste = etapes.map((e, i) => ({ ...e, debut: debut.get(e.id), fin: debut.get(e.id) + e.duree, place: i }));
      const ordre = [...liste].sort((a, b) => a.debut - b.debut || a.place - b.place);
      ordre.forEach((e, i) => { e.rang = i + 1; });
      return { etapes: ordre, total: liste.reduce((n, e) => Math.max(n, e.fin), 0) };
    }

    async function pageMissions() {
      if (!etat.general) await rafraichir();
      const [b, m] = await Promise.all([chargerBiblio(false), appel(`${R}/missions`)]);
      if (etat.onglet !== 'missions') return;
      if (etat.brouillonMission) return editeur(etat.brouillonMission, b);
      if (etat.missionOuverte) {
        try { const p = await appel(`${R}/mission?id=${encodeURIComponent(etat.missionOuverte)}`); return editeur({ id: p.id, nom: p.nom, but: p.but, declencheur: p.declencheur, etapes: p.etapes.map(({ id, titre, skill, consigne, apres, duree, accord }) => ({ id, titre, skill, consigne, apres, duree, accord })) }, b, true); } catch (e) { bulle(e.message, true); etat.missionOuverte = ''; }
      }
      const nouvelle = (modele) => { etat.brouillonMission = modele ? JSON.parse(JSON.stringify({ nom: modele.nom, but: modele.but, declencheur: modele.declencheur, etapes: modele.etapes })) : { nom: '', but: '', declencheur: '', etapes: [{ id: 'e1', titre: 'Première étape', skill: '', consigne: '', apres: [], duree: 1, accord: false }] }; pageMissions().catch((e) => bulle(e.message, true)); };
      const titreSkill = (n) => (b.competences.find((c) => c.nom === n) || { titre: n }).titre;
      poser(entete('Missions', `Des compétences qui s'enchaînent, étape par étape. Tu dessines le plan, ${assistant()} le déroule.`,
        h('button', { class: 'bouton plein', type: 'button', onclick: () => nouvelle(null) }, icone('plus'), 'Nouvelle mission')),
        m.missions.length ? h('div', { class: 'grille comp-missions' }, m.missions.map((x) => h('article', { class: 'carte comp-mission' },
          h('h3', null, x.nom), x.but ? h('p', null, x.but) : null,
          h('p', { class: 'petit' }, `${pluriel(x.etapes, 'étape')} · ${pluriel(x.total, 'bloc')}${x.declencheur ? ` · « ${x.declencheur} »` : ''}`),
          h('div', { class: 'comp-chaine', 'aria-label': 'Les compétences enchaînées' }, x.skills.map((s, i) => [i ? h('span', { class: 'comp-fleche', 'aria-hidden': 'true' }, '→') : null, h('span', { class: 'etiquette' }, titreSkill(s))]).flat()),
          h('div', { class: 'rangee' }, h('button', { class: 'bouton plein', type: 'button', onclick: () => ouvrirMission(x.id) }, 'Ouvrir le plan'), h('button', { class: 'bouton', type: 'button', onclick: () => direA(`Lance la mission « ${x.nom} »`) }, 'Lancer')))))
          : h('section', { class: 'carte' }, h('h2', null, 'Pas encore de mission'), h('p', null, 'Une mission enchaîne plusieurs compétences dans un ordre logique : chaque étape attend celles dont elle a besoin, comme des nœuds reliés. Pars d\'un modèle ou d\'une page blanche.')),
        h('section', { class: 'comp-modeles' }, h('h2', { class: 'comp-sous-titre' }, 'Partir d\'un modèle'),
          h('div', { class: 'grille comp-missions' }, m.modeles.map((x) => h('article', { class: 'carte comp-mission modele' }, h('h3', null, x.nom), h('p', null, x.but),
            h('div', { class: 'comp-chaine' }, x.etapes.map((e, i) => [i ? h('span', { class: 'comp-fleche', 'aria-hidden': 'true' }, '→') : null, h('span', { class: 'etiquette' }, titreSkill(e.skill))]).flat()),
            h('div', { class: 'rangee' }, h('button', { class: 'bouton', type: 'button', onclick: () => nouvelle(x) }, 'Utiliser ce modèle')))))));
    }

    function editeur(plan, b, enregistre) {
      let sale = !enregistre;
      etat.brouillonMission = plan;
      const parRayon = b.categories.filter((r) => r.id !== 'missions').map((r) => [r, b.competences.filter((c) => c.categorie === r.id && !c.mission)]).filter(([, l]) => l.length);
      const typeDe = (n) => (b.competences.find((c) => c.nom === n) || {}).type || '';
      const titreSkill = (n) => (b.competences.find((c) => c.nom === n) || { titre: n }).titre;
      const salir = () => { sale = true; lancer.disabled = true; lancer.title = 'Enregistre d\'abord'; };
      const gantt = h('div', { class: 'comp-gantt-zone' });
      const etapes = h('div', { class: 'comp-noeuds' });

      function dessinerGantt() {
        let calc;
        try { calc = calculer(plan.etapes); } catch { gantt.replaceChildren(h('p', { class: 'comp-alerte' }, 'Les étapes tournent en rond : retire un lien « après ».')); return; }
        const BLOC = window.matchMedia && window.matchMedia('(max-width: 720px)').matches ? 58 : 92; const LIGNE = 46; const largeur = Math.max(calc.total, 4) * BLOC;
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'comp-liens'); svg.setAttribute('width', String(largeur)); svg.setAttribute('height', String(calc.etapes.length * LIGNE)); svg.setAttribute('aria-hidden', 'true');
        const ligneDe = new Map(calc.etapes.map((e, i) => [e.id, i]));
        for (const e of calc.etapes) for (const a of e.apres) {
          const s = calc.etapes[ligneDe.get(a)]; if (!s) continue;
          const x1 = s.fin * BLOC - 6; const y1 = ligneDe.get(a) * LIGNE + LIGNE / 2; const x2 = e.debut * BLOC + 6; const y2 = ligneDe.get(e.id) * LIGNE + LIGNE / 2; const mx = Math.max(x1 + 10, x2 - 12);
          const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          p.setAttribute('d', `M${x1} ${y1} H${mx} V${y2} H${x2}`); svg.append(p);
        }
        // Les positions passent par le code (element.style), jamais par un style écrit dans la page.
        const poserBoite = (el, props) => { for (const [k, v] of Object.entries(props)) el.style.setProperty(k, `${v}px`); return el; };
        const barres = poserBoite(h('div', { class: 'comp-pistes' }, svg,
          h('div', { class: 'comp-graduation', 'aria-hidden': 'true' }, Array.from({ length: Math.max(calc.total, 4) }, (_, i) => poserBoite(h('span', null, String(i + 1)), { width: BLOC }))),
          calc.etapes.map((e, i) => poserBoite(h('button', { class: `comp-barre-g t-${typeDe(e.skill) || 'aucun'}${e.accord ? ' accord' : ''}`, type: 'button',
            'aria-label': `Étape ${e.rang}, ${e.titre} : blocs ${e.debut + 1} à ${e.fin}${e.apres.length ? `, après ${e.apres.map((a) => `l'étape ${calc.etapes[ligneDe.get(a)].rang}`).join(' et ')}` : ''}${e.accord ? ', attend ton accord' : ''}. Modifier.`,
            onclick: () => { const t = etapes.querySelector(`[data-etape="${e.id}"] .comp-noeud-titre`); if (t) { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); t.focus({ preventScroll: true }); } } },
          h('span', null, e.titre), e.accord ? h('span', { class: 'comp-main', title: 'Attend ton accord' }, '✋') : null), { left: e.debut * BLOC + 3, top: i * LIGNE + 26, width: e.duree * BLOC - 6 }))), { width: largeur }); barres.style.setProperty('--bloc', `${BLOC}px`);
        const noms = h('ol', { class: 'comp-noms' }, calc.etapes.map((e) => h('li', null, h('b', null, String(e.rang)), h('span', null, e.titre, h('small', null, e.skill ? titreSkill(e.skill) : 'à la main')))));
        gantt.replaceChildren(h('div', { class: 'comp-gantt' }, noms, h('div', { class: 'comp-defile', tabindex: '0', 'aria-label': 'Le plan dans le temps, à faire défiler' }, barres)),
          h('p', { class: 'petit' }, `${pluriel(calc.etapes.length, 'étape')} · durée prévue ${pluriel(calc.total, 'bloc')} (un bloc = une unité de travail, à toi de lui donner sa taille). Clique une barre pour modifier son étape.`));
      }
      function noeud(e, i) {
        const titre = h('input', { class: 'champ comp-noeud-titre', value: e.titre, maxlength: '80', 'aria-label': `Titre de l'étape ${i + 1}` });
        titre.addEventListener('input', () => { e.titre = titre.value; salir(); etapes.querySelectorAll(`[data-libelle="${e.id}"]`).forEach((x) => { x.textContent = titre.value || '(sans titre)'; }); dessinerGantt(); });
        const skill = h('select', { class: 'champ', 'aria-label': `Compétence de l'étape ${i + 1}` }, h('option', { value: '' }, '— À la main, sans compétence —'),
          parRayon.map(([r, l]) => h('optgroup', { label: r.titre }, l.map((c) => { const o = h('option', { value: c.nom }, `${c.titre}${c.installe === false ? ' (à installer)' : ''}`); if (c.nom === e.skill) o.selected = true; return o; }))));
        const aide = h('p', { class: 'petit comp-skill-aide' });
        const majAide = () => { const c = b.competences.find((x) => x.nom === e.skill); aide.textContent = c ? c.resume : 'Tu feras cette étape toi-même, ou avec ton assistant sans compétence précise.'; };
        skill.addEventListener('change', () => { e.skill = skill.value; if (!e.titre || e.titre === 'Première étape' || /^Étape \d+$/.test(e.titre)) { e.titre = titreSkill(skill.value) || e.titre; titre.value = e.titre; titre.dispatchEvent(new Event('input')); } majAide(); salir(); dessinerGantt(); });
        majAide();
        const duree = h('input', { class: 'champ mini', type: 'number', min: '1', max: '20', value: String(e.duree), 'aria-label': `Durée de l'étape ${i + 1}, en blocs` });
        duree.addEventListener('change', () => { const n = Math.min(20, Math.max(1, Math.round(Number(duree.value) || 1))); duree.value = String(n); e.duree = n; salir(); dessinerGantt(); });
        const accord = h('input', { type: 'checkbox' }); accord.checked = e.accord;
        accord.addEventListener('change', () => { e.accord = accord.checked; salir(); dessinerGantt(); });
        const consigne = h('textarea', { class: 'champ', rows: '2', maxlength: '600', placeholder: 'Une consigne pour cette étape (facultatif)', 'aria-label': `Consigne de l'étape ${i + 1}` }); consigne.value = e.consigne || '';
        consigne.addEventListener('input', () => { e.consigne = consigne.value; salir(); });
        const autres = plan.etapes.filter((x) => x.id !== e.id);
        const liens = h('fieldset', { class: 'comp-apres' }, h('legend', null, 'Commence après'),
          autres.length ? autres.map((x) => {
            const c = h('input', { type: 'checkbox' }); c.checked = e.apres.includes(x.id);
            c.addEventListener('change', () => {
              const avant = e.apres.slice();
              e.apres = c.checked ? [...e.apres, x.id] : e.apres.filter((a) => a !== x.id);
              try { calculer(plan.etapes); } catch { e.apres = avant; c.checked = !c.checked; bulle('Ce lien ferait tourner les étapes en rond.', true); return; }
              salir(); dessinerGantt();
            });
            return h('label', { class: 'comp-case' }, c, h('span', { 'data-libelle': x.id }, x.titre || '(sans titre)'));
          }) : h('p', { class: 'petit' }, 'Rien : c\'est la première étape.'));
        const bouger = (sens) => { const j = i + sens; if (j < 0 || j >= plan.etapes.length) return; [plan.etapes[i], plan.etapes[j]] = [plan.etapes[j], plan.etapes[i]]; salir(); dessinerTout(); const t = etapes.querySelector(`[data-etape="${e.id}"] .comp-noeud-titre`); if (t) t.focus(); };
        return h('article', { class: `carte comp-noeud t-${typeDe(e.skill) || 'aucun'}`, 'data-etape': e.id },
          h('header', { class: 'rangee' }, h('span', { class: 'comp-pastille-n', 'aria-hidden': 'true' }, String(i + 1)), titre,
            h('button', { class: 'comp-mini', type: 'button', 'aria-label': `Monter l'étape ${i + 1}`, disabled: i === 0, onclick: () => bouger(-1) }, '↑'),
            h('button', { class: 'comp-mini', type: 'button', 'aria-label': `Descendre l'étape ${i + 1}`, disabled: i === plan.etapes.length - 1, onclick: () => bouger(1) }, '↓'),
            h('button', { class: 'comp-mini', type: 'button', 'aria-label': `Retirer l'étape ${i + 1}`, onclick: () => { plan.etapes.splice(i, 1); for (const x of plan.etapes) x.apres = x.apres.filter((a) => a !== e.id); salir(); dessinerTout(); } }, icone('croix'))),
          h('label', { class: 'comp-etiq' }, 'Compétence', skill), aide,
          liens,
          h('div', { class: 'rangee comp-reglages-noeud' }, h('label', { class: 'comp-etiq en-ligne' }, 'Durée (blocs)', duree), h('label', { class: 'comp-case' }, accord, h('span', null, 'Attendre mon accord avant la suite'))),
          consigne);
      }
      function dessinerTout() {
        etapes.replaceChildren(...plan.etapes.map(noeud), h('button', { class: 'bouton comp-ajouter', type: 'button', disabled: plan.etapes.length >= 30, onclick: () => {
          const n = plan.etapes.reduce((m, x) => Math.max(m, Number(x.id.slice(1)) || 0), 0) + 1;
          const derniere = plan.etapes[plan.etapes.length - 1];
          plan.etapes.push({ id: `e${n}`, titre: `Étape ${plan.etapes.length + 1}`, skill: '', consigne: '', apres: derniere ? [derniere.id] : [], duree: 1, accord: false });
          salir(); dessinerTout(); const t = etapes.querySelector(`[data-etape="e${n}"] select`); if (t) t.focus();
        } }, icone('plus'), 'Ajouter une étape'));
        dessinerGantt();
      }
      const champ = (cle, nom, aide, max) => { const c = h('input', { class: 'champ', value: plan[cle] || '', maxlength: String(max), placeholder: aide }); c.addEventListener('input', () => { plan[cle] = c.value; salir(); }); return h('label', { class: 'comp-etiq' }, nom, c); };
      const enregistrer = h('button', { class: 'bouton plein', type: 'button', onclick: async () => {
        if (!String(plan.nom || '').trim()) { bulle('Donne un nom à la mission.', true); return; }
        enregistrer.disabled = true;
        try {
          const r = await appel(`${R}/mission/enregistrer`, { mission: plan });
          etat.missionOuverte = r.id; etat.brouillonMission = null; plan.id = r.id; sale = false; lancer.disabled = false; lancer.title = '';
          bulle('Mission enregistrée. Ton assistant sait la lancer.'); chargerBiblio(true).catch(() => {});
        } catch (e) { bulle(e.message, true); }
        enregistrer.disabled = false;
      } }, 'Enregistrer');
      const lancer = h('button', { class: 'bouton', type: 'button', disabled: sale, title: sale ? 'Enregistre d\'abord' : null, onclick: () => direA(`Lance la mission « ${plan.nom} »`) }, `Lancer avec ${assistant()}`);
      const retour = h('button', { class: 'relire', type: 'button', onclick: () => {
        if (sale && !window.confirm('Quitter sans enregistrer ? Les changements seront perdus.')) return;
        etat.missionOuverte = ''; etat.brouillonMission = null; pageMissions().catch((e) => bulle(e.message, true));
      } }, '← Toutes les missions');
      const retirer = plan.id ? h('button', { class: 'bouton danger', type: 'button', onclick: async () => {
        if (!window.confirm(`Retirer la mission « ${plan.nom} » ? Elle part dans les archives du Brain, rien n'est effacé.`)) return;
        try { await appel(`${R}/mission/archiver`, { id: plan.id, confirme: true }); bulle('Mission rangée dans les archives.'); etat.missionOuverte = ''; etat.brouillonMission = null; chargerBiblio(true).catch(() => {}); pageMissions().catch((e) => bulle(e.message, true)); } catch (e) { bulle(e.message, true); }
      } }, 'Retirer') : null;
      poser(h('div', { class: 'rangee comp-retour' }, retour),
        entete(plan.id ? plan.nom : 'Nouvelle mission', 'Chaque étape appelle une compétence et attend celles dont elle a besoin. Le plan se dessine tout seul.', h('div', { class: 'rangee' }, lancer, enregistrer)),
        h('section', { class: 'carte comp-identite' }, h('div', { class: 'grille g-3' },
          champ('nom', 'Nom de la mission', 'Après un appel client', 60), champ('but', 'Son but', 'Ne rien perdre d\'un appel', 300), champ('declencheur', 'La phrase pour la lancer', 'traite mon appel', 120))),
        h('section', { class: 'carte' }, h('h2', null, 'Le plan (Gantt)'), gantt),
        h('h2', { class: 'comp-sous-titre' }, 'Les étapes'), etapes,
        h('div', { class: 'rangee comp-pied' }, retirer, h('span', { class: 'petit' }, 'Les règles de ton Brain passent avant le plan : payer, envoyer, publier ou supprimer demandent toujours ton accord.')));
      dessinerTout();
    }

    return { pages: { competences: pageCompetences, missions: pageMissions } };
  });
})();
