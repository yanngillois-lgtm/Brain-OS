---
name: rgpd-clients
description: Aide à respecter les données personnelles des clients et des contacts — ce qui est gardé et pourquoi, le registre des traitements, les demandes d'accès ou d'effacement, les sous-traitants. À utiliser pour « suis-je en règle avec le RGPD ? », « un client veut que je supprime ses données », « qu'est-ce que je garde sur… ? », « fais mon registre des traitements ».
---

# Les données personnelles des clients

`brain` désigne `node 00_systeme/moteur/brain.mjs`. Dossier : `01_domaines/<domaine>/departements/juridique/rgpd/` (ou `gestion/rgpd/`).

## Le principe à tenir

On garde **le moins possible, le moins longtemps possible, pour une raison précise**. Dans le Brain, une donnée de client sert la relation commerciale : rien sur sa santé, ses opinions, sa religion, sa vie privée. Voir aussi `reseau` et `donnees-erp`.

## 1. La carte des données

Fais avec elle la liste de **où vivent** les données de ses clients : le Brain (`clients`, `02_partage/reseau/`, les notes d'appel), l'outil d'e-mails, l'outil de paiement, l'outil de formation, les formulaires, les applis (`02_partage/applis/`). Pour chacun : quelles données, pour quoi faire, combien de temps, qui y a accès, dans quel pays elles sont hébergées.

Écris-la dans `rgpd/registre-des-traitements.md` : c'est son registre. Une ligne par usage (« envoyer la newsletter », « facturer », « donner accès à la formation »), avec la raison qui l'autorise (un contrat, une obligation légale, un consentement, un intérêt légitime).

## 2. Ce qui doit exister

- une **page de confidentialité** à jour sur son site, qui dit la même chose que le registre ;
- un consentement clair pour la newsletter, et un lien de désinscription qui marche ;
- la liste de ses **sous-traitants** (les outils) et de leurs engagements ;
- une adresse où ses clients peuvent écrire pour leurs données.

Tu peux écrire un premier jet de ces textes. Dis-lui que c'est un point de départ à faire relire.

## 3. Une personne demande ses données, ou leur effacement

1. Note la demande et sa date dans `rgpd/demandes.md`. Le délai habituel de réponse est d'un mois : mets une tâche avec l'échéance.
2. **Cherche partout** : `brain donnees lister clients nom~<nom>`, la fiche dans `02_partage/reseau/personnes/`, les notes d'appel, les exemples d'agents, les archives.
3. **Accès** : prépare un résumé de ce qui est gardé, qu'elle envoie elle-même.
4. **Effacement** : dis ce qui peut être supprimé et ce qui doit être gardé (une facture se conserve). Avec son accord : `brain donnees retirer clients <id>`, puis vide la corbeille du tableau pour cette ligne, supprime la fiche et retire le nom des notes. Rappelle-lui ce qu'elle doit faire **dans ses outils** (e-mails, paiement, formation) : tu ne le fais pas à sa place.
5. Une sauvegarde chiffrée plus ancienne contient encore la donnée : elle disparaîtra avec le roulement des sauvegardes. Note-le dans la réponse.

## 4. En cas de fuite

Un ordinateur volé, un compte piraté, un fichier envoyé à la mauvaise personne : note tout de suite quoi, quand et qui est concerné dans `rgpd/incidents.md`. Une fuite qui présente un risque pour les personnes doit être déclarée à la CNIL dans un délai court (72 heures) : dis-lui de ne pas attendre et de regarder la marche à suivre sur `cnil.fr`.

## Règles

- Tu donnes des repères et tu prépares : tu n'es pas juriste. Pour une situation sérieuse, la CNIL ou un professionnel.
- Les règles et les délais se vérifient sur `cnil.fr` avant d'être affirmés.
- Jamais de suppression sans son accord explicite, et toujours en disant ce qui ne pourra pas être retrouvé.
