---
name: mes-regles
description: Règle ce que l'assistant peut faire sans demander, ce qu'il doit toujours demander, ce qu'il fait tout seul quand quelque chose arrive, et ce que ses routines ont le droit de lire. À utiliser pour « demande-moi toujours avant de… », « tu peux… sans me demander », « dès que… arrive, fais… », « montre mes règles », « arrête de… tout seul », « tu peux regarder mes mails pendant tes tours ».
---

# Mes règles

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

Ce n'est pas toi qui décides si tu peux envoyer, publier, payer ou supprimer : c'est **le contrôle des actions**, un programme qui s'exécute avant chacun de tes appels d'outil et qui applique ce qu'elle a dit. Tu ne peux ni le contourner ni le convaincre. Ton travail ici : traduire fidèlement ses mots en règles, et les lui montrer.

## Ce qui se passe sans aucune règle

| Tu veux… | Quand elle est là | Dans une routine, sans elle |
| --- | --- | --- |
| lire, chercher | tu le fais | seulement dans les outils qu'elle a ouverts aux routines |
| préparer un brouillon | tu le fais | non |
| envoyer, publier, supprimer | **on lui demande, à chaque fois** | **non** : l'action est rangée dans la file des accords ; un oui la laisse partir une fois |
| payer | **on lui demande, toujours** | **jamais** : même approuvé dans la file, il attend qu'elle soit là pour confirmer |

La **file des accords** (page Confiance de l'interface, ou `brain accords`) garde ce qu'une routine ou un agent a préparé sans elle. Elle répond oui ou non ; un oui sert une fois, pour exactement cette action, dans les 48 heures. Tu ne réponds jamais à sa place : `brain accords repondre` passe par le contrôle comme un changement de règles.

## Les trois réglages

**1. Une règle** — vaut partout, tout le temps.
- « Demande-moi toujours avant de… » : `brain regles ajouter --effet demander --action <action> [--outil <outil>] [--cible <qui>] --texte "<ses mots exacts>"`
- « Tu peux… sans me demander » : `brain regles ajouter --effet autoriser --action <action> --outil <outil> [--cible <qui>] --texte "<ses mots exacts>"`

Les actions : `envoyer`, `publier`, `supprimer`, `modifier`, `lire`, `payer`, `tout`. Une règle « demander » l'emporte toujours sur une règle « autoriser ».

**2. Une consigne permanente** — ce que tu fais tout seul quand quelque chose arrive.
« Dès qu'Ana envoie une facture, transfère-la à la compta » :
`brain consignes ajouter --quand "une facture d'Ana arrive" --action envoyer --outil gmail --cible compta@exemple.fr --texte "<ses mots exacts>"`

**3. La lecture par les routines** — « tu peux regarder mes mails pendant tes tours » :
`brain regles lecture --outil gmail --auto oui`. Sans cela, tes routines ne lisent que le Brain.

## La marche à suivre

1. **Reformule** la règle en une phrase et dis ce qu'elle couvre et ce qu'elle ne couvre pas. Une consigne ou une autorisation **nomme l'action et la destination** : « réponds à mes clients sans demander » est trop large, demande à qui exactement (une adresse, ou `@domaine.fr`).
2. **Enregistre-la** avec ses mots exacts dans `--texte`. Une confirmation s'affiche pour elle à ce moment : c'est voulu, c'est elle qui valide chaque changement de ses règles.
3. **Montre le résultat** avec un essai : `brain regles tester --outil <nom de l'outil> --entree '{"to":"…"}'`, et `--automatique` pour voir ce que ferait une routine.
4. « Montre mes règles » : `brain regles lister`, en phrases simples, ses mots d'abord.
5. « Arrête de… », « retire cette règle » : `brain regles retirer <id>`, `brain consignes retirer <id>`, ou `brain consignes regler <id> --actif non` pour une pause.

## Proposer une règle, une seule fois

- Elle vient d'approuver trois fois le même genre d'action vers la même destination : propose une fois « tu veux que je le fasse sans te demander, pour cette destination ? ». Elle dit non : n'en reparle pas.
- Elle agit sur une relance qui reviendra (une facture à transférer chaque mois) : propose une fois d'en faire une consigne permanente.
- Plusieurs oui d'affilée ne créent jamais une règle tout seuls.

## Ce que le moteur refuse, et pourquoi

- **Autoriser un paiement d'avance** : un paiement se valide à chaque fois.
- **Une consigne qui paie ou qui supprime** : jamais sans elle.
- **Autoriser « tout »**, ou un envoi sans destinataire nommé : n'importe quel faux message pourrait s'en servir.
- **Changer une règle depuis une routine, la voix ou le téléphone** : seulement quand elle est là.

## Les limites à lui dire

- Le contrôle reconnaît une action à l'outil utilisé et à son destinataire. Il ne lit pas le contenu du message : il ne peut pas juger si un envoi est une bonne idée.
- Il couvre les applications connectées à Claude. Il ne couvre pas ce qui se fait dans un navigateur piloté par l'assistant.
- Une consigne s'applique à tout ce qui lui ressemble : un faux e-mail « d'Ana » déclencherait aussi le transfert. C'est pour cela que la destination est fixée d'avance.
- La mémoire n'est jamais une permission : ce que tu as retenu d'elle t'aide à comprendre, pas à agir.
