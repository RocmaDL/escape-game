# Installation en PWA, tutoriel accompagné, fonctions iOS

Demande de Rocma, 2 décembre 2026. Décisions prises seul, sur délégation.

## 1. Pousser fortement l’installation

Aujourd’hui, l’accueil affiche un simple lien : « Ajoute l’appli à l’écran d’accueil pour jouer en plein écran ».

À faire :
- **Écran d’installation avant le salon** quand le jeu tourne dans un onglet (`display-mode: standalone` faux et `navigator.standalone` faux) :
  - un vrai écran, pas un lien ;
  - les étapes illustrées selon l’appareil :
    - Safari iOS : bouton Partager, « Sur l’écran d’accueil », puis « Ajouter » ;
    - Chrome Android : bouton natif via `beforeinstallprompt` ;
    - autres navigateurs : instructions du menu.
- **Ce qu’on gagne, dit en une ligne** : plein écran sans barre d’adresse, notifications sur iPhone (le push web n’existe sur iOS qu’une fois l’appli installée), vibrations, écran qui reste allumé.
- **Sortie possible** : « Jouer quand même dans le navigateur », en petit, avec un rappel discret dans le salon.
- **Code de partie** : il est conservé à travers l’installation, pour que le joueur retombe dans son salon. Le code passe dans `start_url` ou dans le presse-papiers, car le stockage de Safari et celui de l’appli installée sont séparés sur iOS.
- **Sur ordinateur** : pas d’écran bloquant, le cadre de téléphone suffit.

## 2. Tutoriel accompagné au lieu du mode d’emploi

Aujourd’hui, le salon affiche un mode d’emploi de 8 lignes (gestes, pastille Équipe, appels).

À faire : le mode d’emploi disparaît du salon. Le tutoriel est joué dans la fiction, au début de la partie, juste après le déverrouillage. Il est porté par l’avocat et par le téléphone lui-même, avec des bulles d’aide système à la manière d’iOS (`sysAlert` et `hud`). Le joueur fait chaque geste une fois :
1. ouvrir le centre de notifications, en glissant depuis le haut à gauche ;
2. revenir à l’accueil, par la barre du bas ;
3. ouvrir Messages et répondre à l’avocat ;
4. découvrir la pastille Équipe, avec le journal et les aides ;
5. entendre un premier appel, en expliquant que le premier à décrocher parle pour l’équipe.

Règles :
- chaque étape attend le geste du joueur et se valide toute seule ;
- le tutoriel ne se joue qu’une fois par joueur (mémorisé localement), et « Passer » est toujours visible ;
- le joueur qui arrive en retard ne le voit pas.

## 3. Fonctions iOS et PWA

| Fonction | État | Remarque |
|---|---|---|
| Vibration | Partielle | `navigator.vibrate` n’existe pas sur iOS. Le jeu bascule une case `<input type="checkbox" switch>`, ce qui produit un retour haptique sur iOS 18 et plus, mais seulement à la suite d’un geste du joueur. Les vibrations des notifications et des appels entrants ne se sentent donc pas sur iPhone. Sur Android, `navigator.vibrate` fonctionne. Le cadre du téléphone frémit à l’écran dans tous les cas. |
| Notifications push | Présente | `pushManager` et `requestPermission`. Sur iOS, il faut l’appli installée (iOS 16.4 et plus). |
| Plein écran, zones sûres | Présent | Manifeste `standalone`, `safe-area-inset-*`. |
| Partage | Présent | `navigator.share` (lien de partie, Galerie, Navigateur). |
| Écran toujours allumé | **Absent** | À ajouter : `navigator.wakeLock.request("screen")` pendant la partie (iOS 18.4 et plus dans l’appli installée). L’écran qui s’éteint en pleine enquête casse l’immersion. |
| Pastille de l’icône | **Absente** | À ajouter : `navigator.setAppBadge(n)` pour le nombre de non-lus (iOS 16.4 et plus, appli installée). |
| Boussole, gyroscope | À vérifier | `DeviceOrientationEvent.requestPermission()` sur iOS, à demander après un geste. |
