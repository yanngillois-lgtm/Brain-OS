---
type: routine
nom: budget-ia
quand: chaque-jour 18:30
ou: ordi
prevenir: fichier, telegram
validation: oui
moteur: budget
actif: oui
cree: {{date}}
---

Compare la dépense d'IA du mois au plafond choisi. Prévient à 80 %, et suspend les routines à 100 %. Aucune IA n'est utilisée.
