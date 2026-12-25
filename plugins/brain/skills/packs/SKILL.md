---
name: packs
description: Présente les packs d'options de Brain OS, aide à choisir, installe ou retire un pack avec l'accord de la personne, et donne la première phrase à essayer. À utiliser pour « quels packs existent ? », « installe le pack ERP », « j'ai besoin de suivre mes clients », « retire le pack studio », « c'est quoi le pack patrimoine ? », « installe l'équipe lancement de campagne », « quelles équipes d'agents existent ? ».
---

# Les packs

`brain` désigne `node 00_systeme/moteur/brain.mjs`. Un pack ajoute des savoir-faire (des skills) à l'assistant. Il ne touche ni aux fichiers, ni à la mémoire, ni aux données de la personne.

Elle peut aussi tout faire à la souris : l'onglet **Packs** de l'interface (« lance l'interface ») montre les packs, ce qu'ils ajoutent, et un bouton pour installer. Propose-le si elle préfère cliquer.

## Montrer

`brain packs lister` donne, pour chaque pack : `titre`, `pour_qui`, ses `skills` (nom et résumé), s'il est `installe`, et la phrase à `essayer`.

Le pack « 24 h sur 24 » (`a_part: true`) est à part : il ne fait pas qu'ajouter des savoir-faire, il sort l'assistant de l'ordinateur (téléphone, puis serveur). Présente-le seul, avec ce qu'il demande, jamais dans une liste avec les autres ; dans l'interface, il a son propre onglet.

Ne récite pas le catalogue. Pars de son besoin (« je veux suivre mes clients » → ERP) et présente un ou deux packs, en trois lignes chacun : à qui il sert, ce qu'il ajoute, la phrase à essayer. `installe: null` veut dire que tu ne vois pas d'ici ce qui est installé : dis-le, ne devine pas.

## Installer

1. Redis en une phrase ce que le pack ajoute, et demande son accord.
2. `brain packs installer <pack>` (`entreprise`, `erp`, `24h`, `studio`, `vie`).
   - `installe: true` : c'est fait. Le pack est aussi noté dans `00_systeme/brain.json`.
   - `cli: false` : donne-lui la ligne de `commande` à coller dans un terminal. Rien n'a été installé.
   - `installe: false` avec une `raison` : lis-la-lui. Si elle parle d'accès au dépôt, voir le skill `mettre-a-jour`, section « Si le dépôt ne répond pas ».
3. Le guide, en trois étapes : **c'est installé · ferme et rouvre Claude Code · dis « <la phrase à essayer> »**.

Le pack « Patrimoine & Vie » touche à des parties sensibles : après l'installation, chaque partie demande encore son accord (skill `consentements`).

## Retirer

`brain packs retirer <pack>`, après son accord. Seuls les savoir-faire du pack partent : ce qu'elle a rangé dans son Brain avec ce pack reste en place. Puis : ferme et rouvre Claude Code.

## Les équipes d'agents

Une équipe d'agents est autre chose qu'un pack : elle s'installe **dans le Brain**. D'un coup, elle crée ses casquettes (celles qui manquent), ses agents avec leur fiche et leur budget, le process qui les fait travailler ensemble, et des règles de prudence (« toujours me demander avant… »). Elle ne peut jamais autoriser une action d'avance.

- `brain equipes lister` : les équipes du kit, et celles déjà installées. `brain equipes voir <équipe>` : le détail.
- `brain equipes installer <équipe> [--domaine <dossier>]`, après son accord. Un agent qui existe déjà est gardé tel quel (`deja_la`). Puis dis-lui la phrase à `essayer` et les `outils_conseilles` à connecter (skill `connecter-outil`).
- Une équipe achetée ou reçue : `brain equipes voir --fichier <chemin>`, montre-lui ce qu'elle ajoute, puis `installer --fichier <chemin>` avec son accord. Le moteur refuse un fichier qui voudrait autoriser une action.
- `brain equipes retirer <équipe>` : ses agents (avec leurs missions) et son process partent dans les archives, ses règles de prudence sont retirées. Les casquettes restent.
- Dans l'interface : page **Équipe**, carte « Équipes d'agents prêtes à l'emploi ».

La première équipe, **Lancement de campagne**, a cinq agents qui se passent le relais dans une mission : `campagne-prospects` (la liste), `campagne-mails` (la séquence, chaque envoi attend son oui), `campagne-publications` (le calendrier, chaque publication attend son oui), `campagne-crm` (le suivi des réponses), `campagne-rapport` (ce qui a marché, le coût). Pour la lancer : ouvre une mission, suis le process « Lancement de campagne » (skill `missions`).

## Règles

- Un pack ou une équipe ne s'installe et ne se retire que lorsqu'elle est là : jamais depuis une routine ni depuis le téléphone. Le moteur le refuse de lui-même.
- N'installe pas plusieurs packs « au cas où » : un pack à la fois, quand le besoin est là.
- Ne promets pas ce qu'un pack ne contient pas : tiens-t'en aux skills listés par `brain packs lister`.
