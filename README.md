# escape-game

Deux applis Next.js indépendantes, chacune avec son `package.json` :

| Dossier | Appli | Lancer |
|---|---|---|
| [`escapp-editor/`](escapp-editor/) | **Chambre noire**, l’éditeur visuel d’escape game (scènes, énigmes, fiches, carnet, mode multi) | `cd escapp-editor && npm install && npm run dev` → http://localhost:3000 |
| [`escapp-game/app/`](escapp-game/app/) | **L’Afterwork**, le jeu : une PWA qui simule un téléphone, pour 1 à 4 joueurs | `cd escapp-game/app && npm install && npm run dev` → http://localhost:3210 |

La conception du jeu (PRD, parcours, user stories, design system, maquettes) est dans [`escapp-game/docs/`](escapp-game/docs/). Le scénario est dans [`escapp-editor/story/story.json`](escapp-editor/story/), et l’éditeur l’affiche à l’adresse `/?histoire=afterwork`.

Les deux applis ont chacune leur README pour les détails.
