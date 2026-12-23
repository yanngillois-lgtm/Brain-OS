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
    const STATUTS = [['prevu', 'Prévu'], ['fait', 'Fait'], ['annule', 'Annulé'], ['absent', 'Absent']];
    const FILTRES_STATUT = [['tous', 'Tous'], ['a-renseigner', 'À renseigner'], ...STATUTS];
    const nomStatut = (v) => (STATUTS.find((x) => x[0] === v) || ['', v])[1];
    const dateCourte = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
    const demainIso = () => { const d = new Date(); d.setDate(d.getDate() + 1); return jourIso(d); };

    // La fiche de suivi d'une réunion : statut, contact lié, notes, résultat, prochaine étape. Tout reste dans le Brain.
    function ficheSuivi(r, recharger) {
      const s = r.suivi || {};
      const rdv = { cle: r.cle, titre: r.titre, debut: r.debut, fin: r.fin };
      let statut = r.statut || 'prevu';
      const boutonsStatut = STATUTS.map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(statut === v), onclick: (ev) => { statut = v; for (const b of ev.currentTarget.parentNode.children) b.setAttribute('aria-pressed', String(b === ev.currentTarget)); } }, n));
      const id = (x) => `suivi-${x}-${r.cle.replace(/[^a-z0-9]/gi, '').slice(-24)}`;
      const choixContact = h('select', { class: 'champ', id: id('contact') }, h('option', { value: '' }, s.contact_nom ? 'Aucun contact' : 'Choisir un contact…'));
      if (s.contact_id) { const o = h('option', { value: s.contact_id }, `${s.contact_nom}${s.contact_email ? ` · ${s.contact_email}` : ''}`); o.selected = true; choixContact.append(o); }
      let charges = false;
      const chargerContacts = async (q = '') => {
        const invites = (r.invites || []).map((i) => i.email).filter(Boolean).join(',');
        const d = await appel(`${R}/contacts?${new URLSearchParams({ invites, q })}`);
        const garde = choixContact.value;
        choixContact.replaceChildren(h('option', { value: '' }, 'Aucun contact'));
        const invitesG = d.contacts.filter((c) => c.invite); const autres = d.contacts.filter((c) => !c.invite);
        const opt = (c) => { const o = h('option', { value: c.id }, `${c.nom}${c.email && c.email !== c.nom ? ` · ${c.email}` : ''}${c.societe ? ` (${c.societe})` : ''}`); if (c.id === garde) o.selected = true; return o; };
        if (invitesG.length) choixContact.append(h('optgroup', { label: 'Invités à cette réunion' }, invitesG.map(opt)));
        if (autres.length) choixContact.append(h('optgroup', { label: q ? 'Contacts trouvés' : 'Autres contacts' }, autres.map(opt)));
        if (garde && ![...choixContact.options].some((o) => o.value === garde) && s.contact_id === garde) { const o = h('option', { value: garde }, s.contact_nom); o.selected = true; choixContact.append(o); }
        charges = true;
      };
      choixContact.addEventListener('focus', () => { if (!charges) chargerContacts().catch((e) => bulle(e.message, true)); });
      const chercheContact = h('input', { type: 'search', class: 'champ', placeholder: 'Chercher un contact', 'aria-label': 'Chercher un contact à lier' });
      let attente = null;
      chercheContact.addEventListener('input', () => { clearTimeout(attente); attente = setTimeout(() => chargerContacts(chercheContact.value.trim()).catch((e) => bulle(e.message, true)), 300); });
      const notes = h('textarea', { class: 'champ', id: id('notes'), rows: '4', maxlength: '4000', placeholder: 'Ce qui s\'est dit, ce qui compte.' }); notes.value = s.notes || '';
      const resultat = h('input', { type: 'text', class: 'champ', id: id('resultat'), maxlength: '1000', placeholder: 'Par exemple : devis accepté, à rappeler en mars…', value: s.resultat || '' });
      const enregistrer = h('button', { class: 'bouton plein', type: 'button' }, 'Enregistrer');
      enregistrer.addEventListener('click', async () => {
        enregistrer.disabled = true;
        try {
          await appel(`${R}/suivi`, { ...rdv, statut, contact: choixContact.value, notes: notes.value, resultat: resultat.value });
          etat.reunions.ouvert = r.cle; bulle('Suivi enregistré.'); await recharger();
        } catch (e) { bulle(e.message, true); enregistrer.disabled = false; }
      });
      // La prochaine étape : une tâche ou une relance préparée (jamais envoyée toute seule).
      const typeEtape = h('select', { class: 'champ', 'aria-label': 'Type de prochaine étape' }, h('option', { value: 'tache' }, 'Une tâche'), h('option', { value: 'relance' }, 'Une relance'));
      const titreEtape = h('input', { type: 'text', class: 'champ', maxlength: '120', placeholder: 'Par exemple : envoyer le devis', 'aria-label': 'Prochaine étape' });
      const echeance = h('input', { type: 'date', class: 'champ', 'aria-label': 'Pour quand', value: demainIso() });
      const creer = h('button', { class: 'bouton', type: 'button' }, 'Ajouter');
      creer.addEventListener('click', async () => {
        if (!titreEtape.value.trim()) { bulle('Dis en quelques mots ce qu\'il faut faire.', true); titreEtape.focus(); return; }
        creer.disabled = true;
        try {
          const x = await appel(`${R}/etape`, { ...rdv, type: typeEtape.value, etape: titreEtape.value, echeance: echeance.value });
          etat.reunions.ouvert = r.cle; bulle(x.etape.type === 'tache' ? 'Tâche ajoutée à tes tâches.' : 'Relance préparée : elle t\'attend dans tes relances.'); await recharger();
        } catch (e) { bulle(e.message, true); creer.disabled = false; }
      });
      const e = s.etape;
      return h('details', { class: 'reunion-suivi', open: etat.reunions.ouvert === r.cle ? '' : null, 'data-cle': r.cle },
        h('summary', null, 'Suivi'),
        h('div', { class: 'suivi-corps' },
          h('div', { class: 'suivi-champ' }, h('span', { class: 'suivi-nom', id: id('statut') }, 'Statut'), h('div', { class: 'sous-onglets', role: 'group', 'aria-labelledby': id('statut') }, boutonsStatut)),
          h('div', { class: 'suivi-champ' }, h('label', { class: 'suivi-nom', for: id('contact') }, 'Contact lié'), h('div', { class: 'suivi-ligne' }, choixContact, chercheContact)),
          h('div', { class: 'suivi-champ' }, h('label', { class: 'suivi-nom', for: id('notes') }, 'Notes'), notes),
          h('div', { class: 'suivi-champ' }, h('label', { class: 'suivi-nom', for: id('resultat') }, 'Résultat'), resultat),
          h('div', { class: 'bas' }, enregistrer, h('span', { class: 'petit' }, statut === 'annule' || r.statut === 'annule' ? '« Annulé » ici ne retire rien de ton agenda Google.' : 'Tout reste dans ton Brain : rien ne change dans Google, rien n\'est envoyé.')),
          h('div', { class: 'suivi-champ' }, h('span', { class: 'suivi-nom' }, 'Prochaine étape'),
            e && e.titre ? h('p', { class: 'suivi-etape' }, `${e.type === 'tache' ? 'Tâche' : 'Relance'} : « ${e.titre} »${e.echeance ? ` pour le ${dateCourte(e.echeance)}` : ''}`, ' · ', h('button', { class: 'relire', type: 'button', onclick: () => aller(e.type === 'tache' ? 'taches' : 'aujourdhui') }, e.type === 'tache' ? 'Voir mes tâches' : 'Voir mes relances')) : null,
            h('div', { class: 'suivi-ligne' }, typeEtape, titreEtape, echeance, creer))));
    }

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

    function ligne(r, passee, recharger) {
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
          h('div', { class: 'titre' }, r.titre, r.recurrent ? h('span', { class: 'etiquette' }, 'Récurrente') : null,
            r.a_renseigner ? h('span', { class: 'etiquette retard' }, 'À renseigner') : r.statut && r.statut !== 'prevu' ? h('span', { class: `etiquette statut-${r.statut}` }, nomStatut(r.statut)) : null),
          h('div', { class: 'detail' }, r.archive ? 'Plus dans la copie de l\'agenda (plus de 30 jours) · gardée par ton suivi' : [visio ? visio.outil : '', !visio && r.lieu ? r.lieu : '', !visio && !r.lieu ? 'Sans lieu' : '', duree(r.debut, r.fin), r.calendrier_nom].filter(Boolean).join(' · ')),
          r.archive ? null : h('div', { class: 'detail' }, avec),
          r.suivi && (r.suivi.contact_nom || r.suivi.resultat) ? h('div', { class: 'detail suivi-resume' }, [r.suivi.contact_nom ? `Contact : ${r.suivi.contact_nom}` : '', r.suivi.resultat ? `Résultat : ${r.suivi.resultat}` : ''].filter(Boolean).join(' · ')) : null,
          details),
        h('div', { class: 'reunion-actions' },
          visio && !passee ? h('a', { class: 'bouton plein rejoindre', href: visio.lien, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Rejoindre « ${r.titre} » sur ${visio.outil} (s'ouvre dans un nouvel onglet)` }, icone('visio'), 'Rejoindre') : null,
          lienSur(r.lien) ? h('a', { class: 'relire', href: r.lien, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Ouvrir « ${r.titre} » dans Google Agenda (nouvel onglet)` }, 'Ouvrir dans Google') : null),
        r.cle ? ficheSuivi(r, recharger) : null);
    }

    let minuteur = null;
    async function page() {
      etat.reunions = etat.reunions || { quand: 'avenir', filtre: 'toutes', statut: 'tous', q: '', ouvert: '' };
      const st = etat.reunions;
      const q = new URLSearchParams({ quand: st.quand, filtre: st.filtre, statut: st.statut, q: st.q });
      const d = await appel(`${R}?${q}`);
      if (etat.onglet !== 'reunions') return;
      const recharger = () => page().catch((e) => bulle(e.message, true));
      const passee = st.quand === 'passees';
      const quand = h('div', { class: 'sous-onglets', role: 'group', 'aria-label': 'Quelles réunions' },
        [['avenir', `À venir (${d.compte.avenir})`], ['passees', `Passées (${d.compte.passees})${d.compte.a_renseigner ? ` · ${d.compte.a_renseigner} à renseigner` : ''}`]].map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(st.quand === v), onclick: () => { st.quand = v; st.statut = 'tous'; recharger(); } }, n)));
      const filtres = h('div', { class: 'puces', role: 'group', 'aria-label': 'Filtrer' },
        FILTRES.map(([v, n]) => h('button', { class: 'puce', type: 'button', 'aria-pressed': String(st.filtre === v), onclick: () => { st.filtre = v; recharger(); } }, n, h('span', { class: 'compte' }, String(d.compte_filtre[v] || 0)))));
      const filtresStatut = h('div', { class: 'puces', role: 'group', 'aria-label': 'Filtrer par statut' },
        FILTRES_STATUT.filter(([v]) => passee || !['a-renseigner', 'fait', 'absent'].includes(v)).map(([v, n]) => h('button', { class: 'puce', type: 'button', 'aria-pressed': String(st.statut === v), onclick: () => { st.statut = v; recharger(); } }, n, h('span', { class: 'compte' }, String(d.compte_statut[v] || 0)))));
      const champ = h('input', { type: 'search', class: 'champ', placeholder: 'Chercher un titre, un lieu, une personne, une note', 'aria-label': 'Chercher une réunion', value: st.q });
      let attente = null;
      champ.addEventListener('input', () => { clearTimeout(attente); attente = setTimeout(() => { st.q = champ.value.trim(); recharger().then(() => { const c = scene().querySelector('input[type="search"]'); if (c) { c.focus(); c.setSelectionRange(c.value.length, c.value.length); } }); }, 300); });
      // Les réunions groupées par jour.
      const jours = [];
      for (const r of d.reunions) { const j = jourIso(new Date(r.debut)); const g = jours[jours.length - 1]; if (g && g.j === j) g.liste.push(r); else jours.push({ j, titre: jourTitre(r.debut), liste: [r] }); }
      const vide = !d.relie
        ? h('div', { class: 'pile' }, h('p', { class: 'vide' }, 'Relie ton agenda Google pour voir tes réunions ici.'), h('button', { class: 'bouton', type: 'button', onclick: () => aller('agenda') }, 'Relier mon agenda'))
        : h('p', { class: 'vide' }, st.q || st.filtre !== 'toutes' ? 'Aucune réunion ne correspond.' : passee ? 'Aucune réunion ces 30 derniers jours.' : 'Aucune réunion prévue dans les 90 prochains jours.');
      poser(
        entete('Réunions', passee ? 'Les 30 derniers jours, de ton agenda Google.' : 'Les 90 prochains jours, de ton agenda Google.', h('button', { class: 'bouton', type: 'button', onclick: () => aller('agenda') }, icone('agenda'), 'Agenda')),
        h('div', { class: 'reunions-outils' }, quand, filtres, filtresStatut, champ),
        jours.length ? jours.map((g) => h('section', { class: 'carte reunions-jour-groupe', 'aria-label': g.titre },
          h('h2', null, g.titre, h('span', { class: 'petit' }, ` · ${g.liste.length} réunion${g.liste.length > 1 ? 's' : ''}`)),
          h('ul', { class: 'liste' }, g.liste.map((r) => ligne(r, passee, recharger))))) : h('section', { class: 'carte' }, vide),
        d.derniere ? h('p', { class: 'petit synchro' }, `Copie de l'agenda du ${new Date(d.derniere).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}. Elle se met à jour toute seule toutes les 10 minutes.`) : null);
      // Le décompte « Dans 12 min » reste juste tant que la page est ouverte.
      clearInterval(minuteur);
      minuteur = setInterval(() => { if (etat.onglet !== 'reunions') { clearInterval(minuteur); return; } if (document.visibilityState === 'visible' && document.activeElement && document.activeElement.type !== 'search' && !scene().querySelector('details[open]')) recharger(); }, 60000);
    }

    return { pages: { reunions: page } };
  });
})();
