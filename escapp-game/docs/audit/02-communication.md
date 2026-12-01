# Audit 02 — Applis de communication : Messages, WhatsUp, Téléphone, Gmaille

Date : 1er déc. 2026 · Branche : `feat/immersion` · Périmètre : `escapp-game/app`
Lecture seule du dépôt. Captures (390 × 844, ×2) et états JSON dans
`/tmp/claude-1000/-home-rocma-Dev-escape-game/0c854852-0634-40fe-ad82-25aab2173dfe/scratchpad/audit-communication/shots/`
(préfixes `h1-` et `h2-` : enveloppe 1 ; `e6-` : enveloppe 6). Partie créée via l’API sur le serveur déjà lancé (`AFW_TIME_SCALE=0.05`).

Légende : **P0** casse l’illusion d’un vrai téléphone ou bug visible · **P1** manque fort de profondeur ou de réalisme · **P2** finition.
Tout ajout de contenu ci-dessous est une **[Proposition]** : il ne touche à aucune énigme et reste compatible avec le document de conception (`escapp-editor/story/story.json`). Les points « à aligner » doivent être recoupés avec `docs/BIBLE-TELEPHONE.md` (rédigé en parallèle).

---

## 0. En bref

1. **Les dates de la semaine sont mal lues** (`Lun. 21:10`, `Mar. 8:02`…) : messages dans le désordre, séparateurs absents, libellés bruts dans les bulles, Récents et Gmaille mal triés. Un seul correctif répare quatre applis.
2. **Le journal d’appels affiche l’heure réelle** (19:29) pour les appels de la partie, alors que la barre d’état dit 7:03.
3. **Deux annuaires différents** : le même contact « Maman » a deux numéros selon l’appli, et les numéros de Messages sortent de la tranche fictive.
4. **Le bouton d’appel du groupe « Synergie Disco Night » appelle Jojo.**
5. Deux défauts d’affichage visibles en permanence : heures qui dépassent à droite dans Messages, durée et heure qui se chevauchent dans les vocaux WhatsUp.
6. **Le téléphone n’a que six jours de mémoire** : au déverrouillage, 11 fils (12 avec Gaëtan à l’env. 6), 58 messages, 11 contacts, 16 mails, 11 appels. Rien d’antérieur au dimanche 22 novembre. Envoyés et Corbeille sont vides.
7. **Collisions de noms qui brouillent l’enquête** : l’épicier « Luca » face au dealer Luca « Lasagne », l’immeuble de Max baptisé « Les Magnolias » comme la rue du PDG.
8. **Sept audios déjà produits dorment** dans `media/out/audio` sans être branchés (dont un vocal de Camille de 1 min 52 et l’annonce de répondeur de Max).

---

## 1. Inventaire chiffré de l’existant

Compté dans le code (`content.ts`, `extra/messaging.ts`, `extra/system.ts`, `world.ts`, `projection.ts`, `phone.tsx`, `messages.tsx`) et vérifié dans l’état projeté d’une vraie partie (`shots/h1-state.json`, `shots/e6-state.json`).

| Appli | Au déverrouillage | Ajouts pendant la partie | Écrits par Max | Plus ancien élément |
|---|---|---|---|---|
| Messages (SMS) | 5 fils : avocat 1 (+1 à 2 s), Maman 7, LASAGNES-PROMO 2, Luca 3, Mamie 3 = **16 messages** | ≈ 30 (avocat surtout) | 3 | dim. 22 nov. |
| WhatsUp | 6 fils : Camille 14, Jojo 9, Disco 8, Synergies 4, Nadège 3, Immeuble 4 = **42 messages** ; Gaëtan n’apparaît qu’à l’env. 6 (1 message) | ≈ 20 | 11 | lun. 23 nov. |
| Vocaux dans les fils | 7 (Maman 1, Camille 3, Jojo 2, Disco 1) | 0 | 0 | |
| Pièces jointes dans les fils | 3 (photo de Bruno, flyer, vidéo du micro) | 7 | 0 | |
| Téléphone · Contacts | **11** (+ « Ma fiche ») | 0 | | |
| Téléphone · Récents | 11 lignes : 7 côté serveur (`projection.ts:9-17`) + 4 codées dans le client (`phone.tsx:239-244`) | appels joués | | dim. 22 nov. |
| Téléphone · Messagerie | 7 messages vocaux | +2 (env. 3 et 4) | | dim. 22 nov. |
| WhatsUp · Appels | 4 lignes codées dans le client (`messages.tsx:1132-1137`) | 0 | | mar. 24 nov. |
| WhatsUp · Actus | 4 statuts texte + 3 chaînes, codés dans le client (`messages.tsx:1071-1076`, `1103-1108`) | 0 | | |
| Gmaille | **16 mails** (Principale 7, Promotions 6, Réseaux sociaux 3) | +4 de l’avocat | 0 envoyé | dim. 22 nov. |
| Gmaille · Envoyés / Brouillons / Corbeille | 0 / 1 (codé en dur, `gmaille.tsx:513`) / 0 | | | |

**Profondeur temporelle : six jours** (dimanche 22 → samedi 28 nov. 2026). Aucun élément plus ancien dans ces quatre applis, alors que Max a 32 ans, travaille chez Synergex depuis 9 ans et vit avec Camille.

**Ce que fait déjà bien l’existant** : ton juste (Maman, Mamie, Jojo, l’avocat), vocaux avec forme d’onde, vitesse ×1,5/×2 et transcription, indicateur « écrit… », « vu aujourd’hui à », coches bleues, réactions par appui long, archivées et filtres WhatsUp, balayage et snack « Annuler » dans Gmaille, clavier DTMF et numéros spéciaux (17, 112, 3615). Les fondations sont bonnes ; il manque la masse, le temps long et la cohérence.

## 2. Verdict : est-ce le téléphone d’un trentenaire ?

Non, pas encore. Le téléphone ressemble à un décor monté pour la semaine du crime :
- tout ce qui existe parle de l’intrigue ou de cette semaine-là ; aucun souvenir (anniversaire de Max, emménagement avec Camille, vacances, école de commerce, Noël) ;
- pas de bruit de fond : codes de vérification, banque, opérateur, livraisons, rendez-vous, démarchage, groupes de famille et d’amis, ex, chaînes transférées par Maman ;
- l’interface ne montre jamais l’usure : pas de non-lus d’une nuit entière, pas de fils en sourdine, pas de messages supprimés, pas de réponses citées, pas de réactions d’autrui, pas d’aperçus de liens, pas d’événements de groupe (« Kelly vous a ajouté »).

Ordre de grandeur visé (objectif de conception, pas une statistique) : 35 fils environ, 400 à 600 messages remontant jusqu’à 2019, 50 contacts, 40 appels sur deux mois, 70 mails dont 10 envoyés.

---

## 3. Constats P0

### P0-1 · Les jours de la semaine ne sont jamais reconnus
- **Où** : `src/client/apps/messages.tsx:45-54` (`WEEKDAYS`), `63-78` (`parseAt`). Effets dans `messages.tsx:80-99` (tri, `listTime`), `phone.tsx:106-115` et `250-258` (Récents, Messagerie), `gmaille.tsx:265-279` (`mailKey`, `mailTime`).
- **Constat** : `/^Lun\.?\b/` échoue sur « Lun. 21:10 » : après le point vient une espace, il n’y a donc pas de frontière de mot ; la regex retombe sur « Lun » et laisse « . 21:10 », que `parseAt` classe à « −30 jours » avec le libellé brut. Vérifié avec node. Conséquences visibles (captures `h1-whatsup_w_camille_scrolltop.png`, `h1-telephone_recents_scrollend.png`, `h1-gmaille_scrollend.png`) :
  - fil de Camille : « Mar. 8:02 » s’affiche **avant** « Lun. 23:41 » (les éléments sont triés par identifiant) ;
  - aucun séparateur entre lundi et mardi ; les bulles affichent « Lun. 21:10 » au lieu de « 21:10 » ;
  - liste Messages : « Mar. 18:09 » au lieu de « mardi » ;
  - Récents : « Dim. 14:05 » listé avant « Mar. 10:05 » ;
  - Gmaille : lundi, mercredi, dimanche, mercredi, mardi, dans cet ordre.
- **Proposition** : sortir la lecture des dates dans un module partagé `src/shared/fiction-date.ts` (utilisable serveur et client), avec :
  - regex corrigées : `/^Lun\.?(?=\s|$)/` ;
  - prise en charge des dates absolues `2026-03-14 07:00` (indispensable pour l’historique, voir P1-1), relatives à `TODAY = 2026-11-28` ;
  - trois formateurs : `fmtList(at)` (iOS : « 7:02 », « Hier », « mardi », « 14/03/2026 ») ; `fmtSeparator(at)` (iMessage : « Sam. 14 mars à 07:00 » ; puce WhatsUp : « 14 mars 2026 ») ; `fmtMail(at)` (« 7:02 », « 26 nov. », date numérique pour une année passée).
  - Un petit test de non-régression (script node) sur une dizaine de chaînes réelles du scénario.

### P0-2 · Les Récents affichent l’heure réelle du joueur
- **Où** : `src/client/apps/phone.tsx:254` : `new Date(l.t).toLocaleTimeString(...)`.
- **Constat** : capture `e6-telephone_recents.png` : barre d’état « 7:03 », appels de la partie notés « 19:29 » (heure de la machine).
- **Proposition** : `fictionTime(state, l.t)` (déjà exporté par `src/client/game.tsx:210`). Mieux : que le serveur remplisse `at` à l’ajout dans `callLog` (`engine.ts:322`, `386`, `793`), comme il le fait pour les messages (`projection.ts:54`).

### P0-3 · Deux annuaires, deux numéros pour la même personne
- **Où** : `messages.tsx:24-37` (`phoneOf` local) contre `phone.tsx:16-28` (`NUMBERS`). Doublon aussi de `CONTACT_OF_THREAD` (`messages.tsx:10-22` et `phone.tsx:35-44`).
- **Constat** : Maman = « 06 18 44 27 91 » dans la fiche de Messages, « 06 39 98 52 61 » dans Téléphone (captures `h2-messages_t_maman_click_Fiche_de_Maman.png` et `h2-telephone_contacts_click_Maman.png`). Les numéros de `messages.tsx` (06 18…, 01 84…, 06 51…) sortent de la tranche fictive retenue par `phone.tsx:15` (06 39 98 / 03 53 01) : ils peuvent appartenir à de vraies personnes.
- **Proposition** : une seule source côté serveur. `Contact` reçoit `phones: { label: "mobile" | "domicile" | "bureau"; number: string }[]`, `Thread` reçoit `contact?: string`. Supprimer `phoneOf` et les deux `CONTACT_OF_THREAD` du client ; tout passe par `state.contacts` et `thread.contact`.

### P0-4 · Appeler le groupe « Synergie Disco Night » appelle Jojo
- **Où** : `messages.tsx:19-20` (`"w-disco": "jojo"`, `"w-synergies": "nadege"`), utilisé par `messages.tsx:1224-1235`.
- **Constat** : capture `h2-whatsup_w_disco_click_Appel_vocal.png` : l’icône téléphone du groupe ouvre un appel avec Jojo (« Frérot ! T’es où ? »), journal compris.
- **Proposition** : pour un groupe, pas d’appel lancé. Toast : « Appel de groupe à 87 ? Même Steven n’ose pas. » (le texte existe déjà, `messages.tsx:1228`). Avec `thread.contact` (P0-3), la table disparaît.

### P0-5 · Les heures « à révéler au glissement » dépassent à droite
- **Où** : `messages.css:51` (`.im-swipetime { right: -58px }`), `messages.css:43` (`.im-scroll` sans `overflow-x`).
- **Constat** : un « 1 », « 6 » ou « 7 » tronqué longe le bord droit de chaque fil iMessage (captures `h1-messages_t_maman.png`, `h1-messages_t_avocat.png`).
- **Proposition** : `.im-scroll { overflow-x: hidden }` et `.im-conv { overflow: visible }` ; garder le décalage du glissement.

### P0-6 · Vocaux WhatsUp : durée et heure superposées
- **Où** : `messages.tsx:390-399` (`wa-vmeta`) et `1291-1294` (`wa-meta`) ; `messages.css:263` (`.wa-meta { float: right; margin: 8px 0 -4px 10px }`) et `272-283`.
- **Constat** : « 3:47 » et « 7:58 » se chevauchent sous la forme d’onde (capture `h1-whatsup_w_camille.png`).
- **Proposition** : `.wa-b.voice .wa-meta { position: absolute; right: 10px; bottom: 6px; float: none; margin: 0 }`, durée seule sous l’onde à gauche, lien « Afficher la transcription » sur sa propre ligne avec `padding-right` pour libérer l’heure.

### P0-7 · Jojo annonce l’afterwork un mercredi
- **Où** : `src/server/scenario/extra/messaging.ts:173-181` (`mail-mutuelle-flandres`, `at: "Mer. 15:44"`).
- **Constat** : « Ce soir c’est l’afterwork. Je sors la chemise. » Or l’afterwork a lieu vendredi (calendrier `system.ts:111`, « Hier » partout ailleurs). Capture `h1-gmaille_mail_mutuelle_flandres.png`.
- **Proposition** : `at: "Hier 15:44"`, ou garder mercredi et écrire « Vendredi c’est l’afterwork. Je sors la chemise. Je l’ai déjà sortie, en fait. Elle m’attend. »

### P0-8 · Récents et messagerie se contredisent
- **Où** : `phone.tsx:239-244` (`DECOR_RECENTS`), `projection.ts:9-17` (`STATIC_CALLS`), `extra/messaging.ts:74-109` (messages vocaux), `world.ts:38`, `content.ts:84`.
- **Constat** :
  - Synergex « Hier 18:52 » apparaît **pris** (blanc) alors qu’il a laissé un message vocal à 18:52 ;
  - aucun appel manqué ne correspond aux vocaux de Jojo (6:12), Camille (hier 21:15) et Mamie (dim. 16:20) ; à l’inverse le manqué de Jojo (6:41) n’a pas de vocal ;
  - deux manqués du dentiste (mar. 9:04 et 10:05) côté serveur et côté client ;
  - Maman : « 14 appels » (lock screen, SMS de 6:52, Récents ×14) mais son vocal de 6:57 et l’audio orphelin `b3-mam-voc1` disent « quinze ».
  - Les vocaux arrivés en cours de partie (`messaging.ts:211`, `214`) n’ajoutent aucun appel manqué.
- **Proposition** : une seule liste côté serveur (supprimer `DECOR_RECENTS`), chaque vocal adossé à un appel manqué à la même heure, Maman ×15 (dernier à 6:57, notification de verrouillage « 15 appels manqués »). Effet moteur `{ missedCall: "maman" }` livré avec chaque vocal en cours de partie. Liste complète en §6.5.

---

## 4. Constats P1 (profondeur et réalisme)

### 4.1 Modèle de données : prérequis

**P1-1 · Le format `at` ne permet pas de remonter dans le temps.** `parseAt` ne connaît que « H:MM », « Hier », « Avant-hier » et les abréviations de jours ; « 12/09/2024 14:02 » serait lu comme « Aujourd’hui, sans heure » (`messages.tsx:76` : une chaîne qui commence par un chiffre n’est pas rejetée). Prérequis de tout l’historique : format ISO local `YYYY-MM-DD HH:MM` (P0-1).

**P1-2 · Le modèle de message est trop pauvre pour imiter de vrais fils.** `MsgItem` (`src/shared/types.ts:51-64`) n’a que texte, pièces jointes, vocal, `tag`, `by`. Ajouter (tous optionnels, rétrocompatibles) :

```ts
unread?: boolean;                       // non lu au déverrouillage (nuit passée sans toucher au téléphone)
reactions?: { emoji: string; from: string }[];   // réactions d’autrui, visibles sur la bulle
replyTo?: string;                       // id du message cité : bloc de citation au-dessus du texte
deleted?: "me" | "them";                // « Vous avez supprimé ce message » / « Ce message a été supprimé »
system?: string;                        // ligne de groupe : « Kelly vous a ajouté »
link?: { url: string; site: string; title: string; desc?: string; media?: string }; // aperçu de lien
forwarded?: 1 | 5;                      // « Transféré » / « Transféré plusieurs fois »
edited?: boolean;                       // « Modifié »
call?: { video?: boolean; missed?: boolean; dur?: string };  // bulle d’appel WhatsUp
poll?: { q: string; options: { label: string; votes: number; mine?: boolean }[] };
big?: boolean;                          // emoji seul, en grand
failed?: boolean;                       // « Non distribué » (point d’exclamation rouge)
```

`Thread` (`types.ts:254-262`) : `contact?`, `sms?` (bulles vertes, pas d’accusé de lecture), `noReply?` (expéditeur alphanumérique), `unknown?` (expéditeur inconnu), `filter?: "transactions" | "promotions" | "indesirables"`, `muted?`, `pinned?`, `archived?`, `draft?`, `deletedAt?` (« Récemment supprimés »).
`MailItem` (`types.ts:76-85`) : `read?`, `box?: "inbox" | "sent" | "drafts" | "trash" | "spam"`, `to?`, `labels?`, `thread?: { from; fromAddr; at; body }[]`, `layout?: "plain" | "newsletter" | "receipt" | "invite" | "notif"`, `blocks?` (voir P1-16).
`Contact` (`types.ts:348-355`) : `phones`, `email?`, `birthday?`, `address?`, `notes?`, `favorite?`, `greeting?` (annonce de répondeur), `avatar?` (id de média).
`CallLogEntry` (`types.ts:338-346`) : `at` (date de fiction), `app?: "phone" | "whatsup"`, `video?`, `count?`, `dur?`, `label?: "mobile" | "domicile" | "bureau"`.

**P1-3 · Données codées dans le client.** `WA_STATUS`, liste d’appels WhatsUp, chaînes, `DECOR_RECENTS`, `FAVORITES`, `IM_PINNED`, `WA_PINNED`, `WA_ARCHIVED`, `infoLine`, annuaires (`messages.tsx:596`, `875-876`, `583-592`, `1071-1137` ; `phone.tsx:16-56`, `239-244`). Tout le contenu de fiction doit vivre dans `src/server/scenario/` pour n’avoir qu’une vérité ; le client ne garde que les gags d’interface (toasts).

### 4.2 Messages (iMessage)

**P1-4 · Aucun non-lu après une nuit blanche.** `unreadIn` (`messages.tsx:101-103`) ignore tout ce qui est livré au déverrouillage (`base = unlockedAt + 1500`, `messages.tsx:241`, `603`). Au réveil d’un vrai téléphone, tout ce qui est arrivé après 0 h 30 serait non lu : Maman (6:51–6:58), Camille (2:14), Jojo (6:40), mails de 0:31 et 6:31. **Proposition** : `unread: true` sur ces éléments ; `unreadIn` compte `m.t > base || m.unread`, en respectant `seen`. Les pastilles s’allument dès l’ouverture des applis, comme après une vraie nuit. Hors périmètre direct mais lié : l’écran verrouillé (`world.ts:36-41`) gagnerait à regrouper ces non-lus (« Messages · 6 notifications », « WhatsUp · 9 messages dans 4 discussions »).

**P1-5 · Tous les fils se ressemblent : bleus, avec accusé « Lu ».** Mamie, l’épicier, l’avocat (inconnu jusqu’à ce matin) et les expéditeurs commerciaux écrivent par SMS. **Proposition** : `sms: true` → bulles envoyées vertes `#1e7e34` (texte blanc 5,1:1 ; le vert iOS `#34c759` ne donne que 2,2:1, refusé par `DESIGN-SYSTEM.md` §4), placeholder « SMS », en-tête de fil « Message texte · SMS », aucun « Lu ». `noReply: true` (Frit Mobile, Crédit Crédule…) → champ remplacé par « L’expéditeur ne prend pas en charge les réponses. ». Corriger aussi « Lu à Dim. 14:02 » (`messages.tsx:764`) : c’est l’heure d’envoi de Max, pas de lecture ; afficher « Lu dimanche » ou rien pour un SMS.

**P1-6 · Pas de filtres ni de rubriques iOS.** Le bouton « Modifier » (`messages.tsx:666-673`) ne fait qu’un toast. **Proposition** : remplacer par « Filtres » (feuille) : Tous les messages, Expéditeurs connus, Expéditeurs inconnus, Transactions, Promotions, Indésirables, Récemment supprimés (« Sabrina 🚫 » y attend 23 jours avant suppression définitive). La liste principale n’affiche que les expéditeurs connus, en-tête « Expéditeurs inconnus (3) ».

**P1-7 · Brouillons.** iOS affiche « Brouillon » en rouge dans l’aperçu. Un brouillon dans le fil de Nadège : « Nadège, je voudrais contester mon » (non envoyé, hier 19:01). Rendu : ligne « Brouillon : » rouge dans la liste et texte préchargé dans le champ.

### 4.3 WhatsUp

**P1-8 · Groupes sans vie de groupe.** « Synergie Disco Night » (87 membres) ne compte que 8 messages au déverrouillage et aucun événement de groupe. **Proposition** : lignes `system` (« Kelly a créé le groupe », « Kelly vous a ajouté », « Nadège a retiré Maxime Duroc », « Kelly a ajouté Maxime Duroc »), sondage, réponses citées, réactions, « Ce message a été supprimé », icône 🔕 sur les groupes en sourdine et compteur gris au lieu de vert. Contenu en §6.4.

**P1-9 · Appels, statuts et chaînes figés.** Les 4 appels (`messages.tsx:1132-1137`) ne correspondent à aucune bulle d’appel dans les fils ; les statuts sont du texte tronqué (« Afterwork de l’ann… »). **Proposition** : appels WhatsUp servis par le serveur (`callLog` avec `app: "whatsup"`), et pour chacun une bulle `call` dans le fil (« 📞 Appel vocal manqué · 2:13 » chez Camille). Statuts avec médias déjà produits (`dance-1`, `buffet`, `jm-bruno`) et texte en pleine largeur, horodatés ; barre de progression animée (5 s) au lieu d’un bouton fixe.

**P1-10 · Fiche contact vide.** « Médias, liens et docs : 0 » chez Camille (`messages.tsx:515`). **Proposition** : compter et afficher en grille les médias de l’historique (photos de Biscotte, liens), avec « 1 284 » en clin d’œil si l’on veut, et une ligne « Groupes en commun » (Famille, Synergies…).

**P1-11 · Le fil de Gaëtan n’existe qu’à l’enveloppe 6 alors que le journal WhatsUp montre un appel de Gaëtan mardi** (`messages.tsx:1136`). Le beau-frère avec qui Max a passé la soirée n’a aucun historique. **Proposition, décision Rocma** : le document dit « Gaëtan, pour la première fois » (`messagesFilJeu`). Lecture possible : premier message de la nuit. Si Rocma valide, un historique banal (trains, tisane, Noël) rend le fil crédible sans rien désigner (§6.4). Garde-fou : rien sur sa nuit, sur Julie, sur une voiture.

### 4.4 Téléphone

**P1-12 · Seuls 6 contacts sur 11 sont joignables, et des dialogues sont du code mort.** `world.ts:28-32` met Luca, Mamie, Nadège, le dentiste et le syndic en `callable: false` ; le client affiche une alerte iOS (`phone.tsx:49-55`, `132-135`) et n’appelle jamais le serveur. Leurs dialogues `calls.ts:78-110` ne sont donc jamais joués. Un vrai téléphone sonne, puis tombe sur une messagerie. **Proposition** : tous joignables ; dialogue générique côté serveur depuis `contact.greeting` (« Messagerie » puis l’annonce) ; garder les alertes iOS pour les numéros composés au clavier qui ne sont pas attribués.

**P1-13 · Un appel sortant décroche instantanément.** `engine.ts:758-766` met `state: "active"` et `answeredAt: now`. **Proposition** : phase « appel… » côté client de 2 à 4 s (tonalité de retour avec `sound.ts`, avatar pulsé), puis répliques. Le chrono part au décroché.

**P1-14 · Refuser ou manquer un appel ne laisse aucune trace chez l’appelant.** `engine.ts:318-323` et `788-794` ajoutent seulement un manqué. **Proposition** : `onMissed: string` par appel entrant, un message vocal livré 20 s après. Maman : « Mon loulou tu m’as raccroché au nez ? Ou c’est le réseau ? J’ai allumé un cierge pour le réseau aussi. 🙏 ». Et le bouton « Message » de l’écran entrant (`phone.tsx:678`) doit vraiment poster « Je ne peux pas parler, je suis en garde à vue. » dans le fil de l’appelant (nouvelle action `call-decline` avec `reply: true`).

**P1-15 · Annonce de répondeur incohérente et audio inutilisé.** `phone.tsx:430` : « Message d’accueil actuel : « Gné ? ». Enregistré à 1 h 52 ». À 1 h 52, Max est assommé ou embarqué (chronologie : batte juste après 1 h 30) ; la blague laisse croire qu’il a touché son téléphone à ce moment-là, ce qui brouille l’heure d’arrivée (code de l’env. 2). L’audio `media/out/audio/vm-annonce.m4a` (« Salut, c’est Max. Je suis sûrement en réunion de synergie transverse, ou alors je fais semblant… ») existe et n’est pas branché. **Proposition** : « Accueil vocal » joue `vm-annonce` et affiche « Enregistré le 03/09/2019 ». La route `/media/audio:<id>` exige que l’id soit livré (`src/app/api/games/[code]/media/[id]/route.ts:31`) : livrer au déverrouillage un élément `vm-annonce` rangé hors des fils (fil technique `greeting`), ou autoriser cet id explicitement.

### 4.5 Gmaille

**P1-16 · Mails tous en texte brut.** Newsletters, reçus, invitations et notifications ressemblent à des lettres. **Proposition** : `layout` rendus en HTML/CSS dans une « carte » claire (les mails HTML gardent souvent leur fond blanc) :
- `newsletter` : bandeau de marque (couleur, logotype en texte stylé), visuel (média ou dégradé), titre, bouton d’appel à l’action, pied « Se désabonner · Pourquoi ai-je reçu ce mail ? » ;
- `receipt` : tableau des lignes, total, n° de commande, adresse de livraison ;
- `invite` : carte d’agenda (date, lieu) et puces « Oui · Peut-être · Non » (Max a coché « Non » à tous les « Jeudis Synergy », motif de licenciement) ;
- `notif` (Facebouc, Instagrim, LinkedOut) : avatar, phrase, bouton « Voir la publication ».

**P1-17 · Envoyés, Corbeille et Spam vides, un seul brouillon codé en dur.** `gmaille.tsx:148` renvoie `false` pour ces boîtes, `gmaille.tsx:225-234` code le brouillon. Un « RE: RE: RE: » sans fil, et Envoyés dit « Rien n’est parti de cette cellule ». **Proposition** : `box` côté serveur, contenu en §6.6 ; ajouter « Spam » au tiroir ; libellés personnels (« Appart », « Synergex », « Impôts (ne pas ouvrir) »).

**P1-18 · Tous les mails sont non lus, même ceux de dimanche.** `gmaille.tsx:115`. **Proposition** : `read: true` par défaut pour tout ce qui précède vendredi 18 h, ainsi que pour la lettre de licenciement (Max l’a lue : il hurle à 19:05) ; restent non lus LinkedOut (23:47), Instagrim (0:31), Facebouc (6:31) et les mails de l’avocat.

**P1-19 · Pas de conversations.** « RE: RE: RE: Ton imprimante » n’a qu’un message. **Proposition** : `thread` → messages précédents repliés (« 3 autres messages »), compteur « moi, Jojo 4 » dans la liste.

### 4.6 Cohérence du monde

**P1-20 · Deux Luca.** Le document fait de Luca « Lasagne » le neveu Corleoni qui vend des « bonbons » ; Kelly écrit « tu lui dois 20 balles pour les bonbons » (`content.ts:155`), fausse piste voulue par le document (« laisse penser que Max s’est drogué »). Or le téléphone contient « Luca · épicerie », qui range des « bonbons acidulés » (`system.ts:63-70`, `messaging.ts:31-33`, `44`, `49`, `world.ts:9`, `17`, `28`, `calls.ts:78-84`, `275`, `phone.tsx:50`). Le joueur lit la phrase au premier degré et la fausse piste tombe. **Proposition** : renommer l’épicier « Hervé · épicerie » partout (id `herve`, `t-herve`, `herve@courses-tilleuls.fr`).

**P1-21 · Max habite « Les Magnolias », comme le PDG.** Groupe « Immeuble Les Magnolias » (`world.ts:17`), « Syndic Les Magnolias » (`world.ts:32`, `system.ts:35`, `calls.ts:107`, `279`), `luca@courses-magnolias.fr`. Le PDG habite « 15 allée des Magnolias » et Facebouc a « Voisins Vigilants – Les Magnolias ». Le joueur peut croire que Max vit à côté de la victime ; alors pourquoi Kelly lui donne-t-elle l’adresse, écrite sur sa main ? **Proposition** : résidence de Max = « Résidence Les Tilleuls » (groupe « Immeuble Les Tilleuls 🏢 », « Syndic Les Tilleuls », `contact@tilleuls-syndic.fr`). À signaler à l’agent social : Mme Khelifi et Luca commentent aussi dans le groupe Facebouc des Magnolias (`extra/social.ts:25-29`, `facebouc.tsx:58`).

**P1-22 · Sept audios produits mais jamais branchés.** `media/out/audio/` contient `b3-cam-voc1` (1:52), `b3-cam-voc2` (0:38), `b3-mam-voc1` (1:12), `b3-jo-voc1` (0:46), `b3-av-voc1` (0:34), `vm-annonce` (0:11), `vm-maman` (0:16) ; aucun id correspondant dans `src/`. Transcriptions dans `media/src/audio/durations.json`. Le fichier est servi par `/media/audio:<id du message>` : il suffit de créer des messages portant ces ids. Placement proposé en §6.4, §6.5 et §6.7. À noter : `b3-mam-voc1` dit « Quatre-vingt-dix ans » pour Mamie alors que son adresse est `josette.duroc1938@…` (88 ans) : passer l’adresse à `josette.duroc1936@valmont-net.fr`. Il cite aussi « ton oncle Bernard » et « ta tante Josiane » : à créer dans les contacts (§6.2).

**P1-23 · Le planning de Camille contredit ses vocaux.** Mail « Nuits : mardi, vendredi, samedi » (`messaging.ts:158`) ; vocal de lundi 23:41 « je suis en pause » ; vocal d’hier 7:58 « je sors de garde ». **Proposition** : « Nuits : lundi, jeudi, vendredi. Oui, vendredi. Oui, celui de ton afterwork. Oui, encore. »

---

## 5. Constats P2 (finition)

| # | Où | Constat | Proposition |
|---|---|---|---|
| P2-1 | `phone.tsx:189-199`, `258-266` | Défilé, le petit titre « Récents » chevauche le contrôle « Tous · Manqués » (capture `h1-telephone_recents_scrollend.png`) | Pas de petit titre quand `left` est un contrôle segmenté ; centrer le contrôle |
| P2-2 | `phone.tsx:501-540`, `phone.css:89` | La fiche contact masque la barre d’état (l’heure disparaît) | Ajouter `<StatusBar />` en tête de `.ph-card` |
| P2-3 | `phone.tsx:220`, `309` | « + » (ajouter un favori, nouveau contact) ouvre la fiche de Jojo | Feuille « Nouveau contact » ; « Enregistrer » → toast « Pas de nouveaux amis en garde à vue. » |
| P2-4 | `phone.tsx:284`, `472`, `523`, `665` | « domicile / mobile / bureau » déduits de noms codés en dur : syndic « mobile », Synergex « domicile », Mamie « mobile » dans la messagerie, tout appel entrant « mobile » | Lire `label` du numéro composé (`Contact.phones`) |
| P2-5 | `world.ts:23`, `26` | Note de fiche « Mobile » chez Maman et Gaëtan | Notes réelles (§6.2) |
| P2-6 | `gmaille.tsx:338` | Aperçu « Maxime, » (salutation non filtrée) | Filtrer toute ligne de moins de 25 caractères finissant par une virgule |
| P2-7 | `gmaille.tsx:435`, `444` | Date brute « Mer. 15:44 » dans l’en-tête et les détails | « 25 nov. » en tête, « mer. 25 nov. 2026, 15:44 » dans les détails |
| P2-8 | `messages.tsx:1097` | Vignettes de statut tronquées (« Quand la synergie … ») | Texte réduit en `font-size` pour tenir dans le cercle, sans points de suspension |
| P2-9 | rendu de tous les textes | « ? » et « ! » orphelins en début de ligne (« vestiaire / ? », capture `h1-whatsup_w_disco_scrolltop.png`) ; le contenu utilise des espaces ordinaires | Fonction d’affichage `frTypo()` qui remplace l’espace avant `? ! : ;` et à l’intérieur de « » par une espace fine insécable (U+202F) |
| P2-10 | `world.ts:401-409` | Pas de réponse automatique chez Hervé, Mamie, Nadège, Immeuble | Hervé : « Je vous lis entre deux clients. Votre mère a encore sonné. » Mamie : « QUI EST CE ? » puis « Ah c’est toi. Bisous. » Nadège : « Je suis en entretien d’alignement. Rends ton badge lundi. » |
| P2-11 | `messages.tsx:675-705` | « Nouveau message » ne propose que les fils existants (« Max ne connaît pas grand monde. ») | Proposer tous les contacts ; un contact sans fil ouvre un fil vide « Message texte · SMS » |
| P2-12 | `content.ts:105` | Vocal de Camille à 2:14 : « Je sors de garde » alors qu’elle est de garde « jusqu’à 8 h » | Transcription « Je sors deux minutes du service » (l’audio dit « Je sors de garde » : à réenregistrer, ou laisser) |
| P2-13 | `messages.tsx:1074` | Statut de Maman « Partagez si vous aimez votre fils » doublonne le post Facebouc | « Bon samedi 🌹🙏 Il pleut à Valmont mais pas dans nos cœurs » |
| P2-14 | `world.ts:6`, `25` | L’avocat (« Numéro inconnu » sur l’écran verrouillé) est déjà dans les contacts de Max | Fiche : « Ajouté aujourd’hui à 7:03 » ; ou titre du fil « +33 6 39 98 00 64 » avec « Peut-être : Hubert Lacombe-Fontaine » jusqu’au premier message envoyé |
| P2-15 | `phone.tsx:57-63`, `340-403` | Clavier : pas de numéro de messagerie | « 888 » ouvre l’onglet Messagerie ; `*#06#` affiche « IMEI : 35 4747 4747 4747 0 (comme les cafés) » |
| P2-16 | `phone.tsx:665` | Appel entrant sans mention d’appli | « Audio WhatsUp… » quand l’appel vient de WhatsUp (Camille, Jojo) |

---

## 6. Contenu à ajouter

### 6.1 Règles d’écriture et garde-fous

**Ton** : celui de l’existant (Maman en 🙏, Mamie en majuscules, Jojo « frérot », Kelly « 😂😂 », Steven « 🚀 », l’avocat « Veuillez agréer… »). Messages courts, fautes de frappe rares mais présentes chez Maman et Jojo, vraie ponctuation chez Camille.

**Ce qu’il ne faut jamais écrire dans ces quatre applis** (sauf ce qui existe déjà au bon moment) :
1. Les solutions et leurs pistes directes : « Enzo », « La Bestia », « SUV jaune / violet », toute plaque ou chaîne au format `AB-123-CD`, « DingDong », « gerard1951 », « Burger Titan », « boulevard Foch », « 212 », « radar », « frein à main », « Gaëtan au volant ».
2. Julie : aucun contact, aucun message, aucun groupe où elle écrit ; jamais « foulard léopard », « Marchal », « Julie M. », « lâcher-prise », « coach bien-être ». Le lien Julie → Gaëtan doit rester celui du message de 19 h 20.
3. Rien qui date l’activité de Max entre 0 h 20 et 7 h 02 : aucun message, appel ou paiement émis par Max, aucun péage, carburant, course de taxi, VTC, GPS, ni notification de géolocalisation. Le code de l’env. 2 repose sur 0 h 30 + 1 h 05.
4. Aucun contact « Taxi » (Julie s’enfuit en taxi à 21 h 40).
5. Pas de nombre à 4 chiffres ressemblant à une heure (codes HHMM). Les codes de vérification font 6 chiffres, écrits « 718 402 ».
6. Gaëtan : rien sur sa nuit avant l’env. 6 ; les messages de Camille à son sujet restent anodins jusqu’à l’env. 5 (consigne du document).
7. Groupe « Synergie Disco Night » : aucun message de fond postérieur à 0 h 40, sinon le message de Dédé (0 h 41, livré à l’env. 5) s’intercalerait sous des messages plus tardifs.
8. Pas de média `mariage` avant l’env. 6, ni de média d’Enzo ou de la Bestia.
9. Numéros : uniquement `06 39 98 xx xx` (mobiles) et `03 53 01 xx xx` (fixes), via l’annuaire unique.
10. Marques : seulement les parodies ci-dessous.

**Marques parodiques retenues** : Frit Mobile (opérateur), Crédit Crédule (banque), Lydie (paiement entre amis), Livreroo (repas), Colissimal (colis), Doctolibre (rendez-vous médicaux), Le Bon Coing (petites annonces), TuTube (vidéos), Netflouze (séries), Trop Bon Pour Partir (anti-gaspi), IKÉO (meubles), Décathlouf (sport), Tindeur (rencontres), France Turbin (emploi), Mutuelle Klaxon (assurance auto), Immo Nord Clé (agence), iClou (stockage), TacToc (vidéos courtes). Existants : Wizh, Mousse & Moi, Disco & Paillettes, LinkedOut, Facebouc, Instagrim.

**Dates** : aujourd’hui = samedi 28 nov. 2026 ; hier = vendredi 27. Anniversaire de Max : 14 mars (né en 1994, document). Mamie : 90 ans demain, dimanche 29.

### 6.2 Répertoire : 39 nouveaux contacts (50 au total)

Format : id · nom affiché · numéro(s) · note de fiche · au téléphone (`greeting`, ou dialogue).

**Famille** (à aligner avec la bible)
| id | Nom | Numéro | Note | Au téléphone |
|---|---|---|---|---|
| `bernard` | Tonton Bernard | 06 39 98 61 02 | Répond 👍 à tout. Même aux faire-part. | « Oui ? … Ah, c’est le répondeur. Bernard. Rappelez. » |
| `josiane` | Tatie Josiane | 06 39 98 61 17 | Salade de riz. Saint Expédit. Dans cet ordre. | « Josiane. Je suis à la messe, ou au marché. Priez pour moi, je prie pour vous. » |
| `laura` | Laura (cousine) 🎬 | 06 39 98 61 33 | Fait des TacToc. Ne pas la laisser filmer Mamie. | « C’est Laura, laisse un vocal, je déteste les appels 😭 » |
| `chantal` | Chantal (maman de Camille) | 03 53 01 77 31 (domicile) | Appeler avant 21 h. Ne jamais critiquer son gratin dauphinois. | « Vous êtes bien chez Chantal Delattre. Parlez après le bip, et articulez. » |
| `josette` | Mamie Josette (existe) | + mobile 06 39 98 19 36 « portable à clapet, éteint » | Elle décroche à la troisième. Parler fort. | existe |
| `maman` | Maman 🙏 (existe) | + domicile 03 53 01 52 61 | Anniversaire : 12 juin. Appeler le dimanche, sinon cierge. | existe |

**Amis**
| id | Nom | Numéro | Note | Au téléphone |
|---|---|---|---|---|
| `martine` | Martine (maman de Jojo) | 03 53 01 14 70 | Appeler quand Jojo ne répond pas. Donc souvent. | « Vous êtes bien chez Martine et Jordan. Jordan n’est pas là. Moi je suis à l’aquagym. » |
| `jojo-old` | Jojo (ancien n° – NE PLUS UTILISER) | 06 39 98 14 08 | Tombé dans la Deûle. Il dit que c’était un lac. | sys : « Le numéro que vous avez demandé n’est plus attribué. » |
| `thomas` | Thomas EDC | 06 39 98 20 16 | Promo 2016. Le toboggan, c’était lui. | « Yo c’est Thomas. Laisse un message. Ou mieux : viens au bar. » |
| `pauline` | Pauline EDC | 06 39 98 20 17 | Organise les retrouvailles depuis 2017. Aucune n’a eu lieu. | « Pauline ! Je rappelle vite, promis 💛 » |
| `remi` | Le Grand Rémi (BDE) | 06 39 98 20 18 | Doit 40 € au BDE depuis 2016. | « Rémi. Si c’est pour les 40 €, je suis à l’étranger. » |
| `raph` | Raph (coloc 2016) | 06 39 98 20 19 | A gardé ma poêle. Et mon vélo. | « Raph. Je rends rien. Bip. » |
| `jeanmi` | Jean-Mi (five du jeudi) | 06 39 98 33 05 | Gardien de but. Et de rancune. | « Jean-Mi. Si t’annules encore jeudi, je le sais déjà. » |
| `sabrina` | Sabrina 🚫 | 06 39 98 44 44 | Ne pas répondre. Sauf anniversaire. | « Coucou c’est Sabrina, laisse un message 🙂 » |

**Synergex**
| id | Nom | Numéro | Note | Au téléphone |
|---|---|---|---|---|
| `kelly` | Kelly Compta 😂 | 06 39 98 66 21 | Notes de frais : 3 à 6 mois. Stories : instantané. | « C’est Kelly 😂 Laisse un vocal, je réponds en story. » |
| `steven` | Steven (stagiaire) | 06 39 98 66 42 | Ne pas accepter sur LinkedOut. | « Hello, c’est Steven, Growth Mindset. Ce répondeur est une opportunité. Laissez votre pitch. » |
| `gilles` | Gilles (retraité Synergex) | 03 53 01 63 12 | Parti en 2025 avec la machine à café. Légende. | « Gilles, retraité. Je ne rappelle plus personne, c’est le principe. » |
| `support-it` | Support IT Synergex | 03 53 01 47 00 | Avez-vous essayé de redémarrer ? (Oui.) | robot : « Votre ticket est important pour nous. Votre badge, en revanche, est désactivé. » |
| `max-pro` | Max (ligne pro – coupée) | 03 53 01 47 31 | Ligne Synergex. Coupée hier, 18 h 48. | sys : « Ce numéro n’est plus attribué. » |

**Santé, animaux**
| id | Nom | Numéro | Note | Au téléphone |
|---|---|---|---|---|
| `generaliste` | Dr Ramirez (généraliste) | 03 53 01 32 44 | Ordonnance : « moins de café ». Ignorée. | « Cabinet fermé le samedi. En cas d’urgence, le 15. En cas de café, rien. » |
| `kine` | Kiné – Mme Roussel | 03 53 01 32 58 | Dos : « posture de synergie ». | messagerie |
| `pharmacie` | Pharmacie du Beffroi | 03 53 01 32 70 | La pharmacienne connaît Maman. Tout se sait. | « Pharmacie du Beffroi, ouverte de 9 h à 19 h. Maman est déjà passée. » |
| `veto` | Clinique des 4 pattes (Biscotte) | 03 53 01 44 18 | Biscotte : 5,2 kg. « Un peu ronde. » Ne pas lui dire. | « Clinique des 4 pattes, garde le dimanche. Si votre chat vous méprise, c’est normal. » (lieu déjà dans Mapz, `world.ts`) |

**Maison, services**
| id | Nom | Numéro | Note |
|---|---|---|---|
| `herve` | Hervé · épicerie (renommé de Luca) | 06 39 98 20 20 | En bas de l’immeuble. Garde les plats de Maman. |
| `khelifi` | Mme Khelifi (3e) | 06 39 98 52 03 | Note, date, soupire. |
| `pelletier` | M. Pelletier (RDC) | 03 53 01 52 00 | Le paillasson. |
| `gardien` | Gardien – Résidence Les Tilleuls | 03 53 01 52 10 | Lundi : poubelles. Mardi : reproches. |
| `agence` | Immo Nord Clé (bail) | 03 53 01 90 40 | Caution : 1 280 €. Jamais revue. |
| `garage` | Garage Pignon (Clio) | 03 53 01 80 11 | CT 2026 passé. De justesse. |
| `assurance` | Mutuelle Klaxon (Clio) | 03 53 01 80 40 | Bonus 0,72. Le seul bonus de Max. |
| `banque` | Sandrine – Crédit Crédule | 03 53 01 90 12 | Dit « on va regarder ensemble » et raccroche. |
| `mairie` | Mairie de Valmont | 03 53 01 10 00 | Carte d’identité à retirer depuis août. |
| `frit` | Frit Mobile – Service client | 03 53 01 99 99 | robot : « Pour parler à un conseiller, tapez 1. Il n’y a pas de conseiller. » |
| `boulangerie` | Au Levain de Valmont | 03 53 01 72 15 | Ouverte le dimanche (lieu Mapz existant). |
| `pizzeria` | Pizzeria Bella Valmont ⭐ | 03 53 01 72 30 | La 4 fromages. Toujours la 4 fromages. |
| `kebab` | Kebab de la Gare | 03 53 01 72 44 | « Comme d’hab » = sauce samouraï. |
| `coiffeur` | Coiffeur Tif’Hair | 03 53 01 72 61 | Dégradé « synergie ». Plus jamais. |
| `serrurier` | Serrurier 24/7 (NE PAS RAPPELER) | 06 39 98 90 47 | 340 € pour ouvrir une porte pas fermée. |
| `plombier-1` | Kevin plombier (le bon) | 06 39 98 90 61 | |
| `plombier-2` | Kevin plombier (pas le bon) | 06 39 98 90 62 | A inondé le 2e. |
| `ikeo` | Mec du parking IKÉO | 06 39 98 90 70 | M’a aidé à porter la BOLLY. Je lui dois une bière. |
| `demarcheur` | NE PAS DÉCROCHER | 03 53 01 99 01 | Isolation à 1 €. 11 appels. |

**Favoris** : ❤️ Camille, Jojo le Boss, Maman 🙏, Mamie Josette (domicile), Pizzeria Bella Valmont.
**À éviter sans validation** : un contact « Luca 🍬 » créé hier soir (renforcerait l’idée que Max s’est drogué, au-delà de l’ambiguïté voulue par le document) ; tout contact « Julie ».

### 6.3 Messages (SMS) : nouveaux fils

Les heures sont au format ISO (P1-1). `nr` = `noReply`, `sms` = bulles vertes. Les fils marqués « Transactions » ou « Inconnus » vont dans les filtres (P1-6).

**Frit Mobile** (`nr`, Transactions)
- 2026-08-10 09:14 · « Frit Mobile : Bienvenue en Belgique 🇧🇪 ! Appels et SMS au tarif français. Les frites, en revanche, restent au tarif belge. »
- 2026-10-02 08:00 · « Frit Mobile : votre facture d’octobre (19,99 €) est disponible dans votre Espace Client. »
- 2026-11-02 08:00 · même texte, novembre.
- 2026-11-25 22:41 · « Frit Mobile : vous avez consommé 80 % de votre forfait 100 Go. Conseil : écoutez les vocaux de 4 minutes en accéléré. »

**Crédit Crédule** (`nr`, Transactions)
- 2026-11-05 06:12 · « Crédit Crédule : prélèvement LOYER RES. LES TILLEULS 640,00 €. Solde : 187,30 €. » (jamais « 212 », voir garde-fous)
- 2026-11-14 16:02 · « Crédit Crédule : votre code de sécurité est 718 402. Ne le communiquez à personne, pas même à votre conseillère. »
- 2026-11-25 12:31 · « Crédit Crédule : paiement de 34,90 € chez DISCO ET PAILLETTES accepté. »
- 2026-11-27 11:05 · « Crédit Crédule : votre solde est inférieur à 50 € (12,40 €). Pensez à l’alimenter. Ou à ne plus acheter de paillettes. »
- En partie (env. 3, silencieux) · « Crédit Crédule : virement reçu de SYNERGEX : SOLDE DE TOUT COMPTE, 3,12 €. »

**Doctolibre** (`nr`, Transactions)
- 2026-11-25 18:00 · « Rappel : RDV demain jeudi 26/11 à 14:30 avec Dr El Yazidi (chirurgien-dentiste), rue Pasteur. »
- 2026-11-26 14:52 · « Vous ne vous êtes pas présenté à votre RDV. Merci de prévenir la prochaine fois : un patient aurait pu profiter du créneau. Et de vos dents. »
- (cohérent avec `note-dentiste`, l’agenda et les appels manqués du cabinet)

**Colissimal** (`nr`, Transactions) — la lampe Wizh
- 2026-10-28 10:20 · « Colissimal : votre colis WIZH a quitté le pays d’origine. Il nous dira lequel. »
- 2026-11-19 07:58 · « Colissimal : votre colis est en cours d’acheminement. Jour 40. Il va bien. »
- 2026-11-26 13:12 · « Colissimal : votre colis n’a pas pu être livré : destinataire absent. (Vous étiez là. Nous aussi, presque.) »

**Livreroo** (`nr`, Transactions)
- 2026-11-24 21:04 · « Livreroo : Mehdi récupère votre commande chez Kebab de la Gare. »
- 2026-11-24 21:19 · « Livreroo : Mehdi est arrivé ! Il vous attend en bas. Il a l’air fatigué. Vous aussi, d’après la commande. »
- 2026-11-27 16:30 · « Livreroo : ce soir −30 % sur tout. Même sur la dignité. »

**Lydie** (`nr`, Transactions)
- 2026-11-08 20:01 · « Lydie : Jordan V. vous a envoyé 4,50 € : « kebab 2019, je paye mes dettes frérot ». »
- 2026-11-27 17:35 · « Lydie : Kelly C. vous demande 5,00 € : « Amende déguisement 😂 ». Payer · Refuser »

**Mairie de Valmont** (`nr`)
- 2026-08-10 10:00 · « Mairie de Valmont : votre carte nationale d’identité est disponible. Elle vous attend à l’accueil. »
- 2026-11-10 10:00 · « Mairie de Valmont : votre carte d’identité vous attend toujours. Elle s’ennuie. »

**Instagrim** (`nr`, code de connexion)
- 2026-09-18 23:47 · « 304 912 est votre code Instagrim. Ne le partagez avec personne, même pas avec un stagiaire. »

**+33 6 39 98 90 01** (Inconnus, puis Indésirables)
- 2026-11-21 09:33 · « COLISSIMAL : Votre colis est bloqué. Réglez 1,99 € de frais : colissimal-suivi.info » (aperçu de lien suspect, sans image)

**Hervé · épicerie** (ex-Luca, `sms`) : garder les 3 messages + l’envoi en cours de partie, et ajouter :
- 2025-06-02 18:20 · Hervé : « Bienvenue dans l’immeuble ! Votre amie a laissé les clés chez moi. Elle a aussi laissé un chat, mais lui est monté. »
- 2026-10-14 19:02 · Hervé : « Votre mère a déposé un gratin. Je l’ai mis au frais. Il fait la taille du frigo. »
- 2026-10-14 19:40 · Max : « Merci Hervé. Mangez-en, elle ne verra pas la différence. » · Hervé : « Elle verra. Elle voit tout. »

**Martine (maman de Jojo)** (`sms`)
- 2025-12-31 23:58 · « Bonne année Maxime ! Dis à Jordan de rentrer, le réveillon est fini depuis 3 jours. »
- 2026-06-21 11:12 · « Maxime c’est Martine. Jordan dit qu’il pirate la box. La box dit qu’il l’a cassée. Qui croire ? »
- En partie (env. 1, voir §6.7) · « Maxime, c’est Martine. Jordan n’est pas rentré. Il m’a envoyé la photo d’une dame très grande. Tu la connais ? Elle a l’air gentille mais elle a des mains de déménageur. »

**Chantal (maman de Camille)** (`sms`, à aligner avec la bible)
- 2025-12-25 10:12 · « Joyeux Noël Maxime. Camille dit que tu aimes le café, je t’ai pris une tasse. Elle fait 1 litre. »
- 2026-03-14 09:00 · « Bon anniversaire Maxime. Prends soin de ma fille. Et de son chat, surtout. »
- En partie (env. 2) · « Maxime, Camille m’a dit. Je n’ai jamais aimé tes chemises, mais je sais que tu ne ferais pas de mal à une mouche. Sauf à mes plantes. Courage. »

**Sabrina 🚫** (`sms`, fil dans « Récemment supprimés », supprimé le 2026-11-05)
- 2024-02-14 20:31 · Sabrina : « Joyeuse Saint-Valentin quand même 🙂 » · Max : « Merci. Toi aussi. Quand même. »
- 2025-03-14 10:02 · Sabrina : « Joyeux anniversaire Max. » · Max : « Merci Sabrina. »
- 2026-03-14 11:40 · Sabrina : « Joyeux anniv 🙂 Toujours chez Synergex ? » · Max : « Toujours. Ça me synergise. » · Sabrina : « Ok 🙂 »

**Garage Pignon** (`sms`)
- 2026-10-12 16:05 · « Bonjour M. Duroc, votre Clio est prête. Contrôle technique validé : 2 défauts mineurs et 1 regard inquiet du contrôleur. 189 €. »
- 2026-10-12 16:40 · Max : « Merci ! Elle a dit quelque chose ? » · Garage : « Elle a toussé. »

**Maman 🙏** (fil existant : remonter jusqu’à mars, iMessage bleu)
- 2026-03-14 07:00 · « Joyeux anniversaire mon loulou 🎂🙏🙏 32 ans !!! Je me souviens comme si c’était hier, il pleuvait à Roubaix et ton père… enfin bref. Bisous » (si la bible ne veut pas de père, couper après « Roubaix »)
- 2026-03-14 07:01 · « 🎂🎂🎂 » (`big`)
- 2026-03-14 12:12 · Max : « Merci maman ❤️ » (réaction de Maman : 🙏)
- 2026-09-07 18:44 · « ⚠️⚠️ TRANSFÉREZ À 10 PERSONNES ⚠️⚠️ À partir de lundi Facebouc devient payant sauf si vous copiez ce message » (`forwarded: 5`)
- 2026-09-07 18:50 · Max : « Maman c’est faux. » · Maman : « On ne sait jamais 🙏 »
- 2026-11-23 → 2026-11-26, chaque soir vers 19:30 · « Tu as bien mangé ? » (4 fois, sans réponse ; la 4ᵉ avec « ??? »)
- 2026-11-26 21:02 · Max : « Oui maman. Des pâtes. » · Maman : « Des pâtes c’est pas manger 😱 »

**Mamie Josette** (`sms`, depuis son portable à clapet)
- 2025-11-29 15:30 · « MERCI POUR LES FLEURS MAXIME. ELLES SONT EN PLASTIQUE MAIS ELLES SENTENT BON »
- 2026-03-14 08:10 · « Bon anniversaire Maxime. 32 ans. Ton grand-père à ton âge avait déjà trois enfants et une moustache. Bisous mamie »
- 2026-06-30 10:00 · « QUI EST CE » · Max : « C’est Max, mamie. » · Mamie : « Ah. Bisous »

**Nadège · RH** (WhatsUp, existant, voir §6.4) — brouillon (P1-7).

### 6.4 WhatsUp : nouveaux fils, groupes, historique

**Gaëtan** (décision Rocma, P1-11 ; aucun élément sur sa nuit)
- 2025-12-25 18:02 · Gaëtan : « Joyeux Noël Max. Merci pour le livre sur les trains. Je l’avais déjà, mais je le relirai. »
- 2026-06-20 10:15 · Gaëtan : « Tu viens à la fête du rail de Valmont demain ? Il y a une locomotive à vapeur. Camille dit non pour toi, mais je demande quand même. » · Max : « Camille a raison. » · Gaëtan : « Je comprends. La vapeur, ce n’est pas pour tout le monde. »
- 2026-11-24 20:30 · bulle `call` : « 📞 Appel vocal · 12 min » (cohérent avec l’onglet Appels)
- 2026-11-27 19:37 · Gaëtan : « Camille m’a dit que je venais avec vous ce soir. Je prends ma tisane et mon gilet. » · Max (19:40) : « Pas de gilet. C’est disco. » · Gaëtan : « J’ai une chemise à carreaux. C’est presque disco. »
- puis rien jusqu’au message existant de l’env. 6.

**Anniv Mamie 90 🎂** (groupe : Maman, Tonton Bernard, Tatie Josiane, Laura, vous ; `muted: false`)
- 2026-11-01 11:02 · system : « Maman a créé le groupe « Anniv Mamie 90 🎂 » » · « Maman vous a ajouté »
- 2026-11-01 11:03 · Maman : « Pour les 90 ans de Mamie : dimanche 29 à 11 h chez elle 🎂🙏 Chacun apporte quelque chose »
- Tonton Bernard : « 👍 » (`big`)
- Tatie Josiane : « Je fais ma salade de riz »
- Laura : « Tatie stp pas la salade de riz 😭 » · Tatie Josiane : « La salade de riz c’est la tradition » · Tonton Bernard : « 👍 »
- 2026-11-01 11:20 · Maman : « Max tu prends le foulard. PAS UN ROBOT 🙏 »
- Max : « Le foulard est commandé. Il arrive de Wizh. » · Maman : « MAXIME 😱 » · Max : « Je plaisante. Je l’achète samedi. »
- 2026-11-20 18:00 · `poll` Laura : « Gâteau ? » → « Fraisier » 3 · « Forêt-noire » 1 · « Le cake de Mamie (il penche) » 2 (`mine` sur le cake)
- 2026-11-26 19:12 · Laura : « Je fais une vidéo surprise, envoyez-moi un vocal avant vendredi 🎬 » · Tonton Bernard : « 👍 »
- 2026-11-27 12:05 · Laura (réponse citée au message ci-dessus) : « Max t’as pas envoyé ton vocal 👀 »
- En partie : voir §6.7.

**EDC Promo 2016 🍻** (groupe : Thomas, Pauline, Le Grand Rémi, Raph et 23 autres ; `muted: true`, 🔕)
- 2019-06-14 23:58 · Thomas : photo à produire (soirée EDC, flash, gobelets) · Pauline : « Les gars c’était il y a 3 ans et on danse toujours pareil »
- 2024-09-03 10:11 · Raph : « Qui a ma poêle ? » · Max : « C’est toi qui as la mienne. » · Raph : « Ah. »
- 2026-02-03 21:40 · Pauline : « 10 ANS DE PROMO EN DÉCEMBRE !!! Qui vient ? 🎉 »
- Thomas : « Si Max refait le toboggan je viens » · Max : « C’était un brancard. Et c’était pas moi. » · Le Grand Rémi : « Je dois toujours 40 € au BDE ? Je demande pour un ami »
- 2026-11-24 12:00 · `poll` Pauline : « Date des retrouvailles » → « Sam. 12 déc. » 9 · « Sam. 19 déc. » 2 · « Jamais, comme d’hab » 14
- En partie : voir §6.7.

**Five du jeudi ⚽** (groupe : Jean-Mi et 9 autres ; `muted: true`)
- 2026-11-19 18:02 · Jean-Mi : « Ce soir 20 h. Max tu ramènes le ballon. LE ballon, pas un ballon. »
- 2026-11-19 19:55 · Max : « En retard, réunion de synergie. » · Jean-Mi : « Un jeudi à 20 h ? » · Max : « Elle déborde. »
- 2026-11-26 17:30 · Jean-Mi : « Max ce soir ? » · 2026-11-26 21:47 · Jean-Mi : « Max t’étais pas là. Encore. » · system « Jean-Mi a changé le nom du groupe en « Five du jeudi ⚽ (sans Max) » »

**Kelly Compta 😂** (privé)
- 2026-10-14 15:12 · Kelly : « Max ta note de frais : « 47 cafés ». C’est pas une catégorie 😂 » · Max : « C’est une catégorie de vie. » · Kelly : « Je mets « fournitures » 😂 »
- 2026-11-27 19:06 · Kelly : « Désolée pour la story 😂 (non) » · réaction de Max : 👎
- En partie : voir §6.7.

**Steven (stagiaire)** (privé)
- 2026-09-02 09:30 · Steven : « Hello Max ! Steven, nouveau stagiaire Growth 🚀 Je peux te poser 3 questions sur ton parcours pour un post ? » · Max : « Non. » · Steven : « Top, je note « disponible » 🚀 »
- 2026-10-01, 2026-10-15, 2026-11-02 · Steven : « Tu as vu ma demande LinkedOut ? 🚀 » (3 fois, réponse aucune)
- 2026-11-27 20:46 · Steven : lien `linkedout.pro/posts/steven-growth` « Quand la synergie déraille : 5 leçons de leadership » (aperçu `link` avec média `micro-2`)

**Synergex – Open space 3e** (groupe archivé : Kelly, Nadège, Gilles, Steven et 11 autres)
- 2025-03-03 08:58 · Gilles : « Qui a mangé mon yaourt ? Il y avait mon nom dessus. Et une date. »
- 2025-09-26 16:00 · Nadège : « Pot de départ de Gilles à 16 h. Max, tu ramènes les gobelets (tu les as tous). »
- 2026-11-23 09:05 · Kelly : « La machine du 4e est encore morte » (photo à produire, ou texte seul)
- 2026-11-27 18:50 · system : « Nadège a retiré Maxime Duroc »

**❤️ Camille** (historique, à aligner avec la bible pour les dates de rencontre et d’emménagement)
- 2024-09-21 23:58 · Camille : « C’était sympa ce soir. Tu parles beaucoup de café. » · Max : « J’en bois beaucoup aussi. C’est cohérent. »
- 2024-09-22 11:02 · Camille : photo à produire (Biscotte plus jeune ; `biscotte-1` est datée d’avant-hier dans Galerie) « Je te présente Biscotte. Elle va te détester, c’est normal. »
- 2026-11-26 21:02 · Max : photo `biscotte-2` (même jour que dans Galerie) « Elle me regarde comme si je lui devais de l’argent. » · Camille : « Tu lui dois de l’argent. » (réaction ❤️)
- 2025-06-01 21:30 · Camille : « Demain les cartons. Biscotte a déjà choisi ton côté du lit. » (réaction Max ❤️)
- 2025-12-24 23:10 · Max : « Joyeux Noël ❤️ (le pull est une blague, garde-le quand même) » · Camille : « Je dors avec. Ne le dis à personne. »
- 2026-03-14 00:00 · Camille : « Joyeux anniversaire 🎂❤️ 32 ans et toujours aucune idée de ce que tu fais au travail » · Max : « Moi non plus. C’est le secret de ma longévité. »
- 2026-10-03 13:22 · Camille : lien Le Bon Coing « Arbre à chat 4 étages – 15 € » · « Elle le mérite » · Max : « Elle a vomi sur le dernier. » · Camille : « Elle le méritait aussi. »
- 2026-11-24 23:20 · Camille : « Tu peux racheter des croquettes ? SAUMON. Pas poulet. » (cohérent avec `b3-cam-voc1`)
- **Vocal orphelin `b3-cam-voc1`** (1:52) · à 3:52 cette nuit, `unread: true` (« Toi tu réponds pas, mon frère répond pas… ») : place idéale, il précède le message de 7:02 de l’env. 1.
- bulle `call` 2:13 « 📞 Appel vocal manqué » (cohérent avec l’onglet Appels).

**Jojo le Boss** (historique)
- 2019-03-14 00:01 · Jojo : « JOYEUX ANNIV FRÉROT 🎂🕺🕺 » (bulle de l’ancien téléphone, ajout « Restauré depuis une sauvegarde iClou »)
- 2024-07-08 22:14 · Jojo : lien TuTube « Comment pirater sa propre box (tuto, 47 min) » · Max : « Tu l’as fait ? » · Jojo : « Oui. Ma mère a plus internet. »
- 2026-03-14 07:30 · Jojo : vocal sans audio (forme d’onde décorative) 0:31, transcription : « 🎵 Joyeux anniversaire frérot, joyeux anniversaire, t’as 32 ans, t’as toujours pas de boulot intéressant… 🎵 Bisous. »
- 2026-11-08 20:00 · Jojo : « Je t’ai remboursé le kebab de 2019 sur Lydie. Je suis un homme d’honneur. »
- 2026-11-27 23:15 · `deleted: "me"` (« Vous avez supprimé ce message ») · Jojo 23:16 : « Trop tard frérot j’ai vu la vidéo de ta danse du robot 😂 » (Max avant 0 h 20 : autorisé)

**Synergie Disco Night 🕺** (avant 0 h 40 uniquement, garde-fou n° 7)
- 2026-11-02 10:00 · system : « Kelly a créé le groupe « Synergie Disco Night 🕺 » » · « Kelly vous a ajouté »
- 2026-11-02 10:05 · `poll` Kelly : « Thème de la soirée ? » → Disco 41 · Western 3 · « Être mieux » 1 (Steven)
- 2026-11-27 18:50 · system : « Nadège a retiré Maxime Duroc »
- 2026-11-27 19:02 · system : « Kelly a ajouté Maxime Duroc » · Kelly : « Un afterwork sans Max c’est pas un afterwork 😂😂 » · Nadège : « Kelly. » · Kelly : « Quoi ? Il a payé l’amende 😂 »
- 2026-11-27 20:58 · Patricia (accueil) : « Le DJ demande s’il peut mettre autre chose que du disco. La réponse est non. »
- 2026-11-27 22:24 · Marco (logistique) : « Le président est parti ? On peut danser sur les tables ? » · Kelly : « 😂😂 » (fait connu de la chronologie, 22 h 20, sans indice)
- 2026-11-27 23:20 · Thierry (DAF) : « Qui a laissé un tablier « La Famiglia » dans les toilettes ? »
- 2026-11-27 23:40 · Patricia : « J’ai perdu une chaussure. Une compensée. Si vous la trouvez, elle s’appelle Ginette. »
- 2026-11-27 23:55 · Steven : « Live LinkedOut dans 5 min : « Danser, c’est manager son corps » 🚀 » · réactions 😂 ×4
- 2026-11-28 0:12 · Kelly : « Le photomaton est cassé quelqu’un s’est assis dedans 😂 » · `deleted: "them"` (Steven, 0:13)

**Immeuble Les Tilleuls 🏢** (renommé de « Les Magnolias », archivé, 🔕) : garder les 4 messages, ajouter
- 2026-10-30 19:02 · Gardien : « Rappel : les poubelles jaunes, c’est le mardi. Pas le mardi d’après. »
- 2026-11-12 08:40 · Mme Khelifi : « Qui a mis un gratin dans le local à vélos ? » · Max : « Ma mère. Je m’en occupe. » · Hervé : « Je confirme, c’est la maman du 4e. »

**Nadège · RH** (archivée) : ajouter
- 2026-09-25 14:12 · Nadège : « Ton entretien annuel est jeudi. Prépare 3 réussites. » · Max : « Une suffit ? » · Nadège : « Non. »
- 2026-11-27 18:46 · Nadège : « Max, passe me voir avant 19 h. C’est important. » · 2026-11-27 18:58 · Max : « Trop tard, j’ai lu le mail. » · Nadège : « Je suis désolée. Vraiment. Rends le badge lundi. »
- brouillon (P1-7) : « Nadège, je voudrais contester mon »

### 6.5 Téléphone : journal d’appels, messagerie, appels entrants

**Récents** (remplace `DECOR_RECENTS` et `STATIC_CALLS`, du plus récent au plus ancien ; `in`/`out`, manqué en rouge)

| Quand | Contact | Sens | Détail |
|---|---|---|---|
| 6:57 | Maman 🙏 (15) | manqué | mobile ; vocaux 6:23, 6:44, 6:57 |
| 6:41 | Jojo le Boss (2) | manqué | 6:12 (vocal) et 6:41 |
| 6:35 | Martine (maman de Jojo) | manqué | domicile ; vocal |
| 2:14 | ❤️ Camille | manqué | mobile |
| Hier 21:15 | ❤️ Camille | manqué | vocal (existant) |
| Hier 19:14 | Jojo le Boss | sortant | 3 min |
| Hier 18:52 | Synergex – Standard | **manqué** | bureau ; vocal (corrige P0-8) |
| Hier 18:12 | Hervé · épicerie | entrant | 1 min |
| Hier 12:30 | Maman 🙏 | entrant | 23 min |
| Jeu. 14:51 | Dr El Yazidi | manqué | le rendez-vous manqué |
| Jeu. 12:02 | NE PAS DÉCROCHER (3) | manqué | |
| Mer. 20:11 | Pizzeria Bella Valmont | sortant | 1 min |
| Mar. 21:18 | Numéro inconnu | entrant | 0:12 (le livreur) |
| Mar. 10:05 | Dr El Yazidi (2) | manqué | vocal |
| Lun. 12:40 | Syndic Les Tilleuls | sortant | 4 min |
| Lun. 8:58 | Nadège · RH | entrant | 2 min |
| Dim. 16:20 | Mamie Josette | manqué | domicile ; vocal |
| Dim. 14:05 | Mamie Josette | sortant | 38 min |
| Dim. 11:20 | Mamie Josette | manqué | domicile |
| 21/11/2026 | Maman 🙏 | sortant | 47 min |
| 18/11/2026 | Sandrine – Crédit Crédule | entrant | 6 min |
| 12/11/2026 | Numéro masqué | manqué | |
| 03/11/2026 | Jean-Mi (five du jeudi) | entrant | 1 min |
| 12/10/2026 | Garage Pignon | entrant | 2 min ; vocal |
| 14/03/2026 | Maman 🙏, Mamie Josette, Tonton Bernard | entrants | anniversaire de Max |

Fiche d’appel (bouton ⓘ d’une ligne) : historique avec ce contact (« Aujourd’hui · 6:57 · Appel manqué », « Hier · 12:30 · Appel entrant · 23 minutes »).

**WhatsUp › Appels** (servi par le serveur) : ❤️ Camille 2:13 vocal manqué · Maman 🙏 hier 21:02 vidéo manquée · Jojo hier 19:10 vocal sortant 2 min · Gaëtan mar. 20:30 vocal entrant 12 min · EDC Promo 2016 01/11 « appel vidéo de groupe » 47 min · ❤️ Camille tous les soirs de la semaine vers 23:30, 1 à 4 min.

**Messagerie vocale** : ajouter
- `vm-maman` (audio orphelin, 0:16) · 6:23 · « Oui, bonjour, c’est la maman de Max. Brigitte. Duroc… »
- `vm-martine` (sans audio, forme d’onde décorative) · 6:35 · 0:22 · « Maxime, c’est Martine, la maman de Jordan. Il n’est pas rentré. Il a laissé le fer à repasser branché. Si tu le vois, dis-lui que le fer et moi, on l’attend. »
- `vm-garage` · 12/10/2026 16:02 · 0:19 · « Garage Pignon. Votre Clio est prête. Elle a passé le contrôle. Elle n’a pas aimé. »
- `vm-demarchage` · jeu. 12:03 · 0:27 · « Bonjour, vous avez été sélectionné pour une isolation de vos combles à 1 €. Si vous n’avez pas de combles, nous en installons. »
- Supprimés (« Messages supprimés ») : 2 anciens vocaux de Sabrina, 2024 (« Coucou, c’est moi… »), transcription « Transcription indisponible ».

**Appels entrants en partie** (deux au plus, courts, refusables ; un refus déclenche un vocal, P1-14)
- *Mamie Josette* (env. 4, +60 s) · ligne : « Allô ? Allô ? Maxime ? C’est mamie. Ta mère dit que tu passes à la télé. Sur quelle chaîne ? Moi je n’ai que la 3. » · options « Je ne suis pas à la télé, mamie » / « Joyeux anniversaire en avance ! » · réponse : « Ah bon. Alors pourquoi ta mère a allumé quatre cierges ? … Tu viens demain ? J’ai refait le cake. Il penche encore, mais de l’autre côté. » · fin. Refusé → vocal « Allô ? C’est encore le répondeur. Bonjour le répondeur. »
- *NE PAS DÉCROCHER* (env. 3, +100 s) · « Bonjour monsieur Duroc, Dylan de la société IsoConfort, vous êtes bien propriétaire ? » · options « Je suis en garde à vue. » / « Non merci. » · réponses : « Parfait ! Nous isolons aussi les cellules. Jeudi, ça vous va ? » / « Je note « intéressé ». Bonne journée ! » · fin.

### 6.6 Gmaille : 40 nouveaux mails, Envoyés, Brouillons, Corbeille, Spam

**Principale** (`read: true` sauf mention)
| Quand | De | Objet | Corps (extrait) · mise en page |
|---|---|---|---|
| Hier 18:48 | Support IT Synergex `it@synergex.biz` | Désactivation de vos accès (ticket n° 47-4747) | « Vos accès seront désactivés dans une minute. Merci de ne pas paniquer, et de ne rien imprimer en couleur d’ici là. » |
| Hier 18:49 | Synergex – Ressources Humaines | Votre attestation employeur et votre solde de tout compte | « Pièces jointes : attestation, certificat de travail, solde (3,12 €). Merci de restituer votre badge, votre plante verte et votre enthousiasme. » · 2 PDF fictifs |
| Lun. 8:31 | Support IT Synergex | RE: Mon badge ne marche plus | « Ticket fermé. Comportement normal. » (fil de 2 messages avec celui de Max, P1-19) |
| 2026-11-12 09:00 | Synergex Agenda | Invitation : Jeudi Synergy « Être mieux en open space » | `invite`, réponse « Non » (comme les 11 précédentes) |
| 2026-11-02 08:00 | Frit Mobile | Votre facture de novembre : 19,99 € | `receipt` : Forfait Frit 100 Go 19,99 € · Option « Appels illimités vers Maman » 0,00 € (offerte, vu l’usage) |
| 2026-11-03 07:00 | Crédit Crédule | Votre relevé d’octobre est disponible | PDF « Releve_2026-10.pdf » |
| 2026-10-20 10:02 | Syndic Les Tilleuls | Appel de charges, 4ᵉ trimestre | PDF ; « Ascenseur : révision. Odeur du hall : en cours d’identification. » |
| 2025-06-02 17:10 | Immo Nord Clé | État des lieux d’entrée – Résidence Les Tilleuls, 4ᵉ | « Moquette : odeur de chou constatée et acceptée par le locataire. » (souvenir d’emménagement) |
| 2026-11-25 18:00 | Doctolibre | Confirmation : Dr El Yazidi, jeudi 26 nov. à 14:30 | `notif` |
| 2026-11-26 14:52 | Doctolibre | Rendez-vous non honoré | « Un patient aurait pu profiter de ce créneau. Et de vos dents. » |
| 2026-08-10 10:00 | Mairie de Valmont | Votre carte d’identité est disponible | |
| 2026-02-03 21:00 | EDC Alumni | 10 ans de la promo 2016 : save the date ! | `newsletter` ; « Dress code : comme en 2016 (on ne juge pas). » |
| 2026-09-07 18:44 | Brigitte Duroc | TR: TR: TR: TR: Faites tourner !!! | chaîne transférée, citations imbriquées `>>>>` et « Envoyé depuis ma tablette 🙏 » |
| 2026-11-20 10:30 | Brigitte Duroc | Photos de Mamie 🎂 | 1 photo `mamie` ; « Pour la vidéo de Laura. Je ne sais pas comment on met plusieurs photos. » |
| Mar. 13:12 | Camille Delattre | Fwd: Planning des nuits | existant, texte corrigé (P1-23) |
| Mer. 15:44 → Hier 15:44 | Jojo (boulot) | RE: RE: RE: Ton imprimante | existant, avec fil : Max « Mon imprimante fait un bruit de fax. » / Jojo « T’as un fax ? » / Max « Non. » |

**Promotions** (non lus seulement s’ils datent de la semaine)
| Quand | De | Objet |
|---|---|---|
| 6:00 | Netflouze | Nouvelle saison : « Synergies criminelles » 🔪 (`newsletter`) |
| Hier 10:00 | Trop Bon Pour Partir | Un panier de lasagnes vous attend près de chez vous (`newsletter`) |
| Jeu. 9:00 | IKÉO | Votre bibliothèque BOLLY vous manque ? Elle vous attend, en kit (`newsletter`) |
| Mer. 9:00 | Décathlouf | −20 % sur les ballons. Même LE ballon. |
| Mar. 7:30 | Wizh | Votre lampe en forme de chat a changé d’avion ✈️ |
| 2026-11-14 | Livreroo | Votre commande chez Kebab de la Gare (`receipt` : Kebab complet 8,50 € · Frites 3,00 € · Sauce samouraï 0,50 € · Regret 0,00 €) |
| 2026-11-01 | iClou | Votre stockage est presque plein (14,7 Go sur 15 Go) — cohérent avec `gmaille.tsx:401` |
| 2026-10-28 | Wizh | Merci pour votre commande ! Lampe en forme de chat, 4,99 € (`receipt`) |

**Réseaux sociaux**
| Quand | De | Objet |
|---|---|---|
| 6:05 | LinkedOut | 3 offres pour vous : « Chargé de synergie transverse junior », Synergex, Valmont, publiée il y a 1 heure (`notif`) |
| 6:12 | Facebouc | Brigitte Duroc a publié une photo de vous : « Sa communion, 2003 🙏 » (cohérent avec `b3-mam-voc1`) |
| Hier 23:47 | LinkedOut | existant |
| 2026-11-02 | LinkedOut | Steven vous invite à rejoindre son réseau (3ᵉ relance) |
| 2026-10-15 | Tindeur | Vous nous manquez 🔥 Cela fait 2 ans. (Max a rencontré Camille depuis : à aligner) |

**Envoyés** (`box: "sent"`, `to` renseigné)
- 2026-11-25 10:02 → `sav@wizh.shop` · « Où est ma lampe chat ? (relance n° 6) » · « Bonjour, ma lampe en forme de chat est en route depuis 47 jours. Est-elle vivante ? »
- Lun. 8:20 → `it@synergex.biz` · « Mon badge ne marche plus » · « Ni au tourniquet, ni à l’ascenseur. Le bâtiment a-t-il un avis ? »
- Mer. 11:58 → `offres@disco-paillettes.fr` · « Réservation : chemise « Nuit Fiévreuse », taille L » · « Celle qui brille le plus, s’il vous plaît. C’est pour un événement important. »
- 2026-09-03 23:41 → `contact@brasserie-du-beffroi.fr` · « Candidature spontanée » · « J’ai 9 ans d’expérience en synergie transverse et je bois 47 cafés par jour. Je pense que nous sommes faits pour travailler ensemble. » (cohérent avec la note « Démissionner »)
- 2025-11-29 09:00 → `josette.duroc1936@valmont-net.fr` · « BON ANNIVERSAIRE MAMIE » · « EN MAJUSCULES POUR QUE TU LE VOIES. BISOUS. MAX »
- Hier 15:58 → `j.vasseur@mutuelle-des-flandres.fr` · « RE: RE: RE: RE: Ton imprimante » · « Je l’ai débranchée. Elle fait toujours le bruit. »

**Brouillons** (`box: "drafts"`, servis par le serveur, P1-17)
- existant « Ma démission (version 14) » (Mar.)
- Hier 19:02 · « Mes quatre vérités » · « Monsieur Vanderbeck, 1. Votre synergie, 2. Vos Jeudis, 3. Votre café, 4. (à compléter) » — le document dit que Max voulait « dire ses quatre vérités » ; ce brouillon nourrit la piste « c’est peut-être moi » de l’env. 1 sans rien prouver. [À valider]
- 2026-10-02 · « Résiliation Frit Mobile » · « Madame, Monsieur, je souhaite » (vide ensuite)

**Corbeille** : « Vous avez gagné un iFone 17 Pro 🎁 » · « Un notaire suisse vous lègue 4,7 millions » · « Rencontres seniors près de chez vous » (« Mamie a utilisé votre adresse pour s’inscrire ») · newsletter Synergex Inside de septembre.

**Spam** : « Frit Mobile : échec de paiement, mettez à jour votre carte » de `securite@frlt-mobile.com` (bandeau Gmaille « Ce message semble dangereux ») · « Colissimal : frais de douane 1,99 € ».

### 6.7 Événements en cours de partie (vie du téléphone)

Règle : au plus une bannière non liée à l’enquête toutes les deux minutes, les autres en `silent` (pastille seulement) ; rien entre une demande de l’avocat et son premier rappel. Délais en secondes de fiction (multipliés par `AFW_TIME_SCALE`).

| Déclencheur | Délai | Élément | Bannière |
|---|---|---|---|
| `unlock` | 0 | tout le §6 (historique), `unread` sur la nuit | non |
| `env:1` | 30 | Martine (SMS) : « Jordan n’est pas rentré… mains de déménageur. » | non |
| `env:1` | 200 | EDC Promo : Thomas « Max c’est toi le mec du micro sur LinkedOut ?? 3 000 vues 😂 » · Pauline « Max ça va ?? » · Le Grand Rémi « Si t’as besoin d’un avocat j’ai un cousin. Il est notaire, mais il a vu des films. » | non (groupe en sourdine : pastille seulement) |
| `env:2` | 50 | `b3-cam-voc2` (vocal de Camille, 0:38, juste après « La police m’a appelée ») | non (le texte précédent a déjà sonné) |
| `env:2` | 120 | Chantal (SMS, §6.3) | oui |
| `env:2` | 200 | Groupe Anniv : Laura « Max est en garde à vue ??? 😳 On maintient dimanche ? » · Maman « ON MAINTIENT 🙏🙏 Il sera là. Il a un avocat. Un Maître. » · Tonton Bernard « 👍 » | non |
| `env:3` | 20 | `b3-jo-voc1` (vocal de Jojo, 0:46 : lasagnes, « Camille m’a laissé un message… police ») après `jo-env3` | non |
| `env:3` | 60 | Crédit Crédule : « virement reçu de SYNERGEX : SOLDE DE TOUT COMPTE, 3,12 € » | oui |
| `env:3` | 100 | appel entrant « NE PAS DÉCROCHER » (§6.5) | appel |
| `env:4` | 50 | Kelly (privé) : « Max la police m’a posé des questions 😳 J’ai dit que t’étais gentil. Et que tu me devais 5 € d’amende 😂 » | oui |
| `env:4` | 60 | appel entrant de Mamie (§6.5) | appel |
| `env:4` | 140 | Steven (privé) : « Je peux utiliser ta vidéo pour un carrousel « Rebondir après un licenciement » ? C’est pour la visibilité 🚀 » | non |
| `env:5` | 130 | `b3-av-voc1` (vocal de l’avocat, 0:34, « Ceci est un essai de message vocal… Je vous écrirai désormais, comme il se doit ») puis texte « Je reviens à l’écrit. Montesquieu a eu peur. » — **décision ouverte** `DESIGN-SYSTEM.md` §12.5 | non |
| `env:6` | — | rien de plus : laisser la place à la révélation | |
| `accused` (31 s) | — | silencieux : EDC « LIBÉRÉ 🍾 On fête ça le 12 ! » · Anniv « IL EST LIBRE 🙏🙏🙏 Dimanche on fait DEUX gâteaux » · Bernard « 👍 » · Steven « Je fais un post « 5 leçons de l’innocence » 🚀 » · mail Synergex RH « Proposition de réintégration (synergique) » (l’épilogue dit que Max refuse) | non |

Placement des audios orphelins restants : `b3-mam-voc1` (1:12, « quinze avec celle de tout à l’heure ») dans le fil de Maman à 6:59, après le 15ᵉ appel, `unread: true` ; `vm-maman` en messagerie à 6:23 ; `vm-annonce` sur « Accueil vocal ».

---

## 7. Plan d’implémentation

Ordre pensé pour que chaque étape reste jouable et vérifiable.

1. **Dates de fiction (P0-1, P1-1)**
   Nouveau `src/shared/fiction-date.ts` (lecture des formats relatifs et ISO, `TODAY = 2026-11-28`, `fmtList`, `fmtSeparator`, `fmtMail`) ; brancher dans `src/client/apps/messages.tsx` (45-103, 141-163, 764, 1190-1200, 1276-1300), `phone.tsx` (106-115, 246-296, 460-480), `gmaille.tsx` (265-280, 435, 444). Script de test node dans `scripts/`. Vérifier les captures des fils de Camille, des Récents et de Gmaille.
2. **Correctifs d’affichage (P0-5, P0-6, P2-1, P2-2, P2-9)**
   `messages.css` (43, 51, 263, 272-283), `phone.css` (89 et en-tête), `phone.tsx` (189-199, 501-540), fonction `frTypo()` dans `src/client/ui/common.tsx`, appliquée aux bulles, aperçus, mails et transcriptions.
3. **Annuaire unique et appels (P0-2, P0-3, P0-4, P0-8, P1-12, P1-14, P1-15)**
   `src/shared/types.ts` (Contact, Thread, CallLogEntry) ; `src/server/scenario/world.ts` (CONTACTS avec `phones`, `greeting`, `favorite` ; `thread.contact`) ; `calls.ts` (dialogue générique depuis `greeting`, `CONTACT_NAMES` dérivé de CONTACTS, `onMissed`) ; `projection.ts:9-17` (journal d’appels complet, en `at` de fiction) ; `engine.ts` (`at` à l’ajout dans `callLog`, effet `missedCall`, vocal après refus, réponse « Message » réelle) ; `events.ts` (type `Effect`) ; client : supprimer `phoneOf`, `NUMBERS`, `CONTACT_OF_THREAD`, `DECOR_RECENTS`, `UNREACHABLE` pour les contacts, `FAVORITES` (`messages.tsx`, `phone.tsx`) ; « Accueil vocal » joue `vm-annonce` (livraison ou autorisation, voir P1-15).
4. **Cohérence du monde (P0-7, P1-20, P1-21, P1-23, P2-12)**
   `extra/messaging.ts` (Jojo, planning, Hervé, adresse 1936), `extra/system.ts` (syndic, Hervé), `world.ts` (Tilleuls, Hervé, `ln-maman` 15 appels), `calls.ts` ; prévenir l’agent social pour `extra/social.ts:25-29` et `facebouc.tsx:58`.
5. **Modèle de message enrichi (P1-2, P1-4, P1-5)**
   `src/shared/types.ts` (MsgItem, Thread) ; rendu dans `messages.tsx` (`ImRow`, `WaRow`, `previewText`, `unreadIn`, `buildRows` pour les lignes `system`) et `messages.css` (bulle SMS `#1e7e34`, citation, réactions d’autrui, supprimé, aperçu de lien, bulle d’appel, sondage, transféré, emoji géant) ; `noReply` dans les compositeurs.
6. **Messages iOS (P1-6, P1-7, P2-11, P2-14)**
   `messages.tsx` (`ImList` : feuille Filtres, section Expéditeurs inconnus, Récemment supprimés, brouillons ; `NewMessageSheet` sur les contacts).
7. **WhatsUp (P1-8, P1-9, P1-10)**
   `world.ts` (statuts, chaînes, appels WhatsUp côté serveur, `muted`, `archived`, `pinned`) ; `messages.tsx` (`WaHome`, `WaUpdates`, `WaCalls`, `InfoSheet` avec grille de médias et groupes en commun) ; `messages.css`.
8. **Gmaille (P1-16 à P1-19, P2-6, P2-7)**
   `src/shared/types.ts` (MailItem) ; `gmaille.tsx` (boîtes et Spam servies par le serveur, `read`, libellés, fil replié, rendus `newsletter`, `receipt`, `invite`, `notif`) ; `gmaille.css`.
9. **Contenu (§6.2 à §6.6)**
   Nouveaux fichiers `src/server/scenario/extra/comms-history.ts` (contacts, fils, messages, appels, vocaux, mails ; tout en `BASE`) et `src/server/scenario/extra/comms-live.ts` (§6.7 ; `STEPS`), ajoutés à `GROUPS` dans `extra/index.ts:7` ; fils et contacts déclarés dans `world.ts`. Brancher les audios orphelins par leurs ids (`b3-cam-voc1`, `b3-cam-voc2`, `b3-mam-voc1`, `b3-jo-voc1`, `b3-av-voc1` si Rocma valide, `vm-maman`). Médias réutilisés uniquement parmi ceux déjà produits, sans risque et à une date cohérente avec Galerie (`biscotte-2` jeudi, `buffet`, `dance-1` en statut d’hier soir, `micro-2` en aperçu de lien, `jm-bruno`, `mamie`) ; les autres photos citées sont « à produire » (chantier médias). Ajouter `link.media` à `allowedMedia` (`src/server/engine.ts:893-912`), sinon l’aperçu sera refusé (403).
10. **Événements en cours de partie (§6.7)**
    `extra/comms-live.ts` ; appels entrants de Mamie et du démarcheur dans `calls.ts` (`onConnect`, `onChoose`) ; respecter la règle d’une bannière toutes les deux minutes.
11. **Vérifications**
    `npm run lint`, `npm run build && npm run leak-check`, `npm run e2e` (serveur en `AFW_TIME_SCALE=0.05`) ; captures avec `scripts/snap.mjs` (Messages, chaque fil, WhatsUp et ses onglets, Téléphone et ses cinq onglets, Gmaille et chaque boîte) aux stades `home`, `env3`, `env6` ; recherche des mots interdits du §6.1 dans les nouveaux fichiers, par exemple
    `grep -nEi "enzo|bestia|gz-|777|foch|\b212\b|burger titan|radar|frein|dingdong|gerard1951|julie|léopard|lâcher-prise|marchal|taxi" src/server/scenario/extra/comms-*.ts` (aucun résultat attendu) ; relecture `/slop-check` des textes.
