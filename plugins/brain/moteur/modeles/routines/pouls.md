---
type: routine
nom: pouls
quand: toutes-les 30min 08:00-20:00
ou: ordi
prevenir: fichier, telegram
validation: oui
budget: 0.10
actif: oui
cree: {{date}}
---

Fais ton tour avec le skill `pouls`. Le moteur prévient déjà tout seul des événements (rendez-vous, anniversaires, échéances, accords, sauvegardes, routines en échec : les alertes) : ne les redis pas.  lis `00_systeme/pouls.md` s'il existe, sinon vérifie les tâches dont l'échéance est aujourd'hui ou dépassée, les missions en cours bloquées et les outils expirés. Si quelque chose compte, fais d'abord le travail et enregistre-le comme une relance préparée (`relances preparer`) : le moteur la signalera. Ne préviens directement que pour une panne du Brain. Sinon, NOTIFICATION: RIEN.
