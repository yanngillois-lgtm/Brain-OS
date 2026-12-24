// Brain OS — la carte d'agent : la fiche d'identité d'un agent du Brain, au format « Agent Card » du protocole A2A.
//
// Une carte dit à un autre agent ce que celui-ci sait faire, ce qu'il rend, et ses limites. Elle est tirée de agent.md
// (un fait, un seul endroit) et refaite à chaque registre dans `05_registre/cartes/<agent>.json`.
// Aucun point d'accès réseau : le Brain ne s'ouvre jamais sur Internet. L'adresse de la carte dit où joindre l'agent
// sur l'ordinateur : par le serveur MCP du Brain (`brain mcp`).
// Les agents des parties sensibles (vie perso, finances, introspection) n'ont pas de carte : ils ne sortent pas du Brain.
import fs from 'node:fs';
import path from 'node:path';
import { estSensible, ecrireEntier, enTete, existe, lire, versionMoteur } from './base.mjs';

export const DOSSIER_CARTES = '05_registre/cartes';
export const VERSION_A2A = '0.3.0';

function section(corps, titre) {
  const m = new RegExp(`^## ${titre}\\s*$([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, 'm').exec(corps);
  if (!m) return '';
  const t = m[1].trim();
  return /^<.*>$/s.test(t) ? '' : t; // un gabarit pas encore rempli ne dit rien
}
const ligne = (s, max = 300) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, max);

/** La carte A2A d'un agent du registre (objet rendu par listerAgents). Rend null pour un agent sensible. */
export function carteAgent(brain, agent) {
  if (!agent || estSensible(agent.chemin)) return null;
  const f = path.join(brain, agent.chemin, 'agent.md');
  const { donnees, corps } = existe(f) ? enTete(lire(f)) : { donnees: {}, corps: '' };
  const agit = /Peut envoyer, publier, payer ou supprimer\s*:\s*oui/i.test(corps);
  const budget = Number(String(donnees.budget || '').replace(',', '.'));
  const declencheurs = String(agent.declencheurs || '').split(',').map((x) => ligne(x, 120)).filter(Boolean).slice(0, 8);
  const role = ligne(agent.role || donnees.role, 500) || `Agent ${agent.nom}`;
  return {
    protocolVersion: VERSION_A2A,
    name: agent.nom,
    description: role,
    url: `local://brain-os/agents/${agent.nom}`,
    preferredTransport: 'JSONRPC',
    version: String(donnees.version || 1),
    provider: { organization: agent.domaineNom || agent.domaine, url: 'local://brain-os' },
    capabilities: { streaming: false, pushNotifications: false, stateTransitionHistory: false },
    defaultInputModes: ['text/plain'],
    defaultOutputModes: ['text/markdown'],
    skills: [{
      id: agent.nom,
      name: ligne(role, 80),
      description: [role, ligne(section(corps, 'Ce qu\'il rend'), 400)].filter(Boolean).join(' Rend : '),
      tags: [agent.casquette, agent.domaine, agent.statut].filter(Boolean),
      examples: declencheurs,
    }],
    'x-brain-os': {
      moteur: versionMoteur(path.join(brain, '00_systeme/moteur')),
      domaine: agent.domaine,
      casquette: agent.casquette,
      statut: agent.statut,
      chemin: agent.chemin,
      outils: ligne(section(corps, 'Outils autorisés'), 300),
      peut_agir_dehors: agit,
      accord_requis: 'Envoyer, publier, payer ou supprimer demande toujours l\'accord du dirigeant.',
      budget_par_mission_eur: Number.isFinite(budget) && budget > 0 ? budget : null,
      budget_par_mois_eur: (() => { const n = Number(String(donnees.budget_mois || '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; })(),
      missions: agent.missions || 0,
      exemples_reussis: agent.exemples || 0,
      joindre: 'Sur cet ordinateur, par le serveur MCP du Brain : outil « creer_mission » avec cet agent. Aucun accès réseau.',
    },
  };
}

/** Réécrit toutes les cartes et retire celles des agents qui n'existent plus. Rend le nombre de cartes. */
export function ecrireCartes(brain, agents) {
  const dossier = path.join(brain, DOSSIER_CARTES);
  const gardees = new Set();
  for (const a of agents) {
    const carte = carteAgent(brain, a);
    if (!carte) continue;
    const f = path.join(dossier, `${a.nom}.json`);
    const texte = `${JSON.stringify(carte, null, 2)}\n`;
    if (!existe(f) || lire(f) !== texte) ecrireEntier(f, texte);
    gardees.add(`${a.nom}.json`);
  }
  if (existe(dossier)) {
    // Une carte d'agent archivé n'est qu'une copie : la retirer n'efface rien (l'agent reste dans archives/).
    for (const x of fs.readdirSync(dossier)) if (x.endsWith('.json') && !gardees.has(x)) fs.rmSync(path.join(dossier, x));
  }
  return gardees.size;
}
