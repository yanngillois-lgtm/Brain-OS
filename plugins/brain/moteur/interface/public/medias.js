/* Brain OS — la Médiathèque : les images, vidéos, sons et documents du Brain, rangés par entreprise et par dossier.
   Ce fichier se charge avant app.js, qui lui passe ses outils (h, appel, bulle, envoyer, adresse…) au démarrage.
   Les fichiers restent sur l'ordinateur ; les miniatures sont fabriquées ici, dans le navigateur, puis gardées par le moteur. */
(function () {
  'use strict';
  window.BrainModules = window.BrainModules || [];
  window.BrainModules.push(function (ui) {
    const { h, appel, bulle, entete, scene, etat, icone, garde, envoyer, adresse } = ui;
    const API = '/api/v1/mediatheque';
    const PAR_PAGE = 60;
    const COTE = 480;                       // plus grand côté d'une miniature
    const LOURD = 80 * 1024 * 1024;         // au-delà, on ne recharge pas une image entière juste pour sa miniature
    etat.mediasEspace = garde.lire('medias-espace', '');
    etat.mediasDossier = '';
    let donnees = null;                     // la dernière réponse du moteur
    let ouvert = null;                      // le chemin du média dont la fiche est ouverte

    const enc = encodeURIComponent;
    const NOM_TYPE = { image: 'Image', video: 'Vidéo', son: 'Son', document: 'Document' };
    const ICONE_TYPE = { image: 'image', video: 'film', son: 'note', document: 'fichier' };
    const NOM_DROITS = { 'a-moi': 'À moi', licence: 'Sous licence', 'a-verifier': 'À vérifier' };
    const lienFichier = (m, telecharger) => adresse(`${API}/fichier?chemin=${enc(m.chemin)}${telecharger ? '&telecharger=1' : ''}`);
    const lienMiniature = (m) => adresse(`${API}/miniature?chemin=${enc(m.chemin)}&v=${m.cle}`);
    function poids(o) {
      const n = Number(o) || 0;
      const f = (x) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: x < 10 ? 1 : 0 }).format(x);
      return n < 1024 ? `${n} o` : n < 1024 ** 2 ? `${f(n / 1024)} Ko` : n < 1024 ** 3 ? `${f(n / 1024 ** 2)} Mo` : `${f(n / 1024 ** 3)} Go`;
    }
    const minutes = (s) => { const t = Math.round(Number(s) || 0); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
    const jour = (iso) => { const d = new Date(`${String(iso).slice(0, 10)}T12:00:00`); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); };
    const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
    const nomEspace = (id) => ((donnees && donnees.espaces.find((e) => e.id === id)) || { nom: id }).nom;
    // Un dossier est rangé sans accent ni espace (« chantiers-2026 ») : on l'affiche comme un titre (« Chantiers 2026 »).
    const nomDossier = (chemin) => chemin.split('/').map((s) => { const t = s.replace(/[-_]+/g, ' ').trim(); return t.charAt(0).toUpperCase() + t.slice(1); }).join(' / ');
    function details(m) {
      return [m.largeur && m.hauteur ? `${m.largeur}×${m.hauteur}` : '', m.duree ? minutes(m.duree) : '', poids(m.taille)].filter(Boolean).join(' · ');
    }

    // ---------- Les miniatures : fabriquées dans le navigateur, une ou deux à la fois ----------
    const attente = []; let actifs = 0;
    function enFile(travail) { return new Promise((ok) => { attente.push(() => travail().then(ok, () => ok(null))); suivant(); }); }
    function suivant() { while (actifs < 2 && attente.length) { actifs += 1; attente.shift()().finally(() => { actifs -= 1; suivant(); }); } }
    const versBlob = (toile) => new Promise((ok) => { toile.toBlob((b) => (b && b.type === 'image/webp' ? ok(b) : toile.toBlob(ok, 'image/jpeg', 0.82)), 'image/webp', 0.82); });
    function reduire(source, largeur, hauteur) {
      const e = Math.min(1, COTE / Math.max(largeur, hauteur));
      const toile = document.createElement('canvas');
      toile.width = Math.max(1, Math.round(largeur * e)); toile.height = Math.max(1, Math.round(hauteur * e));
      toile.getContext('2d').drawImage(source, 0, 0, toile.width, toile.height);
      return versBlob(toile);
    }
    /** Fabrique la miniature d'une image ou d'une vidéo à partir de son adresse (un fichier local ou celui du moteur). */
    function fabriquer(url, type) {
      if (type === 'image') {
        return new Promise((ok, ko) => {
          const img = new Image();
          img.onload = () => { if (!img.naturalWidth) return ko(new Error('illisible')); reduire(img, img.naturalWidth, img.naturalHeight).then((blob) => ok({ blob, largeur: img.naturalWidth, hauteur: img.naturalHeight, duree: 0 }), ko); };
          img.onerror = () => ko(new Error('illisible'));
          img.src = url;
        });
      }
      return new Promise((ok, ko) => {
        const v = document.createElement('video'); let fait = false;
        const fin = (e) => { if (fait) return; fait = true; clearTimeout(delai); v.removeAttribute('src'); v.load(); if (e) ko(e); };
        const delai = setTimeout(() => fin(new Error('trop long')), 20000);
        v.muted = true; v.preload = 'auto'; v.playsInline = true;
        v.onloadedmetadata = () => { try { v.currentTime = Math.min(1, (v.duration || 0) / 3); } catch (e) { fin(e); } };
        v.onseeked = () => { if (!v.videoWidth) return fin(new Error('illisible')); const mesures = { largeur: v.videoWidth, hauteur: v.videoHeight, duree: Number.isFinite(v.duration) ? v.duration : 0 }; reduire(v, v.videoWidth, v.videoHeight).then((blob) => { fin(); ok({ blob, ...mesures }); }, fin); };
        v.onerror = () => fin(new Error('illisible'));
        v.src = url;
      });
    }
    /** Fabrique puis range la miniature d'un média. Rend l'adresse d'une image à afficher, ou rien si ce fichier ne s'y prête pas. */
    const enCours = new Map();             // une seule fabrication par fichier, même demandée deux fois
    function miniaturer(m, fichierLocal) {
      if (!['image', 'video'].includes(m.type) || (!m.montrable && !fichierLocal)) return Promise.resolve(null);
      if (!fichierLocal && m.type === 'image' && m.taille > LOURD) return Promise.resolve(null);
      if (enCours.has(m.chemin)) return enCours.get(m.chemin);
      const travail = fabriquerEtRanger(m, fichierLocal).finally(() => enCours.delete(m.chemin));
      enCours.set(m.chemin, travail);
      return travail;
    }
    function fabriquerEtRanger(m, fichierLocal) {
      return enFile(async () => {
        const url = fichierLocal ? URL.createObjectURL(fichierLocal) : lienFichier(m);
        try {
          const r = await fabriquer(url, m.type);
          if (!r.blob) return null;
          await envoyer(`${API}/miniature?chemin=${enc(m.chemin)}&largeur=${r.largeur}&hauteur=${r.hauteur}&duree=${r.duree ? r.duree.toFixed(1) : 0}`, r.blob);
          m.miniature = true; if (!m.largeur) { m.largeur = r.largeur; m.hauteur = r.hauteur; } if (!m.duree && r.duree) m.duree = r.duree;
          return URL.createObjectURL(r.blob);
        } finally { if (fichierLocal) URL.revokeObjectURL(url); }
      });
    }

    // ---------- Les petites fenêtres ----------
    /** Une fenêtre par-dessus la page : se ferme par Échap, par la croix ou en cliquant à côté, et rend la main au bouton d'origine. */
    function fenetre(titre, contenu, { classe = '', surFermer, clavier } = {}) {
      const avant = document.activeElement;
      const fermer = () => { document.removeEventListener('keydown', touches, true); voile.remove(); if (surFermer) surFermer(); if (avant && avant.isConnected && avant.focus) avant.focus(); };
      const touches = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fermer(); return; }
        if (e.key === 'Tab') {
          const liste = [...boite.querySelectorAll('button, input, select, textarea, a[href], video, audio')].filter((x) => !x.disabled && x.offsetParent !== null);
          if (!liste.length) return;
          const premier = liste[0]; const dernier = liste[liste.length - 1];
          if (e.shiftKey && document.activeElement === premier) { e.preventDefault(); dernier.focus(); } else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier.focus(); }
          return;
        }
        if (clavier) clavier(e);
      };
      const croix = h('button', { class: 'med-croix', type: 'button', 'aria-label': 'Fermer', onclick: () => fermer() }, icone('croix'));
      const boite = h('div', { class: `med-boite ${classe}`.trim() }, h('div', { class: 'med-boite-haut' }, h('h2', null, titre), croix), contenu);
      const voile = h('div', { class: 'med-voile', role: 'dialog', 'aria-modal': 'true', 'aria-label': titre, onmousedown: (e) => { if (e.target === voile) fermer(); } }, boite);
      document.body.append(voile); document.addEventListener('keydown', touches, true);
      const premierChamp = boite.querySelector('input, select, textarea'); (premierChamp && !classe.includes('med-fiche') ? premierChamp : croix).focus();
      return { fermer, boite };
    }
    /** Demande un texte court (le nom d'un dossier, un chemin). */
    function demander(titre, { valeur = '', aide = '', bouton = 'Valider', exemple = '' } = {}) {
      return new Promise((ok) => {
        let rendu = false;
        const champ = h('input', { class: 'champ', type: 'text', maxlength: '300', value: valeur, placeholder: exemple, 'aria-label': titre });
        const f = h('form', { class: 'med-demande' }, champ, aide ? h('p', { class: 'petit' }, aide) : null,
          h('div', { class: 'med-actions' }, h('button', { class: 'bouton', type: 'button', onclick: () => w.fermer() }, 'Annuler'), h('button', { class: 'bouton plein', type: 'submit' }, bouton)));
        f.addEventListener('submit', (e) => { e.preventDefault(); const t = champ.value.trim(); if (!t) return; rendu = true; w.fermer(); ok(t); });
        const w = fenetre(titre, f, { classe: 'med-petite', surFermer: () => { if (!rendu) ok(''); } });
        champ.select();
      });
    }
    const option = (valeur, nom, choisi) => { const o = h('option', { value: valeur }, nom); if (choisi) o.selected = true; return o; };
    function choixRangement(espace, dossier, surChange) {
      const sEspace = h('select', { class: 'champ', 'aria-label': 'Entreprise' }, donnees.espaces.map((e) => option(e.id, e.nom, e.id === espace)));
      const sDossier = h('select', { class: 'champ', 'aria-label': 'Dossier' });
      const remplir = (garder) => {
        const e = donnees.espaces.find((x) => x.id === sEspace.value) || { dossiers: [] };
        sDossier.replaceChildren(option('', 'Sans dossier', !garder), ...e.dossiers.filter((d) => !d.studio).map((d) => option(d.chemin, nomDossier(d.chemin), d.chemin === garder)));
      };
      remplir(dossier);
      sEspace.addEventListener('change', () => { remplir(''); if (surChange) surChange(); });
      sDossier.addEventListener('change', () => { if (surChange) surChange(); });
      return { sEspace, sDossier, valeur: () => ({ espace: sEspace.value, dossier: sDossier.value }) };
    }

    // ---------- Déposer des fichiers ----------
    let suivi = null;                       // le petit panneau « envoi en cours »
    function panneauSuivi() {
      if (suivi && suivi.el.isConnected) return suivi;
      const titre = h('strong', null, 'Envoi en cours');
      const barre = h('span', { class: 'med-jauge-plein' });
      const texte = h('p', { class: 'petit' });
      const refus = h('ul', { class: 'med-refus' });
      const el = h('aside', { class: 'med-suivi', role: 'status', 'aria-live': 'polite' }, h('div', { class: 'med-suivi-haut' }, titre, h('button', { class: 'med-croix', type: 'button', 'aria-label': 'Fermer', onclick: () => el.remove() }, icone('croix'))), h('div', { class: 'med-jauge' }, barre), texte, refus);
      document.body.append(el);
      suivi = { el, titre, barre, texte, refus };
      return suivi;
    }
    async function deposer(fichiers, cible) {
      const liste = [...fichiers].filter((f) => f && f.name);
      if (!liste.length) return;
      const ou = cible || (etat.mediasEspace ? { espace: etat.mediasEspace, dossier: etat.mediasDossier } : await choisirCible(liste.length));
      if (!ou) return;
      const s = panneauSuivi(); s.refus.replaceChildren(); s.titre.textContent = 'Envoi en cours'; s.el.classList.remove('fini');
      let faits = 0; const refus = [];
      for (let i = 0; i < liste.length; i += 1) {
        const f = liste[i];
        s.texte.textContent = `${i + 1} sur ${liste.length} · ${f.name}`; s.barre.style.width = `${Math.round((i / liste.length) * 100)}%`;
        if (donnees && f.size > donnees.plafond) { refus.push(`« ${f.name} » dépasse 2 Go.`); continue; }
        if (!f.size) { refus.push(`« ${f.name} » est vide.`); continue; }
        try {
          const m = await envoyer(`${API}/deposer?espace=${enc(ou.espace)}&dossier=${enc(ou.dossier || '')}&nom=${enc(f.name)}`, f, (p) => { s.barre.style.width = `${Math.round(((i + p) / liste.length) * 100)}%`; });
          faits += 1;
          // La miniature se fabrique à partir du fichier encore en main : pas besoin de le relire.
          if (['image', 'video'].includes(m.type)) miniaturer(m, f).then(() => rafraichirGrille(true));
        } catch (e) { refus.push(`« ${f.name} » : ${e.message}`); }
      }
      s.barre.style.width = '100%'; s.el.classList.add('fini');
      s.titre.textContent = faits ? `${pluriel(faits, 'fichier')} rangé${faits > 1 ? 's' : ''}` : 'Rien n\'a été rangé';
      s.texte.textContent = faits ? `Dans ${nomEspace(ou.espace)}${ou.dossier ? ` › ${nomDossier(ou.dossier)}` : ''}.` : '';
      s.refus.replaceChildren(...refus.map((r) => h('li', null, r)));
      if (!refus.length) setTimeout(() => { if (suivi === s && s.el.classList.contains('fini')) s.el.remove(); }, 4500);
      await rafraichirGrille();
    }
    /** Quand aucune entreprise n'est choisie, on demande où ranger avant d'envoyer. */
    function choisirCible(n) {
      return new Promise((ok) => {
        let rendu = false;
        const c = choixRangement(donnees.espaces[0].id, '');
        const f = h('form', { class: 'med-demande' }, h('p', { class: 'petit' }, `Où ranger ${n > 1 ? `ces ${n} fichiers` : 'ce fichier'} ?`), h('div', { class: 'med-deux' }, c.sEspace, c.sDossier),
          h('div', { class: 'med-actions' }, h('button', { class: 'bouton', type: 'button', onclick: () => w.fermer() }, 'Annuler'), h('button', { class: 'bouton plein', type: 'submit' }, 'Ranger ici')));
        f.addEventListener('submit', (e) => { e.preventDefault(); rendu = true; w.fermer(); ok(c.valeur()); });
        const w = fenetre('Ranger dans…', f, { classe: 'med-petite', surFermer: () => { if (!rendu) ok(null); } });
      });
    }

    // ---------- La grille ----------
    const visibles = () => donnees.medias.filter((m) => (!etat.mediasEspace || m.espace === etat.mediasEspace) && (!etat.mediasDossier || m.dossier === etat.mediasDossier || m.dossier.startsWith(`${etat.mediasDossier}/`)));
    let guetteur = null;
    function vignette(m) {
      const cadre = h('span', { class: `med-vue ${m.type}` });
      const poserImage = (src) => { const img = h('img', { alt: '', loading: 'lazy', decoding: 'async', src }); img.addEventListener('error', () => { img.remove(); cadre.append(h('span', { class: 'med-picto' }, icone(ICONE_TYPE[m.type]))); }, { once: true }); cadre.querySelectorAll('.med-picto, img').forEach((x) => x.remove()); cadre.prepend(img); };
      if (m.miniature) poserImage(lienMiniature(m));
      else if (m.ext === 'svg' && m.taille < 2 * 1024 * 1024) poserImage(lienFichier(m));
      else { cadre.append(h('span', { class: 'med-picto' }, icone(ICONE_TYPE[m.type]))); if (['image', 'video'].includes(m.type) && m.montrable) { cadre.dataset.chemin = m.chemin; cadre.poser = poserImage; if (guetteur) guetteur.observe(cadre); } }
      if (m.type === 'video') cadre.append(h('span', { class: 'med-marque' }, icone('lecture'), m.duree ? minutes(m.duree) : 'Vidéo'));
      else if (m.type !== 'image') cadre.append(h('span', { class: 'med-marque' }, m.ext.toUpperCase()));
      if (m.origine === 'genere') cadre.append(h('span', { class: 'med-marque ia' }, 'IA'));
      return h('button', { class: 'med-carte', type: 'button', 'data-chemin': m.chemin, title: m.nom, 'aria-label': `${m.nom}, ${NOM_TYPE[m.type].toLowerCase()}, ${poids(m.taille)}`, onclick: () => ouvrirFiche(m.chemin) },
        cadre,
        h('span', { class: 'med-carte-bas' }, h('strong', null, m.nom), h('span', { class: 'petit' }, details(m)),
          m.etiquettes.length ? h('span', { class: 'med-etiquettes' }, m.etiquettes.slice(0, 3).map((e) => h('span', { class: 'etiquette' }, e)), m.etiquettes.length > 3 ? h('span', { class: 'etiquette' }, `+${m.etiquettes.length - 3}`) : null) : null));
    }
    function grille() {
      const liste = visibles();
      if (guetteur) guetteur.disconnect();
      // Une image sans miniature : on la fabrique quand sa carte arrive à l'écran, pas avant.
      guetteur = 'IntersectionObserver' in window ? new IntersectionObserver((entrees) => {
        for (const e of entrees) {
          if (!e.isIntersecting) continue;
          guetteur.unobserve(e.target);
          const m = donnees.medias.find((x) => x.chemin === e.target.dataset.chemin);
          if (m && !m.miniature) miniaturer(m).then((src) => { if (!src || !e.target.isConnected) return; e.target.poser(src); const bas = e.target.parentNode.querySelector('.med-carte-bas .petit'); if (bas) bas.textContent = details(m); });
        }
      }, { rootMargin: '200px' }) : null;
      if (!liste.length) {
        return h('div', { class: 'med-vide' }, h('span', { class: 'med-picto' }, icone('image')),
          h('strong', null, donnees.total ? 'Rien dans ce rangement pour l\'instant.' : 'Ta médiathèque est vide.'),
          h('p', { class: 'petit' }, 'Glisse des images, des vidéos, des sons ou des documents n\'importe où sur cette page.'));
      }
      const zone = h('div', { class: 'med-grille' });
      let montres = 0;
      const sentinelle = h('div', { class: 'med-suite', 'aria-hidden': 'true' });
      const encore = () => { const lot = liste.slice(montres, montres + PAR_PAGE); montres += lot.length; zone.append(...lot.map(vignette)); if (montres >= liste.length) { sentinelle.remove(); if (suite) suite.disconnect(); } };
      const suite = 'IntersectionObserver' in window ? new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) encore(); }, { rootMargin: '600px' }) : null;
      encore();
      const bloc = h('div', null, zone, montres < liste.length ? sentinelle : null);
      if (suite && montres < liste.length) suite.observe(sentinelle); else if (!suite) while (montres < liste.length) encore();
      return bloc;
    }

    // ---------- La barre de rangement : entreprises, puis dossiers ----------
    function choisir(espace, dossier) { etat.mediasEspace = espace; etat.mediasDossier = dossier || ''; garde.ecrire('medias-espace', espace); dessiner(); }
    function barreEspaces() {
      const puce = (id, nom, n) => h('button', { type: 'button', class: 'puce', 'aria-pressed': String(etat.mediasEspace === id), onclick: () => choisir(id, '') }, nom, h('span', { class: 'compte' }, n));
      return h('div', { class: 'med-puces', role: 'group', 'aria-label': 'Entreprises' }, puce('', 'Toutes', donnees.total), donnees.espaces.map((e) => puce(e.id, e.nom, e.n)));
    }
    async function nouveauDossier() {
      const nom = await demander('Nouveau dossier', { bouton: 'Créer', exemple: 'Chantiers 2026', aide: `Dans ${nomEspace(etat.mediasEspace)}${etat.mediasDossier ? ` › ${nomDossier(etat.mediasDossier)}` : ''}.` });
      if (!nom) return;
      try { const r = await appel(`${API}/dossier`, { espace: etat.mediasEspace, nom, parent: etat.mediasDossier }); await charger(); choisir(etat.mediasEspace, r.chemin); bulle('Dossier créé.'); } catch (e) { bulle(e.message, true); }
    }
    async function renommerDossier() {
      const ancien = etat.mediasDossier;
      const nom = await demander('Renommer le dossier', { valeur: nomDossier(ancien.split('/').pop()), bouton: 'Renommer' });
      if (!nom) return;
      try { const r = await appel(`${API}/renommer-dossier`, { espace: etat.mediasEspace, chemin: ancien, nom }); await charger(); choisir(etat.mediasEspace, r.chemin); bulle('Dossier renommé.'); } catch (e) { bulle(e.message, true); }
    }
    async function retirerDossier() {
      try { await appel(`${API}/retirer-dossier`, { espace: etat.mediasEspace, chemin: etat.mediasDossier }); await charger(); choisir(etat.mediasEspace, etat.mediasDossier.split('/').slice(0, -1).join('/')); bulle('Dossier retiré.'); } catch (e) { bulle(e.message, true); }
    }
    function barreDossiers() {
      const e = donnees.espaces.find((x) => x.id === etat.mediasEspace);
      if (!e) return null;
      const courant = e.dossiers.find((d) => d.chemin === etat.mediasDossier);
      const puce = (chemin, nom, n, studio) => h('button', { type: 'button', class: 'puce med-dossier', 'aria-pressed': String(etat.mediasDossier === chemin), title: studio ? 'Les fichiers du Studio vidéo de Croissance' : null, onclick: () => choisir(e.id, chemin) }, chemin ? icone('dossier') : null, nom, h('span', { class: 'compte' }, n));
      return h('div', { class: 'med-puces dossiers', role: 'group', 'aria-label': 'Dossiers' },
        puce('', 'Tout', e.n), e.dossiers.map((d) => puce(d.chemin, nomDossier(d.chemin), d.n, d.studio)),
        courant && courant.studio ? null : h('button', { type: 'button', class: 'puce med-ajout', onclick: nouveauDossier }, icone('plus'), etat.mediasDossier ? 'Sous-dossier' : 'Dossier'),
        courant && !courant.studio ? h('span', { class: 'med-outils-dossier' },
          h('button', { type: 'button', class: 'relire', onclick: renommerDossier }, 'Renommer'),
          courant.n === 0 ? h('button', { type: 'button', class: 'relire', onclick: retirerDossier }, 'Retirer') : null) : null);
    }

    // ---------- La copie de sécurité ----------
    async function copier(vers) {
      bulle('Copie en cours…');
      try { const r = await appel(`${API}/copier`, vers ? { vers } : {}); await charger(); dessiner(); bulle(r.copies ? `${pluriel(r.copies, 'fichier')} copié${r.copies > 1 ? 's' : ''} (${poids(r.taille)}).` : 'La copie était déjà à jour.'); } catch (e) { bulle(e.message, true); }
    }
    async function reglerCopie() {
      const vers = await demander('Où copier la médiathèque ?', { valeur: donnees.copie ? donnees.copie.lieu : '', bouton: 'Copier ici', exemple: 'G:\\Mon Drive\\Brain OS\\Médiathèque', aide: 'Le chemin complet d\'un dossier hors du Brain : ton cloud (Google Drive, OneDrive, pCloud) ou un disque externe. Seuls les fichiers nouveaux ou modifiés sont copiés, rien n\'y est jamais effacé.' });
      if (vers) await copier(vers);
    }
    function carteEspace() {
      const c = donnees.copie;
      return h('aside', { class: 'carte med-place' },
        h('div', { class: 'paire' }, h('span', null, 'Fichiers'), h('span', null, String(donnees.total))),
        h('div', { class: 'paire' }, h('span', null, 'Place utilisée'), h('span', null, poids(donnees.taille))),
        h('p', { class: 'petit' }, 'Ces fichiers restent sur ton ordinateur : ils ne partent pas sur GitHub.'),
        h('p', { class: 'petit' }, c ? `Dernière copie de sécurité : ${jour(c.date)}.` : 'Pas encore de copie de sécurité.'),
        h('div', { class: 'med-actions gauche' },
          c ? h('button', { class: 'bouton', type: 'button', onclick: () => copier() }, 'Copier maintenant') : null,
          h('button', { class: c ? 'relire' : 'bouton', type: 'button', onclick: reglerCopie }, c ? 'Changer de dossier' : 'Faire une copie')));
    }

    // ---------- La fiche d'un média ----------
    function apercu(m) {
      if (m.type === 'image' && m.montrable) return h('img', { class: 'med-grand', alt: m.nom, src: lienFichier(m) });
      if (m.type === 'video' && m.montrable) return h('video', { class: 'med-grand', controls: true, preload: 'metadata', playsinline: true, src: lienFichier(m) });
      if (m.type === 'son' && m.montrable) return h('div', { class: 'med-grand sans' }, h('span', { class: 'med-picto' }, icone('note')), h('audio', { controls: true, preload: 'metadata', src: lienFichier(m) }));
      return h('div', { class: 'med-grand sans' }, h('span', { class: 'med-picto' }, icone(ICONE_TYPE[m.type])), h('p', { class: 'petit' }, `Un fichier .${m.ext} ne s'affiche pas ici : ouvre-le sur ton ordinateur.`));
    }
    let fiche = null;
    function ouvrirFiche(chemin) {
      const m = donnees.medias.find((x) => x.chemin === chemin);
      if (!m) return;
      ouvert = chemin;
      const liste = visibles(); const rang = liste.findIndex((x) => x.chemin === chemin);
      const voisin = (pas) => { const v = liste[rang + pas]; if (v) { fiche.fermer(); ouvrirFiche(v.chemin); } };
      const fige = m.studio;
      // Après un nouveau nom ou un déplacement, l'adresse du fichier a changé : la fiche se rouvre sur la bonne.
      const rouvrir = () => { const c = ouvert; fiche.fermer(); ouvrirFiche(c); };
      /** Envoie un changement de fiche, puis remet la page et la fiche à jour (le chemin peut avoir changé). */
      const changer = async (changement, message) => {
        try { const r = await appel(`${API}/modifier`, { chemin: ouvert, changement }); ouvert = r.chemin; Object.assign(m, r); await charger(); rafraichirGrille(true); bulle(message || 'C\'est noté.'); return r; } catch (e) { bulle(e.message, true); return null; }
      };
      const nom = h('input', { class: 'champ', type: 'text', maxlength: '120', value: m.nom, 'aria-label': 'Nom', disabled: fige });
      nom.addEventListener('change', async () => { const t = nom.value.trim(); if (!t || t === m.nom) { nom.value = m.nom; return; } const r = await changer({ nom: t }, 'Renommé.'); if (!r) { nom.value = m.nom; return; } rouvrir(); });
      nom.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); nom.blur(); } });

      // Les étiquettes : une pastille chacune, un champ pour en ajouter (Entrée ou virgule).
      const zoneEtiquettes = h('div', { class: 'med-etiquettes edition' });
      const connues = h('datalist', { id: 'med-etiquettes-connues' }, [...new Set(donnees.medias.flatMap((x) => x.etiquettes))].sort().map((e) => h('option', { value: e })));
      const champEtiquette = h('input', { class: 'champ', type: 'text', maxlength: '40', placeholder: 'Ajouter une étiquette…', list: 'med-etiquettes-connues', 'aria-label': 'Ajouter une étiquette', disabled: fige, enterkeyhint: 'done' });
      const dessinerEtiquettes = () => zoneEtiquettes.replaceChildren(...m.etiquettes.map((e) => h('span', { class: 'etiquette' }, e, fige ? null : h('button', { type: 'button', class: 'med-retirer', 'aria-label': `Retirer l'étiquette ${e}`, onclick: async () => { const r = await changer({ etiquettes: m.etiquettes.filter((x) => x !== e) }, 'Étiquette retirée.'); if (r) dessinerEtiquettes(); } }, icone('croix')))));
      const ajouterEtiquette = async () => { const t = champEtiquette.value.replace(/,/g, ' ').trim(); if (!t) return; champEtiquette.value = ''; const r = await changer({ etiquettes: [...m.etiquettes, t] }, 'Étiquette ajoutée.'); if (r) dessinerEtiquettes(); champEtiquette.focus(); };
      champEtiquette.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); ajouterEtiquette(); } });
      champEtiquette.addEventListener('change', ajouterEtiquette);
      dessinerEtiquettes();

      const rangement = choixRangement(m.espace, m.dossier, async () => {
        try { const r = await appel(`${API}/deplacer`, { chemins: [ouvert], ...rangement.valeur() }); if (r.chemins[0]) ouvert = r.chemins[0]; await charger(); const neuf = donnees.medias.find((x) => x.chemin === ouvert); if (neuf) Object.assign(m, neuf); rafraichirGrille(true); bulle(`Déplacé dans ${nomEspace(m.espace)}${m.dossier ? ` › ${nomDossier(m.dossier)}` : ''}.`); rouvrir(); } catch (e) { bulle(e.message, true); }
      });
      rangement.sEspace.disabled = fige; rangement.sDossier.disabled = fige;
      const droits = h('select', { class: 'champ', 'aria-label': 'Droits', disabled: fige }, donnees.droits.map((d) => option(d, NOM_DROITS[d] || d, d === m.droits)));
      droits.addEventListener('change', () => changer({ droits: droits.value }));
      const personnes = h('input', { type: 'checkbox', disabled: fige }); personnes.checked = m.personnes;
      personnes.addEventListener('change', () => changer({ personnes: personnes.checked }));
      const note = h('textarea', { class: 'champ', rows: '2', maxlength: '400', placeholder: 'D\'où vient ce fichier, à quoi il sert…', 'aria-label': 'Note', disabled: fige }); note.value = m.note;
      note.addEventListener('change', () => { if (note.value !== m.note) changer({ note: note.value }); });

      const archiver = async () => {
        const chemin0 = ouvert;
        try { await appel(`${API}/archiver`, { chemins: [chemin0] }); fiche.fermer(); await rafraichirGrille(); proposerAnnulation(m.nom, chemin0); } catch (e) { bulle(e.message, true); }
      };
      const champ = (titre, ...contenu) => h('label', { class: 'med-champ' }, h('span', { class: 'surtitre' }, titre), ...contenu);
      const corps = h('div', { class: 'med-fiche-corps' },
        h('div', { class: 'med-scene' }, apercu(m),
          rang > 0 ? h('button', { class: 'med-fleche gauche', type: 'button', 'aria-label': 'Fichier précédent', onclick: () => voisin(-1) }, icone('chevron-gauche')) : null,
          rang >= 0 && rang < liste.length - 1 ? h('button', { class: 'med-fleche droite', type: 'button', 'aria-label': 'Fichier suivant', onclick: () => voisin(1) }, icone('chevron-droite')) : null),
        h('div', { class: 'med-infos' },
          fige ? h('p', { class: 'med-avis' }, 'Ce fichier appartient au Studio vidéo : il se range depuis Croissance.') : null,
          champ('Nom', nom),
          h('p', { class: 'petit' }, [NOM_TYPE[m.type], details(m), `ajouté le ${jour(m.ajoute)}`].filter(Boolean).join(' · ')),
          h('div', { class: 'med-champ' }, h('span', { class: 'surtitre' }, 'Étiquettes'), zoneEtiquettes, fige ? null : champEtiquette, connues),
          h('div', { class: 'med-champ' }, h('span', { class: 'surtitre' }, 'Rangé dans'), h('div', { class: 'med-deux' }, rangement.sEspace, rangement.sDossier)),
          champ('Droits', droits),
          h('label', { class: 'choix' }, personnes, h('span', null, 'On y reconnaît quelqu\'un', h('span', { class: 'petit' }, ' — à ne pas réutiliser sans son accord'))),
          champ('Note', note),
          h('div', { class: 'med-actions gauche' },
            h('button', { class: 'bouton', type: 'button', onclick: async () => { try { await appel(`${API}/ouvrir`, { chemin: ouvert }); bulle('Ouvert sur ton ordinateur.'); } catch (e) { bulle(e.message, true); } } }, icone('sortie'), 'Ouvrir'),
            h('a', { class: 'bouton', href: lienFichier(m, true), download: m.fichier }, icone('telecharger'), 'Télécharger'),
            fige ? null : h('button', { class: 'bouton', type: 'button', onclick: archiver }, icone('archive'), 'Archiver'))));
      fiche = fenetre(m.nom, corps, { classe: 'med-fiche', surFermer: () => { ouvert = null; }, clavier: (e) => { if (['INPUT', 'TEXTAREA', 'SELECT', 'VIDEO', 'AUDIO'].includes(document.activeElement.tagName)) return; if (e.key === 'ArrowLeft') voisin(-1); else if (e.key === 'ArrowRight') voisin(1); } });
    }
    /** Archiver ne demande pas de confirmation : on peut revenir en arrière tout de suite. */
    let annulation = null;
    function proposerAnnulation(nom, chemin) {
      if (annulation) annulation.remove();
      const el = h('div', { class: 'med-annulation', role: 'status' }, h('span', null, `« ${nom} » est archivé.`),
        h('button', { class: 'relire', type: 'button', onclick: async () => { el.remove(); try { await appel(`${API}/restaurer`, { chemins: [chemin] }); await rafraichirGrille(); bulle('Remis à sa place.'); } catch (e) { bulle(e.message, true); } } }, 'Annuler'));
      annulation = el; document.body.append(el);
      setTimeout(() => el.remove(), 9000);
    }

    // ---------- La page ----------
    let zoneGrille = null; let racine = null;
    async function charger() {
      donnees = await appel(API);
      if (etat.mediasEspace && !donnees.espaces.some((e) => e.id === etat.mediasEspace)) { etat.mediasEspace = ''; etat.mediasDossier = ''; }
      const e = donnees.espaces.find((x) => x.id === etat.mediasEspace);
      if (etat.mediasDossier && !(e && e.dossiers.some((d) => d.chemin === etat.mediasDossier))) etat.mediasDossier = '';
      return donnees;
    }
    /** Relit le moteur et redessine la page sans bouger l'endroit où l'on est. `leger` : seulement la grille, sans relire. */
    async function rafraichirGrille(leger) {
      if (etat.onglet !== 'mediatheque' || !racine || !racine.isConnected) return;
      if (!leger) await charger();
      const y = window.scrollY; dessiner(); window.scrollTo(0, y);
    }
    function dessiner() {
      if (!racine || !racine.isConnected) return;
      const choixFichiers = h('input', { type: 'file', multiple: true, hidden: true, 'aria-label': 'Choisir des fichiers à ranger' });
      choixFichiers.addEventListener('change', () => { const f = [...choixFichiers.files]; choixFichiers.value = ''; deposer(f); });
      const ou = etat.mediasEspace ? `dans ${nomEspace(etat.mediasEspace)}${etat.mediasDossier ? ` › ${nomDossier(etat.mediasDossier)}` : ''}` : 'dans ta médiathèque';
      const depot = h('button', { class: 'med-depot', type: 'button', onclick: () => choixFichiers.click() }, icone('envoi'),
        h('strong', null, 'Glisse tes fichiers ici, ou clique pour parcourir'),
        h('span', { class: 'petit' }, `Images, vidéos, sons, documents · 2 Go au plus par fichier · rangés ${ou}`), choixFichiers);
      zoneGrille = h('div', { class: 'med-zone' }, grille());
      racine.replaceChildren(...[
        entete('Médiathèque', 'Tes images, vidéos, sons et documents, rangés par entreprise.', h('button', { class: 'bouton plein', type: 'button', onclick: () => choixFichiers.click() }, icone('envoi'), 'Déposer des fichiers')),
        h('div', { class: 'med-tete' }, depot, carteEspace()),
        barreEspaces(), barreDossiers(), zoneGrille].filter(Boolean));
    }
    async function page() {
      racine = h('div', { class: 'med' });
      // On peut lâcher des fichiers n'importe où sur la page.
      let dedans = 0;
      const aDesFichiers = (e) => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
      racine.addEventListener('dragenter', (e) => { if (!aDesFichiers(e)) return; e.preventDefault(); dedans += 1; racine.classList.add('survol'); });
      racine.addEventListener('dragover', (e) => { if (aDesFichiers(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
      racine.addEventListener('dragleave', () => { dedans = Math.max(0, dedans - 1); if (!dedans) racine.classList.remove('survol'); });
      racine.addEventListener('drop', (e) => { if (!aDesFichiers(e)) return; e.preventDefault(); dedans = 0; racine.classList.remove('survol'); deposer(e.dataTransfer.files); });
      scene().replaceChildren(racine);
      racine.append(entete('Médiathèque', 'Un instant…'));
      try { await charger(); } catch (e) { racine.replaceChildren(entete('Médiathèque'), h('div', { class: 'carte' }, h('h2', null, 'Un souci'), h('p', null, e.message))); return; }
      dessiner();
    }

    return { pages: { mediatheque: page } };
  });
})();
