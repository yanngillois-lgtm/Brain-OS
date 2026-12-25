/* Brain OS — la cloche et la page Alertes. La cloche montre les alertes du moteur (rendez-vous, anniversaires, tâches,
   accords, sauvegardes…) : on l'ouvre, on marque lu, on va à l'élément concerné. La page Alertes règle chaque règle
   (allumée, canaux, niveau, délai) et les rappels de la personne. Rien ne part vers un tiers.
   Ce fichier se charge avant app.js, qui lui passe ses outils (h, appel, bulle…) au démarrage. */
(function () {
  'use strict';
  window.BrainModules = window.BrainModules || [];
  window.BrainModules.push(function (ui) {
    const { h, appel, bulle, entete, scene, etat, aller, icone, garde } = ui;
    const R = '/api/v1/alertes';
    const NIVEAUX = { info: 'Info', important: 'Important', urgent: 'Urgent' };
    const CANAUX = [['cloche', 'Cloche'], ['brief', 'Brief du matin'], ['telegram', 'Téléphone (Telegram)']];
    const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

    function quandLisible(iso) {
      const d = new Date(iso); const maintenant = new Date();
      const min = Math.round((maintenant - d) / 60000);
      if (min < 1) return 'à l\'instant';
      if (min < 60) return `il y a ${min} min`;
      const heure = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      if (d.toDateString() === maintenant.toDateString()) return `aujourd'hui à ${heure}`;
      const hier = new Date(maintenant); hier.setDate(hier.getDate() - 1);
      if (d.toDateString() === hier.toDateString()) return `hier à ${heure}`;
      return `${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} à ${heure}`;
    }

    /** Aller à l'élément d'une alerte : la page nommée si elle existe dans l'interface, sinon l'accueil. */
    function ouvrirLien(a, pages) { const p = a.lien && a.lien.page; aller(p && pages[p] ? p : 'aujourdhui'); }

    /**
     * Une alerte en ligne : son niveau, son titre, son texte, quand, et deux gestes (ouvrir, lu / non lu).
     * `apres(a)` est rappelé après un changement pour redessiner la liste qui la contient.
     */
    function ligneAlerte(a, { pages, apres, fermer }) {
      const marquer = async (lu) => {
        try { await appel(`${R}/lu`, { ids: [a.id], lu }); a.lu = lu; apres(a); } catch (e) { bulle(e.message, true); }
      };
      const ouvrir = async () => {
        if (!a.lu) { try { await appel(`${R}/lu`, { ids: [a.id], lu: true }); a.lu = true; } catch { /* on y va quand même */ } }
        if (fermer) fermer();
        ouvrirLien(a, pages);
      };
      return h('li', { class: `alerte niveau-${a.niveau}${a.lu ? ' lue' : ''}` },
        h('span', { class: 'alerte-point', title: NIVEAUX[a.niveau] || '', 'aria-hidden': 'true' }),
        h('button', { class: 'alerte-corps', type: 'button', onclick: ouvrir, title: 'Ouvrir l\'élément concerné' },
          h('span', { class: 'alerte-titre' }, a.niveau === 'urgent' ? h('span', { class: 'alerte-niveau' }, 'Urgent · ') : null, a.titre),
          a.texte ? h('span', { class: 'alerte-texte' }, a.texte) : null,
          h('span', { class: 'alerte-quand' }, quandLisible(a.cree), a.lu ? '' : ' · non lue')),
        h('button', { class: 'alerte-lu', type: 'button', title: a.lu ? 'Remettre en non lue' : 'Marquer comme lue', 'aria-label': a.lu ? `Remettre « ${a.titre} » en non lue` : `Marquer « ${a.titre} » comme lue`, onclick: () => marquer(!a.lu) }, a.lu ? '○' : '✓'));
    }

    // ---------- La cloche (en haut à droite) ----------
    /**
     * Rend { bouton, panneau, nonLues }. `hooks.ouvert(fermer)` / `hooks.ferme()` disent à app.js qu'un panneau est ouvert
     * (pour ne pas redessiner le haut sous les doigts).
     */
    function cloche(g, hooks, pages) {
      const info = (g && g.alertes) || { non_lues: 0, urgentes: 0, liste: [] };
      const liste = (info.liste || []).slice();
      let nonLues = info.non_lues || 0;
      const pastillesCoupees = g && g.pastilles && g.pastilles.actif === false;
      let filtre = garde.lire('cloche-filtre', 'non-lues');
      const nom = () => (nonLues ? `Alertes, ${nonLues} non lue${nonLues > 1 ? 's' : ''}` : 'Alertes');
      const bouton = h('button', { class: `haut-rond cloche-alertes${info.urgentes ? ' urgente' : ''}`, type: 'button', title: 'Alertes', 'aria-label': nom(), 'aria-expanded': 'false', 'aria-haspopup': 'true' }, icone('cloche'));
      const marque = () => {
        bouton.querySelectorAll('.pastille-n, .point').forEach((x) => x.remove());
        if (nonLues && !pastillesCoupees) bouton.append(h('span', { class: 'pastille-n', 'aria-hidden': 'true' }, nonLues > 99 ? '99+' : String(nonLues)));
        else if (nonLues) bouton.append(h('span', { class: 'point' }));
        bouton.setAttribute('aria-label', nom());
        if (!liste.some((a) => !a.lu && a.niveau === 'urgent')) bouton.classList.remove('urgente');
      };
      marque();
      const corps = h('div', { class: 'cloche-corps' });
      const panneau = h('div', { class: 'haut-panneau cloche-panneau', hidden: true, role: 'dialog', 'aria-label': 'Alertes' });
      const dessiner = () => {
        const vues = filtre === 'non-lues' ? liste.filter((a) => !a.lu) : liste;
        const onglet = (id, texte) => h('button', { type: 'button', class: 'cloche-filtre', 'aria-pressed': String(filtre === id), onclick: () => { filtre = id; garde.ecrire('cloche-filtre', id); dessiner(); } }, texte);
        corps.replaceChildren(
          h('div', { class: 'cloche-tete' }, h('h2', null, 'Alertes'),
            h('div', { class: 'cloche-filtres' }, onglet('non-lues', `Non lues${nonLues ? ` (${nonLues})` : ''}`), onglet('toutes', 'Toutes')),
            nonLues ? h('button', { type: 'button', class: 'lien-discret', onclick: toutLire }, 'Tout lire') : null),
          vues.length
            ? h('ul', { class: 'liste alertes-liste' }, vues.slice(0, 25).map((a) => ligneAlerte(a, { pages, fermer, apres: (x) => { nonLues = liste.filter((y) => !y.lu).length; if (x) Object.assign(liste.find((y) => y.id === x.id) || {}, x); marque(); dessiner(); } })))
            : h('p', { class: 'vide' }, filtre === 'non-lues' ? 'Rien de neuf. Tu es à jour.' : 'Aucune alerte pour l\'instant.'),
          h('div', { class: 'cloche-pied' }, h('button', { type: 'button', class: 'bouton', onclick: () => { fermer(); aller('alertes'); } }, 'Régler mes alertes')));
      };
      async function toutLire() {
        try { await appel(`${R}/lu`, { ids: 'tout' }); liste.forEach((a) => { a.lu = true; }); nonLues = 0; marque(); dessiner(); } catch (e) { bulle(e.message, true); }
      }
      panneau.append(corps);
      const dehors = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !panneau.contains(e.target) && !bouton.contains(e.target)) fermer(); };
      function fermer() {
        if (panneau.hidden) return;
        panneau.hidden = true; bouton.setAttribute('aria-expanded', 'false');
        document.removeEventListener('click', dehors, true); document.removeEventListener('keydown', dehors, true);
        if (hooks && hooks.ferme) hooks.ferme();
      }
      bouton.addEventListener('click', () => {
        if (!panneau.hidden) { fermer(); return; }
        dessiner();
        panneau.hidden = false; bouton.setAttribute('aria-expanded', 'true');
        if (hooks && hooks.ouvert) hooks.ouvert(fermer);
        document.addEventListener('click', dehors, true); document.addEventListener('keydown', dehors, true);
      });
      return { bouton, panneau };
    }

    // ---------- La page Alertes ----------
    async function pageAlertes(pages) {
      const [c, l] = await Promise.all([appel(`${R}/catalogue`), appel(`${R}?max=60`)]);
      const g = etat.general || {};
      const telegramRelie = Boolean(g.telegram && g.telegram.associe);
      const recharger = () => pageAlertes(pages);

      // Les dernières alertes.
      let filtre = 'toutes';
      const zoneListe = h('div');
      const dessinerListe = () => {
        const vues = filtre === 'non-lues' ? l.alertes.filter((a) => !a.lu) : l.alertes;
        const nl = l.alertes.filter((a) => !a.lu).length;
        zoneListe.replaceChildren(
          h('div', { class: 'cloche-filtres' },
            ['toutes', 'non-lues'].map((id) => h('button', { type: 'button', class: 'cloche-filtre', 'aria-pressed': String(filtre === id), onclick: () => { filtre = id; dessinerListe(); } }, id === 'toutes' ? 'Toutes' : `Non lues (${nl})`)),
            nl ? h('button', { type: 'button', class: 'lien-discret', onclick: async () => { try { await appel(`${R}/lu`, { ids: 'tout' }); l.alertes.forEach((a) => { a.lu = true; }); dessinerListe(); } catch (e) { bulle(e.message, true); } } }, 'Tout lire') : null),
          vues.length ? h('ul', { class: 'liste alertes-liste' }, vues.map((a) => ligneAlerte(a, { pages, apres: () => dessinerListe() }))) : h('p', { class: 'vide' }, 'Aucune alerte pour l\'instant. Dès qu\'un événement de ton Brain compte, il arrive ici.'));
      };
      dessinerListe();

      // Les règles, par groupe.
      const regler = async (r, changement, message) => {
        try { const n = await appel(`${R}/regler`, { id: r.id, ...changement }); Object.assign(r, n); bulle(message || 'C\'est enregistré.'); } catch (e) { bulle(e.message, true); }
      };
      const ligneRegle = (r) => {
        if (!r.dispo) {
          return h('li', { class: 'regle indisponible' }, h('div', { class: 'regle-tete' }, h('strong', null, r.titre), h('span', { class: 'etiquette' }, r.sensible ? 'verrouillée' : 'bientôt')), h('p', { class: 'petit' }, r.quoi));
        }
        const id = `regle-${r.id}`;
        const oui = h('input', { type: 'checkbox', role: 'switch', id, 'aria-label': `Activer : ${r.titre}` }); oui.checked = r.actif;
        const reglages = h('div', { class: 'regle-reglages', hidden: !r.actif });
        oui.addEventListener('change', async () => { await regler(r, { actif: oui.checked }, oui.checked ? `« ${r.titre} » activée.` : `« ${r.titre} » coupée.`); reglages.hidden = !r.actif; oui.checked = r.actif; });
        const cases = CANAUX.map(([cle, nom]) => {
          const x = h('input', { type: 'checkbox' }); x.checked = r.canaux.includes(cle);
          x.addEventListener('change', () => regler(r, { canaux: CANAUX.map(([k]) => k).filter((k, i) => cases[i].querySelector('input').checked) }));
          return h('label', { class: 'case' }, x, nom, cle === 'telegram' && !telegramRelie ? h('span', { class: 'petit' }, ' (pas relié)') : null);
        });
        const niveau = h('select', { class: 'champ', 'aria-label': `Niveau de « ${r.titre} »` }, Object.entries(NIVEAUX).map(([k, v]) => h('option', { value: k }, v)));
        niveau.value = r.niveau;
        niveau.addEventListener('change', () => regler(r, { niveau: niveau.value }));
        let valeur = null;
        if (r.valeur) {
          const champ = h('input', { type: 'number', class: 'champ', min: String(r.valeur.min), max: String(r.valeur.max), value: String(r.valeur.actuelle), 'aria-label': `${r.titre} : ${r.valeur.nom}` });
          champ.addEventListener('change', () => regler(r, { valeur: champ.value }));
          valeur = h('label', { class: 'case' }, champ, h('span', null, r.valeur.nom));
        }
        reglages.append(h('div', { class: 'regle-canaux' }, cases), h('div', { class: 'regle-niveau' }, niveau, valeur));
        return h('li', { class: 'regle' },
          h('div', { class: 'regle-tete' }, h('label', { class: 'case', for: id }, oui, h('strong', null, r.titre))),
          h('p', { class: 'petit' }, `Quand : ${r.quoi}.`), reglages);
      };
      const groupes = c.groupes.filter((x) => x.regles.length).map((gr) => h('details', { class: 'regles-groupe', open: gr.regles.some((r) => r.actif) ? '' : null },
        h('summary', null, gr.nom, h('span', { class: 'petit' }, ` · ${gr.regles.filter((r) => r.actif).length} sur ${gr.regles.length} activée${gr.regles.filter((r) => r.actif).length > 1 ? 's' : ''}`)),
        h('ul', { class: 'liste regles' }, gr.regles.map(ligneRegle))));

      // Les rappels de la personne.
      const texte = h('input', { class: 'champ', placeholder: 'Ex. Appeler le fournisseur de terreau', maxlength: '240', 'aria-label': 'Texte du rappel' });
      const type = h('select', { class: 'champ', 'aria-label': 'Quand' }, [['une-fois', 'Une fois'], ['chaque-jour', 'Chaque jour'], ['chaque-semaine', 'Chaque semaine'], ['chaque-mois', 'Chaque mois']].map(([v, t]) => h('option', { value: v }, t)));
      const demain = new Date(Date.now() + 86400000).toLocaleDateString('sv-SE');
      const date = h('input', { type: 'date', class: 'champ', value: demain, 'aria-label': 'Date' });
      const jour = h('select', { class: 'champ', 'aria-label': 'Jour de la semaine', hidden: true }, JOURS.map((j) => h('option', { value: j }, j)));
      const jourMois = h('input', { type: 'number', class: 'champ', min: '1', max: '28', value: '1', 'aria-label': 'Jour du mois', hidden: true });
      const heure = h('input', { type: 'time', class: 'champ', value: '09:00', 'aria-label': 'Heure' });
      const tel = h('input', { type: 'checkbox' });
      type.addEventListener('change', () => { date.hidden = type.value !== 'une-fois'; jour.hidden = type.value !== 'chaque-semaine'; jourMois.hidden = type.value !== 'chaque-mois'; });
      const ajouter = h('button', { class: 'bouton plein', type: 'button', onclick: async () => {
        const quand = type.value === 'une-fois' ? `${date.value} ${heure.value}` : type.value === 'chaque-jour' ? `chaque-jour ${heure.value}` : type.value === 'chaque-semaine' ? `chaque-semaine ${jour.value} ${heure.value}` : `chaque-mois ${jourMois.value} ${heure.value}`;
        try { await appel(`${R}/rappel`, { texte: texte.value, quand, canaux: tel.checked ? ['cloche', 'telegram'] : ['cloche'] }); bulle('Rappel ajouté.'); await recharger(); } catch (e) { bulle(e.message, true); }
      } }, 'Ajouter le rappel');
      const quandRappel = (q) => {
        const p = q.split(' ');
        if (/^\d{4}-/.test(q)) return `le ${p[0].split('-').reverse().join('/')} à ${p[1]}`;
        if (p[0] === 'chaque-jour') return `chaque jour à ${p[1]}`;
        if (p[0] === 'chaque-semaine') return `chaque ${p[1]} à ${p[2]}`;
        return `le ${p[1]} de chaque mois à ${p[2]}`;
      };
      const rappels = c.rappels.length
        ? h('ul', { class: 'liste' }, c.rappels.map((r) => h('li', { class: 'ligne' }, h('div', { class: 'corps' }, h('div', { class: 'titre' }, r.texte), h('div', { class: 'detail' }, `${quandRappel(r.quand)}${r.canaux.includes('telegram') ? ' · aussi sur le téléphone' : ''}`)),
          h('button', { class: 'bouton', type: 'button', onclick: async () => { try { await appel(`${R}/rappel/retirer`, { id: r.id }); bulle('Rappel retiré.'); await recharger(); } catch (e) { bulle(e.message, true); } } }, 'Retirer'))))
        : h('p', { class: 'petit' }, 'Aucun rappel pour l\'instant.');

      const [debut, fin] = c.heures_calmes || ['21:30', '07:00'];
      scene().replaceChildren(
        entete('Alertes', 'Ce que ton Brain surveille pour toi, et comment il te prévient'),
        h('section', { class: 'carte' }, h('h2', null, 'Dernières alertes'), zoneListe),
        h('section', { class: 'carte' }, h('h2', null, 'Tes rappels'),
          h('p', { class: 'petit' }, 'Un rappel à toi, une fois ou à intervalle régulier. Il arrive dans la cloche (et sur ton téléphone si tu le coches).'),
          rappels,
          h('div', { class: 'rappel-formulaire' }, texte, h('div', { class: 'formulaire' }, type, date, jour, jourMois, heure), h('label', { class: 'case' }, tel, 'Aussi sur le téléphone', telegramRelie ? null : h('span', { class: 'petit' }, ' (Telegram pas relié)')), ajouter)),
        h('section', { class: 'carte' }, h('h2', null, 'Les alertes'),
          h('p', { class: 'petit' }, `Chaque alerte se calcule toute seule, sans IA, toutes les 15 minutes et quand l'interface est ouverte. Une alerte donnée ne revient pas. Heures calmes : de ${debut} à ${fin}, rien ne part sur le téléphone (la cloche garde tout). Aucune alerte n'envoie quoi que ce soit à quelqu'un d'autre que toi.`),
          telegramRelie ? null : h('p', { class: 'petit' }, 'Le téléphone (Telegram) n\'est pas relié : ces alertes restent dans la cloche. ', h('button', { type: 'button', class: 'lien-discret', onclick: () => aller('reglages') }, 'Relier Telegram')),
          groupes));
    }

    const pages = {};
    pages.alertes = () => pageAlertes(ui.pages ? ui.pages() : pages);
    return { pages, cloche: (g, hooks) => cloche(g, hooks, ui.pages ? ui.pages() : pages) };
  });
})();
