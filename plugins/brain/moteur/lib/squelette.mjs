// Brain OS — création du Brain et de ses domaines, casquettes, projets et consentements.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  DOSSIER_MOTEUR, DOSSIER_MODELES, CHEMINS_SENSIBLES, CONSENTEMENTS, erreur, dateLocale, slug, existe, lire, ecrire,
  lireJson, config, sauverConfig, sauverEtat, modele, remplir, copierDossier, versionMoteur,
} from './base.mjs';
import { regenererRegistre } from './registre.mjs';
import { creerIndex } from './registre.mjs';

const NIVEAUX = {
  starter: { departements: ['direction', 'produits', 'clients', 'gestion'], casquettes: ['ceo', 'marketing', 'assistant-direction'] },
  structuration: { departements: ['direction', 'produits', 'clients', 'gestion', 'marketing', 'ventes', 'finances'], casquettes: ['ceo', 'marketing', 'assistant-direction', 'produit', 'ventes'] },
  croissance: { departements: ['direction', 'produits', 'clients', 'gestion', 'marketing', 'ventes', 'finances', 'operations'], casquettes: ['ceo', 'marketing', 'assistant-direction', 'produit', 'ventes'] },
  scale: { departements: ['direction', 'produits', 'clients', 'gestion', 'marketing', 'ventes', 'finances', 'operations', 'tech-ia'], casquettes: ['ceo', 'marketing', 'assistant-direction', 'operations', 'finances'] },
};

function poser(brain, relatif, contenu, cree) {
  if (ecrire(path.join(brain, relatif), contenu)) cree.push(relatif);
}
function depuisModele(brain, relatif, nomModele, valeurs, cree) {
  poser(brain, relatif, remplir(modele(nomModele), valeurs), cree);
}

export function installer(cible, profil = {}) {
  const brain = path.resolve(cible);
  if (existe(path.join(brain, '00_systeme', 'brain.json'))) {
    erreur(`Il y a déjà un Brain dans ce dossier (${brain}). Pour le compléter, utilise les commandes « domaine », « casquette » ou « consentement ».`);
  }
  fs.mkdirSync(brain, { recursive: true });
  const cree = [];
  const date = dateLocale();
  const prenom = profil.prenom || 'À remplir';
  const assistant = profil.assistant || 'Jarvis';
  const v = {
    date, prenom, assistant,
    activite: profil.activite || 'À remplir',
    ville: profil.ville || 'À remplir',
    langue: profil.langue || 'français',
    adresse: profil.tutoiement === false ? 'vouvoiement' : 'tutoiement',
    style: profil.style || 'court et direct',
    autonomie: profil.autonomie === 'pas-a-pas'
      ? 'Pas à pas : montre le plan en quelques lignes, attends l\'accord, puis fais.'
      : 'Autonome : fais directement, ne t\'arrête que pour ce qui demande vraiment le dirigeant (se connecter, payer, un choix qui lui revient, tout ce qui ne peut pas être annulé).',
    technique: { debutant: 'Pas technique : aucun jargon, fais les choix techniques toi-même et explique-les en une phrase simple.', bricoleur: 'Bricoleur : connaît les bases, explique chaque choix technique en une ligne.', developpeur: 'Développeur : le détail technique est bienvenu, en restant court.' }[profil.niveau_technique || 'debutant'],
    jamais: (profil.jamais_sans_accord || ['envoyer un message ou un e-mail en son nom', 'publier', 'payer', 'supprimer']).map((x) => `- ${x}`).join('\n'),
    version: versionMoteur(),
    ecriture: ['garder', 'leger', 'corriger'].includes(profil.ecriture) ? profil.ecriture : 'leger',
  };

  // 1. Le moteur, copié dans le Brain : il suit le Brain partout (autre ordinateur, VPS).
  const moteurCible = path.join(brain, '00_systeme', 'moteur');
  if (path.resolve(DOSSIER_MOTEUR) !== path.resolve(moteurCible)) {
    copierDossier(DOSSIER_MOTEUR, moteurCible);
    cree.push('00_systeme/moteur/');
  }

  // 2. La configuration.
  const consentements = {};
  for (const cle of Object.keys(CONSENTEMENTS)) {
    const c = (profil.consentements || {})[cle] || {};
    consentements[cle] = { accord: c.accord || 'plus-tard', parler: c.parler || 'sur-demande', date };
  }
  sauverConfig(brain, {
    version: versionMoteur(), cree: date, prenom, assistant,
    packs: profil.packs && profil.packs.length ? profil.packs : ['essentiel'],
    budget_mensuel: profil.budget_mensuel ?? 20,
    heures_calmes: profil.heures_calmes || ['21:30', '07:00'],
    domaine_par_defaut: '',
    consentements,
  });
  sauverEtat(brain, { routines: {}, sauvegarde: {}, installation: { etape: 2, date } });

  // 3. La racine et le système.
  depuisModele(brain, 'AGENTS.md', 'racine/agents-md.md', v, cree);
  depuisModele(brain, 'CLAUDE.md', 'racine/claude-md.txt', v, cree);
  depuisModele(brain, '.gitignore', 'racine/gitignore', v, cree);
  // Les droits de l'assistant dans ce dossier : jamais d'accès à la clé du coffre, aux clés SSH ni aux fichiers de secrets.
  depuisModele(brain, '.claude/settings.json', 'racine/claude-settings.json', v, cree);
  for (const f of ['orchestrateur.md', 'niveaux-orchestration.md', 'routage.md', 'conventions.md', 'personnalite.md', 'confiance.md']) {
    depuisModele(brain, `00_systeme/${f}`, `systeme/${f}`, v, cree);
  }
  for (const f of fs.readdirSync(path.join(DOSSIER_MODELES, 'moi'))) {
    depuisModele(brain, `00_systeme/moi/${f}`, `moi/${f}`, v, cree);
  }
  depuisModele(brain, '00_systeme/moi/ma-voix/ecriture.md', 'ma-voix/ecriture.md', v, cree);
  for (const f of fs.readdirSync(path.join(DOSSIER_MODELES, 'routines'))) {
    depuisModele(brain, `00_systeme/routines/${f}`, `routines/${f}`, v, cree);
  }
  poser(brain, '00_systeme/outils/outils.json', '{\n  "outils": []\n}\n', cree);
  // Les règles de la personne : vides au départ. Sans règle, toute action sortante lui est demandée.
  poser(brain, '00_systeme/regles.json', '{\n  "regles": [],\n  "consignes": [],\n  "lecture_auto": []\n}\n', cree);

  // 4. Les domaines.
  const domaines = profil.domaines || [];
  let premier = '';
  for (const d of domaines) {
    const r = creerDomaine(brain, d, { silencieux: true });
    cree.push(...r.cree);
    if (!premier) premier = r.dossier;
  }
  if (premier) { const c = config(brain); c.domaine_par_defaut = premier; sauverConfig(brain, c); }

  // 5. Les parties sensibles : seulement celles que le dirigeant a acceptées.
  for (const [cle, c] of Object.entries(consentements)) {
    if (c.accord === 'oui') cree.push(...ouvrirConsentement(brain, cle));
  }
  ecrireConsentements(brain);

  // 6. Les index et le registre.
  cree.push(...creerIndex(brain, { base: true }).crees);
  regenererRegistre(brain);

  // 7. Git, si disponible.
  let git = 'absent';
  if (!existe(path.join(brain, '.git'))) {
    const r = spawnSync('git', ['init', '-q', '-b', 'main'], { cwd: brain, encoding: 'utf8' });
    git = r.status === 0 ? 'initialisé' : 'absent';
  } else git = 'déjà là';

  return { brain, cree, git, domaines: domaines.length };
}

export function creerDomaine(brain, d, { silencieux = false } = {}) {
  if (!d || !d.nom) erreur('Il faut un nom pour le domaine (--nom).');
  const type = d.type || 'entreprise';
  const dossier = type === 'entreprise' ? `entreprise-${slug(d.nom)}` : slug(d.nom);
  const base = `01_domaines/${dossier}`;
  if (existe(path.join(brain, base, 'domaine.md'))) erreur(`Ce domaine existe déjà : ${base}`);
  const cree = [];
  const date = dateLocale();
  const niveau = NIVEAUX[d.niveau] ? d.niveau : 'starter';
  const v = { date, nom: d.nom, domaine: dossier, resume: d.resume || 'À remplir', niveau, statut_juridique: d.statut_juridique || 'À remplir' };
  depuisModele(brain, `${base}/domaine.md`, 'domaine/domaine.md', v, cree);
  depuisModele(brain, `${base}/memoire.md`, 'unite/memoire.md', v, cree);
  depuisModele(brain, `${base}/decisions.md`, 'unite/decisions.md', v, cree);
  for (const dep of d.departements || NIVEAUX[niveau].departements) {
    if (existe(path.join(DOSSIER_MODELES, 'departements', `${dep}.md`))) {
      depuisModele(brain, `${base}/departements/${dep}/_index.md`, `departements/${dep}.md`, v, cree);
    }
  }
  for (const c of d.casquettes || NIVEAUX[niveau].casquettes) {
    cree.push(...creerCasquette(brain, { domaine: dossier, id: c }, { silencieux: true }).cree);
  }
  for (const p of d.projets || []) {
    cree.push(...creerProjet(brain, { domaine: dossier, nom: p.nom, modele: p.modele }, { silencieux: true }).cree);
  }
  if (!silencieux) {
    const c = config(brain);
    if (!c.domaine_par_defaut) { c.domaine_par_defaut = dossier; sauverConfig(brain, c); }
    creerIndex(brain); regenererRegistre(brain);
  }
  return { dossier, cree };
}

export function resoudreDomaine(brain, nom) {
  const racine = path.join(brain, '01_domaines');
  const d = nom || config(brain).domaine_par_defaut;
  if (!d) erreur('Aucun domaine indiqué (--domaine) et pas de domaine par défaut.');
  for (const candidat of [d, `entreprise-${slug(d)}`, slug(d)]) {
    if (existe(path.join(racine, candidat))) return candidat;
  }
  erreur(`Domaine introuvable : ${d}. Domaines existants : ${existe(racine) ? fs.readdirSync(racine).filter((x) => !x.startsWith('_')).join(', ') : 'aucun'}`);
}

export function creerCasquette(brain, { domaine, id, nom }, { silencieux = false } = {}) {
  const dom = resoudreDomaine(brain, domaine);
  const identifiant = slug(id || nom || '');
  if (!identifiant || identifiant === 'sans-nom') erreur('Il faut un identifiant de casquette (--id), par exemple « marketing ».');
  const fichier = `01_domaines/${dom}/casquettes/${identifiant}/role.md`;
  if (existe(path.join(brain, fichier))) erreur(`Cette casquette existe déjà : ${fichier}`);
  const source = existe(path.join(DOSSIER_MODELES, 'casquettes', `${identifiant}.md`)) ? `casquettes/${identifiant}.md` : 'casquettes/vierge.md';
  const cree = [];
  depuisModele(brain, fichier, source, { date: dateLocale(), domaine: dom, nom: nom || identifiant }, cree);
  depuisModele(brain, `01_domaines/${dom}/casquettes/${identifiant}/memoire.md`, 'unite/memoire.md', { date: dateLocale(), nom: `casquette ${identifiant}`, domaine: dom }, cree);
  if (!silencieux) regenererRegistre(brain);
  return { dossier: path.dirname(fichier), cree, modele: source };
}

export function creerProjet(brain, { domaine, nom, modele: id }, { silencieux = false } = {}) {
  if (!nom) erreur('Il faut un nom de projet (--nom).');
  const dom = resoudreDomaine(brain, domaine);
  const base = `01_domaines/${dom}/projets/${slug(nom)}`;
  if (existe(path.join(brain, base, 'projet.md'))) erreur(`Ce projet existe déjà : ${base}`);
  const source = id && existe(path.join(DOSSIER_MODELES, 'projets', `${id}.md`)) ? id : 'vierge';
  const v = { date: dateLocale(), nom, domaine: dom };
  const [fiche, route = `# Feuille de route : ${nom}\n\n- [ ] Première étape : à remplir\n`] = remplir(modele(`projets/${source}.md`), v).split(/^=== FEUILLE DE ROUTE ===\r?\n/m);
  const cree = [];
  poser(brain, `${base}/projet.md`, fiche.trimEnd() + '\n', cree);
  poser(brain, `${base}/feuille-de-route.md`, route, cree);
  depuisModele(brain, `${base}/memoire.md`, 'unite/memoire.md', v, cree);
  depuisModele(brain, `${base}/decisions.md`, 'unite/decisions.md', v, cree);
  if (!silencieux) regenererRegistre(brain);
  return { dossier: base, cree, modele: source };
}

// --- Consentements -------------------------------------------------------------------------

function ouvrirConsentement(brain, cle) {
  const cree = [];
  const v = { date: dateLocale(), domaine: '', nom: '' };
  if (['sante', 'vie-perso'].includes(cle)) {
    depuisModele(brain, '01_domaines/vie-perso/domaine.md', 'domaine/vie-perso.md', v, cree);
    depuisModele(brain, '01_domaines/vie-perso/casquettes/coach-de-vie/role.md', 'casquettes/coach-de-vie.md', { ...v, domaine: 'vie-perso' }, cree);
  }
  if (cle === 'sante') depuisModele(brain, '01_domaines/vie-perso/sante/_index.md', 'sensibles/sante.md', v, cree);
  if (['patrimoine', 'finances'].includes(cle)) {
    depuisModele(brain, '01_domaines/finances-patrimoine/domaine.md', 'domaine/finances-patrimoine.md', v, cree);
    depuisModele(brain, '01_domaines/finances-patrimoine/casquettes/cfo-perso/role.md', 'casquettes/cfo-perso.md', { ...v, domaine: 'finances-patrimoine' }, cree);
  }
  if (cle === 'patrimoine') depuisModele(brain, '01_domaines/finances-patrimoine/investissements/_index.md', 'sensibles/investissements.md', v, cree);
  if (cle === 'finances') {
    depuisModele(brain, '01_domaines/finances-patrimoine/budget/_index.md', 'sensibles/budget.md', v, cree);
    depuisModele(brain, '01_domaines/finances-patrimoine/administration/_index.md', 'sensibles/administration.md', v, cree);
  }
  if (cle === 'introspection') depuisModele(brain, '00_systeme/moi/introspection/_index.md', 'sensibles/introspection.md', v, cree);
  if (cle === 'fonctionnement') depuisModele(brain, '00_systeme/moi/fonctionnement.md', 'sensibles/fonctionnement.md', v, cree);
  if (cle === 'voix-off') depuisModele(brain, '00_systeme/moi/ma-voix/voix-off/_index.md', 'sensibles/voix-off.md', v, cree);
  return cree;
}

export function reglerConsentement(brain, cle, accord, parler) {
  if (!CONSENTEMENTS[cle]) erreur(`Partie inconnue : ${cle}. Parties possibles : ${Object.keys(CONSENTEMENTS).join(', ')}`);
  if (!['oui', 'non', 'plus-tard'].includes(accord)) erreur('L\'accord doit être « oui », « non » ou « plus-tard ».');
  if (parler && !['librement', 'sur-demande'].includes(parler)) erreur('--parler doit être « librement » ou « sur-demande ».');
  const c = config(brain);
  const avant = (c.consentements || {})[cle] || {};
  c.consentements = c.consentements || {};
  c.consentements[cle] = { accord, parler: parler || avant.parler || 'sur-demande', date: dateLocale() };
  sauverConfig(brain, c);
  let cree = [];
  if (accord === 'oui') cree = ouvrirConsentement(brain, cle);
  ecrireConsentements(brain);
  regenererRegistre(brain);
  // Un accord retiré ne supprime rien tout seul : c'est au dirigeant de choisir entre archiver et effacer.
  const restants = accord === 'non'
    ? CONSENTEMENTS[cle].chemins.filter((p) => existe(path.join(brain, p)))
    : [];
  return { cle, accord, cree, donnees_a_traiter: restants };
}

export function ecrireConsentements(brain) {
  const c = config(brain).consentements || {};
  const lignes = Object.entries(CONSENTEMENTS).map(([cle, def]) => {
    const x = c[cle] || { accord: 'plus-tard', parler: 'sur-demande', date: '' };
    const parle = x.parler === 'librement' ? 'peut en parler de lui-même' : 'seulement quand tu le demandes';
    return `| ${def.titre} | \`${cle}\` | ${x.accord} | ${x.accord === 'oui' ? parle : '—'} | ${x.date} |`;
  });
  const texte = `---\ntype: consentements\nmaj: ${dateLocale()}\n---\n\n# Mes consentements\n\n`
    + 'Cette page est écrite par le moteur à partir de `00_systeme/brain.json`. Pour changer un choix, dis-le à ton assistant (« désactive la santé », « active le patrimoine ») : il utilise la commande `consentement`.\n\n'
    + '| Partie | Clé | Accord | Ton assistant… | Depuis le |\n| --- | --- | --- | --- | --- |\n' + lignes.join('\n') + '\n\n'
    + '## Ce que ça veut dire\n\n'
    + '- **oui** : le dossier existe, ton assistant peut y ranger ce que tu lui confies.\n'
    + '- **non** ou **plus-tard** : le dossier n\'existe pas, rien n\'est retenu sur ce sujet.\n'
    + '- Ces parties restent sur ton ordinateur. Elles ne partent jamais en clair sur GitHub ni sur un serveur : seulement dans des sauvegardes chiffrées.\n'
    + '- Quand ton assistant travaille sur un de ces sujets, le texte utile est envoyé au fournisseur d\'IA (comme pour toute conversation).\n'
    + '- Tu peux retirer un accord à tout moment. Tu choisis alors : archiver les données chiffrées, ou les effacer.\n';
  ecrire(path.join(brain, '00_systeme/moi/consentements.md'), texte, { ecraser: true });
}

export function accordDonne(brain, cle) {
  return ((config(brain).consentements || {})[cle] || {}).accord === 'oui';
}

export function cheminSensible(relatif) {
  return CHEMINS_SENSIBLES.some((p) => relatif === p || relatif.startsWith(p + '/'));
}
