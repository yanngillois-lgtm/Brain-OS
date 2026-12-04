# Le contrat `brain-pont/1` : le cockpit central lit le Brain

Le **cockpit central** est un site en ligne (le premier : l'incubateur Infopreneur 3.0) qui reprend les écrans de
l'assistant et y ajoute la synthèse de tout le dirigeant. Il ne garde **aucune** donnée du Brain : quand la personne
l'ouvre sur son ordinateur, la page lit le Brain directement par l'interface locale.

```
navigateur de la personne (page du cockpit central, https://…)
        │  fetch http://127.0.0.1:4173/pont/v1/…  (en-tête X-Brain-Pont)
        ▼
interface locale de l'assistant (127.0.0.1 seulement) ──► le Brain (fichiers)
```

- Rien ne passe par internet : la requête va du navigateur à l'ordinateur lui-même. Le serveur du cockpit ne reçoit rien.
- Sur un autre appareil (téléphone, autre ordinateur), le pont ne répond pas : le cockpit le dit et garde fermées les
  parties qui viennent du Brain. C'est voulu : la vie et le patrimoine ne s'affichent que sur l'ordinateur de la personne.
- Lecture seule : aucune adresse du pont ne modifie le Brain.

## Relier

1. Dans l'interface de l'assistant, page **Réglages → Cockpit central** : l'adresse du cockpit (`https://…`), puis
   « Relier ». La clé s'affiche une seule fois ; le Brain n'en garde que l'empreinte (SHA-256), dans le dossier privé de
   l'ordinateur (`~/.brain-os/pont.json`), jamais dans le Brain.
   En ligne de commande : `brain pont activer --origine https://… --vers @fichier` (la clé s'écrit dans le fichier,
   jamais à l'écran ; refusé depuis une routine, la voix ou le téléphone).
2. Dans le cockpit central, page **Brain OS → Connexion** : la clé, gardée dans le navigateur de cet ordinateur seulement.
3. Couper : « Couper le lien » dans les réglages, ou `brain pont couper`. Une nouvelle clé remplace l'ancienne.

## Les règles du pont

| Règle | Comment |
| --- | --- |
| Une origine choisie | `Origin` doit être dans la liste ; sinon 403, sans en-tête CORS |
| Une clé | en-tête `X-Brain-Pont`, comparée à l'empreinte en temps constant ; sinon 401 |
| Lecture seule | `GET` (et le `OPTIONS` du navigateur) ; sinon 405 |
| Réseau privé | `Access-Control-Allow-Private-Network: true` sur la pré-vérification (Chrome) |
| Hôte | `127.0.0.1` ou `localhost` seulement, comme toute l'interface |
| Parties sensibles | servies seulement si la personne y a consenti (`00_systeme/moi/consentements.md`) |
| Pas de contenu | la médiathèque donne la description d'un média, jamais le fichier, le prompt ni les personnes |

## Les adresses (toutes en `GET`, réponses JSON)

| Adresse | Contenu |
| --- | --- |
| `/pont/v1/bonjour` | `contrat`, `version`, `assistant`, `prenom`, `parties` (vie, finances, patrimoine consenties ?) |
| `/pont/v1/aujourdhui` | brief, compteurs, priorités (titre, échéance, priorité, domaine), notifications, sauvegarde |
| `/pont/v1/dirigeant` | la vue dirigeant : entreprises, qui les pilote, chiffres clés des cockpits, à arbitrer, IA |
| `/pont/v1/revenus` | par entreprise : `centimes` sur 30 jours (cockpit : indicateur `ca` ; sinon tableau `ventes`), `null` si non mesuré ; `perso` : revenus déclarés (`budget/revenus.jsonl`) si `finances` consenti, sinon `null` |
| `/pont/v1/outils` | les outils de `outils.json` : nom, état, CLI, skill, à quoi il sert |
| `/pont/v1/medias` | les 500 derniers médias des `catalogue.jsonl` : type, sujet, mots-clés, origine, outil, `fournisseur` (anthropic, google, openai, midjourney, higgsfield, runway, elevenlabs, mistral, canva, base44, autre, aucun), droits, date, domaine, projet |
| `/pont/v1/patrimoine` | si `patrimoine` consenti : la liste des photos et la dernière (`investissements/bilan/AAAA-MM.json`) |
| `/pont/v1/vie` | si `vie-perso` ou `sante` consenti : les titres des notes récentes de la vie perso (et de la santé si consentie) |

Les montants des entreprises sont en **centimes** ; ceux de la photo de patrimoine en euros, comme le bilan.
