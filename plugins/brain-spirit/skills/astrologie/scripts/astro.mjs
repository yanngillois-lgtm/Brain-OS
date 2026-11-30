#!/usr/bin/env node
// Brain OS — calculs astrologiques à partir de positions astronomiques réelles (Astronomy Engine, MIT).
// Zodiaque tropical, positions géocentriques apparentes, maisons en signes entiers à partir de l'Ascendant.
// Ce script calcule ; il n'interprète rien.
//
//   node astro.mjs natal --date 1990-05-17 --heure 14:30 --fuseau Europe/Paris --lat 48.8566 --lon 2.3522 [--lieu "Paris"] [--sortie theme.json]
//   node astro.mjs revolution --natal theme.json --annee 2027 [--lat … --lon … --fuseau … --lieu "…"]
//   node astro.mjs transits --natal theme.json --mois 2027-03
import fs from 'node:fs';
import * as A from './vendor/astronomy.mjs';

const SIGNES = ['Bélier', 'Taureau', 'Gémeaux', 'Cancer', 'Lion', 'Vierge', 'Balance', 'Scorpion', 'Sagittaire', 'Capricorne', 'Verseau', 'Poissons'];
const CORPS = [
  ['Soleil', 'Sun'], ['Lune', 'Moon'], ['Mercure', 'Mercury'], ['Vénus', 'Venus'], ['Mars', 'Mars'],
  ['Jupiter', 'Jupiter'], ['Saturne', 'Saturn'], ['Uranus', 'Uranus'], ['Neptune', 'Neptune'], ['Pluton', 'Pluto'],
];
const ASPECTS = [['conjonction', 0], ['sextile', 60], ['carré', 90], ['trigone', 120], ['opposition', 180]];
const RAD = Math.PI / 180;
const tour = (x) => ((x % 360) + 360) % 360;
const ecart = (a, b) => { const d = Math.abs(tour(a) - tour(b)); return d > 180 ? 360 - d : d; };
const arrondi = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

function arreter(message) { process.stderr.write(`Erreur : ${message}\n`); process.exit(1); }

function lireArgs(argv) {
  const opt = {}; const pos = [];
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) { const k = argv[i].slice(2); const v = argv[i + 1]; if (v === undefined || v.startsWith('--')) opt[k] = true; else { opt[k] = v; i += 1; } } else pos.push(argv[i]);
  }
  return { pos, opt };
}

// Heure locale d'un fuseau (nom IANA, par exemple Europe/Paris) → instant UTC, heure d'été d'époque comprise.
function decalageMs(instant, fuseau) {
  let f;
  try { f = new Intl.DateTimeFormat('en-US', { timeZone: fuseau, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }); } catch { arreter(`Fuseau horaire inconnu : ${fuseau}. Utilise un nom comme Europe/Paris ou America/Montreal.`); }
  const p = Object.fromEntries(f.formatToParts(instant).map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(instant.getTime() / 1000) * 1000;
}
function versUTC(date, heure, fuseau) {
  const md = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || ''); if (!md) arreter('La date doit être écrite AAAA-MM-JJ.');
  const mh = /^(\d{1,2}):(\d{2})$/.exec(heure || '12:00'); if (!mh) arreter('L\'heure doit être écrite HH:MM.');
  const local = Date.UTC(Number(md[1]), Number(md[2]) - 1, Number(md[3]), Number(mh[1]), Number(mh[2]));
  let utc = local - decalageMs(new Date(local), fuseau);
  utc = local - decalageMs(new Date(utc), fuseau);
  return new Date(utc);
}

function longitude(corps, instant) {
  if (corps === 'Sun') return A.SunPosition(instant).elon;
  if (corps === 'Moon') return A.EclipticGeoMoon(instant).lon;
  return A.Ecliptic(A.GeoVector(corps, instant, true)).elon;
}
function position(lon) {
  const l = tour(lon); const s = Math.floor(l / 30); const d = l - s * 30;
  const deg = Math.floor(d); const min = Math.floor((d - deg) * 60);
  return { longitude: arrondi(l, 4), signe: SIGNES[s], degre: arrondi(d, 2), lisible: `${deg}°${String(min).padStart(2, '0')}' ${SIGNES[s]}` };
}
function retrograde(corps, instant) {
  if (corps === 'Sun' || corps === 'Moon') return false;
  const avant = longitude(corps, new Date(instant.getTime() - 43200000));
  const apres = longitude(corps, new Date(instant.getTime() + 43200000));
  let d = apres - avant; if (d > 180) d -= 360; if (d < -180) d += 360;
  return d < 0;
}
// Nœud nord moyen de la Lune (formule de Meeus).
function noeudNord(instant) {
  const T = (instant.getTime() / 86400000 + 2440587.5 - 2451545.0) / 36525;
  return tour(125.04452 - 1934.136261 * T + 0.0020708 * T * T);
}
function angles(instant, lat, lon) {
  const temps = A.MakeTime(instant);
  const eps = A.e_tilt(temps).tobl * RAD;
  const ramc = tour(A.SiderealTime(instant) * 15 + lon) * RAD;
  const phi = lat * RAD;
  const mc = tour(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps)) / RAD);
  const asc = tour(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps))) / RAD);
  return { asc, mc };
}
function ciel(instant) {
  const corps = {};
  for (const [nom, cle] of CORPS) corps[nom] = { ...position(longitude(cle, instant)), retrograde: retrograde(cle, instant) };
  corps['Nœud nord'] = { ...position(noeudNord(instant)), retrograde: true, moyen: true };
  return corps;
}
function aspectsEntre(a, b, orbe, memeCarte) {
  const liste = [];
  const na = Object.keys(a); const nb = Object.keys(b);
  for (let i = 0; i < na.length; i += 1) {
    for (let j = memeCarte ? i + 1 : 0; j < nb.length; j += 1) {
      const e = ecart(a[na[i]].longitude, b[nb[j]].longitude);
      for (const [nom, angle] of ASPECTS) {
        const o = Math.abs(e - angle);
        const limite = typeof orbe === 'function' ? orbe(na[i], nb[j]) : orbe;
        if (o <= limite) liste.push({ entre: na[i], et: nb[j], aspect: nom, orbe: arrondi(o) });
      }
    }
  }
  return liste.sort((x, y) => x.orbe - y.orbe);
}
const orbeNatal = (x, y) => (['Soleil', 'Lune'].includes(x) || ['Soleil', 'Lune'].includes(y) ? 8 : 6);

function carte({ instant, lat, lon, heureConnue }) {
  const corps = ciel(instant);
  const resultat = { instant_utc: instant.toISOString(), corps };
  if (heureConnue && Number.isFinite(lat) && Number.isFinite(lon)) {
    const { asc, mc } = angles(instant, lat, lon);
    resultat.ascendant = position(asc);
    resultat.milieu_du_ciel = position(mc);
    const signeAsc = Math.floor(asc / 30);
    resultat.maisons = { systeme: 'signes entiers', signes: Array.from({ length: 12 }, (_, i) => ({ maison: i + 1, signe: SIGNES[(signeAsc + i) % 12] })) };
    for (const c of Object.values(corps)) c.maison = ((Math.floor(c.longitude / 30) - signeAsc + 12) % 12) + 1;
  } else {
    resultat.avertissements = ['Heure de naissance inconnue : pas d\'Ascendant ni de maisons, et la position de la Lune peut varier de plusieurs degrés (calcul fait pour midi).'];
  }
  const points = { ...corps };
  if (resultat.ascendant) { points.Ascendant = resultat.ascendant; points['Milieu du ciel'] = resultat.milieu_du_ciel; }
  resultat.aspects = aspectsEntre(points, points, orbeNatal, true);
  return resultat;
}

function natal(opt) {
  if (!opt.date) arreter('Il manque --date AAAA-MM-JJ.');
  if (!opt.fuseau) arreter('Il manque --fuseau (par exemple Europe/Paris).');
  const heureConnue = typeof opt.heure === 'string';
  const lat = Number(opt.lat); const lon = Number(opt.lon);
  if (heureConnue && (!Number.isFinite(lat) || !Number.isFinite(lon))) arreter('Avec une heure de naissance, il faut --lat et --lon (en degrés décimaux, l\'est et le nord en positif).');
  const instant = versUTC(opt.date, heureConnue ? opt.heure : '12:00', opt.fuseau);
  return {
    type: 'theme-natal',
    naissance: { date: opt.date, heure: heureConnue ? opt.heure : null, fuseau: opt.fuseau, lieu: typeof opt.lieu === 'string' ? opt.lieu : null, lat: Number.isFinite(lat) ? lat : null, lon: Number.isFinite(lon) ? lon : null },
    methode: 'Zodiaque tropical, positions géocentriques apparentes (Astronomy Engine), maisons en signes entiers, nœud nord moyen.',
    ...carte({ instant, lat, lon, heureConnue }),
  };
}

function lireNatal(chemin) {
  if (typeof chemin !== 'string') arreter('Il manque --natal <fichier du thème natal>.');
  let t; try { t = JSON.parse(fs.readFileSync(chemin, 'utf8')); } catch (e) { arreter(`Impossible de lire le thème natal : ${e.message}`); }
  if (t.type !== 'theme-natal' || !t.corps) arreter('Ce fichier n\'est pas un thème natal calculé par ce script.');
  return t;
}
function pointsNatals(t) {
  const p = { ...t.corps };
  if (t.ascendant) { p.Ascendant = t.ascendant; p['Milieu du ciel'] = t.milieu_du_ciel; }
  return p;
}

function revolution(opt) {
  const t = lireNatal(opt.natal);
  const annee = Number(opt.annee); if (!Number.isInteger(annee)) arreter('Il manque --annee, par exemple 2027.');
  const [, mois, jour] = t.naissance.date.split('-').map(Number);
  const depart = new Date(Date.UTC(annee, mois - 1, jour) - 3 * 86400000);
  const retour = A.SearchSunLongitude(t.corps.Soleil.longitude, depart, 8);
  if (!retour) arreter('Le retour du Soleil n\'a pas été trouvé pour cette année.');
  const instant = retour.date;
  const lat = Number.isFinite(Number(opt.lat)) ? Number(opt.lat) : t.naissance.lat;
  const lon = Number.isFinite(Number(opt.lon)) ? Number(opt.lon) : t.naissance.lon;
  const heureConnue = Boolean(t.naissance.heure) && Number.isFinite(lat) && Number.isFinite(lon);
  const c = carte({ instant, lat, lon, heureConnue });
  return {
    type: 'revolution-solaire', annee,
    lieu: { nom: typeof opt.lieu === 'string' ? opt.lieu : t.naissance.lieu, lat, lon },
    methode: 'Instant exact où le Soleil revient à sa longitude de naissance.',
    ...c,
    aspects_au_natal: aspectsEntre(c.corps, pointsNatals(t), 3, false),
    ...(t.naissance.heure ? {} : { avertissements: ['Heure de naissance inconnue : l\'instant du retour solaire est approximatif (à quelques heures près), sans Ascendant ni maisons.'] }),
  };
}

function transits(opt) {
  const t = lireNatal(opt.natal);
  const m = /^(\d{4})-(\d{2})$/.exec(opt.mois || ''); if (!m) arreter('Il manque --mois AAAA-MM.');
  const annee = Number(m[1]); const mois = Number(m[2]);
  const nbJours = new Date(Date.UTC(annee, mois, 0)).getUTCDate();
  const natals = pointsNatals(t);
  const lents = ['Soleil', 'Mercure', 'Vénus', 'Mars', 'Jupiter', 'Saturne', 'Uranus', 'Neptune', 'Pluton'];
  const suivis = new Map(); const changements = []; const stations = [];
  let veille = null;
  for (let j = 0; j <= nbJours; j += 1) {
    // j = 0 : la veille du mois, pour repérer les changements dès le 1er.
    const instant = new Date(Date.UTC(annee, mois - 1, j, 12));
    const jour = instant.toISOString().slice(0, 10);
    const c = ciel(instant);
    if (veille && j >= 1) {
      for (const nom of lents) {
        if (c[nom].signe !== veille[nom].signe) changements.push({ date: jour, corps: nom, entre_en: c[nom].signe });
        if (c[nom].retrograde !== veille[nom].retrograde) stations.push({ date: jour, corps: nom, devient: c[nom].retrograde ? 'rétrograde' : 'direct' });
      }
    }
    veille = c;
    if (j === 0) continue;
    for (const nom of lents) {
      for (const [np, p] of Object.entries(natals)) {
        const e = ecart(c[nom].longitude, p.longitude);
        for (const [aspect, angle] of ASPECTS) {
          const o = Math.abs(e - angle);
          if (o > 1.5) continue;
          const cle = `${nom}|${aspect}|${np}`;
          const s = suivis.get(cle) || { transit: nom, aspect, natal: np, du: jour, au: jour, plus_exact: jour, orbe_min: o };
          s.au = jour; if (o < s.orbe_min) { s.orbe_min = o; s.plus_exact = jour; }
          suivis.set(cle, s);
        }
      }
    }
  }
  const lunaisons = [];
  let q = A.SearchMoonQuarter(new Date(Date.UTC(annee, mois - 1, 1) - 86400000));
  const fin = Date.UTC(annee, mois, 1);
  for (let i = 0; i < 8 && q.time.date.getTime() < fin; i += 1) {
    if (q.time.date.getTime() >= Date.UTC(annee, mois - 1, 1) && (q.quarter === 0 || q.quarter === 2)) {
      lunaisons.push({ date_utc: q.time.date.toISOString().slice(0, 16) + 'Z', phase: q.quarter === 0 ? 'nouvelle lune' : 'pleine lune', lune: position(longitude('Moon', q.time.date)).lisible });
    }
    q = A.NextMoonQuarter(q);
  }
  const ordre = ['Pluton', 'Neptune', 'Uranus', 'Saturne', 'Jupiter', 'Mars', 'Vénus', 'Mercure', 'Soleil'];
  return {
    type: 'transits', mois: opt.mois,
    methode: 'Positions calculées chaque jour à 12 h UTC ; un transit est retenu à moins de 1,5° de l\'aspect exact. Les planètes lentes sont listées en premier.',
    transits: [...suivis.values()].map((s) => ({ ...s, orbe_min: arrondi(s.orbe_min) })).sort((x, y) => ordre.indexOf(x.transit) - ordre.indexOf(y.transit) || x.plus_exact.localeCompare(y.plus_exact)),
    changements_de_signe: changements, stations, lunaisons,
    ciel_du_1er: ciel(new Date(Date.UTC(annee, mois - 1, 1, 12))),
    ...(t.naissance.heure ? {} : { avertissements: ['Heure de naissance inconnue : les transits à la Lune natale sont incertains, et il n\'y a pas de transits à l\'Ascendant.'] }),
  };
}

const { pos, opt } = lireArgs(process.argv.slice(2));
const commandes = { natal, revolution, transits };
if (!commandes[pos[0]]) {
  process.stdout.write('Commandes : natal | revolution | transits. Lis l\'en-tête de ce fichier pour les options.\n');
  process.exit(pos[0] ? 1 : 0);
}
const resultat = commandes[pos[0]](opt);
const texte = JSON.stringify(resultat, null, 2) + '\n';
if (typeof opt.sortie === 'string') { fs.writeFileSync(opt.sortie, texte); process.stdout.write(JSON.stringify({ ecrit: opt.sortie, type: resultat.type }) + '\n'); } else process.stdout.write(texte);
