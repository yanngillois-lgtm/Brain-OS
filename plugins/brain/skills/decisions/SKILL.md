---
name: decisions
description: Tient le journal des décisions avec leurs raisons et les options écartées, et le relit avant de proposer un changement. À utiliser pour « on a décidé… », « je choisis… », « pourquoi a-t-on décidé… ? », « on revient sur cette décision ».
---

# Les décisions

## Noter une décision

1. Trouve le `decisions.md` qu'elle concerne : celui du projet, sinon du domaine. Une décision qui la concerne elle seule va dans `00_systeme/moi/memoire.md`, étiquette `[fait]`.
2. Ajoute en haut du journal :

```markdown
## AAAA-MM-JJ Titre court
- statut: active
- Décision : ce qui a été décidé
- Pourquoi : la raison, dans ses mots
- Options écartées : lesquelles, et pourquoi
- Concerne : projets, départements, casquettes
```

3. Si la décision change un fait (un prix, une offre, une date), mets à jour le département concerné : un fait, un seul endroit.
4. Si elle crée du travail, ajoute les tâches (skill `a-faire`).

Si la raison manque, demande-la en une question : c'est elle qui rend la décision utile plus tard.

## Revenir sur une décision

Ne réécris jamais l'ancienne. Écris la nouvelle au-dessus, et sur l'ancienne : `- statut: remplacée par AAAA-MM-JJ Titre de la nouvelle`.

## Avant de proposer un changement

Relis le `decisions.md` du projet et du domaine. Si ta proposition contredit une décision active, dis-le : « Tu avais décidé X le … parce que … . Tu veux revenir dessus ? »

## « Pourquoi a-t-on décidé… ? »

Réponds avec la date, la raison et les options écartées. Si rien n'est noté, dis-le : n'invente pas une raison.
