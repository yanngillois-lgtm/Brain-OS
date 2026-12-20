---
name: mediatheque
description: Range, retrouve et trie les images, vidéos, sons, documents et visuels générés, par entreprise et par dossier, avec une fiche pour chaque média (d'où il vient, le prompt, les droits). À utiliser pour « range ces images », « retrouve la photo de… », « quels visuels j'ai pour ce projet ? », « fais le tri dans ma médiathèque », « ouvre ma médiathèque ».
---

# La médiathèque

Dossier : `02_partage/mediatheque/`. Elle a sa page dans l'interface (onglet **Médiathèque**, et un rond sur l'accueil) : déposer par glisser-déposer, ranger par entreprise et par dossier, étiqueter, renommer, déplacer, archiver. Quand la personne veut voir ou ranger elle-même, envoie-la sur cette page.

```
02_partage/mediatheque/
├── .gitignore                  les fichiers restent sur l'ordinateur, seules les fiches partent sur GitHub
├── <domaine>/                  une entreprise (son dossier dans 01_domaines/)
│   ├── catalogue.jsonl         une ligne par média de l'entreprise, tous dossiers confondus
│   ├── <dossier>/<sous-dossier>/…   rangés comme elle veut (chantiers-2026, logos…)
│   └── studio/                 le Studio vidéo de Croissance : visible ici, rangé depuis Croissance
└── commun/                     ce qui sert à plusieurs entreprises
```

## Le moteur fait le travail

Passe par le moteur, jamais à la main : il nettoie les noms, refuse ce qui est dangereux et tient le catalogue.

- `brain mediatheque` : l'état (combien de fichiers, la place, la dernière copie).
- `brain mediatheque ranger <fichier> --espace <domaine|commun> [--dossier d] [--etiquettes a,b] [--droits a-moi|licence|a-verifier] [--note "…"] [--origine photo|genere|achete|client] [--outil … --prompt "…"]` : copie un fichier de l'ordinateur dans la médiathèque (l'original n'est pas touché).
- `brain mediatheque lister [--espace d] [--type image|video|son|document] [--etiquette e] [--q mots] [--limite n]` : retrouver.
- `brain mediatheque dossier <domaine> "<nom>" [--dans <dossier>]`, `etiqueter <chemin…> --ajouter e --retirer e`, `deplacer <chemin…> --espace d [--dossier x]`.
- `brain mediatheque archiver <chemin…>`, `archives`, `restaurer <chemin…>` : retirer sans rien effacer, et remettre.
- `brain mediatheque copier [--vers <dossier>]` : la copie de sécurité des fichiers (voir « Le poids »).

Un chemin de média s'écrit `<domaine>/<dossier>/<fichier>` (comme `lister` le donne).

## Ranger un média

1. **Où ?** L'entreprise, puis le dossier. Devine à partir du contexte, confirme en une ligne si tu n'es pas sûr. Un dossier se crée avant d'y ranger.
2. **Le nom** : le moteur le range en `AAAA-MM-JJ-<sujet>.<ext>`, en minuscules, sans accents ni espaces ; le titre lisible reste dans la fiche.
3. **La fiche** (une ligne de `catalogue.jsonl`, écrite par le moteur) :
   `{"fichier": "<dossier>/<nom>", "type": "image|video|son|document", "nom": "…", "mots_cles": ["…"], "origine": "photo|genere|achete|client|depot", "outil": "…", "prompt": "…", "droits": "a-moi|licence|a-verifier", "personnes": false, "utilise_dans": [], "date": "…", "note": ""}`
   - `prompt` : pour un média généré, garde le prompt exact et l'outil. C'est ce qui permet de refaire le même style.
   - `droits` : `a-verifier` par défaut pour tout ce qui ne vient pas d'elle.
   - `personnes` : `true` si on reconnaît quelqu'un.
4. **Refusé d'office** : les programmes (.exe, .bat, .ps1…), les pages web (.html), un fichier déjà présent dans l'entreprise (même contenu), plus de 2 Go.

Les vidéos du Studio de Croissance (imports, prises, rendus, miniatures) sont dans `02_partage/mediatheque/<domaine>/studio/` ; leur index se lit avec `brain croissance studio medias <domaine>`.

## Retrouver

`brain mediatheque lister` avec les filtres, plutôt que de fouiller les fichiers. Donne 5 résultats au plus, avec le chemin et où le média a déjà servi.

## Trier

« Fais le tri » : les doublons, les essais ratés, les médias sans étiquette, les fichiers très lourds. Propose, elle décide ; ce qui part est **archivé** (`archives/mediatheque/`), rien n'est supprimé.

## Le poids

Les médias sont lourds : ils ne partent **ni sur GitHub** (le `.gitignore` de la médiathèque ne laisse passer que les fiches) **ni dans le coffre chiffré** (la sauvegarde le dit). Ils se protègent par une copie vers un dossier de son cloud ou un disque externe : `brain mediatheque copier --vers <dossier>` la première fois, puis `brain mediatheque copier`. La copie n'efface jamais rien. Dis-le quand elle range ses premiers médias, et propose la copie si la page indique « Pas encore de copie de sécurité ».

Les miniatures de la page sont fabriquées par le navigateur et gardées dans le dossier privé de l'ordinateur, hors du Brain.

## Règles

- **Le visage ou la voix d'une personne** ne se réutilise pas sans son accord : coche « On y reconnaît quelqu'un » et précise dans `note`.
- Un média marqué `a-verifier` ne part pas dans une publicité sans vérification des droits.
- Les photos privées (famille, vie perso) ne se rangent pas ici mais dans la partie vie perso, si elle l'a ouverte.
