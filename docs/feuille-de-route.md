# Feuille de route

## Ce que la version 1.0 ne fait pas encore

Dit franchement, pour que personne ne le découvre en route.

### À valider sur de vraies machines
- **Windows et macOS** : le moteur est testé automatiquement sous Linux. La planification des routines (Planificateur de tâches de Windows, `launchd` sur Mac) et le lancement de Claude Code depuis une routine sont écrits pour ces systèmes mais restent à valider sur une vraie machine de chaque type.
- **Une installation complète dans Claude Code**, de la première question au premier brief, avec une vraie personne.
- **Telegram** en conditions réelles (le code est testé jusqu'à l'appel au service).
- **La voix locale** (Whisper et Piper) : le branchement existe, il a été testé avec des programmes de substitution, pas avec les vrais outils.

### Écarts avec le tableau blanc
- **Les tableaux sont des fichiers `.jsonl`**, pas une base SQLite : lisibles, sans dépendance, faciles à sauvegarder. SQLite pourra venir si les volumes le demandent.
- **Les « agents-types »** (recherche, scénario, visuels, planning, comptes, formation, communauté) sont des **modèles** que l'assistant utilise pour créer un agent, pas des skills séparés.
- **La désinstallation** efface ce qui est sur l'ordinateur et donne la marche à suivre exacte pour GitHub, le cloud et le serveur. Elle ne supprime pas elle-même chez des tiers.
- **Les mises à jour** proposent élément par élément les routines, les modèles et les packs. Les améliorations des skills arrivent avec la version, d'un bloc.
- **WhatsApp** : un guide de mise en place avec l'API officielle, pas encore de branchement au moteur. Telegram est le canal prêt.
- **Les vocaux sur le téléphone** ne sont pas lus : texte seulement.
- **L'interface** affiche et permet d'ajouter une idée ou une tâche, de changer un statut, de parler à l'assistant. Elle ne modifie pas encore les routines ni les agents : ça se fait en parlant à l'assistant.
- **Les maisons astrologiques** sont en signes entiers (pas de Placidus).

## Ensuite

1. Valider sous Windows et macOS, corriger ce qui ressort.
2. La partie « système » du Vault Obsidian de l'auteur (processus, frameworks, workflows) : la relier sans doublon avec `connaissances` et `ecosysteme-ia`.
3. WhatsApp par l'API officielle, branché au moteur.
4. Les vocaux Telegram, transcrits localement.
5. Une voix de synthèse plus naturelle, en option.
6. Un pack « community manager » branché sur la banque de contenus et la veille.
7. Les agents de pilotage sauvegardés et rejouables (l'alternative aux nœuds d'un outil d'automatisation) : aujourd'hui, une routine et un agent font ce travail ; un format de « flux » en plusieurs étapes reste à écrire.
8. Un audit de sécurité par un tiers avant une diffusion large.
