---
name: installer-webinaire
description: Installe le serveur de webinaire de Brain OS sur le petit serveur (VPS) de la personne, avec son adresse en https, sa clé de régie et l'envoi des mails, puis le relie à Jarvis. À utiliser pour « installe mon serveur de webinaire », « je veux faire des webinaires », « règle les mails de mon serveur de webinaire », « mets à jour mon serveur de webinaire », « mon serveur de webinaire ne répond plus ».
---

# Installer le serveur de webinaire

`brain` désigne `node 00_systeme/moteur/brain.mjs`. `serveur.mjs` désigne `plugins/brain/moteur/webinaire/serveur.mjs` dans le kit Brain OS posé sur le serveur.

## Ce que c'est, et ce que ça coûte

Les participants d'un webinaire ouvrent une page sur internet. Jarvis ne se voit que depuis l'ordinateur : il faut donc un programme qui tourne en permanence ailleurs. C'est le **serveur de webinaire** : un petit programme (Node seul, aucune base de données) qui sert la page d'inscription, la salle et le replay, et que Jarvis pilote à distance avec une clé.

Dis-le avant de commencer :
- il faut un **VPS** (quelques euros par mois chez un hébergeur) et un **nom de domaine** à elle. Tu ne connais pas les prix du jour : vérifie-les avec elle, et elle paie elle-même ;
- la **vidéo** ne passe pas par ce serveur : le direct est un direct YouTube affiché dans sa salle. C'est ce qui permet des centaines de participants sur un petit serveur ;
- les **mails** de rappel passent par un service d'envoi (Brevo ou Resend) où elle crée son compte. Sans lui, tout marche sauf les mails.

## Le protocole

Tu guides, elle tape ce qui touche à ses comptes. Une étape à la fois, avec son accord.

1. **Le serveur.** Pas encore de VPS, ou pas encore sécurisé : fais d'abord les étapes 1 à 3 du skill `deployer-vps` (utilisateur `brain`, SSH par clé, pare-feu, mises à jour, Node 20 ou plus, git). Le Brain lui-même n'a pas besoin d'être sur le serveur.
2. **L'adresse.** Elle choisit un sous-domaine, par exemple `webinaire.son-site.fr`, et crée chez son registraire un enregistrement **A** qui pointe vers l'adresse IP du VPS. Vérifie avec `nslookup` avant de continuer.
3. **Le programme.** Sur le serveur, avec l'utilisateur `brain` :
   `git clone --depth 1 https://github.com/yanngillois-lgtm/Brain-OS.git ~/brain-os-kit`
4. **La clé de régie.** `node ~/brain-os-kit/plugins/brain/moteur/webinaire/serveur.mjs cle` affiche la clé **une seule fois**. Elle la copie elle-même ; tu ne la lis pas, elle ne va ni dans la conversation ni dans le Brain. Le serveur n'en garde que l'empreinte. Relancer la commande crée une clé neuve et annule l'ancienne.
5. **Le service.** Un service `systemd` qui redémarre tout seul (fichier `/etc/systemd/system/brain-webinaire.service`) :
   ```
   [Unit]
   Description=Brain OS - serveur de webinaire
   After=network-online.target
   [Service]
   User=brain
   Environment=BRAIN_WEBINAIRE_PROXY=1
   ExecStart=/usr/bin/node /home/brain/brain-os-kit/plugins/brain/moteur/webinaire/serveur.mjs
   Restart=always
   NoNewPrivileges=true
   ProtectSystem=strict
   ReadWritePaths=/home/brain/.brain-os
   [Install]
   WantedBy=multi-user.target
   ```
   Puis `sudo systemctl enable --now brain-webinaire`. Le programme écoute seulement sur `127.0.0.1:4180` : il n'est pas ouvert sur internet tant que l'étape suivante n'est pas faite.
6. **Le https.** Installe Caddy (il obtient et renouvelle le certificat tout seul). Dans `/etc/caddy/Caddyfile` :
   ```
   webinaire.son-site.fr {
       reverse_proxy 127.0.0.1:4180
   }
   ```
   Ouvre les deux ports du web, et seulement eux : `sudo ufw allow 80,443/tcp`, puis `sudo systemctl reload caddy`. L'interface de Jarvis, elle, reste fermée.
7. **Le contrôle.** `curl https://webinaire.son-site.fr/sante` doit répondre `{"ok":true}`.
8. **Relier Jarvis.** Dans l'interface, page **Webinaires** : elle colle l'adresse et la clé de régie, puis « Relier ». `brain webinaire etat` doit montrer le serveur relié.
9. **Les mails** (peut attendre). Elle crée son compte chez Brevo ou Resend, y **authentifie son domaine** (les enregistrements SPF et DKIM que le service lui donne : sans eux, les mails finissent en indésirables), et crée une clé d'envoi. Sur le serveur : `node ~/brain-os-kit/plugins/brain/moteur/webinaire/serveur.mjs courrier brevo` (ou `resend`) : elle colle la clé, qui ne s'affiche pas. Dans Jarvis › Webinaires › « Mon serveur de webinaire », elle note le nom et l'adresse d'expédition, puis « Envoyer un essai » vers sa propre adresse. Vérifie avec elle la limite d'envois par jour de son offre : un webinaire de 300 inscrits avec 4 mails cochés, c'est 1 200 mails.
10. **La fiche.** Écris `00_systeme/outils/serveur-webinaire.md` : l'hébergeur, l'adresse, la date, le service de mails, où sont rangés les accès (jamais les accès eux-mêmes).

## Entretenir

- **Mettre à jour** : `cd ~/brain-os-kit && git pull && sudo systemctl restart brain-webinaire`. Jamais pendant un direct. La page Webinaires affiche la version du serveur.
- **Ce qui est gardé** : `~/.brain-os/webinaire-serveur/` sur le serveur (webinaires, inscrits, messages). Ce sont des données personnelles : voir plus bas.
- **Il ne répond plus** : `systemctl status brain-webinaire`, `journalctl -u brain-webinaire -n 50`, `systemctl status caddy`, puis le pare-feu et l'enregistrement DNS.
- **Arrêter** : `sudo systemctl disable --now brain-webinaire`, retirer le bloc du Caddyfile, « Délier ce serveur » dans Jarvis. Pour tout effacer, elle supprime le dossier `~/.brain-os/webinaire-serveur/` elle-même.

## Les données des inscrits

Elle est responsable des données de ses inscrits (prénom, mail, présence). Dis-lui :
- la page d'inscription demande l'accord de la personne, et chaque mail porte un lien pour ne plus en recevoir ;
- elle doit dire dans sa politique de confidentialité ce qu'elle garde et combien de temps ;
- un webinaire retiré garde ses inscrits sur le serveur : pour les effacer vraiment, `brain` ne le fait pas tout seul, c'est elle qui le demande (une personne à la fois depuis la page Inscrits, ou tout le webinaire une fois retiré) ;
- si elle a le pack ERP, le skill `rgpd-clients` l'aide à tenir son registre.

## Règles

- Aucune clé dans la conversation, dans le Brain ou dans un fichier du dépôt : la clé de régie va dans Jarvis, la clé d'envoi reste sur le serveur.
- Deux ports ouverts, 80 et 443, et rien d'autre. Pas de panneau d'administration public.
- Tu ne crées pas de compte, tu ne paies pas et tu ne changes pas son DNS à sa place.
- Tu n'annonces pas un prix ou une limite que tu n'as pas vérifiés avec elle le jour même.
