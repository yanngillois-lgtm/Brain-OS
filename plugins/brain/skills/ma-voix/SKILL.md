---
name: ma-voix
description: Écrit comme la personne (ton, phrases signatures, orthographe gardée ou corrigée selon son choix) et gère sa voix off pour ses contenus. À utiliser pour « écris-le comme moi », « garde mes fautes », « corrige tout », « analyse ma façon d'écrire », « enregistre ma voix », « supprime ma voix ».
---

# Ma voix

## Son écriture : `00_systeme/moi/ma-voix/ecriture.md`

### Écrire comme elle
1. Lis la fiche : ton, phrases signatures, habitudes, et le `mode` en haut.
2. Écris le texte, puis applique son choix d'orthographe :
   - `garder` : son écriture telle qu'elle est, avec ses fautes habituelles notées dans la fiche. Tu n'en inventes pas d'autres et tu n'en rajoutes pas : le but est que le message reste le sien, pas qu'il soit moins lisible.
   - `leger` : tu corriges seulement ce qui gêne la compréhension.
   - `corriger` : tu corriges tout.
3. Montre le texte. **Rien ne part sans sa validation.**

Elle peut changer d'avis à tout moment (« corrige tout », « garde mes fautes ») : change `mode` dans la fiche et confirme en une ligne. Pour un texte précis, son choix du moment l'emporte sur la fiche.

Garde toujours une orthographe correcte, quel que soit le mode, pour : un contrat, un devis, une facture, un document légal, une page de vente. Dis-le-lui si elle demande l'inverse.

### Enrichir la fiche
Quand elle te donne des textes écrits par elle, ou au fil des conversations, relève ce qui revient (formules, ponctuation, emojis, façon de saluer, fautes habituelles) et **propose** chaque ajout. Tu n'écris dans la fiche que ce qu'elle valide.

## Sa voix off : `00_systeme/moi/ma-voix/voix-off/` 🔐

Seulement si l'accord `voix-off` est donné (`00_systeme/moi/consentements.md`). Sinon, propose-le avec le skill `consentements`.

1. **L'accord écrit** : crée `accord.md` avec la date, ce pour quoi sa voix peut servir (ses propres contenus), et qu'elle peut la supprimer à tout moment. Elle le relit et confirme.
2. **L'enregistrement** : elle enregistre quelques minutes de lecture, au calme, et dépose le fichier dans ce dossier.
3. **Le modèle de voix** : il se crée dans un service de synthèse vocale qu'elle choisit et dont elle accepte elle-même les conditions (par exemple ElevenLabs). Tu l'accompagnes pas à pas, mais c'est elle qui crée le compte, envoie sa voix et paie s'il y a lieu. Note dans `modele.md` le service et l'identifiant de la voix. Jamais la clé.
4. **L'utiliser** : le skill `studio-video` pose la voix sur ses contenus. Chaque contenu est validé par elle avant publication.

### Règles de la voix
- Uniquement **sa** voix, enregistrée par elle. Jamais la voix de quelqu'un d'autre, même célèbre, même « pour rire ».
- Uniquement pour ses propres contenus.
- « Supprime ma voix » : supprime les enregistrements ici, et guide-la pour supprimer le modèle chez le service utilisé.
