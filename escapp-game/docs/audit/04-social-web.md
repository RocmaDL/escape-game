# Audit 04 — Applis sociales et web : Instagrim, Facebouc, Navigateur, Mapz

Statut : audit en lecture seule · 1ᵉʳ décembre 2026 · branche `feat/immersion`

**Méthode.** Lecture du client (`src/client/apps/instagrim.*`, `facebouc.*`, `navigateur.tsx`, `mapz.tsx`, `social-ui.tsx`) et du scénario (`src/server/scenario/content.ts`, `world.ts`, `events.ts`, `extra/social.ts`, recherche dans `src/server/engine.ts`). Deux parties réelles sur http://localhost:3210 (l’une juste déverrouillée, l’autre avancée jusqu’à l’enveloppe 4), 30 captures 390 × 844 @2x, appels directs aux actions `search` et `profile` du moteur, mesures dans le DOM. Les captures et scripts restent hors dépôt, dans le dossier de travail de l’audit.

**Légende.** **P0** : casse l’illusion d’un vrai téléphone, ou bug. **P1** : manque fort de profondeur ou de réalisme. **P2** : finition.
Tout contenu proposé ici est une **[Proposition]**, à aligner sur `docs/BIBLE-TELEPHONE.md` (écrit en parallèle) et sur le document de conception, qui fait foi.

---

## 1. Les constats qui comptent le plus

1. **P0 · Le GPS donne l’heure de départ (0:30) : l’énigme de l’enveloppe 2 se résout sans la story.** `content.ts:519`, affiché par `mapz.tsx:604`.
2. **P0 · Navigateur : un article s’ouvre au milieu de la page.** Le conteneur `.scroll` est réutilisé entre la liste et l’article : mesuré, titre à −785 px après un défilement de la liste. `navigateur.tsx:49`.
3. **P0 · Navigateur : la recherche répond « Aucun résultat » à des requêtes de son propre historique**, puis « Cherchetout vous suggère : « Facebouc » » juste après qu’on a cherché « Facebouc ». `navigateur.tsx:69`, `engine.ts:470-516`.
4. **P0 · Instagrim : des comptes visibles dans le fil sont introuvables** (« biscotte », « chats » → aucun résultat). La recherche ne connaît que les 9 comptes de `world.ts:251-302`.
5. **P0 · Max habite « Les Magnolias » et est membre du groupe de voisins du PDG** : le téléphone fait de Max un voisin de la victime. `social.ts:25-32`, `facebouc.tsx:41-59`, `world.ts:17,32`, `extra/system.ts:35`.
6. **P0 · Horodatages du futur.** Le post de Gérard est daté 8:12 et ses commentaires vont jusqu’à 9:10, alors que la barre d’état démarre à 7:02 (`engine.ts:53-58`). Kelly publie le selfie en tablier « il y a 13 h », soit vers 18 h, deux heures avant la prise de la photo (20:05).
7. **P0 · Deux collisions avec des classes CSS globales** : les vignettes de stories Facebouc portent un disque sombre de 110 px (`.ring`, `globals.css:304`). L’icône Messages d’Instagrim devient un carré rouge (`.badge`, `globals.css:132`).
8. **P1 · Tous les avatars sont des initiales sur fond de couleur**, Max compris (« L » pour `le_maxou`). Aucun vrai réseau social ne ressemble à ça.
9. **P1 · Le téléphone n’a pas de passé social** : Max a 1 publication sur Instagrim, 0 sur Facebouc. La barre de stories compte 2 comptes. Aucune publicité, aucune publication suggérée.
10. **P1 · Le Navigateur n’a rien d’un Safari.** Pas de favoris, pas de vrais onglets (les 10 articles livrés sont listés comme « onglets ouverts », le document en prévoit un seul), un historique sans dates. Chercher un mot ouvre aussi un onglet chez tous les joueurs.
11. **P1 · Mapz n’a ni domicile, ni vrais récents, ni avis.** Chercher « maison » renvoie la maison du PDG. Les mots « radar » et « carrefour » mènent droit au Burger Titan, sans passer par l’article de Maman.
12. **P1 · Les images et « vidéos » sociales sont des illustrations plates et des images fixes** (reels sans mouvement, faux bouton lecture sur Facebouc). Le joueur ne croit pas à des photos prises au téléphone.
13. **P0 (hors périmètre, mais il contredit la défense) · Le téléphone situe Max allée des Magnolias à 1:20**, avant le décès (1 h 30), alors que tout le dossier plaide une arrivée à 1 h 35. `content.ts:510`, `reglages.tsx:56` (« Dernier arrêt 1:20 (1 %) »). Détail au §8.1.

---

## 2. Inventaire chiffré (mesuré en partie réelle)

### Instagrim

| Élément | Valeur mesurée | Commentaire |
|---|---|---|
| Comptes servis par le serveur | 9 (`world.ts:251-302`), dont 2 verrouillés (`labestia`, `enzo.vanderbeck`) | |
| Comptes vus dans le fil mais introuvables | 4 : `valmont.memes`, `comptables.en.detresse`, `chats.qui.jugent`, `biscotte.lechat` | profil « synthétisé » côté client (`instagrim.tsx:806-821`) |
| Comptes cités sans contenu | 3 : `mamie.josette`, `marzetti_officiel`, `chicharoyale.valmont` | affichés « privés » |
| Publications du fil | 12 (9 publications, 3 reels) | 16 commentaires au total |
| Publications de profils | 16 (Kelly 1, Steven 1, Synergex 1, Famiglia 2, Burger 1, Jojo 1, Max 1, labestia 3, Enzo 5) | |
| Profil de Max | 1 publication, 143 abonnés, 211 abonnements (2 visibles) | |
| Stories au déverrouillage | 4 stories, 5 images, **2 comptes** (Kelly, Steven) ; +1 à l’env. 3 | plus 1 story dans le profil d’Enzo |
| Stories « À la une » | 20 diapositives texte + émoji sur 7 comptes (`instagrim.tsx:97-132`) | aucune photo |
| Messages privés | 4 fils, 9 messages, 3 notes ; « Demandes (1) » non cliquable | constantes client (`instagrim.tsx:1111-1116`) |
| Activité | 9 entrées figées + 1 ligne de demandes | ne bouge jamais pendant la partie |
| Publicités / publications suggérées | 0 / 0 | |
| Bannières Instagrim pendant la partie | 0 (la seule story livrée en cours de jeu, `story-couloir`, a `notify: false`, `content.ts:330`) | |

### Facebouc

| Élément | Valeur mesurée |
|---|---|
| Publications au déverrouillage | 22 : 15 texte seul, 3 « diapositive émoji », 4 avec image |
| Publications livrées en cours de partie | 3 (`fb-brigitte-priere` env. 2, `fb-gerard` env. 3, `fb-brigitte-cierges` env. 5) + 9 commentaires à l’env. 3 |
| Commentaires | 31 au départ (9 sans heure), 49 à l’env. 4 (14 sans heure) |
| Auteurs distincts | 15 (16 avec Gérard) |
| Groupes | 3 ; stories : 5 (texte + émoji, constantes client) ; profils détaillés : 3 |
| Amis | 2 invitations, 3 suggestions ; Marketplace : 8 annonces en émojis |
| Notifications | 6 figées + une par publication livrée après le déverrouillage |
| Messagerie, recherche | aucune : un toast (`facebouc.tsx:149-150`) |
| Publicités, souvenirs | 0 (le souvenir « il y a 9 ans » n’existe qu’en toast, `facebouc.tsx:804`) |

### Navigateur

| Élément | Valeur mesurée |
|---|---|
| Articles dans le scénario | 17 (8 dans `content.ts`, 9 dans `extra/social.ts`) |
| Articles livrés au déverrouillage | 10, **tous listés comme « onglets ouverts »** |
| Articles toujours trouvables | 10 (`world.ts:331`) + tout article déjà livré |
| Historique | 10 recherches sans date (`navigateur.tsx:13-24`) ; 2 sans aucun résultat, 1 hors sujet |
| Favoris, navigation privée, liste de lecture | 0 |
| Page de résultats | titres seuls, 6 au plus, aucun extrait |

### Mapz

| Élément | Valeur mesurée |
|---|---|
| Lieux cherchables | 12 (`world.ts:315-328`) ; 8 points dessinés + « Commissariat (vous) » |
| Favoris | Position, Travail ; **Domicile vide** (`mapz.tsx:165`) |
| Récents | 3 (`mapz.tsx:167-184`) |
| Trajets | 1 (la nuit) |
| Avis, photos de lieux | 0, 0 ; horaires pour 8 lieux |

---

## 3. Verrous d’énigmes : ce qu’on peut ajouter sans rien court-circuiter

| Énigme | Où c’est verrouillé aujourd’hui | Ce qui est sûr d’ajouter | Ce qu’il ne faut jamais écrire |
|---|---|---|---|
| Env. 2 (`0135`) | L’heure de départ ne doit venir que de la story `story-depart` (0:30), la durée du GPS (1 h 05) | Des stories de Kelly à d’autres heures, l’historique des trajets des jours précédents | Une heure de départ ou d’arrivée dans Mapz ou Réglages ; une recherche ou un post daté entre 0:25 et 1:40 qui parle du départ de Max ou de sa position |
| Env. 3 (`GZ-777-LB`) | Plaque lisible seulement dans `story-parking` | Des posts de SUV jaunes sans plaque (rodéos, Famiglia) | Une autre photo où la plaque se lit |
| Vidéo (`DINGDONGCAM-14`) | Marque : `fb-gerard` (env. 3) et `art-dingdong` (toujours trouvable) ; numéro : Wi-Fi des Réglages | Des voisins qui parlent de « la caméra de Gérard » | « n° 14 » à côté de « Gérard » ou de « DingDong ». **À retirer** : `facebouc.tsx:53` (« Admin · n° 14 ») |
| Env. 4 (`ENZO VANDERBECK`) | `labestia` exige `videoHacked` (`world.ts:280`), `enzo.vanderbeck` exige `labestiaSeen` ou l’env. 4 (`engine.ts:463-468`). Le pseudo n’apparaît que dans la vidéo de la caméra (`media/src/video/vid-cam/scene.js:100`) | Des comptes de marque Marzetti ou Chicha Royale **verrouillés par `labestiaSeen`** | Le prénom « Enzo », « @labestia », « La Bestia » ou « fils du PDG » dans tout contenu livré avant la vidéo (articles, Valmontpédia, avis Mapz, publicités) |
| Env. 5 (`212 boulevard Foch`) | La demande n’arrive qu’après l’env. 4 ; l’adresse sort du serveur à la recherche Mapz « burger » | La fiche Mapz du Burger Titan avec photos et avis | Un lien direct radar ↔ Burger Titan avant l’article de Maman. **À retirer** : les mots-clés `radar` et `carrefour` (`world.ts:316`) |
| Env. 6 (`GAËTAN`) | Photo nette du radar ; foulard léopard (story de 21:31 et photo du mariage à l’env. 6) | Gaëtan et ses trains, Gaëtan « la Tisane » | Julie en foulard léopard, « Julie M. » (atelier lâcher-prise) avant l’env. 6 ; Gaëtan après 0:30 avant l’env. 3 |

**Règles pour les implémenteurs.**
- Tout nouveau contenu passe par le serveur (`extra/social.ts` ou un nouveau `extra/web.ts`) et n’est livré que par le moteur. Les constantes client (historique, favoris, messages privés, annonces) ne doivent contenir aucun des mots ci-dessus.
- Ajouter à `scripts/leak-check.mjs:5` : `"labestia"`, `"Enzo"`, `"léopard"`, `"Julie M."`. Vérifié : aucune de ces chaînes n’est aujourd’hui dans `src/client`, `src/shared` ou `src/app`.
- Pas de « Vouliez-vous dire… » dans la recherche du Navigateur : une correction orthographique trahit une réponse.

---

## 4. Points transverses

### 4.1 [P1] Avatars en initiales partout
`instagrim.tsx:143-153`, `facebouc.tsx:133-138`, `social-ui.tsx:76-81`.
- **Constat.** Chaque compte est un rond de couleur avec une lettre. Max est « L » (`le_maxou`) sur Instagrim et « MD » sur Facebouc. Les marques (Synergex, Famiglia, Burger Titan) n’ont pas de logo.
- **Proposition.** Ajouter un champ `avatar?: string` (identifiant média) à `InstaProfile`, aux auteurs Facebouc et aux comptes du fil. Le servir par `allowedMedia` (`engine.ts:893-912`) : une liste blanche d’avatars publics, toujours autorisés, sauf ceux de `labestia` et d’Enzo, servis seulement quand le profil a été vu. Garder les initiales comme repli seulement (vrai comportement de Facebook : silhouette grise, pas d’initiales).
- **Avatars à produire (≈ 30).** Personnes : Max, Kelly, Steven, Jojo, Camille, Brigitte, Josette, Gérard, Monique, Paulette, Jean-Marc, Sylvie Carpentier, Enzo (verrouillé). Animaux : Biscotte, le chat de `chats.qui.jugent`. Logos parodiques : Synergex (S en ruban bleu), La Famiglia (chef moustachu qui tient une olive, décrit dans le document), Burger Titan (burger géant), Valmont Memes (nuage qui pleut), Comptables en détresse (calculatrice qui pleure), Au Levain, Valmont Mobilité, La Voix de Valmont (V rouge), Marzetti (verrouillé). Format carré 160 px, recadré au centre comme une vraie photo de profil.

### 4.2 [P0] Horodatages incohérents ou du futur
`content.ts:338` (`fb-gerard` à « 8:12 »), `social.ts:221-232` (commentaires de 8:31 à 9:10), `social.ts:246` (« Il y a 13 h »), `content.ts:444` (selfie à 20:05), `engine.ts:53-58` (horloge qui part de 7:02).
- **Constat.** Les dates sont des chaînes libres qui mélangent trois formats (« Hier 6:40 », « Mar. 7:48 », « Il y a 2 sem. »). Les posts livrés en cours de partie reçoivent l’heure brute (« 7:02 ») là où Facebouc écrirait « 2 min ». Le fil Facebouc trie par heure de livraison (`facebouc.tsx:114`) : toutes les publications de base arrivent au même instant, l’ordre affiché est donc celui du fichier (mesuré : « Hier », « Hier », « Il y a 3 sem. », « Il y a 1 sem. », « Hier 6:40 »…).
- **Proposition.**
  1. Remplacer `at` par `when` : une date fictive absolue (`"2026-11-27T20:05"`), ou `""` pour « au moment de la livraison » (déjà rempli par `projection.ts:54`, à convertir en date fictive).
  2. Un formateur par appli dans `social-ui.tsx`. Instagrim : « 12 min », « 3 h », « il y a 13 heures », « 3 jours », « 22 novembre ». Facebouc : « À l’instant », « 12 min », « 3 h », « Hier, à 06:40 », « Mardi, à 07:48 », « 22 novembre à 11:30 ».
  3. Trier Facebouc par `when` décroissant, puis glisser au plus deux publications anciennes « populaires » sous l’étiquette « Publication populaire ». Le fil est algorithmique, mais il reste lisible.
  4. `fb-gerard` : `when: ""` (livré à l’env. 3, donc « 3 min ») et ses commentaires en relatif (« 2 min », « 1 min »). Le texte du document reste tel quel. Le « 8 h 12 » du document est incompatible avec une horloge qui part de 7:02 : écart à signaler à Rocma.
  5. `ig-kelly-tablier` : passer à `2026-11-27T21:02` (« il y a 10 heures »).

### 4.3 [P1] Images et vidéos des applis sociales
- **Constat.** Toutes les images du fil sont des illustrations plates (`media/src/images/*.html` rendus en webp) : personnages façon dessin animé, SUV dessiné comme une berline jaune (`labestia`). Les 3 reels d’Instagrim sont une image fixe avec un zoom lent (`instagrim.tsx:753`). Les « vidéos » Facebouc sont une image avec un ▶ et une barre de progression factice (`facebouc.tsx:276-281`). Les stories Facebouc et les « À la une » sont des aplats de couleur avec un émoji.
- **Proposition (à coordonner avec l’audit médias).**
  - Une publication Instagrim doit ressembler à une photo de téléphone : cadrage 4:5, léger grain, flash dur la nuit, flou de bougé sur la piste de danse, horizon un peu penché, reflets de boule disco, néons qui bavent. Les stories : 9:16, texte posé en autocollant, pas en légende.
  - Remplacer les diapositives « émoji sur aplat » des mèmes par de vrais formats de mème : capture de tweet parodique, photo + texte blanc à contour noir, captures d’écran de tableur pour `comptables.en.detresse`.
  - Reels : boucles de 4 à 8 s (2 ou 3 images avec un mouvement, un sous-titre qui s’écrit, un son nommé). Côté client, à défaut de MP4, une séquence d’images en fondu enchaîné avec des sous-titres minutés, comme les cinématiques existantes.
  - Liste d’images nouvelles : voir §5.3, §6.3 et §8.

### 4.4 [P0] Classes CSS globales qui écrasent les applis
- `globals.css:304` `.ring { width: 110px; height: 110px; background: var(--bg2) … }` (écran d’appel) s’applique à `.fb-story .ring` (`facebouc.css:47`) : un gros disque sombre couvre chaque vignette de story (capture faite).
- `globals.css:132` `.badge { position: absolute; background: var(--bad) … }` s’applique au bouton `.ig-ib.badge` (`instagrim.tsx:375`) : le bouton Messages devient un carré rouge.
- **Proposition.** Renommer en `fb-story-ring` et `ig-ib has-badge` (ou préfixer les classes globales `call-ring`, `app-badge`). Lancer une recherche de toutes les classes courtes communes (`.ring`, `.badge`, `.dot`, `.empty`, `.group`, `.cell`) entre `globals.css` et les CSS d’applis.

### 4.5 [P2] Marques réelles dans le texte
« LinkedIn » apparaît 14 fois (`content.ts` ×4, `social.ts` ×4, `world.ts` ×2, `instagrim.tsx` ×2, `extra/messaging.ts` ×1, `messages.tsx` ×1), « Livebox » et « FreeWifi » dans la liste Wi-Fi (`content.ts:512-513`) et dans un appel de Jojo (`calls.ts:248`), « mcdo » en mot-clé Mapz (`world.ts:316`), « Pokémon » dans la lettre de licenciement (`content.ts:166`). Proposition : « LinkedOut », « Box-Vanderbeck », « ValmontWifi_Gratuit », retirer « mcdo », « cartes à collectionner ».

---

## 5. Instagrim

### 5.1 Bugs et ruptures

**[P0] Recherche : des comptes visibles sont introuvables** — `engine.ts:487-492`, `world.ts:251-302`, `instagrim.tsx:806-821`
- Constat mesuré : « biscotte », « chats », « mamie », « camille » ne renvoient rien, alors que `biscotte.lechat` et `chats.qui.jugent` sont dans le fil et les suggestions. Leurs profils renvoient « Ce compte n’existe pas » ; le client en fabrique un avec une bio générique (« Le meilleur du pire, tous les jours. DM pour les crédits 📩 ») identique pour les comptes de mèmes.
- Proposition : déclarer dans `PROFILES` tous les comptes du fil (bios en §5.3). Réserver le repli à un vrai « Utilisateur introuvable » : « Désolé, cette page n’est pas disponible. Le lien que vous avez suivi est peut-être rompu, ou la page a été supprimée. »

**[P1] Une story de 21:31 apparaît soudain à l’env. 3** — `content.ts:330` et `224`, `events.ts:65-67`
- Constat : `story-couloir` (Steven, « Hier 21:31 ») surgit dans la barre de stories après l’env. 3. Un joueur qui a regardé les stories de Steven au départ voit une story « ancienne » apparaître.
- Proposition : la présenter comme une story **Amis proches** (anneau vert, étiquette « Amis proches »). À l’env. 3, livrer aussi une notification Instagrim : « steven.stagiaire vous a ajouté(e) à sa liste Amis proches. » Champ `closeFriends?: true` sur `StoryItem`, anneau vert dans `instagrim.css`.

**[P2] « 1 publications »** — `instagrim.tsx:928` : accorder (« 1 publication »).

**[P2] Le bouton « Suivre » fait 66 px de haut, « Message » 34 px** (mesuré, profils d’autres comptes) — `instagrim.css:229-230` : `align-items: center` et `height: 34px` sur `.ig-prof-btns .ig-btn`.

**[P2] « Aimé par le_maxou » sans cœur rempli** — `social.ts:317`, `instagrim.tsx:300` : si `likedBy === ME`, cœur rouge et « Aimé par vous et 95 autres personnes ».

**[P2] Heure des stories** — `instagrim.tsx:577` : « Hier 19:05 » ; Instagrim écrit « 12 h ». Utiliser le formateur du §4.2.

### 5.2 Manques de profondeur

**[P1] Le profil de Max est vide** — `world.ts:298-301`
- 1 publication pour 143 abonnés. Proposition : 12 publications sur 10 ans, servies par le profil `le_maxou` (images à produire, §5.3).

**[P1] La barre de stories compte deux comptes** — `instagrim.tsx:379-393`
- Une vraie barre en a 10 à 20. Kelly « poste des stories toute la soirée » (document) mais n’a que 3 stories. Proposition : 8 comptes, une vingtaine d’images, autocollants (sondage, mention, lieu, musique), et une story de Max (« Votre story », vue par 38 personnes).

**[P1] Pas de publicités ni de publications suggérées** — `instagrim.tsx:394-404`
- Après 9 publications : « Vous êtes à jour ». Proposition : une publication « Sponsorisé » toutes les 4 publications (avec bouton « En savoir plus »), puis, après « Vous êtes à jour », une section « Publications suggérées » de 10 à 15 comptes inconnus.

**[P1] L’activité, les messages privés et les suggestions ne bougent jamais** — `instagrim.tsx:134-139`, `1071-1116`
- Proposition : dériver l’activité des éléments livrés (nouvelle story, identification, ajout aux Amis proches). Rendre « Demandes (1) » cliquable : `mamie.josette` (« Bonjour Maxime c’est Mamie. Est-ce que tu me reçois. Bisous. Mamie »). Ajouter un fil `camille.dlt`.

**[P1] Aucune bannière Instagrim pendant la partie**
- Le moteur sait déjà en faire : `engine.ts:159-161` affiche « Instagrim · X a publié une story ». Il suffit de livrer des stories sans `notify: false` (§5.3).

**[P2] « Créer » montre 9 cases grises** — `instagrim.tsx:1178` : afficher les photos de la Galerie déjà livrées (aucun risque de fuite).

**[P2] Highlights en émojis** — `instagrim.tsx:97-132` : une image de couverture par highlight (photo recadrée en rond).

### 5.3 Contenu prêt à intégrer

**Bios des comptes à déclarer dans `PROFILES`**
- `valmont.memes` · « Valmont Memes » · « Le seul compte de Valmont qui ne parle pas de la pluie. (Si.) 📩 DM pour vos mèmes » · 18 400 abonnés.
- `chats.qui.jugent` · « Chats Qui Jugent » · « Ils savent. Ils jugent. Ils ne disent rien. 🐈 » · 412 000 abonnés.
- `comptables.en.detresse` · « Comptables en détresse » · « #REF! depuis 2017. Taguez votre collègue de la compta. » · 96 300 abonnés.
- `biscotte.lechat` · « Biscotte 🐈 » · « Chatte. Méprisante. Compte géré par mon humaine (infirmière, donc rarement là). » · 297 abonnés.
- `camille.dlt` · « Camille » · « Infirmière de nuit 🌙 · Maman de Biscotte · Ne m’envoyez pas de vocaux, j’en envoie assez. » · compte privé, Max abonné, donc visible.
- `gaetan.ho_valmont` · « Gaëtan — Rail miniature HO » · « Contrôleur de gestion le jour, chef de gare le soir. 🚂 Tisane obligatoire. » · 64 abonnés. **[Proposition]** : après l’env. 5, le profil devient « Utilisateur introuvable » (Gaëtan a désactivé son compte), en écho au message de Camille de l’env. 5.
- `mamie.josette` · privé, 3 abonnés, « Bonjour ».
- `lavoixdevalmont` · « La Voix de Valmont » · « L’info de Valmont-sur-Deûle depuis 1946. Il pleut, on vous le dit. » · compte certifié.
- `marzetti_officiel` et `chicharoyale.valmont` : verrouillés par `labestiaSeen`. Marzetti : « Marzetti. Pour ceux qui ne s’arrêtent pas. » Chicha Royale : « FERMÉ DÉFINITIVEMENT. Merci à notre clientèle royale. 👑💨 », 3 publications (sans prénom dans les légendes).

**Grille de Max (`le_maxou`), de la plus ancienne à la plus récente** (images à produire, style photo de téléphone)
1. Il y a 10 ans · `max-gala` · « Gala de fin d’année, école de commerce. On avait dit « juste un verre ». 🥂 » · commentaire `jojo_h4ck` : « frérot t’as dansé sur la table 😂 ».
2. Il y a 9 ans · `max-badge` · « Premier jour chez @synergex_officiel 💼 Badge ✅ Bureau ✅ Comprendre mon poste ⏳ » · `jojo_h4ck` : « tu vas t’ennuyer frérot ».
3. Il y a 6 ans · `max-clio` · « Elle a 150 000 km, elle tousse, elle est à moi. Bienvenue la Clio 🚗 ».
4. Il y a 5 ans · `max-lan-jojo` · « Soirée « réseau » chez Jojo. Il a « optimisé » la box de sa mère. Trois jours sans internet. 🤙 @jojo_h4ck ».
5. Il y a 4 ans · `max-digue` · « Digue de Malo, 14 °C. Elle a dit que c’était « vivifiant ». ❤️ » · `camille.dlt` : « C’ÉTAIT vivifiant ».
6. Il y a 3 ans · `max-biscotte-arrivee` · « Camille a ramené un chat. Elle s’appelle Biscotte. Elle m’a déjà classé 4ᵉ dans l’appartement, derrière le radiateur. ».
7. Il y a 2 ans · `max-rami` (photo `mamie` recadrée) · « Mamie Josette, imbattable au rami. Elle triche. On le sait. Elle sait qu’on sait. 🃏 ».
8. Il y a 1 an · `max-gobelets` · « Record personnel : 47. La machine du 4ᵉ a posé un arrêt maladie. ☕ » · `kelly.compta` : « 😂😂 la compta a vu la facture ».
9. Il y a 8 mois · `max-trains` · « Dimanche chez Gaëtan : trois heures de trains miniatures. J’ai appris le mot « caténaire ». Je ne m’en remettrai pas. 🚂 » (sans Julie).
10. Il y a 3 mois · `max-jeudi-synergy` · « Jeudi Synergy : on fait un cercle et on dit un mot qui nous définit. J’ai dit « café ». On m’a demandé de développer. ».
11. Il y a 2 semaines · `biscotte-1` (existe) · « Le chat de ma copine me méprise ».
12. Hier · story seulement (pas de publication) : 20:06, `selfie-tablier` recadré, autocollant « 📍 Domaine de la Colombière », texte « On s’incruste 🕺 », « Vue par 38 personnes ».

**Grille de Kelly (`kelly.compta`, 9 publications)** : « Djerba 2023 🌴 (la compta, c’est aussi l’art de l’évasion) », « Bilan bouclé = apéro 🥂😂 », « Mon chat s’appelle Excel. Il plante aussi. », « Perruque pour vendredi ✅ 💅 », « Anniv de Steven : il a soufflé ses bougies en disant « synergie » 😂😂 », plus le tablier, plus trois mèmes de compta repostés.

**Stories (tous livrées au déverrouillage sauf mention, aucune avant 0:31 qui montre Max partir)**
- `kelly.compta` (dans l’ordre) : 20:02 « Perruque ✅ Paillettes ✅ Dignité ❌ » · 20:48 « 🎤 le discours du Président (son coupé, merci la compta) » · 22:16 « Boney M pour la 3ᵉ fois. Quelqu’un arrête le DJ 😂 » · 23:37 « Steven a perdu une chaussure dans la fontaine à chocolat » · **0:28 parking** · **0:30 départ** (existants, inchangés) · 6:58 « Pas dormi. Café. 🫠 ».
- `steven.stagiaire` : 20:45 « En direct du discours 🎤 #leadership » · 21:31 couloir (Amis proches, env. 3) · 21:58 buffet (existant) · 23:10 « Networking sur le dancefloor 🚀 (j’ai distribué 14 cartes de visite) ».
- `jojo_h4ck` : 23:58 photo floue d’une grande silhouette blonde de dos, « ELLE 😍😍 » · 6:40 assiette de lasagnes, « Petit-déj. C’est ça l’amour frérot. ».
- `lafamiglia.corleoni` : 21:00 « Service en cours 🍝 #SynergieDiscoNight ».
- `synergex_officiel` : 20:30 « Le Président prend la parole 🎤 » · env. 1 + 200 s : carré noir, « 🕊️ Synergex est en deuil. Les Jeudis Synergy sont maintenus. » (bannière).
- `valmont.memes` : autocollant sondage « Il pleut aujourd’hui ? OUI · OUI » (92 % / 8 %).
- `burgertitan.valmont` : **env. 4 + 50 s seulement** : « Nuit agitée au carrefour 🚦 Le menu du témoin est offert. On ne juge pas, on sert. » (pas d’adresse, pas de radar).
- Story de Max : voir grille, point 12.

**Publicités (« Sponsorisé », livrées au déverrouillage)**
- `wizh.shop` : « Votre lampe chat vous manque ? Commandez la deuxième 🐈💡 −87 % » · bouton « Acheter ».
- `paillettes.and.co` : « Soirée disco ratée ? Votre chemise, elle, peut encore briller ✨ Livraison en 2 h. » · « En savoir plus ».
- `avocat.express.valmont` : « Garde à vue ? Un avocat en 3 minutes ⚖️ (hors week-end, hors jours fériés, hors garde à vue). » · « Prendre rendez-vous ».
- `synergex_officiel` : « On recrute ! Chargé(e) de synergie transverse junior, CDI, prise de poste immédiate. » · « Postuler ».
- `nord.sourire` : « Vos lunettes vous attendent depuis mars 👓 » (écho au mail de la mutuelle).

**Publications suggérées (inconnus, après « Vous êtes à jour »)**
- `nordiste.et.fier` : « Le Nord : 280 jours de pluie, 365 jours de frites. » · 3 412 J’aime · commentaire « Et les 85 autres jours ? » / réponse « Des frites aussi ».
- `valmont.vintage` : photo sépia de la place de la République, « 1974. Il pleuvait déjà. »
- `velo.valmont` : « Piste cyclable inaugurée hier. Une voiture était garée dessus pendant le discours. »
- `chicoree.addict` : « Le café c’est bien. La chicorée c’est mieux. Débat en commentaires 👇 » · 318 commentaires.
- `recettes.du.beffroi` : carbonade flamande, « Ne JAMAIS mettre de pain d’épices ? Si. Toujours. »
- `lepetitmarche.valmont` : « Endives du jour 🥬 Le monsieur du bout a de nouvelles chaussettes. »

**Bannières et activité dynamiques (à brancher dans `extra/social.ts`, `STEPS`)**
- `env:1` + 60 s : story de Kelly 6:58 (bannière « kelly.compta a publié une story »).
- `env:1` + 200 s : story de deuil de Synergex.
- `env:2` + 40 s : publication de `lavoixdevalmont` « 🔴 Drame allée des Magnolias : un chef d’entreprise retrouvé sans vie, un salarié licencié en garde à vue. » · commentaires : `kelly.compta` « c’est pas notre PDG ?? 😳 », `valmont.memes` « Il pleuvait, au moins ? », `steven.stagiaire` « Je peux partager ? ».
- `env:3` : ajout aux Amis proches de Steven (story de 21:31).
- `env:4` + 50 s : story du Burger Titan.
- `env:5` : `gaetan.ho_valmont` introuvable.

---

## 6. Facebouc

### 6.1 Bugs et ruptures

**[P0] Max, voisin du PDG** — `social.ts:25-32`, `facebouc.tsx:41-59` et `647`, `world.ts:17` et `32`, `extra/system.ts:35` et `63`, `extra/messaging.ts:43-46`
- Constat. L’immeuble de Max s’appelle « Les Magnolias » (syndic, groupe WhatsUp « Immeuble Les Magnolias » avec Mme Khelifi, Luca, M. Pelletier). Le groupe Facebouc « Voisins Vigilants – Les Magnolias », celui de Gérard, au 14 allée des Magnolias en face du PDG, mélange ces voisins de Max (Mme Khelifi, Luca) et ceux de la victime (Monique, Paulette, Jean-Marc), et Max en est « ✓ Membre ». Le joueur peut conclure que Max habite la rue du PDG. Alors pourquoi l’adresse écrite sur sa main, et pourquoi 1 h 05 de route ?
- Proposition.
  1. Renommer l’immeuble de Max : **Résidence Les Glycines**, 9 rue du Marché (bâtiment B). Syndic « Syndic Les Glycines », groupe WhatsUp « Immeuble Les Glycines », adresse mail `luca@courses-glycines.fr`. À valider avec la bible.
  2. Le groupe de Gérard devient **public** et Max n’en est pas membre. `fb-gerard` arrive dans le fil avec l’en-tête Facebook réel : « Suggestion pour vous · Groupe public · Parce que vous étiez à proximité récemment ». Cohérent avec la liste Wi-Fi des Réglages (dernière position connue : allée des Magnolias), sans rien révéler de plus. Bouton du groupe : « Rejoindre », pas « ✓ Membre ».
  3. Les autres posts du groupe (Monique, Paulette, Jean-Marc) ne sont visibles que sur la page du groupe, plus dans le fil. Retirer Mme Khelifi et Luca de `GROUPS.people` et déplacer `fb-khelifi` dans un nouveau groupe privé « Résidence Les Glycines – Entraide » (Mme Khelifi, Luca, M. Pelletier, Max).
  4. Retirer « n° 14 » du rôle de Gérard (`facebouc.tsx:53`) : voir §3.

**[P2] Homonymie « Luca »** — `world.ts:9,28`, `extra/system.ts:63-70`, `content.ts:155`
- Luca l’épicier (et ses « bonbons acidulés », `extra/system.ts:67`) et Luca « Lasagne », le dealer des Corleoni du message de Kelly (« tu lui dois 20 balles pour les bonbons »). La fausse piste du document perd sa force. Proposition : renommer l’épicier (« Didier · épicerie »).

**[P0] Vignettes de stories cassées** : voir §4.4.

**[P1] Fil non chronologique et formats de date mélangés** : voir §4.2.

**[P2] Story de Brigitte trop tôt** — `facebouc.tsx:76` : « Une pensée pour mon loulou », publiée « il y a 2 h » (vers 5 h), alors que ses premiers messages inquiets datent de 6:51 (`content.ts:83-85`). Proposition : passer les stories Facebouc côté serveur et livrer celle-ci à l’env. 2.

**[P2] Petites dates fausses** — `social.ts:134` : Kelly publie « Hier soir c’était LÉGENDAIRE » « il y a 6 h » (1 h, fête en cours) : mettre « 40 min ». `social.ts:34` : Josette publie son « premier texte » dimanche dernier, mais demande « C’est quoi ce site ? » il y a 2 jours (`social.ts:101`) : dater le premier texte d’il y a 2 jours et faire du commentaire sa deuxième intervention. `social.ts:66-74` : la météo « Pluie fine dès 20 h » est datée « Aujourd’hui » ; c’était hier soir.

### 6.2 Manques de profondeur

**[P1] Recherche et Messagerie réduites à des toasts** — `facebouc.tsx:149-150`
- Recherche : chercher dans les publications, personnes et groupes déjà livrés (aucun risque de fuite). Recherches récentes : « gratin sans ail », « Jean-Pierre pigeon », « synergex avis salariés ».
- Messagerie (« Messagère ») : 4 fils côté client. Brigitte (« Mon loulou réponds 🙏 », « ATTENTION ⚠️ nouvelle arnaque au colis, ne cliquez pas », « Tu viens dimanche pour Mamie ? », « Réponds à ta mère », « 🙏🙏🙏 », « Je t’ai transféré une vidéo de chat qui joue du piano ») ; Josette (« Bonjour Maxime. Comment on envoie un message ici. Mamie ») ; Steven (« Salut Max, tu peux me recommander sur LinkedOut ? Juste « dynamique » ça suffit 🚀 ») ; un acheteur Marketplace (« Toujours dispo la boule disco ? Je passe ce soir »).

**[P1] Aucune publicité, aucun souvenir, aucune actualité**
- Proposition au §6.3 : 4 publicités, une carte « Vos souvenirs », des pages d’actualité qui réagissent au drame.

**[P1] Fil sans photos** : 4 publications sur 22 ont une image. Proposition : au moins la moitié du fil en photos (gratin de Brigitte en vrai plat, Jean-Pierre le pigeon sur le balcon, haie en forme de canard, Caramel le chat roux, fontaine à chocolat, cierges).

**[P1] Profils trop maigres** — `facebouc.tsx:83-102` : 3 profils détaillés. Proposition : Kelly, Steven, Josette, Sylvie Carpentier, Gaëtan, Camille. Pour Max : 4 publications anciennes (§6.3) et une photo de couverture (la Clio sous la pluie).

**[P2] Marketplace : des inconnus qui connaissent la vie de Max** — `facebouc.tsx:827-836` : « Clio grise 2011… sent le café », « Lampe en forme de chat (jamais reçue) ». Proposition : de vraies annonces d’inconnus (photos) avec un ou deux clins d’œil discrets. « Vélo d’appartement, sert de portant à linge depuis 2019 · 40 € » ; « Lot de 12 bocaux de chicorée (vides) · 5 € » ; « Nain de jardin en marbre, un peu ébréché · 80 € » ; « Boule disco 40 cm, a tout vu · 25 € » ; « Canapé avec chat dessus (chat non inclus, chat pas d’accord) · 60 € ».

**[P2] Noms d’affichage** — « Kelly Compta », « Steven Stagiaire » : sur Facebouc, on affiche son nom. Proposition : « Kelly Deswarte » et « Steven Lemaire », le surnom restant le pseudo Instagrim. À valider avec la bible.

### 6.3 Contenu prêt à intégrer

**Carte « Vos souvenirs » (en tête du fil, au déverrouillage)**
« Il y a 9 ans · Max Duroc : « Premier jour chez Synergex ! Hâte de comprendre mon poste 😊 » » · 23 J’aime · commentaires : Brigitte Duroc « Bravo mon loulou 🙏 Tu seras patron 🙏 » ; Jojo Vasseur « frérot t’as une cravate ?? » ; Josette Duroc « Bravo Maxime. Signé Mamie. » · bouton « Partager le souvenir ».

**Publications anciennes de Max** (son profil, Facebouc) : « Il y a 7 ans · Qui a une batterie de rechange pour une Clio ? Pour un ami. L’ami c’est moi. » · « Il y a 5 ans · Brigitte Duroc a identifié Max dans une photo : « Mon loulou à 8 ans, déjà si gentil 🙏 » » (photo de communion, écho au commentaire de Sylvie) · « Il y a 3 ans · Max est en couple avec Camille Delattre ❤️ » (47 réactions, dont Brigitte « ENFIN 🙏 ») · « Il y a 2 ans · Quelqu’un a vu un pigeon à un pied ? Ma mère dit qu’il s’appelle Jean-Pierre. ».

**Publicités « Sponsorisé »**
- « Avocat Express Valmont · Garde à vue ? Ne restez pas seul. Premier échange offert, honoraires non offerts. » [En savoir plus]
- « Synergex Recrutement · Chargé(e) de synergie transverse junior, CDI, prise de poste immédiate. « Vous ne comprendrez pas votre poste, et c’est très bien. » » [Postuler]
- « Garage du Beffroi · Votre Clio a dépassé les 300 000 km ? Nous aussi, on a peur. Reprise garantie. » [Obtenir un devis]
- « Wizh · Lampe chat 🐈💡 −87 %. Livraison rapide (au sens large). » [Acheter]

**Publications dynamiques (dans `STEPS`)**
- `env:1` + 120 s · page Synergex : « C’est avec une immense tristesse que Synergex annonce la disparition de son Président-fondateur, Philippe-Henri Vanderbeck. Il disait : « On n’est pas là pour être bien, on est là pour être mieux. » Les Jeudis Synergy sont maintenus. Il l’aurait voulu. » · commentaires : Brigitte Duroc « Mes condoléances 🙏 (c’est qui ?) » ; Kelly « 😢😢 » ; Steven « Il m’avait dit bonjour une fois. #leadership » ; Gilles Pruvost « Qui reprend les Jeudis ? » ; réponse de Synergex « Une annonce sera faite en temps voulu. ».
- `env:2` + 20 s · page La Voix de Valmont : « 🔴 Drame allée des Magnolias : un chef d’entreprise retrouvé sans vie, un salarié licencié en garde à vue. » (carte de lien, sans photo de Max) · commentaires : Sylvie Carpentier « C’est pas le fils de Brigitte ?? » ; Brigitte Duroc « NON 🙏 » ; Patrick Delannoy « Moi je dis c’est les trottinettes » ; Christiane Huyghe « Amen 🙏 » ; Monique R. « Ce n’est pas le groupe pour ça » ; réponse « Monique ce n’est pas un groupe ».
- `env:4` + 40 s · « Brigitte Duroc a partagé un lien » : carte de l’article du Burger Titan, texte « Mon loulou t’as vu ça c’est pas croyable 😱🙏 », 1 commentaire de Josette « Partagé 🙏 ».
- Fin (`accused`) · La Voix de Valmont, « Affaire Vanderbeck : coup de théâtre au tribunal » · Brigitte « JE L’AVAIS DIT 🙏🙏🙏 » ; Josette « Bravo Maxime. Appelle ta grand-mère. ».

**Groupes en plus**
- « Ferrovipathes du Nord (HO) 🚂 » (Gaëtan membre) : post de Gaëtan, il y a 4 jours : « Échange tisanes de qualité contre locomotive BB 9004 au 1/87ᵉ. Sérieux uniquement. » · commentaire « Jean-Claude R. : Quelle tisane ? » / « Gaëtan Delattre : verveine-menthe ».
- « Résidence Les Glycines – Entraide » (§6.1).

---

## 7. Navigateur

### 7.1 Bugs et ruptures

**[P0] L’article s’ouvre au milieu** — `navigateur.tsx:42-53`
- Mesuré : liste défilée à 700 px, ouverture de `art-rodeo`, défilement conservé à 993 px, titre à −785 px. Même chose d’un article à l’autre par « À lire aussi » (1 138 → 716). Facebouc et Instagrim ne sont pas touchés (mesuré).
- Proposition : `key={id ?? "home"}` sur le conteneur `.scroll`, ou `scrollTo(0, 0)` quand `id` change.

**[P0] La recherche dit « Aucun résultat »** — `navigateur.tsx:69`, `engine.ts:494-516`, `world.ts:331-347`
- Mesuré : « Facebouc » → aucun résultat, puis « Cherchetout vous suggère : « Facebouc » ». « chemise à paillettes taille L livraison 2 h » (historique) → aucun résultat. « comment se faire virer avec dignité » → le menu du self et les rodéos. « garde a vue » → « Vétérinaire de garde ». « burger titan », « max duroc », « avocat » → aucun résultat.
- Causes : les mots de 2 lettres (« de », « la ») comptent (`engine.ts:476`) ; un seul mot en commun suffit ; pas de résultats génériques.
- Proposition.
  1. Liste de mots vides français (de, la, le, les, un, une, des, du, en, et, à, au, pour, par, sur, avec, qui, que, est, on, se, ce) ; exiger un score ≥ 2 ou un mot-clé exact.
  2. Toute requête obtient une page de résultats crédible : « Environ 1 240 000 résultats (0,42 seconde) », 1 annonce, les articles pertinents avec un extrait (lead), puis 3 résultats génériques construits à partir de la requête : « « {q} » — Comment ça plante (forum) · J’ai le même problème depuis 2019, quelqu’un a trouvé ? » ; « {q} — Valmontpédia · Cette page n’existe pas encore. Vous pouvez la créer. » ; « {q} à Valmont — Le Bon Recoin · 0 annonce près de chez vous ». Les ouvrir mène à « Safari ne peut pas ouvrir la page : le réseau est trop faible (1 barre). » avec « Réessayer ». Aucun contenu, aucune fuite, l’illusion tient.
  3. « Facebouc » ouvre l’appli Facebouc (`#/facebouc`) ; « Instagrim », « Mapz » pareil.
  4. Retirer la phrase « Cherchetout vous suggère… ».

**[P1] Chercher ouvre un onglet chez tout le monde** — `engine.ts:512`
- Chaque résultat affiché est « livré » à la partie : il apparaît en tête des « Onglets ouverts » de tous les joueurs (mesuré : après une recherche « dingdong », l’article passe en tête des onglets ; `game.delivered` étant commun à la partie, c’est vrai chez tous) et fait monter la pastille de l’icône.
- Proposition : la recherche ne livre rien. Une action `open` (`{ type: "open", app: "navigateur", id }`) vérifie que l’article est dans le pool trouvable, le livre et le renvoie. Les onglets deviennent une liste par appareil (`useLocal`), initialisée avec les onglets du document.

**[P1] « Onglets ouverts » = tous les articles** — `navigateur.tsx:31,81-88`
- Le document prévoit **un** onglet resté ouvert : l’article des rodéos. Ici, 10 dès le départ. Proposition : 6 onglets au départ (§7.3), affichés en grille de vignettes (aperçu de page, titre, favicon) avec « 6 onglets » ; les autres articles vont dans l’historique, les favoris ou la une de La Voix de Valmont.

**[P2] Code mort** — `world.ts:349-360` (`BROWSER_HISTORY`) duplique `navigateur.tsx:13-24` sans être utilisé. `social.ts:5-6` affirme que les articles « ne sont pas livrés tout seuls », alors que `social.ts:392` les livre tous au déverrouillage.

### 7.2 Manques de profondeur

**[P1] Ce n’est pas un Safari** — `navigateur.tsx:54-112`
- La page d’accueil est une liste façon Réglages. La barre du bas affiche « ← 12 ⌂ ↗ » en caractères texte (`navigateur.tsx:103-112`).
- Proposition : page de démarrage iOS. Barre d’adresse en bas (style iOS 15+), icônes dessinées (précédent, suivant, partager, signets, onglets). Sections « Favoris » (8 tuiles), « Fréquemment consultés » (4), « Rapport de confidentialité » (« Safari a empêché 47 traqueurs de vous profiler ces 7 derniers jours ») et « Liste de lecture » (2 éléments).

**[P1] Historique sans dates ni profondeur** : grouper par jour (« Aujourd’hui » vide : Max était inconscient, détail juste et discret ; « Hier » ; « Jeudi 26 novembre »…). Les heures de nuit vivent dans une page « Votre activité Cherchetout » (§7.3), comme dans la vraie appli de recherche.

**[P1] Tous les sites se ressemblent** — `globals.css:355-368`, `ui/media.tsx:167-200`
- Tous les articles ont le même habillage sombre et le titre de site en rouge, que ce soit La Voix de Valmont, Tuto Senior ou la boulangerie. Un vrai site sur un téléphone est clair, avec bandeau, menu, publicité, cookies.
- Proposition : un champ `skin` par site. `voix` : fond blanc, logo rouge, menu ☰, « S’abonner 1 € », bloc « Les plus lus », commentaires. `tutosenior` : très gros caractères, bouton « Agrandir le texte ». `sante` : vert pastel, fenêtre « Inscrivez-vous à la newsletter » à fermer. `mobilite` : bleu, bandeau d’alerte trafic. `levain` : site artisanal, photo de pain. Bandeau de cookies à la première ouverture par appareil : « La Voix de Valmont et ses 847 partenaires respectent votre vie privée. » [Tout accepter] [Continuer sans accepter →].

**[P1] Pas de pages autres que des articles**
- Proposition : un nouveau type `PageItem` (`kind: "page"`, `url`, `site`, `title`, `skin`, `blocks[]` avec `h`, `p`, `post`, `kv`, `img`, `ad`, `btn`, `notice`, `list`) dans un nouveau fichier `extra/web.ts`, livré au déverrouillage quand il est sans risque.

### 7.3 Contenu prêt à intégrer

**Favoris (8)** : Cherchetout · La Voix de Valmont · SynergiNet (intranet) · Facebouc (ouvre l’appli) · Wizh — Suivre mon colis · Le Bon Recoin · Météo Valmont · Mutuelle Nord-Sourire.
**Fréquemment consultés (4)** : lavoixdevalmont.fr · self-de-la-tour.fr · comment-ca-plante.fr · 4pattes-valmont.fr.
**Liste de lecture (2)** : « 10 signes que votre chat vous méprise (le 7ᵉ va vous surprendre) » · « Reconversion : ils ont tout quitté pour ouvrir une boulangerie ».

**Onglets ouverts au départ (6)**
1. `lavoixdevalmont.fr/faits-divers/rodeos` : l’article existant (onglet du document).
2. `comment-ca-plante.fr/forum/travail/vire-par-mail-un-vendredi` : fil de forum de Max (page complète ci-dessous).
3. `pagespales.fr/vanderbeck-valmont-sur-deule` : **[Proposition à valider avec Rocma, ajoute un fait]** Max a cherché l’adresse du PDG pendant la soirée, d’où l’adresse sur sa main. Renforce « C’est peut-être moi » sans rien révéler : l’adresse est déjà dans le PV de l’env. 1.
4. `paillettes-and-co.fr/panier` : « Votre panier (1) ».
5. `modeles-lettres.fr/demission` : « Lettre de démission : 12 modèles gratuits (dont « poli mais ferme ») ».
6. `cherchetout.fr/recherche?q=peut-on+mourir+de+47+cafés` : la page de résultats.
Plus « 2 onglets privés » : verrouillés, « Utilisez Face ID pour afficher les onglets privés » → « Visage non reconnu : trop fatigué. ».

**Historique par jour (sans heures)**
- Aujourd’hui : (vide).
- Hier : comment dire ses quatre vérités à son patron · Vanderbeck Valmont adresse · paroles disco phonétique · est-ce qu’une fontaine à chocolat peut supporter un adulte · déguisement disco dernière minute · chemise à paillettes taille L livraison 2 h · licenciement par mail un vendredi légal · prud’hommes c’est quoi · météo valmont ce soir.
- Jeudi 26 novembre : dentiste rue Pasteur avis · cadeau anniversaire grand-mère qui a déjà tout · menu du self vendredi · Biscotte vomit sur pull que faire.
- Mercredi 25 novembre : peut-on mourir de 47 cafés · horaires tram valmont · vétérinaire de garde.
- Mardi 24 novembre : comment se faire virer avec dignité · synergie transverse définition · Facebouc.
- Plus ancien : boulangerie ouverte dimanche · reconversion boulanger à 32 ans · gratin dauphinois sans ail c’est un crime.

**« Votre activité » Cherchetout (avec heures, nuits précédentes uniquement)**
- Jeudi 26 · 03:12 · « peut-on être viré pour des impressions couleur »
- Jeudi 26 · 03:14 · « imprimante de la direction est-ce qu’elle garde un historique »
- Mercredi 25 · 02:47 · « synergie transverse c’est un vrai métier »
- Mardi 24 · 03:31 · « pourquoi le chat de ma copine me fixe la nuit »
- Lundi 23 · 04:02 · « reconversion boulanger à 32 ans »
- Dimanche 22 · 01:55 · « gratin dauphinois sans ail c’est un crime »
Aucune entrée le vendredi après 23:00 (voir §3, env. 2).

**Page complète · forum « Comment ça plante »**
> **Viré par mail un vendredi à 18 h 47, c’est légal ?** · Forum Travail & Emploi · 4 réponses
> **maxou_1994** · Hier, 19:02 · « Bonjour, je viens d’être licencié par mail. Motif : « consommation excessive de café ». J’ai 9 ans d’ancienneté. Est-ce que je peux contester ? Est-ce que je peux au moins finir mon café ? Merci. »
> **Juriste_du_dimanche** · Hier, 19:15 · « Un licenciement doit passer par un entretien préalable. Par mail un vendredi soir, c’est osé. Gardez le mail. »
> **Michel_59** · Hier, 19:40 · « Bonjour, comment on supprime un message sur ce forum »
> **Modération** · Hier, 19:41 · « Michel, ce n’est pas le forum pour ça. »
> **maxou_1994** · Hier, 20:51 · « Je lui ai dit ses quatre vérités. Au micro. Je crois que ce n’était pas le bon moment. »
> **Juriste_du_dimanche** · Hier, 21:03 · « Ne faites plus rien ce soir. Rentrez chez vous. »
> Bandeau en bas : « Vous aimerez aussi : « Mon chef parle de synergie, dois-je m’inquiéter ? » (1 204 réponses) ».


**Page complète · Pages Pâles**
> Pages Pâles · « Vanderbeck » à Valmont-sur-Deûle · 1 résultat
> **VANDERBECK Philippe-Henri** · 15 allée des Magnolias, 59 Valmont-sur-Deûle · Numéro en liste rouge · [Itinéraire] (ouvre Mapz sur « magnolias »)
> Publicité : « Serrurier Valmont 24 h/24 · Portail bloqué ? Portail défoncé ? On vient. »
> « D’autres personnes ont aussi cherché : Synergex siège · Golf de Valmont horaires »

**Page complète · SynergiNet (intranet de Synergex)**
> Logo Synergex · « Ensemble, au-delà du possible »
> Champ « Identifiant » prérempli `m.duroc` · Champ mot de passe ●●●●●●●●
> Bandeau rouge : « ⚠️ Votre accès a été désactivé le 27/11/2026 à 18:47. Merci pour votre synergie. Pour récupérer vos effets personnels (1 mug, 1 plante en plastique), contactez Nadège, RH. »
> Lien « Mot de passe oublié ? » → « Votre mot de passe n’est plus votre problème. »

**Page complète · Synergex Carrières** (ouverte depuis la publicité)
> **Chargé(e) de synergie transverse junior (H/F)** · CDI · Tour Synergie, Valmont · Publiée il y a 2 heures
> « Vous aimez les réunions ? Vous aimez les réunions qui préparent des réunions ? Rejoignez une équipe dynamique, transverse et synergique. »
> Missions : « Aligner les synergies. Transverser les alignements. Le reste vous sera expliqué un jour. »
> Profil : « Vous buvez du café avec modération (moins de 47 gobelets par jour). »
> Avantages : « Jeudis Synergy, fontaine à eau, accès au parking (niveau −3). »
> Bouton « Postuler » → toast « Candidature impossible : ce profil a déjà occupé ce poste. »

**Page complète · Paillettes & Co (panier)**
> « Votre panier (1) » · Chemise à paillettes argent, taille L · 39,90 € · Livraison express 2 h : 9,90 €
> Bandeau : « ⏰ Commandé avant 19 h, livré avant 21 h ! »
> État : « Commande n° 30418 · Livrée vendredi 27/11 à 19:41 · Signée : « Max (pressé) » »
> Avis clients : « ★★★★★ Brille même dans le noir. » « ★★★★☆ A perdu 30 % de ses paillettes dans la voiture. » « ★☆☆☆☆ Mon mari l’a mise pour un enterrement. »

**Page complète · Valmontpédia, « Valmont-sur-Deûle »**
> « Valmont-sur-Deûle est une commune française du département du Nord, près de Lille, connue pour ses 280 jours de pluie par an, son beffroi et sa statue de burger de six mètres. »
> Encadré : Population 47 300 hab. (les Valmontois) · Maire : « en cours de mise à jour » · Devise : « Il va faire beau cet après-midi »
> Sections : Histoire (« Fondée au XIIᵉ siècle, elle n’a pas cessé de pleuvoir depuis ») · Économie (« Siège de Synergex, leader européen de la transformation transverse, dont l’activité reste à préciser [réf. nécessaire] ») · Culture (« La fête de la Chicorée, le marché de la République, le golf ») · Personnalités (« Jean-Pierre, pigeon à un pied »).
> Pas d’adresse, pas de nom de la famille Vanderbeck autre que le PDG (§3).

**Commentaires sous les articles de La Voix de Valmont**
- Rodéos : « Gilbert_59 · Un SUV jaune m’a klaxonné en italien. Je n’ai pas compris, mais j’ai senti que c’était méchant. » · « Valmontoise_en_colère · Et la police, elle fait quoi ? Ah oui. Du golf. » · « Nonna_Fan · Les lasagnes de la Famiglia sont excellentes, je ne vois pas le rapport. » · « La rédaction · Nous non plus. »
- Synergex : « Ancien_Synergex · J’y ai travaillé 6 ans. Je ne sais toujours pas ce que je faisais. » · « Stev3n_Growth · Synergex, c’est une famille 🚀 (stagiaire) ».
- Burger Titan (env. 4) : « Kev_Titan · J’étais là ! Le gars a sauté comme dans un film. Mon menu XXL a refroidi. » · « Brigitte D. · Partagez 🙏 ». Rien sur le conducteur.
- « Les plus lus » (encadré) : Pompon · Le toit sur la ville · Jean-Pierre le pigeon · Rodéos · Horoscope.

**Mots-clés à ajouter** (`world.ts:333-347`) : `art-pompon` (chien, perdu, caniche, pompon, fromage), `art-pluie` (pluie, toit, mairie, preau), `art-fontaine` (fontaine, chocolat, colombiere, afterwork, disco), `art-pigeon` (pigeon, jean-pierre, balcon). Aujourd’hui, ces quatre articles n’ont aucun mot-clé et ne se trouvent que par leur titre.

---

## 8. Mapz

### 8.1 Bugs et ruptures

**[P0] Le GPS donne l’heure de départ** — `content.ts:519`, `mapz.tsx:604`
- Constat : « Heure de départ 0:30 » + « Durée 1 h 05 » = la réponse de l’enveloppe 2, sans la story `story-depart`. L’aide n° 2 (`world.ts:138`) dit pourtant : « Une story donne l’heure de votre départ, le GPS la durée du trajet. » Le modèle de contenu dit la même chose.
- Proposition : `departure: ""`. Ligne affichée : « Heure de départ · non enregistrée ». Note : « Trajet reconstitué à partir de la vitesse : 1 h 05 de conduite. Horodatage perdu : mode économie d’énergie, batterie 1 %. » Vérifier qu’aucune autre vue (frise des trajets du §8.3, Santé) ne donne l’heure.

**[P0] La liste Wi-Fi place Max chez le PDG à 1:20** — `content.ts:510`, `reglages.tsx:56` (hors périmètre, signalé pour l’audit Réglages)
- Constat : « Réseaux captés à la dernière position (allée des Magnolias, 1:20) » et « Dernier arrêt 1:20 (1 %) ». Le légiste fixe le décès vers 1 h 30 et l’avocat plaide une arrivée à 1 h 35 (`content.ts:75`) : le téléphone de Max dit l’inverse de sa défense. Le document ne donne pas d’heure : « la liste des réseaux captés lors de la dernière position ».
- Proposition : retirer l’heure. « Réseaux captés à la dernière position connue (allée des Magnolias) ». Pour la ligne « Dernier arrêt », écrire « Dernier arrêt · batterie 1 % ». Ne pas la remplacer par 1:35 : ce serait donner la réponse de l’enveloppe 2.

**[P1] Raccourci vers le Burger Titan** — `world.ts:316`
- Mesuré : « radar » et « carrefour » renvoient le Burger Titan avec son adresse. La demande de l’env. 5 dit « il y a un radar de feu rouge » : taper « radar » saute l’article de Maman. Proposition : retirer `radar`, `carrefour` (et `mcdo`, marque réelle).

**[P1] « maison » renvoie la maison du PDG ; « domicile » ne renvoie rien** — `world.ts:318`, `mapz.tsx:165`
- Proposition : un lieu `domicile` (« Domicile · 9 rue du Marché, Résidence Les Glycines, bât. B », à valider avec la bible) avec les mots-clés maison, domicile, chez moi, appartement. Retirer `maison` des mots-clés de l’allée des Magnolias.

### 8.2 Manques de profondeur

**[P1] Favoris et récents squelettiques** — `mapz.tsx:161-184`
- Favoris : Domicile · Travail (Tour Synergie) · « Maman · Roubaix » · « Camille · CHU (travail) » · Ajouter.
- Récents (10) : Historique des trajets · Domaine de la Colombière (« Hier · Afterwork Synergex ») · Paillettes & Co (« Hier · fermé quand vous êtes arrivé ») · Cabinet El Yazidi (« Jeudi ») · Le Self de la Tour · Clinique des 4 pattes (« Mardi · vaccin de Biscotte ») · Au Levain de Valmont · Kebab Le Bosphore (« Dimanche · cherché à 2 h du matin ») · Roubaix (« Dimanche · chez Maman ») · CHU de Valmont (« Recherché ce matin, par réflexe », existant).
- Guides : « Restos pour un dîner avec Camille » (3 lieux, 0 visité) · « Kebabs ouverts après 2 h » (5) · « Endroits où j’ai perdu mes clés » (4 : Tour Synergie, Domicile, la Clio, « inconnu »).

**[P1] Aucun avis, aucune photo** — `mapz.tsx:524-567`
- Ajouter à `PlaceDef` : `rating`, `reviews[]` (auteur, étoiles, texte, date), `photos[]` (identifiants média), `phone` (« liste rouge » ou numéro fictif masqué), servis par la recherche.
- Avis proposés :
  - Burger Titan · ★ 4,1 (2 304 avis) : « Statue magnifique, burger tiède. » · « Ouvert à 4 h, servi à 4 h 20. On ne juge pas. » · « Le stagiaire qui nettoie le burger géant mérite une augmentation. » **Jamais le mot « radar ».**
  - Domaine de la Colombière · ★ 4,6 : « Mariage de rêve. Fontaine à chocolat un peu envahissante. » · « Parking immense, mal éclairé. Nos enfants y ont fait des stories toute la nuit. »
  - Commissariat central · ★ 1,9 : « Machine à café en panne depuis 2019. On m’a dit de revenir quand elle marcherait. » · « Accueil correct. Le commandant était au golf. »
  - La Famiglia Corleoni · ★ 4,8 : « Lasagnes divines. Le neveu à l’arrière vend des « bonbons », je n’ai pas compris. » (fausse piste du document, sans rien révéler).
  - Golf de Valmont · ★ 4,2 : « Un commandant de police triche au putting. Personne n’ose rien dire. »
  - Chicha Royale · ★ 1,6 · Fermé définitivement : « Le patron parle de lui à la troisième personne. Il a dit : « Le patron vous remercie. » » (sans prénom).
  - CHU, Urgences · ★ 2,3 : « 6 h d’attente, mais l’infirmière de nuit était adorable. »
- « Vos contributions » (avis écrits par Max, niveau 2 « Guide local ») : Le Self de la Tour ★☆☆☆☆ « La soupe change de nom, pas de couleur. » · Kebab Le Bosphore ★★★★★ « M’a sauvé la vie en 2019. Et en 2021. Et mardi. » · Commissariat central ★★☆☆☆ (il y a 2 ans) « Venu déclarer le vol de mon vélo. Accueil correct. Machine à café en panne. » · Tour Synergie ★★☆☆☆ « L’ascenseur fait une annonce de motivation à chaque étage. ».

**[P1] Un seul trajet** — `content.ts:519`, `mapz.tsx:571-613`
- Proposition : « Historique des trajets », une frise par jour (les heures des jours précédents ne posent aucun risque) :
  - Vendredi 27 : Domicile 7:41 → Tour Synergie 8:58 – 19:10 (la story de Kelly à 19:05 montre Max au bureau) → Paillettes & Co 19:16 (fermé) → Domicile 19:24 – 19:44 → « Chez Gaëtan » 19:52 → Domaine de la Colombière 20:02 – **heure de départ non enregistrée** → « Trajet en voiture · 1 h 05 · reconstitué » → « Signal perdu · batterie 1 % ».
  - Jeudi 26 : Tour Synergie 8:47 – 14:10 → Cabinet El Yazidi 14:26 – 15:02 → Tour Synergie 15:20 – 19:05.
  - Mardi 24 : Clinique des 4 pattes 18:30 – 18:55.
  - Dimanche 22 : Roubaix, chez Maman, 12:10 – 17:40 (« Déjeuner · gratin »). Kebab Le Bosphore 2:04.
- « Lieux importants » : Tour Synergie (9 ans, 1 974 visites) · Domicile · Roubaix (54 visites) · Kebab Le Bosphore (31 visites).
- « Chez Gaëtan » : Gaëtan à la fête avec Max est déjà acquis (selfie de 20:05). Ne rien placer après 0:30.

**[P2] Recherche d’adresse** : taper un nom de rue (« rue Pasteur », « boulevard Foch ») ne renvoie rien. Une vraie carte trouve l’adresse ; sans risque, puisque le joueur l’a déjà tapée.

**[P2] Boutons « Appeler », « Site web », « Plus » en toasts** — `mapz.tsx:543-545` : « Site web » peut ouvrir la page du lieu dans le Navigateur (Burger Titan, La Famiglia, Synergex Carrières) ; « Appeler » ouvre Téléphone avec un numéro fictif qui ne répond pas.

### 8.3 Lieux à ajouter (`world.ts:315-328`)
Domicile (9 rue du Marché) · Kebab Le Bosphore (rue du Commerce, « Ouvert jusqu’à 4 h ») · Pharmacie de la République (« De garde ») · Paillettes & Co (rue du Commerce, « Fermé · ouvre à 10 h ») · Le Self de la Tour (« Tour Synergie, RDC ») · Cabinet El Yazidi (rue Pasteur, « Dentiste ») · Garage du Beffroi · Gare de Valmont · Beffroi de Valmont (« Monument · 4,7 ★ ») · Marché de la République · Résidence Les Glycines.
Photos à produire : façades du Burger Titan (statue de jour, de nuit), de la Colombière, de La Famiglia, du commissariat, du kebab.

---

## 9. Plan d’implémentation

Ordre : d’abord ce qui casse le jeu ou l’illusion, ensuite le modèle de données, puis le contenu, enfin les médias. Chaque tâche se termine par `npm run lint`, `npm run build`, `npm run leak-check`, et `npm run e2e` (serveur `AFW_TIME_SCALE=0.05`) quand elle touche le scénario.

1. **Bugs P0 d’affichage** : défilement du Navigateur (`key` sur `.scroll`), collisions `.ring` et `.badge`, « 1 publication », hauteur des boutons de profil.
   Fichiers : `src/client/apps/navigateur.tsx`, `src/client/apps/facebouc.tsx`, `src/client/apps/facebouc.css`, `src/client/apps/instagrim.tsx`, `src/client/apps/instagrim.css` (ou `src/app/globals.css` si l’on renomme les classes globales).

2. **Intégrité des énigmes** : GPS sans heure de départ ; Wi-Fi et « Dernier arrêt » sans heure (avec l’audit Réglages) ; retrait des mots-clés `radar`, `carrefour`, `mcdo`, `maison` (Magnolias) ; retrait de « n° 14 » ; ajout de `labestia`, `Enzo`, `léopard`, `Julie M.` au leak-check.
   Fichiers : `src/server/scenario/content.ts`, `src/server/scenario/world.ts`, `src/client/apps/mapz.tsx`, `src/client/apps/reglages.tsx`, `src/client/apps/facebouc.tsx`, `scripts/leak-check.mjs`. Vérifier `TESTING.md` (parcours inchangé).

3. **Cohérence « Magnolias »** : renommer l’immeuble de Max (Résidence Les Glycines), groupe de Gérard public et « suggéré », nouveau groupe des Glycines, `fb-khelifi` déplacé, renommer l’épicier si la bible le confirme.
   Fichiers : `src/server/scenario/world.ts` (THREADS, CONTACTS), `src/server/scenario/extra/system.ts` (mails du syndic et de l’épicier), `src/server/scenario/extra/messaging.ts` (fils `t-luca`, `w-voisins`), `src/server/scenario/extra/social.ts`, `src/client/apps/facebouc.tsx`. À coordonner avec les audits Messages et Gmaille.

4. **Modèle de temps des publications** : champ `when` (date fictive) sur `PostItem`, `StoryItem`, `PostComment` ; formateurs Instagrim et Facebouc ; tri du fil Facebouc ; correction des dates fausses (Gérard, selfie de Kelly, post de Kelly, Josette, météo).
   Fichiers : `src/shared/types.ts`, `src/server/projection.ts`, `src/server/engine.ts` (`fictionClock` exposé en date), `src/server/scenario/content.ts`, `src/server/scenario/extra/social.ts`, `src/client/apps/social-ui.tsx`, `src/client/apps/facebouc.tsx`, `src/client/apps/instagrim.tsx`.

5. **Recherche Instagrim complète** : déclarer tous les comptes du fil dans `PROFILES`, nouveaux comptes (Camille, Gaëtan, Mamie, La Voix de Valmont, comptes de mèmes), Marzetti et Chicha Royale verrouillés par `labestiaSeen`, « Utilisateur introuvable » à la place du profil synthétisé.
   Fichiers : `src/server/scenario/world.ts`, `src/server/engine.ts` (`profileAvailable` : condition « enveloppe ouverte » et « enveloppe pas encore ouverte » pour Gaëtan), `src/client/apps/instagrim.tsx`.

6. **Moteur de recherche du Navigateur** : mots vides, score minimal, pas de livraison à la recherche, action `open`, résultats génériques, page « réseau trop faible », raccourcis vers les applis, mots-clés des 4 articles orphelins, suppression de `BROWSER_HISTORY`.
   Fichiers : `src/server/engine.ts`, `src/shared/types.ts` (`ClientAction`), `src/server/scenario/world.ts`, `src/client/apps/navigateur.tsx`.

7. **Avatars** : champ `avatar`, liste blanche dans `allowedMedia`, rendu photo avec repli silhouette, ≈ 30 avatars.
   Fichiers : `src/shared/types.ts`, `src/server/scenario/world.ts`, `src/server/scenario/extra/social.ts`, `src/server/engine.ts` (`allowedMedia`), `src/client/apps/social-ui.tsx`, `src/client/apps/instagrim.tsx`, `src/client/apps/facebouc.tsx`, `media/src/images/` (nouveaux `avatar-*.html`), `media/REQUESTS.md`.

8. **Contenu Instagrim** : grille de Max (12) et de Kelly (9), stories étoffées avec autocollants et Amis proches, story de Max, publicités, publications suggérées, activité et messages privés dynamiques, bannières, « Créer » qui montre la Galerie.
   Fichiers : `src/server/scenario/extra/social.ts` (ITEMS, BASE, STEPS), `src/server/scenario/world.ts` (posts de profils), `src/server/scenario/content.ts` (`story-couloir` en Amis proches), `src/shared/types.ts` (`StoryFrame.stickers`, `StoryItem.closeFriends`, `PostItem.sponsored`, `PostItem.cta`), `src/client/apps/instagrim.tsx`, `src/client/apps/instagrim.css`.

9. **Contenu Facebouc** : souvenirs, publicités, publications dynamiques (Synergex, La Voix de Valmont, partage de Brigitte, fin), stories côté serveur, profils supplémentaires, groupe des cheminots miniatures, Messagère, recherche locale, Marketplace réaliste.
   Fichiers : `src/server/scenario/extra/social.ts`, `src/shared/types.ts` (`PostItem.sponsored`, `PostItem.shared`, `PostItem.link`, type des stories Facebouc), `src/client/apps/facebouc.tsx`, `src/client/apps/facebouc.css`.

10. **Refonte du Navigateur** : page de démarrage Safari (favoris, fréquents, rapport de confidentialité, liste de lecture), onglets en grille par appareil, onglets privés, historique par jour, « Votre activité », type `PageItem` et ses gabarits (forum, annuaire, intranet, carrières, boutique, wiki, page de résultats), habillages par site, bandeau de cookies, commentaires et « Les plus lus ».
    Fichiers : `src/shared/types.ts`, nouveau `src/server/scenario/extra/web.ts`, `src/server/scenario/extra/index.ts`, `src/server/scenario/world.ts` (mots-clés, pool trouvable), `src/server/engine.ts` (pool de recherche étendu aux pages), `src/client/apps/navigateur.tsx`, nouveau `src/client/apps/navigateur.css`, `src/client/ui/media.tsx` (`ArticleView`), `src/app/globals.css` (retrait des styles `.article` génériques).

11. **Mapz habité** : domicile, favoris, récents, guides, avis et photos dans `PlaceDef`, lieux ajoutés, frise des trajets sans heure de départ le vendredi, recherche par adresse, « Site web » et « Appeler » branchés.
    Fichiers : `src/server/scenario/world.ts` (`PlaceDef`, `PLACES`), `src/server/engine.ts` (recherche Mapz : avis, photos, adresses), `src/server/scenario/content.ts` (élément `gps` étendu en frise), `src/shared/types.ts` (`GpsItem`, `SearchResult.extra`), `src/client/apps/mapz.tsx`, `src/client/apps/sysapps.css`.

12. **Médias sociaux réalistes** (avec l’audit médias) : publications de Max, Kelly, comptes du fil, stories, photos de lieux, mèmes au vrai format, reels animés (boucles courtes ou séquences d’images minutées), Marketplace en photos.
    Fichiers : `media/src/images/`, `media/src/video/`, `media/REQUESTS.md`, `media/out/`, `src/client/apps/instagrim.tsx` (`Reels`), `src/client/apps/facebouc.tsx` (`Videos`).

13. **Marques réelles** : LinkedIn → LinkedOut, Livebox et FreeWifi, « Pokémon », mot-clé « mcdo ».
    Fichiers : `src/server/scenario/content.ts`, `src/server/scenario/extra/social.ts`, `src/server/scenario/extra/messaging.ts`, `src/server/scenario/world.ts`, `src/server/scenario/calls.ts`, `src/client/apps/instagrim.tsx`, `src/client/apps/messages.tsx`.

14. **Vérification finale** : partie complète à 2 onglets, captures de chaque écran du §2 avant/après, `npm run leak-check`, mise à jour de `TESTING.md` (nouveaux écrans à cliquer : Messagère, onglets privés, frise Mapz, Amis proches) et de `README.md` (le type `PageItem`, le fichier `extra/web.ts`).
