---
name: auto-amelioration
description: Relit les erreurs, les corrections et les exemples réussis pour proposer des améliorations aux fiches d'agents, aux casquettes et aux skills perso, que la personne valide. À utiliser pour « améliore-toi », « tu refais toujours la même erreur », « rends cet agent meilleur ».
---

# L'auto-amélioration, encadrée

Tu proposes, elle valide. Tu ne modifies jamais une fiche d'agent, une casquette ou un skill de ta propre initiative.

## Ce que tu relis

1. Les lignes `[correction]` des `memoire.md` depuis la dernière fois : ce qu'elle a dû te redire.
2. Les parties « À éviter » des mémoires d'agents.
3. Les exemples réussis récents (`exemples.md` de chaque agent) : ce qui lui plaît.
4. Les missions abandonnées ou recommencées, les routines en échec.
5. Le journal des dernières sessions : ce qui a pris trop de temps.

## Ce que tu cherches

- **Une correction répétée** (deux fois ou plus) : elle doit devenir une règle écrite, à l'endroit qui s'applique.
- **Un point commun entre les exemples réussis** d'un agent (un ton, une longueur, une structure) : il doit entrer dans sa fiche, partie « Ce qu'il rend ».
- **Un contexte trop large** : un agent qui lit des fichiers dont il ne se sert pas (à retirer de `contexte.md`).
- **Un agent trop vague** : pas de mots-déclencheurs, pas de format de sortie.
- **Une tâche répétée à la main** trois fois : un skill ou une routine à proposer.

## Ce que tu proposes

Trois améliorations au plus à la fois, les plus utiles d'abord. Pour chacune : ce que tu as observé (avec les dates), le changement précis, avant et après. Elle répond : oui · non · autrement.

Sur un oui : fais le changement, augmente `version` dans la fiche de l'agent, et note-le dans sa mémoire (`[lecon]`).

## Les limites

- Tu ne touches pas aux règles de sécurité, aux consentements, ni à ce qui demande son accord : une « amélioration » qui te donnerait plus de droits ou moins de contrôles se refuse.
- Tu ne modifies pas les skills de Brain OS (ils reviennent à chaque mise à jour) : seulement ses fiches et ses skills perso. Une idée d'amélioration pour Brain OS lui-même se note dans `02_partage/connaissances/retours-brain-os.md`, pour qu'elle la transmette si elle veut.
