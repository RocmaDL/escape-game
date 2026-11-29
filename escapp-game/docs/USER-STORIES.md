# User stories — L’Afterwork (PWA)

Statut : brouillon à valider · Date : 29 nov. 2026 · Aligné sur le document de conception en ligne (voir `PRD.md`, §7)
Voir aussi : `PRD.md`, `USER-FLOWS.md`, `DESIGN-SYSTEM.md`.

Toutes les stories sont dans la V1, qui couvre toute l’histoire. L’origine est notée : **[Document]**, **[Décidé]** (validé par Rocma) ou **[Proposition]**. Les numéros sont stables : les notes des maquettes s’y réfèrent. Les joueurs incarnent ensemble le héros, qui a gardé son téléphone en cellule.

---

## Session

**US-01 · Créer une partie** [Décidé]
En tant que joueur, je veux créer un salon et obtenir un lien et un code, afin d’inviter mes amis rapidement.
- Un code et un lien sont affichés dès la création.
- Je choisis un pseudo et une couleur avant d’entrer.

**US-02 · Rejoindre une partie** [Décidé]
En tant que joueur invité, je veux ouvrir le lien ou saisir le code et choisir mon pseudo, afin d’être reconnu des autres.
- Un lien invalide affiche un message clair.
- Un pseudo déjà pris est refusé avec une proposition.

**US-03 · Limite à 4** [Décidé]
En tant que groupe, nous voulons au plus 4 joueurs, afin que le jeu reste lisible.
- Le cinquième arrivant voit « Partie complète ».

**US-04 · Lancer la partie** [Proposition]
En tant que joueur dans le salon, je veux lancer la partie quand le groupe est prêt, afin de commencer sans attendre.
- N’importe quel joueur présent peut lancer.
- Le prologue s’affiche sur tous les téléphones en même temps.

**US-05 · Rejoindre en cours de partie** [Décidé]
En tant que retardataire, je veux entrer dans une partie déjà lancée, afin de ne pas bloquer le groupe.
- J’arrive sur le téléphone du héros dans l’état du groupe, sans écran « Commencer ».
- J’ai accès au journal qui rappelle tout.

**US-06 · Reprendre après une coupure** [Décidé]
En tant que joueur déconnecté, je veux retrouver mon pseudo et l’état exact du groupe, afin de reprendre sans perdre le fil.
- Téléphone verrouillé ou non, enveloppes ouvertes, journal, messages et appel en cours sont à jour.

**US-33 · Reprendre ma place sans ma session** [Proposition]
En tant que joueur qui a changé de téléphone ou vidé son navigateur, je veux choisir « Je suis [pseudo] » parmi les places de joueurs déconnectés, afin de reprendre ma partie sans compte.

**US-34 · Reprendre une partie plus tard** [Proposition]
En tant que joueur, je veux retrouver mes parties récentes depuis l’accueil, afin de reprendre sans rechercher le lien.

**US-35 · Jouer seul** [Proposition]
En tant que joueur seul, je veux faire toute la partie sans les fonctions de groupe qui me gêneraient, afin de ne pas être bloqué.

**US-36 · Quitter la partie** [Proposition]
En tant que joueur, je veux quitter la partie et libérer ma place, afin qu’un autre puisse la prendre.
- Si le joueur qui a créé le salon part, la partie continue.

## Début de partie

**US-27 · Lire le message de l’avocat sur l’écran de verrouillage** [Document]
En tant que groupe, nous voulons faire défiler les notifications de l’écran de verrouillage et y lire le message de l’avocat, afin de comprendre qui nous écrit et ce qu’il demande.
- Le message demande de confirmer nom, prénom, lieu et date de naissance.
- L’écran est identique et simultané sur les 4 téléphones. Le message est inscrit au journal.

**US-28 · Déverrouiller le téléphone** [Document + Décidé]
En tant que groupe, nous voulons saisir la date de naissance du héros, au format JJMMAA, pour déverrouiller son téléphone, afin de commencer à fouiller.
- N’importe quel joueur peut saisir. Le serveur valide. Un code faux n’a aucune pénalité.
- Quand le code est juste, le téléphone se déverrouille pour les 4 joueurs en même temps.

**US-32 · Relire les messages de l’avocat** [Proposition]
En tant que joueur, je veux relire à tout moment les messages de l’avocat dans l’application Messages, afin de retrouver une demande ou un indice.

## Le téléphone et l’exploration

**US-31 · Dossier des enveloppes** [Proposition]
En tant que joueur, je veux une application qui liste les six enveloppes (ouvertes ou scellées) et leurs pièces, afin de savoir où on en est.
- Une enveloppe scellée n’affiche aucun aperçu de son contenu.

**US-07 · Téléphone façon iPhone** [Décidé]
En tant que joueur, je veux un écran d’accueil avec des applications et des badges, afin d’avoir l’impression de tenir le vrai téléphone du héros.
- Noms et icônes évoquent des applications connues sans les copier.

**US-08 · Explorer à mon rythme** [Décidé]
En tant que joueur, je veux ouvrir n’importe quelle application sans gêner les autres, afin de chercher à ma façon.
- Mon écran n’est jamais affiché chez les autres.

**US-09 · Consulter une pièce** [Document]
En tant que joueur, je veux consulter mails, stories, messages, posts, réglages Wi-Fi, photos, vidéos, historique GPS et carte, afin de trouver les indices.
- Les pièces d’une enveloppe fermée ne sont pas consultables.
- La carte sert à chercher le fast-food : son adresse (numéro et rue) est le code de l’enveloppe 5 [Document].

**US-39 · Chercher dans le navigateur** [Document]
En tant que joueur, je veux lire des articles et faire des recherches dans le navigateur du téléphone, afin de recouper des indices (par exemple un article sur les voitures de la mafia).

## Journal et messages

**US-10 · Journal du groupe** [Décidé]
En tant que joueur, je veux voir ce que chacun a trouvé, avec qui et quand, afin de rester à jour de l’enquête.
- Chaque entrée porte l’auteur et l’heure. Tout le monde voit les mêmes entrées.

**US-11 · Rappel complet pour un arrivant tardif** [Décidé]
En tant que retardataire, je veux que le journal me rappelle tout (messages de l’avocat, découvertes, enveloppes ouvertes, essais de code, appels, messages), afin de comprendre où en est le groupe.

**US-12 · Messages au groupe** [Décidé]
En tant que joueur, je veux écrire au groupe et voir les messages des autres, afin de coordonner nos pistes.
- Les autres reçoivent une notification et un badge.

## Codes et enveloppes

**US-13 · Saisir un code** [Document + Décidé]
En tant que groupe, nous voulons tenter un code quand l’avocat le demande, sans pénalité, afin d’avancer à notre rythme.
- Le champ accepte chiffres et texte (une heure, une plaque, un nom de réseau).
- Un faux code affiche « Ce n’est pas le bon code. » sans indiquer si on s’approche.
- Les essais fautifs **sont visibles dans le journal, avec leur valeur**.

**US-15 · Enveloppe partagée** [Décidé]
En tant que groupe, nous voulons que l’ouverture d’une enveloppe se voie en même temps chez tous, afin d’avancer ensemble.
- Une notification arrive sur les 4 téléphones. Deux codes justes simultanés ne produisent qu’une seule ouverture.

## Événements, appels et questions

**US-17 · Événement automatique** [Décidé]
En tant que groupe, nous voulons recevoir des messages de l’avocat et des appels qui arrivent à un moment lié à notre progression, afin que l’histoire vive.
- Un événement part d’un fait du jeu, avec un délai éventuel, et apparaît en même temps sur tous les téléphones.
- Pendant le jeu, des notifications arrivent aussi : messages de la copine dès l’enveloppe 1 (PDF), articles [Document]. Tout n’est pas déjà dans le téléphone au départ.

**US-18 · Appel mené par le premier** [Décidé]
En tant que joueur, je veux décrocher en premier pour mener l’appel, et les autres le suivent en direct, afin de vivre la scène ensemble.
- Un seul décrocheur par appel. Les autres ne peuvent pas intervenir. Un résumé entre dans le journal.

**US-29 · Appeler le pote d’enfance** [Document + Décidé]
En tant que joueur, je veux appeler le pote d’enfance depuis l’application Téléphone et lui donner l’info précise dont il a besoin pour pirater, afin d’obtenir ce que seul le numérique peut donner (caméra, comptes).
- Celui qui appelle mène l’appel, les autres le suivent. Un seul appel à la fois.
- Un contact indisponible est grisé. Les moments de disponibilité sont à écrire.

**US-30 · Phases de questions** [Proposition]
En tant que groupe, nous voulons répondre ensemble à des questions posées dans le jeu, selon la même règle que les appels, afin de rester dans un seul fil.
- Le mode « questions » est cité par le document sans détail : à confirmer avec l’auteur.

**US-19 · Appel manqué** [Proposition]
En tant que groupe, nous voulons retrouver un appel auquel personne n’a répondu, afin de ne rien rater.

**US-20 · Décrocheur déconnecté** [Proposition]
En tant que groupe, nous voulons que l’appel ne reste pas bloqué si le décrocheur perd sa connexion, afin de continuer.

## Notifications, installation et fin

**US-25 · Activer les notifications** [Décidé]
En tant que joueur, je veux activer les notifications au salon, quand je le décide, afin d’être prévenu même appli fermée.
- La demande d’autorisation suit un geste. Sur iPhone, un écran d’aide explique comment installer l’appli.

**US-26 · Recevoir une notification hors appli** [Décidé]
En tant que joueur, je veux être prévenu d’un message de l’avocat, d’un appel ou d’une enveloppe ouverte, appli fermée ou écran verrouillé, afin de ne rien rater.
- Toucher la notification ouvre l’écran concerné. Sans notification, le jeu reste jouable et le journal rappelle tout.

**US-21 · Installer l’appli** [Proposition]
En tant que joueur, je veux l’ajouter à mon écran d’accueil et la lancer en plein écran, afin d’avoir l’effet d’un vrai téléphone.

**US-22 · Accusation finale** [Proposition]
En tant que groupe, nous voulons voir la vérité puis résoudre l’accusation finale, afin de conclure l’enquête.
- L’accusation finale n’est pas écrite dans le document. L’écran de conclusion s’affiche pour tous. Je peux relire le journal ou lancer une nouvelle partie.

## États et accessibilité

**US-37 · États d’erreur et de coupure** [Proposition]
En tant que joueur, je veux un message clair en cas de lien expiré, de partie complète ou de connexion perdue, afin de savoir quoi faire.

**US-38 · Utilisable par tous** [Proposition]
En tant que joueur, je veux une interface lisible (contraste, taille de texte), utilisable au lecteur d’écran et avec le mouvement réduit, afin de jouer quelles que soient mes contraintes.
- L’identité d’un joueur n’est jamais portée par la couleur seule.

---

# Exigences techniques et de contenu

Ces points ne sont pas des histoires de joueur. Ils gardent leur numéro pour ne pas casser les références.

**US-14 · Réponse secrète** [Décidé]
Les codes sont vérifiés côté serveur. Aucune réponse n’est présente dans le code envoyé à l’appareil.
- Réserve : la date de naissance du héros figure dans le message de l’avocat (voir US-27).

**US-16 · Contenu verrouillé** [Proposition]
Le contenu d’une enveloppe fermée ou d’un téléphone verrouillé n’est pas envoyé aux appareils.

**US-23 · Écrire la suite du scénario** [Proposition]
L’auteur écrit les écrans de l’application et valide les noms (héros, lieu et date de naissance, personnages). Les pièces de l’enveloppe 6 et l’accusation finale sont proposées par le PDF, à relire, afin que la V1 couvre toute l’histoire.
- Respecter : maîtresse du PDG cachée jusqu’à la phase 6 ; beau-frère jamais suspect avant la fin ; chaque code gagné par une action dans l’histoire.
- Enveloppe 5 : écrite [Document] (radar, message de Dédé, message du chauffeur, dossier de l’hôpital). Enveloppe 6 : écrite dans le PDF (proposition à valider), code `GAËTAN` [Document].
- Phase 5 « Qui conduisait ? » : le prénom « Julie », femme du beau-frère, est proposé par le PDF (« Julie Delattre, née Marchal ») : à valider.
- Préciser aussi les moments où le pote d’enfance est joignable, et la batterie du téléphone en cellule.

**US-24 · Liste des médias** [Décidé : chantier séparé]
L’auteur obtient une liste des images, icônes, vidéos et voix à produire, déduite des pièces, afin de lancer la production indépendamment du code.
