/* Brain OS — l'univers Planning : la vue Anniversaires. Les anniversaires que Google Agenda montre (tes contacts Google),
   triés par prochaine date, avec l'âge quand tu as noté l'année de naissance. Lecture seule côté Google.
   Ce fichier se charge avant app.js, qui lui passe ses outils (h, appel, bulle…) au démarrage. */
(function () {
  'use strict';
  window.BrainModules = window.BrainModules || [];
  window.BrainModules.push(function (ui) {
    const { h, appel, bulle, entete, scene, etat, aller, icone } = ui;
    const R = '/api/v1/anniversaires';
    const poser = (...enfants) => scene().replaceChildren(...enfants.flat().filter((x) => x !== null && x !== undefined && x !== false));
    const jourLocal = (iso) => new Date(`${iso}T12:00:00`);
    const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const quand = (a) => (a.jours === 0 ? 'Aujourd\'hui' : a.jours === 1 ? 'Demain' : `Dans ${a.jours} jours`);
    const GROUPES = [[0, 0, 'Aujourd\'hui'], [1, 6, 'Cette semaine'], [7, 30, 'Ce mois-ci'], [31, 400, 'Plus tard']];

    // Noter l'année de naissance : un petit champ dans un repli, pour afficher l'âge. Rien ne part vers Google.
    function annee(a, recharger) {
      const id = `annee-${a.cle.replace(/[^a-z0-9]/gi, '').slice(-24)}`;
      const champ = h('input', { type: 'number', class: 'champ', id, inputmode: 'numeric', min: '1900', max: String(new Date().getFullYear()), placeholder: 'Ex. 1985', value: a.annee ? String(a.annee) : '' });
      const ok = h('button', { class: 'bouton', type: 'button' }, 'Enregistrer');
      const garder = async () => {
        ok.disabled = true;
        try { await appel(`${R}/annee`, { cle: a.cle, nom: a.nom, annee: champ.value.trim() }); etat.anniversaires.ouvert = a.cle; bulle(champ.value.trim() ? 'Année notée.' : 'Année effacée.'); await recharger(); } catch (e) { bulle(e.message, true); ok.disabled = false; }
      };
      ok.addEventListener('click', garder);
      champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') garder(); });
      return h('details', { class: 'anniv-annee', open: etat.anniversaires.ouvert === a.cle ? '' : null },
        h('summary', null, a.annee ? `Année de naissance : ${a.annee}` : 'Noter l\'année de naissance'),
        h('div', { class: 'anniv-annee-corps' }, h('label', { for: id }, 'Année de naissance'), champ, ok,
          h('p', { class: 'petit' }, 'Google Agenda ne donne pas l\'année : tu la notes ici, elle reste dans ton Brain. Laisse vide pour l\'effacer.')));
    }

    function ligne(a, recharger) {
      const d = jourLocal(a.date);
      const proche = a.jours <= 6;
      return h('li', { class: `anniv-ligne${a.jours === 0 ? ' aujourdhui' : proche ? ' proche' : ''}` },
        h('div', { class: 'anniv-date', 'aria-hidden': 'true' }, h('strong', null, String(d.getDate())), h('span', null, d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', ''))),
        h('div', { class: 'corps' },
          h('div', { class: 'titre' }, a.nom, a.type !== 'birthday' ? h('span', { class: 'etiquette' }, a.type_nom) : null),
          h('div', { class: 'detail' }, [majuscule(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })), a.age !== null ? `${a.age} an${a.age > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ')),
          a.type === 'birthday' ? annee(a, recharger) : null),
        h('span', { class: 'anniv-quand' }, quand(a)));
    }

    async function page() {
      etat.anniversaires = etat.anniversaires || { q: '', ouvert: '' };
      const st = etat.anniversaires;
      const d = await appel(`${R}?${new URLSearchParams({ q: st.q })}`);
      if (etat.onglet !== 'anniversaires') return;
      const recharger = () => page().catch((e) => bulle(e.message, true));
      const champ = h('input', { type: 'search', class: 'champ', placeholder: 'Chercher une personne', 'aria-label': 'Chercher un anniversaire', value: st.q });
      let attente = null;
      champ.addEventListener('input', () => { clearTimeout(attente); attente = setTimeout(() => { st.q = champ.value.trim(); recharger().then(() => { const c = scene().querySelector('input[type="search"]'); if (c) { c.focus(); c.setSelectionRange(c.value.length, c.value.length); } }); }, 300); });
      const resume = h('div', { class: 'puces anniv-resume', role: 'list', 'aria-label': 'En résumé' },
        [['Aujourd\'hui', d.compte.aujourdhui], ['7 jours', d.compte.semaine], ['30 jours', d.compte.mois], ['En tout', d.compte.total]].map(([n, v]) => h('span', { class: 'puce', role: 'listitem' }, n, h('span', { class: 'compte' }, String(v)))));
      const groupes = GROUPES.map(([a, b, titre]) => ({ titre, liste: d.anniversaires.filter((x) => x.jours >= a && x.jours <= b) })).filter((g) => g.liste.length);
      const vide = !d.relie
        ? h('div', { class: 'pile' }, h('p', { class: 'vide' }, 'Relie ton agenda Google pour voir les anniversaires de tes contacts ici.'), h('button', { class: 'bouton', type: 'button', onclick: () => aller('agenda') }, 'Relier mon agenda'))
        : h('p', { class: 'vide' }, st.q ? 'Personne ne correspond.' : d.releve_le ? 'Aucun anniversaire dans ton agenda Google. Ajoute une date d\'anniversaire à tes contacts Google : elle apparaîtra ici.' : 'Les anniversaires arrivent à la prochaine mise à jour de l\'agenda (toutes les 10 minutes).');
      poser(
        entete('Anniversaires', 'Les 12 prochains mois, de ton agenda Google.', h('button', { class: 'bouton', type: 'button', onclick: () => aller('agenda') }, icone('agenda'), 'Agenda')),
        h('div', { class: 'reunions-outils' }, resume, champ),
        groupes.length ? groupes.map((g) => h('section', { class: 'carte anniv-groupe', 'aria-label': g.titre },
          h('h2', null, g.titre, h('span', { class: 'petit' }, ` · ${g.liste.length}`)),
          h('ul', { class: 'liste' }, g.liste.map((a) => ligne(a, recharger))))) : h('section', { class: 'carte' }, vide),
        d.releve_le ? h('p', { class: 'petit synchro' }, `Copie du ${new Date(d.releve_le).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}, relue une fois par jour. Lecture seule : rien ne change dans Google.`) : null);
    }

    return { pages: { anniversaires: page } };
  });
})();
