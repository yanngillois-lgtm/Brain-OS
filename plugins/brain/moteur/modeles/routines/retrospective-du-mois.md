---
type: routine
nom: retrospective-du-mois
quand: chaque-mois 1 09:00
ou: ordi
prevenir: fichier, telegram
validation: oui
budget: 0.60
actif: oui
cree: {{date}}
---

Avec le skill `retrospective`, écris la rétrospective du mois qui vient de finir. Puis lance le check complet (`node 00_systeme/moteur/brain.mjs check --rapport`) et propose, sans rien faire, le petit nettoyage du mois. Ta notification résume le mois en 3 phrases et donne le score de santé.
