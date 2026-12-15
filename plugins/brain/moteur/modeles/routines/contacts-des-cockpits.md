---
type: routine
nom: contacts-des-cockpits
quand: toutes-les 1h 07:00-21:00
ou: ordi
prevenir: fichier
validation: oui
moteur: contacts synchroniser
actif: oui
cree: {{date}}
---

Met à jour la copie des contacts de chaque cockpit relié, même quand l'interface est fermée : nouveaux contacts, contacts retirés, et qui accepte ou non de recevoir tes emails. Ne prévient que s'il y a du nouveau, avec des nombres et jamais un nom. Rien n'est écrit dans le cockpit. Aucune IA n'est utilisée.
