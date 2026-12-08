// Brain OS — Croissance : les mesures des contenus publiés, et le bilan organique.
// Les chiffres viennent du compte relié à CETTE entreprise ; une mesure que la plateforme ne donne pas reste « non mesuré ».
import { ajouterLigne, journaliser, lireLignes, modifierLigne } from './stockage.mjs';
import { FORMATS } from './campagnes.mjs';
import { compteComplet, connecteur, listerComptes, marquerSouci } from './comptes.mjs';

export const mediane = (liste) => { const t = liste.filter((x) => Number.isFinite(x)).sort((a, b) => a - b); if (!t.length) return null; const m = Math.floor(t.length / 2); return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2; };
const jour = (d = new Date()) => d.toLocaleDateString('sv-SE');

/** Va chercher les mesures des contenus publiés depuis moins de 60 jours. Une ligne par contenu et par jour (la dernière gagne). */
export async function collecter(brain, entreprise, { maintenant = Date.now() } = {}) {
  const pubs = lireLignes(brain, entreprise, 'publications').filter((p) => p.envoi === 'publiee' && p.externe && p.externe !== 'inconnu' && maintenant - new Date(p.publie_le).getTime() < 60 * 86400000);
  const bilan = { contenus: 0, erreurs: [], comptes: 0 };
  const aujourdhui = jour(new Date(maintenant));
  for (const plateforme of [...new Set(pubs.map((p) => p.plateforme))]) {
    let c; let compte;
    try { c = connecteur(plateforme); compte = compteComplet(brain, entreprise, plateforme); } catch (e) { bilan.erreurs.push(e.message); continue; }
    if (compte.etat === 'a-reconnecter') { bilan.erreurs.push(`Le compte ${c.NOM} est à relier de nouveau.`); continue; }
    for (const p of pubs.filter((x) => x.plateforme === plateforme)) {
      // Une publication faite avec un autre compte que celui relié aujourd'hui n'est pas mesurée : pas de chiffres croisés.
      if (p.compte && p.compte !== compte.compte) continue;
      try {
        const m = await c.mesuresContenu(compte, p.externe);
        const existante = lireLignes(brain, entreprise, 'mesures').find((x) => x.publication === p.id && x.jour === aujourdhui);
        if (existante) modifierLigne(brain, entreprise, 'mesures', existante.id, { valeurs: m }); else ajouterLigne(brain, entreprise, 'mesures', { publication: p.id, declinaison: p.declinaison, plateforme, compte: compte.compte, jour: aujourdhui, valeurs: m });
        bilan.contenus += 1;
      } catch (e) { if (e.reconnecter) { marquerSouci(brain, entreprise, plateforme, e.message); bilan.erreurs.push(e.message); break; } bilan.erreurs.push(String(e.message || 'mesure impossible').slice(0, 160)); }
    }
    try {
      const a = await c.mesuresCompte(compte);
      const existante = lireLignes(brain, entreprise, 'mesures').find((x) => x.audience === plateforme && x.jour === aujourdhui);
      if (existante) modifierLigne(brain, entreprise, 'mesures', existante.id, { valeurs: a }); else ajouterLigne(brain, entreprise, 'mesures', { audience: plateforme, plateforme, compte: compte.compte, jour: aujourdhui, valeurs: a });
      bilan.comptes += 1;
    } catch { /* le nombre d'abonnés attendra */ }
  }
  journaliser(brain, entreprise, 'mesures-collectees', { contenus: bilan.contenus, erreurs: bilan.erreurs.length });
  return bilan;
}

/** Le bilan organique d'une entreprise : chaque contenu publié, ses derniers chiffres, et son écart à la médiane de ses propres contenus. */
export function bilan(brain, entreprise) {
  const mesures = lireLignes(brain, entreprise, 'mesures');
  const dec = lireLignes(brain, entreprise, 'declinaisons');
  const contenus = lireLignes(brain, entreprise, 'publications').filter((p) => p.envoi === 'publiee').map((p) => {
    const d = dec.find((x) => x.id === p.declinaison) || {};
    const serie = mesures.filter((m) => m.publication === p.id).sort((a, b) => a.jour.localeCompare(b.jour));
    const dernier = serie.at(-1);
    return { publication: p.id, declinaison: p.declinaison, titre: d.titre || p.declinaison, format: d.format || '', format_nom: (FORMATS[d.format] || {}).nom || d.format || '', plateforme: p.plateforme, compte: p.compte || '', publie_le: p.publie_le, lien: p.lien || '', mesure_le: dernier ? dernier.jour : '', valeurs: dernier ? dernier.valeurs : null };
  }).sort((a, b) => String(b.publie_le).localeCompare(String(a.publie_le)));
  const vues = contenus.map((c) => (c.valeurs ? c.valeurs.vues : NaN)).filter(Number.isFinite);
  const med = mediane(vues);
  for (const c of contenus) {
    const v = c.valeurs ? c.valeurs.vues : undefined;
    // L'écart ne veut rien dire sur trois contenus : on le donne à partir de cinq, et on dit sur combien il est calculé.
    c.ecart = Number.isFinite(v) && med && vues.length >= 5 ? Math.round((v / med) * 100) / 100 : null;
  }
  const audience = Object.fromEntries(listerComptes(brain, entreprise).map((k) => {
    const serie = mesures.filter((m) => m.audience === k.plateforme && m.compte === k.compte).sort((a, b) => a.jour.localeCompare(b.jour));
    const debut = serie[0]; const fin = serie.at(-1);
    return [k.plateforme, { compte: k.compte, abonnes: fin ? fin.valeurs.abonnes : k.abonnes, depuis: debut ? debut.jour : '', evolution: debut && fin && debut !== fin && Number.isFinite(debut.valeurs.abonnes) && Number.isFinite(fin.valeurs.abonnes) ? fin.valeurs.abonnes - debut.valeurs.abonnes : null }];
  }));
  const somme = (cle) => { const l = contenus.map((c) => (c.valeurs ? c.valeurs[cle] : NaN)).filter(Number.isFinite); return l.length ? l.reduce((a, b) => a + b, 0) : null; };
  return { contenus, mediane_vues: med, echantillon: vues.length, fiable: vues.length >= 5, totaux: { vues: somme('vues'), comptes_touches: somme('comptes_touches'), enregistrements: somme('enregistrements'), partages: somme('partages'), commentaires: somme('commentaires') }, audience };
}
