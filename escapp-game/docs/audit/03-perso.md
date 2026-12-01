# Audit 03 — Vie perso et souvenirs

Galerie, Notes, Calendrier, Santé, Météo, Réglages, écran d’accueil, et les applis qu’un vrai téléphone aurait.
Branche `feat/immersion`, 1er décembre 2026. Audit en lecture seule : rien n’a été modifié dans le dépôt, à part ce fichier.

Ce fichier cite des solutions (comme `app/TESTING.md`) : ne pas le montrer aux joueurs.

## Résumé

Le téléphone de Max n’a aujourd’hui que **trois jours de vie** : 14 photos et 4 vidéos au total (une seule photo hors de la semaine, « l’an dernier », plus le mariage qui n’arrive qu’à l’enveloppe 6), 8 notes, 4 événements de calendrier, une seule journée de pas, une seule ville météo. Les écrans systèmes parlent avec la voix d’un narrateur (« Toutes (malheureusement) », « Fatiguée, comme vous », « La garde à vue n’était pas dans l’agenda ») : c’est drôle, mais aucun iPhone ne parle ainsi, et c’est ce qui fait « brouillon ». Il y a aussi de vrais bugs visibles (tuiles Souvenirs et Albums cassées, sélecteur Années / Mois / Tous illisible, Favoris toujours vide, date « 05 nov. » pour un événement de décembre, pastille Réglages impossible à effacer) et **deux incohérences de chronologie qui concurrencent le code de l’enveloppe 2** (« 1:20 » dans Réglages, « 1:36 » dans Santé).

La proposition centrale tient en quatre idées :

1. **L’humour passe dans le contenu, pas dans l’interface.** Les libellés systèmes redeviennent ceux d’iOS ; les blagues vivent dans ce que Max a écrit, photographié, noté ou nommé (DESIGN-SYSTEM §1.3 le dit déjà).
2. **Des années de souvenirs sans fabriquer 4 812 images** : une pellicule datée de 2003 à 2026, avec une quarantaine de vraies photos nouvelles (`mem-*`), et le reste en vignettes « Nuage+ non téléchargées » dessinées en CSS, cohérentes avec « Wi-Fi non connecté » et « stockage saturé ».
3. **Un modèle de données daté** (dates ISO, appareil, lieu, favoris, personnes) au lieu des libellés relatifs (« Avant-hier », « Il y a 6 ans ») et des identifiants codés en dur dans le client.
4. **Trois applis manquantes qui portent des souvenirs** (Wallette, Horloge, Rappels), deux ou trois en P2, et la liste de celles qui seraient du bruit.

## Méthode

- Lecture de `PRODUCT.md`, `docs/DESIGN-SYSTEM.md`, `docs/CONTENT-MODEL.md`, `app/README.md`, `app/TESTING.md`, du scénario source `escapp-editor/story/story.json` (personnages, chronologie, `telephoneAuDepart`, `ambiance`, `pointsAValider`) et de tout le code de mon périmètre.
- Deux parties créées sur `http://localhost:3210` (`AFW_TIME_SCALE=0.05`) avec un script puppeteer (viewport 390 × 844, échelle 2) : une arrêtée à l’enveloppe 1, une menée jusqu’à l’enveloppe 6. 37 captures dans `/tmp/claude-1000/-home-rocma-Dev-escape-game/0c854852-0634-40fe-ad82-25aab2173dfe/scratchpad/audit-perso/shots/` (script : `shoot.mjs` dans le dossier parent).
- Aucune erreur JavaScript relevée dans la console pendant les captures (seulement l’avertissement attendu sur `navigator.vibrate`).

## 0. Règles à respecter pour tout le contenu « vie perso »

### 0.1 Ce que le téléphone peut savoir de la nuit

Le code de l’enveloppe 2 (`0135`) se calcule : départ 0 h 30 (story de Kelly) + 1 h 05 (GPS). Tout horodatage entre 0 h 30 et 7 h qui donne ou contredit l’heure d’arrivée casse l’énigme. Tableau de référence pour les implémenteurs :

| Moment | Ce que le téléphone de Max peut contenir | Interdit |
|---|---|---|
| Ven. 18 h 47 – 0 h 30 | Photos, captures, paiements, pas par heure, humeur, musique, notes | Photo de l’atelier « lâcher-prise » (21 h) ou du couloir (21 h 30) : Julie |
| 0 h 30 | Départ (déjà dans la story de Kelly et le GPS) | — |
| 0 h 30 – 7 h 00 | GPS (1 h 05, sans arrivée), batterie à 1 % (fait du document, sans heure affichée), pas **par tranche d’une heure** sans minute, liste Wi-Fi **sans heure** | Toute photo, note, paiement, écoute, sommeil ou position horodatés ; « 1:20 », « 1:30 », « 1:35 », « 1:36 » |
| 2 h 14, 6 h 40, 6 h 51… | Messages reçus (le téléphone est resté allumé à 1 %, en mode économie d’énergie, jusqu’à ce que Max le branche en cellule) | — |
| Sam. 7 h 02 → | Ce que font les joueurs (photos de la cellule, réveil, notifications) | — |

**Écart du document à trancher** (pour Rocma, pas pour un agent) : `story.json` › chronologie dit « 1 h 20 : la batterie tombe à 1 % : le GPS s’arrête », mais le GPS affiche une durée de 1 h 05 depuis 0 h 30, donc jusqu’à 1 h 35. La lecture compatible : à 1 h 20 la batterie passe à 1 % et le mode économie d’énergie s’active, Mapz garde le guidage jusqu’à l’allée, l’arrivée n’est pas enregistrée. Il suffit de ne jamais afficher « 1:20 » à côté de l’allée des Magnolias.

### 0.2 Valeurs à ne jamais mettre dans le contenu perso livré au déverrouillage

`0135`, `1:35`, `1 h 35`, `1:30`, `1:36`, `1:20`, `212`, `Foch`, `GZ`, `777`, `gerard`, `1951`, `Enzo`, `Bestia`, `Marchal`, `léopard`, `frein`, et le prénom `Julie` (il existe déjà dans le message de Camille de 19 h 20, il ne doit pas réapparaître ailleurs avant l’enveloppe 6). Aucune photo d’avant l’enveloppe 6 ne montre Julie, même de loin : le personnage « porte toujours un foulard léopard » (`story.json` › personnages › maîtresse), et ce foulard est l’indice du couloir (env. 3) et du mariage (env. 6).

Proposition : un petit script `scripts/spoiler-lint.mjs` (lancé à la main avec `node`, sans toucher à `package.json`) qui lit le texte brut de `src/server/scenario/extra/perso.ts` et échoue s’il y trouve une de ces valeurs. `npm run leak-check` reste nécessaire : il ne regarde que le JS client.

### 0.3 Ton

- **Interface** : libellés iOS sobres, ceux qu’on lirait sur un vrai téléphone (« Activé », « Non connecté », « 79 % »).
- **Contenu** : tout l’humour, au second degré, dans ce que Max ou ses proches ont produit : noms d’appareils (« LA MONTAGNE »), titres de notes, événements, photos, paiements, alarmes (« DERNIÈRE CHANCE »).
- Marques parodiques uniquement : jPhone, jOS, Nuage+, Gmaille, Orangina Mobile, Docteurlib, Wallette, Vizza, Trains du Nord… Aucun logo réel.

## 1. Inventaire chiffré

| Domaine | Aujourd’hui (relevé sur la partie) | Profondeur temporelle | Cible proposée |
|---|---|---|---|
| Galerie | 7 photos + 2 vidéos à l’env. 1 ; 14 photos + 4 vidéos à l’env. 6, dont 6 pièces de l’avocat | 26 – 28 nov. 2026, une photo de nov. 2025, le mariage (2020) à l’env. 6 | ~60 éléments réels de 2003 à 2026 + 4 812 photos et 214 vidéos annoncées, en vignettes Nuage+ |
| Albums | Récentes, Favoris (toujours vide), Famille, Pièces de l’avocat, Jojo & Max 🤙 | — | 8 albums perso, 2 partagés, Personnes, Lieux, 7 types de médias |
| Souvenirs | 4 calculés côté client, dont deux avec la même photo unique (Mamie) | — | 7 souvenirs écrits côté serveur |
| Notes | 8 notes, une seule liste, dates en texte libre (« Épinglée », « Le 5 ») | libellés de « 1er janvier » à « Avant la soirée » | 24 notes, 4 dossiers, 3 épinglées, listes à cocher, une note verrouillée, 2023 → 2026 |
| Calendrier | 4 événements, une seule semaine affichée | 26 nov. → 5 déc. | ~35 événements, 5 calendriers, oct. 2026 → févr. 2027 |
| Santé | 9 valeurs horaires, 5 lignes en dur | une soirée | 8 jours de pas, sommeil sur 5 nuits, fiche médicale, une course de janvier |
| Météo | 1 ville, 6 heures, 5 jours, 4 cartes | aujourd’hui | 4 villes, 24 heures, 10 jours, pluie des dernières 24 h, une vigilance |
| Réglages | 6 écrans | — | une vingtaine de pages pilotées par des données, dont Temps d’écran et Stockage |
| Applis | 14 sur l’accueil et dans la Bibliothèque d’apps | — | 17 en P1, 24 avec le P2 |

## 2. Constats par appli

Format : **[priorité] titre** — fichier:ligne — ce qui ne va pas — proposition.

### 2.1 Galerie (`src/client/apps/galerie.tsx`, `src/client/apps/sysapps.css`, `src/client/ui/viewer.tsx`)

**[P0] Tuiles Souvenirs et Albums cassées.** `galerie.tsx:231` et `:276`, styles `sysapps.css:63-66`. Les `<img>` des tuiles `.ga-mem`, `.ga-alb .cv` et `.ga-card` n’ont ni `width`, ni `height`, ni `object-fit` : l’image s’affiche à sa taille réelle. Dans Souvenirs on ne voit qu’un coin de photo (« Mamie Jos… ») et aucun titre ; dans Albums la première image fait plusieurs écrans de haut (captures `i-02`, `i-04`, `k-07`).
Proposition : `.ga-mem img, .ga-alb .cv img, .ga-card img { width: 100%; height: 100%; object-fit: cover; display: block; }`. Pour `.ga-mem`, titre en surimpression : `span { position: absolute; inset: auto 0 0 0; padding: 12px; background: linear-gradient(transparent, rgba(0,0,0,.65)); }` avec `small` (date en capitales) au-dessus de `b` (titre), chacun en `display: block`.

**[P0] Sélecteur Années / Mois / Tous illisible.** `galerie.tsx:202-204`, `sysapps.css:55-57` contre `ui/ios.css:33-35`. Le `Segmented` (`.ios-seg`) est posé dans `.ga-seg`, conteneur flex qui ne l’étire pas : les trois libellés se collent (« AnnéesMoisTous », capture `h-02`). Il est en plus placé tout en bas de la liste.
Proposition : retirer le fond de `.ga-seg`, en faire une pastille flottante au-dessus de la barre d’onglets (`position: sticky; bottom: 8px;`) et donner `flex: 1; margin: 0` à `.ga-seg .ios-seg`.

**[P0] Favoris toujours vide.** `galerie.tsx:271` (`["Favoris", []]`), `:307-309`, et `viewer.tsx:22` (`const favs = new Set()` local au module). Le cœur se remplit dans la visionneuse mais l’album Favoris reste vide, avec le texte « Max n’a jamais rien mis en favori, par principe ».
Proposition : un champ `fav` dans les données (Max a déjà des favoris : Biscotte, Camille, Mamie) plus les favoris ajoutés par le joueur, gardés dans un petit store client partagé (exporter `favs` de `viewer.tsx` ou le monter dans `game.tsx`). L’album Favoris = `fav === true` ∪ ajouts locaux.

**[P0, illusion] Voix de narrateur dans l’interface.** `galerie.tsx:173` (« Aucune photo. Étonnant, pour Max. »), `:181` (« (et 4 812 photos de Biscotte stockées « ailleurs ») »), `:309`, `:312`, `:315`, `viewer.tsx:180` (« Partage impossible : ça ne trouve que le téléphone du planton. ») et `:187` (« Suppression refusée : c’est peut-être une preuve. »).
Proposition : bas de la Bibliothèque comme iOS : « 4 812 photos, 214 vidéos » puis « Synchronisation avec Nuage+ en pause · Stockage Nuage+ saturé ». Partager : vraie feuille de partage (Camille, Jojo, Maman en suggestions ; l’envoi échoue avec « Impossible d’envoyer : réseau insuffisant »). Supprimer : feuille « Supprimer la photo ? Elle restera 30 jours dans Supprimées récemment », puis refus sobre pour les pièces de l’avocat : « Cet élément appartient à un album partagé. »

**[P1] Une pellicule de trois jours.** `content.ts:444-457`, `events.ts:32`. Tout ce que voit le joueur au déverrouillage date du 26 au 28 novembre 2026, à une photo près. Un téléphone de 32 ans contient des années.
Proposition : la pellicule de la section 3.2 (photos `mem-*`) et les vignettes Nuage+ de la section 3.3.

**[P1] Dates déduites de libellés relatifs.** `galerie.tsx:21-34` (`shotDate`). « Il y a N ans » donne toujours le 13 juin (`:31`) : le mariage s’affiche « Samedi 13 juin 2020 » alors que l’image et son commentaire disent 12 juin (`media/src/images/mariage.html:4`, `:15`, capture `k-05`). « L’an dernier » donne toujours le 29 novembre 2025 ; les jours de semaine sont figés (`:19`).
Proposition : champ `date` ISO (« 2020-06-12T16:05 ») sur `PhotoItem` et `VideoItem` ; `shotDate` ne sert plus que de repli.

**[P1] Métadonnées identiques et codées en dur.** `galerie.tsx:38-68`. Toutes les photos de Max disent « jPhone 12 · Appareil photo arrière · ISO 640 · 1/30 s · sans flash (dommage) », y compris le selfie (caméra avant) et une photo de 2020 (le jPhone 12 n’existe pas encore). Les lieux sont attachés à des identifiants (`:61-66`).
Proposition : champs `cam` (« back », « front », « screenshot », « saved », « scan »), `device`, `exif`, `place`, `file`, `size` dans les données. Exemples d’affichage :
- nuit, caméra arrière : « jPhone 12 · Grand-angle 26 mm ƒ1,6 · 12 Mpx · 3024 × 4032 · ISO 2 000 · 1/15 s · Flash » ;
- selfie : « jPhone 12 · Appareil photo avant 12 Mpx · ƒ2,2 · ISO 800 » ;
- capture : « Capture d’écran · 1170 × 2532 · PNG · 412 Ko » ;
- ancienne photo : « jPhone 5s · 8 Mpx · 3264 × 2448 » ; scan : « Numérisée · 2400 × 1600 ».
Sous le titre, le nom du fichier (« IMG_4127.HEIC · 2,4 Mo ») et une mini-carte Mapz avec l’épingle du lieu.

**[P1] Souvenirs calculés au hasard.** `galerie.tsx:209-221`. « Il y a un an » prend toutes les photos de 2025 et « Afterwork » tous les 27 de 2026 : dès qu’on ajoutera des photos datées, ces filtres ramasseront n’importe quoi. « Ensemble » et « Il y a un an » montrent aujourd’hui la même photo unique.
Proposition : souvenirs écrits côté serveur (section 3.4), avec titre, sous-titre de dates, couverture, liste d’éléments, titre de musique.

**[P1] Diaporama de souvenir sans vie.** `galerie.tsx:241-263`, `sysapps.css:70-72`. La classe `.ga-kb` n’a pas d’animation (pas d’effet Ken Burns) ; titre et sous-titre sont collés (« Biscotte au fil des joursAnimaux », capture `i-05`) ; pas de musique ; changement de photo sec.
Proposition : `@keyframes ga-kb { from { transform: scale(1.08) translate(-1%, 1%) } to { transform: scale(1) } }` sur 3,2 s, fondu enchaîné de 600 ms entre deux images (deux calques), carton titre en grand sur la première image (titre, puis dates en capitales), musique d’ambiance avec bouton son, et `prefers-reduced-motion` respecté.

**[P1] La Bibliothèque s’ouvre sur la photo la plus ancienne.** `galerie.tsx:174-180`. iOS ouvre la vue Tous en bas, sur la photo la plus récente.
Proposition : au montage, faire défiler le conteneur jusqu’en bas ; regrouper par jour pour les 30 derniers jours, puis par mois.

**[P1] Albums pauvres et types de médias faux.** `galerie.tsx:265-299`. Selfies = titres contenant « selfie » ; pas de captures d’écran, Live Photos, rafales, portraits, panoramiques ; pas de Personnes ni de Lieux.
Proposition : types de médias tirés du champ `cam` et de drapeaux (`live`, `burst`) ; « Personnes et animaux » (Camille, Jojo, Maman, Mamie Josette, Gaëtan, Biscotte) en vignettes rondes recadrées en CSS (`object-position` et `scale` donnés par les données) ; « Lieux » (Valmont-sur-Deûle, Roubaix, Berck-sur-Mer, Lille, Hardelot) avec nombres.

**[P1] Masquées et Supprimées récemment vides.** `galerie.tsx:294-295`, `:310-312`.
Proposition : verrouillées comme sur iOS (« Utilisez le code pour afficher l’album »), déverrouillées par le code du téléphone, déjà connu à ce stade (réutiliser le clavier de `screens/lock.tsx`). Contenu en section 3.2 (P2). Petit plaisir de fouille, aucun indice.

**[P2] L’onglet ne suit pas l’URL.** `galerie.tsx:79`. L’onglet n’est lu qu’au premier rendu : `#/galerie/recherche` affiche la Bibliothèque si la Galerie était déjà ouverte (capture `j-04`).
Proposition : dériver l’onglet de `sub` à chaque changement, et écrire l’onglet dans le hash au toucher.

**[P2] Pastille rouge sur l’icône Galerie.** `screens/home.tsx:46`. L’appli Photos d’iOS n’affiche pas de pastille. Remplacer par une notification ponctuelle « Nouveau souvenir : Biscotte au fil des ans ».

**[P2] Pièces de l’avocat datées à la seconde de livraison**, toutes à « 7:02 » dans la partie menée à l’env. 6. Sans gravité ; à aligner sur l’heure de réception du mail.

### 2.2 Notes (`src/client/apps/notes.tsx`, `src/server/scenario/extra/system.ts`, `content.ts:499-500`)

**[P1] Grille de cartes au lieu de la liste iOS.** `notes.tsx:36-45`. La liste iOS : barre de recherche, sections « Épinglées », « 7 jours précédents », « 30 jours précédents », puis par mois et par année ; chaque ligne = titre, date courte et début du texte ; compteur « 24 notes » et bouton de rédaction en bas.
Proposition : réécrire la liste ainsi, avec un écran Dossiers en amont (« Toutes les notes Nuage+ », « Notes », « Perso », « Boulot 💼 », « Partagées avec Camille », « Supprimées récemment »).

**[P1] Dates en texte libre.** `notes.tsx:24`, `extra/system.ts:10-30`. « Épinglée », « Le 5 », « Avant la soirée » ne sont pas des dates ; la note « Brouillon » datée « 2 h du matin » (`extra/system.ts:30`) se lit comme cette nuit, alors que Max est inconscient.
Proposition : `date` ISO de dernière modification, affichée comme iOS (heure si aujourd’hui, jour de la semaine si moins de 7 jours, sinon `JJ/MM/AAAA`). « Brouillon » passe au mercredi 25 novembre 2026 à 2 h 04 (cohérent avec une nuit de 3 h 58 dans Santé).

**[P1] `folder` et `pinned` existent mais ne servent à rien.** `shared/types.ts:209-211`, aucune lecture dans `notes.tsx`. Pas de listes à cocher, pas de note verrouillée, pas de tri (`notes.tsx:15`).
Proposition : les utiliser ; lignes commençant par `☐ ` ou `☑ ` rendues en cases rondes iOS (jaunes une fois cochées) ; `locked: true` = note floutée « Cette note est verrouillée », ouverte par le code du téléphone.

**[P1] Voix de narrateur.** `notes.tsx:44` (« Max n’écrit que sous la contrainte »). Remplacer par « Aucune note ».

**[P2] Imports inutiles.** `notes.tsx:3-9` importe `ArticleView`, `battery`, `useTicker`… sans s’en servir (même en-tête copié dans `sante.tsx` et `reglages.tsx`). À nettoyer au passage.

### 2.3 Calendrier (`src/client/apps/calendrier.tsx`, `extra/system.ts:107-115`)

**[P0] Mauvais mois affiché.** `calendrier.tsx:67` : `e.date.slice(8) + " nov."` écrit « 05 nov. » pour le loyer du 5 décembre (capture `h-08`).
Proposition : `new Date(e.date).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })`.

**[P0, illusion] Voix de narrateur.** `calendrier.tsx:37` (« Samedi 28 · rien de prévu. Le téléphone, lui, a tout noté avant. ») et `:52` (« La garde à vue n’était pas dans l’agenda. »). Remplacer par « Aucun événement ».

**[P1] Une seule semaine, figée, et des jours qu’on ne peut pas toucher.** `calendrier.tsx:8-18` (semaine du 23 au 29 novembre écrite en dur), `:39-50` (des `div`, pas des boutons). La route `#/calendrier/AAAA-MM-JJ` existe mais rien n’y mène.
Proposition : vue mois (grille de 6 semaines, points de couleur par calendrier, flèches mois précédent / suivant), toucher un jour = liste du jour, toucher un événement = fiche (titre, lieu, date et heures, calendrier, alerte, organisateur et invités, notes, état « Vous avez refusé » ou « Annulé »).

**[P1] Un seul calendrier et 4 événements.** `extra/system.ts:109-114`.
Proposition : 5 calendriers et ~35 événements (section 3.6). Les « Jeudi Synergy » refusés chaque semaine illustrent un motif de la lettre de licenciement.

**[P1] « ‹ Accueil ».** `calendrier.tsx:31`, `meteo.tsx:36`. iOS n’a jamais de bouton « Accueil » (on remonte du bas de l’écran) ; `NavBar` le masque déjà ailleurs (`ui/common.tsx:44`). Utiliser `NavBar` sans bouton retour à la racine de l’appli.

### 2.4 Santé (`src/client/apps/sante.tsx`, `content.ts:501-508`)

**[P0] Deux heures de la nuit données dès l’enveloppe 1.** `sante.tsx:39` affiche « Sommeil « Inconscient » 1:36 – 7:00 » : le joueur lit que Max perd connaissance à 1 h 36, d’où une arrivée vers 1 h 35, ce qui court-circuite le calcul de l’enveloppe 2. `sante.tsx:37` affiche « Rythme cardiaque à 1:30 » : 1 h 30, c’est l’heure du décès, que seul le rapport du légiste (env. 2) doit apprendre.
Proposition : supprimer les deux. Sommeil : « Aucune donnée cette nuit (mode économie d’énergie) ». Fréquence cardiaque : « Aucune donnée — jMontre non connectée depuis mardi » (cohérent avec Bluetooth).

**[P0] Chiffres contradictoires.** `content.ts:502-507`, `sante.tsx:28`. Le grand chiffre fait 24 000 (somme des barres de 18 h à 2 h), le texte dit « 23 000 pas entre 20 h et 0 h 30 » puis « Hier : 42 pas », alors que la soirée d’hier, c’est justement les 24 000 pas.
Proposition : données par jour (section 3.7). Le document veut « 42 pas » et « 23 000 pas entre 20 h et 0 h 30 » (`story.json` › `telephoneAuDepart`) : les 42 pas passent au jeudi 26 (télétravail, dentiste annulé), les 23 000 restent exacts.

**[P1] Un écran unique sans profondeur.** `sante.tsx:23-41`. Anneaux décoratifs sans légende ni valeurs, lignes codées en dur, pas d’historique.
Proposition : résumé iOS (Pas, Distance, Étages, Sommeil, Humeur), toucher une carte = graphique Jour / Semaine / Mois, fiche médicale, entraînements (section 3.7).

**[P2] Voix de narrateur dans les lignes.** `sante.tsx:38-41` (« Le reste était du café », « Surtout entre deux morceaux »). L’humour passe dans les valeurs (« Caféine : 47 gobelets · objectif 46 ») et dans la fiche médicale.

### 2.5 Météo (`src/client/apps/meteo.tsx`, `extra/system.ts:81-106`)

**[P1] Prévision qui ne commence pas maintenant.** `meteo.tsx:47-54`. L’en-tête dit 9°, la première colonne « 7 h » dit 8°. iOS commence par « Maint. » et montre 24 heures.
Proposition : colonne « Maint. » = `now`, puis 24 heures avec lever (8 h 26) et coucher (16 h 41) du soleil intercalés. Ces deux heures sont une proposition plausible pour le Nord fin novembre, pas une donnée vérifiée.

**[P1] Une seule ville, et une citation de narrateur.** `extra/system.ts:84` (« Le ciel a choisi le gris. Max aussi, mais plus tard. ») et cartes `:101-104` (« Direction le commissariat, comme tout le monde »).
Proposition : résumé sobre (« Pluie jusqu’à 13 h, puis averses. Rafales jusqu’à 45 km/h. »), liste de villes (Ma position, Roubaix, Berck-sur-Mer, Ibiza), vigilance officielle parodique, carte « Précipitations » qui dit « 14 mm au cours des dernières 24 h » : la pluie de la nuit est cohérente avec le relevé d’empreintes (« surface nettoyée par la boue et la pluie ») et avec Gaëtan rentré « couvert de boue ».

**[P2] Barres min. / max. absentes** dans la prévision sur 10 jours (`meteo.tsx:56-64`). Ajouter la barre colorée entre min. et max., comme iOS.

### 2.6 Réglages (`src/client/apps/reglages.tsx`, `content.ts:509-518`, `screens/home.tsx:49`)

**[P0] « 1:20 » à côté de l’allée des Magnolias.** `content.ts:510` : « Réseaux captés à la dernière position (allée des Magnolias, 1:20) ». `reglages.tsx:56` : « Dernier arrêt 1:20 (1 %) ». Le joueur lit « Max était devant chez le PDG à 1 h 20 » et peut répondre `0120` à l’avocat ; or c’est l’heure où, d’après le document, il roule encore. « Dernier arrêt » est en plus faux : le téléphone est resté allumé (des messages arrivent à 2 h 14 et à 6 h 40).
Proposition : `where: "Réseaux détectés à la dernière position connue : allée des Magnolias"` (sans heure) ; Batterie : « Mode économie d’énergie · Activé automatiquement à 1 % », sans heure, et un graphique 24 h sans graduation en minutes.

**[P0] Pastille « 1 » qu’on ne peut pas effacer.** `screens/home.tsx:49` lit `seen["reglages:maj"]`, que rien n’écrit (aucun autre usage dans `src/`). Réglages affiche « 1 » toute la partie, sans rien derrière.
Proposition : la pastille annonce une vraie ligne en haut de Réglages, « Stockage Nuage+ saturé · 5 Go sur 5 Go utilisés », qui appelle `markSeen("reglages:maj")` à l’ouverture. Elle annonce aussi les vignettes Nuage+ de la Galerie.

**[P0, illusion] Voix de narrateur partout.** `reglages.tsx:27`, `:52` (« merci le commissariat »), `:55` (« Fatiguée, comme vous »), `:70` (« reconditionné, rayé », « photos de Biscotte », « Date de naissance (on ne juge pas) »), `:79-83`, `:95`, `:101-107`, `:118`, `:130` (« rien de payé »), `:140` (« Toutes (malheureusement) »).
Proposition : libellés iOS (section 3.9) ; l’humour reste dans les noms choisis par Max (« jPhone de Max 🕺 », « LA MONTAGNE », réseau « Biscotte-5G ») et dans les données (« Notifications hier : 312 · Maman 🙏 : 41 »).

**[P1] Huit lignes au lieu d’une vraie arborescence.** `reglages.tsx:123-144`. Les lignes Mode avion et Général sont fausses (Général ouvre Informations).
Proposition : un composant `SettingsPage` piloté par des données (`{ title, groups: [{ header?, footer?, rows: [{ icon, label, value?, toggle?, to? }] }] }`), une vingtaine de pages décrites en section 3.9. Une ligne non développée ouvre quand même une page de quelques réglages plausibles, jamais un cul-de-sac.

**[P1] Barre d’état incohérente avec Réglages.** `ui/common.tsx:26-27` dessine toujours l’icône Wi-Fi pleine, alors que Réglages dit « Non connecté ». Afficher « 4G » à côté des barres de réseau (Orangina Mobile).

### 2.7 Écran d’accueil et applis manquantes (`src/client/screens/home.tsx`)

**[P1] 14 applis en tout.** `home.tsx:14-27`. Un téléphone de 32 ans en compte 40 à 80, rangées en pages et en dossiers. La Bibliothèque d’apps (`:18-27`) recycle les mêmes 14 icônes.
Proposition : section 3.10. En résumé :

| Appli | Verdict | Pourquoi |
|---|---|---|
| **Wallette** (cartes et paiements) | P1 | La meilleure frise de la soirée : paiements horodatés jusqu’à 0 h 30, badge Synergex « désactivé le 27 nov. à 18:47 », billets de souvenirs |
| **Horloge** (alarmes) | P1 | Réalisme immédiat ; une alarme « Croquettes Biscotte » sonne en jeu à 7 h 30 |
| **Rappels** | P1 | C’est l’appli qui devrait envoyer « Dimanche : anniversaire de Mamie Josette » (aujourd’hui envoyé au nom de Notes, `events.ts:51`) ; listes partagées avec Camille |
| OùT’es (localisation des proches et des appareils) | P2 | Camille au CHU, les écouteurs de Camille restés à la Colombière, les clés au commissariat ; à cadrer pour ne rien horodater après 0 h 30 |
| Fichiers | P2 | CV « FINAL_v3 », fiches de paie, bail : la vie administrative ; réutilise le lecteur de documents papier |
| Zik (musique) | P2 | Playlist « 4 VÉRITÉS 😤 » créée à 0 h 29 : l’intention de Max (document : « dire ses quatre vérités ») |
| Dictaphone | P2 | Demande des sons (chantier audio) |
| Appareil photo | P2 | Existe déjà dans le centre de contrôle et sur l’écran verrouillé (`screens/lock.tsx:264-327`) : lui donner une icône et le relier à la Galerie |
| Calculatrice | P2, décor | Existe déjà en feuille (`screens/tools.tsx:68`) ; une icône suffit |
| Un petit jeu de mots | P2, décor | Une notification « Votre série de 41 jours est en danger » de temps en temps |
| Banque | Fusionnée avec Wallette | Doublon |
| Rencontres | **Non** | Max est en couple avec Camille : ça dénature le personnage |
| VTC, livraison de repas | **Non** | Max a sa Clio ; les repas passent par les paiements de Wallette |
| Bourse, crypto | **Non** | Les NFT d’Enzo font déjà la blague |
| Boussole, Mesures, Traduction | **Non** | Décor sans souvenir |

**[P2] Widget batterie narrateur.** `home.tsx:226` (« Écouteurs : perdus à l’afterwork »). Mettre « jPods de Camille · Non connectés » ; l’histoire des écouteurs se lit dans OùT’es.

**[P2] Widget Photos figé.** `home.tsx:83` et `:190-193` affichent toujours « Biscotte au fil des jours ». Faire tourner les souvenirs serveur (titre et couverture) à chaque passage sur la page 2.

### 2.8 Transverse

**[P1] Contenu codé en dur dans le client.** `reglages.tsx:70-118`, `sante.tsx:23-41`, `galerie.tsx:44-66`, `calendrier.tsx:8-18`, `meteo.tsx:8-25`, `home.tsx:226`. Le README dit que le contenu vit dans `src/server/scenario/`. Tout ce contenu doit y passer (nouveau groupe `extra/perso.ts`), pour que la future bible du téléphone soit la seule source et que `leak-check` reste simple.

**[P1] « Les Magnolias », deux fois.** Max habite l’« Immeuble Les Magnolias » (`world.ts:17`, `extra/system.ts:35`, contact « Syndic Les Magnolias » `world.ts:32`), le PDG au « 15 allée des Magnolias ». La liste Wi-Fi « allée des Magnolias » peut alors se lire « chez Max ». Proposition, à valider avec la bible : renommer l’immeuble de Max « Résidence Les Tilleuls ». Hors de mon fichier, à signaler à l’agent messagerie.

**[P2] Légendes incrustées dans les photos.** `media/src/images/mamie.html:15` (« Mamie Josette, 91 ans ») et `mariage.html:15` (« Gaëtan & Julie · 12 juin »). Aucune photo de téléphone n’a de titre imprimé dessus. Pour le mariage, le texte doit rester lisible car il sert l’énigme : le mettre dans le décor (ardoise « Bienvenue au mariage de Julie & Gaëtan » sur un chevalet, rubans sur la voiture).

**[P2] Bulle « Glissez vers le haut pour revenir à l’accueil ».** Elle recouvre la barre d’onglets de la Galerie à chaque ouverture d’appli pendant les premières minutes (captures `h-01`, `i-02`, `j-04`). Hors de mon périmètre, à signaler.

**[P2] Le rendu d’images ne trouve pas Chrome sous Linux.** `media/src/images/render.mjs:13` ne cherche que les chemins macOS ; l’agent médias devra ajouter `/usr/bin/google-chrome` pour fabriquer les `mem-*`.

## 3. Contenu proposé

Tout ce qui suit est **[Proposition]**, compatible avec `story.json` (personnages, chronologie) et à recouper avec `docs/BIBLE-TELEPHONE.md` quand elle existera. Les faits du document sont repris tels quels : Max né le 14 mars 1994 à Roubaix, 9 ans chez Synergex, Clio grise de 2011, 47 cafés par jour ; Jojo (Jordan Vasseur, 32 ans) vit chez sa mère Martine ; Camille Delattre, 31 ans, infirmière de nuit au CHU, chat Biscotte ; Gaëtan, 35 ans, frère de Camille, trains miniatures, tisane, marié à Julie depuis 6 ans ; Brigitte Duroc, 61 ans ; Mamie Josette, 91 ans l’an dernier.

### 3.1 Frise de vie de Max (ce que la pellicule raconte)

| Date | Souvenir | Sert à |
|---|---|---|
| Été 2003 | Max et Jojo, 9 ans, à Roubaix (tirage papier scanné par Brigitte) | « Pote d’enfance » |
| Sept. 2013 – juil. 2016 | École de commerce, week-end d’intégration, diplôme | « Nostalgique de ses années de fête » |
| 4 sept. 2017 | Premier jour chez Synergex (badge neuf) | 9 ans de maison |
| Oct. 2017 | Achat de la Clio grise de 2011 d’occasion | La voiture du PV |
| 23 févr. 2019 | Cheville cassée en dansant sur une table chez Jojo ; l’infirmière de nuit, Camille, écrit son numéro sur le plâtre | Rencontre avec Camille |
| 12 juin 2020 | Mariage de Gaëtan et Julie, en petit comité à la mairie | Photo de l’env. 6 |
| Sept. 2021 | Camille adopte Biscotte | — |
| Avr. 2022 | Max et Camille emménagent ensemble | — |
| Janv. 2023 | Achat du jPhone 12 reconditionné (les photos d’avant viennent de Nuage+) | Métadonnées |
| Juil. 2023 | Week-end à Berck : cerfs-volants, coup de soleil | — |
| Févr. 2024 | Les 30 ans de Jojo chez Martine | — |
| Juin 2025 | Séminaire Synergex à l’accrobranche | — |
| 29 nov. 2025 | Les 91 ans de Mamie Josette | Photo existante |
| Déc. 2025 | Réveillon chez Maman, pull « Synergie de Noël » | — |
| 2 janv. 2026 | Résolution « courir » : 1,24 km, puis abandon | Santé |
| 18 oct. 2026 | Salon du train miniature, Gaëtan expose | Épaisseur du coupable, sans indice |
| 23 – 28 nov. 2026 | La semaine : machine à café en grève, véto, dentiste annulé, chemise trop petite, licenciement, soirée | Cohérence immédiate |

### 3.2 Photos à fabriquer (pour l’agent médias)

Règles de réalisme pour toutes les `mem-*` : cadrage de téléphone (3:4 vertical le plus souvent, parfois horizontal), horizon pas toujours droit, flash dur et ombre portée la nuit, flou de bougé en soirée, bruit en basse lumière, fenêtres surexposées, un doigt dans le coin de temps en temps, **aucune légende incrustée**. Les captures d’écran sont des interfaces HTML exactes (1170 × 2532, rendues à mi-résolution). Personnages fidèles aux fiches `media/src/images/kit/cast.js` : Max (cheveux bruns en bataille, barbe de trois jours, chemise blanche, cravate rouge), Jojo (boucles rousses, taches de rousseur, lunettes cœur sur le front, chemise rose à palmiers), Gaëtan (cheveux auburn raie sur le côté, lunettes rondes, chemise vert sauge, gilet beige), Camille (chignon brun, tenue d’hôpital bleu-vert), Brigitte (boucles rousses courtes, lunettes papillon fuchsia, blouse violette). Proportion visée : 40 % captures, documents et objets ; 25 % Biscotte ; 20 % lieux et repas ; 15 % personnes, souvent de dos, de loin ou floues.

**Lot P1 — la semaine et la soirée**

| Identifiant | Date et heure | Lieu | Prise de vue | Description visuelle |
|---|---|---|---|---|
| `mem-machine-cafe-greve` | mar. 20 oct. 2026, 9:03 | Tour Synergie, 4e étage | arrière | Machine à café de bureau éteinte, feuille A4 scotchée « EN GRÈVE (solidarité avec la direction) » au feutre noir, deux gobelets empilés, néons blancs, cadrage penché. Écho de l’article Synergex (« en grève depuis mardi »). |
| `mem-gobelets-bureau` | jeu. 19 nov. 2026, 16:40 | Tour Synergie, open space | arrière | Bureau vu de dessus : 11 gobelets marron en pyramide, Post-it jaune « NE PAS JETER : STATISTIQUES », clavier sans touche Échap, badge Synergex posé à côté. Lumière grise de fin de journée. |
| `mem-pluie-tram` | lun. 23 nov. 2026, 7:48 | Tram ligne A, station République | arrière | Vitre couverte de gouttes, ville floue derrière, feux rouges en bokeh, reflet à peine visible du visage fatigué de Max. |
| `mem-biscotte-evier` | lun. 23 nov. 2026, 21:17 | Domicile, cuisine | arrière, Live | Le chat roux de `biscotte-1` couché dans l’évier, regard méprisant vers l’objectif, éponge verte, lumière jaune de la hotte. Live : un clignement et la queue qui bat. |
| `mem-veto-biscotte` | mar. 24 nov. 2026, 18:22 | Clinique des 4 pattes, 18 rue Pasteur | arrière | Biscotte dans une caisse grillagée sur une table d’examen inox, oreilles aplaties ; affiche « Vaccins à jour = chat heureux » au mur. |
| `mem-biscotte-clavier` | mer. 25 nov. 2026, 8:12 | Domicile, salon | arrière | Biscotte allongée sur le clavier d’un portable ouvert sur une visio (vignettes floues de collègues), mug fumant à côté. |
| `mem-capture-annulation-dentiste` | jeu. 26 nov. 2026, 9:12 | — | capture | Appli parodique « Docteurlib » : « Rendez-vous annulé · Dr Nadia El Yazidi, chirurgien-dentiste · jeudi 26 novembre, 14:30 · rue Pasteur », bouton « Reprendre un rendez-vous ». Barre d’état de la capture : 9:12, 34 %. |
| `mem-colis-chemise` | ven. 27 nov. 2026, 17:55 | Domicile, entrée | arrière | Carton éventré sur le paillasson, chemise disco à paillettes argentées, étiquette « L », couture de l’épaule craquée ; Biscotte renifle le carton. Explique pourquoi Max va à la soirée en chemise blanche (selfie de 20 h 05) malgré l’historique « chemise à paillettes taille L livraison 2 h ». |
| `mem-capture-licenciement` | ven. 27 nov. 2026, 18:49 | — | capture | Gmaille : le mail « Fin de notre collaboration (synergique) », rh@synergex.biz, 18:47, trois premières lignes. Barre d’état 18:49, 23 %. Max l’a envoyée à Jojo. |
| `mem-selfie-clio` | ven. 27 nov. 2026, 19:52 | Parking de la résidence | avant, flash | Dans la Clio grise, plafonnier allumé, pare-brise embué de pluie : Max au volant, chemise blanche et cravate rouge, sourcils froncés ; Jojo côté passager en chemise rose, lunettes cœur, pouce levé ; Gaëtan à l’arrière en gilet beige, gourde isotherme à la main, sourire poli. |
| `mem-fontaine-chocolat` | ven. 27 nov. 2026, 20:14 | Domaine de la Colombière, grande salle | arrière | Fontaine à chocolat de trois mètres en contre-plongée, reflets violets des projecteurs, boule à facettes en haut, serveur en tablier « La Famiglia » flou au premier plan. |
| `mem-tickets-boisson` | ven. 27 nov. 2026, 20:31 | Domaine de la Colombière, bar | arrière, flash | Six tickets en carton violet « Synergie Disco Night · 1 boisson » en éventail dans la main de Max, comptoir collant. Cohérent avec les « 3 tickets boisson » de l’inventaire. |
| `mem-dancefloor-flou` | ven. 27 nov. 2026, 23:12 | Domaine de la Colombière, piste | arrière | Photo ratée : traînées de lumière rose et bleue, silhouettes bras levés, boule à facettes surexposée, rien de net. |
| `mem-poche` | sam. 28 nov. 2026, 0:14 | — | arrière | Prise dans la poche : 95 % de noir, texture de tissu, un liseré de lumière violette sur un bord. |
| `mem-capture-camille-planning` | dim. 1er nov. 2026, 10:02 | — | capture | Photo du tableau « Planning IDE nuit — Novembre » des urgences : la ligne « C. DELATTRE » surlignée en jaune sur les nuits du 2, 3, 9, 10, 16, 17, 23, 26, 27 et 30. Cohérent avec les vocaux `a-cam-v1` (lun. 23:41) et `a-cam-v2` (hier 7:58). |

**Lot P1 — les années**

| Identifiant | Date et heure | Lieu | Prise de vue | Description visuelle |
|---|---|---|---|---|
| `mem-scan-jojo-max-2003` | 5 juil. 2003 | Roubaix, jardin de Martine Vasseur | scan | Tirage argentique scanné, couleurs passées, coins usés, poussière, date orange incrustée par l’appareil « 05 07 ’03 » en bas à droite. Deux garçons de 9 ans en maillot de foot trop grand devant une pataugeoire bleue ; le roux (Jojo) brandit une console de poche, le brun (Max) mange une glace. |
| `mem-wei-2013` | 21 sept. 2013, 23:40 | Hardelot, camping | jPhone 5s, flash | Max à 19 ans en toge (drap blanc) avec une couronne de laurier en plastique, yeux rouges du flash, gobelet rouge, guirlande lumineuse, fond noir. |
| `mem-diplome-2016` | 1er juil. 2016, 15:20 | Lille, amphithéâtre de l’école | jPhone 5s | Max en toge noire, toque de travers ; Brigitte (veste fuchsia, lunettes papillon) pleure en le serrant. Photo penchée, prise par Mamie, un doigt en haut à gauche. |
| `mem-badge-synergex-2017` | 4 sept. 2017, 8:52 | Tour Synergie, entrée | jPhone 5s | Badge neuf tenu devant la porte vitrée : photo d’identité de Max à 23 ans, plein d’espoir, « Maxime DUROC · Chargé de synergie transverse junior ». |
| `mem-clio-2017` | 14 oct. 2017, 11:30 | Garage d’occasion, Roubaix | jPhone 5s | Clio grise de 2011, rayure sur l’aile, énorme nœud rouge sur le capot, Max brandit les clés. |
| `mem-platre-2019` | 23 févr. 2019, 3:12 | CHU de Valmont, urgences | jPhone 8 | Plâtre à la cheville droite sur un brancard, au feutre : « Camille · pour le contrôle 😉 » et un numéro caché par un pouce ; bracelet d’hôpital ; néons verdâtres. |
| `mem-biscotte-chaton-2021` | 18 sept. 2021, 14:10 | Ancien appartement de Camille | jPhone 8 | Chaton roux de 10 semaines dans une boîte à chaussures doublée d’un plaid ; seules les mains de Camille sont visibles. |
| `mem-cartons-2022` | 2 avr. 2022, 18:40 | Nouvel appartement | jPhone 8 | Salon vide plein de cartons « CUISINE », « TRUCS DE MAX (JETER ?) », Biscotte assise dans un carton ouvert, lumière rasante. |
| `mem-berck-2023-plage` | 15 juil. 2023, 17:20 | Berck-sur-Mer, plage | jPhone 12 | Plage grise immense, cerfs-volants géants (pieuvre, baleine), Camille de dos en ciré jaune qui court ; Max n’est que son ombre au premier plan. |
| `mem-berck-2023-coupdesoleil` | 15 juil. 2023, 21:05 | Berck, chambre d’hôtel | avant | Max rouge homard avec la marque blanche des lunettes de soleil, tube d’après-soleil ; Camille floue derrière, qui rit. |
| `mem-jojo-30-2024` | 17 févr. 2024, 21:30 | Chez Martine, Roubaix | arrière, Live | Jojo souffle les bougies « 3 » et « 0 » d’un gâteau en forme de clavier ; Martine (gilet, 64 ans) filme avec une tablette au fond ; banderole « JOYEUX ANNIVERSAIRE JORDAN ». |
| `mem-accrobranche-2025` | 13 juin 2025, 15:40 | Parc aventure de Valmont, séminaire Synergex | arrière | Vue d’en bas : Max coincé sur une plateforme, harnais, cramponné au tronc ; t-shirts « SYNERGEX · AU-DELÀ DU POSSIBLE » sur les collègues autour. |
| `mem-mamie-bougies-2025` | 29 nov. 2025, 16:12 | Chez Mamie Josette, Roubaix | arrière | Même jour que `mamie` : gâteau avec bougies chiffres « 9 » et « 1 », Mamie qui souffle trop fort, Brigitte en larmes derrière. (Retirer la légende incrustée de `mamie.html`.) |
| `mem-noel-2025` | 24 déc. 2025, 22:47 | Chez Maman, Roubaix | arrière | Table de réveillon en désordre ; Mamie avec une couronne en papier ; Brigitte prend la photo avec sa tablette (reflet du flash) ; Max en pull moche « SYNERGIE DE NOËL » ; Camille en pull gris qui rit. |
| `mem-salon-trains-2026` | 18 oct. 2026, 15:12 | Salle des fêtes de Valmont, salon du train miniature | arrière | Gaëtan, fier, badge « EXPOSANT », derrière sa maquette (gare de campagne, sapins en flocage), thermos de tisane posé sur la table ; néons de salle des fêtes. |

**Lot P2**

| Identifiant | Date et heure | Lieu | Prise de vue | Description visuelle |
|---|---|---|---|---|
| `mem-plat-maman` | ven. 27 nov. 2026, 19:46 | Épicerie de Luca | arrière | Énorme plat de gratin sous papier alu posé sur un frigo à boissons, étiquette « PROMO ? » ajoutée par un client. Écho des messages de Luca. |
| `mem-rafale-piste` (8 vues) | ven. 27 nov. 2026, 23:52 | Piste de danse | rafale | Jojo tourne sur lui-même face à une très grande silhouette en perruque blonde et robe à paillettes, toujours de dos et floue (Bruno n’est net qu’à l’env. 4). |
| `mem-mairie-2020` | 12 juin 2020, 16:05 | Parvis de la mairie | jPhone 8 | Max (costume bleu, masque sous le menton) et Camille (robe verte) sur les marches, riz au sol ; aucun marié dans le cadre. |
| `mem-maman-pigeon` | ven. 20 nov. 2026, 10:31 | Balcon de Brigitte, Roubaix | enregistrée (Messages) | Pigeon à une seule patte sur une rambarde, pot de géranium. Le « Jean-Pierre » de Facebouc. |
| `mem-gratin-maman` | dim. 22 nov. 2026, 12:58 | Chez Maman | enregistrée (Messages) | Gratin dauphinois débordant, photo floue prise de trop près. Écho du post Facebouc. |
| `mem-biscotte-tenue` | lun. 16 nov. 2026, 9:40 | Domicile, chambre | arrière | Biscotte endormie sur la tenue d’hôpital bleu-vert de Camille posée sur le lit. |
| `mem-capture-course-2026` | 2 janv. 2026, 9:14 | — | capture | Appli de course : « 1,24 km · 11:58 · Course interrompue », tracé qui fait un demi-tour. |
| `mem-capture-mottus` | mer. 25 nov. 2026, 7:31 | — | capture | Jeu de mots du jour : grille de cases vertes et jaunes, « Série : 41 ». |
| `mem-capture-camille-mot` | 14 févr. 2025, 8:03 | — | capture | Conversation WhatsUp : « Je t’aime même quand tu ronfles. Surtout pas quand tu ronfles. » |
| `mem-vue-tour` | lun. 23 nov. 2026, 16:58 | Tour Synergie, 9e étage | arrière, Live | Vue grise sur la ville sous la pluie, reflet des néons dans la vitre. |
| `mem-berck-pano` | 15 juil. 2023, 18:02 | Berck-sur-Mer | panoramique | Plage en 4:1, cerfs-volants, raccord de panorama visible (une mouette coupée en deux). |
| `mem-cartes-imprimante` (Masquées) | 12 mars 2026, 19:22 | Tour Synergie, bureau de la direction | arrière | Planche de cartes à collectionner de monstres inventés, fraîchement imprimées, sur l’imprimante couleur étiquetée « DIRECTION — usage réservé ». Le motif n° 3 de la lettre de licenciement. |
| `mem-cv-photo` (Masquées) | 2 nov. 2026, 18:10 | Domicile | avant | Quatre essais de photo d’identité pour un CV, regard « sérieux mais disponible », de plus en plus ratés. |
| `mem-selfie-rate` (Supprimées, 29 jours) | ven. 27 nov. 2026, 19:49 | Parking | avant | Contre-plongée involontaire, double menton, plafonnier de la Clio. |
| Vidéos `mem-vid-biscotte-laser` (0:09), `mem-vid-mamie-91` (0:21), `mem-vid-berck` (0:12) | 22 nov. 2026 ; 29 nov. 2025 ; 15 juil. 2023 | — | vidéo | Chaîne `media/src/video/` ; son à faire par l’agent audio (« Joyeux anniversaire » chanté faux). |

À ne pas fabriquer : aucune photo entre 0 h 30 et 7 h 00 ; aucune image de Julie ; aucun numéro de téléphone lisible ; aucune plaque d’immatriculation.

### 3.3 Les 4 812 photos (vignettes Nuage+)

Les photos réelles (~60) sont affichées normalement. Les autres sont annoncées par un résumé serveur et dessinées côté client en vignettes floues : un dégradé de deux ou trois couleurs tirées d’une palette par mois (été = sable et bleu, Noël = rouge et or, soirée = violet), un petit nuage en bas à droite. Toucher une vignette : visionneuse floue, anneau de progression qui cale, puis « Impossible de télécharger cet élément depuis Nuage+ · En attente d’un réseau Wi-Fi ». C’est cohérent avec Réglages (Wi-Fi non connecté, Nuage+ saturé) et cela donne un fond de vie sans fausse piste.

Répartition par année (somme vérifiée : 4 812) : 2013 : 84 · 2014 : 156 · 2015 : 210 · 2016 : 268 · 2017 : 301 · 2018 : 372 · 2019 : 498 · 2020 : 455 · 2021 : 612 · 2022 : 540 · 2023 : 497 · 2024 : 366 · 2025 : 281 · 2026 : 172 (dont les photos réelles). Vidéos : 214.

Pour rester léger : la vue Tous ne dessine que les 12 derniers mois (avec `IntersectionObserver`), les années précédentes sont dans les vues Années et Mois. Le mariage (`ph-mariage`) peut être présent dès le départ sous forme de vignette floue unie, sans aucune couleur de foulard, et devenir nette à l’env. 6 : la phrase de Jojo (`content.ts:134`) passe alors à « j’ai récupéré la photo du mariage dans ton Nuage+ ». Fichier `content.ts` hors de mon périmètre : à valider.

### 3.4 Souvenirs (écrits côté serveur)

| Clé | Titre | Sous-titre | Éléments | Musique |
|---|---|---|---|---|
| `an` | Il y a un an | 29 novembre 2025 | `ph-mamie`, `mem-mamie-bougies-2025` (+ `mem-vid-mamie-91`) | « Tendre » |
| `biscotte` | Biscotte au fil des ans | 2021 – 2026 | chaton, cartons, `biscotte-1`, `biscotte-2`, évier, clavier, véto | « Joueuse » |
| `jojo` | Jojo et Max | 2003 – 2026 | scan 2003, WEI 2013, 30 ans de Jojo, selfie Clio, `ph-selfie` | « Énergique » |
| `berck` | Été à Berck | Juillet 2023 | plage, coup de soleil, panorama, vidéo cerf-volant | « Ensoleillée » |
| `synergex` | Synergex, 9 ans de souvenirs | 2017 – 2026 | badge 2017, accrobranche, gobelets, machine à café, **capture du licenciement** | « Inspirante » |
| `disco` | Synergie Disco Night | Hier | selfie Clio, `ph-selfie`, fontaine, tickets, piste floue, `vid-dance` | « Festive » |
| `ensemble` | Ensemble : Camille et Max | 2019 – 2026 | plâtre, mairie, coup de soleil, Noël 2025 | « Douce » |

Le souvenir « Synergex, 9 ans » qui se termine sur la capture du licenciement, avec une musique « inspirante », c’est exactement le genre de maladresse des vrais souvenirs automatiques : l’humour vient du téléphone lui-même, sans narrateur. Musique : réutiliser les pistes déjà produites (`public/audio`, `sound.ts`).

### 3.5 Notes (24, dont 8 existantes corrigées)

Dates = dernière modification. 📌 = épinglée. 🔒 = verrouillée.

| Dossier | Date | Titre | Contenu |
|---|---|---|---|
| Partagées avec Camille 📌 | mer. 25 nov. 2026, 22:41 | Courses 🛒 | ☑ Croquettes Biscotte (les chères, elle voit la différence) · ☐ Café, 2 kg · ☑ Lait d’avoine (Camille) · ☐ Piles télécommande · ☐ Sacs poubelle 50 L · ☐ Produit pour le canapé · ☐ Fleurs pour Mamie (dimanche !!) · ☐ ~~Dignité~~ — *Camille : « plus en stock »* |
| Notes 📌 | 2 avr. 2022 (modifiée le 14 sept. 2026) | Wi-Fi du salon | Réseau : Biscotte-5G · Le mot de passe est sous la box. · Camille dit que c’est « évident ». Ça ne l’est pas. (texte existant) |
| Perso 📌 | dim. 22 nov. 2026, 23:12 | Idées cadeaux 🎁 | **Mamie (92 ans dimanche)** : foulard en soie, pas connecté, pas rose bonbon · cadre photo numérique ? (elle va appeler 40 fois) · **Camille** : week-end à Bruges · les places du concert de février (FAIT 🤫) · **Maman** : PAS de tablette (déjà fait en 2023, elle partage des chaînes) · **Jojo** : clavier mécanique rose · **Gaëtan** : un wagon pour ses trains (demander l’échelle à Camille, « HO » ?) · **Biscotte** : rien, elle n’aime rien |
| Perso | sam. 21 nov. 2026, 0:48 | Discours pour Mamie | « Mamie, 92 ans… » · ~~« c’est 47 cafés par jour pendant »~~ non · « Tu m’as appris à faire du vélo, à faire des crêpes et à ne jamais répondre au téléphone pendant les jeux » · Finir par le cake. Dire « artisanal ». |
| Perso | 14 juil. 2024, 1:15 | Discours de témoin (pour quand Jojo trouvera quelqu’un) | « Jojo, ça fait 26 ans qu’on se connaît. 26 ans que tu me dis : frérot, cette fois c’est la bonne. » · Anecdote de la pataugeoire (2003) · Ne PAS raconter Ibiza · Conclure : « À l’amour, à la folie, à la personne qui va devoir supporter tes vocaux. » |
| Notes | 1er janv. 2026, 0:12 | Résolutions 2026 | 1. Arrêter de dire oui à tout. 2. Démissionner (ou se faire virer, ça compte ?). 3. Rappeler Mamie Josette. 4. Courir (lundi). 5. Moins de café (46 ?). (les trois premières lignes viennent du document) |
| Notes | 1er janv. 2025, 1:03 | Résolutions 2025 | 1. Arrêter de dire oui à tout. 2. Demander une augmentation. 3. Rappeler Mamie Josette. 4. Courir. |
| Notes | 1er janv. 2024, 2:20 | Résolutions 2024 | 1. Dire non. 2. Rappeler Mamie. 3. Courir. 4. Arrêter de faire des listes de résolutions. |
| Perso | mer. 25 nov. 2026, 2:04 | Brouillon | Texte existant (« Je poursuis d’autres synergies. » Trop lisse…). Date corrigée. |
| Boulot 💼 | lun. 2 nov. 2026, 21:30 | Lettre de motivation (brouillon) | « Madame, Monsieur, passionné par la synergie depuis neuf ans… » · ~~transverse~~ · Envoyer à : Palettes du Nord ? (la boîte de Gaëtan) → NON, Noël serait gênant |
| Boulot 💼 | ven. 13 nov. 2026, 11:02 | Phrases du Président | « On n’est pas là pour être bien, on est là pour être mieux. » · « La synergie, c’est comme le vélo : il faut pédaler ensemble. » · « Ma porte est toujours ouverte » (badge requis) |
| Boulot 💼 | sam. 14 nov. 2026, 10:05 | Réunion du 12/11 · compte rendu | Personne n’a compris. Moi non plus. Prochaine réunion : comprendre la précédente. |
| Notes | jeu. 26 nov. 2026, 9:15 | Dentiste | 14 h 30 · Dr El Yazidi, rue Pasteur. · Annulé ce matin. Reprendre RDV (vraiment). · Fil dentaire : toujours théorique. |
| Notes | lun. 2 nov. 2026, 8:40 | Loyer | Texte existant. |
| Notes | ven. 27 nov. 2026, 18:15 | Playlist afterwork (pour Jojo) | Texte existant (« Pas le même tube deux fois… »). Ancien titre : « À passer à Jojo ». |
| Perso | 11 mars 2019, 23:58 | Ce que Camille aime | Thé vert, pas de café · Pas de roses (« trop facile ») · Les chats > les chiens · Ne JAMAIS dire « t’as l’air fatiguée » après une garde · Elle dort de 9 h à 16 h, ne pas passer l’aspirateur |
| Perso | 6 déc. 2021, 19:20 | Gratin (recette de Maman, dictée au téléphone) | Beaucoup de crème · Ail sur le plat · Ne JAMAIS écouter les conseils de Mamie (dixit Maman) · Four 160°, « jusqu’à ce que ça sente » |
| Notes | 3 mai 2024, 17:44 | Garage (Clio) | Garage Dubrulle · demander Kévin · Embrayage : « ça peut tenir comme ça peut lâcher » |
| Notes | 9 sept. 2025, 20:02 | Numéros utiles | Véto de garde : Clinique des 4 pattes, 18 rue Pasteur · Serrurier : celui du frigo · Police : 17 (on sait jamais) |
| Perso | 9 août 2025, 3:12 | Rêve bizarre | Biscotte était DRH. Elle m’a convoqué. Elle avait raison. |
| Perso | 28 août 2025, 22:30 | Vacances 2026 ?? | Ibiza (Jojo) · Bruges (Camille) · Berck (budget) → Berck, encore |
| Perso | 7 juin 2023, 21:10 | Films à voir (Camille) | Liste de 9 titres de films inventés, 2 rayés |
| Notes 🔒 | 2 mars 2026, 14:05 | Mots de passe (NE PAS LIRE CAMILLE) | Netflux : Biscotte2022 · Mutuelle : oublié en mars (cf. mail) · Nuage+ : pareil que Netflux mais avec un ! (écho de `mail-mutuelle`) |
| Notes | 1er déc. 2024, 18:00 | Idées de business de Jojo (à ne pas encourager) | 1. Food-truck disco (??) 2. Cours de piratage pour seniors 3. Appli pour savoir si ta mère est sur Facebouc |

`note-mamie` (« Pour Mamie ») fusionne dans « Idées cadeaux » et « Discours pour Mamie ». Le rappel du dimanche passe dans Rappels (section 3.10).

La note « Idées de business » prépare l’épilogue (food-truck de Jojo et Bruno) sans en donner le nom ; le « Discours de témoin » de 2024 prépare le « Frérot, j’ai trouvé l’amour » du matin.

### 3.6 Calendrier

Calendriers : **Perso** `#0a84ff` · **Synergex** `#bf5af2` (synchronisé avec le travail) · **Gardes de Camille** `#ff6b81` (partagé par Camille) · **Anniversaires** `#8e8e93` (icône cadeau) · **Jours fériés** `#34c759`.

| Date | Heure | Titre | Calendrier | Lieu, état, note |
|---|---|---|---|---|
| tous les mardis | 9:30 – 10:00 | Point synergie hebdo | Synergex | Tour Synergie, salle Harmonie |
| tous les jeudis | 17:30 – 19:00 | Jeudi Synergy 🚀 | Synergex | Organisateur : Philippe-Henri Vanderbeck · « Vous avez refusé » |
| 2, 3, 9, 10, 16, 17, 23, 26, 27, 30 nov. | 19:30 – 8:00 | Nuit 🌙 | Gardes de Camille | CHU de Valmont, urgences |
| sam. 18 oct. | 14:00 – 18:00 | Salon du train miniature (Gaëtan expose !) | Perso | Salle des fêtes · note de Camille : « Tu viens. » |
| sam. 31 oct. | 20:00 | Halloween chez Jojo | Perso | « Déguisement obligatoire (sa mère aussi) » |
| mar. 3 nov. | 8:30 | Contrôle technique Clio | Perso | « Contre-visite avant le 3 déc. » |
| mer. 11 nov. | journée | Armistice | Jours fériés | — |
| sam. 14 nov. | 11:00 | Brunch chez Maman | Perso | Roubaix |
| mar. 24 nov. | 18:15 | Véto Biscotte (vaccins) | Perso | Clinique des 4 pattes, 18 rue Pasteur |
| jeu. 26 nov. | 14:30 | Dentiste | Perso | rue Pasteur · **Annulé** (titre barré) |
| ven. 27 nov. | 20:00 – 2:00 | Synergie Disco Night | Synergex | Domaine de la Colombière · « Tenue disco obligatoire » (existant) |
| dim. 29 nov. | journée | Anniversaire de Mamie Josette (92 ans) 🎂 | Anniversaires | — |
| dim. 29 nov. | 12:00 | Déjeuner chez Mamie | Perso | Roubaix · alerte 2 h avant · « Le cake penche. Dire artisanal. » |
| mar. 1er déc. | 9:30 | Point synergie hebdo | Synergex | toujours là (personne ne l’a retiré) |
| jeu. 3 déc. | 8:30 | Contre-visite Clio (dernier délai) | Perso | — |
| sam. 5 déc. | journée | Loyer | Perso | existant (corriger l’affichage du mois) |
| ven. 11 déc. | 19:30 | Repas de Noël Synergex 🎄 | Synergex | — |
| sam. 19 déc. | 14:00 | Marché de Noël avec Camille | Perso | — |
| jeu. 24 déc. | 19:00 | Réveillon chez Maman | Perso | Roubaix |
| ven. 25 déc. | journée | Noël | Jours fériés | — |
| ven. 25 déc. | 12:30 | Noël chez les Delattre | Perso | — |
| jeu. 31 déc. | 21:00 | Nouvel An chez Jojo | Perso | « Sa mère sera là » |
| 14 févr. 2027 | 20:00 | Concert Disco Revival (SURPRISE Camille) | Perso | Le Colisée de Valmont · 2 places |
| chaque année | — | Jojo (17 févr.) · Max (14 mars) · Camille (9 mai) · Maman (2 août) · Gaëtan (21 sept.) · Mamie (29 nov.) | Anniversaires | — |

Rien le samedi 28 en dehors de la garde de Camille de la veille (qui finit à 8 h). Le widget d’accueil garde « Déjeuner chez Mamie · Dimanche · 12:00 ».

### 3.7 Santé

**Pas par jour** (jPhone seul, pas de montre depuis mardi) : dim. 22 : 512 · lun. 23 : 3 412 · mar. 24 : 4 108 · mer. 25 : 2 960 · **jeu. 26 : 42** (télétravail, dentiste annulé) · **ven. 27 : 25 240** · sam. 28 : 1 834 (en cours). Moyenne de novembre : 2 316.

**Vendredi 27, par heure** : 7 h 310 · 8 h 620 · 9 h 140 · 10 h 60 · 11 h 90 · 12 h 470 · 13 h 220 · 14 h 80 · 15 h 60 · 16 h 110 · 17 h 240 · 18 h 560 · 19 h 980 · 20 h 4 600 · 21 h 6 200 · 22 h 3 100 (cachés derrière la fontaine à chocolat) · 23 h 7 400. Distance 17,9 km, 3 étages.
**Samedi 28, par heure** : 0 h 1 700 · 1 h 120 · de 2 h à 6 h « — » · 7 h 14. Aucune minute affichée.
Contrôle : 4 600 + 6 200 + 3 100 + 7 400 + 1 700 = **23 000 pas entre 20 h et 0 h 30**, comme le document.

**Tendance** (phrase générée, ton iOS) : « Vous avez fait plus de pas hier que pendant les 10 jours précédents réunis. »

**Sommeil** : lun. → mar. 5 h 41 · mar. → mer. 3 h 58 (2:30 – 6:28, la nuit du brouillon) · mer. → jeu. 6 h 02 · jeu. → ven. 7 h 12 · ven. → sam. « Aucune donnée ».

**Humeur** (P2) : ven. 27 nov. 18:52 « Très désagréable · Travail » (cinq minutes après la lettre) ; lun. 23 nov. 22:10 « Plutôt agréable · Camille, Biscotte ».

**Caféine** : hier 47 gobelets · objectif 46.

**Entraînements** : course à pied, 2 janv. 2026, 9:02, 1,24 km, 11:58, « interrompue ».

**Fiche médicale** (aussi accessible par « Urgence » sur l’écran verrouillé, P2) : Maxime Duroc · né le 14/03/1994 · 1,79 m · 81 kg · groupe A+ · Allergies : poils de chat (légère) · Traitements : aucun · Contacts d’urgence : ❤️ Camille (compagne), Maman 🙏 (mère) · Donneur d’organes : oui · Note : « Si je suis inconscient, appelez Camille, elle est infirmière. Pas Maman. »

### 3.8 Météo

- **Ma position** (Valmont-sur-Deûle) : 9°, Pluie, max. 11° min. 6°. Résumé : « Pluie jusqu’à 13 h, puis averses. Rafales jusqu’à 45 km/h. »
- **Vigilance** : « Vigilance jaune pluie-inondation · Nord · jusqu’à dimanche 6 h · Météo Nord ».
- **Heures** : Maint. 9° pluie · 8 h 9° (8:26 lever du soleil) · 9 h 9° · 10 h 10° · 11 h 10° · 12 h 11° averse · 13 h 11° · 14 h 10° nuage · 15 h 10° · 16 h 9° (16:41 coucher) · 17 h 8° · 18 h 8° pluie · … jusqu’à 7 h dimanche.
- **10 jours** : sam. 6/11 pluie 80 % · dim. 5/10 averse 60 % · lun. 4/9 nuage · mar. 3/8 pluie 70 % · mer. 5/11 nuage · jeu. 4/9 pluie 60 % · ven. 2/7 nuage · sam. 1/6 brouillard · dim. 3/7 pluie · lun. 4/8 nuage.
- **Cartes** : Précipitations « 14 mm au cours des dernières 24 h · 6 mm attendus » · Ressenti 6° « Le vent rend la température plus froide » · Humidité 91 % · Vent 22 km/h, rafales 45 · Visibilité 6 km · Pression 1 004 hPa · UV 0 · Lever et coucher du soleil.
- **Autres villes** : Roubaix 9° pluie · Berck-sur-Mer 10° vent fort · Ibiza 17° ensoleillé.

### 3.9 Réglages

- **En tête** : « Maxime Duroc · Identifiant Nuage+, contenu multimédia et achats », puis bandeau « Stockage Nuage+ saturé · 5 Go sur 5 Go » (efface la pastille).
- **Connexions** : Mode Avion (interrupteur éteint) · Wi-Fi « Non connecté » · Bluetooth « Activé » · Réseau cellulaire « Orangina Mobile » · Partage de connexion « Non ».
- **Wi-Fi** : interrupteur · « Mes réseaux » : Biscotte-5G, Synergex-Guest, Livebox-Maman, Domaine-Colombiere-Events, Mutuelle-Visiteurs (le travail de Jojo) · « Réseaux détectés à la dernière position connue : allée des Magnolias » : la liste du jeu, inchangée · « Autres réseaux » : Commissariat-Invités 🔒.
- **Bluetooth** : jPods de Camille · LA MONTAGNE (l’enceinte de Jojo) · Clio-MediaNav · jMontre de Max. Tous « Non connecté », sans heure.
- **Notifications** : aperçus « Quand déverrouillé » · résumé programmé 8:00 et 18:00 · par appli : Messages, WhatsUp, Gmaille, Facebouc (« Désactivées »), Santé, Rappels, Instagrim (« Résumé programmé »).
- **Concentration** : Sommeil 23:30 – 7:00 · Travail : « Activé automatiquement à la Tour Synergie » · Ne pas déranger, exception : Maman 🙏.
- **Temps d’écran** : moyenne quotidienne 6 h 48 · hier 9 h 12 : Instagrim 2 h 31, WhatsUp 1 h 47, Gmaille 38 min, Facebouc 12 min · prises en main hier 187 · notifications hier 312 (Maman 🙏 : 41). Ni Mapz, ni rien après 0 h 30.
- **Général › Informations** : Nom « jPhone de Max 🕺 » · Version jOS 19.1 · Modèle jPhone 12 · Capacité 64 Go · Disponible 1,3 Go · Vidéos 214 · Photos 4 812 · Applications 61 · Opérateur Orangina Mobile. Les blagues actuelles (« reconditionné, rayé », « on ne juge pas ») disparaissent.
- **Général › Stockage** : barre colorée · Photos 38,1 Go · Messages 9,2 Go (« Grandes pièces jointes : Maman 🙏, 1,9 Go ») · Applications 9,8 Go · Système 7,4 Go · Recommandation « Activer Photos Nuage+ ».
- **Batterie** : 1 % puis la valeur qui monte · « En charge » · Mode économie d’énergie « Activé » · graphique 24 h (100 % vendredi 7 h, 9 % vers minuit, une longue bande à 1 %, la recharge ce matin) sans minute · Santé de la batterie « Capacité maximale 79 % ».
- **Face ID et code** : « Apparence alternative : configurée » · Code : « Modifier le code ». Pas de mention de la date de naissance.
- **Fond d’écran** : aperçu du fond actuel (dunes violettes) et de l’ancien (Biscotte).
- **Lignes simples** (une page générique chacune) : Sons et vibrations (sonnerie « Disco Synergie »), Luminosité, Accessibilité, Confidentialité, Mots de passe (« 23 mots de passe réutilisés »), Mail, Calendrier, Notes, Rappels.

### 3.10 Nouvelles applis

**Wallette (P1).** Cartes empilées :
- Vizza Banque Flandrienne •• 4471 ;
- Badge Synergex « Accès Tour Synergie · **Désactivé le 27 nov. à 18:47** » ;
- Carte Mutuelle Nord-Sourire ;
- Pass tram Valmont Mobilité (3 trajets) ;
- Billet « Concert Disco Revival · Le Colisée de Valmont · 14 févr. 2027 · 2 places » ;
- Billet expiré Trains du Nord « Lille-Flandres → Rang-du-Fliers · 15 juil. 2023 » ;
- P2 : carte de fidélité « Burger Titan · 9/10 tampons » **sans adresse** (elle nourrit la fausse réponse « j’allais au Burger Titan » de la déposition).

Paiements récents : ven. 27 : 20:31 Domaine de la Colombière (bar) 12,00 € · 23:15 idem 6,00 € · 19:46 Épicerie de Luca 3,20 € · 17:42 Livraison Éclair 39,90 € (chemise) · mar. 24 : 18:40 Clinique des 4 pattes 68,00 € · lun. 23 : 7:45 Valmont Mobilité 1,70 € · jeu. 12 nov. : Burger Titan 11,90 €. **Aucun paiement après 0 h 30.**

**Horloge (P1).** Alarmes :
- 6:45 « Boulot » lun. – ven. (activée) ;
- 6:50 « Boulot (vraiment) » lun. – ven. ;
- 6:55 « DERNIÈRE CHANCE » lun. – ven. ;
- 7:30 « Croquettes Biscotte (Camille rentre à 8 h) » sam. et dim. ;
- 10:00 « Partir chez Mamie 🎂 » dimanche seulement.

Horloges : Valmont, Ibiza. Minuteur : dernier « Lasagnes · 40:00 » (réutiliser `TimerSheet`, `screens/tools.tsx:21`).
**Moment vivant (P2)** : l’alarme de 7:30 sonne vraiment (l’heure de fiction avance d’une minute par minute réelle, `game.tsx:210-215`, donc environ 28 minutes après le début) : plein écran « Croquettes Biscotte », boutons « Rappel » et « Arrêter » ; reportée si un appel est en cours.

**Rappels (P1).** Listes :
- **Rappels** : « Anniversaire de Mamie : dimanche ! » (échéance dim. 10:00) · Acheter des fleurs · Rappeler Mamie (vraiment) · Contre-visite Clio avant le 3/12 · Rendre la perceuse à M. Pelletier · Résilier la salle de sport (échu depuis mars 2024).
- **Boulot** : Slides synergie T4 (échu) · Répondre à Nadège (badge).
- **Courses** : partagée avec Camille, la même que la note.

Changer l’appli de la notification de `events.ts:51` : `app: "rappels"`, titre « Rappels ».

**OùT’es (P2).** Personnes : Camille « CHU de Valmont · mis à jour il y a 3 min » ; Maman « Roubaix · Domicile ». Appareils : jPhone de Max « Commissariat central de Valmont · Ce jPhone » ; jPods de Camille « Domaine de la Colombière · vendredi » ; jMontre de Max « Hors ligne · Domicile · mardi ». Objets : Clés « Commissariat central de Valmont · aujourd’hui ». Carte : réutiliser le dessin de Mapz et les coordonnées de `world.ts:315-328`. Jamais Gaëtan, jamais la Clio, jamais une heure de cette nuit.

**Fichiers (P2).** `CV_Maxime_Duroc_2026_FINAL_v3.pdf` (2 nov. 2026) · `Fiche_paie_octobre_2026.pdf` (Synergex, net 1 987,40 €) · `Bail_Residence.pdf` · `Attestation_mutuelle.pdf` · `Billets_Berck_2023.pdf`. Ouverture dans le lecteur de documents papier existant (`DocItem`, face « official »).

**Zik (P2).** Playlists : « Afterwork 🕺 (par Jojo) » · « Sieste 47 cafés » · « 4 VÉRITÉS 😤 » (créée hier à 0:29, trois titres) · Écoutés récemment. Artistes et titres inventés uniquement.

**Bibliothèque d’apps** (`home.tsx:18-27`) à refaire avec les nouvelles catégories : Utilitaires (Horloge, Calculatrice, Fichiers, OùT’es), Finance (Wallette), Productivité (Notes, Rappels, Calendrier, Gmaille), Photo et vidéo (Galerie, Appareil photo), Divertissement (Zik, jeu).

## 4. Modèle de données

Dans `src/shared/types.ts` (tout est optionnel, pour ne rien casser) :

```ts
// PhotoItem et VideoItem (types.ts:158-183)
date?: string;            // ISO local « 2023-07-15T17:20 »
place?: string;           // « Berck-sur-Mer »
cam?: "back" | "front" | "screenshot" | "saved" | "scan" | "pano";
device?: string;          // « jPhone 8 »
exif?: string[];          // lignes prêtes à afficher
file?: string;            // « IMG_4127.HEIC · 2,4 Mo »
fav?: boolean;
people?: string[];        // « camille », « jojo », « biscotte »… jamais « julie » avant l’env. 6
tags?: string[];          // recherche : « plage », « gâteau », « chat »
live?: string[];          // 2 à 4 images pour l’effet Live
burst?: string[];         // images de la rafale
hidden?: boolean;         // album Masquées
deletedDaysLeft?: number; // Supprimées récemment

// NoteItem (types.ts:204-212)
date?: string; locked?: boolean; shared?: string;   // folder et pinned existent déjà

// CalendarItem (types.ts:503-507)
calendars?: { id: string; name: string; color: string; shared?: string }[];
// événements : cal?, end?, allDay?, status?: "declined" | "cancelled", recur?: string, organizer?, alert?

// HealthItem (types.ts:229-234) : garder hours et comment pour compatibilité, ajouter
days?: { date: string; steps: number; km?: number; floors?: number }[];
byHour?: Record<string, { h: string; steps: number | null }[]>;
sleep?: { night: string; total: string | null; span?: string }[];
medical?: { label: string; value: string }[];
workouts?: { date: string; kind: string; detail: string }[];

// WeatherItem (types.ts:509-520)
cities?: { name: string; now: number; sky: string }[];
alert?: string; summary?: string; precip24h?: string;

// Nouveaux kinds
// "library"  : { total, videos, years: Record<number, number>, palettes, memories: Memory[], people, places }
// "wallet"   : { cards, payments }
// "alarms"   : { alarms, clocks, lastTimer }
// "reminders": { lists }
// "settings" : { pages: SettingsPage[] }
```

Tout ce contenu vit dans un nouveau groupe `src/server/scenario/extra/perso.ts` (même forme que `extra/system.ts` : `ITEMS`, `BASE`, `STEPS`) ajouté à `GROUPS` dans `extra/index.ts:7`. Livraison silencieuse au déverrouillage, comme aujourd’hui.

## Plan d’implémentation

Ordre conseillé ; chaque tâche se vérifie par des captures (`scripts/snap.mjs`) aux étapes `home` et `env6`.

1. **Correctifs P0 de la Galerie.** Tuiles Souvenirs, Albums, Mois et Années (`object-fit`, titre en surimpression), sélecteur Années / Mois / Tous, titre du diaporama, Favoris réellement alimentés.
   Fichiers : `src/client/apps/sysapps.css`, `src/client/apps/galerie.tsx`, `src/client/ui/viewer.tsx`.
2. **Correctifs P0 de chronologie.** Retirer « 1:20 » du Wi-Fi et de la Batterie, « 1:36 » du sommeil et « 1:30 » du rythme cardiaque ; corriger les pas (23 000 entre 20 h et 0 h 30, 42 le jeudi).
   Fichiers : `src/server/scenario/content.ts` (l. 501-510), `src/client/apps/reglages.tsx`, `src/client/apps/sante.tsx`. Prévenir l’agent Mapz (note GPS `content.ts:519`).
3. **Correctifs P0 restants.** Mois du calendrier (`calendrier.tsx:67`), pastille Réglages (`home.tsx:49` + ligne « Stockage Nuage+ saturé » dans `reglages.tsx`), suppression des « ‹ Accueil » (`calendrier.tsx:31`, `meteo.tsx:36`).
4. **Sobriété de l’interface.** Remplacer toutes les phrases de narrateur listées en 2.1, 2.2, 2.3, 2.4, 2.6 et 2.7 par les libellés iOS ; reporter l’humour dans le contenu.
   Fichiers : `galerie.tsx`, `viewer.tsx`, `notes.tsx`, `calendrier.tsx`, `sante.tsx`, `meteo.tsx`, `reglages.tsx`, `home.tsx`, `src/server/scenario/extra/system.ts` (citation météo).
5. **Modèle de données et groupe `perso`.** Champs optionnels de la section 4, nouveau fichier `extra/perso.ts`, branchement dans `extra/index.ts`, déplacement du contenu codé en dur côté client (Réglages, Santé, lieux de la Galerie, semaine du calendrier, météo de secours).
   Fichiers : `src/shared/types.ts`, `src/server/scenario/extra/perso.ts` (nouveau), `src/server/scenario/extra/index.ts`, `src/server/scenario/extra/system.ts`, `src/server/projection.ts` (vérifier que les nouveaux kinds passent).
6. **Médias `mem-*`** (agent médias). Lot P1 de la section 3.2, puis lot P2 ; retirer les légendes incrustées de `mamie.html` et `mariage.html` ; ajouter `/usr/bin/google-chrome` à `render.mjs:13`.
   Fichiers : `media/src/images/*.html`, `media/out/*.webp`, `media/src/video/` pour les vidéos.
7. **Galerie v2.** Dates absolues, métadonnées tirées des données, ouverture en bas, vignettes Nuage+, Souvenirs serveur avec effet Ken Burns, fondu et musique, Personnes, Lieux, types de médias, Masquées et Supprimées déverrouillées par le code, feuille de partage, onglet synchronisé avec l’URL, widget Photos tournant.
   Fichiers : `galerie.tsx`, `sysapps.css`, `viewer.tsx`, `src/client/screens/home.tsx`, `extra/perso.ts`.
8. **Notes v2.** Écran Dossiers, liste iOS par périodes, épinglées, cases à cocher, note verrouillée, 24 notes datées.
   Fichiers : `notes.tsx`, `src/app/globals.css` (l. 481-482, `.note-grid` et `.note-card` à remplacer), `extra/system.ts` (notes existantes) ou `extra/perso.ts`.
9. **Calendrier v2.** Vue mois, jours cliquables, fiche d’événement, 5 calendriers, contenu de la section 3.6.
   Fichiers : `calendrier.tsx`, `sysapps.css`, `extra/system.ts` ou `extra/perso.ts`, `home.tsx` (widget).
10. **Santé v2.** Résumé, graphiques jour / semaine, sommeil, fiche médicale, entraînements.
    Fichiers : `sante.tsx`, `sysapps.css`, `content.ts` (`health`) ou `extra/perso.ts`.
11. **Météo v2.** Colonne « Maint. », 24 heures, 10 jours avec barres, vigilance, précipitations, villes.
    Fichiers : `meteo.tsx`, `sysapps.css`, `extra/system.ts`.
12. **Réglages v2.** Composant `SettingsPage` piloté par des données, pages de la section 3.9 ; barre d’état en « 4G ».
    Fichiers : `reglages.tsx`, `sysapps.css`, `extra/perso.ts`, `src/client/ui/common.tsx` (l. 26-27, à coordonner avec l’agent système).
13. **Nouvelles applis P1 : Wallette, Horloge, Rappels.** Nouveaux `AppId`, icônes, routes, place sur l’accueil (page 2 ou dossier), Bibliothèque d’apps, notification du rappel de Mamie.
    Fichiers : `src/shared/types.ts` (l. 12-27), `src/client/ui/icons.tsx` (`APP_NAMES` l. 79-95, `AppIcon`), `src/client/GameRoot.tsx` (`PhoneRouter`, l. 327-367), `src/client/screens/home.tsx` (pages, `computeBadges` l. 34-56, `LIBRARY`), `src/client/apps/wallette.tsx`, `horloge.tsx`, `rappels.tsx` (nouveaux), `src/server/scenario/events.ts` (l. 51), `extra/perso.ts`.
14. **P2.** OùT’es, Fichiers, Zik, Appareil photo relié à la Galerie (`screens/lock.tsx:264-327`), alarme de 7:30 qui sonne, notification « Nouveau souvenir », Live Photos et rafale, vidéos souvenirs.
15. **Vérifications.** `npx tsc --noEmit`, `npm run build && npm run leak-check`, lint anti-divulgâchage de la section 0.2 sur `extra/perso.ts`, captures `snap.mjs` aux étapes `home` et `env6`, parcours complet `npm run e2e`.
