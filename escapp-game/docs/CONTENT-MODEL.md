# Modèle de contenu — L’Afterwork (PWA)

Statut : brouillon à valider · Date : 29 nov. 2026 · Aligné sur le document de conception en ligne
Voir aussi : `PRD.md` (§8, §10, §12), `USER-FLOWS.md`, `escapp-editor/story/story.json` (l’histoire telle que le document la donne).

Tout ce document est une **[Proposition]**. Il décrit ce que le jeu doit savoir pour fonctionner, pas une base de données définitive. Le but : écrire le scénario comme des données (pas dans le code) et savoir quelles données ne quittent jamais le serveur.

---

## 1. Principes

- Le scénario est un ensemble de fiches de données versionnées dans le dépôt. L’état d’une partie (ce qui est ouvert, vu, tenté) vit dans la base.
- Chaque fiche dit si elle est **publique** (envoyée aux appareils) ou **réservée au serveur** (jamais lisible par un appareil).
- Une fiche verrouillée n’est envoyée qu’au moment du déverrouillage.

## 2. Les fiches

| Fiche | Rôle | Champs principaux | Visibilité |
|---|---|---|---|
| **Héros** | Identité du personnage | prénom, nom, lieu et date de naissance | Publique (dite dans le message de l’avocat). Valeurs proposées par le PDF, à valider : Maxime « Max » Duroc, né le 14 mars 1994 à Roubaix **[Document]** |
| **Moment** | Un moment de la nuit (19 h, 20 h…) | heure, événement | Publique |
| **Phase** | L’une des six phases de découverte | numéro, ce qu’on apprend, ce que le joueur pense, retournement | Réservée au serveur (spoilers) |
| **Enveloppe** | Regroupe les pièces d’une phase | phase, titre, pièces, énigme d’ouverture de la suivante | Titre et état publics ; contenu verrouillé tant qu’elle est fermée |
| **Pièce** | Un objet du dossier | titre, type (mail, story, post, photo, vidéo, réglage…), application, moment, enveloppe, ce qu’elle fait croire, vérité découverte plus tard | Contenu verrouillé jusqu’à l’ouverture de son enveloppe |
| **Application** | Une application du téléphone | nom, icône, pièces qu’elle porte | Publique |
| **Message** | Un message de l’avocat (SMS, mail, lien) | expéditeur, canal, texte, pièces jointes, demande éventuelle | Envoyé au déclenchement de son événement |
| **Contact** | Un personnage joignable par le Téléphone | nom, disponibilité | Nom public, disponibilité décidée par le serveur |
| **Énigme** | Une demande à laquelle on répond par un code | texte de la demande, type de code (chiffres, texte), **réponse**, ce qu’elle déverrouille | Réponse **réservée au serveur** |
| **Événement** | Ce que le moteur déclenche | déclencheur, délai, type (message, appel, demande, nouvelle pièce, phase de questions), contenu, effet | Réservée au serveur jusqu’à son déclenchement |
| **Dialogue** | Contenu d’un appel ou d’une phase de questions | répliques, info attendue, effets | Envoyé au fur et à mesure |

## 3. Relations utiles

- Une **pièce** appartient à un **moment** (pour l’auteur) et à une **enveloppe** et une **application** (pour le joueur). La lettre de licenciement et la story « Le gars est complètement fou » figurent à la fois dans le moment 1 et l’enveloppe 1 : mêmes pièces, deux attributs.
- Une **énigme** déverrouille une **enveloppe** (ou le téléphone) et est posée par un **message** de l’avocat ou par un **dialogue** (le pote).
- Un **événement** a un déclencheur : un fait du jeu (téléphone déverrouillé, enveloppe ouverte, pièce consultée, code validé) et éventuellement un délai.

## 4. Les énigmes connues [Document]

| Pour ouvrir | Demande | Code | Où le joueur le trouve |
|---|---|---|---|
| Le téléphone | Confirmer nom, prénom, lieu et date de naissance du héros (message de l’avocat sur l’écran de verrouillage) | Date de naissance. Format retenu : JJMMAA **[Décidé]**, soit `140394` pour le héros. Le PDF écrit « Code : 14031994 » (8 chiffres) **[Document]** : écart à trancher (PRD §14) | Dans le message de l’avocat |
| Enveloppe 2 | L’heure exacte d’arrivée chez le PDG, pour réclamer le rapport du légiste | `0135` (0 h 30 + 1 h 05) | Story du parking (0 h 30) et historique GPS (1 h 05) |
| Enveloppe 3 | La plaque complète, pour que la police relève les empreintes | `GZ-777-LB` (la plaque complète du SUV) **[Document]** | Story du parking de l’enveloppe 1 |
| Enveloppe 4 | La carte grise du SUV : l’avocat demande le nom-prénom du fils | `ENZO VANDERBECK` **[Document]** | Compte `@labestia` (abonnements : « enzo.vanderbeck ») et nom sur la lettre de licenciement **[Document]** |
| Enveloppe 5 | La photo du radar : l’adresse du fast-food (numéro et rue), où se trouve le radar de feu rouge | `212 BOULEVARD FOCH` (l’adresse du fast-food) **[Document]** | Carte du téléphone (chercher le fast-food) **[Document]** |
| Enveloppe 6 | Le conducteur de la voiture (photo nette du radar) : le document dit que c’est le beau-frère | `GAËTAN` (prénom du beau-frère ; `GAETAN` accepté) **[Document]** | Le pote défloute la photo du radar en la comparant aux photos du beau-frère dans le téléphone du héros **[Document]** |
| Accusation finale | Quatre questions de la déposition (qui était au volant, le mobile, la cause de la mort, la présence sur place) **[Document]** | 4 choix, réponses du PDF **[Document]** | Toutes les pièces récoltées **[Document]** |

Hors tableau, indice et non enveloppe [Document] : pour la vidéo de l’enveloppe 4, le joueur appelle le pote, qui pirate la caméra du voisin avec le nom de son réseau Wi-Fi, `DINGDONGCAM-14` (post « Voisins vigilants » pour la marque, Réglages pour la liste des Wi-Fi). Le pote donne ensuite le mot de passe de la caméra, « gerard1951 » [Document].

## 5. Disponibilité de départ [Proposition]

| Élément | Disponible | Déverrouillé par |
|---|---|---|
| Prologue (cellule, intro rapide) | Dès « Commencer » | Aucune condition |
| Écran de verrouillage et message de l’avocat | Dès le prologue | Aucune condition |
| Téléphone du héros | Verrouillé | Date de naissance |
| Pièces du moment 1 (conversation avec la copine, flyer) | Après le déverrouillage | Le téléphone (le PDF les range aussi dans l’enveloppe 1) |
| Enveloppe 1 (« C’est peut-être moi ») | Dès le déverrouillage | Le téléphone |
| Enveloppes 2, 3, 4 | Scellées | Codes du §4 |
| Enveloppe 5 | Scellée | Adresse du fast-food, §4 |
| Enveloppe 6 et accusation finale | Scellées | `GAËTAN` (§4) |
| Contact : pote d’enfance | Indisponible | Moments à écrire |

## 6. Ce qu’il reste à écrire

- Héros et personnages : noms proposés par le PDF, à valider (« Points à valider » du PDF).
- Enveloppe 6 et accusation finale : écrites dans le PDF (proposition à valider, à relire avec Rocma).
- Où le joueur trouve le nom du fils : le PDF passe par le compte `@labestia` et ses abonnements (à valider).
- Les écrans de l’application (le document les liste comme non écrits).
- Phases de questions et appels entrants du moteur d’événements (qui appelle, quand). Les dialogues du pote sont dans le PDF (« Les appels à Jojo »).
- Batterie du téléphone en cellule, après que le GPS a lâché.
