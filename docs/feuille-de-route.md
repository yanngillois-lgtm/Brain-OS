# Feuille de route

## Ce que la version 1.0 ne fait pas encore

Dit franchement, pour que personne ne le découvre en route.

### Ce qui est vérifié automatiquement
À chaque envoi, sur **Linux, macOS et Windows** (machines de GitHub, Node 20 et 22) : l'installation d'un Brain, les agents et les missions, les tableaux, les consentements, le coffre et la restauration, la synchronisation, les routines, les mises à jour, l'interface, la désinstallation — et la **planification réelle** des routines (cron, `launchd`, Planificateur de tâches de Windows, y compris sur batterie).

### Ce qui reste à valider avec une vraie personne
- **Le contrôle des actions dans une vraie session Claude Code** (version 1.1). Les tests lui envoient exactement ce que Claude Code envoie à un hook, sur les trois systèmes, et vérifient sa réponse. Ce qui n'a pas été vu tourner : Claude Code qui appelle réellement le hook, la demande d'accord qui s'affiche, une consigne permanente qui laisse passer une action dans une routine, et la lecture d'une application par une routine.
- **Les packs et les plugins sur le poste d'un élève** (version 1.2). Installer, lister, mettre à jour et retirer un pack par le moteur a été joué avec le vrai Claude Code (2.1.332) sous Linux, le kit étant ajouté depuis un dossier. Reste à voir : la même chose depuis le dépôt GitHub privé, sous Windows et macOS (les tests automatiques y utilisent un Claude Code de substitution). Si la commande `claude` n'est pas accessible (application de bureau seule), l'interface donne la ligne à copier.
- **L'accès au dépôt privé depuis le poste d'un élève** : la vérification des mises à jour utilise `git` avec le compte GitHub de l'ordinateur. Un élève non invité voit « dépôt injoignable », sans plus.
- **Une installation complète dans Claude Code**, de la première question au premier brief. Les skills n'ont pas encore été joués de bout en bout par un élève.
- **L'assistant lancé par une routine** : les options de Claude Code utilisées existent et sont acceptées, mais aucun appel réel n'a été fait depuis le moteur (les tests utilisent un assistant de substitution).
- **Telegram** en conditions réelles (le code est testé jusqu'à l'appel au service).
- **Les cockpits d'entreprise** (version 1.3) : testés avec un faux cockpit local qui parle le contrat `cockpit-bridge/1`, pas encore avec un cockpit publié sur internet (premier branchement prévu : le cockpit de yann-assistant-web.fr). Le contrat v1 ne permet ni de confier une mission au Super Agent, ni de lire le fil des événements : ce sera `cockpit-bridge/2`.
- **La voix** : la lecture et la dictée du navigateur dépendent du navigateur de chacun ; la voix locale (Whisper, Piper) a été testée avec des programmes de substitution, pas avec les vrais outils.

### Écarts avec le tableau blanc
- **Les tableaux sont des fichiers `.jsonl`**, pas une base SQLite : lisibles, sans dépendance, faciles à sauvegarder. SQLite pourra venir si les volumes le demandent.
- **Les « agents-types »** (recherche, scénario, visuels, planning, comptes, formation, communauté) sont des **modèles** que l'assistant utilise pour créer un agent, pas des skills séparés.
- **La désinstallation** efface ce qui est sur l'ordinateur et donne la marche à suivre exacte pour GitHub, le cloud et le serveur. Elle ne supprime pas elle-même chez des tiers.
- **Les mises à jour** proposent élément par élément les routines, les modèles et les packs. Les améliorations des skills arrivent avec la version, d'un bloc.
- **Repris de Nod, pas encore faits** : les statuts des missions (« a besoin de toi », « en attente de quelqu'un », « je revérifie le… »), le point d'étape sur la dépense d'une mission, la mémoire à statuts (mentionné une fois, appris, confirmé, oublié) avec son ménage automatique, les procédures apprises après une tâche difficile, un skill n8n, et l'accord donné depuis Telegram.
- **Pas repris de Nod, volontairement** : le coffre à mots de passe et à cartes bancaires (contraire à la règle « aucun mot de passe dans le Brain »), le navigateur et l'ordinateur propres à l'assistant.
- **WhatsApp** : un guide de mise en place avec l'API officielle, pas encore de branchement au moteur. Telegram est le canal prêt.
- **Les vocaux sur le téléphone** ne sont pas lus : texte seulement.
- **L'interface** affiche et permet d'ajouter une idée ou une tâche, de changer un statut, de parler à l'assistant, d'installer une mise à jour et un pack. Elle ne modifie pas encore les routines ni les agents, et ne retire pas un pack : ça se fait en parlant à l'assistant.
- **Les Brains installés avant la 1.2.0** cherchent encore une étiquette de version : leur première mise à jour passe par « mets à jour Brain OS » dans Claude Code.

## Ensuite

1. Faire installer Brain OS par deux ou trois élèves volontaires, sous Windows et sous Mac, et corriger ce qui ressort.
2. La partie « système » du Vault Obsidian de l'auteur (processus, frameworks, workflows) : la relier sans doublon avec `connaissances` et `ecosysteme-ia`.
3. WhatsApp par l'API officielle, branché au moteur.
4. Les vocaux Telegram, transcrits localement.
5. Une voix de synthèse plus naturelle, en option.
6. Un pack « community manager » branché sur la banque de contenus et la veille.
7. Les agents de pilotage sauvegardés et rejouables (l'alternative aux nœuds d'un outil d'automatisation) : aujourd'hui, une routine et un agent font ce travail ; un format de « flux » en plusieurs étapes reste à écrire.
8. Un audit de sécurité par un tiers avant une diffusion large.
9. `cockpit-bridge/2` : confier une mission au Super Agent d'un cockpit depuis le Brain (avec l'accord du dirigeant), le fil des événements, la revue mensuelle multi-entreprise.
