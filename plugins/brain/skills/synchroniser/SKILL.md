---
name: synchroniser
description: Enregistre l'état du Brain et l'envoie sur sa copie GitHub privée, après avoir vérifié qu'aucun secret ni aucune partie sensible ne part en clair. À utiliser pour « sauvegarde », « envoie sur GitHub », en fin de session, ou pour créer la copie GitHub privée.
---

# Synchroniser

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

## En temps normal

`brain synchroniser`

Le moteur, dans l'ordre :
1. vérifie que les parties sensibles sont exclues de git, et retire du suivi celles qui s'y seraient glissées ;
2. scelle les parties sensibles dans `sauvegardes/sensibles.coffre` (chiffré : c'est cette version-là qui part) ;
3. cherche un secret dans les fichiers à envoyer ;
4. enregistre et envoie.

Réponds en une ligne : « Sauvegardé. » Ne détaille que s'il y a un problème.

## Si des secrets sont trouvés

Rien n'est parti. Pour chaque fichier signalé (le moteur donne le chemin et la ligne, jamais la valeur) :
1. ouvre-le et retire la valeur : une clé reste dans l'outil qui la garde ;
2. relance `brain synchroniser`.

Si le secret était déjà parti lors d'un envoi précédent, dis-lui qu'il faut le **changer** dans l'outil concerné : le retirer du fichier ne suffit pas, l'historique le garde.

## Créer la copie GitHub privée

1. Vérifie `gh auth status`. Pas connectée : elle lance `gh auth login` et suit son navigateur.
2. Avec son accord : `gh repo create <nom-du-brain> --private --source . --remote origin`. **Toujours privé.**
3. `brain synchroniser`.

Dis-lui : la copie GitHub garde l'historique de son travail. Les parties sensibles n'y sont que sous forme chiffrée. GitHub peut techniquement lire le reste : c'est pour ça que le plus personnel passe par le coffre.

## Si l'envoi échoue

Le travail est enregistré sur l'ordinateur ; seul l'envoi a échoué. Causes fréquentes : pas d'internet, connexion GitHub expirée (`gh auth login`), ou la copie en ligne a changé depuis un autre appareil (`git pull --rebase`, puis relancer). Explique en une phrase et propose la solution.
