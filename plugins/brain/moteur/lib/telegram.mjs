// Brain OS — le canal Telegram : recevoir les alertes et parler à son assistant depuis son téléphone.
// Le jeton du bot reste dans le dossier privé de la machine, jamais dans le Brain ni dans la conversation.
import path from 'node:path';
import { dossierPrive, ecrireJson, erreur, existe, heureLocale, lireJson } from './base.mjs';
import { ajouter } from './donnees.mjs';

function fichier() { return path.join(dossierPrive(), 'telegram.json'); }
function reglages() { return lireJson(fichier(), null); }
export function telegramConfigure() { const r = reglages(); return Boolean(r && r.jeton && r.discussion); }

async function api(methode, corps, delai = 20000) {
  const r = reglages();
  if (!r || !r.jeton) erreur('Telegram n\'est pas configuré. Ouvre l\'interface de ton assistant, onglet Réglages, et colle le jeton de ton bot.');
  const reponse = await fetch(`https://api.telegram.org/bot${r.jeton}/${methode}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corps || {}), signal: AbortSignal.timeout(delai),
  });
  const j = await reponse.json();
  if (!j.ok) erreur(`Telegram a refusé : ${j.description || reponse.status}`);
  return j.result;
}

export function enregistrerJeton(jeton) {
  if (!/^\d{8,10}:[A-Za-z0-9_-]{30,}$/.test(String(jeton).trim())) erreur('Ce jeton ne ressemble pas à un jeton de bot Telegram.');
  const r = reglages() || {};
  ecrireJson(fichier(), { ...r, jeton: String(jeton).trim() });
  return { enregistre: true };
}

// Associe le bot à UNE seule discussion : celle du dirigeant. Les autres messages sont ignorés.
export async function associer() {
  const maj = await api('getUpdates', { timeout: 0 });
  const m = maj.map((u) => u.message).filter(Boolean).pop();
  if (!m) erreur('Aucun message reçu. Ouvre ton bot dans Telegram, envoie-lui « bonjour », puis relance.');
  const r = reglages();
  ecrireJson(fichier(), { ...r, discussion: m.chat.id, prenom: m.from && m.from.first_name });
  await api('sendMessage', { chat_id: m.chat.id, text: 'C\'est bon, je suis relié à ton Brain. Je ne répondrai qu\'à toi.' });
  return { associe: true, prenom: m.from && m.from.first_name };
}

export async function envoyerTelegram(texte) {
  const r = reglages();
  if (!r || !r.discussion) erreur('Telegram n\'est pas encore associé à ta discussion.');
  for (let i = 0; i < texte.length; i += 3900) await api('sendMessage', { chat_id: r.discussion, text: texte.slice(i, i + 3900) });
  return { envoye: true };
}

// Boucle d'écoute : chaque message du dirigeant part à l'assistant, en lecture et préparation seulement.
export async function ecouter(brain, lancerClaude, { unTour = false } = {}) {
  const r = reglages();
  if (!r || !r.discussion) erreur('Telegram n\'est pas encore associé. Lance d\'abord « telegram associer ».');
  let decalage = r.decalage || 0;
  let session = '';
  for (;;) {
    const maj = await api('getUpdates', { offset: decalage, timeout: unTour ? 0 : 50 }, 70000).catch(() => []);
    for (const u of maj) {
      decalage = u.update_id + 1;
      ecrireJson(fichier(), { ...reglages(), decalage });
      const m = u.message;
      if (!m || m.chat.id !== r.discussion) continue; // on n'obéit qu'au dirigeant
      if (!m.text) { await envoyerTelegram('Pour l\'instant je ne lis que le texte. Les vocaux arrivent dans une prochaine version.'); continue; }
      const demande = 'Message reçu du dirigeant par Telegram. Réponds en quelques phrases, sans mise en forme. '
        + 'Tu peux lire le Brain et préparer des choses, mais tu ne publies, n\'envoies, ne paies et ne supprimes rien : pour ça, dis-lui de valider depuis son ordinateur.\n\n'
        + `Message : ${m.text}`;
      const x = lancerClaude(brain, demande, { reglages: 'telephone', budgetMax: 0.5, reprendre: session || undefined });
      session = x.session || session;
      if (x.cout) ajouter(brain, 'executions', { routine: 'telephone', statut: x.ok ? 'ok' : 'echec', cout: Number(x.cout.toFixed(4)), heure: heureLocale() });
      await envoyerTelegram(x.ok ? (x.texte || 'C\'est fait.') : `Je n'ai pas réussi : ${x.erreur.slice(0, 300)}`);
    }
    if (unTour) return { traites: maj.length };
  }
}

export function telegramExiste() { return existe(fichier()); }
