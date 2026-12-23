// Brain OS — les réunions : reconnaître une visio et dire ce qui arrive dans la journée.
//
// Règles :
// - une visio se reconnaît par des règles simples, sans IA : le lien de conférence que Google donne, sinon un lien
//   d'un outil de visio connu (Meet, Zoom, Teams…) écrit dans le lieu ou la description ;
// - dans la description, seul un lien d'un outil connu compte : un lien vers un document ou un site n'est pas une visio ;
// - tout se lit dans la copie locale de l'agenda : aucun appel à Google ici.

/** Les outils de visio reconnus, par adresse. Le premier qui correspond donne le nom affiché. */
const OUTILS = [
  [/^meet\.google\.com$/, 'Google Meet'],
  [/(^|\.)zoom\.(us|com)$/, 'Zoom'],
  [/^teams\.(microsoft|live)\.com$/, 'Microsoft Teams'],
  [/(^|\.)webex\.com$/, 'Webex'],
  [/(^|\.)whereby\.com$/, 'Whereby'],
  [/^meet\.jit\.si$/, 'Jitsi'],
  [/(^|\.)gotomeeting\.com$|^meet\.goto\.com$/, 'GoTo Meeting'],
  [/(^|\.)livestorm\.co$/, 'Livestorm'],
  [/^facetime\.apple\.com$/, 'FaceTime'],
  [/(^|\.)skype\.com$/, 'Skype'],
];

/** Un lien https propre, ou null. */
function adresse(v) {
  const t = String(v || '').trim().replace(/&amp;/g, '&');
  if (!/^https:\/\/[^\s<>"']+$/.test(t) || t.length > 1000) return null;
  try { const u = new URL(t); return u.protocol === 'https:' ? u : null; } catch { return null; }
}

/** Le nom de l'outil de visio d'un lien, ou '' s'il n'est pas connu. */
export function outilVisio(lien) {
  const u = adresse(lien);
  if (!u) return '';
  const hote = u.hostname.toLowerCase();
  const trouve = OUTILS.find(([motif]) => motif.test(hote));
  return trouve ? trouve[1] : '';
}

/** Tous les liens https d'un texte (ou d'une description en HTML), dans l'ordre. */
export function liensDuTexte(texte) {
  const brut = String(texte || '').replace(/&amp;/g, '&').match(/https:\/\/[^\s<>"'`)\]]+/g) || [];
  return brut.map((l) => l.replace(/[.,;:!?»]+$/, '')).filter((l) => adresse(l));
}

/**
 * La visio d'un rendez-vous : { lien, outil } ou null.
 * Ordre : le lien de conférence déjà connu (Google Meet ou lien rangé dans le lieu), puis un lien d'outil connu
 * dans le lieu, puis dans la description.
 */
export function trouverVisio(e) {
  const deja = adresse(e && e.visio);
  if (deja) return { lien: deja.href, outil: outilVisio(deja.href) || (e.type === 'webinaire' ? 'Webinaire' : 'Visio') };
  for (const texte of [e && e.lieu, e && e.description]) {
    for (const l of liensDuTexte(texte)) {
      const outil = outilVisio(l);
      if (outil) return { lien: adresse(l).href, outil };
    }
  }
  return null;
}

const NB_NOMS = 4;
/** Les participants d'un rendez-vous, pour l'affichage : quelques noms (ou adresses) et le nombre en tout. */
export function participants(e) {
  const invites = Array.isArray(e && e.invites) ? e.invites : [];
  const presents = invites.filter((i) => i.reponse !== 'declined');
  return { noms: presents.slice(0, NB_NOMS).map((i) => String(i.nom || i.email || '').slice(0, 120)).filter(Boolean), total: presents.length, refus: invites.length - presents.length };
}

/**
 * Les réunions qui restent dans la journée : celles de l'agenda Google relié (pas les copies des cockpits d'entreprise),
 * à heure fixe, pas refusées, pas encore finies.
 * Chacune porte ses minutes avant le début (négatives si elle a commencé), « en_cours », sa visio et ses participants.
 */
export function prochainesReunions(liste, { maintenant = new Date(), max = 4 } = {}) {
  const t = maintenant.getTime();
  const fin = new Date(maintenant); fin.setHours(24, 0, 0, 0);
  return (liste || [])
    .filter((e) => !e.cockpit && !e.journee && e.reponse !== 'declined' && new Date(e.fin).getTime() > t && new Date(e.debut).getTime() < fin.getTime())
    .sort((a, b) => new Date(a.debut) - new Date(b.debut))
    .slice(0, max)
    .map((e) => {
      const avant = Math.round((new Date(e.debut).getTime() - t) / 60000);
      return {
        id: e.id, compte: e.compte, titre: e.titre, debut: e.debut, fin: e.fin, lieu: e.lieu || '', calendrier_nom: e.calendrier_nom || '',
        minutes_avant: avant, en_cours: avant <= 0, visio: trouverVisio(e), participants: participants(e), lien: e.lien || '',
      };
    });
}

/** Une description lisible : sans balises HTML ni entités, espaces resserrés, coupée à `n` caractères. */
export function texteSimple(v, n = 1200) {
  return String(v || '')
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li)>/gi, '\n').replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, '\'')
    .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim().slice(0, n);
}

export const FILTRES_REUNIONS = ['toutes', 'visio', 'sur-place'];
export const STATUTS_RDV = ['prevu', 'fait', 'annule', 'absent'];
export const FILTRES_STATUT = ['tous', 'a-renseigner', ...STATUTS_RDV];
/** La clé d'un rendez-vous dans le suivi : le compte Google et l'identifiant de l'occurrence. */
export const cleRdv = (e) => `${e.compte}|${e.id}`;

/**
 * L'espace Réunions : les rendez-vous de l'agenda Google relié, à venir (du plus proche au plus lointain) ou passés
 * (du plus récent au plus ancien). Ni les journées entières, ni les rendez-vous refusés, ni les copies des cockpits.
 * `filtre` : toutes, visio (une visio reconnue) ou sur-place (sans visio).
 * `suivis` : les lignes du tableau « rendez-vous » (statut, contact, notes…), rattachées par leur clé. Une réunion passée
 * suivie qui a quitté la copie locale de l'agenda (plus de 30 jours) reste dans les passées grâce à ce qu'on a noté.
 * `statut` : tous, a-renseigner (passée et encore « prévue »), prevu, fait, annule, absent.
 * `recherche` : dans le titre, le lieu, les invités, le contact lié, les notes et le résultat.
 */
export function listerReunions(liste, { quand = 'avenir', filtre = 'toutes', statut = 'tous', recherche = '', suivis = [], maintenant = new Date(), max = 300 } = {}) {
  const t = maintenant.getTime();
  const parCle = new Map((suivis || []).filter((x) => x && x.cle).map((x) => [x.cle, x]));
  const reunions = (liste || []).filter((e) => !e.cockpit && !e.journee && e.reponse !== 'declined');
  const vues = new Set(reunions.map(cleRdv));
  // Les réunions suivies qui ne sont plus dans la copie de l'agenda : on garde ce qui a été noté.
  const anciennes = [...parCle.values()].filter((x) => !vues.has(x.cle) && x.fin && new Date(x.fin).getTime() <= t)
    .map((x) => ({ id: String(x.cle).split('|').slice(1).join('|'), compte: String(x.cle).split('|')[0], titre: x.titre || '(sans titre)', debut: x.debut, fin: x.fin, archive: true }));
  const passees = [...reunions.filter((e) => new Date(e.fin).getTime() <= t), ...anciennes];
  const avenir = reunions.filter((e) => new Date(e.fin).getTime() > t);
  const passe = quand === 'passees';
  const cote = passe ? passees.sort((a, b) => new Date(b.debut) - new Date(a.debut)) : avenir.sort((a, b) => new Date(a.debut) - new Date(b.debut));
  const mots = String(recherche || '').toLowerCase().trim().split(/\s+/).filter(Boolean).slice(0, 8);
  const enrichies = cote.map((e) => {
    const suivi = parCle.get(cleRdv(e)) || null;
    const st = suivi && STATUTS_RDV.includes(suivi.statut) ? suivi.statut : 'prevu';
    return { e, suivi, statut: st, a_renseigner: passe && st === 'prevu', visio: e.archive ? null : trouverVisio(e) };
  });
  const trouve = ({ e, suivi }) => {
    if (!mots.length) return true;
    const foin = [e.titre, e.lieu, ...(e.invites || []).flatMap((i) => [i.nom, i.email]), suivi && suivi.contact_nom, suivi && suivi.contact_email, suivi && suivi.notes, suivi && suivi.resultat].join(' ').toLowerCase();
    return mots.every((m) => foin.includes(m));
  };
  const cherchees = enrichies.filter(trouve);
  const f = FILTRES_REUNIONS.includes(filtre) ? filtre : 'toutes';
  const s = FILTRES_STATUT.includes(statut) ? statut : 'tous';
  const okFiltre = (x) => (f === 'visio' ? x.visio : f === 'sur-place' ? !x.visio : true);
  const okStatut = (x) => (s === 'tous' ? true : s === 'a-renseigner' ? x.a_renseigner : x.statut === s);
  const compte_filtre = Object.fromEntries(FILTRES_REUNIONS.map((v) => [v, cherchees.filter(okStatut).filter((x) => (v === 'visio' ? x.visio : v === 'sur-place' ? !x.visio : true)).length]));
  const compte_statut = Object.fromEntries(FILTRES_STATUT.map((v) => [v, cherchees.filter(okFiltre).filter((x) => (v === 'tous' ? true : v === 'a-renseigner' ? x.a_renseigner : x.statut === v)).length]));
  const garde = cherchees.filter(okFiltre).filter(okStatut).slice(0, max);
  return {
    reunions: garde.map(({ e, visio, suivi, statut: st, a_renseigner }) => ({
      cle: cleRdv(e), id: e.id, compte: e.compte, titre: e.titre, debut: e.debut, fin: e.fin, lieu: e.lieu || '', calendrier_nom: e.calendrier_nom || '', couleur: e.couleur || '',
      visio, participants: participants(e), invites: (e.invites || []).slice(0, 100).map((i) => ({ nom: i.nom || '', email: i.email || '', reponse: i.reponse || '' })),
      organisateur: e.organisateur || '', moi_organisateur: Boolean(e.moi_organisateur), description: texteSimple(e.description), lien: /^https:\/\//.test(e.lien || '') ? e.lien : '',
      recurrent: Boolean(e.recurrent), archive: Boolean(e.archive),
      statut: st, a_renseigner,
      suivi: suivi ? { contact_id: suivi.contact_id || '', contact_nom: suivi.contact_nom || '', contact_email: suivi.contact_email || '', notes: suivi.notes || '', resultat: suivi.resultat || '', etape: suivi.etape || null, maj: suivi.maj || '' } : null,
    })),
    compte: { avenir: avenir.length, passees: passees.length, a_renseigner: passees.filter((e) => { const x = parCle.get(cleRdv(e)); return !x || !STATUTS_RDV.includes(x.statut) || x.statut === 'prevu'; }).length },
    compte_filtre,
    compte_statut,
  };
}
