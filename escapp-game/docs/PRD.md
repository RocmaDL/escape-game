# PRD — L’Afterwork, escape game sur téléphone (PWA)

Statut : brouillon à valider · Date : 29 nov. 2026 · Aligné sur le document de conception en ligne (état du 29 nov. 2026, matin)
Source du scénario : le document de conception en ligne (Claude Docs) ; une copie PDF plus ancienne est dans ce dossier. L’histoire structurée et mise à jour automatiquement vit dans `escapp-editor/story/story.json`.
Documents liés : `../PRODUCT.md`, `USER-FLOWS.md`, `USER-STORIES.md`, `DESIGN-SYSTEM.md`, `CONTENT-MODEL.md`, `maquettes/index.html` (maquettes cliquables).

Légende : **[Document]** = dit par le document de conception. **[Décidé]** = validé par Rocma. **[Proposition]** = mon choix, à confirmer ou corriger. **[À écrire]** = absent du document et non décidé.

---

## 1. Résumé

Une application web installable (PWA) qui fait jouer 1 à 4 personnes, réunies dans la même pièce, à une enquête comique et second degré. Les joueurs incarnent ensemble le héros, seul dans sa cellule de garde à vue. Il a gardé son téléphone (la fouille a été mal faite) : tout le jeu se passe dans ce téléphone émulé, dont l’écran imite un iPhone et dont les applications sont des parodies d’applications célèbres. Son avocat, qui ne le voit jamais, lui écrit par messages et lui envoie les pièces ; son meilleur ami, très fort en informatique, pirate le numérique si le joueur lui trouve une info précise. Le but : prouver l’innocence du héros avant le tribunal. Chaque joueur a son propre téléphone, tous partagent la même partie en direct, et les événements du groupe parviennent aussi hors de l’appli, par notification.

## 2. Pourquoi

- Le document décrit un jeu à jouer sur un seul téléphone. Le but de Rocma est de le jouer ensemble, chacun sur son appareil, en gardant l’impression d’une seule enquête commune. [Décidé : écart assumé avec le document]
- Le scénario existe sur le papier et évolue souvent. Il n’existe encore aucun produit jouable.

## 3. Objectifs

1. Une partie de bout en bout, du prologue en cellule à l’accusation finale, jouable à 1, 2, 3 ou 4.
2. Une synchronisation en direct : déverrouillages, messages, appels et découvertes arrivent partout en même temps.
3. Une interface qui donne l’impression de tenir le vrai téléphone du héros.
4. Aucune réponse de code ni contenu verrouillé n’est accessible depuis le navigateur avant d’être gagné.
5. Une partie qu’on peut interrompre et reprendre, y compris en rejoignant en cours de route.
6. Les événements importants (message ou appel de l’avocat ou du pote, enveloppe ouverte) arrivent même si l’appli est fermée ou l’écran verrouillé. [Décidé]

## 4. Hors périmètre

- Plus de 4 joueurs.
- Jeu à distance : les joueurs sont dans la même pièce, donc pas de voix ni de visio dans l’appli. [Décidé]
- Chrono ou pénalité d’erreur. [Document] Aucune pénalité en cas d’erreur ; les joueurs prennent le temps qu’ils veulent (environ 1 h au maximum).
- Scènes de jeu vidéo. [Document] Le jeu prend la forme d’un dossier criminel (enveloppes, images, preuves, vraies ou fausses).
- Comptes utilisateurs avec mot de passe. [Proposition]
- Éditeur de scénario dans la PWA. L’éditeur « Chambre noire » (`escapp-editor/`) reste un projet séparé. Il affiche l’histoire en lecture (`/?histoire=afterwork`) mais n’alimente pas la PWA en V1. [Proposition]

## 5. Ce qui ferait échouer le produit

- Un joueur qui lit la solution dans le trafic réseau ou le code de la page.
- Des téléphones qui montrent des états différents (enveloppe ouverte chez l’un, fermée chez l’autre).
- Un groupe bloqué parce qu’une personne a perdu sa connexion ou arrive en retard.
- Des notifications qui rendent le jeu injouable pour qui ne les a pas activées. Elles enrichissent la partie, elles ne la conditionnent pas.
- Une interface qui évoque tellement une vraie marque qu’elle pose un problème de droits (voir §9).

## 6. Utilisateurs

Des groupes de 1 à 4 amis, ensemble dans une même pièce [Décidé], qui jouent une heure environ. Ils incarnent collectivement le héros et n’ont pas de rôle distinct. [Proposition]

## 7. Décisions et alignement sur le document

### 7.1 Ce que dit le document et que la PWA suit [Document]

| Sujet | Ce que dit le document |
|---|---|
| Situation | Le héros est seul en garde à vue, dans sa cellule, sans interrogatoire, malade et épuisé. Une intro rapide pose le contexte, en dehors des énigmes. |
| Téléphone | Il l’a gardé : la fouille a été mal faite. Le téléphone est émulé dans l’appli, avec notamment un navigateur (recherches, articles). |
| Avocat | Un homme honnête. Il ne voit jamais le héros : il écrit par messages et envoie les pièces. Il obtient les documents officiels. |
| Pote d’enfance | Il pirate tout ce qui est numérique (caméras, comptes, téléphones), à condition que le joueur lui trouve une info précise. On l’appelle. |
| Police | Elle travaille avec le PDG (des ripoux) : le héros doit mener l’enquête lui-même pour se disculper au tribunal. |
| Déverrouillage | Le téléphone est verrouillé. Les notifications de l’écran de verrouillage montrent le message de l’avocat, qui demande de confirmer nom, prénom, lieu et date de naissance. Le mot de passe est la date de naissance complète. Le PDF écrit « Code : 14031994 » (8 chiffres), voir §14. |
| Codes | Chaque étape se valide par un code, trouvé en faisant la bonne action. Codes connus [Document] : `0135` (enveloppe 2), `GZ-777-LB` (enveloppe 3), `ENZO VANDERBECK` (enveloppe 4), `212 BOULEVARD FOCH` (enveloppe 5), `GAËTAN` (enveloppe 6, `GAETAN` accepté). `DINGDONGCAM-14` n’ouvre pas d’enveloppe : c’est le nom du Wi-Fi que le pote reçoit pour pirater la caméra (indice de l’enveloppe 4). Tous les codes viennent du PDF « histoire complète » (proposition à valider). |
| Messages de la copine | Elle s’inquiète et envoie des messages au fil des enveloppes, dès l’enveloppe 1, selon le tableau « Les messages qui arrivent au fil du jeu » du PDF [Document]. |
| Modes d’interaction | Téléphone, appel, questions. |
| Écrans de l’application | Non écrits (case non cochée dans « Où on en est »). Les écrans de ce PRD et des maquettes sont donc des propositions. |

### 7.2 Décisions de Rocma

| Sujet | Décision | Origine |
|---|---|---|
| Appareils | Un téléphone par joueur, tous sur la même partie (le document dit encore « un seul téléphone ») | [Décidé] |
| Lieu | Tous les joueurs dans la même pièce | [Décidé] |
| Exploration | Chacun explore à son rythme, sans effet sur l’écran des autres | [Décidé] |
| Progression commune | Déverrouillage du téléphone et des enveloppes | [Décidé] |
| Effets partagés | Messages et actions d’un joueur visibles de tous ; journal du groupe qui rappelle tout, essais de code fautifs visibles avec leur valeur | [Décidé] |
| Événements | Moteur riche : messages, appels et notifications peuvent arriver sans action immédiate du joueur | [Décidé] |
| Appels | Le premier qui décroche, ou celui qui appelle, mène l’appel. Les autres le suivent sans intervenir | [Décidé] |
| Codes | Validés côté serveur uniquement | [Décidé] |
| Code du téléphone | 6 chiffres au format JJMMAA (le document dit « date de naissance complète » : voir §14) | [Décidé] |
| Notifications | Hors de l’appli, requises | [Décidé] |
| Technique | Supabase Realtime, base de l’éditeur réutilisée. Framework à choisir plus tard | [Décidé] |
| Noms parodiques | Instagrim, Mapz et les autres noms du design système gardés, relecture juridique à prévoir | [Décidé] |
| Arrivée en cours de partie | Autorisée, avec accès au journal | [Décidé] |
| Périmètre V1 | Toute l’histoire | [Décidé] |
| Médias | Chantier séparé (§11) | [Décidé] |
| Emplacement | Le code de la PWA vit dans `escapp-game/app` | [Décidé] |

### 7.3 Décisions antérieures devenues sans objet (retirées)

- **« Récap oral de l’avocat » et « Table » comme écran de retour** : proposés quand le document faisait voir l’avocat. Il ne voit plus jamais le héros. Le jeu est maintenant entièrement dans le téléphone.
- **« Téléphone rechargé par la police »** : la police n’a pas confisqué le téléphone. L’état de la batterie en cellule est à écrire (§14).

## 8. Exigences fonctionnelles

### 8.1 Session
- Création d’un salon, avec un code et un lien. [Proposition]
- Pseudo et couleur par joueur, sans compte. [Proposition]
- Au salon, une étape facultative propose d’activer les notifications (§8.9).
- Maximum 4 joueurs connectés. Un cinquième voit « Partie complète ».
- N’importe quel joueur peut lancer la partie. Une personne peut rejoindre à tout moment, même après le lancement. [Décidé]
- **Identité sans compte** [Proposition] : une session anonyme conservée sur l’appareil relie le téléphone à sa place. S’il l’a perdue (navigateur vidé, autre téléphone), le joueur choisit « Je suis [pseudo] » parmi les places de joueurs déconnectés.
- **Place d’un joueur déconnecté** [Proposition] : réservée un certain temps, à fixer, puis libérée.
- **Reprendre une partie** [Proposition] : l’accueil liste les parties récentes de l’appareil.

### 8.2 Le téléphone du héros
- Écran d’accueil façon iPhone : grille d’applications, barre d’état, badges, dock. [Décidé : interface proche d’iOS]
- Applications dérivées d’applications connues : nom et icône évoquent l’original sans le copier. [Décidé]
- Les pièces du document vivent dans les applications du téléphone. Répartition [Proposition, d’après la colonne « Où, dans le téléphone » du document quand elle existe] :

| Contenu du document | Application |
|---|---|
| Mails de l’avocat (rapport du légiste, photos, PV, relevé d’empreintes), lettre de licenciement | Gmaille |
| Message de l’avocat (écran de verrouillage, demandes de code), SMS | Messages |
| Conversation avec la copine | WhatsUp |
| Stories de Kelly et de Steven, recherche de `@labestia`, abonnements (PDF : Instagram) | Instagrim |
| Notes : « Résolutions 2026 » (PDF) | Notes (nom à écrire) [À écrire] |
| Santé : 42 pas, 23 000 pas entre 20 h et 0 h 30 (PDF) | Santé (nom à écrire) [À écrire] |
| Stories (« Le gars est complètement fou », parking à 0 h 30, invité à 21 h 30) | Instagrim |
| Post du groupe « Voisins vigilants » | Facebouc |
| Articles et recherches (rodéos urbains de la mafia) | Navigateur |
| Réseaux Wi-Fi captés devant chez le PDG | Réglages |
| Historique GPS (1 h 05 de trajet, sans heure d’arrivée) | Mapz |
| Carte : recherche du fast-food, dont l’adresse ouvre l’enveloppe 5 [Document] | Mapz |
| Vidéo de l’afterwork, flyer, photos | Galerie |
| Appels : le pote d’enfance, autres contacts | Téléphone |
| Enveloppes et leurs pièces | Dossier |

- Noms Facebouc, Navigateur et Dossier : propositions, à valider avec les autres noms.
- L’application « Dossier » regroupe les six enveloppes (ouvertes, scellées) et leurs pièces. [Proposition : le document ne dit pas où se trouvent les enveloppes]
- Batterie : voir §14.

### 8.3 Enveloppes
- Six phases : « C’est peut-être moi », « C’est une voiture », « La veuve cache quelque chose », « Le fils et la mafia », « Qui conduisait ? », « La vérité », puis l’accusation finale. [Document]
- Une enveloppe s’ouvre quand le groupe valide son code. Elle s’ouvre en même temps sur tous les appareils, avec notification.
- Le contenu d’une enveloppe fermée n’est jamais envoyé aux appareils avant son ouverture.
- Les enveloppes 1 à 6 et l’accusation finale sont écrites dans le PDF « histoire complète (proposition) » : pièces, codes (`GAËTAN` pour l’enveloppe 6), quatre questions de déposition, fausses fins, vraie fin et épilogue. [Document, proposition à valider]

### 8.4 Codes
- Chaque étape se valide par un code, trouvable uniquement en faisant la bonne action dans l’histoire. [Document]
- Les codes ne sont pas tous numériques : une heure (`0135`), une plaque d’immatriculation, un nom de réseau Wi-Fi (`DINGDONGCAM-14`), une date de naissance. Le champ de saisie accepte donc chiffres et texte. [Proposition]
- La demande arrive par un message de l’avocat (ou par l’appel au pote : le joueur lui donne l’info précise). La saisie est affichée sur les appareils du groupe tant qu’il n’y a pas été répondu.
- Le navigateur envoie « j’essaie X » ; le serveur répond juste ou faux. Aucune pénalité, aucun compteur d’échecs bloquant. Un code faux affiche un message neutre qui ne suggère jamais qu’on s’approche. [Proposition]
- Exemple du document : 0 h 30 + 1 h 05 = 1 h 35, code `0135`, qui ouvre l’enveloppe 2.
- Aides de l’avocat (PDF) : trois niveaux par énigme, du plus vague à la solution, sans pénalité. Table dans `escapp-editor/story/story.json` (clé `aidesAvocat`) [Document, proposition à valider].

### 8.5 Journal du groupe
- Il liste, dans l’ordre : découvertes (qui, quoi, quand), enveloppes ouvertes, résumés d’appels, messages de l’avocat, messages du groupe, et **tous les essais de code avec la valeur tapée, justes ou fautifs**. [Décidé]
- Un joueur qui arrive en cours de route s’y met à niveau. [Décidé]

### 8.6 Messages du groupe
- Un fil commun aux joueurs, distinct des messages de l’avocat dans le téléphone. Un joueur peut aussi réagir à une découverte. [Proposition]
- Notification et badge chez les autres joueurs.

### 8.7 Moteur d’événements
- Un événement a un déclencheur (enveloppe ouverte, code validé, découverte), un délai optionnel, un contenu (message de l’avocat, appel, notification, nouvelle pièce) et un effet.
- Notifications en cours de jeu [Document] : messages, appels et articles arrivent pendant la partie ; tout n’est pas déjà dans le téléphone au départ.
- Pas de chrono global. Les délais se comptent à partir d’un fait du jeu. [Proposition]
- Le serveur décide de tout déclenchement. Les événements sont des données, pas du code. [Proposition]
- Pour que les notifications partent même appli fermée, un événement retardé exige un planificateur côté serveur (§10).
- Appel : le premier qui décroche (ou qui appelle) verrouille la conversation. Les autres la voient en direct sans intervenir. [Décidé]

### 8.8 PWA
- Installable, plein écran, icône et écran de démarrage. Fonctionnement hors ligne : seulement le chargement de l’interface. [Proposition]
- Un écran d’aide explique comment installer l’appli sur iPhone (§8.9).

### 8.9 Notifications hors de l’appli [Décidé : requises]
**Deux niveaux à ne pas confondre.** Dans la fiction, les notifications de l’écran de verrouillage du téléphone du héros portent le message de l’avocat [Document]. Hors fiction, ce sont les notifications du téléphone réel du joueur.

**Solution proposée : Web Push.**
- Service worker et API Push, avec des clés serveur. Le serveur crée l’événement et envoie la notification aux appareils de la partie.
- Autorisation demandée à un moment choisi par le joueur (étape du salon), jamais au chargement de la page.
- Sur iPhone, les notifications web exigent que l’appli soit installée sur l’écran d’accueil. Un écran d’aide guide le joueur. **Contrainte connue de la plateforme, à vérifier sur appareils de test.**
- Contenu : texte court (« Message de l’avocat », « Appel du pote d’enfance », « Enveloppe 2 ouverte »). Toucher la notification ouvre l’écran concerné.

**Ce que le web ne permet pas** [à vérifier] : une sonnerie continue, ni un écran d’appel natif plein écran. Un appel devient une notification système, puis l’écran d’appel dans l’appli. La sonnerie dans l’appli ne joue qu’appli ouverte, après un premier geste du joueur au lancement.

**Sans notification** : le jeu reste jouable appli ouverte. Le serveur est la source de vérité : une notification ratée ne fait rien perdre, l’état est relu à l’ouverture et le journal rappelle tout. Un appel sans réponse au bout d’un délai à fixer devient un appel manqué, rappelable.

### 8.10 Début de partie : écran de verrouillage [Document + Décidé]
1. Prologue : intro rapide, hors énigmes (garde à vue, 7 h, cellule). Texte à écrire dans la voix du héros. [Document]
2. Écran de verrouillage du téléphone du héros, avec ses notifications. En les faisant défiler, le groupe lit le message de l’avocat : « Monsieur, je me présente : Maître Hubert Lacombe-Fontaine, votre avocat commis d’office. Votre situation me semble profondément injuste, et j’ai appris par des voies que je ne saurais dévoiler que vous aviez conservé votre téléphone. Pourriez-vous me confirmer que vous êtes bien Monsieur Maxime Duroc, né à Roubaix le 14 mars 1994 ? (texte du PDF) » [Document]
3. Le mot de passe est la date de naissance. Format retenu : 6 chiffres JJMMAA (le PDF écrit « 14031994 », 8 chiffres : à trancher, §14). N’importe quel joueur peut saisir ; la validation se fait côté serveur ; aucune pénalité. [Décidé pour le format]
4. Quand le code est juste, le téléphone se déverrouille pour tout le groupe en même temps.

Réserve sur la triche : la date de naissance figure dans le message de l’avocat, donc lisible par les joueurs. C’est voulu. Le principe « aucune réponse dans le navigateur » vaut pour toutes les autres énigmes.

### 8.11 Messages de l’avocat et appel au pote
- **Messages de l’avocat** : l’avocat écrit par SMS/messages et envoie les pièces par mail ou lien. Chaque demande de code arrive ainsi. Un message de l’avocat est un événement : notification dans la fiction (écran de verrouillage) et, hors fiction, notification système. [Document + Proposition]
- **Appel au pote d’enfance** : le joueur l’appelle depuis l’application Téléphone. Il pirate si le joueur lui donne l’info précise attendue (exemple : le nom du réseau Wi-Fi de la caméra). Celui qui appelle mène l’appel, les autres le suivent. Un seul appel à la fois. [Document + Décidé]
- **Disponibilité du pote** : le document dit qu’on peut l’appeler « pendant l’interrogatoire ou les phases de questions », alors qu’il dit aussi qu’il n’y a pas d’interrogatoire. Les moments où il est joignable sont à écrire.
- **Appels entrants** : décidés par le moteur d’événements. L’appelant de chaque événement est à écrire.
- **Phases de questions** [Proposition] : cité par le document (mode « questions »), non détaillé. Traité comme un dialogue mené selon la même règle que les appels.

## 9. Contraintes

- **Triche.** Valider côté serveur, ne livrer le contenu d’une enveloppe qu’après son ouverture, ne jamais mettre une réponse dans le navigateur (réserve du §8.10).
- **Sécurité des parties** [Proposition]. Code de salon plus long et sans caractères ambigus, avec limitation des tentatives. Parties non listées. Règles d’accès Supabase : un joueur ne lit que sa partie. Contenus verrouillés dans des tables que les appareils ne peuvent pas lire.
- **Données personnelles** [Proposition]. Seul un pseudo libre est demandé. Les messages sont du texte libre, supprimés avec la partie. Mention d’information et suppression d’une partie à la demande à cadrer. Aucune relecture juridique n’a été faite.
- **Marques.** Parodie, pas imitation. Pas de logo copié, pas de nom identique. Les noms retenus restent proches des originaux : relecture juridique indispensable.
- **Ton.** Humour noir, second degré. [Document]
- **Contenu sensible.** Mort, drogue, mafia sur un ton comique. Pas de contenu qui encourage réellement ces actes. [Proposition]
- **Langue.** Français uniquement en V1. [Proposition]

## 10. Architecture proposée [Proposition]

À confirmer par une première étape technique. Le pattern de `escapp-editor/src/utils/collab-sync.ts` (diffusion + présence Supabase Realtime) sert de point de départ. À la différence de l’éditeur, l’état de la partie est enregistré. Framework à choisir plus tard [Décidé].

Côté serveur, quel que soit le framework : une validation des codes, l’envoi des notifications push, un planificateur pour les événements retardés. Supabase peut les fournir (base, fonctions, tâches planifiées).

- **Tables** : parties, joueurs, abonnements push, état du téléphone (verrouillé ou non), enveloppes ouvertes, journal, messages, appels (avec verrou), événements programmés, et les contenus verrouillés dans des tables non lisibles par les appareils.
- **Validation** : une fonction serveur compare le code à la réponse stockée côté serveur. Comparaison tolérante à la casse, aux espaces et aux tirets pour les codes textuels. [Proposition]
- **Événements retardés** : le serveur écrit l’événement avec une échéance, un planificateur le déclenche, puis il est diffusé en direct et en push.
- **Diffusion** : les changements d’état arrivent aux 4 appareils par Realtime ; la reconnexion relit l’état depuis les tables.

## 11. Médias (chantier séparé)

- Besoin : icônes des applications, photos générées par IA (voitures, SUV jaune à bandes violettes, plaque, radar, selfies, objets saisis, flyer), contenus simples, vidéos (afterwork, caméra du voisin), articles du navigateur.
- Liste du PDF « histoire complète » : 35 médias numérotés, avec leur type et leur enveloppe, plus une fiche de référence par personnage pour les photos IA [Document, proposition à valider]. Elle est dans `escapp-editor/story/story.json` (clé `medias`).
- Outil envisagé : AGY CLI. **Non confirmé** : au moment des essais, son quota était épuisé et sa liste de modèles ne contenait aucun modèle d’image ni de vidéo.
- Livrable : une liste d’assets à produire, déduite des pièces. Elle reste à écrire.

## 12. Contenu du scénario

L’histoire est suivie dans `escapp-editor/story/story.json` (mise à jour depuis le document) et se consulte dans l’éditeur. État du document :

| Partie | Statut dans le document |
|---|---|
| Histoire de la nuit, personnages, plan de découverte en 6 phases | Écrits |
| Moment 1 (licenciement, 19 h) | Écrit : 4 pièces |
| Déverrouillage du téléphone | Écrit |
| Enveloppes 1 à 4 | Écrites (l’enveloppe 4 : 4 pièces et son code d’ouverture) [Document] |
| Enveloppe 5 | Écrite [Document] (radar, message de Dédé, message du chauffeur, dossier de l’hôpital) ; son code d’ouverture (`212 BOULEVARD FOCH`) est donné par l’enveloppe 4 |
| Enveloppe 6, accusation finale | Écrites dans le PDF (proposition à valider) : code `GAËTAN` |
| Écrans de l’application | À écrire |
| Noms des personnages, du héros (nom, prénom, lieu et date de naissance) | Proposés par le PDF (« Points à valider »), à valider |

**Pièces.** Le document les range par moment de la nuit (moment 1 : 4 pièces) et par enveloppe (enveloppe 1 : 9 pièces dans le PDF, plus 2 pièces d’énigme). La lettre de licenciement et la story « Le gars est complètement fou » figurent dans les deux listes : mêmes objets, deux angles. La conversation avec la copine et le flyer sont dans le moment 1, et le PDF les range aussi dans l’enveloppe 1 [Document].

Règles du scénario : l’identité de la maîtresse reste cachée jusqu’à la phase 6 ; le beau-frère ne doit jamais avoir l’air suspect avant la fin. [Document]

Schéma des données : `CONTENT-MODEL.md`.

## 13. Critères de succès

Une partie complète est jouable à 4 appareils réels. Aucune solution n’est lisible côté navigateur (hors la date de naissance donnée par le message de l’avocat). Un joueur déconnecté retrouve l’état du groupe. Un arrivant tardif se met à niveau avec le journal. Une notification de message ou d’appel arrive appli fermée, sur iPhone installé et sur Android.

## 14. Risques et questions ouvertes

1. **Le document évolue** (il est amélioré au fil du temps). Les écrans de l’application n’y sont pas encore écrits : ce PRD et les maquettes proposent, ils ne décrivent pas un contrat.
2. **Le document dit toujours « sur un seul téléphone »** alors que le jeu se joue sur un téléphone par joueur. Écart assumé par Rocma, à garder visible.
3. **Format du code du téléphone** : le document dit « date de naissance complète » ; le PDF « histoire complète » écrit « Code : 14031994 » et une aide de l’avocat dit « en 8 chiffres ». Rocma a retenu 6 chiffres JJMMAA. À trancher.
4. **Batterie** : le GPS a lâché pendant le trajet, et le héros a gardé son téléphone. Dans quel état est-il en cellule ? À écrire.
5. **Pote d’enfance** : « interrogatoire » dans le tableau des personnages, « sans interrogatoire » dans le point de départ. À clarifier.
6. **Écriture des enveloppes 5 et 6 et de l’accusation finale** : écrites dans le PDF « histoire complète (proposition) » ; à relire et à valider.
7. **Notifications sur iPhone** : l’installation est un prérequis. Tester tôt.
8. **Droits sur les parodies d’applications** : à faire relire.
9. **Outil de génération d’images et vidéos** : AGY non confirmé.
10. **Durée de vie d’une partie inactive** ; **modération du fil commun** ; **reprise d’un appel si le décrocheur disparaît** (verrou libéré après un court délai à fixer). [À décider]
11. **Nom, prénom, lieu et date de naissance du héros, noms des personnages** : proposés par le PDF (« Points à valider »), à valider.
12. **Enveloppe 5** : le PDF donne le message de Dédé (WhatsApp, 0 h 41), pas le « message du chauffeur » de la conception (« On m’a volé la voiture pendant ma pause clope »), qui n’y figure pas. Les deux sont gardés dans `escapp-editor/story/story.json`, à confirmer.
13. **Gaëtan dans la Clio** : à 1 h 37, il attend Max « dans la Clio », alors que Max est entré à pied dans la propriété. Le PDF ne dit pas comment Gaëtan s’y installe. À clarifier.
14. **Points à valider du PDF** : treize points (noms, lieux, petites règles de l’histoire) ne sont pas décidés. Ils sont listés dans `escapp-editor/story/story.json` (clé `pointsAValider`).

## 15. Plan de test [Proposition]

- Parties complètes à 2, 3 et 4 appareils réels, dont un iPhone avec l’appli installée et un Android.
- Notifications : appli au premier plan, en arrière-plan, fermée, écran verrouillé ; avec et sans autorisation.
- Coupure et retour du réseau pendant une énigme et pendant un appel.
- Arrivée en cours de partie et reprise de place (session perdue).
- Test de triche : relire le trafic réseau et le code de la page à la recherche de réponses ou de contenus verrouillés.
- Accessibilité : contraste, taille de texte, lecteur d’écran, mouvement réduit.

## 16. Hébergement et déploiement [Proposition]

- Le projet Vercel existant (`escape-game`) est celui de l’éditeur. Pour la PWA : un projet distinct, dont la racine pointe sur le dossier choisi dans `escapp-game/app`.
- Un projet Supabase dédié à la PWA. Les clés publiques de l’éditeur sont déjà exposées côté client : ne pas les réutiliser pour des tables à accès restreint.
- Les clés serveur (validation, notifications) vivent uniquement dans les variables d’environnement du serveur.
