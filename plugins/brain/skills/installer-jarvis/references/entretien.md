# L'entretien d'installation

Dix questions, une par message. Donne toujours des choix ou un exemple. Utilise ton outil de questions à choix quand tu en as un. Une réponse courte suffit. Si la personne passe une question, note « À remplir » et avance.

## Les 10 questions

1. **Elle.** « Ton prénom, ce que tu fais en une phrase, et la ville d'où tu travailles ? » Si elle a un emploi à côté : « Combien d'heures par semaine pour tes projets ? » → `moi/identite.md`
2. **Sa vision.** « Qu'est-ce que tu veux que ton activité t'apporte dans 3 ans ? » (en vivre, gagner en liberté, transmettre…) → `moi/vision.md`
3. **Ses entreprises.** « Combien d'activités veux-tu gérer ici ? Un nom et une ligne pour chacune. "Une seule" ou "pas encore créée" conviennent très bien. » S'il y en a plusieurs : laquelle est la principale. → un domaine par entreprise
4. **Où elle en est.** Pour l'activité principale : « Une idée, pas encore de client » · « Mes premiers clients » · « Des ventes régulières » · « Une activité installée que je veux faire grandir ». → le niveau : `starter`, `structuration`, `croissance`, `scale`
5. **Ce qu'elle vend.** « Qu'est-ce que tu vends, ou que tu veux vendre, et à qui ? » → `departements/produits/offres.md`, `departements/clients/personas.md`
6. **Ce qui lui pèse.** « Qu'est-ce qui te prend le plus de temps ou te pèse le plus ? » (trouver des clients, créer du contenu, l'administratif…) → le choix des casquettes, `moi/problematiques.md`
7. **Ses chantiers.** « Sur quoi travailles-tu en ce moment ? 3 chantiers au plus, et lequel est le plus important. » → un projet par chantier ; les autres deviennent des idées
8. **Ses outils et son niveau.** « Quels outils utilises-tu tous les jours ? » puis « Ton niveau avec la technique ? » : « Je n'ouvre jamais de terminal » (`debutant`) · « Je bricole » (`bricoleur`) · « Je suis développeur » (`developpeur`) → `departements/gestion/outils.md`
9. **Son assistant.** « Comment veux-tu que ton assistant s'appelle ? » (Jarvis par défaut) · « Il te tutoie ou te vouvoie ? » · « Court et direct, ou détaillé ? » · « Fais tout pour moi et ne me demande que l'essentiel » (`autonome`) ou « Pas à pas » (`pas-a-pas`) · « Y a-t-il des choses qu'il ne doit jamais faire sans te demander ? »
10. **Sa première victoire.** « Si ton assistant pouvait te retirer une tâche dès cette semaine, laquelle ? » → la première ligne de la feuille de route du projet concerné

## Les casquettes à proposer

Selon le niveau, le moteur installe d'office `ceo`, `marketing` et `assistant-direction`. Ajuste avec ses réponses, sans dépasser 5 casquettes le premier jour : le contenu lui pèse → `contenu` ; la vente → `ventes` ; l'administratif → `juridique` ; la technique → `tech-ia` ; elle crée une formation → `pedagogie` ; elle anime une communauté → `communaute`.

## Les consentements 🔐

Explique d'abord, en trois phrases : « Ton Brain peut aussi t'aider sur ta vie hors du travail. Ces parties sont facultatives. Elles restent sur ton ordinateur, chiffrées dans tes sauvegardes, et ne partent jamais en clair ailleurs. Une précision honnête : quand ton assistant travaille sur un de ces sujets, le texte utile est envoyé au fournisseur d'IA, comme pour toute conversation. Tu pourras changer d'avis à tout moment. »

Puis, **une partie à la fois** : l'activer ? (oui / non / plus tard). Si oui : « Ton assistant peut-il en parler de lui-même, ou seulement quand tu le demandes ? » (`librement` / `sur-demande`).

| Clé | Ce que c'est |
| --- | --- |
| `sante` | énergie, sport, sommeil, habitudes |
| `vie-perso` | maison, famille, proches, voyages |
| `finances` | budget personnel, abonnements, échéances administratives |
| `patrimoine` | immobilier, placements, bilan |
| `introspection` | ikigai, valeurs, croyances limitantes, blocages (et l'astrologie si elle le souhaite) |
| `fonctionnement` | état d'esprit, ce qui la motive ou la freine |
| `voix-off` | enregistrer sa voix pour la poser sur ses contenus |

Ne pousse jamais. « Plus tard » est une très bonne réponse.

## Son écriture

« Quand ton assistant écrit pour toi (mails, posts), que fait-il de ton orthographe ? » : `garder` (ton écriture telle quelle, fautes comprises, pour que tes messages restent les tiens) · `leger` (il corrige seulement ce qui gêne la compréhension) · `corriger` (il corrige tout).

## Le format du profil

Écris ce fichier JSON (dans le dossier temporaire du système), puis passe-le au moteur avec `--profil @<chemin>` :

```json
{
  "prenom": "Léa",
  "assistant": "Jarvis",
  "activite": "Coach en reconversion",
  "ville": "Nantes",
  "langue": "français",
  "tutoiement": true,
  "style": "court et direct",
  "autonomie": "autonome",
  "niveau_technique": "debutant",
  "jamais_sans_accord": ["envoyer un message en mon nom", "publier", "payer", "supprimer"],
  "ecriture": "leger",
  "budget_mensuel": 20,
  "domaines": [
    {
      "nom": "Coaching Léa",
      "resume": "Accompagner les salariés vers l'indépendance",
      "niveau": "starter",
      "casquettes": ["ceo", "marketing", "assistant-direction"],
      "projets": [{ "nom": "Lancer mon programme 6 semaines", "modele": "lancer-offre" }]
    }
  ],
  "consentements": {
    "sante": { "accord": "oui", "parler": "sur-demande" },
    "finances": { "accord": "plus-tard" }
  }
}
```

Modèles de projet : `lancer-offre`, `site-internet`, `aimant-prospects`, `formation-en-ligne`, `systeme-contenu`, `accueil-client`, `automatisation`, `vierge`.
Casquettes : `ceo`, `marketing`, `ventes`, `produit`, `finances`, `operations`, `strategie`, `contenu`, `copywriter`, `communaute`, `relation-client`, `assistant-direction`, `pedagogie`, `tech-ia`, `juridique`.
`budget_mensuel` est le plafond de dépense d'IA des routines, en dollars (la monnaie dans laquelle l'usage de l'IA est compté) : demande-le, 20 par défaut.
