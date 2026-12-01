---
name: canal-messagerie
description: Relie l'assistant au téléphone par Telegram (et explique l'option WhatsApp) pour recevoir le brief et les alertes, déposer une idée ou poser une question quand on n'est pas devant l'ordinateur. À utiliser pour « je veux te parler depuis mon téléphone », « relie Telegram », « et WhatsApp ? », « envoie-moi le brief sur mon téléphone ».
---

# Le canal de messagerie

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

## Telegram ou WhatsApp ?

| | Telegram | WhatsApp |
| --- | --- | --- |
| Mise en place | 5 minutes, gratuit | compte Meta Business, numéro dédié, validation : plusieurs jours |
| Coût | aucun | des messages peuvent être facturés par Meta |
| Sur l'ordinateur seul | oui | non : il faut une adresse publique, donc un serveur (`deployer-vps`) |
| Dans cette version | **prêt** | **guide de mise en place, pas encore branché au moteur** |

Recommande Telegram pour commencer. WhatsApp n'a de sens que si elle refuse Telegram : dis honnêtement que c'est plus long et que le branchement arrive dans une prochaine version.

**N'utilise jamais un pont WhatsApp non officiel** (un outil qui se fait passer pour WhatsApp Web) : le compte peut être bloqué par WhatsApp, et ses conversations privées passeraient par un logiciel tiers.

## Relier Telegram

1. **Créer son bot** (elle le fait, sur son téléphone) : dans Telegram, ouvrir `@BotFather`, envoyer `/newbot`, choisir un nom et un identifiant. BotFather donne un **jeton**.
2. **Ranger le jeton, sans le coller dans la conversation** : `brain interface`, onglet Réglages, champ « Telegram ». Le jeton est gardé dans le dossier privé de l'ordinateur (`~/.brain-os/`), jamais dans le Brain ni dans la sauvegarde GitHub. Elle le colle dans la conversation par erreur : dis-lui de le révoquer dans BotFather (`/revoke`) et d'en créer un neuf.
3. **Associer** : elle envoie « bonjour » à son bot, puis `brain telegram associer`. Le bot ne répondra **qu'à elle** : les messages des autres sont ignorés.
4. **Tester** : `brain telegram envoyer --texte "Test : ton assistant est relié."`

## Ce que ça permet

- **Recevoir** : le brief du matin, le pouls, les alertes des routines arrivent sur son téléphone. Les heures calmes de `00_systeme/brain.json` sont respectées.
- **Parler** : `brain telegram ecouter` (à laisser tourner) fait répondre l'assistant à ses messages. Sur l'ordinateur, ça marche tant qu'il est allumé ; pour du 24 h sur 24, voir `deployer-vps`.

Depuis le téléphone, l'assistant peut **lire le Brain, répondre, ranger une idée ou une tâche, et prendre sa réponse à une relance** (« montre », « c'est fait », « rappelle-moi ce soir », « pas intéressé »). Il ne modifie aucun fichier, n'envoie rien, ne paie rien, ne supprime rien, et ne change aucune de ses règles : le contrôle des actions le refuse depuis ce canal, même si une consigne permanente existe. « Envoie-le » se valide donc depuis son ordinateur. C'est voulu : un téléphone se perd.

Chaque message consomme un peu de son budget IA (plafonné par message). Les vocaux ne sont pas encore lus : texte seulement.

## Ce qui ne passe pas par le téléphone

Rien de sensible dans une alerte : pas de montant, pas de santé, pas de nom de client. Une alerte dit « ton point finances est prêt », pas le contenu du point. Les parties sensibles du Brain ne sont pas lues depuis ce canal.

## WhatsApp, quand elle y tient

La seule voie sérieuse est l'API officielle (WhatsApp Business Platform, chez Meta) :
1. un compte Meta Business vérifié et un numéro **dédié** (pas son numéro personnel) ;
2. une application Meta avec le produit WhatsApp, et un jeton d'accès permanent ;
3. une adresse publique en HTTPS pour recevoir les messages : donc un serveur (`deployer-vps`) ;
4. hors d'une fenêtre de 24 h après son dernier message, seuls des modèles de messages validés par Meta peuvent être envoyés.

Écris ce qu'elle a déjà fait dans `00_systeme/outils/whatsapp.md` et note la demande : le branchement au moteur fait partie de la feuille de route.

## Couper

Révoquer le jeton dans BotFather (`/revoke`) coupe tout, tout de suite. Fais-le aussi si le téléphone est perdu.
