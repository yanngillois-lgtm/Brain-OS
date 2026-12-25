/* Brain OS — Tunnels concurrents : la bibliothèque visuelle des tunnels de vente des concurrents (groupe Content).
   Ce fichier se charge avant app.js, qui lui passe ses outils (h, appel, bulle, entete, scene, adresse…) au démarrage.
   On colle le lien de chaque page ; le moteur prend l'aperçu (Chrome sans fenêtre, sinon l'image de partage de la page)
   et, sur demande, fait analyser le parcours par l'IA du Brain. Le texte des pages n'est pas gardé : seule l'analyse l'est. */
(function () {
  'use strict';
  window.BrainModules = window.BrainModules || [];
  window.BrainModules.push(function (ui) {
    const { h, appel, bulle, entete, scene, etat, icone, garde, adresse } = ui;
    const API = '/api/v1/tunnels';
    const enc = encodeURIComponent;
    let donnees = null;          // la bibliothèque (liste + filtres)
    let fiche = null;            // le tunnel ouvert
    let racine = null;
    let minuteur = null;
    const filtres = Object.assign({ texte: '', proprietaire: '', niche: '', type: '', etiquette: '' }, garde.lire('tunnels-filtres', {}));
    etat.tunnelOuvert = garde.lire('tunnel-ouvert', '');

    const dollars = (n) => `${new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(n) || 0)} $`;
    const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
    const hote = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; } };
    const jour = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); };
    const nomType = (t) => (donnees && donnees.types[t]) || t || 'À préciser';
    const nomSection = (t) => (donnees && donnees.sections[t]) || t;
    const lienApercu = (t, p) => adresse(`${API}/apercu?tunnel=${enc(t.id)}&page=${enc(p.id)}&v=${p.cle}`);
    const option = (valeur, nom, choisi) => { const o = h('option', { value: valeur }, nom); if (choisi) o.selected = true; return o; };
    const lienExterne = (url, contenu, classe) => h('a', { class: classe || 'lien', href: url, target: '_blank', rel: 'noopener noreferrer nofollow', referrerpolicy: 'no-referrer' }, contenu);

    // ---------- Les fenêtres (même style que la médiathèque) ----------
    function fenetre(titre, contenu, { classe = '', surFermer } = {}) {
      const avant = document.activeElement;
      let ferme = false;
      const fermer = () => { if (ferme) return; ferme = true; document.removeEventListener('keydown', touches, true); voile.remove(); if (surFermer) surFermer(); if (avant && avant.focus) avant.focus(); };
      const touches = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fermer(); } };
      const croix = h('button', { class: 'med-croix', type: 'button', 'aria-label': 'Fermer', onclick: () => fermer() }, icone('croix'));
      const boite = h('div', { class: `med-boite ${classe}`.trim() }, h('div', { class: 'med-boite-haut' }, h('h2', null, titre), croix), contenu);
      const voile = h('div', { class: 'med-voile', role: 'dialog', 'aria-modal': 'true', 'aria-label': titre, onmousedown: (e) => { if (e.target === voile) fermer(); } }, boite);
      document.body.append(voile); document.addEventListener('keydown', touches, true);
      const premier = boite.querySelector('input, select, textarea'); (premier || croix).focus();
      return { fermer, boite };
    }
    function confirmer(titre, texte, bouton) {
      return new Promise((ok) => {
        let rendu = false;
        const corps = h('div', { class: 'med-demande' }, ...[].concat(texte).map((t) => (typeof t === 'string' ? h('p', null, t) : t)),
          h('div', { class: 'med-actions' }, h('button', { class: 'bouton', type: 'button', onclick: () => w.fermer() }, 'Annuler'),
            h('button', { class: 'bouton plein', type: 'button', onclick: () => { rendu = true; w.fermer(); ok(true); } }, bouton)));
        const w = fenetre(titre, corps, { classe: 'med-petite', surFermer: () => { if (!rendu) ok(false); } });
      });
    }

    // ---------- Créer ou modifier un tunnel ----------
    function formulaire(t) {
      const neuf = !t;
      const champ = (nom, attrs) => h('label', { class: 'tun-champ' }, h('span', null, nom), attrs);
      const proprietaire = h('input', { class: 'champ', type: 'text', maxlength: '120', value: t ? t.proprietaire : '', placeholder: 'La personne ou la marque', list: 'tun-proprietaires', required: true });
      const nom = h('input', { class: 'champ', type: 'text', maxlength: '140', value: t ? t.nom : '', placeholder: 'Ex. : Masterclass gratuite → formation' });
      const niche = h('input', { class: 'champ', type: 'text', maxlength: '80', value: t ? t.niche : '', placeholder: 'Ex. : paysage, coaching, IA', list: 'tun-niches' });
      const etiquettes = h('input', { class: 'champ', type: 'text', maxlength: '400', value: t ? t.etiquettes.join(', ') : '', placeholder: 'Séparées par des virgules : evergreen, low ticket…' });
      const pages = neuf ? h('textarea', { class: 'champ', rows: '5', placeholder: 'Un lien par ligne, dans l\'ordre du parcours :\nhttps://…/inscription\nhttps://…/merci\nhttps://…/offre' }) : null;
      const notes = h('textarea', { class: 'champ', rows: '3', maxlength: '3000', placeholder: 'Ce que tu as remarqué, d\'où vient ce tunnel (pub, réel, mail)…' }, t ? t.notes : '');
      const listes = [h('datalist', { id: 'tun-proprietaires' }, (donnees ? donnees.filtres.proprietaires : []).map((x) => h('option', { value: x }))),
        h('datalist', { id: 'tun-niches' }, (donnees ? donnees.filtres.niches : []).map((x) => h('option', { value: x })))];
      const envoyer = h('button', { class: 'bouton plein', type: 'submit' }, neuf ? 'Créer le tunnel' : 'Enregistrer');
      const f = h('form', { class: 'med-demande' }, listes,
        h('div', { class: 'med-deux' }, champ('Propriétaire', proprietaire), champ('Niche', niche)),
        champ('Nom du tunnel', nom), champ('Étiquettes', etiquettes),
        pages ? champ('Les pages du parcours', pages) : null,
        pages ? h('p', { class: 'petit' }, 'Seules les pages publiques sont lues : rien ne se connecte, aucun formulaire n\'est rempli. Tu pourras ajouter des pages ensuite.') : null,
        champ('Notes', notes),
        h('div', { class: 'med-actions' }, h('button', { class: 'bouton', type: 'button', onclick: () => w.fermer() }, 'Annuler'), envoyer));
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const corps = { proprietaire: proprietaire.value.trim(), nom: nom.value.trim(), niche: niche.value.trim(), notes: notes.value, etiquettes: etiquettes.value.split(',').map((x) => x.trim()).filter(Boolean) };
        if (!corps.proprietaire) { proprietaire.focus(); return; }
        if (pages) corps.pages = pages.value.split(/\s+/).map((x) => x.trim()).filter(Boolean);
        envoyer.disabled = true;
        try {
          const r = neuf ? await appel(`${API}/creer`, corps) : await appel(`${API}/modifier`, { id: t.id, ...corps });
          w.fermer(); bulle(neuf ? 'Tunnel créé : les aperçus arrivent.' : 'Enregistré.');
          await charger(); ouvrir(r.id, r);
        } catch (err) { bulle(err.message, true); envoyer.disabled = false; }
      });
      const w = fenetre(neuf ? 'Nouveau tunnel' : 'Modifier le tunnel', f, { classe: 'tun-boite-form' });
    }

    // ---------- La galerie ----------
    function correspond(t) {
      const q = filtres.texte.trim().toLowerCase();
      if (filtres.proprietaire && t.proprietaire !== filtres.proprietaire) return false;
      if (filtres.niche && t.niche !== filtres.niche) return false;
      if (filtres.etiquette && !t.etiquettes.includes(filtres.etiquette)) return false;
      if (filtres.type && !t.pages.some((p) => p.type_affiche === filtres.type)) return false;
      if (!q) return true;
      const sac = [t.nom, t.proprietaire, t.niche, t.notes, ...t.etiquettes, ...t.pages.map((p) => `${p.url} ${p.titre}`), t.scan ? `${t.scan.parcours} ${t.scan.logique}` : ''].join(' ').toLowerCase();
      return q.split(/\s+/).every((m) => sac.includes(m));
    }
    function barreFiltres() {
      const garder = () => { garde.ecrire('tunnels-filtres', filtres); dessinerGrille(); };
      const recherche = h('input', { class: 'champ', type: 'search', value: filtres.texte, placeholder: 'Chercher un tunnel, un lien, un mot de l\'analyse…', 'aria-label': 'Chercher' });
      recherche.addEventListener('input', () => { filtres.texte = recherche.value; garder(); });
      const choix = (cle, nom, valeurs, libelle = (x) => x) => {
        if (filtres[cle] && !valeurs.includes(filtres[cle])) filtres[cle] = '';
        const s = h('select', { class: 'champ mini', 'aria-label': nom }, option('', nom, !filtres[cle]), valeurs.map((v) => option(v, libelle(v), v === filtres[cle])));
        s.addEventListener('change', () => { filtres[cle] = s.value; garder(); });
        return s;
      };
      const f = donnees.filtres;
      return h('div', { class: 'tun-filtres' }, h('div', { class: 'tun-recherche' }, icone('loupe'), recherche),
        choix('proprietaire', 'Tous les propriétaires', f.proprietaires), choix('niche', 'Toutes les niches', f.niches),
        choix('type', 'Tous les types de page', f.types, nomType), choix('etiquette', 'Toutes les étiquettes', f.etiquettes),
        Object.entries(filtres).some(([k, v]) => v && k !== 'texte') || filtres.texte ? h('button', { class: 'relire', type: 'button', onclick: () => { Object.keys(filtres).forEach((k) => { filtres[k] = ''; }); garde.ecrire('tunnels-filtres', filtres); dessiner(); } }, 'Tout effacer') : null);
    }
    function vignette(t) {
      const p = t.pages.find((x) => x.capture) || null;
      return h('div', { class: 'tun-vue' }, p ? h('img', { src: lienApercu(t, p), alt: '', loading: 'lazy', decoding: 'async' }) : h('span', { class: 'tun-picto' }, icone('entonnoir')),
        t.scan_etat && t.scan_etat.etat === 'en-cours' ? h('span', { class: 'tun-marque ia' }, 'Scan en cours…') : t.scan ? h('span', { class: 'tun-marque ia' }, icone('coche'), 'Scanné') : null);
    }
    function parcoursMini(t) {
      return h('div', { class: 'tun-flux' }, t.pages.slice(0, 8).map((p, i) => [i ? h('span', { class: 'tun-fleche', 'aria-hidden': 'true' }, '›') : null, h('span', { class: `tun-type t-${p.type_affiche || 'vide'}` }, p.type_affiche ? nomType(p.type_affiche) : `Page ${i + 1}`)]).flat(),
        t.pages.length > 8 ? h('span', { class: 'petit' }, `+${t.pages.length - 8}`) : null);
    }
    let zone = null;
    function dessinerGrille() {
      if (!zone) return;
      const visibles = donnees.tunnels.filter(correspond);
      if (!donnees.tunnels.length) {
        zone.replaceChildren(h('div', { class: 'med-vide' }, h('span', { class: 'tun-picto grand' }, icone('entonnoir')), h('h2', null, 'Ta bibliothèque de tunnels est vide'),
          h('p', { class: 'petit' }, 'Colle les liens des pages d\'un tunnel concurrent (opt-in, merci, vente, paiement…) : tu verras chaque page, et un scan te dira comment le parcours et le copywriting sont construits.'),
          h('button', { class: 'bouton plein', type: 'button', onclick: () => formulaire(null) }, icone('plus'), 'Ajouter un premier tunnel')));
        return;
      }
      zone.replaceChildren(h('p', { class: 'petit tun-compte' }, visibles.length === donnees.tunnels.length ? pluriel(visibles.length, 'tunnel') : `${visibles.length} sur ${pluriel(donnees.tunnels.length, 'tunnel')}`),
        visibles.length ? h('div', { class: 'tun-grille' }, visibles.map((t) => h('button', { class: 'tun-carte', type: 'button', onclick: () => ouvrir(t.id, t) }, vignette(t),
          h('div', { class: 'tun-carte-bas' }, h('strong', null, t.nom), h('span', { class: 'petit' }, [t.proprietaire, t.niche, pluriel(t.pages.length, 'page')].filter(Boolean).join(' · ')),
            parcoursMini(t), t.etiquettes.length ? h('div', { class: 'med-etiquettes' }, t.etiquettes.slice(0, 5).map((e) => h('span', { class: 'etiquette' }, e))) : null))))
          : h('div', { class: 'med-vide' }, h('p', null, 'Aucun tunnel ne correspond à ces filtres.')));
    }

    // ---------- La fiche d'un tunnel ----------
    async function rafraichirFiche() {
      if (!fiche || etat.onglet !== 'tunnels' || !racine || !racine.isConnected) return;
      try { fiche = await appel(`${API}/fiche?id=${enc(fiche.id)}`); } catch { return; }
      const y = window.scrollY; dessiner(); window.scrollTo(0, y);
    }
    function surveiller() {
      clearTimeout(minuteur);
      const occupe = fiche && (fiche.pages.some((p) => p.capture_etat === 'en-cours') || (fiche.scan_etat && fiche.scan_etat.etat === 'en-cours'));
      if (occupe) minuteur = setTimeout(() => rafraichirFiche().then(surveiller), 3000);
    }
    async function action(chemin, corps, message) {
      try { fiche = await appel(`${API}/${chemin}`, { id: fiche.id, ...corps }); if (message) bulle(message); dessiner(); surveiller(); return true; } catch (e) { bulle(e.message, true); return false; }
    }
    function agrandir(t, p) {
      fenetre(`Page ${p.numero} · ${hote(p.url)}`, h('div', { class: 'tun-grand' }, h('img', { src: lienApercu(t, p), alt: `Aperçu de ${p.url}` })), { classe: 'tun-boite-grande' });
    }
    function cartePage(t, p, i) {
      const n = t.pages.length;
      const type = h('select', { class: 'champ mini', 'aria-label': `Type de la page ${i + 1}` },
        option('', p.type_ia ? `${nomType(p.type_ia)} (IA)` : 'Type à préciser', !p.type), Object.entries(donnees.types).map(([k, v]) => option(k, v, k === p.type)));
      type.addEventListener('change', () => action('page/modifier', { page: p.id, type: type.value }));
      let vue;
      if (p.capture_etat === 'en-cours') vue = h('div', { class: 'tun-vue attente' }, h('span', { class: 'petit' }, 'Aperçu en cours…'));
      else if (p.capture) vue = h('button', { class: 'tun-vue', type: 'button', title: 'Agrandir', onclick: () => agrandir(t, p) }, h('img', { src: lienApercu(t, p), alt: `Aperçu de la page ${i + 1}`, loading: 'lazy' }), p.capture_source === 'og-image' ? h('span', { class: 'tun-marque' }, 'Image de partage') : null);
      else vue = h('div', { class: 'tun-vue vide' }, h('span', { class: 'petit' }, p.capture_erreur || 'Pas encore d\'aperçu'));
      const sections = t.scan && t.scan.pages && t.scan.pages[p.id];
      return h('article', { class: 'tun-page' },
        h('div', { class: 'tun-page-haut' }, h('span', { class: 'tun-numero' }, String(i + 1)), type),
        vue,
        h('div', { class: 'tun-page-bas' },
          h('strong', { title: p.titre || p.url }, p.titre || hote(p.url)),
          lienExterne(p.url, hote(p.url), 'lien petit'),
          sections && sections.role ? h('p', { class: 'petit' }, sections.role) : null,
          h('div', { class: 'tun-page-outils' },
            h('button', { class: 'tun-mini', type: 'button', title: 'Avancer dans le parcours', 'aria-label': 'Déplacer vers la gauche', disabled: i === 0, onclick: () => action('page/deplacer', { page: p.id, vers: i - 1 }) }, '←'),
            h('button', { class: 'tun-mini', type: 'button', title: 'Reculer dans le parcours', 'aria-label': 'Déplacer vers la droite', disabled: i === n - 1, onclick: () => action('page/deplacer', { page: p.id, vers: i + 1 }) }, '→'),
            h('button', { class: 'tun-mini', type: 'button', title: 'Reprendre l\'aperçu', 'aria-label': 'Reprendre l\'aperçu', disabled: p.capture_etat === 'en-cours', onclick: () => action('page/capturer', { page: p.id }, 'Je reprends l\'aperçu.') }, '↻'),
            h('button', { class: 'tun-mini', type: 'button', title: 'Retirer cette page du parcours', 'aria-label': 'Retirer la page', onclick: async () => { if (await confirmer('Retirer cette page ?', `${p.url} sort du parcours. Son aperçu part dans les archives.`, 'Retirer')) action('page/retirer', { page: p.id }, 'Page retirée.'); } }, icone('croix')))));
    }
    function ajoutPage(t) {
      const champ = h('input', { class: 'champ', type: 'url', placeholder: 'Colle le lien de la page suivante du parcours', 'aria-label': 'Lien d\'une page à ajouter' });
      const bouton = h('button', { class: 'bouton', type: 'submit', disabled: t.pages.length >= donnees.max_pages }, icone('plus'), 'Ajouter');
      const f = h('form', { class: 'tun-ajout' }, champ, bouton);
      f.addEventListener('submit', async (e) => { e.preventDefault(); const url = champ.value.trim(); if (!url) return; bouton.disabled = true; if (!await action('page/ajouter', { url }, 'Page ajoutée : l\'aperçu arrive.')) bouton.disabled = false; });
      return f;
    }
    function blocScan(t) {
      const s = t.scan_etat;
      const e = t.estimation;
      const b = donnees.budget;
      const enCours = s && s.etat === 'en-cours';
      const bouton = h('button', { class: 'bouton plein', type: 'button', disabled: enCours || !t.pages.length || b.bloque }, icone('loupe'), t.scan ? 'Scanner à nouveau' : 'Scanner le parcours');
      bouton.addEventListener('click', async () => {
        const ok = await confirmer('Scanner ce tunnel ?', [
          `L'IA du Brain va lire ${t.pages.length > 1 ? `${t.pages.length} pages publiques` : 'une page publique'} et analyser le parcours et le copywriting.`,
          h('p', null, h('strong', null, `Coût estimé : environ ${dollars(e.environ)}`), ` · plafonné à ${dollars(e.plafond)}.`),
          b.plafond ? h('p', { class: 'petit' }, `Budget IA du mois : ${dollars(b.depense)} dépensés sur ${dollars(b.plafond)}.`) : null,
          h('p', { class: 'petit' }, 'Le texte des pages sert seulement à l\'analyse : il n\'est pas gardé.')].filter(Boolean), 'Lancer le scan');
        if (ok) action('scanner', { confirme: true }, 'Scan lancé : ça prend une à trois minutes.');
      });
      return h('section', { class: 'carte tun-scan' },
        h('div', { class: 'tun-scan-tete' },
          h('div', null, h('h2', null, 'Analyse du parcours'),
            h('p', { class: 'petit' }, enCours ? (s.etape || 'Scan en cours…') : b.bloque ? 'Le budget IA du mois est atteint : le scan attendra.' : `Coût estimé : environ ${dollars(e.environ)} (plafonné à ${dollars(e.plafond)}).`)),
          bouton),
        enCours ? (() => { const j = h('div', { class: 'jauge tun-jauge' }, h('i')); j.firstChild.style.width = `${Math.round(((s.fait || 0) / Math.max(1, s.total || 1)) * 85 + 5)}%`; return j; })() : null,
        s && s.etat === 'erreur' ? h('p', { class: 'tun-souci' }, s.message || 'Le scan n\'a pas abouti.') : null,
        t.scan ? resultat(t) : (!enCours ? h('p', { class: 'petit' }, 'Le scan donne le type de chaque page, le plan de ses sections (promesse, problème, preuve, offre, garantie, FAQ, CTA…) et une lecture de la logique de copywriting.') : null));
    }
    function resultat(t) {
      const s = t.scan;
      return h('div', { class: 'tun-resultat' },
        s.alertes && s.alertes.length ? h('div', { class: 'tun-souci' }, h('strong', null, 'Instructions cachées repérées dans les pages (ignorées) : '), s.alertes.join(' · ')) : null,
        s.parcours ? h('p', { class: 'tun-parcours' }, s.parcours) : null,
        s.synthese.length ? h('ul', { class: 'tun-points' }, s.synthese.map((x) => h('li', null, x))) : null,
        h('h3', null, 'Les sections de chaque page'),
        h('div', { class: 'tun-plans' }, t.pages.map((p, i) => {
          const a = s.pages[p.id];
          return h('div', { class: 'tun-plan' }, h('div', { class: 'tun-plan-tete' }, h('span', { class: 'tun-numero' }, String(i + 1)), h('strong', null, nomType(p.type_affiche)), h('span', { class: 'petit' }, hote(p.url))),
            a && a.sections.length ? h('ol', null, a.sections.map((x) => h('li', null, h('span', { class: `tun-section s-${x.type}` }, nomSection(x.type)), x.titre ? h('strong', null, ` ${x.titre}`) : null, x.resume ? h('span', { class: 'petit' }, ` — ${x.resume}`) : null)))
              : h('p', { class: 'petit' }, a ? 'Aucune section repérée.' : 'Page ajoutée ou changée après le scan.'));
        })),
        s.logique ? [h('h3', null, 'La logique du copywriting'), h('div', { class: 'tun-logique' }, s.logique.split(/\n+/).map((x) => h('p', null, x)))] : null,
        s.a_retenir.length ? [h('h3', null, 'À adapter à ta façon'), h('ul', { class: 'tun-points' }, s.a_retenir.map((x) => h('li', null, x)))] : null,
        s.pages_illisibles && s.pages_illisibles.length ? h('p', { class: 'petit' }, `Pages illisibles : ${s.pages_illisibles.map((x) => `${hote(x.url)} (${x.erreur})`).join(' · ')}`) : null,
        h('p', { class: 'petit tun-pied' }, `Scanné le ${jour(s.le)} · ${s.pages_lues} page${s.pages_lues > 1 ? 's' : ''} lue${s.pages_lues > 1 ? 's' : ''} · coût réel ${dollars(s.cout)}`));
    }
    function vueFiche(t) {
      const notes = h('textarea', { class: 'champ', rows: '3', maxlength: '3000', placeholder: 'Tes notes sur ce tunnel…', 'aria-label': 'Notes' }, t.notes);
      notes.addEventListener('change', () => action('modifier', { notes: notes.value }, 'Notes enregistrées.'));
      return [
        entete(t.nom, [t.proprietaire, t.niche].filter(Boolean).join(' · '), h('div', { class: 'haut-actions' },
          h('button', { class: 'bouton', type: 'button', onclick: () => fermerFiche() }, '← Tous les tunnels'),
          h('button', { class: 'bouton', type: 'button', onclick: () => formulaire(t) }, 'Modifier'))),
        t.etiquettes.length ? h('div', { class: 'med-etiquettes' }, t.etiquettes.map((e) => h('span', { class: 'etiquette' }, e))) : null,
        h('section', { class: 'tun-parcours-zone' },
          h('div', { class: 'tun-rangee' }, t.pages.map((p, i) => [i ? h('span', { class: 'tun-entre', 'aria-hidden': 'true' }, '→') : null, cartePage(t, p, i)]).flat()),
          ajoutPage(t)),
        blocScan(t),
        h('section', { class: 'carte' }, h('h2', null, 'Notes'), notes,
          h('div', { class: 'med-actions' }, h('button', { class: 'bouton', type: 'button', onclick: async () => {
            if (!await confirmer('Archiver ce tunnel ?', 'Il quitte la bibliothèque et part dans les archives du Brain, avec ses aperçus et son analyse. Il reste récupérable.', 'Archiver')) return;
            try { await appel(`${API}/archiver`, { id: t.id, confirme: true }); bulle('Tunnel archivé.'); fermerFiche(); } catch (e) { bulle(e.message, true); }
          } }, icone('archive'), 'Archiver'))),
      ];
    }
    function ouvrir(id, t) { fiche = t || { id, pages: [] }; etat.tunnelOuvert = id; garde.ecrire('tunnel-ouvert', id); dessiner(); window.scrollTo(0, 0); rafraichirFiche().then(surveiller); }
    async function fermerFiche() { clearTimeout(minuteur); fiche = null; etat.tunnelOuvert = ''; garde.ecrire('tunnel-ouvert', ''); await charger(); dessiner(); }

    // ---------- La page ----------
    async function charger() { donnees = await appel(API); return donnees; }
    function dessiner() {
      if (!racine || !racine.isConnected) return;
      if (fiche && fiche.proprietaire !== undefined) { racine.replaceChildren(...vueFiche(fiche).filter(Boolean)); return; }
      zone = h('div', { class: 'tun-zone' });
      racine.replaceChildren(...[
        entete('Tunnels concurrents', 'Les parcours de vente de tes concurrents, page par page, et leur logique de copywriting.', h('button', { class: 'bouton plein', type: 'button', onclick: () => formulaire(null) }, icone('plus'), 'Nouveau tunnel')),
        donnees.tunnels.length ? barreFiltres() : null,
        zone,
        h('p', { class: 'petit tun-pied' }, donnees.capture === 'chrome' ? 'Aperçus pris avec Chrome sans fenêtre, sur un profil vide (sans tes comptes).' : 'Chrome n\'est pas installé : l\'aperçu est l\'image de partage de chaque page.',
          ' On lit seulement les pages publiques. La bibliothèque sert à analyser, pas à recopier.')].filter(Boolean));
      dessinerGrille();
    }
    async function page() {
      clearTimeout(minuteur);
      racine = h('div', { class: 'tun' });
      scene().replaceChildren(racine);
      racine.append(entete('Tunnels concurrents', 'Un instant…'));
      try {
        await charger();
        if (etat.tunnelOuvert && donnees.tunnels.some((t) => t.id === etat.tunnelOuvert)) { fiche = donnees.tunnels.find((t) => t.id === etat.tunnelOuvert); dessiner(); surveiller(); return; }
        fiche = null; dessiner();
      } catch (e) { racine.replaceChildren(entete('Tunnels concurrents'), h('div', { class: 'carte' }, h('h2', null, 'Un souci'), h('p', null, e.message))); }
    }

    return { pages: { tunnels: page } };
  });
})();
