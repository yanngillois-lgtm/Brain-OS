// Brain OS — qui a fait quoi : chaque action notée dans le journal porte l'agent et la mission qui l'ont faite.
//
// L'agent vient, dans l'ordre :
//   1. de Claude Code : quand un agent du Brain est lancé (son lanceur `.claude/agents/<nom>.md`), le contrôle des actions
//      reçoit son nom (`agent_type`) ;
//   2. de la variable BRAIN_OS_AGENT, posée par qui lance l'agent hors de Claude Code ;
//   3. du serveur MCP du Brain : la mission sur laquelle l'agent écrit dit à quel agent elle appartient.
// La mission vient de BRAIN_OS_MISSION si elle est posée, sinon de la mission ouverte de l'agent touchée le plus récemment.
// Rien ne s'invente : sans agent reconnu dans le Brain, la ligne n'a pas d'agent (« toi ou ton assistant »).
import fs from 'node:fs';
import path from 'node:path';
import { dateLocale, enTete, estSensible, existe, lire, slug } from './base.mjs';
import { listerAgents, trouverAgent } from './registre.mjs';

const NOM = /^[a-z0-9][a-z0-9-]{0,60}$/;

function missionRecente(brain, agent) {
  const d = path.join(brain, agent.chemin, 'missions');
  if (!existe(d)) return '';
  let meilleure = ''; let quand = 0;
  for (const m of fs.readdirSync(d, { withFileTypes: true })) {
    if (!m.isDirectory()) continue;
    const f = path.join(d, m.name, 'mission.md');
    if (!existe(f)) continue;
    const statut = enTete(lire(f)).donnees.statut || 'en-cours';
    if (statut !== 'en-cours') continue;
    const plan = path.join(d, m.name, 'plan.json');
    const t = Math.max(fs.statSync(f).mtimeMs, existe(plan) ? fs.statSync(plan).mtimeMs : 0);
    if (t > quand) { quand = t; meilleure = `${agent.chemin}/missions/${m.name}`; }
  }
  return meilleure;
}

/** L'agent et la mission d'un appel d'outil (événement du contrôle des actions). Vide quand on ne sait pas. */
export function attribuer(brain, evenement = {}) {
  // Un agent venu d'un plugin arrive préfixé (« plugin:nom ») : on garde le nom.
  const candidat = slug(String(evenement.agent_type || process.env.BRAIN_OS_AGENT || '').split(':').pop()).slice(0, 61);
  if (!candidat || !NOM.test(candidat)) return { agent: '', mission: '' };
  const agent = trouverAgent(brain, candidat);
  if (!agent) return { agent: '', mission: '' };
  const forcee = String(process.env.BRAIN_OS_MISSION || '').replace(/\\/g, '/');
  const mission = forcee && forcee.startsWith(`${agent.chemin}/missions/`) && existe(path.join(brain, forcee, 'mission.md'))
    ? forcee
    : (forcee && existe(path.join(brain, agent.chemin, 'missions', path.basename(forcee), 'mission.md')) ? `${agent.chemin}/missions/${path.basename(forcee)}` : missionRecente(brain, agent));
  return { agent: agent.nom, mission };
}

/** L'agent d'une mission (dossier relatif au Brain), lu dans son en-tête. */
export function agentDeMission(brain, dossier) {
  try { return enTete(lire(path.join(brain, dossier, 'mission.md'))).donnees.agent || ''; } catch { return ''; }
}

const court = (m) => (m ? path.basename(m) : '');

/**
 * Le journal d'un agent : ses missions, ses actions (dans les applications et dans le Brain), ses demandes d'accord.
 * `lireActions` et `listerAccords` viennent de l'appelant (garde.mjs et accords.mjs importent ce module).
 */
export function journalAgent(brain, nom, { jours = 30, lireActions, listerAccords, listerMissions, sensibles = false } = {}) {
  const agent = trouverAgent(brain, slug(nom || ''));
  if (!agent || (!sensibles && estSensible(agent.chemin))) return null;
  const actions = lireActions(brain, { jours }).filter((a) => a.agent === agent.nom).map(({ empreinte, appel, ...a }) => ({ ...a, mission: court(a.mission) }));
  const parAction = {}; const parStatut = {};
  for (const a of actions) { parAction[a.action] = (parAction[a.action] || 0) + 1; parStatut[a.statut] = (parStatut[a.statut] || 0) + 1; }
  const depuis = new Date(Date.now() - jours * 86400000).toISOString().slice(0, 10);
  const missions = listerMissions(brain, { agent: agent.nom }).filter((m) => m.statut === 'en-cours' || String(m.terminee || m.id).slice(0, 10) >= depuis)
    .map((m) => ({ id: m.id, titre: m.titre, statut: m.statut, cout: m.cout || '' }));
  let accords = [];
  try { accords = listerAccords(brain).filter((x) => x.origine === `agent:${agent.nom}` || (x.mission && x.mission.startsWith(`${agent.chemin}/`))).map((x) => ({ id: x.id, action: x.action, cible: x.cible, statut: x.statut, mission: court(x.mission) })); } catch { accords = []; }
  return { agent: agent.nom, role: agent.role, jours, missions, actions: actions.slice(0, 100), resume: { actions: actions.length, par_action: parAction, par_statut: parStatut, missions: missions.length, accords: accords.length }, accords };
}

/** Qui a fait quoi : une ligne par agent sur la période, plus ce qui a été fait sans agent. */
export function quiAFaitQuoi(brain, { jours = 30, lireActions } = {}) {
  const actions = lireActions(brain, { jours });
  const agents = listerAgents(brain).filter((a) => !estSensible(a.chemin));
  const lignes = agents.map((a) => {
    const siennes = actions.filter((x) => x.agent === a.nom);
    const sorties = siennes.filter((x) => ['envoyer', 'publier', 'payer', 'supprimer'].includes(x.action));
    return { agent: a.nom, role: a.role, actions: siennes.length, sorties: sorties.length, refusees: siennes.filter((x) => x.statut === 'refuse').length, derniere: siennes[0] ? siennes[0].quand : '' };
  }).filter((l) => l.actions);
  return { jours, depuis: dateLocale(new Date(Date.now() - jours * 86400000)), agents: lignes, sans_agent: actions.filter((x) => !x.agent).length };
}
