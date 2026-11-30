---
type: routine
nom: sauvegarde-chiffree
quand: chaque-jour 12:30
ou: ordi
prevenir: fichier
validation: oui
moteur: sauvegarde creer
actif: non
cree: {{date}}
---

Crée une sauvegarde chiffrée complète dans le dossier choisi (cloud chiffré ou disque). S'active quand le lieu de sauvegarde est réglé avec le skill `sauvegarde-chiffree`. Aucune IA n'est utilisée.
