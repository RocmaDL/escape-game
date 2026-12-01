# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Supabase (Realtime) est décidé, on réutilise la base de l’éditeur. Le framework est à choisir plus tard (réponse de Rocma). Le code vivra dans `escapp-game/app`. Le PRD (`docs/PRD.md`) suppose Next.js à titre de proposition seulement.

## Users

Des groupes de 1 à 4 personnes qui jouent ensemble à « L’Afterwork », chacun sur son propre téléphone, tous dans la même pièce. Le héros est en garde à vue et fouille son dossier avec son avocat pour prouver son innocence. Ils prennent le temps qu’ils veulent, environ 1 h au maximum, sans chrono.

## Product Purpose

Faire jouer l’escape game « L’Afterwork » (document de conception, `docs/Escape game – L'Afterwork (document de conception).pdf`) sous forme d’enquête : un dossier criminel fait d’enveloppes, de photos et de preuves, vraies ou fausses, de la soirée. Chaque étape se valide par un code qu’on ne trouve qu’en faisant la bonne action dans l’histoire. Réussir, c’est arriver à la vérité (phase 6) à plusieurs, sans que personne n’ait pu lire la solution à l’avance.

## Positioning

Une seule enquête partagée en direct entre quatre appareils : chacun explore à son rythme sur son téléphone, mais les enveloppes, les appels, les messages et le journal sont communs. Le téléphone du héros est un faux iPhone dont les applications sont des parodies d’applications célèbres.

## Operating Context

- Séance d’environ une heure, sur les téléphones des joueurs, avec une connexion réseau.
- Une personne crée la partie et partage un lien ou un code court. Les autres rejoignent, y compris en cours de partie.
- L’avocat est un personnage du jeu : c’est lui qui formule les demandes auxquelles on répond par un code.
- Le scénario est un document écrit : 9 personnages, une chronologie de 19 h à 7 h, six phases de découverte, des pièces de dossier par moment de la nuit.

## Capabilities and Constraints

- 1 à 4 joueurs par partie, une partie partagée en direct, une instance de jeu par appareil.
- Exploration individuelle ; progression commune limitée au déverrouillage d’enveloppes ; messages et actions d’un joueur visibles de tous ; journal du groupe qui rappelle tout, y compris pour un joueur qui arrive en retard.
- Appels : le premier qui décroche mène l’appel, les autres le suivent sans intervenir.
- Moteur d’événements riche : appels et messages peuvent arriver sans action immédiate du joueur, à partir d’un fait du jeu. Pendant le jeu, des notifications arrivent aussi (messages de la copine dès l’enveloppe 1, selon le PDF ; articles) [Document].
- Codes validés côté serveur uniquement ; le contenu d’une enveloppe fermée n’est pas envoyé aux appareils.
- Installable (PWA), plein écran, avec des notifications hors de l’appli (décidé par Rocma : un événement du groupe doit parvenir même appli fermée).
- Début de partie [document] : le téléphone du héros est verrouillé. Les notifications de l’écran de verrouillage montrent le message de l’avocat, qui demande de confirmer nom, prénom, lieu et date de naissance. Le mot de passe est la date de naissance ; format retenu par Rocma : 6 chiffres JJMMAA. Le PDF « histoire complète » écrit « Code : 14031994 » (8 chiffres) : écart à trancher.
- Le héros est seul dans sa cellule et a gardé son téléphone ; l’avocat ne le voit jamais et lui écrit par messages ; le pote d’enfance pirate le numérique si le joueur lui trouve une info précise (document de conception). Les joueurs peuvent appeler le pote.
- Dans le journal, les essais de code fautifs sont visibles avec leur valeur.
- Pas de pénalité en cas d’erreur. Pas de chrono.
- Hors périmètre V1 : plus de 4 joueurs, éditeur de scénario dans l’application.
- Non décidé : durée de conservation d’une partie inactive, modération du fil commun, reprise d’un appel si le décrocheur se déconnecte, framework, prénom de la femme du beau-frère (« Julie Delattre, née Marchal », proposé par le PDF, à valider), nom et date de naissance du héros (proposés par le PDF : Maxime « Max » Duroc, né le 14 mars 1994 à Roubaix, à valider), avocat en texte ou en voix.
- Proposition du PRD, non confirmée : les joueurs incarnent collectivement le héros, sans rôle distinct.

## Brand Commitments

- Titre du jeu : « L’Afterwork ».
- Ton ultra comique et second degré, blagues dans les énigmes et les médias (document de conception).
- Interface proche d’un iPhone. Les applications ont des noms et des icônes dérivés d’applications très connues et très utilisées : des parodies, pas des copies.
- Le scénario du document de conception fait foi.

## Evidence on Hand

- Le document de conception en PDF, dans `docs/`.
- Un PRD, des parcours utilisateurs et des user stories (`docs/PRD.md`, `docs/USER-FLOWS.md`, `docs/USER-STORIES.md`).
- Aucun média produit : ni icônes, ni photos, ni vidéos. Les médias sont un chantier séparé. L’outil de génération n’est pas confirmé.
- Les enveloppes 1 à 6 et l’accusation finale sont écrites dans le PDF « histoire complète (proposition) » : ce sont des propositions à valider (« Points à valider »). Il ne faut pas inventer ce qui manque comme s’il était acquis.

## Product Principles

- Le scénario du document prime : toute nouvelle idée est signalée comme telle.
- Chaque code se gagne par une action dans l’histoire, jamais au hasard et sans pénalité.
- Aucune solution ne quitte le serveur avant d’être gagnée.
- Chacun joue à son rythme, mais personne ne voit un état différent des autres sur ce qui est commun.
- L’illusion du téléphone prime sur l’interface de jeu : pas de scènes de jeu vidéo, tout passe par le dossier et le téléphone.

## Accessibility & Inclusion

Aucune exigence propre au produit n’a été établie. À décider (contraste, daltonisme, lecteur d’écran, taille de texte).
