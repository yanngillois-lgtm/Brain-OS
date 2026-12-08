# Growth Engine — modèle de données

Des fichiers, pas une base. Trois endroits, trois règles.

| Où | Quoi | Sauvegardé sur GitHub ? |
| --- | --- | --- |
| `01_domaines/<entreprise>/croissance/` | tout ce qui appartient à **une** entreprise | oui (privé) |
| `02_partage/donnees/` | `idees` et `contenus`, qui existent déjà et portent un champ `domaine` | oui |
| `~/.brain-os/croissance/<entreprise>/` | jetons, file de travaux, caches de collecte | **non, jamais** |

**L'isolation tient au chemin** : toute fonction du moteur prend l'entreprise en premier argument et ne lit que son dossier. Un test vérifie qu'aucune fonction ne renvoie une ligne d'une autre entreprise (AC-01). La vue « toutes les entreprises » appelle chaque entreprise l'une après l'autre et n'additionne que des compteurs.

## Le dossier d'une entreprise

```
01_domaines/entreprise-<nom>/croissance/
├── marque.md            la fiche de marque (ADN), avec un en-tête structuré
├── reglages.json        objectifs, plateformes, rythme, source principale de chaque pôle, autonomie
├── budget.json          garde-fous publicitaires
├── campagnes.jsonl
├── declinaisons.jsonl
├── publications.jsonl
├── concurrents.jsonl
├── reperes.jsonl        contenus de concurrents repérés
├── mesures.jsonl        mesures organiques, une ligne par publication et par relevé
├── pubs.jsonl           campagnes, ensembles, créations, annonces (miroir de Meta)
├── mesures-pubs.jsonl
├── validations.jsonl
├── essais.jsonl         tests A/B
├── bilans/              un fichier par publication analysée
└── studio/<projet>/     montage.json, transcription, rendus (les fichiers lourds vont dans la médiathèque)
```

## Les entités

Champs communs à toutes les lignes : `id`, `cree`, `maj`, `statut`. Le champ `domaine` n'est écrit que dans les tableaux partagés ; ailleurs, c'est le dossier qui le dit.

| Entité du PRD | Fichier | Champs propres |
| --- | --- | --- |
| Business, BrandProfile, Offer, Audience | `marque.json` | `nom`, `description`, `positionnement`, `audiences[]`, `problemes[]`, `transformation`, `offres[]` (liens vers `departements/offres`), `ton`, `vocabulaire[]`, `interdits[]`, `preuves[]`, `canaux[]`. L'identité visuelle reste dans `charte/` (un fait, un seul endroit) |
| Idea | `02_partage/donnees/idees.jsonl` (existant) | on ajoute `analyse` : `probleme`, `audience`, `objectif`, `offre`, `pilier`, `plateformes[]`, `risque_repetition` |
| ContentCampaign | `campagnes.jsonl` | `idee` (id), `titre`, `objectif`, `pilier`, `offre`, `pole` (`organique` ou `publicite`) |
| ContentAsset + ContentVariant | `declinaisons.jsonl` | `campagne`, `format` (`reel`, `short`, `tiktok`, `video-longue`, `carrousel`, `post`, `article`, `newsletter`, `story`, `pub-video`, `pub-image`), `plateforme`, `script`, `accroches[]`, `fichiers[]`, `projet_studio`, `version_validee` |
| ScheduledPost + PublishedPost | `publications.jsonl` | `declinaison`, `compte`, `prevu_le`, `cle` (clé d'idempotence), `essais`, `id_plateforme`, `lien`, `publie_le`, `erreur` |
| OrganicMetric | `mesures.jsonl` | `publication`, `releve_le`, `vues`, `portee`, `duree_moyenne`, `j_aime`, `commentaires`, `partages`, `enregistrements`, `source` (nom du connecteur). Un champ absent reste absent : jamais de zéro inventé |
| Competitor | `concurrents.jsonl` | `nom`, `identifiant`, `lien`, `plateforme`, `langue`, `niche`, `frequence`, `notes` |
| CompetitorContent | `reperes.jsonl` | `concurrent`, `lien`, `publie_le`, `vues`, `mediane_compte`, `ecart` (vues ÷ médiane), `taille_echantillon`, `analyse` (accroche, promesse, structure, durée, appel à l'action), `adapte_en` (id d'idée) |
| PublishingAccount, AdAccount, ToolConnection | `~/.brain-os/croissance/<entreprise>/comptes.json` | `plateforme`, `identifiant`, `nom_public`, `droits[]`, `connecte_le`, `expire_le`, `capacites{}`, jetons |
| AdCampaign, AdSet, AdCreative, Ad | `pubs.jsonl` | `niveau` (`campagne`, `ensemble`, `creation`, `annonce`), `parent`, `id_meta`, `budget_jour`, `etat_meta`, `declinaison` |
| AdMetric | `mesures-pubs.jsonl` | `objet`, `jour`, `depense`, `impressions`, `clics`, `prospects`, `achats`, `source_conversion` |
| BudgetPolicy | `budget.json` | `plafond_jour`, `plafond_mois`, `plafond_campagne`, `variation_max_pct`, `actions_auto[]`, `actions_a_valider[]`, `arret_urgence` |
| Approval | `validations.jsonl` | `objet`, `version`, `empreinte` (hachage du fichier validé), `decision`, `par`, `le` |
| Experiment | `essais.jsonl` | `hypothese`, `variable`, `periode`, `indicateur`, `regle`, `resultat`, `conclusion`, `fiabilite` |
| MediaProject, Timeline, MediaFile | `studio/<projet>/montage.json` | voir plus bas |
| AgentTask | `~/.brain-os/croissance/<entreprise>/travaux/*.json` | `type`, `entree`, `etat`, `avancement`, `essais`, `prochain_essai`, `cle`, `erreur` |
| ToolCall | `02_partage/donnees/executions.jsonl` (existant) | on ajoute `outil`, `fournisseur`, `cout_annonce`, `cout_reel` |
| AuditLog | `04_espace-de-travail/actions.jsonl` (existant, tenu par la garde) | inchangé |
| Agent | dossiers `agents/` + `05_registre/agents.md` (existant) | inchangé |
| Tenant, User, Membership | — | sans objet : un Brain = une personne |

## La traçabilité

```
publication → declinaison → campagne → idee
mesure      → publication
annonce     → declinaison (la création vient d'un contenu)
repere      → idee (quand on l'adapte)
```

Chaque flèche est un identifiant stocké dans la ligne de gauche. Remonter d'une publication à son idée se fait en trois lectures.

## Les statuts d'une déclinaison

`idee` → `a-strategier` → `brief-valide` → `script-a-produire` → `script-a-valider` → `production` → `montage` → `revue` → `approuve` → `programme` → `publie` → `analyse`, plus `bloque`, `annule`, `echec-publication`, `a-corriger`. Le moteur refuse un saut qui passe par-dessus une validation (`script-a-valider`, `revue`).

## Le projet de montage (`montage.json`)

```json
{
  "version": 3,
  "format": { "largeur": 1080, "hauteur": 1920, "ips": 30 },
  "sources": [{ "id": "s1", "fichier": "mediatheque/…/prise-1.mp4", "duree": 184.2 }],
  "transcription": "transcription.json",
  "segments": [{ "source": "s1", "debut": 12.4, "fin": 31.0, "raison": "accroche" }],
  "sous_titres": { "style": "charte", "lignes": 2 },
  "habillage": [{ "type": "titre", "texte": "…", "de": 0, "a": 2.5 }],
  "son": { "normaliser": true, "musique": null },
  "export": { "codec": "h264", "debit": "8M" },
  "historique": [{ "version": 2, "consigne": "enlève les silences", "le": "…" }],
  "rendus": [{ "version": 3, "fichier": "…", "empreinte": "sha256:…" }]
}
```

Un clip tiré d'une vidéo longue garde `source` et ses minutages : on sait toujours d'où il vient.

## Volumes

Un créateur actif produit quelques milliers de lignes par an et par entreprise : les `.jsonl` suffisent. Seul `mesures.jsonl` grossit vite ; il est découpé par année (`mesures-2026.jsonl`).
