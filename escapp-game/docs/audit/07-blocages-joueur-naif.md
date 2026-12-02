# Blocages du joueur à l’aveugle

Partie de test du 2 décembre 2026, jouée par un agent Sonnet sans accès au code ni à la documentation. Chaque fois qu’il reste bloqué, il demande la solution au coordinateur. Ce journal note chaque blocage pour corriger l’indice concerné.

| # | Étape | Ce qu’il cherchait | Où il a cherché | Ce qui lui a manqué | Solution donnée |
|---|---|---|---|---|---|
| 1 | Enveloppe 3 : plaque du SUV (SMS de l’avocat) | La voiture jaune à bandes violettes avec sa plaque entière | Environ 18 actions : Mapz, Galerie (photos du 27, danse, main), WhatsUp (Disco Night, Jojo), Instagrim (fil, stories de La Famiglia et de Steven), Facebouc, Santé. 1 aide prise : « Cette voiture jaune ne vous rappelle rien ? » | La story de kelly.compta (0:28) n’a pas été ouverte : rien ne pousse vers elle, et l’aide 1 ne dit pas où chercher. Il ne connaissait pas non plus le format de plaque attendu. | GZ-777-LB, story « parking » de kelly.compta dans Instagrim |
| 2 | Enveloppe 4 : obtenir la vidéo de la caméra | Il ne voyait aucune question : après le relevé d’empreintes et la story de Steven, aucune saisie n’est demandée | Le fil de l’avocat, les mails | L’étape suivante est une action (appeler Jojo pour qu’il pirate la DingDong Cam), pas une saisie. Rien ne lui a fait comprendre qu’il devait appeler quelqu’un. Autre remarque : la diapo du parking est la 7ᵉ sur 9 de la story de Kelly, et la plaque y est petite et sombre. | Appeler Jojo, choisir la caméra, donner le réseau `DingDongCam-14` (Réglages > Wi-Fi) |
| 3 | Enveloppe 6 : qui conduisait le SUV (Jojo défloute la photo du radar) | Le nom à donner à Jojo dans « Un nom pour comparer… » | La fiche des urgences (« Pourquoi elle m’a fait ça, Julie ?! »), la Galerie. 4 essais : Julie, Julie Marzetti, Marie-Christine, Kelly | Toutes les mauvaises réponses reçoivent la même réplique (« C’est pas ta mère »), qui ne fait pas la différence entre un inconnu et une mauvaise piste. L’avocat ne pose aucune question à cette étape, donc l’aide « Un indice, Maître ? » n’était pas proposée. La phrase « Julie » oriente vers une femme. Le message de Camille (« Emmène Gaëtan… Julie est en soirée ») n’a pas été relié. | Gaëtan |

## Bilan

Partie finie : Max est libéré. Le joueur a trouvé seul le code du téléphone, l’heure d’arrivée (0135), le propriétaire du SUV (Enzo, avec une aide), l’adresse du radar (avec une aide) et les 4 questions de la déposition. Trois étapes ont dû être débloquées : la plaque, l’appel à Jojo pour la caméra, et le nom de Gaëtan.

Point commun des trois blocages : l’indice existe, mais aucun message n’y conduit. Les deux premiers se jouent dans une story ou par une action (un appel) dont rien ne suggère l’existence. Le troisième vient d’un message isolé dans un autre fil. Pistes :
1. Une aide de second palier pour la plaque, qui oriente vers les stories des collègues.
2. Un message (de Jojo ou de l’avocat) qui suggère d’appeler Jojo pour la caméra du voisin.
3. Une réplique de Jojo qui distingue une mauvaise piste d’un nom inconnu, et une aide disponible à l’enveloppe 6 même sans question de l’avocat.

Autres retours :
- À l’épilogue, « Déverrouiller » n’est pas cliquable. Est-ce voulu ?
- L’écran d’appel ne se ferme pas toujours après « Raccrocher ».
- Les bannières de notification débordent sur la barre d’état.

## Seconde partie à l’aveugle (2 décembre, après fusion des quatre lots)

| # | Étape | Ce qu’il cherchait | Où il a cherché | Ce qui lui a manqué | Solution donnée |
|---|---|---|---|---|---|
| 4 | Enveloppe 2 : heure d’arrivée (HHMM) | Une heure d’arrivée écrite quelque part | Mapz > Historique (trajet du Domaine, « heure de départ non enregistrée », 1 h 05 de conduite), Galerie (flyer de la Disco Night). Une aide prise : « Votre téléphone sait où vous étiez ». Essai : 2002. | L’aide 1 renvoie au GPS, qui dit justement que l’heure de départ manque : il a cherché une heure d’arrivée écrite. Il n’a pas redemandé d’aide (le bouton reste pourtant affiché). | 0135 : story du départ à 0:30 + 1 h 05 de GPS |

Correctif : l’aide 1 devient « Votre GPS sait combien de temps vous avez roulé. Reste à savoir à quelle heure vous êtes parti. » ; l’aide 2 précise « une story de la soirée ».

Autres retours de cette partie :
- Rechargement sur une adresse profonde (`/p/CODE#/messages/…`) : écran resté sur « Connexion à la partie… », une couche invisible bloquait les touchers.
- La liste des conversations se réordonne à l’arrivée d’un message : deux touchers sont tombés sur la mauvaise conversation.
- Retour à l’accueil : le glissement vers le haut depuis la barre n’a pas toujours marché, seul le toucher a marché (à confirmer sur un vrai écran tactile, le pilotage était synthétique).
- Densité des notifications au début jugée trop forte, avec un temps accéléré ×4.
- Bulles du tutoriel : elles masquent une partie du fil et du champ tant qu’on ne touche pas « Passer ».

Suite et fin de cette partie (second joueur Sonnet, même partie) : **partie finie, Max libéré**, 33 minutes de jeu, 10 codes tentés, 7 aides.
- Énigmes 2, 3 et 4 (plaque, Wi-Fi de la caméra, Enzo) et 5 (212 boulevard Foch) trouvées **sans aide du coordinateur**.
- Énigme 6 (Gaëtan) : trouvée après les 3 aides. La recherche WhatsUp « Julie » ne mène qu’à la conversation de Camille, sans surligner le message de 19:20. Piste : surligner le résultat dans la conversation.
- Deux aides de l’énigme 5 dépensées par erreur : le bouton « 💡 Un indice, Maître ? » est collé sous le champ de saisie (45 px d’écart).
- Barre d’accueil : un toucher ramène parfois à la page 2 de la bibliothèque d’apps.
- Messages et Gmaille rouvrent sur leur dernier écran (iOS fait pareil, mais c’est désorientant en pleine enquête).
- Appel : le sous-titre précédent est tronqué par le fondu du haut ; un instant, la bannière « Appel entrant » est réapparue pendant l’appel avec Jojo.
- Épilogue : le balayage ouvre bien « La vérité ». Le joueur n’a pas vu de bouton « Déverrouiller » : seule la consigne « Balayez vers le haut pour ouvrir » est visible.
- Notifications : « nombreuses mais lisibles, sans surcharge gênante » (avant le correctif d’espacement des bannières).
