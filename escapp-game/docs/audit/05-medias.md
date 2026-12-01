# Audit 05 — Médias : images, vidéos, sons

Périmètre : tout ce que le joueur voit ou entend comme « fichier » dans le téléphone de Max (photos, stories, posts, pièces jointes, vidéos, vocaux, messagerie, sons d’interface, ambiances), la chaîne qui les fabrique (`media/src/…`) et celle qui les sert (`src/server/…`, `src/app/api/…/media`). Chemins relatifs à `escapp-game/app` sauf mention contraire. Audit en lecture seule : rien n’a été modifié dans le dépôt hormis ce fichier.

Prototypes, scripts et captures : `/tmp/claude-1000/-home-rocma-Dev-escape-game/0c854852-0634-40fe-ad82-25aab2173dfe/scratchpad/audit-medias/` (abrégé `$SCRATCH` plus bas ; ce dossier est temporaire, à recopier si on veut le garder).

## Résumé

- Les images réellement servies sont les 49 WebP de `media/out/` ; les SVG de `src/server/media.ts` ne servent plus que de secours. Le README (ligne 28) et l’en-tête de `media.ts` disent le contraire.
- Le mécanisme anti-fuite est sain : un fichier n’est servi que si la pièce qui le contient est livrée. Toute amélioration doit passer par la même route.
- Réalisme actuel : 2/5 en moyenne. Tout est dessiné en aplats vectoriels « cartoon » (personnages à gros yeux, voitures en boîtes), puis légèrement « développé » (grain, vignettage). Les vidéos sont des dessins animés d’un autre style que leurs affiches. Les voix sont des voix de synthèse macOS.
- Six défauts bloquants : pipeline images cassé sous Linux (Chrome introuvable, polices de repli qui changent l’écriture manuscrite de l’indice), pastille d’heure en double sur la story de l’indice de l’enveloppe 2, mauvais personnage dans la story du couloir (Camille au lieu de la femme du PDG), durées de vocaux affichées sans rapport avec les fichiers, pipelines vidéo et son impossibles à relancer sous Linux, une image rendue mais jamais servie.
- Ce qui peut devenir indiscernable du vrai avec HTML/CSS/JS : documents, captures, flyers, tickets, écrans, enseignes, plaques, images de vidéosurveillance et de radar, scènes de nuit, objets simples, pluie, néons, bougies. Prouvé par deux prototypes (flyer photographié, sonnette infrarouge) et une vidéo de 4 s.
- Ce qui ne l’est pas : des visages nets en gros plan (selfies). Contournement prouvé par le troisième prototype (photo de soirée au flash, floue) ; pour les selfies, il faut des cadrages ou un filtre assumé.
- Le plus gros gain d’immersion ne coûte presque rien : une pellicule de 40 photos sans indice, des avatars, des vraies petites vidéos pour les « reels », des photos dans les articles.

---

## 1. Comment les médias sont servis (vérifié dans le code)

| Étape | Où | Ce que fait le code |
|---|---|---|
| Demande | `src/client/ui/media.tsx:44`, `:97`, `:144`, `:182`, `:208` ; `src/client/apps/messages.tsx:335` | Le client demande `media(id)` (image), `media("video:<itemId>")` (MP4) ou `media("audio:<itemId>")` (vocal). |
| Autorisation | `src/app/api/games/[code]/media/[id]/route.ts:29-32` | Pour `video:`/`audio:`, il faut que l’item soit livré (`delivered[ref]`). Pour une image, il faut que l’id figure dans `allowedMedia(game)`. Sinon 403 « Pas encore. ». |
| Liste blanche des images | `src/server/engine.ts:893-912` | `allowedMedia` collecte les médias des items livrés : photo, affiche + images d’une vidéo, images d’une story, image d’un post ou d’un article, pièces jointes image des messages et mails, posts et stories des profils Instagrim déjà consultés. |
| Fichier | `route.ts:15-23` | `video:<id>` → `media/out/video/<id>.mp4` ; `audio:<id>` → `media/out/audio/<id>.m4a\|mp3\|wav` ; sinon `media/out/<id>.webp\|png\|jpg`. |
| Secours | `route.ts:61-66` → `src/server/media.ts:389-398` | Seulement si aucun fichier : SVG dessiné côté serveur. Les 49 ids ayant un WebP, ce chemin n’est jamais pris aujourd’hui. |
| Cache | `route.ts:41-50` | `private, no-cache` + ETag ; plages (Range) gérées pour la vidéo. |

Règles à garder pour toute refonte :
1. Un média qui porte un indice, un personnage verrouillé (Enzo, la Bestia) ou un lieu-réponse va dans `media/out/` et n’est servi que par cette route. Jamais dans `public/`.
2. Seuls les éléments décoratifs sans contenu narratif (textures de papier, grain, sons d’interface) peuvent aller dans `public/`.
3. Un nouveau type de fichier (sous-titres VTT, vidéo de reel) doit suivre la même règle : un préfixe `kind:` dont l’autorisation est `delivered[itemId]` (comme `video:` et `audio:`).

## 2. Inventaire complet

### 2.1 Images (49 fichiers `media/out/*.webp`)

Colonnes : où et quand le joueur la voit ; l’indice qu’elle porte (à garder lisible et exact dans tout nouveau rendu) ; note de réalisme actuelle sur 5 ; technique cible et difficulté (★ facile, ★★ moyen, ★★★ difficile). « Base » = livré au déverrouillage du téléphone (`src/server/scenario/events.ts:19-34`).

| Id | Ce qu’elle montre | Où et quand | Indice à préserver | Réal. | Cible |
|---|---|---|---|---|---|
| `flyer` | Flyer « Synergie Disco Night » | WhatsUp « Synergie Disco Night » (`content.ts:137-140`, Kelly, Hier 17:30) + Galerie `ph-flyer` (`content.ts:448`) ; base | « 21 h · Atelier lâcher-prise avec Julie M. » (Julie M. = Julie Marchal, cf. `story.json`) ; Domaine de la Colombière ; traiteur La Famiglia Corleoni | 2 | Document HTML photographié sur un bureau. Prototype A. ★ |
| `main-adresse` | Main gauche, « 15 allée des Magnolias !! » au stylo | Gmaille `mail-av-env1` (`content.ts:185-200`, env. 1) + Galerie « Pièces de l’avocat » | Adresse exacte, manuscrite | 1 | Photo de police au flash : main en relief (SDF), peau texturée, encre qui saute dans les plis, échelle médico-légale en L et étiquette de scellé « Pièce n° 4 » posées à côté. Écriture : tracé SVG fait à la main (aucune police). ★★ |
| `kelly-bureau-1` | Story Kelly 19:05 : Max qui craque à l’open space | Instagrim `story-fou` (`content.ts:320-326`) ; base | Légende « Le gars est complètement fou » (HTML) ; heure 19:05 | 2 | Max loin, flou de bougé, filmé par-dessus un écran ; heure en `sticker`. ★★★ |
| `kelly-bureau-2` | Même scène, texte « VANDERBECK, TU VAS ME LE PAYER ! » cuit | `story-fou` | Le nom « Vanderbeck » (commentaire de la page : « c’est l’indice du nom ») | 2 | Texte de story Instagrim dans la zone sûre centrale (il est rogné aujourd’hui). ★★ |
| `buffet` | Buffet La Famiglia, Luca qui sert, bol de « bonbons » | 7 usages : `story-buffet` (`content.ts:327`), Galerie `ph-jm-2` (`:457`, env. 4), posts Steven et La Famiglia (`world.ts:258`, `:266`), `fb-video-lasagnes` (`extra/social.ts:186`), `ig-steven-buffet` (`:257`), `ig-reel-steven` (`:323`) | Enseigne La Famiglia ; bol de bonbons (fil des « bonbons » de Luca et d’Enzo) | 2 | Variantes par auteur (voir P1-2). Nourriture et enseigne : ★★ ; Luca coupé au cadre. |
| `parking` | Story Kelly 0:28 : la Bestia de face, Dédé qui fume | Instagrim `story-parking` (`content.ts:328`) ; base | Plaque complète GZ-777-LB (réponse env. 3) ; heure 00:28 ; Dédé à côté du SUV | 2 | Nuit, lampadaire au sodium, reflets sur le capot ; Dédé en silhouette avec la braise de la cigarette ; plaque française exacte. ★★ |
| `depart` | Story Kelly 0:30 : Max part dans sa Clio grise, un SUV jaune démarre au fond | `story-depart` (`content.ts:329`) ; base | Heure 00:30 (0 h 30 + 1 h 05 = `0135`, env. 2) ; Clio grise ; feux arrière du SUV | 2 | Max de dos, flou ; traînées des feux arrière. ★★ |
| `couloir` | Story Steven 21:31 : porte « NE PAS DÉRANGER », foulard léopard, une femme crie « TU ME TROMPES ! » | Gmaille `mail-av-env3` (`content.ts:216-226`, env. 3) | Foulard léopard qui dépasse de la porte du bureau ; la femme (épouse du PDG) crie sans qu’on voie avec qui | 2 | Voir P0-3 : épouse du PDG de dos, foulard coincé sous la porte. Intérieur au flash : ★★ |
| `selfie-tablier` | Selfie 20:05 de Max, Jojo, Gaëtan en tablier La Famiglia | Galerie `ph-selfie` (`content.ts:444`), post de Kelly (`world.ts:254`), `ig-kelly-tablier` (`social.ts:246`) ; base | Tabliers La Famiglia (objet saisi n° 3, `content.ts:239`) ; Gaëtan présent (lunettes rondes, roux, chemise vert sauge) | 2 | Visages : ★★★ (voir §5.3). |
| `bruno-flou` | Photo floue de « la femme de ma vie » | WhatsUp `jo-4` (`content.ts:118-121`) + Galerie `ph-bruno` ; base | Aucun code ; gag | 2 | Flash + pose lente + flou. Prototype C. ★★ |
| `jm-bruno` | Selfie Jojo + Bruno joue contre joue, barbe visible | `ig-jojo` (`social.ts:237`, base), profil `jojo_h4ck` (`world.ts:296`), Galerie `ph-jm-1` (env. 4) | Barbe de Bruno (gag) ; texte cuit « 23:10 · moi et ELLE 😍 » | 2 | ★★★ (selfie). |
| `biscotte-1` | Biscotte sur le parquet | Galerie + post `le_maxou` (`world.ts:300`) | Aucun | 2 | Chat : ★★★ sauf astuce (dans l’ombre, yeux au flash). |
| `biscotte-2` | Biscotte dans le carton de la lampe-chat | Galerie + `ig-biscotte` (`social.ts:317`) | Gag du colis Wizh (`mail-wish`) | 2 | Carton imprimé ★ ; oreilles qui dépassent ★★. |
| `mamie` | Anniversaire de Mamie Josette, 91 ans | Galerie « Famille » + `fb-brigitte-mamie` (`social.ts:97`) | Aucun ; texte cuit « Mamie Josette, 91 ans » | 2 | Pièce éclairée par les bougies, visages bas et flous ; « 91 » en bougies-chiffres. ★★ |
| `mariage` | Mariage de Gaëtan et Julie | Galerie « Famille » `ph-mariage` (`content.ts:455`, env. 6) | Foulard léopard de Julie (comparaison avec `couloir`) ; Gaëtan reconnaissable (sert au défloutage) | 2 | Photo d’un tirage papier de 6 ans (bord blanc, couleurs passées, reflet). Plan d’ensemble, visages petits. Léopard procédural (Voronoï). ★★ |
| `golf` | PDG et commandant Morel au golf | `fb-golf` (`content.ts:335`) + post `synergex_officiel` (`world.ts:262`) ; base | Le PDG et Morel sont amis ; titre cuit « Golf caritatif Synergex » | 2 | Photo d’entreprise : deux hommes à 15 m, kakémono « Golf caritatif Synergex » dans la scène. ★★ |
| `rodeo` | Deux Bestia face à face, traces de pneus | Article `art-rodeo` (`content.ts:362`, « Photo d’un lecteur ») + post La Famiglia (`world.ts:266`) ; base | SUV jaunes à bandes violettes, autocollant du chef sur les portières | 2 | Deux variantes (P1-2). Nuit, depuis une fenêtre, reflet de la vitre. ★★ |
| `softball` | Marie-Christine Hennequin, 1989, blouse rouge, batte levée | Article `art-batte` (`content.ts:417`, env. 3) | Elle sait manier une batte ; « blouse rouge, sans écharpe, la batte déjà levée » (texte de l’article) | 2 | Tirage couleur 1989 numérisé : couleurs virées, grain argentique, fuite de lumière ; joueuse à 10 m. ★★ |
| `burger-titan` | Carrefour du Burger Titan, statue de burger de 6 m, feu, radar | Article `art-burger` (`content.ts:429`, joint par Maman à l’env. 4) ; posts `burgertitan.valmont` (`world.ts:270`, `social.ts:198`, `:311`) | Nom du fast-food lisible (à chercher dans Mapz) ; radar de feu rouge visible. JAMAIS l’adresse (212 bd Foch = réponse env. 5) | 2 | Photo de presse du matin. ★★ |
| `suv-police` | Photo de police à l’aube : la Bestia dans les hortensias, plaque boueuse | Gmaille `mail-av-env2` (`content.ts:201-215`, env. 2) | Seul « GZ-7 » lisible (pousse vers la story du parking) ; jaune à bandes violettes | 2 | Aube grise, flash cobra, cavaliers jaunes numérotés de police scientifique. ★★ |
| `portail` | Photo de police n° 7 : portail doré défoncé, confettis, Clio grise | `mail-av-env2` | Clio grise de Max devant ; confettis de la soirée | 2 | Idem, même maison que `suv-police` et la vidéo. ★★ |
| `radar-flou` | Cliché infrarouge du radar, conducteur méconnaissable | SMS `av-env5-a` (`content.ts:60-63`, env. 5) | Bandeau « 28/11/2026 · 0 h 52 min 17 s – 212 bd Foch – 87 km/h », « FEU ROUGE DEPUIS 4,1 s » ; quelque chose noué sur la tête du conducteur ; passager | 2 | N&B infrarouge à travers le pare-brise, reflets, flash. ★★ |
| `radar-net` | Même cliché « défloutée » par Jojo | WhatsUp `jo-env6` (`content.ts:130-133`, env. 6) | Gaëtan reconnaissable, yeux exorbités, cravate rouge de Max façon Rambo (`story.json`) | 2 | Même géométrie que `radar-flou`, retraitée façon « reconstruction maison » (accentuation excessive, couleurs estimées). Le côté artificiel devient diégétique. ★★ |
| `cam-1` | Sonnette 01:29:51 : SUV en haut de l’allée, portière ouverte | Affiche de `vid-cam` + image de secours (`content.ts:477-485`) ; après `videoHacked` | « @labestia » sur la lunette (mène au compte Instagrim) ; horodatage ; personne au volant | 2 | Prototype B. ★★ |
| `cam-2` | 01:30:04 : le SUV se met à rouler | `vid-cam` | Horodatage ; pas de conducteur | 2 | Extraite de la vidéo refaite. |
| `cam-glitch` | « Signal perdu » | `vid-cam` | — | 2 | Vraie corruption H.264 (voir §7.4). |
| `cam-3` | 01:36:12 : femme en robe de chambre | `vid-cam` | Plaque GZ-777-LB, « @labestia » | 2 | Extraite de la vidéo. |
| `cam-4` | 01:36:30 : batte levée | Jamais servie (P0-5) | — | 2 | À intégrer ou supprimer. |
| `cam-5` | 01:36:41 : la batte, quelqu’un à terre | `vid-cam` | — | 2 | Extraite de la vidéo. |
| `micro-1`…`micro-4` | Affiche et images de `vid-micro` (discours, Max sur scène, sécurité) | WhatsUp `disco-1` (`content.ts:141-144`) ; base | Max menace le PDG en public : « J’irai te le dire chez toi ! » | 2 | Extraites de la vidéo refaite (plan large depuis la foule). |
| `dance-1`…`dance-3` | Affiche et images de `vid-dance` | Galerie ; base | Cravate rouge de Max nouée sur le front de Gaëtan (sert à `radar-net`) | 2 | Extraites de la vidéo refaite. |
| `rec-1`…`rec-4` | Images de `vid-rec22` (PDG et Enzo derrière la fontaine) | Album « Jojo & Max 🤙 » (env. 4) | Dispute sur l’héritage (fausse piste Enzo) | 2 | Vidéo « de poche » (voir §5.5). |
| `bestia-1`…`bestia-3` | Posts de `@labestia` | Profil `labestia` (`world.ts:272-281`, après `videoHacked`) | Pas de plaque (consigne des pages) ; jaune et violet ; titre cuit « LA BESTIA » sur la 3 | 2 | Voiture au garage, de profil, de nuit. « LA BESTIA » en bandeau de pare-brise (culture tuning). ★★ |
| `enzo-anniv` | Enzo, le PDG et la Bestia, nœud rouge | Profil `enzo.vanderbeck` (`world.ts:285`, après `labestiaSeen`) | « Merci papa pour le cadeau » ; pas de plaque | 2 | Même allée que la vidéo (continuité discrète) ; nœud géant = objet ; personnes de loin. ★★ |
| `enzo-famiglia` | Don Totò, Enzo, Luca sous le médaillon du chef | Profil Enzo | Lien Enzo–Corleoni | 2 | Restaurant sombre au flash, visages petits ou flous. ★★★ |
| `enzo-nft` | NFT de chat, 0,003 € | Profil Enzo | Prix dérisoire lisible | 2 | Capture d’une place de marché parodique : le dessin est réaliste ici (un NFT est un dessin). ★ |
| `enzo-chicha` | Enseigne Chicha Royale | Profil Enzo | Nom lisible (cf. carte grise « Payé par Chicha Royale SARL », `content.ts:294`) | 2 | Néon + fumée : ★ |
| `enzo-jetski` | Jet-ski sur un parking | Profil Enzo | Légende cuite (doublon de la légende du post) | 2 | Objet de jour. ★★ |
| `enzo-story` | Story Enzo 0:15 : endormi dans la Bestia, bonbons | Profil Enzo (`world.ts:291`) | Enzo dort dans la Bestia à 0:15 ; bonbons ; pas de plaque, pas de pseudo, pas d’adresse | 2 | Habitacle de nuit éclairé par le tableau de bord, Enzo de profil dans l’ombre. ★★ |

### 2.2 Vidéos (4 fichiers `media/out/video/`)

| Id | Contenu | Où et quand | Format mesuré (ffprobe) | Indice |
|---|---|---|---|---|
| `vid-micro` | Discours du PDG, Max monte sur scène, sécurité | WhatsUp `disco-1` ; base | 720×900, 30 i/s, 42 s, 6,3 Mo | Menace publique |
| `vid-dance` | Max et Gaëtan dansent, « RAMBO ! » | Galerie ; base | 720×900, 30 i/s, 18 s, 2,8 Mo | Cravate sur le front |
| `vid-cam` | Sonnette de Gérard, 01:29:51 → 01:36:48, coupure | WhatsUp `jo-video` après `videoHacked` | 720×900, 24 i/s, 72 s, 4,0 Mo (336 kb/s) | « @labestia », personne au volant, la batte |
| `vid-rec22` | « Vidéo » de Jojo : son et images fixes derrière la fontaine | Album partagé, env. 4 | 720×900, 24 i/s, 51 s, 5,5 Mo | Dispute sur l’héritage |

Les quatre sont des dessins animés (`media/src/video/shared/toon.js`) d’un style différent de leurs affiches (kit des images), avec sous-titres incrustés (captures `$SCRATCH/vframes/*-tile.png`).

### 2.3 Sons

| Famille | Fichiers | Utilisation vérifiée |
|---|---|---|
| Vocaux WhatsUp/SMS | `media/out/audio/{mam-1,cam-5,jo-5,a-cam-v1,a-cam-v2,a-jo-v1,a-disco-v1}.m4a` | `useVoice` (`messages.tsx:278-360`) via `audio:<id>` |
| Messagerie vocale | `vm-maman-1`, `vm-maman-2`, `vm-maman-3`, `vm-jojo`, `vm-jojo-2`, `vm-synergex`, `vm-camille`, `vm-dentiste`, `vm-josette` | Fil `voicemail` (`extra/messaging.ts:73-109`) |
| Sons d’interface | `public/audio/*.m4a\|mp3` (22 sons, `manifest.json`) | `src/client/sound.ts` |
| Musiques | `public/audio/music/{cell,court,credits,dance}` | Seule `dance` est jouée (`system.tsx:614`) |
| Ambiances | `public/ambience/cell.wav` (8 s, 22 kHz, mono), `court.wav` (6 s) | `phone.tsx:24`, `overlays.tsx:306` |
| Bandes-son vidéo | `media/src/video/<id>/assets/mix.wav`, mixées dans les MP4 | — |

Durées mesurées des vocaux (affichée dans la bulle → réelle) : `a-cam-v1` 4:12 → 20 s ; `a-cam-v2` 3:47 → 20 s ; `vm-camille` 4:02 → 9 s ; `vm-josette` 1:02 → 22 s ; `vm-maman-1` 0:38 → 16 s ; `vm-synergex` 0:31 → 17 s ; `vm-maman-3` 0:27 → 15 s ; `vm-jojo` 0:24 → 11 s ; `vm-dentiste` 0:19 → 11 s ; `vm-jojo-2` 0:16 → 9 s ; `vm-maman-2` 0:11 → 6,5 s ; `a-disco-v1` 0:07 → 4,5 s. Seuls `mam-1`, `cam-5`, `jo-5`, `a-jo-v1` concordent.

### 2.4 Référencés mais absents, présents mais inutilisés, doublons

- Référencés sans fichier : aucun (contrôle croisé de toutes les clés `media:`/`poster:` du scénario contre `media/out/`).
- Rendue mais jamais servie : `cam-4` (WebP, page HTML et SVG de secours).
- Sons jamais joués : `public/sfx/*.wav` (6 fichiers, ancien `gen.py`) ; `public/audio/music/{cell,court,credits}` (`startAmbience`, `sound.ts:395`, n’est appelé nulle part) ; `media/out/audio/{cell,court,disco}.wav` (aucun item de ce nom, donc inaccessibles) ; `media/out/audio/b3-{cam-voc1,cam-voc2,mam-voc1,jo-voc1,av-voc1}.m4a` (versions longues, 34 s à 1:52, d’ids qui n’existent plus) ; `vm-annonce.m4a` (annonce du répondeur de Max) ; `vm-maman.m4a` (copie octet pour octet de `vm-maman-1.m4a`, même MD5).
- Code mort : `media/src/video/films/` et `write-films.mjs` (première version des films en HTML), `media/out/audio/films/dance-music.m4a` (intermédiaire).
- Fichiers sans origine : les `a-*.m4a` ne sont produits par aucun script du dépôt (`scripts.py` et `durations.json` ne connaissent que `mam-1`, `cam-5`, `jo-5`, `b3-*`, `vm-annonce`, `vm-maman`, `vm-synergex`).

## 3. Évaluation du réalisme

| Famille | Aujourd’hui | Ce qui trahit |
|---|---|---|
| Photos de personnes | Pantins vectoriels à gros yeux, bras en tubes, même éclairage partout | Contours parfaits, aplats, poses symétriques, mêmes têtes dans tous les médias |
| Voitures, lieux | Boîtes jaunes à bandes, maisons en rectangles | Pas de reflets, pas de matières, perspective absente |
| Documents photographiés | Le flyer est un aplat dans un cadre | Pas de perspective, pas de papier, pas de lumière |
| Vidéosurveillance | Dessin gris avec bruit et lignes de balayage | Végétation sombre (elle est claire en IR), pas de compression, OSD trop propre |
| Radar | Pantins gris derrière un pare-brise | Idem |
| Vidéos | Dessin animé avec sous-titres incrustés | Style différent des affiches ; une sonnette ne sous-titre pas |
| Vocaux | Voix de synthèse macOS (`voices.py:29-36` : « Flo », « Grandma », « Grandpa »…) avec filtre téléphone (bande coupée vers 3,8 kHz, mesuré) | Diction de robot ; durées fausses |
| Ambiances | Boucles de 8 s et 6 s | Répétition audible |

Le kit d’images (`media/src/images/kit/kit.js:50-206`) a déjà la bonne idée (développer comme un téléphone) mais travaille en sRGB et sur des aplats : le grain posé sur un dessin reste un dessin. Le réalisme vient d’abord de la scène (matières, lumière, cadrage), ensuite seulement du développement.

## 4. Constats détaillés

### P0 — bloquant (cohérence, indice, reproductibilité)

**P0-1. Pipeline images cassé sous Linux.**
`media/src/images/render.mjs:13` ne cherche Chrome que dans `/Applications/…` : sous Linux, « Chrome introuvable ». Les polices sont celles de macOS : `kit/kit.css:3` (Helvetica Neue), `:7` et `:9` (Menlo), `:11` (`.hand` : Bradley Hand, Marker Felt) ; `kit/kit.js:227` ; « Snell Roundhand » dans `parking.html`. Après correction du chemin (copie `$SCRATCH/render-linux.mjs`), le rendu fonctionne (5 pages en 3,8 s) mais l’adresse manuscrite de `main-adresse` sort en serif d’imprimerie (comparaison `$SCRATCH/linux-vs-mac.png`). L’indice change d’aspect selon la machine.
Proposition : chemins Linux + variable `CHROME_PATH` ; polices libres embarquées dans `kit/fonts/` (`@font-face` dans `kit.css`) ; avant `__ready`, `document.fonts.check()` sur chaque police déclarée, échec franc sinon. Pour l’écriture manuscrite d’un indice, un tracé SVG dessiné une fois (aucune dépendance de police).

**P0-2. Pastille d’heure en double sur l’indice de l’enveloppe 2.**
`parking.html:38` et `depart.html:20` cuisent `K.storySticker("00:28"|"00:30")` dans l’image ; `content.ts:328-329` déclare aussi `sticker`, affiché par `instagrim.tsx:566`. Résultat : deux « 00:30 » superposés (capture `$SCRATCH/live/story-depart.png`). De plus la story est en `object-fit: cover` (`instagrim.css:146`) : sur un écran 19,5:9, environ 9 % de chaque côté est rogné, et la pastille cuite (à 40 px du bord droit) est coupée.
Proposition : retirer `K.storySticker` des cinq pages (`enzo-story.html:45`, `kelly-bureau-1.html:17`, `kelly-bureau-2.html:15`, `depart.html:20`, `parking.html:38`) ; porter l’heure uniquement par `sticker` (ajouter `sticker: "19:05"` / `"19:06"` aux images de `story-fou`, `content.ts:323-324`, et `"00:15"` à la story d’Enzo, `world.ts:291`, si le type le permet).

**P0-3. Mauvais personnage dans la story du couloir.**
`couloir.html:13` dessine `K.person("camille", …)` : la blouse d’infirmière de Camille (`kit/cast.js:25-26`). Or Camille est de garde (`content.ts:102`), et le document dit : « elle hurle “Tu me trompes !” devant le bureau, sans qu’on voie avec qui » ; c’est l’épouse du PDG (fiche « veuve » de `escapp-editor/story/story.json` : « Découvre la tromperie »). Le document précise aussi que le foulard « dépasse de la porte du bureau » ; l’image le pose au milieu du sol. Effet : fausse piste involontaire sur Camille.
Proposition : Marie-Christine de dos (carré gris, perles, tenue de soirée, pas la robe de chambre qui est pour 1 h 36), poing levé contre la porte ; le foulard léopard coincé sous la porte, bien visible ; affichette « NE PAS DÉRANGER — réflexion stratégique » ; « TU ME TROMPES ! » en texte de story Instagrim (HTML) plutôt que cuit. Un sujet de dos est aussi la façon la plus sûre d’être réaliste.

**P0-4. Durées des vocaux sans rapport avec les fichiers.**
`extra/messaging.ts:54-109` : voir §2.3. La bulle affiche la durée du texte (`messages.tsx:384`), puis la lecture s’arrête bien avant : le joueur voit la ficelle. Les `a-*.m4a` ne viennent d’aucun script (§2.4) : impossible de les refaire.
Proposition : une seule source, `media/src/audio/scripts.py`, avec les ids réels de `messaging.ts` (renommer `b3-cam-voc1` → `a-cam-v1`, etc.) ; régénérer ; un petit script qui lit `durations.json` et met `duration` à jour dans le scénario. Si l’on tient au gag du vocal de 4 min, le fichier doit durer 4 min (monologue, longs blancs, bruits de fond, porte, machine à café). Sinon la bulle affiche 0:20.

**P0-5. `cam-4` rendue mais jamais servie.**
`content.ts:477-485` liste `cam-1`, `cam-2`, `cam-glitch`, `cam-3`, `cam-5` ; `allowedMedia` ne sert que ces frames. Proposition : dans la refonte de la vidéo, toutes les images fixes sont extraites de la vidéo finale (`ffmpeg -ss`) ; `cam-4` (batte levée, 01:36:30) entre dans la liste ou disparaît.

**P0-6. Pipelines vidéo et son impossibles à relancer sous Linux.**
`media/src/video/audio.py:58` et `media/src/audio/voices.py:50` appellent `say` (macOS) ; aucun moteur de synthèse sur la machine (vérifié : ni `say`, ni `espeak`, ni `pico2wave`) ; `scipy` absent et pas de `.venv` ; `media/src/video/node_modules` absent alors que `build.mjs` lance `npx hyperframes`. Je n’ai donc pas pu régénérer une voix ni une vidéo (non vérifié au-delà de ce constat).
Proposition : §7.4 et §7.5 (rendu vidéo par capture d’images, même outil que les photos ; moteur de voix interchangeable avec prises enregistrées).

### P1 — fort impact sur l’immersion

**P1-1. Tout est dessin.** Voir §3. Proposition : refonte par familles (§5), en commençant par ce qui peut être indiscernable du vrai.

**P1-2. La même photo publiée par des auteurs différents.**
`buffet` sert 7 fois : story de Steven, album de Jojo, post de Steven, post de La Famiglia, reel « Les lasagnes de Nonna en 47 secondes » (`social.ts:186`), reel de Steven (`:323`). `selfie-tablier` est le selfie de Max (Galerie) et aussi le « Spotted » de Kelly (`world.ts:254`, `social.ts:246`). `rodeo` est la « photo d’un lecteur » (`content.ts:362`) et le post officiel de La Famiglia (`world.ts:266`). `burger-titan` est la photo de presse « ce matin » et les posts de la marque.
Proposition : un média par auteur et par moment : `buffet-steven` (flash, de travers), `buffet-famiglia` (photo soignée de jour, sans personne), `buffet-jojo` (gros plan flou des lasagnes) ; `spotted-tablier` (Kelly, de loin, par la porte de la cuisine) ; `rodeo-lecteur` (de nuit, depuis une fenêtre) et `famiglia-flotte` (deux SUV garés devant le restaurant) ; `burger-titan-presse` et `burger-titan-marque`. Mettre à jour les références dans `world.ts` et `extra/social.ts`.

**P1-3. Faux reels.** `facebouc.tsx:276-280` : « lecture » = une image fixe et une barre de progression muette. Proposition : MP4 muets de 6 à 10 s, en boucle, servis par `video:<itemId>` (ajouter `mp4: true` aux posts `reel`, un `<video muted loop playsInline>` dans `facebouc.tsx` et `instagrim.tsx`). Contenus atteignables : lasagnes vues de dessus (couches qui tombent, sauce, fromage), statue du Burger Titan nettoyée vue de loin (nacelle, jet d’eau en particules), quai de tram sous la pluie avec un panneau « 12 min ».

**P1-4. Textes incrustés dans des photos.** `golf` (« Golf caritatif Synergex »), `mamie` (« Mamie Josette, 91 ans »), `mariage` (« Gaëtan & Julie · 12 juin »), `jm-bruno` (« 23:10 · moi et ELLE 😍 »), `enzo-jetski` (légende), `main-adresse` (« PIÈCE N° 4 · Main gauche du suspect »), `bestia-3` (« LA BESTIA »). Une vraie photo n’a pas de légende. Proposition : texte dans la scène (kakémono, bougies-chiffres, dos du tirage écrit au stylo, étiquette de scellé, bandeau de pare-brise) ou dans l’interface (légende du post).

**P1-5. Métadonnées de la Galerie fausses.** `galerie.tsx:49` annonce « 1600 × 1200 » pour `ph-bruno` (fichier 1080×1350, portrait) ; `galerie.tsx:57-58` annonce « Appareil photo arrière… 4032 × 3024 » pour `ph-selfie`, un selfie au format 4:5. Proposition : champ facultatif `exif` sur `PhotoItem` (`src/shared/types.ts`) : caméra avant ou arrière, dimensions, flash, ISO, vitesse, lieu, appareil (« jPhone 15 Pro de Jojo »). Le pipeline écrit ces valeurs dans un manifeste à partir du profil d’appareil (§7.2) ; `metaOf` les lit.

**P1-6. Sous-titres incrustés dans la sonnette.** `vid-cam` affiche « [BONK] », « Femme : « Philippe-Henri ?! » ». Proposition : vidéo sans texte ; sous-titres en piste WebVTT (`<track kind="captions">` dans `media.tsx:44`), servis par un préfixe `vtt:<itemId>` dans `route.ts` avec la même règle `delivered[ref]`. Exception assumée : `vid-micro` est filmée par Steven pour LinkedIn ; des sous-titres automatiques mot à mot, façon « créateur », y sont réalistes.

**P1-7. Émojis à la place de photos.** `extra/social.ts:117` (gratin), `:128` (« Que Dieu bénisse votre café »), `:193` et `:338` (chats), `:215` (3 cierges), `:259` et `:294` (carrousels de Steven et de Synergex), `:273`, `:287`, `:331` (mèmes), `:305` (lasagne de Nonna). Proposition : images rendues. 100 % atteignables : carrousels (ce sont des visuels Canva), mèmes texte, capture de tweet parodique, image kitsch de Brigitte (roses, tasse, paillettes, typo dorée). Crédibles : trois cierges dans une église sombre, gratin vu de dessus.

**P1-8. Pellicule maigre.** 14 photos et 4 vidéos (`content.ts:444-494`) : un vrai téléphone en a des centaines. `extra/media.ts:6-10` prévoit déjà `ITEMS`, `BASE`, `STEPS` vides pour ça. Proposition : §8.1.

**P1-9. Avatars en initiales partout** (Instagrim, Facebouc, WhatsUp, Téléphone). Proposition : §8.3. Sur un iPhone, un Memoji est un avatar réaliste : on peut réutiliser le dessin du kit là où le dessin est vrai.

**P1-10. Articles sans photo.** `art-synergex`, `art-cafe`, `art-dingdong`, `art-horoscope`, `art-final` (`content.ts:365-440`), et `art-pompon`, `art-pluie`, `art-fontaine`, `art-pigeon`, `art-tram`, `art-levain`, `art-meteo`, `art-self`, `art-veto` (`extra/social.ts`). Proposition : §8.2.

**P1-11. Ambiances trop courtes.** `phone.tsx:24` et `overlays.tsx:306` jouent `public/ambience/cell.wav` (8 s, 22 kHz, mono) et `court.wav` (6 s) en boucle, alors que `public/audio/music/cell.m4a` et `court.m4a` (boucles longues sans couture, `music.py:3-5`) existent et ne sont jamais jouées. Proposition : appeler `startAmbience("cell")` / `startAmbience("court")` (`sound.ts:395`), retirer les `new Audio(...)`.

**P1-12. Voix de synthèse.** Le point faible numéro un du son. Proposition : §5.6.

**P1-13. Forme d’onde décorative.** `messages.tsx:368-377` dessine des barres pseudo-aléatoires. Proposition : `build.py` calcule 34 crêtes par vocal et les écrit dans l’item (`voice.peaks`) ; la bulle les affiche.

**P1-14. Zones sûres.** Stories en `cover` (`instagrim.css:146`), Facebouc en `max-height: 520px` + `cover` (`facebouc.css:70`), grille de la Galerie en `cover` (`sysapps.css:60`). Règle à écrire dans `media/REQUESTS.md` : tout indice dans les 80 % centraux de la largeur et hors des 15 % du haut et du bas d’une story (barre de progression, champ « Envoyer un message »).

**P1-15. Affiches et vidéos de deux styles.** Affiche `micro-1` (kit) contre vidéo `vid-micro` (toon). Proposition : affiches et images de secours extraites de la vidéo finale.

### P2 — finition

- `README.md:28` et `src/server/media.ts:3-6` : « le chantier médias n’a rien produit », « photos IA ». Faux depuis l’arrivée de `media/out`. Mettre à jour (SVG = secours).
- `media/REQUESTS.md:1-4` annonce un format « id — description — où — contraintes » mais ne contient que des ids. Y verser le tableau §2.1.
- `kit/cast.js:17` renvoie à un `README.md` absent de `media/src/images/`.
- Ménage : orphelins du §2.4 ; `vm-annonce` mérite d’être utilisée (Téléphone › Messagerie › Annonce d’accueil).
- `render.mjs:12` + `:40-46` : plafond de 250 Ko et qualité qui descend jusqu’à 50 ; avec le grain actuel, `cam-1` sort en q62 (constaté). Un débruitage façon téléphone allège les fichiers et fait plus vrai que le grain brut.
- OSD de la sonnette « IR ON · 1080p→480p » (`kit/scenes.js:86`) : incohérent. Une vraie sonnette affiche date, heure et logo.
- Lecteur `<video controls>` natif (`media.tsx:44`) : commandes du navigateur, pas celles de Photos. Domaine UI, à signaler à l’audit interface.

## 5. Stratégie de réalisme (HTML, CSS, JS, ffmpeg, PIL ; sans IA ni photo téléchargée)

### 5.1 Ce qui est atteignable, franchement

| Type | Niveau atteignable | Pourquoi |
|---|---|---|
| Captures d’écran, documents, tickets, flyers, cartes grises, menus, mèmes, carrousels, interfaces d’appareils | Indiscernable | C’est déjà du HTML dans la vraie vie |
| Documents photographiés ou scannés | Quasi indiscernable | Prototype A |
| Néons, enseignes, nuit, phares, bougies, pluie sur vitre, fumée, bokeh | Très crédible | La lumière fait le travail, les formes comptent peu |
| Vidéosurveillance, radar infrarouge | Très crédible | N&B, basse définition et compression cachent la géométrie. Prototype B |
| Objets rigides simples (voiture de face, de dos ou de profil, portail, carton, gobelet) | Crédible de nuit, moyen de jour | Une vue de trois quarts en 2D est difficile ; choisir les cadrages |
| Nourriture vue de dessus, matières (bois, asphalte, papier, léopard, paillettes) | Crédible | Textures procédurales |
| Personnes floues, de dos, lointaines, en contre-jour, brûlées par le flash | Crédible | Prototype C |
| Animaux | Faible, sauf astuces | Yeux au flash dans le noir, oreilles qui dépassent d’un carton |
| Visage net en gros plan (selfie) | Non atteignable | Sans IA ni photo, un visage net reste un dessin. Contournements en §5.4 |
| Voix naturelle | Non atteignable en synthèse locale | Enregistrer de vraies voix |

### 5.2 Principes communs

1. **L’appareil d’abord.** Chaque média a un auteur et un appareil. Avant de dessiner, fixer le profil (§7.2) : format, capteur, bruit, flash, compression, cadrage.
2. **Lumière linéaire.** Calculer exposition, flash, halo en lumière linéaire, puis courbe filmique et sRGB. Le kit actuel (`kit.js:52-66`) travaille en sRGB : couleurs plates, hautes lumières grises.
3. **Les défauts de téléphone.** Horizon penché de 2 à 8°, sujet décentré, flou de bougé, mise au point ratée, débruitage « aquarelle » en basse lumière, accentuation à halos, recompression JPEG de la messagerie (WhatsUp ≈ q0,7).
4. **Rien d’incrusté** qu’une vraie image n’aurait pas (P1-4).
5. **Des matières, pas des aplats.** Bruit de Perlin et fBm pour le bois, l’asphalte, le papier, le feuillage ; Voronoï pour le léopard ; paillettes = milliers de petits reflets dont 3 % renvoient l’éclair.
6. **Des personnes de loin, de dos, floues ou à contre-jour.**
7. **Une seule Bestia, une seule maison.** La même maison (15 allée des Magnolias) dans `enzo-anniv`, `suv-police`, `portail` et la vidéo ; le même modèle de SUV partout (face, dos, profil). Les tenues restent celles de `kit/cast.js:18-56`.

### 5.3 Personnes : ce qui marche

- **Figures en relief (SDF).** Chaque membre est une capsule (segment + rayon), fusionnées en douceur ; on tire des normales du champ de distance, on éclaire au flash (de face) et aux projecteurs (liserés colorés). Volume crédible, comme un mannequin. Prototype C (`soiree-flash.html`, fonction `figure`).
- **Puis cacher la géométrie** : flou de mise au point, bougé, pose lente au flash (sujet figé + traînées des lumières), surexposition, bruit fort.
- **Cadrages sûrs** : de dos (`couloir`, `depart`), silhouette avec braise (`parking`), lointain sur scène (`vid-micro`), mains et tablier seulement (`buffet`), tirage ancien (`mariage`, `softball`).

### 5.4 Selfies et visages : contournements honnêtes

`selfie-tablier` et `jm-bruno` ne seront jamais des photos. Trois voies, à faire trancher par Rocma :
1. **Filtre assumé** : le selfie porte un filtre « dessin animé » de l’appli (pastille « Filtre : Toon » dans la visionneuse). Le dessin devient diégétique ; les indices (tabliers, barbe, lunettes cœur) restent nets.
2. **Cadrage partiel** : selfie à la lampe de l’écran, visages coupés par le cadre et brûlés, on voit surtout les tabliers et une joue barbue.
3. **Émojis sur les visages** pour le post « Spotted » de Kelly (courant sur les réseaux).

### 5.5 Vidéos

| Vidéo | Proposition réaliste | Indice à garder |
|---|---|---|
| `vid-cam` | Sonnette infrarouge (prototype B animé) : 15 i/s, fisheye, végétation claire, toile d’araignée, OSD date/heure, compression H.264 très basse, coupure réelle du flux entre 01:30 et 01:36, son mono saturé avec vent | « @labestia » lisible plusieurs secondes quand le SUV est en bas de l’allée, dos à la caméra ; horodatages exacts ; personne au volant ; robe de chambre ; batte |
| `vid-micro` | Filmée par Steven depuis la foule : têtes en silhouette au premier plan, scène lointaine, mise au point qui pompe, zoom numérique, exposition qui saute avec les projecteurs, son de sono qui sature, sous-titres LinkedIn | « J’irai te le dire chez toi ! » audible et sous-titré |
| `vid-dance` | Piste sombre, stroboscope, lampe du téléphone, tout bouge ; la cravate rouge sur le front reste nette sur deux secondes | Cravate de Max sur le front de Gaëtan |
| `vid-rec22` | Le document dit « du son et quelques images fixes ». En vrai : vidéo de poche, image presque noire (doublure de poche, doigt sur l’objectif), trois ou quatre éclats d’images floues derrière la fontaine à chocolat, son étouffé | Répliques de la dispute, transcription |

### 5.6 Son

- **Voix** : la seule voie vraiment naturelle est d’enregistrer de vraies personnes (une séance d’une heure couvre les ~20 scripts), puis la chaîne DSP existante (micro de téléphone, pièce, fond). Sinon, garder les voix `say` déjà en cache et raccourcir les vocaux. Les moteurs neuronaux locaux relèvent de l’IA générative : décision à prendre par Rocma.
- **Sonnette** : mono, bande 300 Hz–3,4 kHz, gain automatique qui pompe, vent, compression AAC 24 kb/s.
- **Vidéos de soirée** : basses qui saturent le micro, foule proche, gain automatique.
- **Ambiances** : boucles longues (P1-11).

## 6. Prototypes réalisés

Tous dans `$SCRATCH`, rendus par Chrome sous Linux (`/usr/bin/google-chrome`) avec puppeteer-core. Pour relancer : `cd $SCRATCH/proto && node render2.mjs <page>.html <sortie>.webp` (un lien `node_modules` pointe vers `app/node_modules`).

| Fichier | Ce qu’il prouve | Résultat |
|---|---|---|
| `render-linux.mjs` | `render.mjs` adapté (Chrome Linux, `CHROME_PATH`, `PAGES_DIR`, `OUT_DIR`) | 5 pages existantes rendues en 3,8 s ; écart de polices constaté |
| `proto/render2.mjs` | Rendu en deux passes : scène HTML capturée en PNG ×2, puis développement dans la page | Utilisé par les trois prototypes |
| `proto/kit/photo.js` | Kit de développement en lumière linéaire : balance, flash en 1/r² avec carte de profondeur, halo multi-rayons, objectif (barillet, aberration), vignettage cos⁴, bruit de capteur (photons + lecture + chroma), débruitage, accentuation, bougé, JPEG réel, basse définition | ~300 lignes, déterministe |
| `proto/flyer-photo.html` → `out-flyer.webp` | **A. Document photographié** : flyer HTML (vraie typo, rayons, boule à facettes en CSS), posé en perspective CSS 3D sur un bureau en chêne procédural, reflet du néon sur le papier brillant, rond de café, stylo, clavier flou, profondeur de champ, bruit, recompression WhatsUp | Convaincant ; « avec Julie M. » lisible (`out-flyer-crop.png`). 1080×1440, 248 Ko, 5 s |
| `proto/cam-ir.html` → `out-cam.webp` | **B. Sonnette infrarouge** 01:30:09 : allée du n° 15, Bestia de dos dans les hortensias, feuillage clair en IR, plaque brûlée, plafonnier allumé, toile d’araignée éclairée devant l’objectif, fisheye, OSD, JPEG q0,42 | « @labestia » lisible ; lecture « vraie caméra ». 1080×1080, 166 Ko, 16 s |
| `proto/out-cam-clip.mp4` | **B bis. Vidéo** : la même image (`cam-ir-clean.html` → `cam-clean.png`) animée par ffmpeg (tremblement de 3 px, bruit temporel, horodatage qui défile, H.264 à 220 kb/s) | 4 s, 40 Ko ; vrais macroblocs de compression (`out-cam-clip-frame.png`) |
| `proto/soiree-flash.html` → `out-soiree.webp` | **C. Photo de soirée au flash** (`bruno-flou`) : salle brumeuse, faisceaux, bokeh en disques, foule en contre-jour, sujet en relief SDF figé par le flash, pose lente (traînées), gobelet au premier plan, téléphone penché, bruit fort, JPEG | Crédible comme photo floue d’ivrogne. Limite visible : sans flou, le sujet est un mannequin |
| `avant-apres.png` | Planche avant/après des trois sujets | — |
| `sheet1.png`…`sheet4.png`, `vframes/*-tile.png`, `live/*.png` | Planches des 49 images actuelles, des 4 vidéos et captures de l’appli en partie (partie de test `D5U5WJ` sur le serveur local) | — |

Défaut trouvé pendant le prototypage, à éviter dans le kit : relire un JPEG dans un canvas qui a encore une transformation active le redessine déformé ; remettre `setTransform(1, 0, 0, 1, 0, 0)` avant (corrigé dans `proto/kit/photo.js`).

## 7. Modifications du pipeline

### 7.1 `render.mjs`
1. Chrome : `CHROME_PATH`, puis macOS, puis `/usr/bin/google-chrome`, `google-chrome-stable`, `chromium` ; drapeau `--force-color-profile=srgb`.
2. `OUT_DIR` surchargeable (rendus d’essai hors du dépôt).
3. Deux passes facultatives : si la page déclare `window.__size.twoPass`, capture PNG à `ss` × (suréchantillonnage), puis `window.__develop(dataUrl)` et attente de `__developed`.
4. Qualité : JPEG réel fait dans la page par le profil d’appareil ; sortie finale WebP q≥85 ; budget par page (`__size.maxKB`, défaut 250).
5. Polices vérifiées avant `__ready` (P0-1).

### 7.2 Nouvel outillage partagé (`media/src/images/kit/`)
- `photo.js` : le prototype, en remplacement progressif de `K.FX`.
- `textures.js` : Perlin, fBm, Voronoï ; bois, papier (fibres), asphalte, gravier, pelouse et haie (claires en IR), crépi, léopard, paillettes, peau.
- `figure.js` : figures SDF (capsules, poses, matériaux peau, tissu, cheveux, paillettes ; éclairages flash et liseré), reprenant les couleurs de `CAST`.
- `devices.js` : profils d’appareil = format + cadrage + suite d’opérations `photo.js` + métadonnées `exif` : `jphone-max` (4:3, 1080×1440), `jphone-jojo`, `story-kelly` (9:16, texte en overlay), `video-steven` (vertical), `police-compact` (flash cobra, 4:3), `radar-ir`, `dingdong` (1:1, IR, fisheye), `presse` (3:2), `archive-1989`, `whatsup` (recompression).
- `doc.css` + gabarits : documents HTML et deux enveloppes « photographié » (perspective, ombre, reflet, bureau) et « scanné » (gris de scanner, légère rotation, bruit de toner, trous d’agrafe).
- `bestia.js` : la Bestia en trois vues (face, dos, profil) dessinées une fois, paramétrées (plaque, boue, portière, plafonnier, nœud).
- `fonts/` : polices libres embarquées (Inter pour les flyers et l’interface, une mono pour les OSD) ; écriture d’indice en tracé SVG.

### 7.3 Contrôle des indices
`media/src/images/check.mjs` (nouveau) : (1) vérifie que chaque id référencé dans le scénario a un fichier et liste les orphelins (le contrôle fait pour cet audit) ; (2) produit une planche des zones d’indice recadrées à la largeur d’un téléphone (393 px) : plaque du parking, pastilles 00:28 et 00:30, « avec Julie M. », adresse de la main, « @labestia », bandeau radar, foulard. Relecture humaine obligatoire avant livraison.

### 7.4 Vidéo
`media/src/video/render-frames.mjs` (nouveau, à la place de HyperFrames) : la scène est une page avec `window.__frame(t)` déterministe ; puppeteer capture chaque image en PNG et l’envoie à ffmpeg (`image2pipe`). Puis encodage par profil :
- `dingdong` : 15 i/s, 1:1 ou 16:9, H.264 250 à 400 kb/s, GOP 2 s, OSD `drawtext` (police embarquée), coupure par corruption réelle du flux sur un segment (filtre de flux `-bsf:v noise`, ou suppression d’images de référence) ;
- `telephone` : 30 i/s, vertical, 2 à 4 Mb/s, puis recompression « messagerie » à 1 Mb/s pour les vidéos reçues.
Les affiches et images de secours sont extraites de la vidéo finale (`ffmpeg -ss`). Ordre de grandeur : 72 s × 15 i/s = 1 080 images ; à 0,2–1 s par image selon la scène, quelques minutes par vidéo. Pour la sonnette, l’arrière-plan fixe se calcule une fois ; seuls le SUV, les personnes et le bruit changent.

### 7.5 Son
- `voices.py` et `video/audio.py` : moteur interchangeable (`AFW_TTS=say|takes|espeak`), où `takes` lit des prises enregistrées `media/src/audio/takes/<id>.wav`.
- `scripts.py` aligné sur les ids de `messaging.ts` ; `durations.json` → durées du scénario (P0-4) ; crêtes des formes d’onde (P1-13).
- Documenter la `.venv` (numpy, scipy) dans `media/src/audio/README.md`.

## 8. Nouveau contenu média (immersion) [Proposition]

Règles anti-révélation pour tout ajout livré au déverrouillage :
- jamais l’adresse ou le numéro du Burger Titan (212 bd Foch) ;
- jamais le prénom ou le visage d’Enzo, ni « Vanderbeck » associé à un fils ;
- jamais Julie ni le foulard léopard avant l’env. 6 ;
- jamais Gaëtan avec la cravate rouge hors de `vid-dance` ;
- jamais l’allée des Magnolias ni la DingDong Cam avant l’env. 3.
Livraison : `extra/media.ts` (`ITEMS`, `BASE`, `STEPS`), prévu pour ça.

### 8.1 Pellicule (~40 photos, réparties sur novembre)
100 % atteignables : capture du suivi Wizh « jour 47 » ; capture du solde bancaire (12,47 €) ; ticket de caisse (café ×6, croquettes Biscotte, « dignité : rupture ») ; ticket de vestiaire n° 47 ; les 3 tickets boisson de l’inventaire ; billet de la soirée « n° 0047 » ; badge Synergex coupé en deux ; tableau blanc « Jeudi Synergy » couvert de post-it ; feuille de « cartes de monstres » imprimée sur l’imprimante de la direction (parodie, le dessin est vrai ici) ; post-it de Camille sur le frigo « Pas les pâtes du haut » ; deux photos de poche (noir, peluches, un doigt rose) ; capture de playlist « Disco 70 » ; capture « Batterie 20 % » à 23 h 58 (cohérent avec le GPS qui lâche).
Crédibles : place de parking « Niveau -2, B14 » sous néon ; 47 gobelets alignés ; coucher de soleil depuis la tour Synergex ; pluie sur la vitre du tram ; assiette de pâtes « celles du bas » ; plante verte dans un carton ; cake de Mamie qui penche (envoyé par Maman) ; boule à facettes au plafond ; lumières floues du DJ à 23 h 12 ; Clio grise de Max sur le parking du bureau ; Biscotte la nuit (deux yeux verts au flash) ; Biscotte dont seules les oreilles dépassent du panier à linge.

### 8.2 Photos d’articles
`art-pluie` (rue mouillée de nuit), `art-fontaine` (fontaine à chocolat de 3 m, en photo de presse), `art-pompon` (affichette « Chien perdu » scotchée à un lampadaire : 100 %), `art-dingdong` (photo produit d’une sonnette générique, sans numéro), `art-synergex` (tour de verre au crépuscule), `art-meteo` (carte : 100 %), `art-tram` (panneau d’arrêt), `art-levain` (pain vu de près), `art-final` (façade du tribunal). Toujours des photos de presse au format 3:2, légende en HTML.

### 8.3 Avatars et visuels de messagerie
Memoji pour les personnes (réutilise `kit/cast.js` : sur un iPhone, c’est réaliste) ; logos pour Synergex, La Famiglia, Burger Titan, Chicha Royale, Marzetti ; calandre de la Bestia pour `labestia` ; yeux au flash pour `biscotte.lechat` ; pixel art pour `jojo_h4ck` ; une fleur pour Maman. Avatars des profils verrouillés (`labestia`, `enzo.vanderbeck`) : par la route médias, ajoutés à `allowedMedia` via `profilesSeen`. Stickers WhatsUp tirés du kit (Max qui hurle, Jojo cœur).

### 8.4 Reels et emoji-slides
Voir P1-3 et P1-7.

## 9. Plan d’implémentation

Effort : S ≤ 0,5 jour, M ≈ 1–2 jours, L ≈ 3–5 jours. Chaque lot se termine par `check.mjs`, une relecture de la planche des indices et une partie complète (`npm run e2e`) pour vérifier qu’aucun média n’est servi trop tôt (403 attendu avant livraison).

| Lot | Contenu | Effort | Fichiers touchés |
|---|---|---|---|
| 1. Pipeline | `render.mjs` Linux + deux passes + polices ; `photo.js`, `textures.js`, `devices.js`, `fonts/` ; `check.mjs` ; inventaire dans `REQUESTS.md` | M | `media/src/images/render.mjs`, `media/src/images/kit/{kit.css,kit.js,photo.js,textures.js,devices.js}`, `media/src/images/kit/fonts/*`, `media/src/images/check.mjs`, `media/REQUESTS.md` |
| 2. Correctifs P0 | Pastilles (P0-2), couloir (P0-3), `cam-4` (P0-5), commentaires obsolètes ; durées des vocaux en attendant le lot 9 (afficher la durée réelle) | S | `media/src/images/{parking,depart,kelly-bureau-1,kelly-bureau-2,enzo-story,couloir}.html`, `media/src/images/kit/props.js:175`, `src/server/scenario/content.ts:323-330,477-485`, `src/server/scenario/world.ts:291`, `src/server/scenario/extra/messaging.ts:54-109`, `README.md:28`, `src/server/media.ts:3-6` |
| 3. Documents et écrans | `flyer` (prototype A), `enzo-nft`, `main-adresse`, `radar-flou`, `radar-net`, texte de `kelly-bureau-2` en overlay ; emoji-slides → images (carrousels, mèmes, « Bonjour » de Brigitte) | M | `media/src/images/{flyer,enzo-nft,main-adresse,radar-flou,radar-net,kelly-bureau-2}.html`, `kit/doc.css`, `kit/scenes.js:89-129`, nouvelles pages pour les slides, `src/server/scenario/extra/social.ts` (`media:` à la place de `slides:`) |
| 4. Surveillance | `vid-cam` refaite (prototype B animé), son de sonnette, coupure réelle ; `cam-*` extraites ; sous-titres en VTT | M–L | `media/src/video/render-frames.mjs` (nouveau), `media/src/video/vid-cam/scene.*`, `media/src/video/build.mjs`, `media/src/video/audio.py`, `src/app/api/games/[code]/media/[id]/route.ts` (préfixe `vtt:`), `src/client/ui/media.tsx:44`, `src/server/scenario/content.ts:477-485` |
| 5. Objets et nuit | `parking`, `depart`, `suv-police`, `portail`, `burger-titan` (presse et marque), `rodeo` (lecteur et Famiglia), `bestia-1…3`, `enzo-chicha`, `enzo-jetski`, `enzo-story`, `enzo-anniv`, `couloir`, `biscotte-2`, `mamie`, `mariage`, `softball`, `golf`, `buffet` (variantes) | L | `media/src/images/*.html` concernés, `kit/bestia.js` (nouveau), `kit/scenes.js`, `src/server/scenario/world.ts:250-302`, `src/server/scenario/extra/social.ts`, `src/server/scenario/content.ts` (nouveaux ids) |
| 6. Personnes | `kit/figure.js` ; `bruno-flou` (prototype C) ; `selfie-tablier`, `spotted-tablier`, `jm-bruno` selon la voie choisie en §5.4 ; `kelly-bureau-1`, `enzo-famiglia` | L | `media/src/images/kit/figure.js`, pages concernées, `src/client/apps/galerie.tsx:38-75` (métadonnées), `src/shared/types.ts` (`exif`) |
| 7. Vidéos de soirée | `vid-micro`, `vid-dance`, `vid-rec22` refaites ; affiches extraites ; retrait de `shared/toon.js`, `films/`, `write-films.mjs` | L | `media/src/video/{vid-micro,vid-dance,vid-rec22}/scene.*`, `media/src/video/build.mjs`, `media/src/video/audio.py` |
| 8. Contenu nouveau | Pellicule (§8.1), photos d’articles (§8.2), avatars et stickers (§8.3), reels MP4 (P1-3) | L | `src/server/scenario/extra/media.ts`, `src/server/scenario/extra/social.ts`, `src/server/scenario/world.ts`, `src/server/engine.ts:893-912` (avatars via `profilesSeen`), `src/client/apps/{facebouc,instagrim,messages,phone}.tsx`, nouvelles pages `media/src/images/*.html` |
| 9. Son | Moteur de voix interchangeable ou prises enregistrées, `scripts.py` aligné, durées et crêtes, ambiances longues, annonce du répondeur, ménage des orphelins | M | `media/src/audio/{voices.py,scripts.py,build.py,durations.json}`, `src/server/scenario/extra/messaging.ts`, `src/client/apps/messages.tsx:278-377`, `src/client/screens/phone.tsx:24`, `src/client/screens/overlays.tsx:306`, `public/sfx/`, `media/out/audio/` |

Ordre conseillé : 1 → 2 (débloque tout, corrige les incohérences) → 3 et 4 (gain maximal, risque faible, indices des enveloppes 1 à 6) → 5 → 8 (immersion la moins chère par média) → 9 → 6 et 7 (les plus coûteux et les plus incertains ; à faire trancher par Rocma sur §5.4 et §5.6 avant de commencer).

Décisions à demander à Rocma avant les lots 6 et 9 :
1. Selfies : filtre assumé, cadrage partiel ou émojis (§5.4).
2. Voix : séance d’enregistrement, garder `say` en cache, ou moteur neuronal local (IA, à son appréciation).
3. Polices : ajout de fichiers de polices libres au dépôt (licence OFL).
4. Gag du vocal de 4 min : fichier de 4 min ou durée réelle.
