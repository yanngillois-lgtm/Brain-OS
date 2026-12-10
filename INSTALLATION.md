# Installer Brain OS

Compte 15 minutes. Tu n'as rien à connaître en technique : ton assistant fait les étapes avec toi, et demande ton accord avant chacune.

## 1. Ce qu'il te faut

| | Pourquoi | Comment l'avoir |
| --- | --- | --- |
| **Claude Code** | c'est lui qui fait tourner ton assistant | [claude.com/claude-code](https://claude.com/claude-code), avec ton abonnement Claude |
| **Node.js 20 ou plus** | le moteur de Brain OS | Windows : `winget install OpenJS.NodeJS.LTS` · Mac : `brew install node` |
| **Git** | les sauvegardes | Windows : `winget install Git.Git` · Mac : `brew install git` |
| **L'accès au dépôt Brain OS** | pour télécharger le kit | il t'est donné avec ta formation |

Pour vérifier, ouvre un terminal (Windows : touche Windows, tape « Terminal » · Mac : Cmd+Espace, tape « Terminal ») et tape :

```bash
claude --version
node --version
git --version
```

Chaque ligne doit répondre par un numéro de version. S'il en manque une, ne t'inquiète pas : ton assistant te proposera de l'installer.

## 2. Ajouter Brain OS à Claude Code

Dans le terminal :

```bash
claude plugin marketplace add yanngillois-lgtm/Brain-OS
claude plugin install brain@brain-os
```

## 3. Lancer l'installation

Tape `claude` pour ouvrir Claude Code, puis écris :

> installe mon Jarvis

Ce qui se passe ensuite :

1. **Dix questions** sur toi, tes activités, ce qui te pèse, et le nom que tu veux donner à ton assistant.
2. **Tes accords**, un par un, pour les parties sensibles (santé, vie perso, finances, patrimoine, introspection, voix). « Plus tard » est une bonne réponse.
3. **Le récapitulatif** de ce qui va être créé. Rien ne se crée avant ton oui.
4. **Ton Brain** est créé, par défaut dans `Documents/Brain OS`.
5. **Le coffre-fort** : la clé de chiffrement, et un **kit de récupération à imprimer**. Garde-le hors de l'ordinateur : sans lui, une sauvegarde chiffrée est illisible pour toujours.
6. **La sauvegarde** : une copie chiffrée sur un disque ou ton cloud, et une copie GitHub privée.
7. **Les routines** (le brief du matin, la sauvegarde du soir…) et **ton interface**, avec un raccourci sur le bureau.

## 4. Les trois phrases à connaître

Ouvre Claude Code **dans le dossier de ton Brain**, et dis :

- **« mon brief »** — ce qui compte aujourd'hui
- **« 💡 j'ai une idée… »** — elle est rangée au bon endroit, et ressortira au bon moment
- **« à demain »** — ton assistant note la session et sauvegarde

Et **« on commence ? »** lance ta première semaine guidée.

## 5. Ajouter un pack

```bash
claude plugin install brain-entreprise@brain-os
```

Les packs : `brain-entreprise`, `brain-erp`, `brain-24h`, `brain-studio`, `brain-croissance`, `brain-webinaire`, `brain-vie`. Le détail est dans le [README](README.md#les-packs).

## Si quelque chose bloque

| Ce que tu vois | Ce qu'il faut faire |
| --- | --- |
| `claude : commande introuvable` | Claude Code n'est pas installé, ou le terminal doit être fermé puis rouvert |
| L'ajout du dépôt est refusé | ton compte GitHub n'a pas encore l'accès : écris au support de ta formation avec ton identifiant GitHub |
| « Node 20 ou plus est nécessaire » | mets Node à jour avec la commande du tableau ci-dessus |
| L'installation s'est arrêtée en route | rouvre Claude Code dans le dossier du Brain et dis « reprends l'installation » |
| L'interface ne s'ouvre pas | dis « lance l'interface » ; si le port est pris, ton assistant en choisit un autre |
| Autre chose | dis « diagnostic » : ton assistant prépare un rapport anonyme (des chiffres, jamais tes contenus) à envoyer au support |

## Mettre à jour

Ton assistant te prévient quand une nouvelle version existe. Dis **« mets à jour Brain OS »** : il te montre ce qui change et te laisse choisir, élément par élément. Tes fichiers ne sont pas touchés, et « reviens à la version d'avant » fonctionne.

## Changer d'ordinateur

Sur le nouvel ordinateur : installe Claude Code, Node et Git, ajoute Brain OS (étape 2), récupère ta copie GitHub privée, puis dis « restaure mon Brain » avec ton kit de récupération sous la main.

## Tout arrêter

Dis **« désinstalle Brain OS »**. Ton assistant te montre l'inventaire de ce qui existe (ordinateur, sauvegardes, GitHub, serveur), te demande de taper une phrase précise, attend 24 heures, puis efface ce qui est sur ton ordinateur et te donne la marche à suivre exacte pour ce qui est chez GitHub, ton cloud ou ton hébergeur. Tu repars avec un certificat.
