# Composants tiers

Brain OS embarque deux composants libres, pour fonctionner sans rien télécharger :

| Composant | Où | Licence |
| --- | --- | --- |
| **Astronomy Engine** 2.1.19, de Don Cross — positions du Soleil, de la Lune et des planètes | `plugins/brain-spirit/skills/astrologie/scripts/vendor/astronomy.mjs` | MIT (texte en tête du fichier) |
| **Plus Jakarta Sans**, de Tokotype — la police de l'interface | `plugins/brain/moteur/interface/public/polices/` | SIL Open Font License 1.1 (`LICENCE-OFL.txt`) |

Le moteur lui-même n'a aucune dépendance : seulement Node.js.

## Inspirations

Le contrôle des actions, les consignes permanentes, le journal des actions et les relances préparées (version 1.1) reprennent des **idées** de [Nod](https://github.com/n8n-io/nod), l'assistant personnel de n8n GmbH, publié sous licence Apache-2.0. Aucun code de Nod n'est copié : ces mécanismes sont réécrits pour le moteur de Brain OS, qui fonctionne autrement (des skills et des hooks dans Claude Code, là où Nod est une application avec son propre serveur).
