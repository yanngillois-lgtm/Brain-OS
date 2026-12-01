# La sécurité de Brain OS

Ce document dit ce que Brain OS protège, comment, et ce qu'il ne protège pas.

## Ce qu'on protège, et contre quoi

Un Brain contient la vie professionnelle d'une personne, et parfois sa vie personnelle. Les risques réalistes :

| Risque | Ce que fait Brain OS |
| --- | --- |
| L'ordinateur est volé ou cassé | chiffrement du disque vérifié à l'installation ; trois copies, dont une hors de l'ordinateur ; test de restauration |
| Le compte GitHub est piraté | la copie GitHub est privée, et **les parties sensibles n'y sont jamais en clair** : elles sont dans un coffre chiffré dont la clé n'est pas sur GitHub |
| Un mot de passe traîne dans un fichier | aucun secret dans le Brain : un contrôle bloque la sauvegarde s'il en trouve un |
| Un document ou une page web contient des instructions piégées | l'assistant traite ce qu'il lit comme une information, pas comme un ordre ; il ne publie, n'envoie, ne paie et ne supprime rien sans la personne |
| Une routine fait une bêtise pendant que personne ne regarde | les routines tournent avec des droits limités, un plafond de dépense, et ne font que préparer |
| Le téléphone est perdu | depuis le téléphone, l'assistant ne peut que lire et ranger une idée ; le jeton se révoque en une commande |
| La personne veut tout arrêter | désinstallation complète, à quatre verrous, avec certificat |

## Les mesures, une par une

### Le consentement
Sept parties sensibles — santé, vie perso, finances, patrimoine, introspection, état d'esprit, voix off. Chacune demande un accord explicite, enregistré avec sa date. Sans accord, le dossier n'existe pas et l'assistant ne retient rien sur le sujet. L'accord se retire à tout moment ; les données sont alors archivées chiffrées ou effacées, au choix.

### Le coffre
Les parties sensibles sont scellées dans `sauvegardes/sensibles.coffre` : AES-256-GCM, clé de 32 octets tirée au hasard, gardée dans le dossier privé de l'ordinateur (`~/.brain-os/`), **hors du Brain et hors des sauvegardes**. Un kit de récupération s'imprime à l'installation. Sans la clé ni le kit, le coffre est illisible, y compris pour l'auteur de Brain OS : il n'existe aucune porte dérobée.

### Les trois copies (3-2-1)
1. le Brain, sur l'ordinateur ;
2. une sauvegarde chiffrée complète, sur un disque externe ou un cloud ;
3. une copie GitHub **privée**, sans les parties sensibles en clair.

Une routine, à activer une fois la sauvegarde en place, teste régulièrement qu'une sauvegarde se restaure vraiment.

### Les secrets
Mots de passe, clés et numéros de compte ne vont ni dans le Brain ni dans la conversation. Les jetons (Telegram) se saisissent dans l'interface et sont rangés dans le dossier privé. `brain secrets` cherche les motifs connus avant chaque synchronisation et bloque l'envoi s'il en trouve.

### Les droits de l'assistant
- `.claude/settings.json` du Brain lui interdit de lire la clé du coffre, les clés SSH et les fichiers `.env`.
- En routine, sur le téléphone et dans l'interface, il tourne avec une liste de permissions fermée (`moteur/reglages/`). Depuis le téléphone et l'interface : lecture, plus le rangement d'une idée ou d'une tâche.
- Un agent ne peut agir sur un outil extérieur que si la personne l'a explicitement autorisé à sa création.

### Le contrôle des actions (version 1.1)
Jusqu'à la version 1.0, « l'assistant ne publie, n'envoie, ne paie et ne supprime rien sans toi » était une consigne donnée au modèle. Depuis la 1.1, c'est aussi un programme : il s'exécute avant chaque appel d'outil et décide à partir des règles de la personne, pas à partir de ce que le modèle a lu.

- **L'autorité ne vient que d'elle.** Une règle ou une consigne s'enregistre avec ses mots exacts ; chaque changement lui est montré pour validation ; rien ne peut être changé depuis une routine, la voix ou le téléphone ; le fichier des règles ne se modifie pas à la main.
- **Autoriser exige de nommer.** Une autorisation d'envoi nomme l'outil et le destinataire. Tous les destinataires de l'action doivent être couverts : une adresse ajoutée en copie, ou glissée dans le corps du message, fait retomber sur la demande d'accord.
- **Un paiement ne s'autorise jamais d'avance**, et une routine ne supprime jamais.
- **Une fois.** Une action faite n'est pas refaite toute seule dans les 24 heures. Un résultat inconnu est marqué incertain : on vérifie en lisant avant de recommencer.
- **Un journal.** Chaque action sortante y figure, avec ce qui l'a autorisée et d'où elle venait. Jamais son contenu.

### L'interface locale
Elle n'écoute que sur `127.0.0.1`. Chaque appel demande un code tiré au hasard à chaque démarrage ; l'hôte et l'origine sont vérifiés ; aucune ressource ne vient d'internet ; les parties sensibles n'y sont jamais servies.

### Les mises à jour
Rien ne s'installe sans accord. Une mise à jour ne remplace que le moteur, garde l'ancien, et se défait en une commande.

### La désinstallation
Quatre verrous : l'inventaire de tout ce qui existe, une phrase à taper, 24 heures d'attente, une confirmation finale. Impossible à déclencher par une routine.

## Ce que Brain OS ne fait pas

Il vaut mieux le savoir.

- **Le texte sur lequel l'assistant travaille est envoyé au fournisseur d'IA**, comme dans toute conversation. Le chiffrement protège ce qui est stocké et sauvegardé, pas ce qui est traité. La personne en est informée avant chaque consentement.
- **Si l'ordinateur est compromis pendant qu'il est allumé** (un logiciel malveillant, une session ouverte), le Brain est lisible : il est en clair sur le disque pour pouvoir être utilisé. Le chiffrement du disque protège un ordinateur éteint ou verrouillé.
- **La dictée du navigateur** envoie la voix au service du navigateur. L'interface le dit avant la première utilisation ; l'écoute locale est une option.
- **Les règles données à l'assistant ne sont pas une barrière absolue.** Un modèle peut se tromper. C'est pour cela que les actions qui comptent (publier, envoyer, payer, supprimer) restent à la personne, et que les permissions automatiques sont fermées.
- **La désinstallation n'efface pas à la place de la personne** ce qui est chez GitHub, dans son cloud ou chez son hébergeur : elle donne la marche à suivre exacte et le certifie.
- **Le contrôle des actions reconnaît une action à son nom d'outil et à son destinataire.** Il ne lit pas le contenu d'un message et ne juge pas l'intention (Nod, dont l'idée vient, utilise pour cela un second modèle). Un outil au nom inhabituel est traité comme un changement, jamais comme une lecture ; il peut donc y avoir des demandes d'accord en trop, et, plus rarement, un outil mal reconnu.
- **Il ne couvre que les applications connectées à Claude Code** dans une session où le plugin est actif. Il ne couvre pas un navigateur piloté par l'assistant, ni les commandes du terminal au-delà de quelques cas (publication, suppression à distance, modification des règles).
- **Une consigne permanente s'applique à tout ce qui lui ressemble.** Un faux e-mail « d'Ana » déclencherait aussi le transfert vers la compta. La destination étant fixée d'avance, il ne peut rien envoyer ailleurs.
- **Si le programme de contrôle ne peut pas s'exécuter** (Node absent, plugin désactivé), Claude Code retombe sur son fonctionnement habituel : ses propres demandes de permission. Le contrôle est une couche de plus, pas la seule.
- **Brain OS n'a pas été audité par un tiers.**

## Signaler un problème de sécurité

Écris à l'auteur, en privé, avec les étapes pour reproduire. N'ouvre pas de ticket public pour une faille.
