// Brain OS — pack Webinaire : la page publique. Elle affiche l'inscription, la salle d'attente, la salle ou le replay.
// Tout le texte venu du serveur est posé avec textContent : rien de ce qu'écrit un participant n'est interprété.
(() => {
  'use strict';
  const page = document.getElementById('page');
  const h = (balise, attributs = {}, ...enfants) => {
    const e = document.createElement(balise);
    for (const [k, v] of Object.entries(attributs)) {
      if (v === false || v === null || v === undefined) continue;
      if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
    }
    for (const x of enfants.flat()) if (x !== null && x !== undefined && x !== false) e.append(x.nodeType ? x : document.createTextNode(String(x)));
    return e;
  };
  const poser = (...n) => { page.replaceChildren(...n); };
  const morceaux = location.pathname.split('/').filter(Boolean); // w / <slug> / [salle|desinscription]
  const slug = morceaux[0] === 'w' ? morceaux[1] : ''; const vue = morceaux[2] || '';
  const CLE = `wbn-${slug}`;
  const memoire = { lire() { try { return localStorage.getItem(CLE) || ''; } catch { return ''; } }, ecrire(v) { try { localStorage.setItem(CLE, v); } catch { /* navigation privée */ } }, oublier() { try { localStorage.removeItem(CLE); } catch { /* rien */ } } };
  // Le lien personnel porte le jeton après le « # » : il n'est jamais envoyé dans l'adresse, seulement dans un en-tête.
  let jeton = /^[\w-]{20,80}$/.test(location.hash.slice(1)) ? location.hash.slice(1) : memoire.lire();
  if (location.hash.length > 1 && jeton) { memoire.ecrire(jeton); history.replaceState(null, '', location.pathname); }

  async function appel(chemin, corps) {
    const r = await fetch(`/api/w/${slug}${chemin}`, { method: corps ? 'POST' : 'GET', headers: { ...(corps ? { 'content-type': 'application/json' } : {}), ...(jeton ? { 'x-jeton': jeton } : {}) }, body: corps ? JSON.stringify(corps) : undefined });
    let d = {}; try { d = await r.json(); } catch { /* réponse vide */ }
    if (!r.ok) { const e = new Error(d.erreur || 'Le serveur ne répond pas. Réessaie.'); e.statut = r.status; throw e; }
    return d;
  }
  function couleurs(c = {}) { for (const k of ['debut', 'milieu', 'fin']) if (/^#[0-9a-f]{6}$/i.test(c[k] || '')) document.documentElement.style.setProperty(`--${k}`, c[k]); }
  const dateLongue = (iso) => new Date(iso).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const heure = (iso) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  // ---------- Inscription ----------
  async function inscription() {
    let w; try { w = (await appel('')).webinaire; } catch (e) { return poser(h('p', { class: 'attente' }, e.message)); }
    document.title = w.titre; couleurs(w.couleurs);
    const prenom = h('input', { name: 'prenom', autocomplete: 'given-name', required: true, maxLength: 60 });
    const nom = h('input', { name: 'nom', autocomplete: 'family-name', maxLength: 80 });
    const email = h('input', { name: 'email', type: 'email', autocomplete: 'email', required: true, maxLength: 254 });
    const tel = h('input', { name: 'telephone', type: 'tel', autocomplete: 'tel', maxLength: 30 });
    const piege = h('input', { name: 'site', tabIndex: -1, autocomplete: 'off' });
    const accord = h('input', { type: 'checkbox', required: true });
    const seance = w.mode === 'automatise' ? h('select', { name: 'seance' }, w.seances.map((s) => h('option', { value: s }, dateLongue(s)))) : null;
    const erreur = h('p', { class: 'erreur', role: 'alert' }); const bouton = h('button', { type: 'submit' }, 'Je réserve ma place');
    const formulaire = h('form', { class: 'carte', onsubmit: async (ev) => {
      ev.preventDefault(); erreur.textContent = ''; bouton.disabled = true;
      try {
        const source = new URLSearchParams(location.search).get('source') || '';
        const r = await appel('/inscription', { prenom: prenom.value, nom: nom.value, email: email.value, telephone: tel.value, accord: accord.checked, seance: seance ? seance.value : '', source, site: piege.value });
        if (!r.jeton) throw new Error('Inscription refusée.');
        jeton = r.jeton; memoire.ecrire(jeton); location.href = `/w/${slug}/salle`;
      } catch (e) { erreur.textContent = e.message; bouton.disabled = false; }
    } },
      h('h2', {}, 'Réserve ta place'),
      h('label', {}, 'Prénom', prenom), h('label', {}, 'Nom (facultatif)', nom), h('label', {}, 'Adresse mail', email),
      w.demander_telephone ? h('label', {}, 'Téléphone (facultatif)', tel) : null,
      seance ? h('label', {}, 'Ta séance', seance) : null,
      h('label', { class: 'piege', 'aria-hidden': 'true' }, 'Ne remplis pas ce champ', piege),
      h('label', { class: 'case' }, accord, h('span', {}, `J'accepte de recevoir les informations de ce webinaire${w.animateur ? ` de la part de ${w.animateur}` : ''}. Je peux me désinscrire à tout moment.`)),
      bouton, erreur);
    const quand = w.mode === 'direct' ? [dateLongue(w.debut), `${w.duree_min} min`] : [w.seances.length ? `Prochaine séance : ${dateLongue(w.seances[0])}` : 'Séances à venir', `${w.duree_min} min`];
    poser(h('div', { class: 'inscription' },
      h('div', { class: 'texte' },
        h('span', { class: `etiquette${w.phase === 'direct' ? ' direct' : ''}` }, w.phase === 'direct' ? 'En direct maintenant' : 'Webinaire gratuit'),
        h('h1', {}, w.titre), w.sous_titre ? h('p', { class: 'sous' }, w.sous_titre) : null,
        h('div', { class: 'quand' }, quand.map((q) => h('span', {}, q)), w.animateur ? h('span', {}, `Avec ${w.animateur}`) : null),
        w.description ? h('p', {}, w.description) : null,
        memoire.lire() ? h('p', {}, h('a', { href: `/w/${slug}/salle` }, 'Déjà inscrit ? Entrer dans la salle')) : null),
      formulaire));
  }

  // ---------- Salle ----------
  const salle = { dernier: 0, phase: '', video: '', vus: new Set(), noeuds: null, minuteur: null, sondage: '' };
  function compteARebours(debut) {
    const cases = ['Jours', 'Heures', 'Min', 'Sec'].map((n) => { const b = h('b', {}, '0'); return { b, e: h('div', {}, b, h('span', {}, n)) }; });
    const maj = () => { let s = Math.max(0, Math.floor((new Date(debut).getTime() - Date.now()) / 1000)); const v = [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60]; cases.forEach((c, i) => { c.b.textContent = String(v[i]).padStart(2, '0'); }); };
    maj(); const t = setInterval(() => { if (!document.body.contains(cases[0].e)) return clearInterval(t); maj(); }, 1000);
    return h('div', { class: 'compte' }, cases.map((c) => c.e));
  }
  function lecteur(v) {
    const p = new URLSearchParams({ autoplay: '1', playsinline: '1', rel: '0', modestbranding: '1' });
    const auto = v.mode === 'automatise' && !v.replay;
    if (auto) { p.set('start', String(v.position)); p.set('controls', '0'); p.set('disablekb', '1'); }
    const cadre = h('iframe', { src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.video)}?${p}`, title: v.titre, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullscreen: true, referrerPolicy: 'strict-origin-when-cross-origin' });
    // En séance automatisée, un voile empêche d'avancer dans la vidéo : tout le monde voit le même moment.
    return h('div', { class: 'video' }, cadre, auto ? h('div', { class: 'voile', 'aria-hidden': 'true' }) : null);
  }
  function dessinerSondage(zone, sd) {
    if (!sd) { zone.hidden = true; zone.replaceChildren(); return; }
    zone.hidden = false;
    const corps = sd.resultats
      ? sd.choix.map((c, k) => { const part = sd.total ? Math.round((sd.resultats[k] / sd.total) * 100) : 0; const i = h('i'); i.style.width = `${part}%`; return h('div', { class: `barre${sd.mon_vote === k ? ' moi' : ''}` }, i, h('span', {}, c), h('span', {}, `${part} %`)); })
      : sd.choix.map((c, k) => h('button', { class: 'simple', type: 'button', onclick: async () => { try { await appel('/vote', { sondage: sd.id, choix: k }); tour(); } catch { /* sondage fermé entre-temps */ } } }, c));
    zone.replaceChildren(h('h2', {}, sd.question), h('div', { class: 'choix' }, corps), h('p', { class: 'petit' }, sd.ouvert ? (sd.resultats ? `${sd.total} réponse${sd.total > 1 ? 's' : ''}` : 'Choisis ta réponse') : 'Sondage terminé'));
  }
  function monter(v) {
    const fil = h('div', { class: 'fil', role: 'log', 'aria-label': 'Messages du chat' });
    const champ = h('input', { maxLength: 400, placeholder: 'Écris ton message…', 'aria-label': 'Ton message' });
    const erreur = h('p', { class: 'erreur petit', role: 'alert' });
    const ecrire = h('form', { class: 'ecrire', onsubmit: async (ev) => { ev.preventDefault(); const t = champ.value.trim(); if (!t) return; erreur.textContent = ''; try { await appel('/message', { texte: t }); champ.value = ''; tour(); } catch (e) { erreur.textContent = e.message; } } }, champ, h('button', { type: 'submit' }, 'Envoyer'));
    const n = { titre: h('h1', {}, v.titre), etiquette: h('span', { class: 'etiquette' }), presents: h('span', { class: 'petit' }), video: h('div'), offre: h('div', { class: 'carte offre', hidden: true }), epingle: h('p', { class: 'epingle', hidden: true }), sondage: h('div', { class: 'carte sondage', hidden: true }), fil, ecrire, erreur,
      chat: h('aside', { class: 'carte chat' }, h('h2', {}, 'Chat'), fil, erreur, ecrire) };
    poser(h('div', { class: 'salle-haut' }, n.titre, h('div', {}, n.presents, ' ', n.etiquette)), h('div', { class: 'salle' }, h('div', { class: 'scene' }, n.video, n.offre, n.epingle, n.sondage), n.chat));
    return n;
  }
  function afficher(v) {
    document.title = v.titre; couleurs(v.couleurs);
    if (v.phase === 'avant') {
      if (salle.phase !== 'avant') { salle.noeuds = null; poser(h('div', { class: 'salle-attente' }, h('span', { class: 'etiquette' }, 'Salle d\'attente'), h('h1', {}, v.titre), h('p', { class: 'sous' }, v.debut ? `${v.moi.prenom}, ta place est réservée. Ça commence ${dateLongue(v.debut)}.` : `${v.moi.prenom}, ta place est réservée.`), v.debut ? compteARebours(v.debut) : null, h('p', { class: 'petit' }, 'Garde cette page ouverte : la salle s\'ouvrira toute seule.'), v.epingle ? h('p', { class: 'epingle' }, v.epingle) : null)); }
      salle.phase = 'avant'; return;
    }
    if (v.phase === 'termine' && !v.replay) {
      if (salle.phase !== 'fin') poser(h('div', { class: 'fin carte' }, h('h1', {}, 'Merci d\'avoir été là'), h('p', { class: 'sous' }, `« ${v.titre} » est terminé.`), v.offre ? null : h('p', { class: 'petit' }, 'Tu peux fermer cette page.')));
      salle.phase = 'fin'; return;
    }
    const etat = v.replay ? 'replay' : 'direct';
    if (!salle.noeuds || salle.phase !== etat) { salle.noeuds = monter(v); salle.video = ''; salle.vus.clear(); salle.dernier = 0; salle.phase = etat; if (etat === 'replay') return tour(); }
    const n = salle.noeuds;
    n.etiquette.textContent = v.replay ? 'Replay' : 'En direct'; n.etiquette.className = `etiquette${v.replay ? '' : ' direct'}`;
    n.presents.textContent = v.presents ? `${v.presents} en ligne` : '';
    if (v.video && v.video !== salle.video) { salle.video = v.video; n.video.replaceChildren(lecteur(v)); }
    if (v.offre) { n.offre.hidden = false; n.offre.replaceChildren(h('div', {}, h('h2', {}, v.offre.titre || 'L\'offre du webinaire'), v.offre.texte ? h('p', {}, v.offre.texte) : null), h('button', { type: 'button', onclick: async () => { try { const r = await appel('/clic', {}); if (/^https:\/\//.test(r.url)) window.open(r.url, '_blank', 'noopener'); } catch { /* offre refermée */ } } }, v.offre.bouton)); } else n.offre.hidden = true;
    n.epingle.hidden = !v.epingle; n.epingle.textContent = v.epingle;
    const cle = JSON.stringify(v.sondage); if (cle !== salle.sondage) { salle.sondage = cle; dessinerSondage(n.sondage, v.sondage); }
    n.ecrire.hidden = !v.chat || v.replay;
    const enBas = n.fil.scrollHeight - n.fil.scrollTop - n.fil.clientHeight < 60;
    for (const m of v.messages) { if (salle.vus.has(m.id)) continue; salle.vus.add(m.id); salle.dernier = Math.max(salle.dernier, m.id); n.fil.append(h('p', { class: m.animateur ? 'animateur' : '', 'data-id': m.id }, h('b', {}, m.de), m.texte, ' ', h('span', { class: 'petit' }, heure(m.heure)))); }
    for (const id of v.masques) { const e = n.fil.querySelector(`[data-id="${Number(id)}"]`); if (e) e.remove(); }
    if (enBas) n.fil.scrollTop = n.fil.scrollHeight;
  }
  async function tour() {
    clearTimeout(salle.minuteur);
    try { afficher(await appel(`/salle?depuis=${salle.dernier}`)); }
    catch (e) { if (e.statut === 401) { memoire.oublier(); location.href = `/w/${slug}`; return; } if (e.statut === 404) return poser(h('p', { class: 'attente' }, e.message)); }
    // Un passage toutes les 4 secondes environ, décalé d'une personne à l'autre ; plus lent quand l'onglet est caché.
    salle.minuteur = setTimeout(tour, (document.hidden ? 12000 : 3500) + Math.random() * 1000);
  }

  // ---------- Désinscription ----------
  function desinscription() {
    const zone = h('div', { class: 'fin carte' }, h('h1', {}, 'Ne plus recevoir les mails'), h('p', { class: 'sous' }, 'Confirme, et tu ne recevras plus aucun mail de ce webinaire.'));
    const bouton = h('button', { type: 'button', onclick: async () => { bouton.disabled = true; try { await appel('/desinscription', {}); zone.replaceChildren(h('h1', {}, 'C\'est noté'), h('p', { class: 'sous' }, 'Tu ne recevras plus de mail de ce webinaire.')); } catch (e) { zone.append(h('p', { class: 'erreur' }, e.message)); } } }, 'Me désinscrire');
    zone.append(bouton); poser(zone);
  }

  if (!slug) poser(h('p', { class: 'attente' }, 'Ouvre le lien du webinaire que tu as reçu.'));
  else if (vue === 'desinscription') { if (jeton) desinscription(); else poser(h('p', { class: 'attente' }, 'Ce lien de désinscription n\'est plus valable.')); }
  else if (vue === 'salle') { if (jeton) tour(); else location.replace(`/w/${slug}`); }
  else inscription();
})();
