# L’Afterwork — la PWA

Escape game comique à 1–4 joueurs, chacun sur son téléphone, une seule enquête partagée en direct.
Construit d’après `../docs/` (PRD, flux, user stories, design système, modèle de contenu, maquettes)
et le scénario `../../escapp-editor/story/story.json`.

## Lancer

```bash
npm install
npm run dev                       # http://localhost:3210
AFW_TIME_SCALE=0.05 npm run dev   # événements 20× plus rapides (tests)
npm run e2e                       # partie complète à 2 joueurs via l’API (serveur lancé avec AFW_TIME_SCALE=0.05)
npm run build && npm run leak-check   # vérifie qu’aucune réponse n’est dans le JS client
```

Sur ordinateur, l’appli s’affiche dans un cadre de téléphone (fenêtre ≥ 560 × 700) ; sur mobile, en plein écran.
Pour jouer à plusieurs sur un même navigateur : **un onglet = un joueur** (l’identité est gardée par onglet).

## Architecture

| Couche | Où | Rôle |
|---|---|---|
| Scénario (données) | `src/server/scenario/` | Contenu du téléphone, enveloppes, énigmes, aides, déposition, événements, dialogues. `server-only` : jamais envoyé tel quel. |
| Moteur | `src/server/engine.ts` | Actions, validation des codes (tolérante : casse, accents, espaces, abréviations d’adresse), ordonnanceur d’événements, appels (meneur unique, spectateurs, sonnerie, appel manqué, reprise si le meneur se déconnecte). |
| Projection | `src/server/projection.ts` | Ce qu’UN appareil a le droit de voir. Enveloppes fermées sans titre ni pièces. |
| Registre + temps réel | `src/server/store.ts` | Parties en mémoire + disque (`.data/games/*.json`), flux SSE par appareil, horloge 1 s, Web Push. |
| Médias | `src/server/media.ts` | Illustrations SVG dessinées côté serveur (le chantier médias n’a rien produit). Servies seulement si la pièce qui les contient est livrée. |
| Client | `src/client/` | Faux iPhone : écran verrouillé, 13 applis, journal d’équipe, appels, cinématiques, PWA. |

Recherches (Navigateur, Mapz, Instagrim) et profils Instagrim passent par le serveur : l’adresse du Burger Titan
ou le compte `@enzo.vanderbeck` ne quittent le serveur que quand on les cherche (et qu’ils sont débloqués).

## Choix faits là où les docs laissaient ouvert

- Code du téléphone : **6 chiffres JJMMAA (`140394`)**, décision de Rocma (le PDF dit 8 chiffres). L’aide n° 3 dit « JJMMAA ».
- Stockage : fichier JSON + mémoire au lieu de Supabase (aucune clé serveur Supabase disponible). Le stockage est isolé dans `store.ts` pour être remplacé. ⚠️ Sur Vercel (plusieurs instances, disque éphémère), il faut ce remplacement avant de déployer.
- Ajouts marqués `[Proposition]` dans `content.ts` / `calls.ts` : relances de l’avocat, appels entrants (Maman après l’env. 2, Jojo après l’env. 5), répliques des autres contacts, commentaires de l’audience.
