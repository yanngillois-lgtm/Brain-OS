# Publier une version

Pour l'auteur du kit.

## Donner l'accès aux élèves

Le dépôt est privé. Pour qu'un élève puisse l'installer, il faut l'une de ces trois choses :

1. **L'inviter sur le dépôt** (GitHub › Settings › Collaborators), en lecture seule. Simple, mais à faire élève par élève. Il doit être connecté à GitHub sur son ordinateur (`gh auth login`).
2. **Créer une organisation GitHub** pour l'école, avec une équipe « élèves » en lecture sur le dépôt. Mieux à partir d'une dizaine d'élèves.
3. **Rendre le dépôt public.** Le plus simple pour eux ; le kit devient alors visible de tous.

Attention : la vérification quotidienne des mises à jour (`brain maj verifier`) interroge le dépôt. Un élève qui perd l'accès ne verra plus les nouvelles versions, mais son Brain continue de fonctionner.

## Avant de publier

```bash
node scripts/verifier.mjs          # tout doit être cohérent
node --test tests/*.test.mjs       # tout doit passer
claude plugin validate .           # la marketplace
for p in plugins/*/; do claude plugin validate "$p"; done
```

Puis un essai à blanc :

```bash
node plugins/brain/moteur/brain.mjs installer /tmp/essai-brain
cd /tmp/essai-brain && node 00_systeme/moteur/brain.mjs check --rapport
```

## Numéroter

Le même numéro à trois endroits (le vérificateur le contrôle) :
- `plugins/brain/moteur/VERSION`
- `version` dans chaque `plugins/*/.claude-plugin/plugin.json`
- une entrée dans `plugins/brain/moteur/nouveautes.json`

`X.Y.Z` : **Z** pour une correction, **Y** pour une nouveauté, **X** quand un Brain existant doit être adapté.

## Dire ce qui change

`nouveautes.json` est ce que l'élève verra. Une entrée par version, écrite pour lui :

```json
{
  "version": "1.1.0",
  "date": "2027-01-15",
  "resume": "Le brief devient vocal, et une nouvelle routine range tes idées chaque soir.",
  "elements": [
    {
      "id": "routine-tri-du-soir",
      "type": "nouveau",
      "pack": "essentiel",
      "titre": "Une routine qui range tes idées chaque soir",
      "actions": [{ "type": "routine", "fichier": "tri-du-soir.md" }]
    },
    {
      "id": "correctif-coffre",
      "type": "securite",
      "pack": "essentiel",
      "titre": "Le coffre vérifie mieux sa clé",
      "actions": []
    }
  ]
}
```

- `type` : `nouveau`, `amelioration` ou `securite` (coché d'avance chez l'élève, qui peut refuser).
- `actions`, au choix :
  - `{ "type": "routine", "fichier": "tri-du-soir.md" }` — ajoute la routine depuis `modeles/routines/` ;
  - `{ "type": "fichier", "modele": "systeme/pouls.md", "vers": "00_systeme/pouls.md" }` — ajoute un fichier manquant depuis un modèle ;
  - `{ "type": "pack", "pack": "brain-erp" }` — note le pack comme voulu (l'assistant propose ensuite d'installer son plugin).

  Une action n'écrase jamais un fichier de l'élève.

## Publier

```bash
git add -A && git commit -m "Brain OS 1.1.0"
git tag v1.1.0
git push origin main --tags
```

C'est l'étiquette `vX.Y.Z` que les Brains des élèves repèrent. Sans étiquette, personne n'est prévenu.

> **Les étiquettes `v1.0.0` et `v1.1.0` restent à poser** : elles n'ont pas pu l'être automatiquement. Pour la version en cours : `git tag v1.1.0 && git push origin v1.1.0`, ou sur GitHub › Releases › *Draft a new release* › étiquette `v1.1.0`. C'est cette étiquette qui prévient les Brains déjà installés qu'une mise à jour existe.

## Ajouter un skill

1. Un dossier `plugins/<pack>/skills/<nom>/SKILL.md`, avec `name` (le nom du dossier) et une `description` qui dit ce qu'il fait et **« À utiliser pour… »** avec les phrases que dira l'élève.
2. Des étapes courtes, qui appellent le moteur pour tout ce qui doit être exact, et une section « Règles ».
3. Pas de jargon : l'élève ne lit pas le skill, mais l'assistant reprend ses mots.
4. `node scripts/verifier.mjs`.

## Si une version pose problème

Chez l'élève : « reviens à la version d'avant ». De ton côté : publie une version corrigée avec un numéro plus grand. Ne supprime pas une étiquette déjà publiée.
