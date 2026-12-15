---
name: cockpit-entreprise
description: Relie chaque entreprise du Brain à son cockpit (son site avec ses pôles et ses agents), lit l'état de toutes les entreprises en une fois et dépose des tâches dans le bon cockpit, sans recopier ce que le cockpit fait déjà. À utiliser pour « connecte mon cockpit », « relie le site de mon entreprise », « comment vont mes entreprises ? », « l'état de <entreprise> », « mets ça dans le cockpit de… », « ma vue dirigeant », « reconnecte mon cockpit ».
argument-hint: "[entreprise]"
---

# Les cockpits de mes entreprises

`brain` désigne `node 00_systeme/moteur/brain.mjs`. Un cockpit = une entreprise = un nom de domaine. Il peut être construit
avec Base44 ou un autre outil : il suffit qu'il parle le contrat `cockpit-bridge/1`.

Avant tout, relis `00_systeme/niveaux-orchestration.md` (s'il manque : `brain maj ajouter niveaux-orchestration`) : il dit
ce que tu fais ici et ce que le cockpit fait là-bas.

## Relier un cockpit (« connecte mon cockpit »)

1. **L'entreprise existe dans le Brain ?** `05_registre/domaines.md`. Sinon, crée-la d'abord (skill `creer-entreprise`).
   Une entreprise ne se relie qu'à un seul cockpit ; la vie perso et le patrimoine, jamais.
2. **Dans son cockpit**, page « Connexion du Brain » : elle crée une clé pour cet ordinateur (« Lire l'état », et
   « Déposer des tâches » si elle veut que tu puisses y ajouter des tâches), puis copie l'adresse du pont et la clé.
3. **La clé ne passe jamais par la conversation.** Elle la colle elle-même dans l'interface de son Brain, page
   « Dirigeant » → « Relier un cockpit » (skill `interface-vocale` pour l'ouvrir). Si elle préfère le terminal :
   elle enregistre la clé dans un fichier hors du Brain, puis tu lances
   `brain cockpits ajouter --domaine "<entreprise>" --url "<adresse du pont>" --cle @<chemin du fichier>`,
   et tu lui demandes ensuite de supprimer ce fichier.
4. Le moteur vérifie la clé auprès du cockpit avant de l'enregistrer. Dis-lui en deux lignes : relié, et ce que la clé
   permet (lire, déposer des tâches).

Si elle colle quand même une clé dans la conversation : ne la recopie nulle part, et conseille-lui de la révoquer dans le
cockpit et d'en créer une autre.

## « Comment vont mes entreprises ? » / « ma vue dirigeant »

1. `brain cockpits etat` (une entreprise : `brain cockpits etat <id>` ; une autre période : `--periode 7j|90j`).
2. Pour chaque entreprise reliée, en deux ou trois lignes : ses chiffres clés (les montants `eur` sont en **centimes** :
   divise par 100), ses alertes hautes, ce qui attend sa validation, l'état de ses IA. Une entreprise sans cockpit : ce
   que disent les tableaux du Brain (skill `tableau-de-bord`).
3. Termine par ce qui demande une décision **de dirigeant** : arbitrer entre deux entreprises, une priorité de la
   semaine. Le reste se traite dans le cockpit concerné : dis-le, ne le fais pas ici.
4. L'interface montre la même chose, page « Dirigeant ».

Un statut autre que `ok` :
- `arret-urgence` : le cockpit est à l'arrêt d'urgence. Ne réessaie pas, dis-le une fois.
- `cle-refusee` ou `sans-cle` : la clé a été révoquée, a expiré ou n'est pas sur cet ordinateur. Propose de la remplacer
  (`brain cockpits cle <id> --cle @<fichier>`, ou la page « Dirigeant »).
- `injoignable` : le site ne répond pas. Donne le dernier relevé, avec sa date.

## Déposer une tâche (« mets ça dans le cockpit de… »)

Une tâche d'exécution d'une entreprise reliée va dans son cockpit, pas dans le tableau `taches` (une tâche vit à un seul
endroit) :

`brain cockpits tache <id> --titre "…" [--pole <pôle>] [--priorite haute|moyenne|basse] [--echeance AAAA-MM-JJ] [--ref <repère stable>]`

- Donne un `--ref` stable (par exemple `revue-2027-01`) : la renvoyer ne crée pas de doublon.
- Restent dans `taches` (skill `a-faire`) : ses décisions à elle, ce qui touche plusieurs entreprises, ce qui est perso.
- Tu ne fais pas travailler les agents du cockpit : elle confie la tâche au Super Agent ou à un agent de pôle, depuis
  son cockpit, si elle le veut.

## Retirer un cockpit

`brain cockpits retirer <id>`, puis rappelle-lui de révoquer la clé dans le cockpit.

## Règles

- Le cockpit fait foi pour son entreprise. Tu n'y recopies rien et tu ne tiens pas, dans le Brain, ses clients, ses ventes
  ni ses offres : le moteur le refuse d'ailleurs.
- La page « Contacts » réunit les contacts de tous les cockpits (`brain contacts synchroniser`, puis `brain contacts liste`) :
  c'est une copie en lecture seule, gardée sur l'ordinateur et hors du Brain. Un contact de cockpit se modifie dans son
  cockpit. Seuls les contacts ajoutés à la main (`brain contacts ajouter --nom … --email … [--domaine …]`) vivent dans le Brain.
- La copie se met à jour toute seule : par l'interface quand elle est ouverte, et chaque heure par la routine sans IA
  `contacts-des-cockpits` (absente d'un ancien Brain : `brain maj ajouter routine-contacts-des-cockpits`). « Qu'est-ce qui a
  changé dans mes contacts ? » : `brain contacts etat` (`dernier_changement` et `erreur` de chaque cockpit).
- L'accord email vient du cockpit, entreprise par entreprise : `brain contacts liste --accord oui` (acceptent ses emails) ou
  `--accord non` (désabonnés, adresses en erreur, sans accord). Ne propose jamais d'écrire à un contact que son cockpit
  marque « non », et ne déduis rien pour un contact sans réponse du cockpit. L'accord se change dans le cockpit, pas ici.
- Rien d'inventé : un chiffre vient d'un relevé, avec sa date. Une valeur `null` veut dire « non mesuré », pas zéro.
- Depuis une routine, la voix ou le téléphone, tu lis seulement : relier, changer une clé, retirer et déposer une tâche se
  font quand elle est là (le moteur le refuse sinon).
- Pas de montant ni de nom de client dans une alerte envoyée sur le téléphone.
