/* Brain OS — le bouton « Synchroniser », toujours là, juste au-dessus de la bascule clair / sombre (dans la barre du bas sur téléphone).
   Un clic lance toutes les synchros du Brain (connexions, cockpits, agenda, mails, Croissance, outils, mises à jour, alertes,
   registre, sauvegarde) ; l'icône tourne pendant ce temps, puis un petit panneau donne l'état de chaque élément.
   Synchroniser, c'est lire et sauvegarder : rien n'est publié ni envoyé. Ce fichier se charge avant app.js, qui lui passe ses outils. */
(function () {
  'use strict';
  window.BrainModules = window.BrainModules || [];
  window.BrainModules.push(function (ui) {
    const { h, appel, bulle, icone, etat, rafraichir } = ui;
    const ADRESSE = '/api/synchro-brain';
    const MARQUES = { ok: ['✓', 'fait'], echec: ['!', 'en échec'], ignore: ['–', 'ignoré'], 'en-cours': ['', 'en cours'] };
    const st = { donnees: null, ouvert: false, attente: null, lancement: false };

    function heure(iso) {
      if (!iso) return '';
      const d = new Date(iso); const maintenant = new Date();
      if (Number.isNaN(d.getTime())) return '';
      const hm = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      if (d.toDateString() === maintenant.toDateString()) return `aujourd'hui à ${hm}`;
      const hier = new Date(maintenant); hier.setDate(hier.getDate() - 1);
      if (d.toDateString() === hier.toDateString()) return `hier à ${hm}`;
      return `le ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} à ${hm}`;
    }
    const enCours = () => Boolean(st.lancement || (st.donnees && st.donnees.en_cours));

    // Les pièces sont créées une fois et gardées : le menu se redessine souvent, le bouton et son panneau ne bougent pas.
    const texte = h('span', { class: 'synchro-texte' }, 'Synchroniser');
    const quand = h('span', { class: 'synchro-quand' }, '');
    const bouton = h('button', { class: 'synchro-bouton', type: 'button', onclick: lancer }, icone('synchro'), h('span', { class: 'synchro-mots' }, texte, quand));
    const details = h('button', { class: 'synchro-details', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'panneau-synchro', title: 'Voir le résultat de la dernière synchro', onclick: () => ouvrir(!st.ouvert) }, icone('chevron'));
    const liste = h('ul', { class: 'synchro-liste' });
    const resume = h('p', { class: 'synchro-resume', role: 'status', 'aria-live': 'polite' });
    const panneau = h('section', { class: 'synchro-panneau', id: 'panneau-synchro', role: 'dialog', 'aria-label': 'Résultat de la synchronisation', hidden: true },
      h('div', { class: 'synchro-tete' }, h('h2', null, 'Synchronisation'), h('button', { class: 'fermer-panneau', type: 'button', 'aria-label': 'Fermer', title: 'Fermer', onclick: () => ouvrir(false) }, icone('croix'))),
      resume, liste,
      h('p', { class: 'synchro-note' }, 'Lire et sauvegarder, rien d\'autre : rien n\'est publié ni envoyé. Le tri des mails par l\'IA, payant, ne part pas d\'ici.'));
    const boite = h('div', { class: 'synchro' }, h('div', { class: 'synchro-ligne' }, bouton, details));
    document.body.append(panneau);

    function placer() {
      if (!st.ouvert) return;
      // Sur grand écran, le panneau s'ouvre au-dessus du bouton ; sur téléphone, la feuille du bas (réglée par la feuille de style).
      if (matchMedia('(max-width: 920px)').matches) { panneau.style.left = ''; panneau.style.bottom = ''; panneau.style.maxHeight = ''; return; }
      const r = boite.getBoundingClientRect();
      panneau.style.left = `${Math.max(8, Math.min(r.left, innerWidth - panneau.offsetWidth - 8))}px`;
      panneau.style.bottom = `${Math.max(8, innerHeight - r.top + 8)}px`;
      panneau.style.maxHeight = `${Math.max(220, Math.min(560, r.top - 24))}px`;
    }
    function ouvrir(oui) {
      st.ouvert = Boolean(oui);
      panneau.hidden = !st.ouvert;
      details.setAttribute('aria-expanded', String(st.ouvert));
      if (st.ouvert) { dessiner(); placer(); }
    }
    document.addEventListener('keydown', (e) => { if (st.ouvert && e.key === 'Escape') { ouvrir(false); details.focus(); } });
    document.addEventListener('pointerdown', (e) => { if (st.ouvert && !panneau.contains(e.target) && !boite.contains(e.target)) ouvrir(false); });
    addEventListener('resize', placer);

    function dessiner() {
      const d = st.donnees || {};
      const tourne = enCours();
      boite.classList.toggle('tourne', tourne);
      bouton.disabled = tourne;
      bouton.setAttribute('aria-busy', String(tourne));
      const der = d.derniere;
      const soucis = der && der.bilan ? der.bilan.echec : 0;
      texte.textContent = tourne ? 'Synchro en cours…' : 'Synchroniser';
      quand.textContent = tourne ? 'patiente un peu' : der ? `${heure(der.fin)}${soucis ? ` · ${soucis} souci${soucis > 1 ? 's' : ''}` : ''}` : 'jamais lancée';
      quand.classList.toggle('souci', !tourne && soucis > 0);
      const titre = tourne ? 'Synchronisation en cours' : der ? `Tout synchroniser (dernière fois ${heure(der.fin)})` : 'Tout synchroniser';
      bouton.title = titre; bouton.setAttribute('aria-label', titre);
      if (!st.ouvert) return;
      // Pendant la synchro : l'avancement, élément par élément ; après : le dernier résultat.
      const elements = (tourne ? d.avancement : der && der.elements) || [];
      const noms = new Map((d.elements || []).map((x) => [x.id, x]));
      resume.textContent = tourne
        ? `Lancée ${heure(d.debut || new Date().toISOString())}. ${elements.filter((x) => x.statut !== 'en-cours').length} sur ${(d.elements || []).length} faits.`
        : der ? `Dernière synchro ${heure(der.fin)}, en ${der.duree_s} s : ${der.bilan.ok} fait${der.bilan.ok > 1 ? 's' : ''}, ${der.bilan.echec} en échec, ${der.bilan.ignore} ignoré${der.bilan.ignore > 1 ? 's' : ''}.` : 'Pas encore de synchro. Appuie sur « Synchroniser ».';
      // Après la synchro, ce qui compte d'abord : les échecs, puis ce qui est fait ; les éléments ignorés ferment la liste.
      const rang = { echec: 0, ok: 1, ignore: 2 };
      const lignes = tourne ? (d.elements || []).map((x) => elements.find((y) => y.id === x.id) || { id: x.id, nom: x.nom, statut: 'attente' }) : elements.map((x, i) => [x, i]).sort((a, b) => (rang[a[0].statut] ?? 1) - (rang[b[0].statut] ?? 1) || a[1] - b[1]).map(([x]) => x);
      liste.replaceChildren(...lignes.map((x) => {
        const [signe, mot] = MARQUES[x.statut] || ['·', 'à venir'];
        const info = noms.get(x.id);
        return h('li', { class: `synchro-element ${x.statut}`, title: info ? `${info.fait} (${info.cout})` : null },
          h('span', { class: 'synchro-etat', 'aria-hidden': 'true' }, signe),
          h('div', { class: 'synchro-corps' }, h('span', { class: 'synchro-nom' }, x.nom, h('span', { class: 'synchro-lecteur' }, ` : ${mot}`)), x.raison || x.detail ? h('span', { class: 'synchro-detail' }, x.raison || x.detail) : null));
      }));
      placer();
    }

    async function lire() {
      try { st.donnees = await appel(ADRESSE); } catch { /* l'interface s'arrête : le bouton garde son dernier état */ }
      dessiner();
      return st.donnees;
    }
    function suivre() {
      clearTimeout(st.attente);
      st.attente = setTimeout(async () => {
        const d = await lire();
        if (d && d.en_cours) return suivre();
        fini();
      }, 1500);
    }
    function fini() {
      const der = st.donnees && st.donnees.derniere;
      if (der && der.bilan) bulle(der.bilan.echec ? `Synchro faite, ${der.bilan.echec} élément${der.bilan.echec > 1 ? 's' : ''} en échec : ouvre le détail.` : 'Tout est synchronisé.', der.bilan.echec > 0);
      // Les chiffres du menu et l'accueil reprennent les données fraîches.
      rafraichir().catch(() => {});
      const page = ui.pages && ui.pages()[etat.onglet];
      if (page && ['aujourdhui', 'agenda', 'mails', 'alertes', 'outils', 'maj'].includes(etat.onglet)) Promise.resolve(page()).catch(() => {});
    }
    async function lancer() {
      // L'anti double-clic : le bouton est éteint pendant la synchro, et le serveur ne lance jamais deux synchros à la fois.
      if (enCours()) { ouvrir(true); return; }
      st.lancement = true; dessiner();
      try { st.donnees = await appel(ADRESSE, {}); } catch (e) { st.lancement = false; dessiner(); bulle(e.message, true); return; }
      st.lancement = false;
      ouvrir(true);
      dessiner();
      suivre();
    }

    // Au premier dessin du menu (la porte est ouverte) : l'heure de la dernière synchro, et le suivi d'une synchro lancée d'ailleurs.
    let premier = true;
    return { synchro: () => { if (premier) { premier = false; lire().then((d) => { if (d && d.en_cours) suivre(); }); } return boite; } };
  });
})();
