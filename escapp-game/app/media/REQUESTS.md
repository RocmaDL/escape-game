# Médias : demandes, règles et inventaire

Format de l’inventaire : `id` — ce que montre l’image — où le joueur la voit — contraintes (indice à garder lisible et exact).
Source : audit `docs/audit/05-medias.md` (§2.1), mis à jour à chaque refonte.

## Fabriquer une image

```
node media/src/images/render.mjs [id …] [--out DIR] [--jobs N]   # une seule commande, une ou deux passes
node media/src/images/check.mjs                                  # références du scénario + planche des indices
```

- Une page `media/src/images/<id>.html` = une image `media/out/<id>.webp` (250 Ko maximum, `__size.maxKB`).
- Chrome est cherché dans `CHROME_PATH`, puis macOS, puis `/usr/bin/google-chrome`, `chromium`. Les pages sont servies
  par un petit serveur HTTP local (modules ES, polices, textures).
- Deux familles de pages :
  - **Scènes en volume** (`kit/gl3d.js`, three.js r170 dans `kit/vendor/three/`) : rendu flottant en lumière linéaire,
    carte de profondeur, puis développement par un profil d’appareil (`kit/devices.js`). Voitures : `kit/cars.js`
    (une seule Bestia, une seule Clio), personnes lointaines ou de dos : `kit/people3d.js`, décors : `kit/world3d.js`,
    `kit/scene-colombiere.js`.
  - **Documents et écrans** en HTML/CSS : soit tels quels (capture d’écran, visuel publié), soit « photographiés »
    (deux passes : capture PNG ×2, puis `window.__develop` développe la photo et met `__developed`).
- Polices : uniquement celles de `kit/fonts/` (OFL, licences dans chaque dossier), chargées par
  `await FONTS.need([...])` : une police absente fait échouer le rendu (plus de repli silencieux).
- Matières procédurales : `kit/textures.js` (bois, papier, bitume, gravier, pelouse, feuillage, crépi, léopard,
  paillettes, tissu, moquette, carton, peau, métal brossé).
- Décors partagés : `kit/scene-colombiere.js` (parking du château, 0:28 et 0:30), `kit/scene-magnolias.js` (la maison
  du PDG : portail doré, allée, hortensias, nains en marbre), `kit/scene-radar.js` (deux vues du radar), `kit/scene-openspace.js`
  (open space de Synergex, à réutiliser pour `kelly-bureau-1`), `kit/scene-bestia.js` (mises en scène de @labestia).
- L’écriture manuscrite d’un indice est un tracé (`kit/hand-adresse.js`, produit une fois par `tools/handpath.py`).
- Chaque page déclare son indice : `window.__clues = { text, zones: [{ label, x, y, w, h }] }` (`kit/clues.js`
  projette un objet 3D à l’écran). `render.mjs` les range dans `media/src/images/clues.json`, `check.mjs` les agrandit
  sur la planche `media/snaps/planche-NN.png` (non versionnée). Relecture humaine obligatoire avant livraison.

## Règles

1. **L’appareil d’abord.** Chaque image a un auteur et un appareil : jPhone (jour, nuit, caméra avant), compact de police
   au flash, radar infrarouge, reflex de presse, tirage argentique, capture d’écran. Profils dans `kit/devices.js`.
2. **Rien d’incrusté qu’une vraie image n’aurait pas.** Pas de légende, pas d’heure, pas de pastille : l’heure d’une story
   passe par le champ `sticker`, la légende par `caption`. Le texte autorisé est celui de la scène (enseigne, plaque,
   kakémono, étiquette de scellé) ou celui qu’un auteur ajoute lui-même avec l’outil texte d’une story.
3. **Zones sûres.** Story (9:16, affichée en `cover`) : tout indice dans les 80 % centraux de la largeur, hors des 15 %
   du haut et du bas. Facebouc : hauteur limitée à 520 px en `cover`. Grille de la Galerie : carré central.
4. **Jamais de visage net.** Personnes floues, de dos, lointaines, en contre-jour ou coupées par le cadre.
5. **Une seule Bestia, une seule maison.** Mêmes proportions, mêmes bandes, même plaque GZ-777-LB, lisible **uniquement**
   dans `parking`. Ailleurs : illisible (distance, flou, boue) ou absente.
6. **Révélations** (bible §10.1) : jamais l’adresse du Burger Titan, jamais Julie ni le foulard hors `couloir` et
   `mariage`, jamais Gaëtan suspect avant l’enveloppe 6.
7. Un média qui porte un indice va dans `media/out/` (servi par la route protégée), jamais dans `public/`.

## Inventaire

| Id | Ce que montre l’image | Où | Contraintes |
|---|---|---|---|
| `flyer` | Flyer « Synergie Disco Night » photographié sur le bureau de Kelly (1080×1440) | WhatsUp « Synergie Disco Night », Galerie `ph-flyer` ; base | « 21 h · Atelier lâcher-prise avec Julie M. », Domaine de la Colombière, traiteur La Famiglia Corleoni |
| `main-adresse` | Photo de police au flash : paume gauche de Max, adresse au stylo, réglet en L, étiquette de scellé | Gmaille `mail-av-env1`, Galerie « Pièces de l’avocat » ; env. 1 | « 15 allée des Magnolias !! » manuscrit, exact, lisible |
| `kelly-bureau-1` | Story Kelly 19:05 : Max qui craque à l’open space | `story-fou` ; base | Heure portée par l’appli ; agent Médias 2 |
| `kelly-bureau-2` | Même open space une seconde plus tard, Max hurle, bras levé | `story-fou` ; base | Le nom « Vanderbeck » vient de la légende HTML de la story (`caption`), pas de l’image |
| `buffet` | Buffet La Famiglia au flash, de travers (Steven) | `story-buffet`, posts et reel de Steven | Enseigne La Famiglia ; bol de bonbons ; Luca coupé au cadre |
| `buffet-2` | Le même buffet, photo soignée de la maison, sans personne | posts de La Famiglia | Enseigne |
| `buffet-3` | Gros plan flou des lasagnes et du bol de bonbons (Jojo) | Album « Jojo & Max 🤙 » `ph-jm-2` ; env. 4 | Bol de bonbons |
| `buffet-4` | La part de lasagne servie sur l’assiette, le plat entamé derrière (affiche du reel) | `fb-video-lasagnes` | Pas de texte cuit |
| `parking` | Story Kelly 0:28 : la Bestia de face, Dédé qui fume | `story-parking` ; base | Plaque complète GZ-777-LB lisible (seule image) ; pas de pastille cuite |
| `depart` | Story Kelly 0:30 : Max de dos vers sa Clio grise, la Bestia démarre au fond | `story-depart` ; base | 00:30 par `sticker` ; feux arrière du SUV ; plaque illisible |
| `couloir` | Story Steven 21:31 : la femme du PDG de dos tape à la porte du bureau | Gmaille `mail-av-env3` ; env. 3 | Foulard léopard coincé dans la porte ; texte de story « TU ME TROMPES ! » ; pas Camille |
| `suv-police` | Photo de police à l’aube : la Bestia dans les hortensias | `mail-av-env2` ; env. 2 | Seul « GZ-7 » lisible (boue) ; jaune à bandes violettes ; cavaliers numérotés |
| `portail` | Photo de police n° 7 : portail doré défoncé, confettis, Clio grise | `mail-av-env2` ; env. 2 | Même maison que `suv-police` |
| `radar-flou` | Cliché infrarouge du radar de feu rouge, deux vues | SMS `av-env5-a` ; env. 5 | « 28/11/2026 · 0 h 52 min 17 s – 212 bd Foch – 87 km/h », « FEU ROUGE DEPUIS 4,1 s » ; quelque chose noué sur la tête du conducteur ; passager |
| `radar-net` | Même cliché « défloutée » par Jojo | WhatsUp `jo-env6` ; env. 6 | Gaëtan reconnaissable (roux, lunettes rondes), yeux exorbités, cravate rouge nouée sur le front |
| `burger-titan` | Photo de presse du matin : carrefour, statue de 6 m, feu et radar | Article `art-burger` (env. 4) | Nom lisible ; radar visible ; jamais l’adresse |
| `burger-titan-2` | La statue de 6 m sur le toit, la nuit, photo de la marque | posts `burgertitan.valmont`, reel `fb-video-burger` | Jamais l’adresse |
| `rodeo` | Deux Bestia face à face, traces de pneus, de nuit, depuis une fenêtre | Article `art-rodeo` | SUV jaunes à bandes violettes, autocollant du chef |
| `rodeo-2` | La flotte de La Famiglia garée devant le restaurant, en fin de journée | post La Famiglia « Les voitures du personnel » (`world.ts:266`) | Pas de plaque lisible ; enseigne |
| `bestia-1`…`3` | Posts de `@labestia` : la voiture au garage, de profil, de nuit | Profil `labestia` (après `videoHacked`) | Pas de plaque ; « LA BESTIA » en bandeau de pare-brise sur la 3 |
| `enzo-anniv` | Enzo, le PDG et la Bestia au nœud rouge, dans l’allée | Profil `enzo.vanderbeck` | Personnes de loin ; pas de plaque |
| `enzo-nft` | Capture d’une place de marché de NFT : un chat, 0,003 € | Profil Enzo | Prix dérisoire lisible |
| `enzo-chicha` | Enseigne néon « Chicha Royale » et fumée | Profil Enzo | Nom lisible |
| `enzo-jetski` | Jet-ski sur sa remorque, sur un parking | Profil Enzo | Pas de légende cuite |
| `enzo-story` | Story Enzo 0:15, vue subjective : ses jambes en survêtement violet, le sachet de bonbons sur les cuisses, le volant, l’écran à 00:15 | Profil Enzo | Ni plaque, ni pseudo, ni adresse ; heure par l’appli ; aucun visage |
| `biscotte-2` | Biscotte dans le carton de la lampe-chat (colis Wizh) | Galerie, `ig-biscotte` | Carton imprimé |
| `mamie` | Anniversaire de Mamie Josette, bougies-chiffres « 91 » | Galerie « Famille », `fb-brigitte-mamie` | Pas de texte cuit |
| `mariage` | Tirage papier du mariage de Gaëtan et Julie | Galerie « Famille » `ph-mariage` ; env. 6 | Foulard léopard ; Gaëtan reconnaissable |
| `softball` | Tirage couleur 1989 : Marie-Christine Hennequin, blouse rouge, batte levée | Article `art-batte` ; env. 3 | Blouse rouge, sans écharpe, batte levée |
| `golf` | Golf caritatif : le PDG et le commandant Morel | `fb-golf`, post `synergex_officiel` | Kakémono « Golf caritatif Synergex » dans la scène |
| Visuels de publications | Carrousels, mèmes, images « Bonjour », cierges, gratin… (voir `src/images/` : `steven-*`, `synergex-*`, `memes-*`, `brigitte-*`, …) | `extra/social.ts` (ex-`slides` à émojis) | Visuels plausibles de leur auteur |
| `bruno-flou`, `selfie-tablier`, `jm-bruno`, `kelly-bureau-1`, `enzo-famiglia`, `biscotte-1`, `spotted-tablier` | Personnes en gros plan, selfies | — | Agent Médias 2 |
| `cam-*`, `micro-*`, `dance-*`, `rec-*` | Images de vidéos | — | Agent Médias 3 (extraites des vidéos finales) |

## Branchements à faire hors de `media/` (scénario et moteur)

Les variantes existent dans `media/out/` ; tant que le scénario ne les référence pas, `check.mjs` les liste comme
« non référencées ». Une image ne pointe que vers un seul auteur et un seul moment.

| Fichier | Item | Aujourd’hui | À mettre |
|---|---|---|---|
| `src/server/scenario/world.ts` | profil `lafamiglia.corleoni`, 1er post | `media: "buffet"` | `media: "buffet-2"` |
| `src/server/scenario/world.ts` | profil `lafamiglia.corleoni`, 2e post | `media: "rodeo"` | `media: "rodeo-2"` |
| `src/server/scenario/world.ts` | profil `burgertitan.valmont` | `media: "burger-titan"` | `media: "burger-titan-2"` |
| `src/server/scenario/content.ts` | `ph-jm-2` (album « Jojo & Max 🤙 ») | `media: "buffet"` | `media: "buffet-3"` |
| `src/server/scenario/extra/social.ts` | `fb-video-lasagnes` | `media: "buffet"` | `media: "buffet-4"` |
| `src/server/scenario/extra/social.ts` | `fb-video-burger`, `ig-burgertitan` | `media: "burger-titan"` | `media: "burger-titan-2"` |
| `src/server/scenario/extra/social.ts` | `fb-brigitte-gratin` | `slides` à émojis | `media: "brigitte-gratin"` (retirer `slides`) |
| `src/server/scenario/extra/social.ts` | `fb-brigitte-bonjour` | idem | `media: "brigitte-bonjour"` |
| `src/server/scenario/extra/social.ts` | `fb-video-chat` | idem | `media: "chat-piano"` |
| `src/server/scenario/extra/social.ts` | `fb-brigitte-cierges` | idem | `media: "brigitte-cierges"` |
| `src/server/scenario/extra/social.ts` | `ig-steven-buffet` | `media: "buffet"` + 3 slides | garder `media: "buffet"`, `slides: [{ media: "steven-lecon-1" }, { media: "steven-lecon-2" }, { media: "steven-lecon-3" }]` |
| `src/server/scenario/extra/social.ts` | `ig-valmont-memes` | 3 slides | `media: "memes-valmont-1"`, `slides: [{ media: "memes-valmont-2" }, { media: "memes-valmont-3" }]` |
| `src/server/scenario/extra/social.ts` | `ig-compta-memes` | 1 slide | `media: "compta-ref"` |
| `src/server/scenario/extra/social.ts` | `ig-synergex` | 3 slides | `media: "synergex-1"`, `slides: [{ media: "synergex-2" }, { media: "synergex-3" }]` |
| `src/server/scenario/extra/social.ts` | `ig-famiglia` | 1 slide | `media: "famiglia-lasagne"` |
| `src/server/scenario/extra/social.ts` | `ig-reel-tram` | 1 slide | `media: "tram-12min"` |
| `src/server/scenario/extra/social.ts` | `ig-reel-chat` | 1 slide | `media: "chat-7h"` |
| `src/server/engine.ts` | `allowedMedia` | sert `d.media` d’un post, pas ses `slides` | ajouter `if (d.kind === "post") d.slides?.forEach((s) => s.media && out.add(s.media));` sinon les diapositives d’images répondent 403 |

Facebouc n’affiche que `media` ou la première diapositive (`facebouc.tsx:212`) : pour un post Facebouc, utiliser `media`.


## Agent Médias 2 (personnes, pellicule, système) — à brancher par les agents d’appli

- `spotted-tablier` — photo « Spotted » de Kelly (Max, Jojo, Gaëtan en tablier vus par la porte de la cuisine, émojis sur les visages) — post Kelly `world.ts:254` (remplace `selfie-tablier` dans ce post) — fichier rendu, non référencé dans `src/`.
- `av-<slug>` (36 fichiers, liste dans `media/MANIFEST-MEM.md`) — photos de contact et d’avatar — Contacts, WhatsUp, Téléphone (`phone.tsx:656` affiche encore des initiales), Instagrim — non référencés dans `src/`.
- `mem-*` (67) — pellicule de la Galerie (bible §7) — à déclarer dans les données de la Galerie.
