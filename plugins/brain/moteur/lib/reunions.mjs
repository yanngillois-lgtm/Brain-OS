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
