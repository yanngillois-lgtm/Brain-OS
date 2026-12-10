# Brain OS

**Ton second cerveau et ton assistant personnel, dans un dossier de ton ordinateur.**

Brain OS s'installe avec Claude Code. Il crée un dossier — ton *Brain* — qui range ta vie de dirigeant (tes entreprises, tes projets, tes idées, tes tâches, et si tu le veux ta vie perso et ton patrimoine), et il donne à ton assistant de quoi travailler pour toi : une mémoire, des agents, des routines, une voix.

Tout reste chez toi : des fichiers lisibles, sur ton ordinateur, sauvegardés et chiffrés.

Par [Yann Gillois — yann.assistant.web](https://www.instagram.com/yann.assistant.web) · SoloWeb IA Academy.

---

## Installer

Il te faut [Claude Code](https://claude.com/claude-code), Node.js 20 ou plus, et Git. Puis, dans un terminal :

```bash
claude plugin marketplace add yanngillois-lgtm/Brain-OS
claude plugin install brain@brain-os
```

Ouvre Claude Code et dis simplement :

> **installe mon Jarvis**

L'assistant te pose dix questions, te demande ton accord pour chaque partie sensible, crée ton Brain, le protège, le sauvegarde, et lance ton interface. Compte 15 minutes en mode express.

Le guide pas à pas, pour Windows et Mac : **[INSTALLATION.md](INSTALLATION.md)**.

## Ce que tu obtiens

```
Mon Brain/
├── 00_systeme/          qui tu es, la personnalité de ton assistant, ses routines, le moteur
├── 01_domaines/         tes entreprises (et ta vie perso, ton patrimoine, si tu le veux)
│   └── entreprise-…/
│       ├── departements/    ce qui est vrai dans l'entreprise : offres, clients, chiffres
│       ├── casquettes/      les rôles : marketing, ventes, finances…
│       │   └── marketing/agents/veilleur/missions/…   les agents, leurs missions, leurs exemples réussis
│       └── projets/         ce qui a un début et une fin
├── 02_partage/          ce qui sert à tout : tableaux, réseau, connaissances, médias, applis
├── 03_skills/           tes propres savoir-faire
├── 04_espace-de-travail/  boîte de réception, journal des sessions, brief, notifications
└── 05_registre/         l'annuaire : où est chaque casquette, chaque agent, chaque outil
```

Quatre niveaux, toujours les mêmes : **domaine › casquette › agent › mission**.

## Les packs

Commence avec l'essentiel. Ajoute le reste quand tu en as besoin : `claude plugin install <pack>@brain-os`.

| Pack | Ce qu'il apporte | Skills |
| --- | --- | --- |
| `brain` — l'essentiel | l'installation, l'assistant, le profil du dirigeant, les idées 💡, les tâches, le journal, la mémoire, les agents créés à la demande, les routines, le brief, la rétrospective, le check, le nettoyage, les outils, le coffre-fort, la sauvegarde chiffrée, les mises à jour, les packs, l'interface et la voix, la désinstallation, **le contrôle des actions, les règles, les relances préparées**, **les cockpits de tes entreprises et la vue dirigeant** | 43 |
| `brain-entreprise` | casquettes, charte graphique, tableau de bord, écosystème IA (méthode SCALE), notes d'appel, réseau, archivage | 8 |
| `brain-erp` | vues de l'interface, clients et ventes, registre des applis, vibe coding, facturation électronique, RGPD | 6 |
| `brain-24h` | ton assistant sur ton téléphone (Telegram), sur un serveur | 2 |
| `brain-studio` | studio vidéo, médiathèque | 2 |
| `brain-webinaire` | webinaires sur ton serveur : inscription, salle, chat, sondages, offre, replay, séances automatisées | 2 |
| `brain-vie` | patrimoine, immobilier, budget, administratif, accès d'urgence, santé et énergie, vie perso, apprentissage, introspection | 9 |

## Ce qui te protège

- **Ton accord, partie par partie.** Santé, vie perso, finances, patrimoine, introspection, voix : rien n'est créé ni retenu sans ton oui, et tu peux le retirer.
- **Jamais de mot de passe dans le Brain** ni dans la conversation. Un contrôle le vérifie avant chaque sauvegarde.
- **Les parties sensibles ne partent jamais en clair** : elles sont scellées dans un coffre chiffré (AES-256), dont la clé reste sur ton ordinateur, avec un kit de récupération à imprimer.
- **Trois copies** : ton ordinateur, une copie chiffrée ailleurs, une copie GitHub privée — et un test de restauration.
- **Ton assistant prépare, tu décides** : il ne publie, n'envoie, ne paie et ne supprime rien sans toi. Depuis la version 1.1, ce n'est plus seulement une consigne : un programme le vérifie avant chaque action dans tes applications, et applique tes règles (« demande-moi toujours avant de… », « tu peux… sans demander »).
- **Tout se voit** : chaque action faite dans tes applications est notée dans un journal, avec ce qui l'a autorisée. Une action n'est jamais refaite toute seule.
- **Les mises à jour demandent ton accord**, élément par élément. Tes données ne sont pas touchées. Depuis la version 1.2, tout se fait dans l'interface : l'onglet « Mises à jour » pour installer une nouvelle version, l'onglet « Packs » pour ajouter un pack d'options.
- **Tu peux tout effacer** : la désinstallation a quatre verrous et te remet un certificat.

Le détail, et ce que Brain OS ne protège pas : [docs/securite.md](docs/securite.md).

## Pour aller plus loin

- [docs/architecture.md](docs/architecture.md) — comment c'est rangé, et les commandes du moteur
- [docs/feuille-de-route.md](docs/feuille-de-route.md) — ce qui n'est pas encore dans cette version
- [docs/publier-une-version.md](docs/publier-une-version.md) — pour l'auteur : tester, publier, donner l'accès
- [CHANGELOG.md](CHANGELOG.md) · [NOTICES.md](NOTICES.md)

## Vérifier le dépôt

```bash
node scripts/verifier.mjs          # manifestes, skills, commandes citées
node --test tests/*.test.mjs       # le moteur, dans un dossier temporaire
```

Ces vérifications tournent toutes seules à chaque envoi, sous Linux, macOS et Windows (onglet *Actions* du dépôt).

---

© Yann Gillois. Tous droits réservés, sauf les composants tiers listés dans [NOTICES.md](NOTICES.md).
