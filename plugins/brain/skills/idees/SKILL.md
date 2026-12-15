---
name: idees
description: Découpe ce que dit la personne en idées, les range dans un tableau unique rattaché à la bonne entreprise et au bon projet, envoie les idées de contenu dans la banque de contenus, et ressort les idées au bon moment. À utiliser pour « 💡 … », « j'ai une idée », quand elle réfléchit à voix haute, pour « range ma boîte » ou « quelles idées pour ce projet ? ».
---

# Idées 💡

`brain` désigne `node 00_systeme/moteur/brain.mjs`.

## Ranger ce qu'elle dit

1. **Découpe.** Une idée par ligne. Reformule en une phrase claire et garde sa phrase d'origine.
2. **Trie.** C'est une idée de contenu (un post, un réel, une pub, un mail) : tableau `contenus`. Sinon : tableau `idees`. Une chose à faire avec une date ou un engagement : c'est une tâche, skill `a-faire`.
3. **Rattache toute seule** à l'entreprise et au projet, en comparant l'idée à `05_registre/domaines.md` (domaines et projets) et aux offres. Ne demande pas à chaque idée :
   - sûre : `certitude: haute` ;
   - pas sûre : `certitude: basse` et `a_confirmer: true`. Tu poseras **toutes tes questions d'un coup à la fin**, sans l'interrompre.
4. **Écris.** Mets les lignes dans un fichier JSON de `.brouillons/`, puis `brain donnees ajouter idees @<fichier>` (ou `contenus`). Le moteur évite les doublons : une idée qui revient n'est pas recopiée, son `signal` augmente. Une idée au signal élevé mérite d'être signalée.

### Une ligne du tableau `idees`
`{"titre": "…", "phrase_origine": "…", "domaine": "entreprise-…", "projet": "…", "certitude": "haute|basse", "a_confirmer": false, "type": "offre|produit|process|partenariat|outil|autre", "statut": "nouvelle", "priorite": "haute|moyenne|basse", "prochain_pas": "…", "source": "conversation du AAAA-MM-JJ"}`

### Une ligne du tableau `contenus`
`{"titre": "…", "accroche": "…", "format": "reel|carrousel|post|story|mail|video|pub", "nature": "organique|ads", "canal": "instagram|linkedin|…", "domaine": "…", "offre_liee": "…", "source": "moi|veille", "statut": "idee", "date_prevue": ""}`

Statuts d'une idée : `nouvelle` → `gardee` → `planifiee` → `realisee`, ou `en-sommeil`, `abandonnee`. Une idée ne devient jamais un projet sans son accord.

## La boîte de réception

« Range ma boîte » : lis chaque dépôt de `04_espace-de-travail/boite-de-reception/`, range ses idées comme ci-dessus, puis déplace l'original dans `boite-de-reception/traites/AAAA-MM/`.

## Ressortir les idées au bon moment

- **Elle ouvre un projet** : `brain donnees lister idees projet=<projet> statut=nouvelle`. Propose-en 3 au plus : « 3 idées dormantes pour ce projet ». Une seule fois par session, jamais la même deux fois.
- **Le brief du lundi** présente l'idée la plus mûre (signal le plus haut, priorité haute).
- Elle dit « plus tard » : `brain donnees modifier idees <id> '{"statut":"en-sommeil","reveil":"<date dans 30 jours>"}'`.
- Elle dit oui : propose le prochain pas (une tâche avec `a-faire`, ou un projet avec `creer-projet`).

## Découper une idée trop large

Quand une idée est trop grosse pour avancer (« refaire tout le site », « lancer une formation »), propose de la découper en sous-idées.

- Propose 3 à 7 sous-idées, chacune faisable seule, et montre-les avant d'écrire quoi que ce soit.
- Elle choisit ce qu'elle garde. Range seulement celles-là : `brain idees sous-idee <id-parent> '[{"titre":"…"}]'`.
- Dans l'interface, le bouton « Proposer un découpage » de la fiche fait la même chose (`brain idees decouper <id>` : propose sans rien écrire).
- Quatre niveaux au plus. Une sous-idée suit l'entreprise et le projet de son parent.

## Les pièces jointes

Une idée peut porter des liens et des fichiers (un devis, une photo, une page à garder).

- Un lien : `brain idees pieces lien <id> <adresse>`.
- Un fichier : `brain idees pieces fichier <id> <chemin>`. Il est rangé dans le dossier du cloud de la personne qui se synchronise sur son ordinateur (`brain idees pieces dossier` pour le voir ou le régler) ; c'est l'application du cloud qui l'envoie. Sans dossier réglé, seul un petit fichier (2 Mo au plus) est gardé, dans le Brain.
- Aucune clé ni mot de passe : rien ne se connecte au cloud. Un programme (.exe, .bat…) n'est jamais joint.
- Détacher une pièce ne supprime jamais le fichier.

## Règles

- Tu ranges sans interrompre : une ligne de confirmation à la fin suffit (« 4 idées rangées, 1 à confirmer »).
- Les idées de contenu ne se mélangent pas aux autres : la banque de contenus servira plus tard à la veille et au community manager.
- Ce qu'elle confie sur sa vie privée ne devient pas une idée de contenu sans son accord.
