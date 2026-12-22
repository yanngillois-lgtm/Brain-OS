/* Brain OS — l'univers Planning : l'espace Réunions. Les rendez-vous de l'agenda Google relié, à venir et passés,
   avec la visio reconnue (Meet, Zoom, Teams…) et un bouton pour la rejoindre. Lecture seule : rien ne change dans Google.
   Ce fichier se charge avant app.js, qui lui passe ses outils (h, appel, bulle…) au démarrage. */
(function () {
  'use strict';
  window.BrainModules = window.BrainModules || [];
  window.BrainModules.push(function (ui) {
    const { h, appel, bulle, entete, scene, etat, aller, icone } = ui;
    const R = '/api/v1/reunions';
    const poser = (...enfants) => scene().replaceChildren(...enfants.flat().filter((x) => x !== null && x !== undefined && x !== false));
    const heure = (iso) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    const jourIso = (d) => d.toLocaleDateString('sv-SE');
    const lienSur = (url) => (/^https:\/\//.test(String(url || '')) ? url : null);
    const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const duree = (a, b) => { const m = Math.round((new Date(b) - new Date(a)) / 60000); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`; };
    const REPONSES = { accepted: 'vient', declined: 'ne vient pas', tentative: 'peut-être', needsAction: 'pas répondu' };
    const FILTRES = [['toutes', 'Toutes'], ['visio', 'En visio'], ['sur-place', 'Sur place']];

    function jourTitre(iso) {
      const j = jourIso(new Date(iso));
      const auj = new Date(); const dem = new Date(); dem.setDate(dem.getDate() + 1); const hier = new Date(); hier.setDate(hier.getDate() - 1);
      if (j === jourIso(auj)) return 'Aujourd\'hui';
      if (j === jourIso(dem)) return 'Demain';
      if (j === jourIso(hier)) return 'Hier';
      return majuscule(new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }));
    }
    function decompte(r) {
      const m = Math.round((new Date(r.debut) - Date.now()) / 60000);
      if (new Date(r.fin) <= new Date()) return '';
      if (m <= 0) return 'En cours';
      if (m < 60) return `Dans ${m} min`;
      if (m < 24 * 60) return `Dans ${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`;
      return '';
    }

    function ligne(r, passee) {
      const p = r.participants || { noms: [], total: 0 };
      const autres = p.total - p.noms.length;
      const avec = p.total ? `Avec ${p.noms.join(', ')}${autres > 0 ? ` et ${autres} autre${autres > 1 ? 's' : ''}` : ''}` : 'Sans invité';
      const visio = r.visio && lienSur(r.visio.lien) ? r.visio : null;
      const bientot = passee ? '' : decompte(r);
      const details = r.description || (r.invites || []).length || (r.organisateur && !r.moi_organisateur) ? h('details', { class: 'reunion-details' },
        h('summary', null, 'Détails'),
        r.organisateur && !r.moi_organisateur ? h('p', { class: 'petit' }, `Organisée par ${r.organisateur}`) : null,
        (r.invites || []).length ? h('ul', { class: 'reunion-invites' }, r.invites.map((i) => h('li', null, h('span', null, i.nom || i.email), i.nom ? h('span', { class: 'petit' }, ` ${i.email}`) : null, i.reponse ? h('span', { class: `etiquette${i.reponse === 'declined' ? ' retard' : ''}` }, REPONSES[i.reponse] || i.reponse) : null))) : null,
        r.description ? h('p', { class: 'reunion-description' }, r.description) : null) : null;
      return h('li', { class: `reunion-ligne${passee ? ' passee' : ''}${bientot ? ' proche' : ''}` },
        h('div', { class: 'reunion-quand' }, h('strong', null, heure(r.debut)), h('span', { class: 'petit' }, `→ ${heure(r.fin)}`), bientot ? h('span', { class: 'reunion-decompte' }, bientot) : null),
        h('div', { class: 'corps' },
          h('div', { class: 'titre' }, r.titre, r.recurrent ? h('span', { class: 'etiquette' }, 'Récurrente') : null),
          h('div', { class: 'detail' }, [visio ? visio.outil : '', !visio && r.lieu ? r.lieu : '', !visio && !r.lieu ? 'Sans lieu' : '', duree(r.debut, r.fin), r.calendrier_nom].filter(Boolean).join(' · ')),
          h('div', { class: 'detail' }, avec),
          details),
        h('div', { class: 'reunion-actions' },
          visio && !passee ? h('a', { class: 'bouton plein rejoindre', href: visio.lien, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Rejoindre « ${r.titre} » sur ${visio.outil} (s'ouvre dans un nouvel onglet)` }, icone('visio'), 'Rejoindre') : null,
          lienSur(r.lien) ? h('a', { class: 'relire', href: r.lien, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Ouvrir « ${r.titre} » dans Google Agenda (nouvel onglet)` }, 'Ouvrir dans Google') : null));
    }

    let minuteur = null;
    async function page() {
      etat.reunions = etat.reunions || { quand: 'avenir', filtre: 'toutes', q: '' };
      const st = etat.reunions;
      const q = new URLSearchParams({ quand: st.quand, filtre: st.filtre, q: st.q });
      const d = await appel(`${R}?${q}`);
      if (etat.onglet !== 'reunions') return;
      const recharger = () => page().catch((e) => bulle(e.message, true));
      const quand = h('div', { class: 'sous-onglets', role: 'group', 'aria-label': 'Quelles réunions' },
        [['avenir', `À venir (${d.compte.avenir})`], ['passees', `Passées (${d.compte.passees})`]].map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(st.quand === v), onclick: () => { st.quand = v; recharger(); } }, n)));
      const filtres = h('div', { class: 'puces', role: 'group', 'aria-label': 'Filtrer' },
        FILTRES.map(([v, n]) => h('button', { class: 'puce', type: 'button', 'aria-pressed': String(st.filtre === v), onclick: () => { st.filtre = v; recharger(); } }, n, h('span', { class: 'compte' }, String(d.compte_filtre[v] || 0)))));
      const champ = h('input', { type: 'search', class: 'champ', placeholder: 'Chercher un titre, un lieu, une personne', 'aria-label': 'Chercher une réunion', value: st.q });
      let attente = null;
      champ.addEventListener('input', () => { clearTimeout(attente); attente = setTimeout(() => { st.q = champ.value.trim(); recharger().then(() => { const c = scene().querySelector('input[type="search"]'); if (c) { c.focus(); c.setSelectionRange(c.value.length, c.value.length); } }); }, 300); });
      const passee = st.quand === 'passees';
      // Les réunions groupées par jour.
      const jours = [];
      for (const r of d.reunions) { const j = jourIso(new Date(r.debut)); const g = jours[jours.length - 1]; if (g && g.j === j) g.liste.push(r); else jours.push({ j, titre: jourTitre(r.debut), liste: [r] }); }
      const vide = !d.relie
        ? h('div', { class: 'pile' }, h('p', { class: 'vide' }, 'Relie ton agenda Google pour voir tes réunions ici.'), h('button', { class: 'bouton', type: 'button', onclick: () => aller('agenda') }, 'Relier mon agenda'))
        : h('p', { class: 'vide' }, st.q || st.filtre !== 'toutes' ? 'Aucune réunion ne correspond.' : passee ? 'Aucune réunion ces 30 derniers jours.' : 'Aucune réunion prévue dans les 90 prochains jours.');
      poser(
        entete('Réunions', passee ? 'Les 30 derniers jours, de ton agenda Google.' : 'Les 90 prochains jours, de ton agenda Google.', h('button', { class: 'bouton', type: 'button', onclick: () => aller('agenda') }, icone('agenda'), 'Agenda')),
        h('div', { class: 'reunions-outils' }, quand, filtres, champ),
        jours.length ? jours.map((g) => h('section', { class: 'carte reunions-jour-groupe', 'aria-label': g.titre },
          h('h2', null, g.titre, h('span', { class: 'petit' }, ` · ${g.liste.length} réunion${g.liste.length > 1 ? 's' : ''}`)),
          h('ul', { class: 'liste' }, g.liste.map((r) => ligne(r, passee))))) : h('section', { class: 'carte' }, vide),
        d.derniere ? h('p', { class: 'petit synchro' }, `Copie de l'agenda du ${new Date(d.derniere).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}. Elle se met à jour toute seule toutes les 10 minutes.`) : null);
      // Le décompte « Dans 12 min » reste juste tant que la page est ouverte.
      clearInterval(minuteur);
      minuteur = setInterval(() => { if (etat.onglet !== 'reunions') { clearInterval(minuteur); return; } if (document.visibilityState === 'visible' && document.activeElement && document.activeElement.type !== 'search' && !scene().querySelector('details[open]')) recharger(); }, 60000);
    }

    return { pages: { reunions: page } };
  });
})();
