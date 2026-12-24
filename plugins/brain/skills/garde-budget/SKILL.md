---
name: garde-budget
description: Suit ce que coûtent les routines et les agents en IA, alerte à 80 % du plafond mensuel et suspend les routines à 100 %. À utiliser pour « où en est mon budget IA ? », « combien ça me coûte ? », « change mon plafond », « quelle routine coûte le plus ? ».
---

# Le garde-fou budget

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

## Voir

`brain budget` : la dépense du mois, le plafond, le pourcentage. Pour le détail : `brain donnees lister executions`, regroupé par routine. Présente : le total, les 3 routines les plus coûteuses, et une proposition si c'est élevé (espacer le pouls, raccourcir une demande, passer une routine en « à la demande »).

Ce compteur ne voit que ce que le moteur lance (routines, téléphone, interface). Les conversations qu'elle a directement avec son assistant dépendent de son abonnement ou de son compte : dis-le pour ne pas la laisser croire que tout est compté.

## Le budget de chaque agent

À côté du budget IA du mois (en dollars), chaque agent a son propre garde-fou, **en euros**, sur les coûts que ses missions déclarent :

- **par mission** : le `budget` de sa fiche, recopié dans chaque mission à sa création (changer la fiche ne change pas une mission ouverte) ;
- **par mois** : `budget_mois` dans sa fiche, vide par défaut (pas de plafond).

À 80 %, une notification la prévient. À 100 %, la mission ne démarre plus d'étape (finir celle en cours et clore restent possibles) et l'agent n'ouvre plus de mission ce mois-ci.

- Voir : `brain agent budget` (tous), `brain agent budget <nom>`, `brain mission budget --mission …` ; ou la page **Équipe** de l'interface.
- Régler : `brain agent budget <nom> --mission 0.50 --mois 10` (0 = pas de plafond du mois), `brain mission budget --mission … --montant 1.50` ; ou « Régler » dans la page Équipe. C'est à elle de décider : tu proposes, le contrôle des actions lui demande, une routine ne peut pas.

## Régler

- Le plafond du mois : `budget_mensuel` dans `00_systeme/brain.json`, **en dollars** (c'est la monnaie dans laquelle l'usage de l'IA est compté). `0` = pas de plafond (déconseillé).
- Le coût maximum d'une routine : `brain routines regler <nom> --budget 0.20`.

## Ce qui se passe tout seul

- **80 %** : la routine `budget-ia` la prévient.
- **100 %** : les routines qui utilisent l'IA sont suspendues jusqu'au mois suivant, ou jusqu'à ce qu'elle relève le plafond. Les routines « aucune IA » (sauvegarde, check rapide, mises à jour) continuent.

## Quand le quota est atteint ou sans internet

Si un modèle local est installé (par exemple avec Ollama), propose-le pour les tâches simples : c'est gratuit et ça reste sur l'ordinateur, mais c'est moins capable. Ne l'installe pas sans qu'elle le demande : c'est plusieurs gigaoctets.

## Conseil pour un serveur

Des agents qui tournent 24 h/24 sur un serveur utilisent une clé d'API avec **un plafond de dépense réglé chez le fournisseur**, pas son abonnement personnel.
