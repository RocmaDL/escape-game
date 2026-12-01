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
4. Chaque appli depuis l’écran d’accueil, retour « ‹ Accueil », bouton retour du navigateur.
5. Pièces du Dossier → visionneuses (papier, photo, vidéo, story) → les pastilles « vu par » se remplissent.
6. Appel : un onglet appelle Jojo (meneur) ; l’autre voit « tu suis l’appel » sans pouvoir agir ; « Quitter l’écran d’appel » → barre verte « Suivre ».
7. Appel entrant : sonne partout ; le premier qui décroche mène ; refuser → appel manqué dans Téléphone › Récents.
8. Équipe (pastille) → Journal (filtres, « Voir ») et Messages (envoi, réactions) ; toast chez l’autre onglet.
9. Couper le serveur quelques secondes → bandeau orange, puis vert « N événements manqués ».
10. Fermer un onglet puis rouvrir `/p/CODE` dans un nouvel onglet → reprise automatique de la place ; si la place est occupée → nouveau joueur ou « Je suis … ».
11. 5ᵉ joueur → « Partie complète ».
12. Fin : audience en direct, écran « La vérité », épilogue, statistiques, Relire le journal, Nouvelle partie.

Monkey testing : cliquer partout, double-cliquer les boutons d’envoi, taper n’importe quoi dans les champs,
recharger la page à tout moment, naviguer en arrière/en avant, ouvrir des URL inventées (`#/n-importe-quoi`, `/p/XXXXXX`).
Rien ne doit planter ; les erreurs doivent être des messages clairs.
