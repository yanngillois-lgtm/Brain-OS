/* Brain OS — l'univers « Mon année » : un seul objectif chiffré découpé en paliers mois par mois (Mon année, Mon objectif),
   le planner du mois et de la semaine (des tâches du Brain, datées), le tableau de vision (des images de la médiathèque),
   et une plante qui grandit avec l'avancée. Rien ne part ailleurs : aucun envoi, aucun agenda Google touché.
   Ce fichier se charge avant app.js, qui lui passe ses outils (h, appel, bulle…) au démarrage. */
(function () {
  'use strict';
  window.BrainModules = window.BrainModules || [];
  window.BrainModules.push(function (ui) {
    const { h, appel, bulle, entete, scene, etat, aller, icone, adresse } = ui;
    const A = '/api/v1/annee';
    const SVG = 'http://www.w3.org/2000/svg';
    const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    const JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
    const TYPES = [['tache', 'Tâche'], ['preparation', 'Préparation'], ['lancement', 'Lancement'], ['vente', 'Vente'], ['rendez-vous', 'Rendez-vous']];
    const nomType = (v) => (TYPES.find((t) => t[0] === v) || ['', 'Tâche'])[1];
    const poser = (...enfants) => scene().replaceChildren(...enfants.flat().filter((x) => x !== null && x !== undefined && x !== false));
    const maj = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const nombre = (n) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(n);
    const court = (n) => (Math.abs(n) >= 1000 ? `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(n / 1000)} k` : nombre(n));
    const jourIso = (d) => d.toLocaleDateString('sv-SE');
    const plus = (j, n) => { const d = new Date(`${j}T12:00:00`); d.setDate(d.getDate() + n); return jourIso(d); };
    const joli = (j, o = { day: 'numeric', month: 'long' }) => new Date(`${j}T12:00:00`).toLocaleDateString('fr-FR', o);
    const relancer = (f) => () => f().catch((e) => bulle(e.message, true));

    // L'état : l'année et le mois regardés, la vue du planner. L'année par défaut vient du moteur (en décembre, la suivante).
    function st() {
      if (!etat.monAnnee) {
        const d = new Date();
        const annee = d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear();
        etat.monAnnee = { annee, mois: d.getMonth() === 11 ? 1 : d.getMonth() + 1, vue: 'mois', date: d.getMonth() === 11 ? `${annee}-01-04` : jourIso(d) };
      }
      return etat.monAnnee;
    }
    function decalerMois(n) {
      const s = st(); let m = s.mois + n; let a = s.annee;
      while (m < 1) { m += 12; a -= 1; } while (m > 12) { m -= 12; a += 1; }
      s.mois = m; s.annee = a;
    }
    function fleches(libelle, avant, apres, nom) {
      return h('div', { class: 'an-nav', role: 'group', 'aria-label': nom },
        h('button', { class: 'bouton rond-nav', type: 'button', 'aria-label': `${nom} : précédent`, onclick: avant }, '‹'),
        h('strong', { class: 'an-nav-nom', 'aria-live': 'polite' }, libelle),
        h('button', { class: 'bouton rond-nav', type: 'button', 'aria-label': `${nom} : suivant`, onclick: apres }, '›'));
    }

    // ---------- La plante : un dessin à nous, qui grandit de la graine (0) à la fleur (5) ----------
    function el(nom, attrs, ...enfants) { const e = document.createElementNS(SVG, nom); for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, String(v)); for (const x of enfants) if (x) e.append(x); return e; }
    function plante(stade, { titre = '', petite = false } = {}) {
      const s = Math.max(0, Math.min(5, Number(stade) || 0));
      const svg = el('svg', { viewBox: '0 0 200 120', class: `an-plante${petite ? ' petite' : ''} stade-${s}`, role: 'img', 'aria-label': titre || `Plante au stade ${s} sur 5` });
      // Le soleil se lève avec l'avancée ; le sol est fait de sillons.
      svg.append(el('circle', { cx: 160, cy: 52 - s * 6, r: 10, class: 'an-soleil' }));
      for (let i = 0; i < 6; i += 1) svg.append(el('path', { d: `M${10 + i * 6} ${100 + i * 3} Q100 ${92 + i * 3} ${190 - i * 6} ${100 + i * 3}`, class: 'an-sillon' }));
      if (s === 0) { svg.append(el('ellipse', { cx: 100, cy: 98, rx: 5, ry: 3.5, class: 'an-graine' })); return svg; }
      const haut = 96 - s * 13;
      svg.append(el('path', { d: `M100 98 C ${s % 2 ? 96 : 104} 80 ${s % 2 ? 104 : 96} 70 100 ${haut}`, class: 'an-tige' }));
      const feuilles = Math.min(4, s);
      for (let i = 0; i < feuilles; i += 1) {
        const y = 92 - (i + 1) * ((96 - haut) / (feuilles + 1));
        const d = i % 2 ? `M100 ${y} q 14 -12 26 -4 q -12 10 -26 4z` : `M100 ${y} q -14 -12 -26 -4 q 12 10 26 4z`;
        svg.append(el('path', { d, class: 'an-feuille' }));
      }
      if (s >= 5) {
        const g = el('g', { class: 'an-fleur' });
        for (let i = 0; i < 6; i += 1) { const a = (i * Math.PI) / 3; g.append(el('ellipse', { cx: 100 + Math.cos(a) * 7, cy: haut + Math.sin(a) * 7, rx: 6, ry: 4, transform: `rotate(${(i * 60)} ${100 + Math.cos(a) * 7} ${haut + Math.sin(a) * 7})` })); }
        g.append(el('circle', { cx: 100, cy: haut, r: 4.5, class: 'an-coeur' }));
        svg.append(g);
      } else svg.append(el('circle', { cx: 100, cy: haut, r: 3 + s, class: 'an-bouton' }));
      return svg;
    }
    const barre = (ratio, nom) => h('div', { class: 'an-barre', role: 'progressbar', 'aria-label': nom, 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(Math.min(1, ratio) * 100)) }, (() => { const b = h('span'); b.style.width = `${Math.round(Math.min(1, Math.max(0, ratio)) * 100)}%`; return b; })());

    // ---------- L'objectif de l'année (le formulaire) ----------
    function formObjectif(d, recharger, { ouvert = false } = {}) {
      const o = d.objectif || {};
      const titre = h('input', { class: 'champ', id: 'an-o-titre', maxlength: '120', placeholder: 'Par exemple : chiffre d\'affaires', value: o.titre || '' });
      const montant = h('input', { class: 'champ', id: 'an-o-montant', inputmode: 'decimal', placeholder: '30000', value: o.montant ? String(o.montant) : '' });
      const unite = h('input', { class: 'champ mini', id: 'an-o-unite', maxlength: '12', value: o.unite || '€', 'aria-label': 'Unité' });
      const ok = h('button', { class: 'bouton plein', type: 'submit' }, 'Enregistrer');
      const f = h('form', { class: 'an-form', onsubmit: async (ev) => {
        ev.preventDefault(); ok.disabled = true;
        try { await appel(`${A}/objectif`, { annee: st().annee, titre: titre.value, montant: montant.value, unite: unite.value }); bulle('Objectif enregistré.'); await recharger(); } catch (e) { bulle(e.message, true); ok.disabled = false; }
      } },
      h('label', { for: 'an-o-titre' }, 'Ton objectif', titre),
      h('label', { for: 'an-o-montant' }, 'Le palier de chaque mois', h('span', { class: 'an-ligne' }, montant, unite)),
      h('p', { class: 'petit' }, 'Un seul chiffre par mois : les paliers s\'additionnent (mois 1, mois 2…) jusqu\'à décembre.'),
      h('div', { class: 'bas' }, ok));
      return d.defini && !ouvert ? h('details', { class: 'an-changer' }, h('summary', null, 'Changer l\'objectif'), f) : f;
    }

    // ---------- Mon année : l'objectif, les 12 paliers, la plante ----------
    async function pageAnnee() {
      const s = st();
      const d = await appel(`${A}?annee=${s.annee}`);
      if (etat.onglet !== 'annee') return;
      const recharger = relancer(pageAnnee);
      const nav = fleches(String(d.annee), () => { s.annee -= 1; recharger(); }, () => { s.annee += 1; recharger(); }, 'Année');
      if (!d.defini) {
        poser(entete('Mon année', `Un seul objectif pour ${d.annee}, découpé en paliers mois par mois.`, nav),
          h('section', { class: 'carte an-depart' }, plante(0, { titre: 'Une graine : rien n\'est encore planté' }),
            h('div', null, h('h2', null, `Quel est ton objectif pour ${d.annee} ?`), h('p', { class: 'petit' }, 'Choisis un seul chiffre à atteindre chaque mois. Tout le reste (le planner, la plante, la préparation avec ton assistant) s\'organise autour.'), formObjectif(d, recharger, { ouvert: true }))));
        return;
      }
      const u = d.objectif.unite || '';
      const echelle = h('ol', { class: 'an-paliers' }, d.paliers.map((p, i) => h('li', null,
        h('button', { class: `an-palier${p.atteint ? ' atteint' : ''}${p.resultat === null ? ' a-noter' : ''}`, type: 'button', onclick: () => { s.mois = i + 1; aller('objectif'); }, 'aria-label': `${maj(p.nom)} : palier ${nombre(p.cible_cumul)} ${u}, ${p.resultat === null ? 'résultat à noter' : `résultat ${nombre(p.resultat)} ${u}`}. Ouvrir le mois.` },
          h('span', { class: 'an-palier-mois' }, maj(p.nom)),
          h('span', { class: 'an-palier-cible' }, `${court(p.cible_cumul)} ${u}`),
          barre(p.cible_mois ? (p.resultat || 0) / p.cible_mois : 0, `Avancée de ${p.nom}`),
          h('span', { class: 'an-palier-reel' }, p.resultat === null ? 'à noter' : `${court(p.resultat)} ${u}`),
          plante(p.stade, { petite: true, titre: `Plante de ${p.nom} : stade ${p.stade} sur 5` })))));
      poser(
        entete('Mon année', `${d.objectif.titre} : ${nombre(d.objectif.montant)} ${u} par mois, soit ${nombre(d.cible_annee)} ${u} sur l'année.`, nav),
        h('div', { class: 'an-haut' },
          h('section', { class: 'carte an-resume' },
            plante(d.plante.stade, { titre: d.plante.fleurit ? 'La plante a fleuri : objectif de l\'année atteint' : `Plante de l'année : stade ${d.plante.stade} sur 5` }),
            h('div', null,
              h('p', { class: 'an-gros' }, `${nombre(d.cumul)} ${u}`),
              h('p', { class: 'petit' }, `sur ${nombre(d.cible_annee)} ${u} · ${d.mois_notes} mois noté${d.mois_notes > 1 ? 's' : ''} · ${d.mois_atteints} palier${d.mois_atteints > 1 ? 's' : ''} atteint${d.mois_atteints > 1 ? 's' : ''}`),
              barre(d.cible_annee ? d.cumul / d.cible_annee : 0, 'Avancée de l\'année'),
              h('div', { class: 'an-raccourcis' },
                h('button', { class: 'bouton', type: 'button', onclick: () => aller('planner') }, icone('agenda'), `Planner · ${d.actions.total} action${d.actions.total > 1 ? 's' : ''}`),
                h('button', { class: 'bouton', type: 'button', onclick: () => aller('vision') }, icone('image'), `Tableau de vision · ${d.images} image${d.images > 1 ? 's' : ''}`)),
              formObjectif(d, recharger)))),
        h('section', { class: 'carte' }, h('h2', null, 'Les paliers de l\'année'), h('p', { class: 'petit' }, 'Chaque palier ajoute le chiffre du mois. Clique un mois pour noter son résultat et le préparer.'), echelle));
    }

    // ---------- Mon objectif : un mois en détail ----------
    async function pageObjectif() {
      const s = st();
      const d = await appel(`${A}/objectif?annee=${s.annee}&mois=${s.mois}`);
      if (etat.onglet !== 'objectif') return;
      const recharger = relancer(pageObjectif);
      const u = d.objectif.unite || '';
      const nav = fleches(`${maj(d.nom)} ${d.annee}`, () => { decalerMois(-1); recharger(); }, () => { decalerMois(1); recharger(); }, 'Mois');
      if (!d.objectif.titre) {
        poser(entete('Mon objectif', `${maj(d.nom)} ${d.annee}`, nav), h('section', { class: 'carte' }, h('p', null, 'Fixe d\'abord ton objectif de l\'année : le mois se construit à partir de lui.'), h('button', { class: 'bouton plein', type: 'button', onclick: () => aller('annee') }, 'Fixer mon objectif')));
        return;
      }
      const resultat = h('input', { class: 'champ', id: 'an-resultat', inputmode: 'decimal', placeholder: 'à noter', value: d.resultat === null ? '' : String(d.resultat) });
      const priorite = h('input', { class: 'champ', id: 'an-priorite', maxlength: '200', placeholder: 'Une seule chose', value: d.priorite });
      const prochaine = h('input', { class: 'champ', id: 'an-prochaine', maxlength: '200', placeholder: 'La toute prochaine étape', value: d.prochaine_action });
      const theme = h('input', { class: 'champ', id: 'an-theme', maxlength: '120', placeholder: 'Le thème du mois', value: d.theme });
      const ok = h('button', { class: 'bouton plein', type: 'submit' }, 'Enregistrer');
      const form = h('form', { class: 'an-form', onsubmit: async (ev) => {
        ev.preventDefault(); ok.disabled = true;
        try { await appel(`${A}/mois`, { annee: d.annee, mois: d.mois, resultat: resultat.value, priorite: priorite.value, prochaine_action: prochaine.value, theme: theme.value }); bulle('Mois enregistré.'); await recharger(); } catch (e) { bulle(e.message, true); ok.disabled = false; }
      } },
      h('label', { for: 'an-resultat' }, `Résultat (${u})`, resultat),
      h('label', { for: 'an-priorite' }, 'Priorité du mois', priorite),
      h('label', { for: 'an-prochaine' }, 'Prochaine action', prochaine),
      h('label', { for: 'an-theme' }, 'Thème du mois', theme),
      h('div', { class: 'bas' }, ok));
      const ratio = d.palier.cible_mois ? (d.resultat || 0) / d.palier.cible_mois : 0;
      const pousse = d.plante.selon === 'resultat' ? (d.plante.fleurit ? `Palier atteint : ${maj(d.nom)} fleurit.` : 'La plante pousse avec ton résultat.')
        : d.plante.selon === 'actions' ? 'Pas encore de résultat noté : la plante pousse avec tes actions faites (jusqu\'à mi-hauteur).' : 'Prévois des actions qui te rapprochent de l\'objectif, puis note ton résultat : la plante poussera.';
      const preparer = h('button', { class: 'bouton plein', type: 'button', onclick: () => { etat.question = d.phrase; aller('parler'); } }, icone('micro'), `Préparer ${d.nom} avec ${(etat.general && etat.general.assistant) || 'ton assistant'}`);
      poser(
        entete('Mon objectif', `${d.objectif.titre} · palier de ${d.nom} : ${nombre(d.palier.cible_cumul)} ${u} cumulés`, h('div', { class: 'an-droite' }, nav, preparer)),
        h('section', { class: 'carte an-scene' }, plante(d.plante.stade, { titre: `Plante de ${d.nom} : stade ${d.plante.stade} sur 5${d.plante.fleurit ? ', en fleur' : ''}` }), h('p', { class: 'petit an-centre' }, pousse)),
        h('div', { class: 'an-deux' },
          h('section', { class: 'carte' },
            h('h2', null, `Objectif de ${d.nom}`),
            h('p', { class: 'an-gros' }, d.resultat === null ? `${nombre(d.palier.cible_mois)} ${u}` : `${nombre(d.resultat)} ${u}`),
            h('p', { class: 'petit' }, d.resultat === null ? 'pas encore noté' : `noté · ${Math.round(ratio * 100)} % du palier du mois`),
            barre(ratio, `Avancée de ${d.nom}`),
            form),
          h('section', { class: 'carte' },
            h('h2', null, 'Les points de chaque semaine'),
            h('p', { class: 'petit' }, 'Les actions qui te rapprochent de l\'objectif, semaine par semaine.'),
            h('ul', { class: 'liste an-points' }, d.points.map((p) => h('li', null,
              h('strong', null, `${Number(p.du.slice(8))} au ${joli(p.au)}`),
              p.prevues ? h('span', null, `${p.faites} / ${p.prevues} faite${p.faites > 1 ? 's' : ''}`, h('span', { class: 'petit' }, ` · ${p.titres.join(', ')}`)) : h('span', { class: 'etiquette retard' }, 'rien de prévu')))),
            h('div', { class: 'bas' }, h('button', { class: 'bouton', type: 'button', onclick: () => { s.vue = 'mois'; aller('planner'); } }, icone('agenda'), 'Ouvrir le planner du mois')))));
    }

    // ---------- Le planner : ajouter ou modifier une action ----------
    function fenetreAction(depart, recharger) {
      // Une action qui revient chaque semaine se modifie depuis sa première fois, pas depuis la semaine cliquée.
      const a = depart && depart.debut_action ? { ...depart, du: depart.debut_action, au: depart.fin_action } : (depart || {});
      const id = a.id || '';
      const quoi = h('input', { class: 'champ', id: 'an-a-quoi', maxlength: '160', required: true, value: a.titre || '', placeholder: 'Par exemple : écrire la page de vente' });
      const type = h('select', { class: 'champ', id: 'an-a-type' }, TYPES.map(([v, n]) => { const o = h('option', { value: v }, n); if ((a.type || 'tache') === v) o.selected = true; return o; }));
      const lieu = h('input', { class: 'champ', id: 'an-a-lieu', maxlength: '160', value: a.lieu || '', placeholder: 'si besoin' });
      const du = h('input', { class: 'champ', type: 'date', id: 'an-a-du', required: true, value: a.du || jourIso(new Date()) });
      const au = h('input', { class: 'champ', type: 'date', id: 'an-a-au', value: a.au || a.du || jourIso(new Date()) });
      du.addEventListener('change', () => { if (!au.value || au.value < du.value) au.value = du.value; });
      const coche = (k, nom, v) => { const c = h('input', { type: 'checkbox', id: `an-a-${k}` }); c.checked = Boolean(v); return [c, h('label', { class: 'an-coche', for: `an-a-${k}` }, c, nom)]; };
      const [vers, lVers] = coche('vers', 'Ça me rapproche de mon objectif', a.vers_objectif);
      const [fait, lFait] = coche('fait', 'C\'est fait', a.fait && !a.hebdo);
      const [hebdo, lHebdo] = coche('hebdo', 'Revient chaque semaine (visible dans la semaine et le mois)', a.hebdo);
      const jusqua = h('input', { class: 'champ', type: 'date', id: 'an-a-jusqua', value: a.jusqu_au || `${(a.du || jourIso(new Date())).slice(0, 4)}-12-31` });
      const ligneJusqua = h('label', { for: 'an-a-jusqua', class: 'an-jusqua' }, 'Jusqu\'au', jusqua);
      const note = h('textarea', { class: 'champ', id: 'an-a-note', rows: '3', maxlength: '2000' }); note.value = a.note || '';
      const suivre = () => { ligneJusqua.hidden = !hebdo.checked; lFait.hidden = hebdo.checked; };
      hebdo.addEventListener('change', suivre); suivre();
      const ok = h('button', { class: 'bouton plein', type: 'submit' }, 'Enregistrer');
      const fermer = h('button', { class: 'bouton', type: 'button', onclick: () => boite.close() }, 'Fermer');
      const titre = id ? 'Modifier l\'action' : `Ajouter le ${joli(du.value)}`;
      const boite = h('dialog', { class: 'an-dialogue', 'aria-labelledby': 'an-a-titre' },
        h('form', { class: 'an-form', onsubmit: async (ev) => {
          ev.preventDefault(); ok.disabled = true;
          try {
            await appel(`${A}/action`, { id: id || undefined, titre: quoi.value, type: type.value, lieu: lieu.value, du: du.value, au: au.value || du.value, vers_objectif: vers.checked, hebdo: hebdo.checked, jusqu_au: hebdo.checked ? jusqua.value : undefined, note: note.value, ...(id || hebdo.checked ? {} : { fait: fait.checked }) });
            if (id && !hebdo.checked && Boolean(a.fait) !== fait.checked) await appel(`${A}/cocher`, { id, fait: fait.checked });
            boite.close(); bulle(id ? 'Action modifiée.' : 'Action ajoutée à ton planner et à tes tâches.'); await recharger();
          } catch (e) { bulle(e.message, true); ok.disabled = false; }
        } },
        h('h2', { id: 'an-a-titre' }, titre),
        h('label', { for: 'an-a-quoi' }, 'Quoi ?', quoi),
        h('div', { class: 'an-ligne' }, h('label', { for: 'an-a-type' }, 'Type', type), h('label', { for: 'an-a-lieu' }, 'Où ?', lieu)),
        h('div', { class: 'an-ligne' }, h('label', { for: 'an-a-du' }, 'Du', du), h('label', { for: 'an-a-au' }, 'Au', au)),
        lVers, lFait, lHebdo, ligneJusqua,
        h('label', { for: 'an-a-note' }, 'Note', note),
        h('div', { class: 'bas' }, fermer, ok)));
      boite.addEventListener('close', () => boite.remove());
      document.body.append(boite); boite.showModal(); quoi.focus();
    }
    function puce(o, recharger, { cocher = false, jour = '' } = {}) {
      const debut = o.du === jour; const suite = !debut && jour;
      const corps = h('button', { class: `an-puce type-${o.type}${o.vers_objectif ? ' vers' : ''}${o.fait ? ' faite' : ''}${suite ? ' suite' : ''}`, type: 'button', title: `${nomType(o.type)} · ${o.titre}${o.lieu ? ` · ${o.lieu}` : ''}`, onclick: (ev) => { ev.stopPropagation(); fenetreAction(o, recharger); } },
        o.vers_objectif ? h('span', { class: 'an-etoile', 'aria-label': 'vers l\'objectif' }, '★') : null, o.titre, o.hebdo ? h('span', { class: 'petit' }, ' ↻') : null);
      if (!cocher) return corps;
      const c = h('input', { type: 'checkbox', 'aria-label': `${o.titre} : fait` }); c.checked = o.fait;
      c.addEventListener('change', async () => { try { await appel(`${A}/cocher`, { id: o.id, fait: c.checked, date: o.du }); await recharger(); } catch (e) { bulle(e.message, true); c.checked = !c.checked; } });
      return h('div', { class: 'an-tache' }, c, corps);
    }
    async function pagePlanner() {
      const s = st();
      const recharger = relancer(pagePlanner);
      const bascule = h('div', { class: 'sous-onglets', role: 'group', 'aria-label': 'Vue du planner' },
        [['mois', 'Le mois'], ['semaine', 'Ma semaine']].map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(s.vue === v), onclick: () => { s.vue = v; if (v === 'semaine' && s.date.slice(0, 7) !== `${s.annee}-${String(s.mois).padStart(2, '0')}`) s.date = `${s.annee}-${String(s.mois).padStart(2, '0')}-01`; recharger(); } }, n)));
      const ajouter = (jour) => fenetreAction({ du: jour, au: jour }, recharger);
      if (s.vue === 'semaine') {
        const d = await appel(`${A}/semaine?date=${s.date}`);
        if (etat.onglet !== 'planner') return;
        const nav = fleches(`Du ${joli(d.du, { day: 'numeric', month: 'short' })} au ${joli(d.au, { day: 'numeric', month: 'short' })}`, () => { s.date = plus(d.du, -7); recharger(); }, () => { s.date = plus(d.du, 7); recharger(); }, 'Semaine');
        const auj = jourIso(new Date());
        poser(entete('Ma semaine', d.vers_objectif.prevues ? `Vers l'objectif : ${d.vers_objectif.faites} faite${d.vers_objectif.faites > 1 ? 's' : ''} sur ${d.vers_objectif.prevues}.` : 'Aucune action vers l\'objectif cette semaine.', h('div', { class: 'an-droite' }, bascule, nav)),
          h('div', { class: 'an-semaine' }, d.jours.map((j, i) => h('section', { class: `carte an-jour${j.jour === auj ? ' aujourdhui' : ''}`, 'aria-label': joli(j.jour, { weekday: 'long', day: 'numeric', month: 'long' }) },
            h('div', { class: 'an-jour-tete' }, h('span', { class: 'petit' }, JOURS[i]), h('strong', null, String(Number(j.jour.slice(8))))),
            h('div', { class: 'an-jour-liste' }, j.actions.map((o) => puce(o, recharger, { cocher: true, jour: j.jour }))),
            h('button', { class: 'an-plus', type: 'button', onclick: () => ajouter(j.jour), 'aria-label': `Ajouter une action le ${joli(j.jour)}` }, '+ Ajouter')))));
        return;
      }
      const d = await appel(`${A}/mois?annee=${s.annee}&mois=${s.mois}`);
      if (etat.onglet !== 'planner') return;
      const nav = fleches(`${maj(d.nom)} ${d.annee}`, () => { decalerMois(-1); recharger(); }, () => { decalerMois(1); recharger(); }, 'Mois');
      const theme = h('input', { class: 'champ an-theme', maxlength: '120', placeholder: 'Le thème du mois', value: d.theme, 'aria-label': `Thème de ${d.nom}` });
      theme.addEventListener('change', async () => { try { await appel(`${A}/mois`, { annee: d.annee, mois: d.mois, theme: theme.value }); bulle('Thème enregistré.'); } catch (e) { bulle(e.message, true); } });
      const auj = jourIso(new Date());
      const grille = h('div', { class: 'an-mois', role: 'grid', 'aria-label': `${maj(d.nom)} ${d.annee}` },
        h('div', { class: 'an-mois-tete', role: 'row' }, JOURS.map((n) => h('span', { role: 'columnheader' }, n))),
        ...Array.from({ length: d.jours.length / 7 }, (_, r) => h('div', { class: 'an-mois-ligne', role: 'row' }, d.jours.slice(r * 7, r * 7 + 7).map((j) => h('div', { class: `an-case${j.dans_le_mois ? '' : ' hors'}${j.jour === auj ? ' aujourdhui' : ''}`, role: 'gridcell' },
          h('button', { class: 'an-case-jour', type: 'button', onclick: () => ajouter(j.jour), 'aria-label': `Ajouter une action le ${joli(j.jour)}` }, String(Number(j.jour.slice(8)))),
          j.actions.slice(0, 4).map((o) => puce(o, recharger, { jour: j.jour })),
          j.actions.length > 4 ? h('button', { class: 'an-encore', type: 'button', onclick: () => { s.vue = 'semaine'; s.date = j.jour; recharger(); } }, `+ ${j.actions.length - 4}`) : null)))));
      poser(entete('Le mois', `${d.total} action${d.total > 1 ? 's' : ''} ce mois-ci. ★ : elle te rapproche de ton objectif.`, h('div', { class: 'an-droite' }, bascule, nav)),
        h('section', { class: 'carte an-mois-carte' }, h('div', { class: 'an-ligne' }, theme, h('button', { class: 'bouton plein', type: 'button', onclick: () => ajouter(`${d.annee}-${d.mois}-${d.annee === Number(auj.slice(0, 4)) && d.mois === auj.slice(5, 7) ? auj.slice(8) : '01'}`) }, icone('plus'), 'Ajouter')), grille),
        h('p', { class: 'petit' }, 'Chaque action est aussi une tâche du Brain : tu la retrouves dans tes tâches et ton assistant la voit.'));
    }

    // ---------- Le tableau de vision ----------
    async function pageVision() {
      const s = st();
      const d = await appel(`${A}/tableau?annee=${s.annee}`);
      if (etat.onglet !== 'vision') return;
      const recharger = relancer(pageVision);
      const nav = fleches(String(d.annee), () => { s.annee -= 1; recharger(); }, () => { s.annee += 1; recharger(); }, 'Année');
      const source = (chemin, cle, mini) => adresse(mini ? `/api/v1/mediatheque/miniature?chemin=${encodeURIComponent(chemin)}&v=${encodeURIComponent(cle || '')}` : `/api/v1/mediatheque/fichier?chemin=${encodeURIComponent(chemin)}`);
      const parChemin = new Map(d.images.map((m) => [m.chemin, m]));
      const poserEl = async (corps) => { try { await appel(`${A}/tableau/poser`, { annee: d.annee, ...corps }); await recharger(); } catch (e) { bulle(e.message, true); } };
      const bouger = async (id, corps) => { try { await appel(`${A}/tableau/bouger`, { annee: d.annee, id, ...corps }); } catch (e) { bulle(e.message, true); recharger(); } };
      function choisirImage() {
        const deja = new Set(d.elements.filter((e) => e.type === 'image').map((e) => e.chemin));
        const libres = d.images.filter((m) => !deja.has(m.chemin));
        const boite = h('dialog', { class: 'an-dialogue large', 'aria-labelledby': 'an-img-titre' },
          h('h2', { id: 'an-img-titre' }, 'Choisir une image de ta médiathèque'),
          libres.length ? h('div', { class: 'an-choix' }, libres.map((m) => h('button', { class: 'an-choix-image', type: 'button', title: m.nom, onclick: () => { boite.close(); poserEl({ type: 'image', chemin: m.chemin, x: 8 + Math.random() * 60, y: 6 + Math.random() * 55, rotation: Math.round(Math.random() * 8 - 4) }); } },
            h('img', { src: source(m.chemin, m.cle, m.miniature), alt: m.nom, loading: 'lazy' }))))
            : h('div', { class: 'pile' }, h('p', { class: 'vide' }, d.images.length ? 'Toutes tes images sont déjà sur le tableau.' : 'Ta médiathèque n\'a pas encore d\'image.'), h('button', { class: 'bouton', type: 'button', onclick: () => { boite.close(); aller('mediatheque'); } }, 'Ajouter des images dans la médiathèque')),
          h('div', { class: 'bas' }, h('button', { class: 'bouton', type: 'button', onclick: () => boite.close() }, 'Fermer')));
        boite.addEventListener('close', () => boite.remove());
        document.body.append(boite); boite.showModal();
      }
      function demanderTexte(type) {
        const champ = h(type === 'note' ? 'textarea' : 'input', { class: 'champ', id: 'an-t', maxlength: type === 'note' ? '280' : '60', rows: '3' });
        const boite = h('dialog', { class: 'an-dialogue', 'aria-labelledby': 'an-t-titre' },
          h('form', { class: 'an-form', onsubmit: (ev) => { ev.preventDefault(); boite.close(); if (champ.value.trim()) poserEl({ type, texte: champ.value, x: 30, y: 35, rotation: type === 'note' ? -3 : 0 }); } },
            h('h2', { id: 'an-t-titre' }, type === 'note' ? 'Ajouter une note' : 'Ajouter un titre'),
            h('label', { for: 'an-t' }, type === 'note' ? 'Ta note' : `Par exemple : ${d.annee}, ou « un lancement par mois »`, champ),
            h('div', { class: 'bas' }, h('button', { class: 'bouton', type: 'button', onclick: () => boite.close() }, 'Fermer'), h('button', { class: 'bouton plein', type: 'submit' }, 'Ajouter'))));
        boite.addEventListener('close', () => boite.remove());
        document.body.append(boite); boite.showModal(); champ.focus();
      }
      const mur = h('div', { class: 'an-mur', 'aria-label': `Tableau de vision ${d.annee}` });
      const placer = (n, e) => { n.style.left = `${e.x}%`; n.style.top = `${e.y}%`; n.style.width = `${e.largeur}%`; n.style.transform = `rotate(${e.rotation}deg)`; };
      for (const e of d.elements) {
        const m = parChemin.get(e.chemin);
        const contenu = e.type === 'image'
          ? (e.manquante ? h('div', { class: 'an-manquante' }, 'Image introuvable dans la médiathèque') : h('img', { src: source(e.chemin, m && m.cle, m && m.miniature), alt: (m && m.nom) || 'Image du tableau', draggable: 'false' }))
          : h('div', { class: `an-texte ${e.type}` }, e.texte);
        const outil = (txt, nom, f) => h('button', { class: 'an-outil', type: 'button', 'aria-label': nom, title: nom, onclick: (ev) => { ev.stopPropagation(); f(); } }, txt);
        const n = h('div', { class: `an-el ${e.type}`, tabindex: '0', role: 'group', 'aria-label': `${e.type === 'image' ? 'Image' : e.type === 'titre' ? 'Titre' : 'Note'}${e.texte ? ` : ${e.texte}` : ''}. Flèches pour déplacer.` }, contenu,
          h('div', { class: 'an-outils' },
            outil('−', 'Plus petit', () => { e.largeur = Math.max(8, e.largeur - 4); placer(n, e); bouger(e.id, { largeur: e.largeur }); }),
            outil('+', 'Plus grand', () => { e.largeur = Math.min(60, e.largeur + 4); placer(n, e); bouger(e.id, { largeur: e.largeur }); }),
            outil('↻', 'Tourner', () => { e.rotation = e.rotation >= 12 ? -12 : e.rotation + 4; placer(n, e); bouger(e.id, { rotation: e.rotation }); }),
            outil('×', 'Retirer du tableau (l\'image reste dans la médiathèque)', async () => { try { await appel(`${A}/tableau/retirer`, { annee: d.annee, id: e.id }); await recharger(); } catch (x) { bulle(x.message, true); } })));
        placer(n, e);
        // Glisser à la souris ou au doigt ; les flèches du clavier déplacent aussi.
        n.addEventListener('pointerdown', (ev) => {
          if (ev.target.closest('.an-outil')) return;
          const r = mur.getBoundingClientRect(); const x0 = ev.clientX; const y0 = ev.clientY; const ex = e.x; const ey = e.y;
          ev.preventDefault(); n.classList.add('tenu'); n.focus({ preventScroll: true });
          // Le suivi se fait sur toute la fenêtre : on garde la main même si le pointeur sort de l'élément.
          const deplacer = (m) => { if (m.pointerId !== ev.pointerId) return; e.x = Math.min(95, Math.max(0, ex + ((m.clientX - x0) / r.width) * 100)); e.y = Math.min(95, Math.max(0, ey + ((m.clientY - y0) / r.height) * 100)); placer(n, e); };
          const lacher = (m) => {
            if (m.pointerId !== ev.pointerId) return;
            window.removeEventListener('pointermove', deplacer); window.removeEventListener('pointerup', lacher); window.removeEventListener('pointercancel', lacher);
            n.classList.remove('tenu'); if (e.x !== ex || e.y !== ey) bouger(e.id, { x: e.x, y: e.y });
          };
          window.addEventListener('pointermove', deplacer);
          window.addEventListener('pointerup', lacher);
          window.addEventListener('pointercancel', lacher);
        });
        n.addEventListener('keydown', (ev) => {
          const pas = ev.shiftKey ? 5 : 1; const dx = { ArrowLeft: -pas, ArrowRight: pas }[ev.key] || 0; const dy = { ArrowUp: -pas, ArrowDown: pas }[ev.key] || 0;
          if (!dx && !dy) return; ev.preventDefault();
          e.x = Math.min(95, Math.max(0, e.x + dx)); e.y = Math.min(95, Math.max(0, e.y + dy)); placer(n, e);
          clearTimeout(n.attente); n.attente = setTimeout(() => bouger(e.id, { x: e.x, y: e.y }), 400);
        });
        mur.append(n);
      }
      if (!d.elements.length) mur.append(h('div', { class: 'an-mur-vide' }, h('p', null, 'Ton tableau est vide.'), h('p', { class: 'petit' }, 'Ajoute des images de ta médiathèque (tes photos, ce que tu as rangé depuis Pinterest…), un titre et des notes, puis glisse-les où tu veux.')));
      poser(entete('Tableau de vision', `Ce que tu veux voir arriver en ${d.annee}. Glisse les éléments pour les placer.`, nav),
        h('div', { class: 'an-barre-outils' },
          h('button', { class: 'bouton plein', type: 'button', onclick: choisirImage }, icone('image'), 'Ajouter une image'),
          h('button', { class: 'bouton', type: 'button', onclick: () => demanderTexte('titre') }, '+ Titre'),
          h('button', { class: 'bouton', type: 'button', onclick: () => demanderTexte('note') }, '+ Note'),
          d.elements.length > 1 ? h('button', { class: 'bouton', type: 'button', onclick: async () => { try { await appel(`${A}/tableau/vrac`, { annee: d.annee }); await recharger(); } catch (e) { bulle(e.message, true); } } }, 'Ranger en vrac') : null),
        mur,
        h('p', { class: 'petit' }, 'Les images viennent de ta médiathèque et y restent : les retirer du tableau ne les supprime pas.'));
    }

    return { pages: { annee: pageAnnee, objectif: pageObjectif, planner: pagePlanner, vision: pageVision } };
  });
})();
