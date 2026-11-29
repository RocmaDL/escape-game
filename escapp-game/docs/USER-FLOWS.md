# Flux utilisateur — L’Afterwork (PWA)

Statut : brouillon à valider · Date : 29 nov. 2026 · Aligné sur le document de conception en ligne (voir `PRD.md`, §7)
Voir aussi : `USER-STORIES.md`, `DESIGN-SYSTEM.md`, `maquettes/index.html`.

**[Document]** = dit par le document de conception. **[Décidé]** = validé par Rocma. **[Proposition]** = à confirmer.

Convention : « le serveur » désigne la logique côté Supabase (base, fonctions, planificateur). Les joueurs n’y accèdent jamais directement. Tous les joueurs sont dans la même pièce. Les joueurs incarnent ensemble le héros, seul dans sa cellule, qui a gardé son téléphone. Tout le jeu se passe dans ce téléphone.

---

## A. Créer et rejoindre une partie

```
Joueur 1 ouvre l’appli
  → « Nouvelle partie »
  → choisit un pseudo et une couleur
  → étape facultative : « Activer les notifications » (flux I)
  → le serveur crée le salon : code + lien
  → Joueur 1 partage le lien

Joueurs 2 à 4 : ouvrent le lien (ou saisissent le code)
  → choisissent un pseudo et une couleur
  → entrent dans le salon

Joueur 5 : ouvre le lien → « Partie complète », aucune entrée

Salon : liste des présents
  → n’importe quel joueur touche « Commencer »
  → flux C (début de partie)
```
Cas limites : lien expiré ou inconnu → message clair ; pseudo déjà pris → proposition d’un autre ; trop de tentatives de code de salon → blocage temporaire. [Proposition]

## B. Rejoindre en cours de partie, ou reprendre sa place [Décidé]

```
Arrivant ouvre le lien d’une partie déjà lancée (moins de 4 joueurs connectés)
  → pseudo + couleur
  → arrive directement sur le téléphone du héros (verrouillé ou non, comme le groupe),
    sans écran « Commencer »
  → une bannière « Voir le journal » l’invite à se mettre à niveau
  → le journal rappelle tout : messages de l’avocat, découvertes, enveloppes,
    essais de code, appels, messages du groupe

Joueur déjà dans la partie, session perdue (navigateur vidé, autre téléphone)
  → rejoint, puis « Je suis [pseudo] » parmi les places de joueurs déconnectés
  → retrouve sa couleur et sa place [Proposition]
```

## C. Début de partie : prologue et déverrouillage du téléphone [Document + Décidé]

```
« Commencer » → prologue identique sur les 4 téléphones
  (7 h, garde à vue, cellule : intro rapide, hors énigmes) [Document]
  → « Allumer le téléphone »
  → écran de verrouillage du téléphone du héros, avec ses notifications
  → les joueurs font défiler les notifications et lisent le message de l’avocat :
    « … Pouvez-vous me confirmer que vous êtes bien [nom prénom], né à [lieu] le [date] ? »
    [Document]
  → « Saisir le code » : clavier à 6 chiffres
     Le mot de passe est la date de naissance (format JJMMAA) [Décidé]
  → n’importe quel joueur saisit ; le navigateur envoie « j’essaie X »
  ├─ faux : « Ce n’est pas le bon code. », l’essai est au journal avec sa valeur
  └─ juste : le téléphone se déverrouille pour tout le groupe, en même temps,
     et l’écran d’accueil du téléphone s’affiche
```

## D. Explorer le téléphone (individuel) [Décidé]

```
Écran d’accueil façon iPhone
  → ouvre une application : Messages, Gmaille, WhatsUp, Instagrim, Facebouc,
    Navigateur, Réglages, Mapz, Galerie, Téléphone, Dossier
  → consulte une pièce
  → la découverte est inscrite au journal du groupe (auteur, pièce, heure)
Les autres joueurs :
  → ne voient pas l’écran de celui qui explore
  → voient apparaître l’entrée dans le journal, avec une notification discrète
```

## E. Échanger avec le groupe [Décidé]

```
Joueur ouvre « Équipe » (feuille par-dessus l’écran en cours)
  → onglet Messages : écrit un message ; onglet Journal : relit tout
  → le serveur diffuse ; badge et notification chez les autres joueurs
Fermer la feuille ramène à l’écran où l’on était.
```

## F. Message de l’avocat et code d’une enveloppe [Document + Décidé]

```
Un événement déclenche un message de l’avocat (il écrit par SMS ou mail, il ne voit jamais le héros)
  → dans la fiction : notification sur le téléphone du héros, badge sur Messages
  → hors fiction : notification système sur les téléphones réels (flux I)
  → le message contient une demande
    (exemple : « l’heure exacte d’arrivée chez le PDG, pour réclamer le rapport du légiste »)
Les joueurs cherchent la réponse dans les pièces du téléphone, puis saisissent un code
dans la conversation avec l’avocat (chiffres et texte acceptés)
  → le navigateur envoie « j’essaie X » → le serveur compare
  ├─ faux : « Ce n’est pas le bon code. », essai visible au journal avec sa valeur
  └─ juste :
       → l’avocat « obtient » l’élément demandé, l’enveloppe est marquée ouverte
       → les 4 téléphones reçoivent la notification en même temps
       → les pièces arrivent (mails de l’avocat, liens, messages) et le Dossier se met à jour
```
Exemples [Document] : 0 h 30 + 1 h 05 = 1 h 35 → `0135` ouvre l’enveloppe 2 ; la plaque complète du SUV, lue sur la story du parking, ouvre l’enveloppe 3 ; le nom-prénom du fils, donné à l’avocat pour la carte grise, ouvre l’enveloppe 4 ; l’adresse du fast-food, cherchée sur la carte du téléphone, ouvre l’enveloppe 5 ; le prénom du beau-frère ouvre l’enveloppe 6 [Document]. Valeurs du PDF : `GZ-777-LB`, `ENZO VANDERBECK`, `212 BOULEVARD FOCH`, `GAËTAN`.

Cas limite : deux joueurs envoient un code juste au même instant → une seule ouverture. [Proposition]

## G. Appeler le pote d’enfance [Document + Décidé]

```
Joueur ouvre l’application Téléphone → liste des contacts
  ├─ contact disponible (le pote d’enfance, aux moments à écrire) → « Appeler »
  │     → le joueur qui appelle mène l’appel
  │     → les autres voient « Joueur 2 appelle le pote d’enfance » et le suivent en direct
  │     → le pote demande l’info précise dont il a besoin pour pirater
  │       (exemple : le nom du réseau Wi-Fi de la caméra du voisin)
  │     → le joueur la donne ; le serveur compare (comme un code)
  │     → juste : il pirate, la suite arrive (pièce, vidéo) ; résumé au journal
  └─ contact indisponible → grisé, « Indisponible pour l’instant »
Un seul appel à la fois : si un appel est en cours, le Téléphone propose
« Suivre l’appel de Joueur 2 ».
```
Exemple [Document] : le pote ne peut pirater la caméra que si le joueur croise le post « Voisins vigilants » (la marque) et la liste des Wi-Fi (Réglages) → `DINGDONGCAM-14`, qui fait livrer la vidéo de l’enveloppe 4 (indice, pas une enveloppe). Le code qui ouvre l’enveloppe 4 est le nom-prénom du fils.

## H. Appel entrant [Décidé]

```
Déclencheur : enveloppe ouverte, code validé, découverte, plus un délai éventuel
  → à l’heure prévue : notification système (flux I) et, appli ouverte, ça sonne
    sur les 4 téléphones
Le premier qui décroche
  → verrouille la conversation (un seul « décrocheur »), mène l’appel
Les trois autres → suivent en direct, sans pouvoir intervenir
Fin de l’appel → un résumé entre dans le journal, l’effet prévu s’applique à tout le groupe
```
Cas limites [Proposition] : personne ne décroche au bout d’un délai à fixer → appel manqué au journal, rappelable ; le décrocheur perd sa connexion → le verrou se libère après un court délai. L’appelant de chaque événement est à écrire.

## I. Notifications hors de l’appli [Décidé]

```
Au salon : « Activer les notifications » (geste du joueur)
  ├─ iPhone, appli non installée → écran d’aide « Ajouter à l’écran d’accueil »
  ├─ autorisation accordée → l’appareil est abonné aux notifications de la partie
  └─ refusée ou impossible → bandeau discret « Notifications désactivées »,
     le jeu reste jouable appli ouverte

Un événement du groupe (message ou appel de l’avocat ou du pote, enveloppe ouverte)
  → le serveur l’envoie aussi en notification, appli fermée ou écran verrouillé
  → le joueur touche la notification → l’appli s’ouvre sur l’écran concerné
  → s’il n’intervient pas, le journal rappelle tout
```
Ne pas confondre : les notifications de l’écran de verrouillage du téléphone du héros (dans la fiction) et celles du téléphone réel du joueur.

## J. Reconnexion [Décidé]

```
Coupure réseau ou appli fermée
  → bandeau « Connexion perdue, reconnexion en cours », jeu en lecture seule
  → retour du réseau : l’appareil relit l’état du groupe
    (téléphone verrouillé ou non, enveloppes ouvertes, journal, messages, appel en cours)
  → bandeau « Connexion rétablie, 3 événements manqués » avec lien vers le journal
```

## K. Installer l’appli [Proposition]

```
Premier visiteur depuis un navigateur mobile
  → invitation discrète « Ajouter à l’écran d’accueil »
  → l’appli se lance en plein écran, avec son icône
  → sur iPhone, l’installation conditionne les notifications (flux I)
```

## L. Fin de partie [Proposition]

```
Accusation finale résolue (à écrire dans le document)
  → révélation : le beau-frère au volant, le frein à main oublié
  → écran de conclusion pour tous les joueurs
  → options : relire le journal, ou lancer une nouvelle partie
```
