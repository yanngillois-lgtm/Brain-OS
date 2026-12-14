// Brain OS — Idées : les catégories. Une catégorie n'est ni une étiquette, ni un statut, ni une entreprise.
// La liste de départ est ici ; la personne peut en ajouter, en renommer ou en masquer dans 00_systeme/idees.json.
import path from 'node:path';
import { lireJson, slug } from '../base.mjs';

const liste = (texte) => texte.split('|').map((s) => s.trim()).filter(Boolean);

// `tableau` : où vivent les lignes. Les idées de contenu restent dans la banque de contenus, que Croissance utilise.
export const CATEGORIES_DE_DEPART = [
  { id: 'projet', nom: 'Projets', resume: 'Un projet à créer ou à faire évoluer.',
    sous: liste('Nouvelle application|Nouveau logiciel|Nouveau site web|Nouvelle plateforme|Événement|Initiative|Projet personnel|Projet entrepreneurial|Projet pédagogique|Projet communautaire|Nouveau service|Projet expérimental'),
    champs: liste('Vision|Problème|Objectif|Résultat attendu|Public concerné|Périmètre|Complexité|Budget estimé|Durée estimée|Dépendances|Risques') },
  { id: 'business', nom: 'Business', resume: 'Une activité à lancer, un marché, une source de revenus.',
    sous: liste('Nouvelle entreprise|Nouvelle niche|Nouveau marché|Nouveau modèle économique|Nouvelle source de revenus|Acquisition|Partenariat stratégique|Opportunité commerciale|Investissement potentiel|Business en ligne|Activité locale|Business automatisé|Franchise ou licence'),
    champs: liste('Problème du marché|Client cible|Marché|Taille du marché|Proposition de valeur|Modèle économique|Sources de revenus|Coûts|Concurrence|Barrières à l\'entrée|Hypothèses|Validation terrain|Potentiel|Risques') },
  { id: 'produit', nom: 'Produit et fonctionnalités', resume: 'Une fonctionnalité précise d\'une application, d\'un logiciel ou d\'un outil.',
    sous: liste('Nouvelle fonctionnalité|Amélioration UX/UI|Nouvelle interface|Automatisation|API|Webhook|Agent IA|Dashboard|CRM|Intégration|Sécurité|Performance|Architecture|Infrastructure|Module|Expérience utilisateur'),
    champs: liste('Produit|Module|Problème utilisateur|Utilisateurs concernés|Fonctionnement attendu|User story|Critères d\'acceptation|Impact|Effort|Dépendances|Version cible') },
  { id: 'contenu', nom: 'Contenus', resume: 'Une idée de contenu, toujours rattachée à une entreprise.', tableau: 'contenus', entreprise: true,
    sous: liste('YouTube long format|Shorts|Reels|TikTok|LinkedIn|Newsletter|Blog|Podcast|Story|Carrousel|Publicité|Webinaire|Live|Tutoriel|Étude de cas|Interview|Témoignage|Contenu pédagogique|Contenu de vente|Contenu communautaire'),
    champs: liste('Marque|Plateforme|Pilier éditorial|Sujet|Angle|Audience|Problématique|Hook|Message central|CTA|Objectif|Offre associée|Campagne associée|Références et inspirations') },
  { id: 'offre', nom: 'Offres', resume: 'Une offre à créer ou à améliorer.',
    sous: liste('Nouvelle offre|Formation|Coaching|Accompagnement|Membership|Abonnement|E-book|Template|Pack de ressources|Produit numérique|SaaS|Service|Offre premium|Offre d\'entrée|Bundle|Upsell|Downsell|Order bump|Bonus|Garantie|Méthode propriétaire|Offre de lancement|Offre promotionnelle'),
    champs: liste('Nom|Avatar client|Problème|Transformation|Promesse|Proposition de valeur|Mécanisme unique|Méthode|Format|Programme|Modules|Livrables|Bonus|Prix envisagé|Prix cible|Coûts|Marge prévisionnelle|Modèle de vente|Funnel|Objections|Différenciation|Concurrence|Preuves|Niveau de validation|Statut commercial') },
  { id: 'marketing', nom: 'Marketing et croissance', resume: 'Trouver des clients, vendre, fidéliser.',
    sous: liste('Tunnel de vente|Acquisition|Lead magnet|SEO|Publicité|Campagne|Lancement|Conversion|Fidélisation|Email marketing|Partenariat|Referral|Programme ambassadeur|Optimisation commerciale'), champs: [] },
  { id: 'automatisation', nom: 'Automatisation et IA', resume: 'Un automatisme, un agent, un skill, un prompt.',
    sous: liste('Workflow n8n|Skill Claude|Prompt|Agent IA|Système multi-agents|Automatisation|API|Webhook|Assistant vocal|Orchestration|Analyse de données|Agent métier'), champs: [] },
  { id: 'amelioration', nom: 'Améliorations', resume: 'Faire mieux ce qui existe déjà.',
    sous: liste('Optimisation de processus|Réduction des coûts|Productivité|UX|Organisation|Expérience client|Qualité|Performance|Simplification'), champs: [] },
  { id: 'connaissance', nom: 'Connaissances et recherche', resume: 'Une découverte, un concept, une piste à creuser.',
    sous: liste('Découverte|Concept|Recherche|Citation|Théorie|Inspiration|Observation|Ressource|Étude concurrentielle|Tendance|Hypothèse|Expérimentation'), champs: [] },
  { id: 'opportunite', nom: 'Opportunités et partenariats', resume: 'Une personne, un partenariat, une occasion à saisir.',
    sous: liste('Collaboration|Partenariat|Contact|Événement|Opportunité|Distribution|Affiliation|Acquisition|Réseau|Financement'), champs: [] },
  { id: 'perso', nom: 'Vie personnelle', resume: 'Une envie, un voyage, un objectif à soi.',
    sous: liste('Projet personnel|Voyage|Expérience|Objectif|Apprentissage|Lecture|Loisir|Famille|Bien-être|Expérience à vivre'), champs: [] },
  { id: 'apprentissage', nom: 'Apprentissage et essais', resume: 'Une compétence à prendre, un outil à tester, un prototype.',
    sous: liste('Nouvelle compétence|Test d\'outil|Expérimentation|Formation à suivre|Concept à approfondir|Prototype|Preuve de concept'), champs: [] },
];

// Une idée sans catégorie est « à trier » : ce n'est pas une catégorie qu'on choisit, c'est la boîte.
export const A_TRIER = 'a-trier';

const mettreEnForme = (c) => ({
  id: c.id, nom: c.nom, resume: c.resume || '', tableau: c.tableau || 'idees', entreprise: Boolean(c.entreprise), masquee: Boolean(c.masquee),
  sous: (c.sous || []).map((nom) => ({ id: slug(nom), nom })),
  champs: (c.champs || []).map((nom) => ({ id: slug(nom).replace(/-/g, '_'), nom })),
});

export function reglagesIdees(brain) { return lireJson(path.join(brain, '00_systeme', 'idees.json'), {}) || {}; }

/** Les catégories de ce Brain : celles de départ, plus ce que la personne a réglé dans 00_systeme/idees.json. */
export function listerCategories(brain, { toutes = false } = {}) {
  const perso = reglagesIdees(brain).categories;
  const reglees = perso && typeof perso === 'object' && !Array.isArray(perso) ? perso : {};
  const resultat = CATEGORIES_DE_DEPART.map((c) => {
    const r = reglees[c.id] && typeof reglees[c.id] === 'object' ? reglees[c.id] : {};
    return mettreEnForme({
      ...c, nom: typeof r.nom === 'string' && r.nom.trim() ? r.nom.trim() : c.nom, masquee: r.masquee === true,
      sous: [...c.sous, ...(Array.isArray(r.sous) ? r.sous.map(String) : [])],
      champs: [...c.champs, ...(Array.isArray(r.champs) ? r.champs.map(String) : [])],
    });
  });
  // Une catégorie ajoutée par la personne : toujours dans le tableau des idées.
  for (const [cle, r] of Object.entries(reglees)) {
    const id = slug(cle);
    if (id === A_TRIER || resultat.some((c) => c.id === id) || !r || typeof r !== 'object') continue;
    resultat.push(mettreEnForme({ id, nom: typeof r.nom === 'string' && r.nom.trim() ? r.nom.trim() : cle, resume: String(r.resume || ''), masquee: r.masquee === true, sous: Array.isArray(r.sous) ? r.sous.map(String) : [], champs: Array.isArray(r.champs) ? r.champs.map(String) : [] }));
  }
  return toutes ? resultat : resultat.filter((c) => !c.masquee);
}
export function trouverCategorie(brain, id) { return listerCategories(brain, { toutes: true }).find((c) => c.id === slug(String(id || ''))) || null; }
