---
name: connecter-outil
description: Demande quels outils la personne utilise, les installe et les connecte tout seul, suit leur état, et écrit un pas-à-pas très simple pour ce qui doit être fini à la main. À utiliser pour « connecte mes outils », « connecte Stripe », « mes outils », « avec quoi je fais… ? », « c'est fait » après un pas-à-pas.
argument-hint: "[outil]"
---

# Connecter et suivre les outils

`brain` désigne `node 00_systeme/moteur/brain.mjs`. La liste vit dans `00_systeme/outils/outils.json` (le moteur écrit `README.md` et `05_registre/outils.md` à partir d'elle).

## L'audit (« connecte mes outils »)

1. **Demande** quels outils elle utilise, par famille, avec des cases à cocher si tu as un outil pour ça : paiement · design · notes et documents · mails et agenda · réseaux sociaux · site · compta · formation · automatisation. Reprends ce qu'elle a déjà dit dans `departements/gestion/outils.md`.
2. **Pour chaque outil, trouve la bonne méthode**, dans cet ordre : son outil en ligne de commande officiel ; sinon son connecteur officiel (MCP) ; sinon un connecteur de son application Claude ; sinon rien d'automatique. Vérifie la méthode dans la documentation officielle de l'outil avant d'installer : n'installe jamais un paquet d'origine douteuse.
3. **Installe** avec son accord (une phrase par outil : ce que c'est, d'où ça vient). La connexion se fait **dans son navigateur** : tu lances la commande de connexion, elle se connecte elle-même.
4. **Range** : `brain outils regler "<Outil>" --etat connecte --cli "<commande ou chemin>" --skill <skill> --sert-a "<à quoi il sert pour elle>" --exemples "<phrase 1>|<phrase 2>|<phrase 3>"`. S'il mérite un skill d'utilisation, crée-le dans `03_skills/<outil>/` avec `gerer-skills`.
5. **Teste** avec une commande en lecture seule. ✅ ou 📄.

**L'audit ne s'arrête jamais sur un blocage** : l'outil bloqué va dans le rapport, et tu passes au suivant.

## Quand ça bloque : `00_systeme/outils/a-finir.md`

Clé à créer, paiement, droit d'administrateur, double authentification, pas d'outil officiel… `brain outils regler "<Outil>" --etat a-finir`, puis écris pour cet outil :

- **Pourquoi ça a bloqué**, en une phrase.
- **Le protocole, comme pour un enfant de 5 ans** : une seule action par étape ; ce qu'elle va voir à l'écran ; où cliquer ; les mots exacts des boutons.
- **✅ Comment savoir que c'est réussi.**
- **😕 Quoi faire si ça coince** (par exemple : faire une capture d'écran et te la montrer).

Les écrans changent : vérifie le protocole dans la documentation officielle au moment où tu l'écris, et date-le.

**Jamais de clé ni de mot de passe dans la conversation.** Une clé se colle dans l'outil ou dans le fichier que tu lui indiques, pas dans le fil. Si elle en colle une quand même, ne la recopie nulle part et conseille-lui de la changer.

« C'est fait » : teste, passe l'outil en `connecte`, et raye-le de `a-finir.md`.

## « Mes outils »

Lis `05_registre/outils.md` et présente : chaque outil avec son état (✅ connecté · ⚠️ session expirée · 📄 à finir), le skill qui le pilote, et ses 3 phrases d'exemple.

« Avec quoi je fais ma facture ? » : réponds l'outil et la phrase à dire.

## Le suivi

Le pouls et le check signalent une session expirée (`brain outils regler "<Outil>" --etat expire` quand une commande échoue pour cette raison). Reconnexion : relance la commande de connexion, elle se reconnecte dans son navigateur.

## La stack technique (onglets « Ma stack », « Coûts », « Factures », « Audit » de la page Outils)

Connecter un outil à l'assistant et le suivre dans la stack sont deux choses : la stack dit ce que la personne utilise et ce que ça lui coûte.

- `brain stack` : ses outils, leur coût par mois, le prochain prélèvement. `brain stack audit` : le score, les doublons payants, les outils payés pour rien.
- `brain stack catalogue <mot>` puis `brain stack ajouter --catalogue <slug> --formule mensuel --montant 12 --prelevement 2026-12-15 --usage semaine` pour ajouter un outil connu ; `--nom … --site …` pour un autre. Un montant ou une date que tu ne connais pas se demande, il ne s'invente pas.
- `brain stack factures` liste les factures repérées dans ses boîtes mail reliées, sans rien télécharger. Les ranger dans le Brain se fait par elle, dans l'onglet Factures (« Récupérer ») : jamais par toi.
- Jamais de numéro de compte ni de carte dans une fiche d'outil : seulement l'intitulé du relevé.
