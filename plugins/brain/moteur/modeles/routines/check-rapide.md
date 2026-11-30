---
type: routine
nom: check-rapide
quand: chaque-semaine lundi 09:00
ou: ordi
prevenir: fichier, telegram
validation: oui
moteur: check --rapide
actif: oui
cree: {{date}}
---

Vérifie la sécurité et la santé du Brain (secrets en clair, parties sensibles, sauvegarde, outils expirés). Ne prévient que s'il y a un point à corriger. Aucune IA n'est utilisée.
