---
name: deployer-vps
description: Installe le Brain sur un petit serveur (VPS Hostinger ou autre) pour que les routines et le canal de messagerie tournent 24 h sur 24, même ordinateur éteint, en gardant le serveur fermé et sécurisé. À utiliser pour « je veux que ça tourne tout le temps », « installe mon Brain sur un VPS », « mon serveur Hostinger », « vérifie mon serveur ».
---

# Le Brain 24 h sur 24

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

## D'abord : en a-t-elle besoin ?

L'ordinateur allumé la journée suffit à la plupart : les routines rattrapent leur retard au démarrage. Un serveur sert si elle veut son brief avant d'allumer l'ordinateur, répondre à Telegram la nuit, ou des routines à heure fixe. C'est quelques euros par mois et une machine de plus à entretenir : dis-le.

## Ce qui change avec un serveur

- **Une copie de son Brain vit chez l'hébergeur.** Par défaut, les parties sensibles (vie perso, finances, introspection) **ne montent pas** : elles restent scellées dans le coffre, et la clé du coffre reste sur son ordinateur.
- **L'abonnement Claude ne suffit pas toujours** pour un usage automatique sur serveur : il faut pouvoir connecter Claude Code sur le serveur (connexion du compte ou clé d'API facturée à l'usage). Vérifie les conditions du moment avec elle, et mets un plafond de dépense (`garde-budget`).

## Le protocole

Tu guides, elle tape ce qui touche à ses comptes. Rien ne se fait sans son accord à chaque étape.

1. **Le serveur.** Un VPS Linux (Ubuntu LTS), la plus petite offre suffit (1 à 2 Go de mémoire). Chez Hostinger : offre « VPS », système Ubuntu. À la création, elle choisit une **clé SSH** plutôt qu'un mot de passe (tu l'aides à la créer sur son ordinateur : `ssh-keygen -t ed25519`). La clé privée ne quitte pas son ordinateur et ne va pas dans le Brain.
2. **Fermer la porte**, tout de suite après la première connexion :
   - créer un utilisateur normal (`brain`), ne plus se connecter en `root` ;
   - SSH par clé seulement (`PasswordAuthentication no`, `PermitRootLogin no`) ;
   - pare-feu : tout fermer sauf SSH (`ufw default deny incoming`, `ufw allow OpenSSH`, `ufw enable`) ;
   - mises à jour de sécurité automatiques (`unattended-upgrades`) ;
   - `fail2ban`.
   **Aucun port ouvert pour le Brain** : l'interface reste sur `127.0.0.1`. Pour la voir depuis son ordinateur : un tunnel SSH (`ssh -L 4173:127.0.0.1:4173 brain@<serveur>`), ou un réseau privé (Tailscale).
3. **Installer** : Node 20 ou plus, git, Claude Code. Connecter Claude Code (elle saisit elle-même ce qu'il faut).
4. **Amener le Brain** : cloner son dépôt GitHub **privé** avec une clé de déploiement en lecture et écriture limitée à ce dépôt (pas son mot de passe GitHub, pas un jeton qui ouvre tous ses dépôts).
5. **Les routines** : `brain routines planifier --installer` sur le serveur, puis **désactive les mêmes routines sur l'ordinateur** pour qu'elles ne tournent pas deux fois (`brain routines regler <nom> --quand a-la-demande`). Note dans `00_systeme/brain.json` que le serveur porte les routines.
6. **Le canal** : le jeton Telegram se range sur le serveur (dossier privé `~/.brain-os/`), puis `brain telegram ecouter` tourne en service (`systemd`, redémarrage automatique).
7. **La synchronisation** : le serveur fait `brain synchroniser` après ses routines ; l'ordinateur récupère avec `git pull` avant de travailler. Un seul endroit écrit à la fois : en cas de conflit, c'est la version de l'ordinateur qui gagne, et tu lui montres ce qui diffère.
8. **Écris la fiche** `00_systeme/outils/serveur.md` : l'hébergeur, l'adresse, l'utilisateur, la date, ce qui tourne dessus, où sont rangés les accès (jamais les accès eux-mêmes).
9. **Si elle utilise Croissance et veut publier ordinateur éteint** : sur le serveur, `brain croissance poste serveur` (une fois) ; elle relie ses comptes dans l'interface du serveur (par le tunnel) ; puis elle choisit « Hybride » dans Croissance → Démarrer. À partir de là, son ordinateur ne publie plus : une seule machine publie. Détail dans le skill `demarrer-croissance`.

## Le contrôle du serveur

« Vérifie mon serveur » : les mises à jour en attente, le pare-feu actif, les ports ouverts (`ss -tlnp` : rien d'autre que SSH ne doit écouter sur l'extérieur), les dernières connexions, l'espace disque, les routines des dernières 24 h, la date de la dernière synchronisation. Une ligne par point, et ce qu'il faut corriger.

## Arrêter

Désactiver le service et les routines, remettre les routines sur l'ordinateur, puis **supprimer le VPS chez l'hébergeur** (elle le fait, depuis son compte) : c'est ce qui efface la copie. Révoquer la clé de déploiement sur GitHub.

## Règles

- Jamais de mot de passe, de clé privée ou de jeton dans le Brain ou la conversation.
- Rien d'exposé sur internet : pas de port ouvert, pas de panneau d'administration public.
- Sur le serveur, l'assistant garde les mêmes limites : il prépare et prévient, il ne publie, n'envoie, ne paie et ne supprime rien sans elle.
- Tu ne connais pas les offres et les prix du jour de l'hébergeur : vérifie-les avec elle au lieu de les annoncer.
