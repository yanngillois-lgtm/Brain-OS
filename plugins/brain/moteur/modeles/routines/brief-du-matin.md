---
type: routine
nom: brief-du-matin
quand: chaque-jour 07:30
ou: ordi
prevenir: fichier, telegram
validation: oui
budget: 0.30
actif: oui
cree: {{date}}
---

Prépare le brief du matin avec le skill `brief-du-matin` : la date, les 3 priorités du jour (tableau `taches`), les échéances proches, ce qui a tourné cette nuit (tableau `executions`), les alertes du jour (`node 00_systeme/moteur/brain.mjs alertes brief`) et les notifications non lues. Le lundi, ajoute l'idée la plus mûre du tableau `idees`. Écris-le dans `04_espace-de-travail/brief.md` (remplace celui d'hier). Ta notification est le brief en 3 phrases.
