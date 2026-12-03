# Guide de test (clics et « monkey testing »)

Serveur : `AFW_TIME_SCALE=0.05 npm run dev` puis http://localhost:3210 (fenêtre ~420 × 900).
Ce fichier contient TOUTES les solutions : ne pas le montrer aux joueurs.

## Solutions

| Étape | Où saisir | Réponse |
|---|---|---|
| Téléphone | Écran verrouillé → « Saisir le code » | `140394` |
| Enveloppe 2 | Messages → Maître Lacombe-Fontaine (clavier 4 cases) | `0135` |
| Enveloppe 3 | même fil (champ texte) | `GZ-777-LB` |
| Vidéo | Téléphone → Jojo → « Tu peux pirater une caméra ? » | `DINGDONGCAM-14` |
| Enveloppe 4 | Fil de l’avocat (après la vidéo) ; avant, Instagrim → recherche « bestia » → Abonnements | `ENZO VANDERBECK` |
| Enveloppe 5 | Fil de l’avocat ; l’adresse se trouve dans Mapz → « burger » | `212 boulevard Foch` |
| Enveloppe 6 | Jojo appelle (ou l’appeler → « La photo du radar ») | `GAËTAN` (ou `GAETAN`) |
| Fin | Dossier → Déposition | Gaëtan Delattre · Julie… maîtresse du PDG · Un accident : le frein à main · J’y allais pour lui parler… |

Fausses fins : choisir la veuve, Enzo, les Corleoni ou « Moi-même » au volant.

## Parcours à vérifier

1. Accueil → Nouvelle partie → pseudo → Salon (code, QR, copier le lien, notifications, Modifier, Quitter).
2. Deuxième onglet sur `/p/CODE` → rejoindre (pseudo déjà pris → proposition ; couleur prise grisée).
3. Commencer → prologue chez tous → Allumer le téléphone → notifications → code faux (message neutre, journal) → « Besoin d’aide ? » → bon code : déverrouillé chez tous + cinématique Enveloppe 1.
4. Chaque appli depuis l’écran d’accueil (elle grandit depuis son icône et y revient), retour « ‹ Accueil », bouton retour du navigateur.
5. Pièces du Dossier → visionneuses (papier, photo, vidéo, story) → les pastilles « vu par » se remplissent.
6. Appel : un onglet appelle Jojo (meneur) ; l’autre voit « tu suis l’appel » sans pouvoir agir ; « Quitter l’écran d’appel » → barre verte « Suivre ».
7. Appel entrant : sonne partout ; le premier qui décroche mène ; refuser → appel manqué dans Téléphone › Récents.
8. Équipe (pastille) → Journal (filtres, « Voir ») et Messages (envoi, réactions) ; toast chez l’autre onglet.
9. Couper le serveur quelques secondes → bandeau orange, puis vert « N événements manqués ».
10. Fermer un onglet puis rouvrir `/p/CODE` dans un nouvel onglet → reprise automatique de la place ; si la place est occupée → nouveau joueur ou « Je suis … ».
11. 5ᵉ joueur → « Partie complète ».
12. Fin : après la bonne déposition, le téléphone se verrouille chez tous (écran noir, bruit de verrou), l’heure défile jusqu’à 9:00, la batterie se recharge, légende « Deux heures plus tard ». L’audience se suit sur l’écran verrouillé (SMS de l’avocat un à un, activité en direct « Tribunal de Valmont ») ; glisser vers le haut déverrouille et l’activité passe dans la Dynamic Island (toucher pour l’agrandir). Au verdict, les messages de la fin arrivent un à un sur l’écran verrouillé, puis la carte « La vérité » monte (statistiques, épilogue, musique). « Revenir au téléphone » la range ; l’île affiche « Libre » et la rouvre. Relire le journal, Nouvelle partie. Recharger pendant l’audience : arrivée directe au direct, sans rejouer le saut.

## Couche système

13. Mode d’emploi : au salon et dans la feuille Équipe (« Gestes du téléphone »). Plus aucune bulle « Glissez vers le haut » dans le téléphone.
14. Centre de notifications (glisser vers le bas depuis le haut, à gauche) : notifications de la partie, puis l’historique de la nuit. Rien entre 23 h et 2 h 30 hormis les trois alertes système de la bible §8. Toucher une notification ouvre son appli ; « Effacer » demande confirmation.
15. Centre de contrôle (haut, à droite) : mode Avion, données, Wi-Fi (ouvre Réglages), Bluetooth, Concentration (plus de bannières), luminosité et volume, lampe, minuteur, calculatrice, appareil photo, orientation, capture d’écran (flash, vignette). Chaque réglage répond par un petit panneau iOS. Minuteur 1 min : le compte à rebours passe dans la Dynamic Island et sonne même dans une appli.
16. Recherche (sur l’accueil, glisser vers le bas au milieu) : « maman », « wifi », un mot d’un message déjà reçu → applis, contacts, messages, mails, notes (titre seul si verrouillée), réglages. Un mot qui n’existe que dans une enveloppe fermée ne donne que « Rechercher sur le Web » (ex. « foch » avant l’enveloppe 5).
17. Sélecteur d’applis (dans une appli : glisser depuis la barre du bas et maintenir ; sur ordinateur, toucher deux fois la barre) : une carte par appli ouverte, avec son dernier écran. Toucher ouvre, glisser une carte vers le haut la ferme.
18. Dynamic Island : pendant un appel réduit, durée et ondes ; toucher l’agrandit (Raccrocher, Ouvrir l’appel). Minuteur en cours, audience en direct, « Libre » après la fin.
19. Bannières : une seule à la fois, avec le son de son appli ; glisser vers le haut la range, tirer vers le bas l’agrandit, toucher ouvre l’appli. Aucune en Concentration.
20. Veille : 90 s sans toucher → écran assombri ; 3 min → écran éteint. Un appel ou une notification le rallume ; toucher → écran verrouillé avec ce qui est arrivé entre-temps, glisser vers le haut pour revenir. Désactivable dans la feuille Équipe (« Veille automatique »). Sur ordinateur, les boutons du cadre : latéral (veille et réveil), volume (HUD le long du bord gauche), Action.
21. Sons : réception propre à chaque appli, envoi, tonalité d’appel sortant, sonnerie, verrouillage et déverrouillage, clic du clavier, capture d’écran. Fichiers dans `public/audio/` ; s’il en manque un, le son est synthétisé.

Monkey testing : cliquer partout, double-cliquer les boutons d’envoi, taper n’importe quoi dans les champs,
recharger la page à tout moment, naviguer en arrière/en avant, ouvrir des URL inventées (`#/n-importe-quoi`, `/p/XXXXXX`).
Rien ne doit planter ; les erreurs doivent être des messages clairs.

## Vrai téléphone

Sur un écran tactile étroit, `<html>` reçoit la classe `on-phone` : barre d’état du jPhone compacte sous celle du téléphone, barre blanche posée au-dessus de la barre d’accueil du téléphone, gestes partant de ces deux barres (tout au bord, c’est le téléphone qui répond). Chaque geste a aussi son toucher (heure, batterie, barre).

- Aperçu sur ordinateur : ajouter `?vue=safari` à l’adresse d’une partie (393 × 659, la hauteur visible dans Safari).
- Captures et gestes simulés (`npm run dev:fast` lancé) :
  `node scripts/snap.mjs --game CODE --token T --hash "#/notes" --safe 59,34 --swipe 196,808,196,560`
  `--safe 59,34` simule l’encoche et la barre d’accueil d’un iPhone ; `--swipe` fait glisser un doigt (`--mouse` : la souris) ; `--probe ".nc"` dit si un élément est affiché ; la sortie donne l’adresse obtenue.
- Attendu : glisser depuis la barre blanche ramène à l’accueil, au doigt comme à la souris ; depuis l’heure du jPhone, le centre de notifications s’ouvre.
