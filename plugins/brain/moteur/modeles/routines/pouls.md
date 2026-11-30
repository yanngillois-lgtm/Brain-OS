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

Fais ton tour avec le skill `pouls` : lis `00_systeme/pouls.md` s'il existe, sinon vérifie les tâches dont l'échéance est aujourd'hui ou dépassée, les missions en cours bloquées et les outils expirés. Ne dérange le dirigeant que si quelque chose compte vraiment : sinon, NOTIFICATION: RIEN.
