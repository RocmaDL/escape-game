# Audit d’immersion de la PWA « L’Afterwork » — synthèse et décisions

1er décembre 2026, branche `feat/immersion`. Six audits menés en parallèle, chacun sur une vraie partie jouée dans le navigateur :

| Rapport | Domaine |
|---|---|
| [01-systeme.md](01-systeme.md) | Le faux iOS : verrouillage, accueil, barre d’état, centres de notifications et de contrôle, transitions, sons, appels, couche de jeu |
| [02-communication.md](02-communication.md) | Messages, WhatsUp, Téléphone, Gmaille |
| [03-perso.md](03-perso.md) | Galerie, Notes, Calendrier, Santé, Météo, Réglages, applis manquantes |
| [04-social-web.md](04-social-web.md) | Instagrim, Facebouc, Navigateur, Mapz |
| [05-medias.md](05-medias.md) | Images, vidéos, sons, avec prototypes de rendu réaliste |
| [06-histoire.md](06-histoire.md) | Cohérence avec le document de conception |

Le canon commun est [../BIBLE-TELEPHONE.md](../BIBLE-TELEPHONE.md) : la vie de Max, 34 contacts, 58 souvenirs datés de novembre 2023 à novembre 2026, la nuit minute par minute et la liste des interdits. Toute appli doit raconter la même vie que la bible.

## Ce que disent les audits

1. **Le téléphone n’a qu’une semaine de mémoire.** Au déverrouillage, on trouve 11 fils et 58 messages, 11 contacts, 16 mails, 14 photos, 8 notes et 4 rendez-vous, et rien avant le 22 novembre. Le format des dates ne sait même pas exprimer un souvenir ancien.
2. **Plusieurs détails donnent une solution trop tôt.**
   - Mapz affiche le départ à 0:30, ce qui donne 0135 sans la story de Kelly.
   - Santé affiche « Inconscient 1:36 » et un rythme cardiaque à 1:30, l’heure du décès.
   - Le Wi-Fi et le dernier arrêt placent Max allée des Magnolias à 1:20.
   - La story affiche la pastille 00:30 en double.
3. **Des incohérences cassent l’enquête.**
   - L’immeuble de Max s’appelle « Les Magnolias », comme la rue du PDG, ce qui en fait un voisin de la victime.
   - L’épicier s’appelle Luca, comme le dealer.
   - Maman a deux numéros différents.
   - Des heures tombent dans le futur (8:12 alors que l’horloge part de 7:02), Récents affiche l’heure réelle, et les messages sont mal triés à cause d’une regex de jours.
4. **Le rendu est cassé sous Chrome et Android.**
   - Le flou iOS disparaît, car `backdrop-filter` est écrit avant son préfixe.
   - Des classes CSS globales (`.ring`, `.badge`) cassent des widgets et des stories.
   - La pastille « Verdict » masque le bouton Retour.
5. **Une voix de narrateur dans l’interface système rappelle qu’on est dans un jeu** : « Toutes (malheureusement) », « Fatiguée, comme vous », 82 `toast()` de fiction.
6. **Les médias sont des illustrations cartoon** (réalisme estimé à 2/5). Les prototypes montrent que documents, écrans, scènes de nuit et vidéosurveillance peuvent devenir quasi indiscernables du réel. Les personnes ne passent que floues, de dos, en contre-jour ou coupées par le cadre.

## Décisions (prises seul, sur délégation de Rocma)

| Sujet | Décision |
|---|---|
| Domicile de Max | « Résidence du Beffroi » (bible). « Magnolias » est réservé à la rue du PDG. Le groupe de voisins de Gérard apparaît à Max comme une suggestion de groupe public, pas comme son quartier. |
| Épicier « Luca » | Renommé (bible §11.2). Luca reste le seul Luca. |
| « Les Synergies » / « Synergiques » | On garde la forme déjà présente dans le jeu et dans `story.json`. |
| Heures après 0:30 | Aucune activité de Max horodatée entre 0:30 et 7:00 : rien dans Santé, le Wi-Fi, le dernier arrêt ou Mapz. Mapz donne la durée (1 h 05), jamais l’heure de départ ni d’arrivée. |
| Santé | Historique de la semaine jour par jour : vendredi = la soirée (23 000 pas entre 20 h et 0 h 30, puis plus rien), jeudi = 42 pas. Aucune donnée qui date le décès. |
| Post de Gérard (8:12 dans le document) | Daté à l’heure de jeu où il est livré ; les commentaires suivent. Plus aucune heure dans le futur. |
| Audience | Saut dans le temps assumé : l’horloge passe à 9:00. |
| @labestia | 212 abonnés, comme dans le document. |
| Fil de Gaëtan | Vide avant l’enveloppe 6 : il écrit « pour la première fois » (document). |
| Avocat | Texte seul, pas de vocal. |
| Ajouts structurants de la bible | Acceptés : rencontre aux urgences, Brigitte ancienne dame de cantine, serrure passager de la Clio cassée, note « Mes 4 vérités » (brouillon à Vanderbeck). |
| Numéros de téléphone | Uniquement les plages réservées à la fiction (06 39 98 xx xx, 03 53 01 xx xx). Un seul annuaire pour toutes les applis. |
| Visages | Jamais de visage net dessiné. Personnes floues, de dos, en contre-jour, coupées, en mouvement, reconnaissables à leurs vêtements et accessoires. Les selfies sont pris au flash, de travers, à moitié hors cadre. |
| Voix | On garde les enregistrements existants, sans nouvelle voix de synthèse. Les durées affichées sont les vraies durées des fichiers. |
| Polices | Polices libres (OFL) autorisées dans le dépôt, avec leur licence. |
| Ton de l’interface | Libellés iOS sobres. L’humour vit dans le contenu (messages, posts, notes, mails), pas dans les libellés système. |
| Bulles de jeu | Les répliques de fiction passent par des alertes, feuilles d’actions et HUD façon iOS ; la bulle du jeu ne sert plus qu’aux événements de partie. |
| Marques | Parodies uniquement, aucun logo ni nom réel. |

## Répartition du travail

- **Phase 1, socle (un agent, sur la branche)**
  - Lot 1 de l’audit système : CSS des préfixes, classes globales, heure du jeu, décalage d’horloge, police, types.
  - Modèle de date absolu, partagé entre client et serveur.
  - Annuaire unique.
  - Renommages de la bible.
  - Correctifs des fuites de solutions.
  - API d’alertes iOS.
  - Registre des applis avec un fichier par appli à remplir.
  - Ajouts au leak-check.
- **Phase 2, lots parallèles (un worktree par agent, fichiers disjoints)**
  - Système A : allumage, verrouillage, accueil, applis de décor.
  - Système B : couche système, couche jeu, sons, contenu de la nuit.
  - Communication.
  - Applis perso.
  - Réseaux sociaux et web.
- **Médias (trois agents, en parallèle dès le début, uniquement dans `media/`)**
  - Pipeline, documents et objets.
  - Personnes, pellicule de souvenirs et médias système.
  - Vidéos et sons.
- **Phase 3, intégration et vérification**
  - Fusion des branches.
  - `typecheck`, `build`, `leak-check`, `e2e`.
  - Partie complète avec captures.
  - Relecture indépendante, puis `/slop-check`.

Hors de portée sans appareil : vérifier la double barre d’état d’une PWA installée sur un vrai iPhone, et la police sur un vrai Android (SYS-40, SYS-43).
