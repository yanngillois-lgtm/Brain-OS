---
name: mediatheque
description: Range, retrouve et trie les images, vidéos, sons et visuels générés, par entreprise et par projet, avec une fiche pour chaque média (d'où il vient, le prompt, les droits). À utiliser pour « range ces images », « retrouve la photo de… », « quels visuels j'ai pour ce projet ? », « fais le tri dans ma médiathèque ».
---

# La médiathèque

Dossier : `02_partage/mediatheque/`.

```
02_partage/mediatheque/
├── <domaine>/                  une entreprise
│   ├── marque/                 logos, portraits, photos de référence
│   ├── <projet>/               les médias d'un projet
│   │   ├── images/  videos/  sons/
│   │   └── catalogue.jsonl     une ligne par média
│   └── catalogue.jsonl
└── commun/                     ce qui sert à plusieurs entreprises
```

## Ranger un média

1. **Où ?** L'entreprise, puis le projet. Devine à partir du contexte, confirme en une ligne si tu n'es pas sûr.
2. **Le nom** : `AAAA-MM-JJ-<sujet>-<variante>.<ext>`, en minuscules, sans accents ni espaces.
3. **Sa ligne dans `catalogue.jsonl`** :
   `{"fichier": "…", "type": "image|video|son", "sujet": "…", "mots_cles": ["…"], "origine": "photo|genere|achete|client", "outil": "…", "prompt": "…", "droits": "a-moi|licence|a-verifier", "personnes": false, "utilise_dans": [], "date": "…", "note": ""}`
   - `prompt` : pour un média généré, garde le prompt exact et l'outil. C'est ce qui permet de refaire le même style.
   - `droits` : `a-verifier` par défaut pour tout ce qui ne vient pas d'elle.
   - `personnes` : `true` si on reconnaît quelqu'un.

Les vidéos du Studio de Croissance (imports, prises, rendus, miniatures) sont dans `02_partage/mediatheque/<domaine>/studio/` ; leur index se lit avec `brain croissance studio medias <domaine>`.

## Retrouver

Cherche dans les `catalogue.jsonl` (sujet, mots-clés, projet, date), pas dans les fichiers eux-mêmes. Donne 5 résultats au plus, avec le chemin et où le média a déjà servi.

## Trier

« Fais le tri » : les doublons (même fichier à deux endroits), les essais ratés, les médias sans ligne de catalogue, les fichiers très lourds. Propose, elle décide ; ce qui part va dans `archives/mediatheque/`, rien n'est supprimé sans elle.

## Le poids

Les médias sont lourds. Les vidéos et les fichiers de plus de 50 Mo ne vont **pas** dans la sauvegarde GitHub : ils sont sauvegardés par la copie chiffrée vers le cloud ou le disque (`sauvegarde-chiffree`). Dis-le quand elle range sa première vidéo, et vérifie que le dossier est bien couvert.

## Règles

- **Le visage ou la voix d'une personne** ne se réutilise pas sans son accord : note-le dans `note`.
- Un média marqué `a-verifier` ne part pas dans une publicité sans vérification des droits.
- Les photos privées (famille, vie perso) ne se rangent pas ici mais dans la partie vie perso, si elle l'a ouverte.
