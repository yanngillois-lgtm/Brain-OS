---
name: webinaire
description: Prépare, lance et exploite un webinaire avec le serveur de webinaire de Brain OS — le sujet et la page d'inscription, le direct YouTube ou la séance automatisée, la régie (chat, sondage, offre), puis le bilan, les inscrits versés dans les contacts et la relance. À utiliser pour « je veux faire un webinaire », « prépare mon webinaire », « comment je lance mon direct ? », « qui est venu à mon webinaire ? », « fais le bilan du webinaire », « un webinaire automatisé ».
---

# Faire un webinaire

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

Tout se pilote dans l'interface, page **Webinaires**. Le serveur de webinaire n'est pas encore relié (`brain webinaire etat` le dit) : passe d'abord par le skill `installer-webinaire`.

## Qui fait quoi

- **Toi** : tu aides à trouver le sujet, tu écris les textes (titre, promesse, description, offre, mails de relance) avec sa voix (skill `ma-voix`), tu prépares le déroulé, tu lis les chiffres et tu en tires un bilan.
- **Elle** : elle met en ligne, elle démarre le direct, elle montre l'offre, elle envoie. Le moteur refuse ces gestes depuis une routine, la voix ou le téléphone : un webinaire ne part jamais tout seul.

## 1. Préparer

Pose une question à la fois : pour quelle entreprise, pour qui, quelle promesse, quelle date, quelle offre à la fin.

- **En direct** : elle anime elle-même, à une date. La vidéo vient de son direct YouTube.
- **Automatisé** : une vidéo déjà enregistrée, sur YouTube, est rejouée à heures fixes comme un direct. Chacun choisit sa séance. L'offre apparaît à la minute prévue. À proposer quand un direct a bien marché : son enregistrement devient la vidéo.

Écris avec elle, puis elle remplit « Nouveau webinaire » :
- le **titre** (ce qu'on y gagne, pas le nom de la méthode), le **sous-titre**, la **description** (trois choses qu'on saura faire en sortant) ;
- l'**offre** : un titre, une ou deux phrases, le texte du bouton, et le lien (page de paiement ou prise de rendez-vous, en https) ;
- les **mails** cochés : à l'inscription, la veille, une heure avant, au début, le replay. Chaque mail coché part tout seul, une fois ; rien ne part si l'envoi n'est pas réglé sur le serveur.

« Copier le lien » donne la page d'inscription à partager. Ajouter `?source=instagram` à la fin du lien note d'où viennent les inscrits.

## 2. Le direct YouTube

La salle affiche un direct YouTube ; ce n'est pas le serveur qui diffuse. Avec elle, dans YouTube Studio :
1. créer un direct **non répertorié** (il ne se trouve pas dans la recherche), vérifier que l'**intégration est autorisée**, désactiver le chat YouTube pour que tout se passe dans sa salle ;
2. diffuser avec la webcam depuis le navigateur, ou avec un logiciel comme OBS pour partager l'écran ou inviter quelqu'un ;
3. copier le lien du direct et le coller dans la **régie** du webinaire.

Les réglages de YouTube changent : vérifie les écrans du jour avec elle au lieu de les décrire de mémoire. Un compte YouTube neuf doit parfois attendre 24 h avant son premier direct : à vérifier plusieurs jours avant.

À savoir : il y a **quelques secondes de décalage** entre ce qu'elle dit et ce que la salle voit. Elle montre l'offre un peu après l'avoir annoncée.

## 3. La régie, le jour J

Fais une répétition la veille avec un webinaire d'essai et sa propre inscription. Le jour J, dans l'ordre :
1. lancer le direct dans YouTube, coller son lien dans la régie ;
2. « Démarrer le direct » : la salle d'attente s'ouvre toute seule chez tous les inscrits ;
3. un **message épinglé** pour la consigne du moment ; un **sondage** pour faire participer (les résultats s'affichent à ceux qui ont voté) ;
4. le **chat** : « Masquer » un message, « Exclure » quelqu'un qui dérange ; les mots refusés se règlent dans « Mon serveur de webinaire » ;
5. « Montrer l'offre » au bon moment : le bouton apparaît chez tout le monde, et chaque clic est compté ;
6. « Terminer » : la salle se ferme, le replay prend la suite s'il est activé.

Si tu l'accompagnes pendant le direct, tu peux lire le chat pour elle et proposer une réponse, mais c'est elle qui l'envoie.

## 4. Après

- `brain webinaire etat` : les chiffres de chaque webinaire. `brain webinaire inscrits <webinaire>` : le détail par personne (venu, minutes, part vue, clics, messages, score de 0 à 100).
- **Le bilan**, en quelques lignes : inscrits, part venue, durée moyenne, part qui a cliqué l'offre, les questions revenues dans le chat. Un chiffre vient du serveur, avec sa date ; rien ne s'invente. Range le bilan dans le projet du webinaire et la leçon dans la mémoire.
- **Les contacts** : page Inscrits, « Ajouter tous les inscrits à mes contacts » (ou seulement ceux qui sont venus), ou `brain webinaire contacts <webinaire> [--presents]`. Chacun arrive dans la page Contacts avec une note sur le webinaire.
- **La relance** : propose trois messages selon le score — ceux qui ont cliqué sans acheter, ceux qui sont restés jusqu'au bout, ceux qui ne sont pas venus (le replay). Tu les rédiges ; elle les envoie.

## Ce que le pack ne fait pas

- Il ne diffuse pas la vidéo lui-même et n'affiche pas plusieurs présentateurs : c'est le rôle de YouTube et de son logiciel de diffusion.
- Il n'encaisse rien : l'offre est un lien vers sa page de paiement ou de rendez-vous. Une vente ne se voit donc pas ici, seulement le clic.
- Il ne se connecte pas tout seul à un autre logiciel de mails ou de vente : les inscrits passent par la page Contacts ou par « Copier la liste ».

## Règles

- Un webinaire en ligne est public pour qui a le lien : elle relit le titre, la description et l'offre avant de mettre en ligne.
- Les mails ne partent qu'aux inscrits qui ont coché l'accord, et jamais à ceux qui se sont désinscrits.
- Les inscrits sont des données personnelles : rien dans la conversation au-delà de ce qu'il faut pour le bilan, rien recopié dans le Brain hors de la page Contacts.
