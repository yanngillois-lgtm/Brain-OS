---
name: creer-projet
description: Crée un projet — un objectif avec une fin — dans la bonne entreprise, avec sa feuille de route, sa mémoire et ses décisions. À utiliser pour « nouveau projet : … », « je veux lancer… », « transforme cette idée en projet ».
---

# Créer un projet

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

**Entreprise ou projet ?** L'entreprise est permanente. Le projet est un objectif avec une fin, à l'intérieur d'une entreprise : lancer une offre, créer un site, préparer un webinaire. Quand il est terminé, il s'archive avec son bilan.

1. **Cherche d'abord** un projet proche (`05_registre/domaines.md`, partie Projets, et `archives/`). S'il existe : propose de le reprendre.
2. **Trouve le domaine** : celui qu'elle nomme, sinon le domaine par défaut. Deux possibles : demande.
3. **Choisis le modèle** : `lancer-offre`, `site-internet`, `aimant-prospects`, `formation-en-ligne`, `systeme-contenu`, `accueil-client`, `automatisation`, ou `vierge`.
4. **Crée** : `brain projet creer --nom "<Nom>" --modele <modèle> [--domaine <dossier>]`
5. **Remplis `projet.md`** avec ce qu'elle a dit : le résultat attendu (chiffré), l'échéance, ce qui est dans le projet et ce qui n'y est pas. Trois questions au plus. « À remplir » plutôt que deviner.
6. **Adapte `feuille-de-route.md`** : les étapes du modèle sont un point de départ. La première étape doit pouvoir se faire cette semaine : ajoute-la au tableau `taches` (skill `a-faire`).
7. Si le projet vient d'une idée : `brain donnees modifier idees <id> '{"statut":"planifiee","projet":"<projet>"}'`.

## Règles

- Un projet ne recopie pas les faits de l'entreprise (offre, prix, client idéal) : il renvoie vers le département.
- Ce que le projet produit va dans son dossier `productions/`.
- Une idée ne devient jamais un projet sans son accord.
- Pas plus de 3 projets actifs par entreprise : au-delà, propose d'en mettre un en pause (`statut: en-pause` dans `projet.md`).
