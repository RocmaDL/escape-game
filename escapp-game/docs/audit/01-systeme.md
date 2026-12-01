# Audit 01 — Le système du faux iPhone et l’expérience globale

Date : 1er décembre 2026 · Branche `feat/immersion` · Périmètre : écran verrouillé, écran d’accueil, barre d’état, centre de notifications, centre de contrôle, transitions et gestes, écran d’appel, sons et vibrations, prologue, audience et fin, couche « jeu » (pastille Équipe, journal, toasts, aides).
Chemins relatifs à `escapp-game/app/` sauf mention contraire.

Priorités : **P0** = bug, ou rupture nette de l’illusion d’un vrai téléphone · **P1** = manque fort de profondeur ou de réalisme · **P2** = finition.
Les textes marqués **[Proposition]** sont des ajouts au scénario, à valider ; aucun ne révèle une solution ni ne touche la fenêtre critique de la nuit (de 23 h à 2 h 30).

---

## 0. Méthode, limites et mise au point

**Partie jouée de bout en bout** le 1er décembre 2026 sur http://localhost:3210 (AFW_TIME_SCALE=0.05), deux onglets = deux joueurs (A « Léa », B « Bilal »), Chrome 158 sans interface, 390 × 844 px à ×2, agent utilisateur iPhone. Parcours : accueil → profil → salon (B rejoint) → Commencer → prologue chez les deux → écran verrouillé → code faux → « Besoin d’aide ? » → bon code (déverrouillé chez les deux) → centre de notifications → centre de contrôle → Messages (ouverture et fermeture d’appli) → pages 2 et 3 de l’accueil → enveloppe 2 → appel entrant de Maman (B décroche, A suit) → Dynamic Island réduite puis agrandie, raccrocher → enveloppe 3 → appel sortant à Jojo (caméra, Wi-Fi) → enveloppes 4 et 5 → appel entrant de Jojo refusé par « Message » → Jojo rappelé (radar, « Gaëtan ») → déposition → audience → écran « La vérité » → retour au téléphone → visionneuses → cadre « ordinateur » (1280 × 900).
Les codes des enveloppes 2 à 5 et la déposition ont été envoyés par l’API (comme `scripts/snap.mjs`) pour gagner du temps ; tout ce qui relève du système a été manipulé dans l’interface.

**Captures** (66 fichiers) : `/tmp/claude-1000/-home-rocma-Dev-escape-game/0c854852-0634-40fe-ad82-25aab2173dfe/scratchpad/audit-systeme/shots/` (préfixe `a` = joueur A, `b` = joueur B, `d` = cadre ordinateur). Scripts de pilotage : `srv.mjs` et `c.sh` dans le même dossier.

**Limites.** Linux sans interface : la police affichée est Noto Sans, pas San Francisco. Pas d’iPhone ni d’Android réels : tout ce qui dépend de l’appareil (barre d’état réelle, mode silencieux, vibrations) est déduit du code et marqué « à vérifier sur appareil ». Le son était coupé : les constats audio viennent de la lecture de `src/client/sound.ts` et des appels qui y sont faits.

**Mise au point sur les constats du brief.** Les trois constats « déjà faits » (4 applis + dock, pas de fond d’écran ni de widgets, consigne « Tirer pour les notifications · coin droit pour les réglages ») viennent de `media/snaps/*.png`, **qui datent d’une version antérieure**. Le code actuel (fusion de `cursor/afterwork-immersive-phone`) a déjà : 3 pages (8 applis + 2 widgets + widget Suggestions en page 1, un widget photo et un widget batterie en page 2, la Bibliothèque d’apps en page 3), un dock de 4 applis, un fond d’écran dessiné (`src/client/ui/ios.tsx:225`), un centre de notifications, un centre de contrôle, une Dynamic Island. La consigne n’existe plus (`grep -rn "Tirer pour" src` est vide). Les agents doivent partir du code, pas de ces captures (voir SYS-133).

---

## 1. Synthèse : les constats qui comptent le plus

1. **SYS-01 (P0)** Le flou des matériaux iOS est supprimé à la compilation pour 20 règles : dock, widgets, notifications, bannières, centre de contrôle, touches du code, barres d’onglets. Sur Chrome et Android, le centre de contrôle se superpose à l’accueil sans flou et devient illisible.
2. **SYS-02 (P0)** Une règle globale `.ring` (reste d’un ancien écran d’appel) casse le widget batterie de l’écran verrouillé (ellipse de 110 px qui pousse la météo et l’anniversaire hors de l’écran) et les stories de Facebouc.
3. **SYS-03 (P0)** Téléphone › Récents affiche l’heure réelle de l’ordinateur (19:36) pour les appels passés pendant la partie, au lieu de l’heure du jeu (7:12).
4. **SYS-04 (P0)** Pendant l’audience, la barre d’état reste à 7:16 alors que les SMS de l’avocat sont datés de 9:00 à 9:52. Il manque un saut dans le temps.
5. **SYS-05 (P0)** Après la fin, la pastille « 🏛️ Verdict : Max est libre · Revoir » recouvre le bouton « Retour » de toutes les applis.
6. **SYS-10 (P1)** Le prologue est une page de texte avec un bouton bleu, et il contredit le scénario (le téléphone « vibre dans la poche » alors que sa batterie est morte et qu’il charge sur la prise de la cellule). Le vrai moment fort serait l’allumage : batterie vide, logo, puis les notifications de la nuit qui tombent une à une, et le SMS de l’avocat qui arrive en direct.
7. **SYS-30, 32, 34, 35 (P1)** Le téléphone d’un homme de 32 ans avec 14 applis, une page 2 presque vide, aucun dossier, des pastilles à zéro au réveil, sans Spotlight ni sélecteur d’applis : on n’y croit pas. Il manque une vingtaine d’applis de décor parodiques, deux dossiers et des pastilles réalistes.
8. **SYS-50 (P1)** Le centre de notifications oublie la nuit : les notifications de l’écran verrouillé (Maman, Camille, Jojo) disparaissent au déverrouillage et l’historique de la veille n’existe pas. C’est pourtant là que se lit la vie de quelqu’un.
9. **SYS-90, 91 (P1)** Le moteur sonore est riche mais presque inutilisé : pas de son d’envoi ni de réception dans Messages, un seul « ping » pour toutes les applis, pas de tonalité d’appel, pas de clic de clavier, pas de musique de générique.
10. **SYS-110 (P1)** 82 appels à `toast()` affichent des répliques de la fiction dans la bulle de la couche « jeu ». iOS ne fait jamais de toast : il faut des alertes, des feuilles d’actions et des petits panneaux de confirmation à la manière d’iOS.
11. **SYS-70 (P1)** Ouvrir ou fermer une appli découpe la fenêtre (`clip-path`) au lieu de la mettre à l’échelle depuis l’icône. Les angles deviennent carrés en cours d’animation.
12. **SYS-120 (P1)** L’audience est un écran inventé (« Tribunal de Valmont · Audience en direct »). Sur un vrai téléphone, on la suivrait par des notifications sur l’écran verrouillé et une activité en direct dans la Dynamic Island.

---

## 2. Constats détaillés

### 2.1 Bugs et ruptures bloquantes (P0)

**SYS-01 · P0 · Le flou des matériaux disparaît hors Safari**
- Où : l’ordre `backdrop-filter` puis `-webkit-backdrop-filter` sur 20 lignes : `src/client/screens/system.css:66,75,76,86,90` · `src/client/screens/home.css:33,48,60,68,72,78,83` · `src/client/screens/lock.css:14,22,35,37,39` · `src/client/ui/ios.css:20,26` · `src/app/globals.css:225`.
- Constat (vérifié) : la CSS servie (`/_next/static/chunks/src_client_1mrmew1ao3wge._.css`) ne garde que `-webkit-backdrop-filter` pour `.ccx`, `.hm-dock`, `.ncard`, `.notif`, `.lw`, `.lk-code .key`, `.lk-banner`, `.ios-nav.solid`, `.ios-tabbar`, `.lib-tile`, `.lib-folder`, `.hm-w.siri`, `.hm-w.batt`… `getComputedStyle(.ccx).backdropFilter` vaut `none` dans Chrome. Les règles écrites dans l’ordre inverse (`phone.css:38`, `.ph-tabs`) gardent les deux propriétés. La chaîne CSS de Next (Lightning CSS) ne garde que la dernière des deux déclarations. Capture : `a11-cc-b.png`, où le centre de contrôle se superpose à l’accueil sans flou et où les textes se chevauchent.
- Proposition : sur ces 20 lignes, écrire `-webkit-backdrop-filter` **avant** `backdrop-filter`. Vérification après build : `curl` des fichiers CSS servis, et aucune règle ne doit contenir `-webkit-backdrop-filter` sans `backdrop-filter`. Ajouter ce contrôle à `npm run leak-check` ou à un petit script `scripts/css-check.mjs`.

**SYS-02 · P0 · La règle globale `.ring` casse l’écran verrouillé et Facebouc**
- Où : `src/app/globals.css:304-306` (`.ring { width: 110px; height: 110px; margin: 18px auto 0; background: var(--bg2); font-size: 40px … }`). Aucun composant ne l’utilise encore dans ce sens. Elle s’applique à `src/client/screens/lock.tsx:164` (`<span className="lw ring">`) et à `src/client/apps/facebouc.tsx:437` (`<span className="ring">`).
- Constat (vérifié) : le widget batterie de l’écran verrouillé devient une ellipse grise de 110 px marquée « 1 » ; la météo est coupée au bord gauche et « DIM. Mamie 🎂 » au bord droit (`a04-lock.png`). Dans Facebouc, chaque story porte un disque sombre de 110 × 110 px (`a44-fb.png`).
- Proposition : supprimer les lignes 304 à 306 de `globals.css` (code mort). Si une sonnerie visuelle en a besoin plus tard, la préfixer (`.call-ring`).

**SYS-03 · P0 · L’heure réelle s’affiche dans Téléphone › Récents**
- Où : `src/client/apps/phone.tsx:254` : `new Date(l.t).toLocaleTimeString("fr-FR", …)`.
- Constat (vérifié) : l’appel de Maman décroché à 7:12 (heure du jeu) apparaît à « 19:36 », et celui de Jojo à « 19:38 » (`a34-after.png`), au-dessus des appels manqués de 6:58.
- Proposition : `const when = l.t ? fictionTime(state, l.t) : …` (fonction déjà exportée par `src/client/game.tsx:210`). Règle générale à écrire en tête de `game.tsx` : aucun `new Date()` n’est affiché dans la fiction.

**SYS-04 · P0 · L’horloge ne saute pas à l’audience**
- Où : `src/client/game.tsx:210-215` (`fictionTime` = 7:02 + minutes réelles) ; libellés `at: "9:00"` à `"9:52"` dans `src/server/scenario/content.ts:74-79` ; `src/client/screens/overlays.tsx:300-336` (`TrialScreen`).
- Constat (vérifié) : barre d’état à 7:16, SMS « 9 h 00. Coup d’envoi » horodaté 9:00 juste en dessous (`b40-trial.png`) ; dans Messages, le séparateur « Aujourd’hui 9:00 » apparaît alors que la barre d’état affiche 7:16 (`a40`).
- Proposition : ajouter au `ClientState` un décalage d’horloge `clock: { jumpAt: number; toMin: number } | null` posé par le serveur au début de l’audience (`toMin = 9 * 60`). `fictionTime` renvoie alors `toMin + minutes depuis jumpAt`, accélérées pendant l’audience pour que 9:52 tombe sur le dernier SMS. Côté client, une transition de saut dans le temps (voir SYS-120). `battery()` passe à 100 % au saut (« Chargé »).

**SYS-05 · P0 · La pastille de verdict masque la navigation**
- Où : `src/client/GameRoot.tsx:306-308` ; `src/client/screens/system.css:144` (`.endpill { top: calc(var(--safe-t) + 52px) … }`).
- Constat (vérifié) : après « Revenir au téléphone », la pastille jaune se place sur la barre de navigation de toutes les applis. Elle cache « Retour » dans les visionneuses (`a42-view-pv.png`, `a43-view-vid.png`) et le haut de Facebouc (`a44-fb.png`).
- Proposition : la supprimer et la remplacer par une activité en direct dans la Dynamic Island (`⚖️ Libre`, toucher pour revoir l’écran de fin), voir SYS-120. À défaut, la placer dans la rangée de la barre d’accueil, à droite de la pastille Équipe.

**SYS-06 · P0 · Saisie du code : effet de bord dans un `setState` et message « Doucement… »**
- Où : `src/client/screens/lock.tsx:82-87` (`setCode((prev) => { … if (nc.length === 6) void submit(nc); … })`) ; message renvoyé par `src/server/engine.ts:584`.
- Constat (vérifié en mode dev) : React (StrictMode) exécute la fonction de mise à jour deux fois, le code est envoyé deux fois, et le second envoi, freiné, affiche « Doucement… » à la place de l’erreur (`a06-code-faux.png`). En production, l’envoi est simple, mais « Doucement… » reste possible si l’on tape vite après une erreur. iOS n’affiche jamais ce genre de texte.
- Proposition : calculer le nouveau code hors de la fonction de mise à jour (`const nc = code + d; setCode(nc); if (nc.length === 6) submit(nc);`) et ignorer l’erreur `slow` côté client (secousse seule, aucun texte). Voir aussi SYS-25 pour le retour d’erreur.

### 2.2 Démarrage : prologue et allumage

**SYS-10 · P1 · Le prologue est une page de texte, et il contredit l’histoire**
- Où : `src/client/screens/phone.tsx:14-49` ; styles `src/app/globals.css:382-384`.
- Constat : une page noire avec un ruban « NE PAS FRANCHIR », un « 7 h 02 » géant, quatre paragraphes et un bouton bleu « Allumer le téléphone » (`a03-prologue.png`). Puis l’écran verrouillé apparaît d’un coup avec ses quatre notifications déjà en place, et le message de l’avocat est déjà arrivé. Incohérence : « Dans votre poche, quelque chose vibre », alors que `content.ts:519` dit « batterie à 1 % pendant le trajet » et que Réglages › Batterie dit « En charge sur la prise de la cellule (merci le commissariat) » (`src/client/apps/reglages.tsx:52`). Un téléphone mort ne vibre pas.
- Proposition (en deux temps, environ 10 s, bouton « Passer » à partir de la 2ᵉ fois) :
  1. Couche « application », noir, son `lock` (verrou), lignes qui apparaissent l’une après l’autre :
     « Commissariat central de Valmont-sur-Deûle. »
     « Samedi 28 novembre, 7 h 02. Cellule de dégrisement nº 3. »
     « Vous avez mal au crâne, votre t-shirt est plein de sang, et vous ne vous souvenez de rien. »
     « Sur la prise du mur pend un vieux chargeur oublié. Au bout du fil : votre téléphone. » **[Proposition]**
     Bouton : « Prendre le téléphone ».
  2. Téléphone, diégétique : vibration courte ; noir 600 ms ; **écran de charge iOS** (pile vide rouge, éclair, câble, 1,8 s) ; noir ; logo « jOS » (mot seul, sans pomme) avec barre de progression, 1,5 s ; écran verrouillé vide à 7:02 et 1 % ; puis les notifications de la nuit tombent une à une toutes les 400 ms avec le son de leur appli (Camille 2:14 son WhatsUp, Jojo 6:40, « 14 appels manqués » de Maman 6:58 son `missed`, jOS « Batterie faible · 1 % · En charge ») ; enfin, 1,2 s plus tard, **le SMS de l’avocat arrive en direct** (tri-ton `sms`, vibration, bannière qui descend). C’est le vrai déclencheur de l’enquête : il doit se produire sous les yeux du joueur.
  Pour un joueur arrivé en cours de partie (`sessionStorage … "late"`), on saute tout ça.

**SYS-11 · P2 · « 7 h 02 » coupé en fin de ligne**
- Où : `src/client/screens/phone.tsx:17` (« Commissariat central de Valmont, 7 h 02. » s’affiche « 7 / h 02 », `a03-prologue.png`) ; même défaut dans la visionneuse du PV (« déclare : « / Gné ? » », `a42-view-pv.png`).
- Proposition : un utilitaire `typo(s)` dans un nouveau `src/client/ui/typo.ts` qui insère des espaces insécables (U+202F avant `; : ! ?` et à l’intérieur de « », U+00A0 dans « 7 h 02 », « 14 mars », « 1 % »), appliqué aux textes de la fiction au rendu.

**SYS-12 · P2 · Les ambiances passent à côté du moteur sonore**
- Où : `src/client/screens/phone.tsx:24` (`new Audio("/ambience/cell.wav")`) et `src/client/screens/overlays.tsx:306` (`/ambience/court.wav`), alors que `sound.ts:395` (`startAmbience("cell" | "court")`) et `public/audio/music/cell.m4a`, `court.m4a` existent.
- Proposition : passer par `startAmbience` / `stopAmbience` (volume maître, coupure quand l’onglet est caché, baisse automatique quand une vidéo joue).

### 2.3 Écran verrouillé

**SYS-20 · P1 · Les widgets ne ressemblent pas à ceux d’iOS**
- Où : `src/client/screens/lock.tsx:162-166`, `src/client/screens/lock.css:13-18`.
- Constat : en plus du bug SYS-02, trois pastilles de tailles inégales qui débordent de l’écran ; le contenu est figé (« 9° », « DIM. Mamie 🎂 »).
- Proposition : une rangée centrée sous l’heure, à la manière d’iOS 18 : 4 emplacements ronds de 64 px ou 2 rectangulaires, en verre clair et monochrome. Contenu : `☂︎ 9°` (météo), anneau de batterie `1 %` avec éclair (charge), un rectangle « Demain · Anniv. Mamie · 11:00 » (calendrier). Au-dessus de l’heure, la ligne de date d’iOS : « samedi 28 novembre ☂︎ Pluie ».

**SYS-21 · P2 · Deux fois l’heure sur l’écran verrouillé**
- Où : `src/client/screens/lock.tsx:145` (`<StatusBar />`).
- Constat : sur un iPhone à Face ID, la barre d’état de l’écran verrouillé affiche l’opérateur à gauche, pas l’heure (la grande horloge suffit).
- Proposition : `<StatusBar variant="lock" />` qui affiche un opérateur parodique, par exemple « Frite Mobile 4G » **[Proposition]**, à la place de l’heure.

**SYS-22 · P2 · Heures absolues sur les notifications**
- Où : `lock.tsx:110` (`at: "maintenant"` figé pour les aides), `LOCK_NOTIFS` (`src/server/scenario/world.ts:36-41`, « 7:02 », « 6:58 », « 2:14 ») ; centre de notifications `src/client/screens/system.tsx:499` (`fictionTime(state, n.t)`).
- Proposition : comme iOS, « maintenant », « il y a 4 min », « il y a 5 h », puis « Hier », calculés sur l’horloge du jeu (`rel()` de `src/client/ui/common.tsx:130` adapté à `fictionTime`). Pour les notifications de la nuit, donner une heure absolue au serveur (minutes depuis minuit) et faire le calcul au client.

**SYS-23 · P1 · « Besoin d’aide ? » sur l’écran du code**
- Où : `src/client/screens/lock.tsx:237`.
- Constat : le seul texte franchement « jeu » de l’écran verrouillé.
- Proposition : « Code oublié ? », le libellé exact d’iOS 17 après une erreur, affiché seulement après la première erreur. L’aide de l’avocat continue d’arriver en notification « Numéro inconnu », comme aujourd’hui.

**SYS-24 · P1 · Pas de tentative Face ID**
- Constat : un iPhone récent tente toujours Face ID avant de demander le code.
- Proposition : au premier balayage vers le haut, la Dynamic Island s’élargit avec le glyphe Face ID (360 ms), puis secousse et texte dans l’île : « Visage non reconnu » ; la page du code s’affiche avec le titre « Face ID indisponible — Saisissez le code ». Clin d’œil possible à la 2ᵉ tentative : « Essayez sans le sang. » **[Proposition]**

**SYS-25 · P2 · Retour d’erreur du code**
- Où : `lock.tsx:68` (« Code incorrect »).
- Proposition : comme iOS, aucun texte : les points tremblent, vibration `[40, 60, 40]`, son `error`. Après 5 échecs, titre « jPhone indisponible · réessayez dans 1 minute » pendant 2 s, puis « …ou tout de suite, on n’est pas des monstres. » **[Proposition]** (aucune vraie attente, puisqu’il n’y a pas de pénalité).

**SYS-26 · P2 · Les piles de notifications laissent voir des traits à travers les cartes**
- Où : `src/client/screens/system.css:86-87` (`.ngroup .stack1/.stack2`).
- Constat : les cartes de fond se voient **à travers** la carte du dessus, qui est translucide, sous forme de traits horizontaux (`a04-lock.png`, groupe Camille).
- Proposition : n’afficher que les 8 px qui dépassent sous la carte (`clip-path: inset(calc(100% - 8px) 0 0 0 round 0 0 18px 18px)`) et rendre la carte du dessus plus opaque (`rgba(48,48,56,.78)`).

**SYS-27 · P2 · « Numéro inconnu » pour un SMS**
- Où : `src/server/scenario/world.ts:37`, `lock.tsx:110,150`.
- Constat : sur iOS, un SMS d’un numéro non enregistré affiche le numéro ; « Numéro inconnu » ne sert qu’aux appels masqués.
- Proposition : « +33 6 39 98 12 07 » **[Proposition]** (choisir dans une plage réservée à la fiction par l’Arcep, à vérifier). Une fois déverrouillé, le fil de Messages peut afficher « Peut-être : Hubert Lacombe-Fontaine », comme iOS le fait d’après une signature (à transmettre à l’agent Messages).

**SYS-28 · P2 (optionnel) · « Urgence » : fiche médicale**
- Où : `lock.tsx:243-251`.
- Proposition : la feuille « Appel d’urgence » propose aussi « Fiche médicale » : « Maxime Duroc · Groupe sanguin : O+ · Allergies : la synergie · Contact d’urgence : Maman 🙏 ». **À trancher** : la fiche iOS montre aussi la date de naissance, ce qui doublerait l’indice du code. Si on l’ajoute, ne pas y mettre la date.

**SYS-29 · P1 · L’appareil photo montre un dessin**
- Où : `src/client/screens/lock.tsx:264-327` (`CameraView`, cellule en SVG).
- Proposition : une **photo** réaliste de la cellule (mur gris, néon, banc, porte à hublot), avec un grain animé en CSS, un léger balancement (`@keyframes sway` ±1,5 px, 4 s) et une exposition qui varie. Ajouter le zoom « 0,5 · 1× · 2 », l’indicateur « HDR », et une vignette en bas à gauche qui ouvre la dernière photo de Biscotte. Commande média : voir le lot 9.

### 2.4 Écran d’accueil

**SYS-30 · P1 · Trop peu d’applis, page 2 presque vide**
- Où : `src/client/screens/home.tsx:14-16` (8 applis en page 1, 4 dans le dock, 2 en page 2) ; page 2 `home.tsx:187-198` (`a15-home-p2.png` : 60 % de la page est vide).
- Proposition : une vingtaine d’**applis de décor** parodiques, chacune ouvrant **un seul écran** crédible, sans champ de code ni rien qui ressemble à une énigme, et **aucun contenu daté entre 23 h et 2 h 30**. Liste **[Proposition]** :

  | Appli | Évoque | Écran unique |
  |---|---|---|
  | Horloge | (système) | Alarmes : « 6:30 Aller bosser 💼 » (désactivée), « 7:00 SYNERGIE !!! » (désactivée), « Dim. 10:00 Foulard Mamie » |
  | Rappels | (système) | « Foulard pour Mamie (PAS rose bonbon) », « Rendre la perceuse à Jojo », « Résilier la salle de sport (depuis 2023) », « ~~Demander une augmentation~~ » |
  | Portefeuille | (système) | Banque Populiste •• 4417 · Badge Synergex (« désactivé ») · Fidélité Le Fournil 8/10 · Billet « Fête de la Frite, Roubaix » (expiré) |
  | jStore | magasin d’applis | « Mises à jour (9) », « jOS 18.2 · Installer cette nuit ? » |
  | Linkedout | réseau pro | « Félicitez Kelly (Comptabilité) pour son nouveau poste : Chargée de synergie transverse junior » ; « 1 commissaire a consulté votre profil » |
  | Tchims | messagerie d’entreprise | « Votre compte a été désactivé par l’administrateur. Motif : fin de collaboration. Contactez Nadège (RH). » |
  | Spotifaille | musique | En écoute : « Synergie (remix) — Le Président et ses slides » (cohérent avec le centre de contrôle) ; playlists « Afterwork 🔥 (Jojo) », « Mamie Josette · accordéon » |
  | Deliverouille | livraison de repas | « Commander à nouveau : Poke bowl (froid), hier 12:31 » |
  | Hiboulingo | langues | « Série perdue : 41 jours. Le hibou n’est pas en colère. Il est déçu. » |
  | Banque Populiste | banque | Solde 12,47 € ; « Synergex · solde de tout compte +312,40 € » ; « Fleuriste Valmont −35,00 € » |
  | Doctolibre | rendez-vous médicaux | « Dr El Yazidi, dentiste · jeudi 14:30 » (fait écho à la note « Dentiste ») |
  | Stravaille | course à pied | « Dernière activité : il y a 214 jours · 1,2 km · “Je reprends lundi” » |
  | Uberk | VTC | « Où allez-vous ? » ; raccourcis Domicile, Synergex (barré) |
  | Le Bon Recoin | petites annonces | Favori « Perceuse (à rendre à Jojo) » ; message « Toujours dispo, le canapé ? » |
  | Candy Crouche | jeu | « Niveau 1 287 · Plus de vies. Prochaine vie dans 29 min. » |
  | TER Panique | trains régionaux | « Votre 7:48 Valmont → Lille est supprimé. Comme votre poste. » |
  | Appareil photo, Calculatrice, Boussole, Dictaphone, Fichiers, Traduire | (système) | Appareil photo et calculatrice existent déjà dans le centre de contrôle (`screens/tools.tsx`), il suffit de leur donner une icône |

  Danger à surveiller : ne mettre ni « Burger Titan », ni « boulevard Foch », ni « 212 », ni « Bestia », ni « Magnolias » dans ce décor (réponses des enveloppes 4 et 5, et du lieu).

**SYS-31 · P1 · Aucun dossier**
- Proposition : en page 2, deux dossiers iOS (tuile 3 × 3 en verre, ouverture avec zoom et flou) : « Boulot 🙃 » (Tchims, Linkedout, Authentificateur, Doctolibre) et « Jeux » (Candy Crouche, Sudoku, Échecs) ; en page 3, « Utilitaires » (Calculatrice, Boussole, Dictaphone, Fichiers, Traduire) et « Courses » (Deliverouille, Le Bon Recoin, Uberk). La Bibliothèque d’apps (`home.tsx:18-27`) se remplit d’elle-même.

**SYS-32 · P1 · Pastilles à zéro au réveil**
- Où : `src/client/screens/home.tsx:34-56` (`base = unlockedAt + 1500` : rien de ce qui précède le déverrouillage n’est compté).
- Constat (vérifié) : juste après le déverrouillage, WhatsUp n’a pas de pastille alors que Camille et Jojo ont écrit dans la nuit et que l’écran verrouillé les affichait ; le Téléphone n’en a pas non plus malgré « 14 appels manqués » (`a09-home.png`).
- Proposition : des pastilles « vécues » envoyées par le serveur (`initialBadges`, sans rien de secret) et ajoutées au calcul actuel : Téléphone 15, WhatsUp 23, Gmaille 2 847 (crédible et drôle), Instagrim 9, Facebouc 4, jStore 9, Réglages 1, Hiboulingo 1, Linkedout 3. Elles baissent quand on ouvre l’appli.

**SYS-33 · P2 · Le widget Suggestions parle comme un jeu**
- Où : `home.tsx:176` (« Il vous a posé une question. Répondez-lui. »).
- Proposition : l’aperçu du dernier message, comme Siri : « Pour réclamer le rapport du légiste, j’ai besoin… » avec « Messages · il y a 2 min » ; pastille « 1 ».

**SYS-34 · P1 · Pas de Spotlight**
- Constat : `grep -ri spotlight src/client` est vide ; balayer le milieu de l’accueil vers le bas ne fait rien.
- Proposition : nouveau `src/client/screens/spotlight.tsx`. Le geste « glisser vers le bas au milieu de l’accueil » (dans `SystemGestures`, `system.tsx:250-310`) ouvre un champ en haut avec clavier, « Suggestions Siri » (4 applis), puis des résultats **uniquement parmi ce qui est déjà livré au client** : applis, contacts (`state.contacts`), titres de notes, réglages. Ligne « Rechercher sur le Web » qui ouvre le Navigateur avec la requête (sa recherche passe déjà par le serveur). Recherches récentes **[Proposition]** : « gueule de bois remède », « comment démissionner avec classe », « chat qui mange des élastiques ».

**SYS-35 · P1 · Pas de sélecteur d’applis**
- Proposition : nouveau `src/client/screens/switcher.tsx`. Glisser depuis la barre d’accueil et tenir 300 ms (ou toucher deux fois la barre sur ordinateur) : cartes des 5 dernières routes ouvertes (rendu réel de l’appli mis à l’échelle 0,62, `pointer-events: none`, seulement les 3 premières en direct), défilement horizontal, glisser une carte vers le haut pour la fermer. Pile tenue dans `SysState` (`src/client/ui/ios.tsx:13`). Au départ, deux cartes de la veille : Spotifaille (« Synergie (remix) ») et Appareil photo.

**SYS-36 · P2 · Pas d’appui long sur les icônes**
- Où : `home.tsx:58-70` (`Icon` n’a qu’un `onClick`).
- Proposition : appui de 450 ms → l’icône se soulève, le fond se floute, menu contextuel. Téléphone : « Appeler Maman 🙏 » ; Messages : « Nouveau message » ; pour toutes : « Modifier l’écran d’accueil », « Supprimer l’app » → alerte « Impossible de supprimer cette app : elle est placée sous scellés. » **[Proposition]**

**SYS-37 · P2 · Pas de vue Aujourd’hui**
- Proposition : une page -1 (glisser vers la droite depuis la page 1) avec quelques widgets : « Temps d’écran · moyenne 6 h 42 · Instagrim 3 h 12 », « Souvenir · Il y a 1 an », la météo heure par heure, les Rappels.

**SYS-38 · P1 · Un fond d’écran d’illustration, pas de photo personnelle**
- Où : `src/client/ui/ios.tsx:225-275` (`Wallpaper` : collines vectorielles violettes, mêmes traits de pluie figés partout).
- Constat : sur un vrai téléphone, le fond d’écran est une photo à soi ; c’est le premier signe que le téléphone appartient à quelqu’un.
- Proposition : écran verrouillé = **photo de Biscotte** (le chat) avec l’effet de profondeur d’iOS (l’heure passe derrière les oreilles : une 2ᵉ image détourée en PNG transparent, posée au-dessus de l’heure) ; accueil = la même photo floutée en CSS (`filter: blur(28px) saturate(1.3); transform: scale(1.15)`), ou une photo de Max et Camille. Garder le SVG comme repli. Commande média : lot 9.

**SYS-39 · P2 · Le widget Souvenir ne bouge pas**
- Où : `home.tsx:190-193` (une seule photo, `ph-biscotte-1`).
- Proposition : faire tourner 3 souvenirs toutes les 8 s avec fondu (« Biscotte au fil des jours », « Il y a 1 an · Roubaix », « Week-end à la mer ») parmi les photos déjà livrées.

### 2.5 Barre d’état, heure, batterie, réseau

**SYS-40 · P1 (à vérifier sur iPhone) · Deux barres d’état sur un vrai iPhone**
- Où : `src/app/layout.tsx:9` (`statusBarStyle: "black-translucent"`), `src/app/manifest.ts:10` (`display: "standalone"`), `src/app/globals.css:68` (`.sbar { padding: var(--safe-t) … }`).
- Constat (déduit du code, non observé) : une PWA iOS ne peut pas masquer la barre d’état réelle. La fausse barre est donc posée **sous** la vraie : heure réelle et batterie réelle en haut, puis « 7:02 · 1 % » en dessous. `useNotch()` (`system.tsx:343`) masque déjà la fausse Dynamic Island au repos, mais pas la fausse barre.
- Proposition : sur Android, `display_override: ["fullscreen"]` dans le manifeste (la barre système disparaît, la fausse barre la remplace vraiment). Sur iPhone installé (`display-mode: standalone` et `safe-t` > 20 px), masquer la ligne de la fausse barre et garder l’heure du jeu là où iOS l’affiche aussi : écran verrouillé, centre de notifications, Dynamic Island. **À vérifier sur un iPhone avant de trancher.**

**SYS-41 · P2 · La batterie ne ressemble pas à celle d’iOS**
- Où : `src/client/ui/common.tsx:28-33`, `globals.css:71-75` ; vitesse de charge `game.tsx:217-220` (+1 % toutes les 30 s, 100 % au bout de 50 min).
- Proposition : le pourcentage **dans** la pile (iOS 16 et suivants), l’éclair quand la batterie charge, du vert pendant la charge et du rouge sous 10 % hors charge. Charge plus lente, plus crédible pour « un vieux chargeur » : +1 % toutes les 75 s (environ 50 % après une heure), puis 100 % au saut de l’audience (SYS-04).

**SYS-42 · P2 · Le réseau se contredit**
- Où : `common.tsx:26-27` (4 barres et Wi-Fi toujours affichés) ; `src/client/apps/reglages.tsx:134` (« Wi-Fi : Non connecté ») ; `system.tsx:594` (« Données cellulaires : une barre, deux les jours de fête. »).
- Proposition : 2 barres et « 4G », pas de glyphe Wi-Fi ; la tuile Wi-Fi du centre de contrôle allumée mais non connectée, comme iOS (glyphe plein, pas de nom de réseau).

**SYS-43 · P1 · Sur Android, ce n’est plus la police d’un iPhone**
- Où : `src/app/globals.css:32` (`--font: -apple-system, BlinkMacSystemFont, system-ui, "Segoe UI", Roboto, …`).
- Constat : sur Android, `system-ui` donne Roboto ; la moitié des joueurs voient un « iPhone » en Roboto.
- Proposition : charger Inter par `next/font/google` (voir `node_modules/next/dist/docs/01-app/01-getting-started/13-fonts.md`) et l’insérer **après** `-apple-system, BlinkMacSystemFont` : les appareils Apple gardent San Francisco, les autres ont Inter. Chiffres : `font-feature-settings: "tnum", "cv11"` pour l’heure.

### 2.6 Centre de notifications et bannières

**SYS-50 · P1 · Le centre de notifications oublie la nuit**
- Où : `src/client/screens/system.tsx:438-515` (ne lit que `state.notifications`) ; `LOCK_NOTIFS` vivent à part (`world.ts:36`, `state.lockScreen.notifications`).
- Constat (vérifié) : après le déverrouillage, le centre ne contient que le rappel de 7:05, le groupe « Les Synergies » et l’avocat (`a10-nc.png`). Les 14 appels manqués de Maman, Camille à 2:14 et Jojo à 6:40 ont disparu.
- Proposition : une section « Plus tôt » qui fusionne `LOCK_NOTIFS` et un nouvel **historique de la nuit** (fichier serveur `src/server/scenario/extra/night.ts`, public, sans aucun secret), groupé par appli, défilant. Textes au §3.1.

**SYS-51 · P2 · Finitions du centre de notifications**
- Où : `system.tsx:511` (bouton « Fermer ») ; `system.tsx:462-513` (pas de barre d’état) ; groupement par appli seulement (`groupByApp`, `system.tsx:432`).
- Proposition : supprimer « Fermer » (on remonte par la barre d’accueil ou un balayage vers le haut, déjà géré par `onPointerUp`) ; afficher la barre d’état ; grouper Messages et WhatsUp **par conversation** comme iOS ; en-tête « Notifications » au-dessus des groupes plus anciens ; heures relatives (SYS-22).

**SYS-52 · P2 · Bannières : « (2 messages) » et un seul son**
- Où : `src/client/screens/overlays.tsx:203` (préfixe « (2 messages) », « (3 messages) ») ; `overlays.tsx:206` (`playPing()` pour toutes les applis).
- Proposition : comme iOS, la dernière bannière seule (« Dédé : QUELQU’UN A VU… ») avec une petite pile dessous ; son selon l’appli avec `playNotif(n.app)` (`sound.ts:333`).

**SYS-53 · P2 · « Navigateur · Recherche suggérée »**
- Où : `src/server/engine.ts:157`.
- Constat : iOS n’envoie pas de « recherche suggérée » en notification ; on voit le coup de pouce du jeu.
- Proposition : une appli d’actualité parodique, « L’Écho de la Deûle » **[Proposition]** (icône papier journal), qui envoie les articles : « Sport · Marie-Christine Hennequin, batte d’or régionale de softball ». Elle sert aussi à l’audience (SYS-120).

**SYS-54 · P2 · « Rappel » s’affiche avec l’icône de Notes**
- Où : `src/server/scenario/events.ts:51` (`app: "notes"`).
- Proposition : `app: "rappels"`, avec l’appli Rappels de décor (SYS-30).

### 2.7 Centre de contrôle

**SYS-60 · P2 · Ce qui reste à faire après SYS-01**
- Où : `system.tsx:548-639`.
- Constat : bonne base (connexions, musique, Concentration, luminosité, volume, lampe, minuteur, calculatrice, appareil photo). Les répliques (`say()`, 8 occurrences) s’affichent dans une ligne de texte sous la grille, ce qu’iOS ne fait pas.
- Proposition : afficher ces répliques dans un petit panneau HUD façon iOS (pictogramme + 1 ligne, 1,6 s, centré en haut) ; quand le minuteur tourne, une activité en direct orange dans la Dynamic Island ; mode Avion : garder la blague, mais sous forme d’alerte iOS.

### 2.8 Transitions et gestes

**SYS-70 · P1 · Ouverture et fermeture d’appli « découpées »**
- Où : `system.tsx:79-95` (ouverture : `clipPath` de l’icône vers le plein écran, arrondi de 14 px à 0, 430 ms) ; `system.tsx:124-133` (fermeture) ; icône fantôme `system.tsx:153-164`.
- Constat (vérifié) : en cours d’ouverture, la fenêtre est un rectangle aux angles presque carrés qui **découpe** l’appli (le titre « Messages » est coupé, `a12-open-120.png`) et l’icône agrandie apparaît en transparence derrière. À la fermeture, on voit une appli rognée qui file vers l’icône (`a14-close-150.png`).
- Proposition : animer `transform` (translation + échelle depuis la boîte de l’icône) **et** `border-radius` (rayon de l’écran, environ 48 px, jusqu’à la toute fin), avec un ressort d’environ 500 ms (`cubic-bezier(.32,.72,0,1)`) ; l’icône se fond dans l’appli pendant les 120 premières ms ; l’accueil recule (`scale(.94)`) et se floute à 8 px. Fermeture inverse, qui suit le doigt depuis la barre d’accueil (le geste actuel, `system.tsx:266-276`, se contente d’une échelle minimale de 0,6).

**SYS-71 · P2 · Les consignes de gestes s’affichent dans le téléphone**
- Où : `system.tsx:333` (« Glissez vers le haut pour revenir à l’accueil », une seule fois) ; `src/client/apps/phone.tsx:667` (voir SYS-81).
- Proposition : les sortir du téléphone et les regrouper dans une carte « Mode d’emploi du téléphone » au salon (`src/client/screens/session.tsx`, couche application) : 5 pictogrammes — glisser du haut à gauche = notifications, du haut à droite = centre de contrôle, du bas = accueil, du bord gauche = retour, pastille Équipe = journal et fil du groupe — plus la règle des appels (« le premier qui décroche parle pour tout le monde »).

**SYS-72 · P2 · Barres de défilement visibles dans le cadre ordinateur**
- Constat (vérifié) : barres verticales et horizontales visibles dans Messages, le Téléphone et Facebouc (`a17-avocat.png`, `a34-after.png`).
- Proposition : `.device * { scrollbar-width: none } .device *::-webkit-scrollbar { display: none }` dans `globals.css`, et corriger le débordement horizontal du fil de l’avocat (agent Messages).

**SYS-73 · P2 (optionnel) · L’écran ne s’éteint jamais**
- Proposition : après 90 s sans toucher, l’écran s’assombrit (comme iOS) ; après 3 min, il se verrouille ; balayer vers le haut le déverrouille aussitôt avec l’animation Face ID réussie (le code est déjà connu). Les notifications arrivées entre-temps s’empilent sur l’écran verrouillé, ce qui est très réaliste. Désactivable dans les réglages du jeu.

### 2.9 Appels

**SYS-80 · P1 · Un appel sortant aboutit tout de suite**
- Où : `src/client/apps/phone.tsx` (écran d’appel, environ lignes 600 à 800) ; `sound.ts:382` (`startDialTone()` existe, jamais appelé).
- Constat (vérifié) : 400 ms après le toucher, le chrono affiche « 00:00 » et Jojo parle déjà (`a28-dial-400.png`).
- Proposition : une phase « appel… » de 2 à 3 sonneries (tonalité française, `startDialTone`), puis le son `pickup`, puis le chrono. Pour les contacts injoignables, « Échec de l’appel » ou la messagerie de Luca (le texte existe déjà, `phone.tsx:50`).

**SYS-81 · P1 · Des consignes de jeu sur l’écran d’appel**
- Où : `phone.tsx:667` (« Sonne chez tout le monde · le premier qui décroche mène l’appel ») ; `phone.tsx:710` (« Tu mènes l’appel · les autres écoutent »).
- Proposition : retirer la première (règle expliquée au salon, SYS-71) ; garder une seule puce de couche « jeu », compacte, au style de la pastille Équipe, en bas : « 🎧 Tu parles pour l’équipe » ou « 🎧 Bilal parle pour l’équipe ».

**SYS-82 · P2 · « Message » répond sans demander**
- Où : `phone.tsx:678` (refuse l’appel et affiche un toast « Réponse envoyée : … »).
- Proposition : une feuille d’actions iOS avec trois réponses et « Personnaliser… » : « Je ne peux pas parler, je suis en garde à vue. » ; « Je te rappelle dans 5 à 10 ans. » ; « En réunion avec un commandant. » **[Proposition]** ; puis l’envoi apparaît dans Messages.

**SYS-83 · P2 · Format du chrono**
- Où : `phone.tsx:655` (« 00:02 »).
- Proposition : « 0:02 », comme iOS (minutes sans zéro devant).

**SYS-84 · P1 · Des appels sans voix**
- Constat : les répliques s’affichent en grand au centre, mais aucun son pendant l’appel.
- Proposition : (a) un **babillage** synthétisé en Web Audio (syllabes courtes à hauteur variable, timbre propre à chaque contact : Maman aiguë et rapide, Jojo grave et traînant, avocat lent), joué pendant que la réplique s’écrit lettre par lettre ; (b) un léger souffle de ligne ; (c) présenter les répliques comme les « Sous-titres en direct » d’iOS (petit en-tête « Sous-titres en direct », bloc en verre), ce qui justifie le texte à l’écran.

**SYS-85 · P2 · Affiche de contact**
- Proposition : sur l’appel entrant, une « affiche de contact » plein écran comme iOS 17 (photo de Maman, nom en très gros) plutôt que l’initiale dans un rond. Commande média : lot 9.

**SYS-86 · P2 · Appel entrant pendant qu’on utilise le téléphone**
- Constat : un écran d’appel plein écran remplace l’appli ; un iPhone déverrouillé affiche plutôt une bannière d’appel en haut.
- Proposition : bannière compacte (nom, « mobile », boutons rond rouge et rond vert) qui s’ouvre en plein écran au toucher ; plein écran seulement sur l’écran verrouillé.

**SYS-87 · P2 · Messagerie en direct**
- Proposition **[Proposition]** : quand on refuse Maman, la « Messagerie en direct » d’iOS 17 affiche sa transcription en temps réel dans l’île : « Mon loulou c’est maman… je t’ai fait un gratin… rappelle-moi… ah et Madame Lefèvre dit que t’es à la télé… »

### 2.10 Sons et vibrations

**SYS-90 · P1 · Un moteur sonore presque inutilisé**
- Où : `src/client/sound.ts` (22 effets, 4 musiques). En dehors des réglages (`unlockAudio`, `setSound`, `setVolume`…), seuls `playPing`, `playError`, `playUnlock`, `playRing`, `playMusic("dance")` et `vibrate` sont appelés (vérifié par `grep` des imports dans `src/client`).
- Proposition de branchements :

  | Événement | Son | Vibration | Où brancher |
  |---|---|---|---|
  | Bannière selon l’appli | `playNotif(app)` (sms, whatsup, mail, missed) | 25 ms | `overlays.tsx:206` |
  | Touche du code, du clavier numérique | `playKey()` | 8 ms | `ui/common.tsx` (`Keypad`) |
  | Verrouillage, saut dans le temps | `lock` | 20 ms | lot 2, lot 5 |
  | Branchement au démarrage | nouveau `charge` (2 notes) | 30 ms | lot 2 |
  | Message envoyé / reçu dans le fil ouvert | `sent` / `recv` | — | pont central (SYS-91) |
  | Appel sortant | `startDialTone()` puis `pickup` | — | écran d’appel |
  | Raccrocher | `hangup` | 15 ms | écran d’appel |
  | Appel manqué | `missed` | `[30,60,30]` | écran d’appel |
  | Aide de l’avocat reçue | `hint` | 20 ms | lot 5 |
  | Enveloppe obtenue (mail de l’avocat) | `mail` | — | pont central |
  | Verdict | `verdict`, puis la musique `credits` | `[80,60,80,60,200]` | lot 5 |

**SYS-91 · P1 · Messages ne fait aucun bruit**
- Constat : `src/client/apps/messages.tsx` n’importe rien de `sound.ts`.
- Proposition : sans toucher aux applis, un composant `SfxBridge` (nouveau `src/client/sfx-bridge.tsx`, monté dans `GameRoot`) qui compare deux états successifs : un nouveau `msg` dans le fil de la route ouverte → `recv` ; une réponse `ok` à une action `say` ou `chat` → `sent` (à faire dans `act()`, `src/client/game.tsx:147`) ; un nouveau `mail` → `mail`.

**SYS-92 · P2 (à vérifier sur iPhone) · Mode silencieux et vibrations sur iOS**
- Constat : `navigator.vibrate` (`sound.ts:322`) n’existe pas dans Safari iOS : aucune vibration sur iPhone. Le Web Audio d’iOS peut être coupé par le bouton silencieux.
- Pistes à tester : `navigator.audioSession.type = "playback"` (Safari 16.4 et suivants) au premier geste ; pour la vibration, la case `<input type="checkbox" switch>` de Safari 18, dont le basculement produit un retour haptique sur iPhone (à confirmer avant de l’utiliser). Dans tous les cas, garder un indicateur visuel pour chaque vibration (règle du design système, §10).

**SYS-93 · P2 · Des fichiers et un contexte audio en double**
- Où : `public/sfx/*.wav` (aucune référence dans `src`), `public/ambience/*.wav` (doublons de `public/audio/music/*`) ; `src/client/apps/phone.tsx:69-80` (`dtmf` crée son propre `AudioContext`, qui échappe au volume maître et au réglage « son coupé »).
- Proposition : supprimer `public/sfx/`, remplacer `public/ambience/` par `startAmbience`, faire passer `dtmf` par le bus d’effets de `sound.ts`.

### 2.11 Matériaux, typographie et CSS

**SYS-100 · P2 · D’autres noms de classe globaux se marchent dessus**
- Où : `src/app/globals.css:385` (`.end { background: radial-gradient(… #1f4a2a …) }`, pensé pour l’écran de fin `overlays.tsx:343`) ; `globals.css:246-248` (`.sheet`, feuille Équipe) et `src/client/apps/messages.css:135` (`.sheet`, feuilles de Messages).
- Constat (vérifié) : toutes les `<span class="end">` des barres de navigation héritent du dégradé vert, ce qui se voit sur « Fermer » de la feuille Équipe (rectangle noir à halo vert, `b42-team.png`). La feuille Équipe hérite de la hauteur et de l’animation de la feuille de Messages dès que Messages a été ouvert.
- Proposition, en CSS seulement : `.screen.end { … }` au lieu de `.end` ; `.sheet-bg + .sheet { … }` pour la feuille Équipe, avec `height: auto` pour annuler la fuite. À terme, préfixer chaque fichier (règle déjà suivie par `hm-`, `lk-`, `nc`).

**SYS-101 · P2** : voir SYS-11 (espaces insécables).

**SYS-102 · P2 · Cadre ordinateur**
- Constat (vérifié, `d01-desktop.png`) : la pastille Équipe est rognée par l’angle arrondi du cadre ; la note « L’Afterwork se joue sur téléphone… » (`GameRoot.tsx:114`) est utile.
- Proposition : décaler `.teamx` de `max(10px, 22px)` dans le cadre ordinateur (`@media (min-width: 560px)`).

### 2.12 La couche « jeu » : ce qu’on assume et comment l’habiller

**SYS-110 · P1 · Des toasts pour parler au nom de la fiction**
- Où : 82 appels à `toast({ … })` (Facebouc 19, Messages 18, Téléphone 14, Instagrim 12, overlays 7, salon 4, Mapz 3, visionneuse 2…), affichés dans la bulle de la couche « jeu » (`globals.css:237-239`).
- Constat : des répliques comme « Message supprimé (il reste dans « Messages supprimés »). » ou « Supprimer une pièce du dossier ? L’avocat ne le pardonnerait pas. » apparaissent dans une bulle qui n’existe pas sur iOS, la même que celle qui dit « Bilal : « 0135 » (juste) ».
- Proposition : nouveau `src/client/ui/alert.tsx` avec trois primitives iOS : `sysAlert({ title, message, actions })` (alerte centrée de 270 px, en verre), `actionSheet({ actions })` (feuille du bas) et `hud({ icon, text })` (petit panneau centré, par exemple « ✓ Copié »). Réserver `toast()` à la couche « jeu » (actions des autres joueurs). La migration des 82 appels se fait appli par appli, par les agents concernés.

**SYS-111 · P2 · La pastille Équipe**
- Où : `overlays.tsx:14-26`, `system.css:133-137`.
- Constat : bien placée (rangée de la barre d’accueil, à gauche), discrète, signalée en jaune : c’est le bon choix pour l’unique élément de jeu permanent.
- Proposition : la masquer pendant la séquence d’allumage (SYS-10) et pendant le saut dans le temps ; ajouter un petit point vert « en ligne » par joueur ; garder la couleur jaune comme code de la couche « jeu » pour tous les éléments assumés (puce d’appel SYS-81, bandeau « en retard »).

**SYS-112 · Tableau : élément de jeu assumé ou élément à rendre diégétique**

| Élément | Aujourd’hui | Décision proposée |
|---|---|---|
| Salon, profil, QR, installation | couche application | **assumé**, plus une carte « Mode d’emploi du téléphone » (SYS-71) |
| Prologue | page de texte | **mixte** : 3 lignes en couche application, puis allumage diégétique (SYS-10) |
| « Besoin d’aide ? » | lien sous le clavier | **diégétique** : « Code oublié ? » (SYS-23) |
| Aide de l’avocat | notification « Numéro inconnu », puis suggestion « 💡 Un indice, Maître ? » dans Messages | **diégétique**, à garder |
| Pastille Équipe, journal, fil du groupe | pastille et feuille | **assumé** (seul élément permanent) |
| Toasts des autres joueurs | bulle en bas | **assumé** |
| Toasts de répliques de la fiction | bulle en bas | **diégétique** : alertes, feuilles, HUD (SYS-110) |
| « Sonne chez tout le monde… » | sur l’écran d’appel | **retiré** (règle au salon) |
| « Tu mènes l’appel… » / « Tu suis l’appel de… » | pilule sur l’écran d’appel | **assumé**, puce compacte jaune |
| Bulle « Glissez vers le haut… » | dans le téléphone | **retiré** (salon) |
| Bandeau « Connexion perdue » | haut de l’écran | **assumé** (indispensable) |
| Bandeau « Tu arrives en cours de partie » | haut de l’écran | **assumé** |
| Audience « Tribunal de Valmont » | écran inventé | **diégétique** : écran verrouillé, notifications, activité en direct (SYS-120) |
| Pastille « Verdict » | sur la navigation | **diégétique** : activité en direct dans l’île (SYS-05) |
| Écran « La vérité » et statistiques | couche application | **assumé**, sans fausse barre d’état (SYS-121) |

### 2.13 Audience et fin

**SYS-120 · P1 · L’audience se suit sur un écran inventé**
- Où : `src/client/screens/overlays.tsx:300-336`.
- Constat (vérifié, `b40-trial.png`) : écran « Audience en direct · Tribunal de Valmont · Maître Lacombe-Fontaine commente pour vous, par SMS. », avec des bulles et des points de suspension figés (`overlays.tsx:331`).
- Proposition (séquence, à jouer chez chacun) :
  1. Après la dernière réponse de la déposition et « Je file au tribunal », le téléphone **se verrouille** (son `lock`).
  2. **Saut dans le temps**, environ 3 s : sur l’écran verrouillé, les chiffres de l’heure défilent de 7:16 à 9:00 ; l’anneau de batterie se remplit (« Chargé ») ; le fond s’éclaircit (matin) ; une légende de la couche application en bas : « Deux heures plus tard… ».
  3. Une **activité en direct** apparaît en bas de l’écran verrouillé et dans la Dynamic Island : « L’Écho de la Deûle · EN DIRECT · Procès Duroc — Tribunal de Valmont », avec une barre de 6 étapes.
  4. Chaque SMS de l’audience (`trial-1` à `trial-6`) arrive en **notification sur l’écran verrouillé** (son `sms`, vibration) et fait avancer l’activité en direct. Toucher une notification déverrouille (animation Face ID réussie) et ouvre le vrai fil de Messages, avec l’indicateur de saisie d’iOS (trois points animés).
  5. 9:52 : notification de l’avocat « Vous êtes libre, Monsieur Duroc. » ; son `verdict` ; vibration longue ; l’activité passe à « LIBRE ✓ ».
- Fichiers : la séquence dans `overlays.tsx` (ou un nouveau `screens/timeskip.tsx`), l’activité en direct dans `system.tsx` (île), le décalage d’horloge en SYS-04.

**SYS-121 · P1 · La fin tombe d’un coup**
- Où : `overlays.tsx:338-376` (`EndScreen`) ; contenu final livré en silence (`events.ts:110`, `art-final`, `cam-fin`, `jo-fin`, `mam-fin`) ; musique `credits` jamais jouée.
- Proposition : après le verdict, 6 à 8 s d’épilogue **diégétique** sur l’écran verrouillé : les notifications finales arrivent l’une après l’autre (Camille, Jojo, Maman, L’Écho de la Deûle), la météo passe à « ☀︎ 12° », l’heure à 10:04. Les textes existent déjà dans `cam-fin`, `jo-fin`, `mam-fin` et `art-final` : il suffit de les mettre en scène. Puis la carte « La vérité » monte par-dessus le téléphone flouté, avec la musique `credits`. Retirer la fausse barre d’état de cette carte (couche application, `overlays.tsx:349`).

**SYS-122 · P2 · Indicateur de saisie figé**
- Où : `overlays.tsx:331` (« … » à 60 % d’opacité).
- Proposition : les trois points animés d’iOS (`@keyframes typing`, décalage de 0,15 s entre les points).

### 2.14 Divers

**SYS-130 · P2 · Restes du « Dossier »** : `AppId` contient `"dossier"` (`src/shared/types.ts:12`), avec un nom vide (`src/client/ui/icons.tsx:90`) et une pastille à 0 (`home.tsx:47`) ; les pièces arrivent maintenant par Gmaille et Messages, ce qui est plus crédible. Supprimer ces restes, et la ligne « Dossier → Déposition » de `TESTING.md`.

**SYS-131 · P2 · Lenteur à l’entrée** : 2 à 3,5 s de « Connexion à la partie… » après « Créer le salon » (mesuré en mode dev). À remesurer après `npm run build` ; si la lenteur persiste, afficher le salon dès la réponse de `POST /api/games` sans attendre le premier événement du flux.

**SYS-132 · P2 · Le joueur B reçoit le pseudo de A pré-rempli** (« RockyBiancaLéa ») : effet du profil gardé dans `localStorage`, partagé par les onglets d’un même navigateur. Ce n’est pas un problème en vraie partie (un téléphone par joueur), mais ça gêne les tests à deux onglets. On peut garder le profil dans `sessionStorage`.

**SYS-133 · P2 · Captures obsolètes** : `media/snaps/*.png` ne correspond plus au code. Les régénérer avec `scripts/snap.mjs` après chaque lot, ou les supprimer.

---

## 3. Contenus proposés

Tout est **[Proposition]**, à valider par l’agent scénario. Règles : aucune heure entre 23 h et 2 h 30 ; ni « Burger Titan », ni « Foch », ni « 212 », ni « Bestia », ni « Magnolias » ; rien qui ressemble à un code à saisir.

### 3.1 Historique de la nuit (centre de notifications, section « Plus tôt »)

La batterie lâche pendant le trajet (`content.ts:519`) : après cela, seuls les SMS, les messages WhatsUp et les appels manqués arrivent, et tous ensemble, à l’allumage.

| Heure | Appli | Titre | Texte |
|---|---|---|---|
| Ven. 17:45 | Tchims | Nadège (RH) | « Merci de restituer votre badge à l’accueil avant 18 h. Bonne continuation ! » |
| Ven. 18:03 | Banque Populiste | Virement reçu | « Synergex · solde de tout compte : +312,40 €. » |
| Ven. 18:20 | Linkedout | — | « Philippe-Henri Vanderbeck a mis à jour son poste : Président (toujours). » |
| Ven. 19:14 | Téléphone | Jojo le Boss | appel sortant de 4 min (existe déjà dans Récents) |
| Ven. 20:02 | Hiboulingo | 🦉 | « C’est l’heure de ta leçon d’espagnol ! ¿Dónde está la synergie? » |
| Ven. 20:40 | Spotifaille | — | « Jojo a ajouté 14 titres à “Afterwork 🔥”. » |
| Ven. 21:15 | Instagrim | — | « Kelly et 11 autres ont aimé votre story. » |
| Ven. 22:05 | Deliverouille | — | « Une petite faim après la soirée ? −20 % jusqu’à minuit 🍟 » |
| Sam. 7:02 (allumage) | jOS | Batterie faible | « 1 % restant · En charge. » |
| Sam. 7:02 (allumage) | jStore | — | « 9 mises à jour disponibles. » |

*(À recouper avec les contenus des agents Instagrim et Santé, pour éviter un doublon ou une contradiction.)*

### 3.2 Notifications d’ambiance pendant la partie

Toutes `silent: true` (centre de notifications seulement, sans bannière) sauf mention contraire, une toutes les 6 à 9 min environ, pour ne pas gêner l’enquête.
- +4 min, Météo : « Pluie attendue jusqu’à 11 h. Prenez un parapluie. (Ou restez en cellule.) »
- +11 min, Linkedout : « Félicitez Kelly pour son nouveau poste : Chargée de synergie transverse junior. »
- +18 min, Hiboulingo (bannière) : « 🦉 Même en garde à vue, 5 minutes d’espagnol ? »
- +26 min, TER Panique : « Votre 7:48 Valmont → Lille est supprimé. »
- +33 min, jStore : « Hiboulingo a été mis à jour : le hibou est encore plus déçu. »
- +41 min, Spotifaille : « Votre récap de la semaine : “Synergie (remix)”, 47 écoutes. »
- +50 min, jOS : « Votre jPhone se trouve à proximité d’un commissariat. Ce n’est pas une blague. »

### 3.3 Textes d’interface à remplacer

| Où | Actuel | Proposé |
|---|---|---|
| `lock.tsx:237` | Besoin d’aide ? | Code oublié ? (après une 1re erreur) |
| `lock.tsx:68` | Code incorrect | (aucun texte : secousse, vibration, son `error`) |
| `engine.ts:584` → client | Doucement… | (ignoré côté client) |
| `phone.tsx:667` | Sonne chez tout le monde · le premier qui décroche mène l’appel | (retiré ; règle au salon) |
| `phone.tsx:710` | Tu mènes l’appel · les autres écoutent | 🎧 Tu parles pour l’équipe |
| `phone.tsx:655` | 00:02 | 0:02 |
| `phone.tsx:678` | toast « Réponse envoyée : … » | feuille d’actions (SYS-82) |
| `system.tsx:333` | Glissez vers le haut pour revenir à l’accueil | (retiré ; salon) |
| `system.tsx:511` | Fermer | (retiré) |
| `home.tsx:176` | Il vous a posé une question. Répondez-lui. | aperçu du dernier message · « Messages · il y a 2 min » |
| `overlays.tsx:203` | (2 messages) Dédé : … | Dédé : … (pile de cartes dessous) |
| `overlays.tsx:325` | Maître Lacombe-Fontaine commente pour vous, par SMS. | (écran remplacé, SYS-120) |
| `GameRoot.tsx:307` | 🏛️ Verdict : Max est libre · Revoir | activité en direct « ⚖️ Libre » |
| `world.ts:37` | Numéro inconnu | +33 6 39 98 12 07 (plage de fiction à vérifier) |
| `engine.ts:157` | Navigateur · Recherche suggérée | L’Écho de la Deûle |
| `screens/phone.tsx:15-20` | Écran noir. Bruit de verrou. … quelque chose vibre… | script de SYS-10 |

---

## 4. Captures de référence (dossier de travail du §0, sous `shots/`)

| Fichier | Ce qu’on y voit |
|---|---|
| `a03-prologue.png` | prologue texte, « 7 / h 02 » coupé |
| `a04-lock.png` | widget batterie cassé (`.ring`), piles de notifications |
| `a06-code-faux.png` | « Doucement… » à la place de l’erreur |
| `a08-unlock-600.png`, `a09-home.png` | déverrouillage (cadenas dans l’île), accueil page 1 |
| `a10-nc.png` | centre de notifications sans la nuit, bouton « Fermer » |
| `a11-cc-b.png` | centre de contrôle sans flou |
| `a12-open-120.png`, `a14-close-150.png` | ouverture et fermeture découpées |
| `a15-home-p2.png`, `a16-library.png` | page 2 presque vide, Bibliothèque d’apps |
| `b20.png`, `b22-call.png`, `a22-spect.png` | appel entrant, meneur, spectateur |
| `b23-min.png`, `b24-island-big.png` | Dynamic Island réduite et agrandie |
| `a28-dial-400.png` | appel sortant connecté en 400 ms |
| `a34-after.png` | Récents à 19:36 et 19:38 (heure réelle) |
| `a37-msg-sheet.png` | « Message » refuse sans feuille d’actions |
| `b40-trial.png` | audience : 7:16 dans la barre, 9 h 00 dans le SMS |
| `a41.png` | écran « La vérité » |
| `a42-view-pv.png`, `a43-view-vid.png`, `a44-fb.png` | pastille de verdict sur la navigation ; stories de Facebouc cassées |
| `b42-team.png` | feuille Équipe, « Fermer » sur fond vert (`.end`) |
| `d01-desktop.png` | cadre ordinateur |

---

## 5. Plan d’implémentation

Principe : une **phase 1** courte et séquentielle (le socle commun et les P0), puis une **phase 2** de lots parallèles **qui ne partagent aucun fichier**, puis une **phase 3** de vérification. Un fichier n’appartient qu’à un seul lot par phase.

### Phase 1 — Lot 1 « Socle et P0 » (un seul agent, à faire en premier)

- Tâches : SYS-01 (ordre des préfixes), SYS-02 (supprimer `.ring`), SYS-100 (portée de `.end` et `.sheet`), SYS-72 (barres de défilement), SYS-03 (heure des Récents), SYS-04 (décalage d’horloge : type, projection, moteur, `fictionTime`, `battery`), SYS-41 et SYS-42 (barre d’état), SYS-43 (police Inter), SYS-11 (`ui/typo.ts`), SYS-06 (envoi du code, deux lignes dans `lock.tsx`), et **les types dont la phase 2 aura besoin** : identifiants des applis de décor dans `AppId`, `initialBadges`, `nightNotifs`, `clock` dans `ClientState`.
- Fichiers : `src/app/globals.css`, `src/client/screens/system.css`, `src/client/screens/home.css`, `src/client/screens/lock.css`, `src/client/ui/ios.css`, `src/client/ui/common.tsx`, nouveau `src/client/ui/typo.ts`, `src/client/game.tsx`, `src/app/layout.tsx`, `src/app/manifest.ts`, `src/shared/types.ts`, `src/server/projection.ts`, `src/server/engine.ts`, `src/client/apps/phone.tsx` (lignes 254 et 655 seulement), `src/client/screens/lock.tsx` (lignes 78-88 seulement).
- ⚠️ `apps/phone.tsx` et `lock.tsx` sont aussi touchés en phase 2 ; ces quelques lignes doivent être fusionnées avant que la phase 2 commence.
- Contrôle : `npm run build && npm run leak-check` ; aucune règle de la CSS servie avec `-webkit-backdrop-filter` seul ; capture de l’écran verrouillé (3 widgets alignés) ; heure à 9:00 pendant l’audience ; Récents à l’heure du jeu.

### Phase 2 — lots parallèles

**Lot 2 « Allumage et écran verrouillé »**
- Tâches : SYS-10, SYS-12 (prologue), SYS-20 à SYS-29.
- Fichiers : `src/client/screens/phone.tsx` (Prologue), `src/client/screens/lock.tsx`, `src/client/screens/lock.css`, nouveaux `src/client/screens/boot.tsx` et `src/client/screens/boot.css`.
- Garder l’interface `Prologue({ onDone })` pour ne pas toucher `GameRoot.tsx`. La séquence d’allumage vit dans `boot.tsx` et s’enchaîne avant l’écran verrouillé.
- Dépend de : lot 1 (`StatusBar variant="lock"`, `typo`), lot 9 (photo de la cellule ; repli SVG en attendant).

**Lot 3 « Écran d’accueil et applis de décor »**
- Tâches : SYS-30, 31, 32 (affichage), 33, 36, 37, 39.
- Fichiers : `src/client/screens/home.tsx`, `src/client/screens/home.css`, `src/client/ui/icons.tsx` (nouvelles icônes parodiques, sans logo réel), nouveaux `src/client/apps/decor/*.tsx`, `src/client/apps/decor/decor.css` et `src/client/apps/decor/index.tsx` (exporte `DecorApp({ id })` et `DECOR_APPS`).
- Ne touche pas `GameRoot.tsx` : le lot 4 y ajoute la route `case` des applis de décor vers `DecorApp`.

**Lot 4 « Couche système »**
- Tâches : SYS-05 (activité en direct dans l’île, retrait de `.endpill`), SYS-34 (Spotlight), SYS-35 (sélecteur d’applis), SYS-38 (fond d’écran photo, profondeur), SYS-50, SYS-51 (centre de notifications), SYS-60 (centre de contrôle, HUD, minuteur dans l’île), SYS-70 (ouverture et fermeture), SYS-71 (retirer la bulle d’astuce), SYS-73 (veille, optionnel), SYS-102 ; partie « île » de SYS-120.
- Fichiers : `src/client/screens/system.tsx`, `src/client/screens/system.css`, `src/client/screens/tools.tsx`, `src/client/ui/ios.tsx` (`SysState`, `Wallpaper`), nouveaux `src/client/screens/spotlight.tsx` et `src/client/screens/switcher.tsx`, `src/client/GameRoot.tsx` (montage de Spotlight, du sélecteur, de `SfxBridge` (lot 6) et des routes de décor (lot 3)).
- Interfaces convenues : `DecorApp`, `DECOR_APPS` (lot 3), `SfxBridge` (lot 6), `startTimeSkip()` (lot 5).

**Lot 5 « Couche jeu, audience et fin »**
- Tâches : SYS-52 (bannières), SYS-110 (API `sysAlert`, `actionSheet`, `hud`), SYS-111, SYS-71 (carte « Mode d’emploi » au salon), SYS-120 (saut dans le temps, écran verrouillé de l’audience), SYS-121, SYS-122.
- Fichiers : `src/client/screens/overlays.tsx`, `src/client/screens/session.tsx`, nouveaux `src/client/ui/alert.tsx`, `src/client/ui/alert.css`, `src/client/screens/timeskip.tsx`.
- Après la livraison de `alert.tsx`, prévenir les agents des applis pour la migration des 82 `toast()` (dans leurs propres fichiers).

**Lot 6 « Sons et haptique »**
- Tâches : SYS-90, SYS-91, SYS-92 (essais sur appareil), SYS-93, sons nouveaux : `charge`, Face ID raté, babillage des appels (SYS-84a).
- Fichiers : `src/client/sound.ts`, nouveau `src/client/sfx-bridge.tsx`, `media/src/audio/*` (génération), `public/audio/*` (nouveaux fichiers), suppression de `public/sfx/` et de `public/ambience/` (une fois les deux `new Audio` retirés par les lots 2 et 5 : faire cette suppression en dernier).

**Lot 7 « Écran d’appel »**
- Tâches : SYS-80, SYS-81, SYS-82, SYS-83 (si pas fait au lot 1), SYS-84 (b, c), SYS-85, SYS-86, SYS-87.
- Fichiers : `src/client/apps/phone.tsx` (partie `CallScreen`), `src/client/apps/phone.css`.
- ⚠️ Ces fichiers portent aussi l’appli Téléphone, qui relève de l’audit des applis : confier ce lot **au même agent** que l’appli Téléphone, ou le placer après lui.

**Lot 8 « Contenus système (serveur) »**
- Tâches : §3.1 (historique de la nuit), §3.2 (ambiance), SYS-32 (valeurs de `initialBadges`), SYS-27, SYS-53, SYS-54.
- Fichiers : nouveau `src/server/scenario/extra/night.ts`, `src/server/scenario/extra/index.ts`, `src/server/scenario/world.ts` (`LOCK_NOTIFS`), `src/server/scenario/events.ts`, `src/server/projection.ts` (remplir les champs ajoutés au lot 1).
- Contrôle : `npm run leak-check`, `npm run e2e`.

**Lot 9 « Médias système » (agent médias)**
- Commandes : photo de Biscotte pour l’écran verrouillé, avec son détourage en PNG transparent (effet de profondeur) ; variante pour l’accueil ; photo de la cellule pour l’appareil photo (et une boucle de 3 s si possible) ; affiches de contact (Maman, Jojo, Camille ; pas d’affiche pour l’avocat, inconnu) ; mot-logo « jOS » en vecteur ; icônes des applis de décor (lot 3) si l’on veut aller plus loin que le SVG.
- Fichiers : `media/src/…`, nouveau `public/system/*.webp` (ces images ne sont pas secrètes, elles peuvent être statiques).

### Phase 3 — Vérification (un agent)

1. `npm run build && npm run leak-check && npm run e2e` (serveur avec `AFW_TIME_SCALE=0.05`).
2. Une partie complète à deux onglets avec les scripts de ce rapport (`srv.mjs`, `c.sh`), et des captures aux mêmes étapes qu’au §4, pour comparer.
3. Essai sur un **vrai iPhone** (PWA installée : SYS-40, SYS-92) et sur un **vrai Android** (flou, police, plein écran).
4. Lancer `/slop-check` sur les nouveaux écrans et les nouveaux textes, puis régénérer `media/snaps/`.
