---
type: routine
nom: test-de-restauration
quand: chaque-trimestre 2 10:00
ou: ordi
prevenir: fichier, telegram
validation: oui
moteur: sauvegarde tester
actif: non
cree: {{date}}
---

Rouvre vraiment la dernière sauvegarde chiffrée et vérifie chaque fichier. S'active avec la routine `sauvegarde-chiffree`. Aucune IA n'est utilisée.
