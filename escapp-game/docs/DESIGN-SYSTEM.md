# Design système — L’Afterwork (PWA)

Statut : brouillon à valider · Date : 29 nov. 2026
Voir aussi : `PRD.md`, `USER-FLOWS.md`, `USER-STORIES.md`, `wireframes/index.html` (prototype cliquable), `../PRODUCT.md`.

**[Décidé]** = validé par Rocma. **[Proposition]** = mon choix, à confirmer. Les rapports de contraste cités ont été calculés (formule WCAG 2), pas estimés.

Ce document fixe les règles avant le code. Une fois l’application construite, un `DESIGN.md` sera tiré de ce qui existe réellement.

---

## 1. Principes

1. **L’illusion du téléphone d’abord.** Tout ce qui est « dans la fiction » doit ressembler à un iPhone qu’on tient vraiment. [Décidé : interface proche d’un iPhone]
2. **Deux couches qui ne se mélangent pas.** L’interface de l’application (salon, équipe) se distingue du téléphone du héros et du dossier. On ne confond jamais un bouton de l’application avec un objet de l’histoire. [Proposition]
3. **Le comique vient du contenu, pas de la décoration.** Les noms détournés, les messages, les photos font rire. L’habillage reste sobre. [Proposition]
4. **Personne ne devine une solution depuis l’interface.** Aucun indicateur ne révèle qu’une réponse est proche (« presque »). [Proposition, cohérent avec « aucune pénalité » du document]
5. **Une même information, un même aspect, chez les quatre.** L’état commun (enveloppes, appel, journal) se présente identiquement sur tous les écrans. [Décidé : progression commune]

## 2. Les deux couches, plus les notifications du téléphone réel

| Couche | Ce que c’est | Aspect | Contient |
|---|---|---|---|
| **Application** | L’outil de jeu, hors fiction | Sombre, neutre, sans parodie | Accueil, profil, salon, « Équipe » (journal, messages), états d’erreur |
| **Téléphone du héros** | Le faux iPhone, tout le jeu [Document : le héros a gardé son téléphone en cellule] | iOS sombre, plein écran | Écran de verrouillage, écran d’accueil, applications (Messages, Gmaille, Dossier…), appels |

Il n’y a plus de « table » : le document dit que l’avocat ne voit jamais le héros et lui écrit par messages. Les enveloppes se consultent dans l’application « Dossier » du téléphone, et les demandes de code arrivent dans Messages. Les papiers (pièces imprimées du dossier) gardent le fond crème `#f2ece0` à l’intérieur du téléphone. Deux niveaux de notifications coexistent : celles de l’écran de verrouillage du héros (dans la fiction) et celles du téléphone réel du joueur.

## 3. Cadre du téléphone [Décidé]

- L’interface occupe tout l’écran réel. Il n’y a pas de faux cadre dessiné autour.
- Une **fausse barre d’état** en haut affiche l’heure du jeu et la batterie du héros. Elle remplace la barre réelle quand l’application est installée en plein écran. L’état de la batterie en cellule est à écrire : le héros a gardé son téléphone, et son historique GPS s’est interrompu quand la batterie a lâché. Les maquettes montrent une valeur d’exemple.
- La zone sûre de l’appareil est respectée (`env(safe-area-inset-*)`, `viewport-fit=cover`). Le contenu ne passe jamais sous l’encoche ni sous l’indicateur d’accueil.
- Orientation portrait uniquement.
- Les écrans de la couche Application n’ont pas de fausse barre d’état : c’est la vraie qui s’affiche.

## 4. Couleur

**Scène d’usage.** Des amis réunis le soir autour de leurs téléphones, lumière basse, dans un récit qui se passe de nuit puis sous les néons d’une garde à vue. Le thème sombre en découle, pas d’un réflexe de catégorie. [Proposition]

**Stratégie : sobre.** Des neutres sombres, un bleu d’action, et les couleurs d’état. La seule couleur « riche » est celle des joueurs. Le papier du dossier apporte l’unique grand aplat clair.

### Neutres et texte (couche Application et Téléphone)

| Rôle | Valeur | Remarque |
|---|---|---|
| Fond 0 | `#000000` | fond d’écran du téléphone |
| Fond 1 | `#1c1c1e` | cartes, listes groupées |
| Fond 2 | `#2c2c2e` | éléments surélevés, champs |
| Fond 3 | `#3a3a3c` | états actifs |
| Texte | `#ffffff` | 17,0:1 sur fond 1 |
| Texte secondaire | `#98989f` | 5,9:1 sur fond 1, 4,9:1 sur fond 2 |
| Texte tertiaire | `#5a5a5e` | **2,5:1 : interdit pour du texte lu**, réservé aux séparateurs et marques décoratives |
| Séparateur | `#38383a` | |

Ces valeurs se rapprochent des couleurs système iOS en mode sombre.

### Action et états

| Rôle | Valeur | Usage et contraste |
|---|---|---|
| Action (texte, lien) | `#0a84ff` | 4,7:1 sur fond 1 |
| Action sur surface relevée (fond 2) | `#4da3ff` | 5,3:1 sur fond 2. `#0a84ff` n’y donne que 3,8:1, refusé. |
| Bande de garde à vue | `#ffd60a` | texte noir 14,9:1. Réservée à l’accueil et à l’introduction, un seul accent graphique. |
| Bouton plein | `#0a6cff` | texte blanc 4,6:1. Le bleu iOS standard `#0a84ff` avec du blanc ne donne que 3,6:1, il est refusé. |
| Succès | `#30d158` | 8,4:1 sur fond 1 ; texte noir dessus 10,4:1 (blanc : 2,0:1, interdit) |
| Alerte | `#ff9f0a` | 8,3:1 sur fond 1 ; texte noir dessus |
| Erreur, refus d’appel | `#ff453a` | 5,0:1 sur fond 1 ; fond plein `#d70015` avec texte blanc 5,4:1 |

### Couleurs des joueurs [Proposition]

Quatre couleurs de la palette Okabe-Ito, conçue pour rester distinctes en cas de daltonisme. Elles ne portent jamais l’identité seules : chaque joueur a aussi son initiale.

| Joueur | Couleur | Sur fond 1 | Texte noir dessus |
|---|---|---|---|
| 1 | `#56b4e9` | 7,4:1 | 9,1:1 |
| 2 | `#e69f00` | 7,6:1 | 9,3:1 |
| 3 | `#cc79a7` | 5,6:1 | 6,9:1 |
| 4 | `#009e73` | 5,0:1 | 6,1:1 |

### Papier (dossier, enveloppes, pièces imprimées) [Proposition]

| Rôle | Valeur | Contraste |
|---|---|---|
| Papier | `#f2ece0` | |
| Encre | `#1d1a16` | 14,7:1 sur papier |
| Encre atténuée | `#5b544a` | 6,3:1 sur papier |

## 5. Typographie

- **Téléphone et Application** : pile système (`-apple-system, system-ui, "Segoe UI", sans-serif`). Sur iPhone, c’est San Francisco, ce qui donne l’authenticité recherchée sans fichier à embarquer. [Proposition]
- **Échelle** (inspirée des styles de texte iOS, en `rem` pour suivre la taille de texte de l’utilisateur) :

| Style | Taille | Graisse |
|---|---|---|
| Grand titre | 34 px | 700 |
| Titre 1 | 28 px | 700 |
| Titre 2 | 22 px | 700 |
| Titre de section | 17 px | 600 |
| Corps | 17 px | 400 |
| Texte courant secondaire | 15 px | 400 |
| Note | 13 px | 400 |
| Légende (étiquettes d’icônes) | 12 px | 400 |

- Nombres de code et heures : chiffres tabulaires (`font-variant-numeric: tabular-nums`).
- **Dossier (pièces imprimées)** : une face de « document officiel » pour les pièces de type procès-verbal, à choisir. Contrainte : ne pas utiliser de police monospace comme simple costume « technique ». La machine à écrire n’est justifiée que sur les pièces qui en sont réellement issues. [À décider]
- Aucun surtitre au-dessus des titres. Les titres portent seuls leur poids.

## 6. Espacement, formes, profondeur

- Grille de 4 px. Marges d’écran 16 px. Entre groupes : 24 px. Plus d’espace au-dessus d’un titre qu’en dessous.
- Rayons : petit 8 px, moyen 12 px, grand 20 px. Icônes d’applications : 22,4 % du côté (arrondi continu des icônes iOS).
- Listes « groupées » (fond 1 sur fond 0) plutôt que des cartes empilées. Pas de cartes dans des cartes.
- Profondeur : séparateurs et changement de fond, pas d’ombres portées sur le téléphone. Seules les feuilles (« Équipe ») et les bannières ont une ombre diffuse décalée.
- Pas de verre dépoli décoratif. Un flou n’est admis que derrière une feuille qui recouvre un contenu vivant.

## 7. Composants

Chaque composant existe en états : repos, appuyé, désactivé, chargement, erreur quand ils s’appliquent.

| Composant | Règles |
|---|---|
| **Barre d’état (fausse)** | Heure du jeu à gauche, batterie du héros à droite. Non interactive. |
| **Icône d’application** | 60 × 60, légende 12 px sous l’icône, badge rouge de notification en haut à droite. Cible tactile : 44 pt minimum autour. |
| **Dock** | Quatre emplacements maximum, fond fond 1 translucide sans flou décoratif. |
| **Barre de navigation** | Titre centré 17 px semi-gras, retour « ‹ Précédent » à gauche à l’aide d’un chevron dessiné. Grand titre au sommet des listes. |
| **Bannière de notification (dans l’appli)** | Éphémère : descend du haut, reste visible environ 4 secondes, appuyer l’ouvre. Même contenu sur les 4 appareils. Ne porte jamais une demande qui doit rester. |
| **Demande de l’avocat (dans Messages)** | Un message de l’avocat avec, sous la bulle, le champ de saisie du code. Reste affiché tant que la demande n’a pas reçu de réponse. |
| **Notification système (hors appli)** | Texte court, icône de l’appli, ouvre l’écran concerné. Pas d’image obligatoire. Son et vibration réglés par l’appareil, pas par l’appli. |
| **Bulle de message** | Reçu : fond 2, à gauche. Envoyé : `#0a6cff`, à droite. Dans le fil d’équipe, l’auteur est identifié par sa pastille (couleur + initiale). |
| **Pastille de joueur** | Cercle 28 px, couleur du joueur, initiale en noir. |
| **Feuille « Équipe »** | S’ouvre depuis une pastille flottante en bas. Deux onglets : Journal, Messages. Elle recouvre l’écran en cours. Se ferme par glissement vers le bas ou par un bouton, et revient à l’écran où l’on était. |
| **Entrée de journal** | Pastille de l’auteur, phrase d’action, heure du jeu. Les essais de code y figurent avec la valeur tapée, juste ou fausse. [Décidé] |
| **Carte d’enveloppe** | Scellée : papier plié, cachet, aucun aperçu du contenu. Ouverte : liste de pièces. |
| **Champ de code** | Cases tabulaires (quatre pour une heure, six pour le téléphone) avec clavier numérique, ou champ de texte pour les codes qui ne sont pas des chiffres (plaque, nom de réseau Wi-Fi), bouton « Envoyer ». Message de refus neutre : « Ce n’est pas le bon code. » Il ne dit jamais « presque » ni « pas encore ». |
| **Écran d’appel** | Entrant : refuser (rouge) et décrocher (vert, texte noir). Sortant : le joueur qui appelle mène l’appel, comme un décrocheur. En cours (décrocheur) : transcription et raccrocher. Spectateur : transcription en lecture seule, mention « suit l’appel de [pseudo] », aucun bouton d’action. |
| **Écran de verrouillage du téléphone** | Grande heure, date, pile de notifications dont le message de l’avocat [Document], puis « Saisir le code » : six points et clavier numérique façon iPhone, message d’erreur neutre. Le même état est partagé : quand un joueur trouve le code, il se déverrouille chez les quatre. |
| **Application Téléphone** | Liste de contacts. Disponible : bouton « Appeler ». Indisponible : grisé, « Indisponible pour l’instant ». Appel en cours d’un autre joueur : « Suivre l’appel de [pseudo] ». |
| **Aide à l’installation (iPhone)** | Trois étapes illustrées pour ajouter l’appli à l’écran d’accueil, avec la raison : les notifications. Ignorable. |
| **Bouton plein** | `#0a6cff`, texte blanc 17 px semi-gras, hauteur 50 px, rayon 12 px. |
| **Bouton secondaire** | Texte `#4da3ff` sur fond 2. |
| **État vide** | Une phrase qui dit ce qui s’y trouvera, jamais un dessin décoratif générique. |
| **Bandeau de connexion** | Fixe en haut : « Connexion perdue, reconnexion en cours » puis « Rétablie : 3 événements manqués » avec lien vers le journal. |

## 8. Applications parodiques [Décidé : style iOS unique, noms et icônes détournés]

Toutes les applications partagent l’habillage iOS ci-dessus. Seuls le nom et l’icône évoquent l’application connue.

**Règles**
- Le nom est une déformation lisible, jamais le nom exact. Une seule lettre d’écart est acceptée tant que le détournement se voit (Instagrim, Mapz) [Décidé : noms gardés]. Plus l’écart est faible, plus la relecture juridique compte.
- L’icône reprend l’idée de couleur et de silhouette de l’originale sans reproduire son logo, son glyphe ou sa forme exacte.
- Le contenu est faux et drôle. Les noms de personnes et de marques réelles sont évités dans les messages.
- Une relecture juridique est à prévoir avant publication. [Risque signalé au PRD, §9]

**Noms retenus** [Décidé] (relecture côté droits à prévoir)

| Application évoquée | Nom proposé | Pièces du scénario qu’elle porte |
|---|---|---|
| Messagerie instantanée | WhatsUp | Conversation avec la copine ; ses messages arrivent dès l’enveloppe 1 [Document, PDF] ; sa première conversation (« Emmène Gaëtan, il s’ennuie, Julie est en soirée ») contient le prénom « Julie », proposé par le PDF |
| SMS | Messages | Messages de l’avocat, demandes de code |
| Réseau social | Facebouc (proposition) | Post « Voisins vigilants » |
| Navigateur | Navigateur (proposition) | Articles et recherches ; des articles arrivent aussi en notification pendant le jeu [Document] |
| Réglages | Réglages | Réseaux Wi-Fi captés devant chez le PDG |
| Dossier | Dossier (proposition) | Les six enveloppes et leurs pièces |
| Réseau de photos et stories | Instagrim | Story « Le gars est complètement fou », story du parking à 0 h 30 |
| Galerie de photos | Galerie | Vidéo de l’afterwork, flyer |
| Cartographie | Mapz | Historique GPS : 1 h 05 de trajet, sans heure d’arrivée ; recherche du fast-food, dont l’adresse est le code de l’enveloppe 5 [Document] |
| Messagerie électronique | Gmaille | Lettre de licenciement, mails de l’avocat (rapport du légiste, photos, PV, empreintes) |
| Téléphone | Téléphone | Appels sortants (pote d’enfance, autres contacts à écrire) et appels entrants |

Les icônes sont à produire dans le chantier médias. Dans les maquettes, elles sont dessinées en SVG simple, à remplacer par de vraies illustrations.

## 9. Mouvement

- Un seul langage : ressort doux, 250 à 350 ms, sortie progressive (`cubic-bezier(.16, 1, .3, 1)`). Pas d’entrée identique sur tous les éléments.
- Moments forts, une fois chacun : le **cachet qui se brise** à l’ouverture d’une enveloppe, la **sonnerie** de l’appel entrant (anneau pulsé), la **bannière** qui descend.
- Pas de rebond gratuit, pas de survol animé (l’appli se joue au doigt).
- `prefers-reduced-motion` : les transitions deviennent des fondus courts, la sonnerie visuelle s’arrête et reste une icône fixe.

## 10. Accessibilité [Proposition]

- Contrastes : texte ≥ 4,5:1, grand texte ≥ 3:1. Les valeurs du §4 le respectent, sauf le texte tertiaire qui n’en porte jamais.
- Cibles tactiles : 44 × 44 px minimum.
- Taille de texte de l’utilisateur respectée (`rem`), sans casser les écrans de code et d’appel.
- L’identité d’un joueur n’est jamais portée par la couleur seule (initiale + couleur).
- Lecteurs d’écran : étiquettes sur les icônes sans texte, annonces polies (`aria-live="polite"`) pour les nouvelles entrées du journal, et annonce assertive pour un appel entrant seulement.
- Focus clavier visible sur tous les éléments interactifs.
- Appel : un indicateur visuel et textuel accompagne toujours le son ou la vibration.
- Notification système : le sens est dans le texte, jamais seulement dans le son.

## 11. Tenue d’une PWA (rappels pour la construction)

- Manifeste en `display: standalone`, portrait, couleur de thème `#000000`.
- `viewport-fit=cover`, zones sûres, hauteur d’écran en unités dynamiques (`dvh`).
- Défilement : un seul conteneur défile par écran. Pas de rebond de page.
- Pas de sélection de texte accidentelle sur les contrôles. Texte sélectionnable dans les pièces du dossier.
- Le jeu exige une connexion. Hors ligne, on affiche l’écran « Connexion perdue » du §7.
- Notifications hors appli : service worker, autorisation demandée sur un geste du joueur, aide à l’installation sur iPhone (voir `PRD.md`, §8.11).

## 12. Décisions ouvertes

1. Face de caractère du dossier (pièces imprimées).
2. Noms définitifs des applications et relecture juridique.
3. Outil de génération des icônes et des photos (AGY non confirmé, quota épuisé au moment des essais).
4. Sons et vibrations : fournis ou non, et lesquels.
5. Voix de l’avocat : texte seul (messages) ou aussi des messages vocaux.
6. Prénom de la femme du beau-frère : « Julie », proposé par le PDF « histoire complète » (« Julie Delattre, née Marchal ») ; il apparaît en phase 5 et dans le premier message de la copine [Document, à valider].
7. Prénom, nom et date de naissance du héros : à choisir plus tard. Le format du code du téléphone est décidé (6 chiffres, JJMMAA).
