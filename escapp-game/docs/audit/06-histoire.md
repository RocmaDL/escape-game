# Audit 06 — Histoire : cohérence et profondeur du téléphone de Max

Statut : audit en lecture seule, 1er déc. 2026 · Branche `feat/immersion`
Compagnon de ce rapport : `docs/BIBLE-TELEPHONE.md` (le canon que suivent les agents d’implémentation).

## Sources lues

- Le document de conception, version imprimée le 29/11/2026 à 13 h 35 : `escapp-game/Escape game – L'Afterwork (document de conception).pdf` (onglet « histoire complète (proposition) », 22 pages). La copie de `docs/` (imprimée le 29/11 à 0 h 52) est l’onglet de conception, plus ancien.
- `escapp-editor/story/story.json` et `escapp-editor/story/README.md`, `MISE-A-JOUR.md`.
- `PRODUCT.md`, `app/README.md`, `docs/PRD.md`, `docs/CONTENT-MODEL.md`, `app/TESTING.md`, `docs/DESIGN-SYSTEM.md` §8.
- Tout le scénario serveur : `app/src/server/scenario/` (`content.ts`, `world.ts`, `calls.ts`, `events.ts`, `extra/*.ts`).
- Côté client, seulement là où du contenu narratif est écrit en dur : `client/game.tsx`, `client/screens/lock.tsx`, `client/apps/{sante,reglages,phone,mapz,facebouc,instagrim,galerie,messages,calendrier}.tsx`, `server/projection.ts`, `server/engine.ts`.
- Quelques médias produits (`app/media/out/*.webp`) pour vérifier ce qu’ils montrent : `cam-1`, `cam-2`, `selfie-tablier`, `mariage`, `mamie`, `flyer`, `dance-3`, `biscotte-1`, `buffet`, `couloir`, `depart`.

Légende : **[Document]** dit par le document de conception · **[Jeu]** déjà dans le code · **[Ajout]** proposition de cet audit.
Gravité : **P0** casse une règle du document ou donne une solution · **P1** incohérence qu’un joueur attentif verra · **P2** détail faux ou bancal · **P3** polissage.
Les chemins de code sont relatifs à `escapp-game/app/src/`.

---

## 0. En bref

1. **Max habite « aux Magnolias » sans le savoir (P0).** Le contenu ajouté a donné à l’immeuble de Max le nom de la rue du PDG : groupe « Immeuble Les Magnolias », « Syndic Les Magnolias », épicier `courses-magnolias.fr`, et sa voisine Mme Khelifi poste dans « Voisins Vigilants – Les Magnolias », un groupe privé dont Max voit les publications, donc dont il serait membre. Un joueur en déduit que Max est voisin de la victime, ce qui contredit le trajet de 1 h 05 et l’adresse écrite sur la main.
2. **L’appli Santé donne presque le code de l’enveloppe 2 dès le déverrouillage (P0).** « Sommeil : « Inconscient » 1:36 – 7:00 » et « Rythme cardiaque à 1:30 » (`client/apps/sante.tsx:37` et `:39`). 1 h 36, c’est une minute après la réponse `0135`.
3. **L’épicier s’appelle Luca (P1)**, comme Luca « Lasagne », le dealer des Corleoni. Avec ses « bonbons acidulés », il brouille la fausse piste du document (« tu lui dois 20 balles pour les bonbons »).
4. **Des heures dans le futur (P1).** Le post de Gérard est daté 8:12 et ses commentaires 8:31 à 9:10, alors que l’horloge du jeu part de 7:02 et avance d’une minute par minute réelle. À l’enveloppe 3, elle affiche le plus souvent entre 7:20 et 7:45.
5. **Camille, Maman, Mamie Josette et Synergex se contredisent d’un fichier à l’autre (P2)** : planning des gardes, nombre d’appels, âge de Mamie, badge à rendre « avant vendredi » envoyé un vendredi, etc. (§3).
6. **Le téléphone a une semaine de mémoire.** 11 contacts, 7 photos personnelles, une seule photo de plus d’un an, 4 rendez-vous dans l’agenda, 1 publication sur le profil Instagrim de Max, aucun domicile dans Mapz. Aucun voyage, aucun déménagement, aucun anniversaire de couple (§5).
7. **Le document a trois trous que le téléphone peut combler sans le dénaturer** : comment Gaëtan attend Max « dans la Clio » (PRD §14.13), pourquoi Max porte une chemise et une cravate sur le selfie mais un t-shirt dans l’inventaire, et comment le GPS connaît une durée de 1 h 05 alors qu’il s’arrête à 1 h 20 (§6.4).
8. La bible `docs/BIBLE-TELEPHONE.md` fixe la date (samedi 28 novembre 2026, 7:02), 34 contacts, 58 souvenirs datés sur trois ans, la nuit minute par minute et la liste des interdits par enveloppe.

---

## 1. Date, heure et horloge du jeu (constaté dans le code)

| Élément | Valeur | Où |
|---|---|---|
| Jour de la partie | samedi 28 novembre 2026 | `client/screens/lock.tsx:160`, `client/screens/system.tsx:469`, `client/apps/calendrier.tsx:18` (`TODAY = "2026-11-28"`), commentaire `client/apps/messages.tsx:44`, `client/apps/galerie.tsx:21` |
| L’afterwork | vendredi 27 novembre 2026 (« Hier ») | `extra/system.ts:111` (agenda), `client/apps/messages.tsx:46` |
| Heure affichée | 7:02 au lancement de la partie, puis + 1 minute par minute réelle | `server/engine.ts:53-58` (`fictionClock`), `client/game.tsx:210-215` (`fictionTime`) |
| Horodatage d’un message livré sans heure (`at: ""`) | l’heure de fiction au moment de la livraison | `server/projection.ts:54` et `:61` |
| Batterie | 1 % au lancement, + 1 point toutes les 30 s, 100 % après environ 50 min | `client/game.tsx:217-220` |
| Formats d’heure compris | « 7:02 », « Hier 19:20 », « Avant-hier », « Lun. »… « Dim. » (semaine en cours), « L’an dernier », « Il y a N ans » | `client/apps/messages.tsx:45-78` (`parseAt`), `client/apps/galerie.tsx:22-34` (`shotDate`) |

Conséquences :
- Une partie d’une heure se termine vers 8:00. Tout contenu livré pendant le jeu avec une heure fixe postérieure (8:12, 9:00…) arrive « dans le futur ».
- `shotDate` range toute date qu’il ne comprend pas au 28 novembre 2026 (`galerie.tsx:33`). `parseAt` relègue un libellé inconnu à « 30 jours avant », et prend pour aujourd’hui un libellé qui commence par un chiffre, comme une date ISO (`messages.tsx:76-77`). **Aucun souvenir antérieur à la semaine ne peut aujourd’hui être daté correctement.** Les agents devront étendre ces deux fonctions (format proposé dans la bible, §1.4).
- Le samedi tombe juste avec le document : Camille écrit « Super week-end » [Document], le tournoi de golf de Morel est « dimanche » [Document], le petit-fils de Gérard « vient dimanche » [Document], l’anniversaire de Mamie Josette est « dimanche » [Document] et l’agenda le place le 29 novembre [Jeu].

---

## 2. Écarts entre le jeu et le document

| # | Gravité | Sujet | Document | Jeu | Proposition |
|---|---|---|---|---|---|
| D1 | P2 | Vidéo de la DingDong Cam | 4 moments : 1 h 15 le SUV défonce le portail, 1 h 30 il dévale l’allée puis « SIGNAL PERDU », 1 h 36 la veuve et la batte, « @labestia » lisible sur la vitre arrière | Pas d’image de 1 h 15 : la vidéo commence à 01:29:51 (`content.ts:477-485`). « @labestia » est bien lisible sur `media/out/cam-1.webp` | Ajouter une image `cam-0` « 01:15:08 — Le portail cède » en tête de `vid-cam` |
| D2 | P3 | Légende de la story du départ | Max monte dans sa Clio en criant « Les Magnolias, j’arrive ! » | « Max part en mission 😂 « J’y vais ! » » (`content.ts:329`) | Reprendre la phrase du document (l’adresse est déjà dans le PV de l’enveloppe 1) |
| D3 | P3 | Légende de la story du parking | « On rentre avec style 😎 » | « Le parking c’est le vrai afterwork 🚗✨ » (`content.ts:328`) | Reprendre la légende du document |
| D4 | P3 | Nom du groupe des collègues | « Les Synergiques 🔥 » dans le PDF de 13 h 35 ; « Les Synergies 🔥 » dans `story.json` | « Les Synergies 🔥 » (`world.ts:14`) | À trancher. La bible retient le PDF, plus récent |
| D5 | P3 | Motif de licenciement | « Jeudis Synergie » (PDF) ; « Jeudis Synergy » (`story.json`) | « Jeudis Synergy » (`content.ts:166`) | À trancher, même raison |
| D6 | P3 | Message de Camille, enveloppe 4 | emoji 🙄 (PDF) ; 😳 (`story.json`) | 😳 (`content.ts:109`) | Sans enjeu, à aligner |
| D7 | P3 | Compte `@labestia` | 212 abonnés, photos de jantes, « Elle rugit, je respire 🦁 », suit Burger Titan et un vendeur de jantes. Le tableau des personnages donne aussi 212 abonnés à Enzo | 17 abonnés, bio « Elle ne s’arrête pas aux feux », suit `marzetti_officiel` et `chicharoyale.valmont` (`world.ts:273`) ; Enzo a 212 abonnés (`world.ts:283`) | Garder 212 pour Enzo seulement (le document se contredit), ajouter un compte « vendeur de jantes » aux abonnements de `@labestia` et la légende « Elle rugit, je respire 🦁 » |
| D8 | P3 | Dernier message de l’avocat avant la déposition | « L’audience commence dans une heure. Je ne pourrai plaider qu’une seule version. Construisez-la pour moi. » | Autre texte (`content.ts:71`) | Reprendre la phrase du document, garder la suite |
| D9 | P2 | Le post de Gérard | « 8 h 12 » | `at: "8:12"` (`content.ts:338`), livré à l’enveloppe 3 | L’heure du document tombe après la fin probable de la partie. Livrer avec `at: ""` (heure de livraison) et le signaler comme écart assumé, ou faire sauter l’horloge (voir I9) |
| D10 | P2 | « 42 pas hier » | Santé : « 42 pas hier, 23 000 pas entre 20 h et 0 h 30 ». Les deux chiffres portent sur la même journée | `yesterday: 42` et « Hier : 42 pas » (`content.ts:502`, `:507`) | Le gag est « Max ne marche jamais, sauf cette nuit ». Afficher « Jeudi : 42 pas » ou « Moyenne de la semaine : 42 pas par jour » |
| D11 | P3 | Erreur de recopie dans `story.json` | Chronologie : le chauffeur « ne voit pas qui monte dans la voiture » (ancienne conception) | `story.json`, `nuit`, 0 h 30 : « ne voit pas qui monte dans la Clio » | Corriger « Clio » en « voiture » dans `story.json` (hors PWA) |

Le reste suit fidèlement le document : notifications de l’écran verrouillé, messages au fil des enveloppes, répliques de Jojo, aides, pièces, fausses fins et épilogue. Le code à 6 chiffres est une décision de Rocma (PRD §7.2).

---

## 3. Incohérences internes (le jeu se contredit)

| # | Gravité | Constat | Où | Correction proposée |
|---|---|---|---|---|
| I1 | **P0** | L’immeuble de Max porte le nom de la rue du PDG. Groupe WhatsUp « Immeuble Les Magnolias » (Mme Khelifi, Luca, M. Pelletier), contact « Syndic Les Magnolias », mail du syndic, épicier « courses-magnolias.fr ». Mme Khelifi (local vélos, donc un immeuble) poste dans « Voisins Vigilants – Les Magnolias », groupe des villas de l’allée, et commente le boucan de la nuit. Luca est membre du même groupe. Ce groupe est « privé », et Max en voit les publications dès le déverrouillage | `world.ts:17`, `:32` ; `calls.ts:107`, `:279` ; `extra/system.ts:35` ; `extra/messaging.ts:43-46`, `:83` ; `extra/social.ts:25-31`, `:227` ; `client/apps/facebouc.tsx:43`, `:57-58` ; `server/projection.ts:12` | Rebaptiser l’immeuble de Max « Résidence du Beffroi » (bible §3). Déplacer le post `fb-khelifi` dans un groupe de cette résidence. Retirer Mme Khelifi et l’épicier des membres du groupe des Magnolias. Confier le commentaire `social.ts:227` à une riveraine de l’allée. Passer le groupe des Magnolias en « Groupe public » et le montrer comme suggestion : « Parce que vous étiez près de l’allée des Magnolias cette nuit » |
| I2 | P1 | L’épicier d’en bas s’appelle Luca et range des « bonbons acidulés », alors que Luca « Lasagne » vend des « bonbons » à la soirée [Document] et que Kelly écrit « tu lui dois 20 balles pour les bonbons » [Document] | `world.ts:9`, `:28` ; `calls.ts:81` ; `extra/messaging.ts:31-33`, `:49`, `:83-90` | Rebaptiser l’épicier « Yannick · Proxi d’en bas » et retirer les bonbons de ses répliques. « Luca » est réservé au neveu Corleoni |
| I3 | P2 | Maman, sur le répondeur : « Gérard ? Ah non, c’est pas Gérard ». Gérard est le voisin du PDG, et rien ne dit que Brigitte vit avec quelqu’un | `extra/messaging.ts:76` | « Jean-Pierre, pousse-toi du bouton… » : elle parle au pigeon du balcon (fil rouge déjà en place) |
| I4 | P2 | Les 14 appels de Maman ne tombent pas juste. À 6:52 elle écrit « Je t’ai appelé 14 fois », à 6:57 son message dit « C’est mon quatorzième appel… Quinze avec celui-là », et l’écran verrouillé affiche 14 appels à 6:58 | `content.ts:84` ; `extra/messaging.ts:80` ; `world.ts:38` ; `server/projection.ts:14` | 6:52 « Je t’ai appelé 11 fois » ; 6:57 « C’est mon quatorzième appel, je compte. » (supprimer « Quinze… ») |
| I5 | P1 | Camille, de garde « jusqu’à 8 h » [Document], laisse à 2:14 un vocal « Je sors de garde » | `content.ts:105` | « Je suis en pause. T’es rentré ? Réponds stp. » |
| I6 | P2 | Le planning de Camille (« Nuits : mardi, vendredi, samedi ») contredit ses vocaux : en garde lundi à 23:41, « je sors de garde » vendredi à 7:58 (donc de nuit jeudi) | `extra/messaging.ts:158` ; `:55` ; `:62` | Planning « lundi, jeudi, vendredi, samedi », garde de 20 h à 8 h (bible §4.3) |
| I7 | P2 | Mamie Josette a « 91 ans » sur la photo de l’an dernier, mais son adresse mail porte « 1938 » (87 ans en 2025) | `media/out/mamie.webp` ; `extra/messaging.ts:164` | Née le 29 novembre 1934 (92 ans dimanche) : changer l’adresse en `josette.duroc1934@…` |
| I8 | P2 | Le répondeur de Synergex, vendredi à 18:52 : « restituer votre badge… avant vendredi » | `extra/messaging.ts:88` | « avant lundi 9 h » |
| I9 | P1 | Heures dans le futur. Les commentaires du post de Gérard sont datés 8:31 à 9:10 et livrés à l’enveloppe 3. L’audience est datée 9:00 à 9:52, alors que la barre d’état affiche environ 8:00 | `extra/social.ts:223-231` ; `content.ts:74-79` | Commentaires en relatif (« à l’instant », « 3 min »). Pour l’audience, faire sauter l’horloge de fiction à 9:00 au déclencheur `accused`, ou dater les messages « à l’instant » |
| I10 | P2 | Publications antérieures à ce qu’elles montrent. Kelly poste le selfie en tablier « il y a 13 h », soit vers 18:00, alors qu’il est pris à 20:05. Steven poste le buffet « il y a 11 h », soit vers 20:00, alors que le buffet ouvre à 22 h [Document, flyer]. La photo du buffet dans l’album est datée 21:50 et la story 21:58 | `extra/social.ts:246`, `:257` ; `client/apps/instagrim.tsx:1072` ; `content.ts:457`, `:327` | Kelly : « Il y a 10 h » ; Steven : « Il y a 8 h » ; buffet à 22:06, story à 22:09 |
| I11 | P2 | Le jeu fait préparer la soirée par Jojo à l’avance (chemise au pressing mardi, mail de Jojo mercredi « Ce soir c’est l’afterwork », agenda « Jojo insiste »). Le document fait naître l’idée à 19 h 12, après le licenciement : « Ce soir on s’incruste » | `extra/messaging.ts:18`, `:178` ; `extra/system.ts:111` | Max était invité comme salarié, Jojo non. Agenda : « Dress code : disco. Y aller 1 h, pas plus. » Mail de Jojo : « Vendredi c’est ton afterwork. Ramène-moi des lasagnes. » La chemise à paillettes est la tenue de Jojo pour ses vendredis soir |
| I12 | P2 | Max loue une chemise à paillettes « Nuit Fiévreuse » vendredi matin. Le selfie de 20:05 le montre en chemise blanche et cravate rouge, et l’inventaire saisi parle d’un t-shirt [Document] | `extra/messaging.ts:117` ; `media/out/selfie-tablier.webp` ; `content.ts:239` | La location devient les « lunettes disco » de l’inventaire. Le passage chemise → t-shirt est expliqué en §6.4 |
| I13 | P2 | La note « Brouillon » de démission est datée « 2 h du matin ». La nuit dernière, à 2 h, Max était inconscient au commissariat | `extra/system.ts:30` | La dater « Mer. 2:04 » (insomnie de mercredi), ou la remplacer par la note « Mes 4 vérités » de 0:22 (bible §8) |
| I14 | P2 | Le Bluetooth connaît « l’enceinte de Jojo, nom : LA MONTAGNE ». C’est le surnom de Bruno, que Jojo a rencontré hier à 23 h | `client/apps/reglages.tsx:81` | « Nom : JOJO_H4CK_BOOM » |
| I15 | P2 | Le cadeau prévu pour Mamie est « un foulard » (deux fois). Le foulard léopard est l’indice de l’enveloppe 6 [Document] : ne pas user le mot | `extra/messaging.ts:11` ; `extra/system.ts:27` | « des chaussons », « Pas connectés. Pas rose bonbon. » |
| I16 | P3 | La date du mariage de Gaëtan et Julie : la photo dit « 12 juin », la Galerie calcule un 13 juin pour « Il y a N ans » | `media/out/mariage.webp` ; `client/apps/galerie.tsx:31` | Vendredi 12 juin 2020 (bible §4.1) |
| I17 | P3 | LinkedOut, vendredi 23:47 : « l’afterwork d’hier » | `extra/messaging.ts:143` | « l’afterwork de ce soir » |
| I18 | P3 | Synergex a laissé un message vocal à 18:52, mais le journal d’appels montre un appel décroché | `client/apps/phone.tsx:240` | `missed: true` |
| I19 | P3 | Jojo laisse un message vocal à 6:12, mais aucun appel manqué de 6:12 n’apparaît dans les appels récents | `extra/messaging.ts:83` ; `server/projection.ts:9-17` | Ajouter l’appel manqué de Jojo à 6:12 |
| I20 | P3 | Synergex publie « J-2 » il y a 2 jours, donc jeudi, la veille de la soirée | `extra/social.ts:177-178` | « Il y a 3 j » |
| I21 | P3 | Deux voisins s’appellent Pelletier, le voisin de Max et la journaliste Nadine Pelletier | `world.ts:17` ; `extra/social.ts:22` ; `content.ts:355` | Le voisin devient « M. Vercruysse » |
| I22 | P3 | Le chat perdu des Magnolias, Caramel, est roux comme Biscotte | `extra/social.ts:160` | Caramel devient tigré gris |
| I23 | P3 | Le loyer est prélevé par « le syndic ». Un locataire paie une agence ou un bailleur | `extra/system.ts:19`, `:113` | « L’agence Deûle Immo » |
| I24 | P2 | Marie-Christine change de tête. Sur la story de 21:31, elle est jeune, brune, en tunique et pantalon turquoise (une tenue de soignante : on peut la prendre pour Camille, l’infirmière). Sur la caméra du voisin, elle a un chignon gris et du lilas. Le foulard léopard est par terre, bien en vue, alors que le document en fait dépasser « un bout » de la porte | `media/out/couloir.webp` ; `server/media.ts:359-361` | Refaire `couloir` : une femme de 58 ans, chignon gris, robe de soirée disco lilas, de dos ou de trois quarts, et seulement un pan de foulard dans l’entrebâillement de la porte |

---

## 4. Fuites de solutions et règles du document

| # | Gravité | Ce qui fuit | Où | Correction |
|---|---|---|---|---|
| F1 | **P0** | Santé affiche « « Inconscient » 1:36 – 7:00 » et « Rythme cardiaque à 1:30 » dès le déverrouillage. On en tire l’heure d’arrivée (code `0135`, enveloppe 2) et l’heure du décès (rapport du légiste, enveloppe 2) | `client/apps/sante.tsx:37`, `:39` | « Sommeil : analyse impossible (position allongée sur du béton) » et « Rythme cardiaque : pas de données cette nuit (batterie) ». Plus généralement : aucune donnée datée entre 0:31 et 7:00 (bible §10.1) |
| F2 | P1 | Le groupe des Magnolias, privé, avec Max membre, laisse croire que Max connaissait la rue avant la nuit. Cela fausse la phase 1 et le calcul de l’enveloppe 1 | voir I1 | voir I1 |
| F3 | P3 | `lafamiglia.corleoni` suit `labestia` : le pseudo apparaît dans ses abonnements avant la vidéo. Il n’ouvre rien (`requires: "videoHacked"`), mais il est visible | `world.ts:265` | Retirer `labestia` de cette liste, ou ne l’afficher qu’après `videoHacked` |
| F4 | P3 | La vidéo « Boney M » (récompense du document) montre la cravate nouée sur Gaëtan dès le départ | `content.ts:469-475`, `events.ts:32` | Conforme au document [Document, « récompenses »]. Ne rien ajouter d’autre qui associe Gaëtan à la cravate avant l’enveloppe 6 |

Vérifications sans fuite : « Enzo » n’apparaît dans aucun contenu de départ. « 212 » et « Foch » ne sortent que par la recherche Mapz (`world.ts:316`). Le fil `w-gaetan` est vide avant l’enveloppe 6, ce qui respecte « Gaëtan, pour la première fois » [Document]. Julie n’apparaît dans aucune des images de départ que j’ai ouvertes (`selfie-tablier`, `mamie`, `flyer`, `buffet`, `depart`, `dance-3`, `biscotte-1`), et la photo du mariage n’est livrée qu’à l’enveloppe 6 (`events.ts:97`). Les autres images de départ restent à contrôler sous cet angle. Le seul « Julie » de départ est celui du message de 19:20 et le « Julie M. » du flyer (`media/out/flyer.webp`), comme le veut le document.

---

## 5. Trous : là où le téléphone ne raconte pas la vie de Max

| Appli | Ce qu’il y a [Jeu] | Ce qui manque pour y croire |
|---|---|---|
| Contacts | 11 fiches (`world.ts:21-33`) : aucun collègue (ni Kelly ni Steven), ni la mère de Jojo, ni la belle-famille, ni médecin traitant, garage, vétérinaire, ex, potes d’école | 30 à 40 fiches (bible §5), avec des noms tels que Max les a enregistrés |
| Messages et WhatsUp | 12 fils, dont l’historique remonte au plus au dimanche 22 novembre (`extra/messaging.ts`) | Des fils qui remontent jusqu’à 2024 : Camille (rencontre, emménagement, vacances), Jojo (quête de la « femme parfaite »), Maman (gratins, cierges), un groupe de la promo d’école, un groupe de famille, le groupe de foot que Max ne fréquente plus |
| Galerie | 7 photos ou vidéos personnelles (`content.ts:444-469`), dont une seule de plus d’une semaine (Mamie, l’an dernier). Le mariage arrive à l’enveloppe 6 | 80 à 120 photos sur trois ans, des captures d’écran, des photos de papiers (devis, contrôle technique, ticket), des séries (vacances, emménagement, Biscotte) et des souvenirs automatiques (« Il y a 2 ans », « Bruges », « Biscotte au fil des jours ») |
| Agenda | 4 événements, du 26 novembre au 5 décembre 2026 (`extra/system.ts:107-115`) | Anniversaires récurrents, gardes de Camille (calendrier partagé), Jeudis Synergie refusés, vacances, contrôle technique, vaccins de Biscotte |
| Mails | 16 mails au départ, le plus vieux date du dimanche 22 novembre | Entretiens annuels, invitation officielle à la soirée, bail, contrôle technique, réservations de vacances, achats, relances de banque, avis d’imposition |
| Notes | 8 notes | Résolutions 2024 et 2025 (le gag « Rappeler Mamie Josette » qui revient chaque année), idées cadeaux, liste des cartes Pokémon, « Phrases de JB », « Mes 4 vérités » |
| Mapz | Pas de domicile (« Ajouter », `client/apps/mapz.tsx:165`), un seul trajet | Domicile, lieux fréquents, trajets de la veille (bureau → Jojo → Gaëtan → Colombière), recherche de l’adresse à 0:29 |
| Santé | La nuit seulement | Moyennes de la semaine (le gag des 42 pas), le pic de 23 000 pas, la caféine, un relevé de palpitations (l’origine de la rencontre avec Camille) |
| Instagrim | 1 publication sur `le_maxou` (`world.ts:300`) | 12 à 20 publications sur trois ans, dans la voix de Max |
| Dépenses | Aucune appli, aucune trace | Si un agent ajoute une banque : loyer, capsules, Wizh, Le Bon Recoin, garage, Bruges. Aucune dépense dans la nuit (bible §10) |

---

## 6. Propositions d’ajouts (sans dénaturer)

Tout ce qui suit est **[Ajout]** et détaillé dans la bible.

### 6.1 Détails de personnages
- **Max et Camille se sont rencontrés aux urgences**, la nuit du 18 au 19 mars 2022 : palpitations après 52 cafés. Camille était l’infirmière de nuit. Ils fêtent chaque année « l’anniversaire de la tachycardie ». Le lien entre le café [Document] et le métier de Camille [Document] fait de cette histoire un vrai souvenir, pas une décoration.
- **Brigitte est une ancienne dame de cantine** de l’école Jules-Ferry de Valmont, où Max et Jojo se sont connus en CP. C’est « la dame du gratin » que la boulangerie connaît déjà [Jeu]. Elle a élevé Max seule ; il porte son nom, comme Mamie Josette (« ma maman Josette », `extra/social.ts:98`).
- **Gaëtan, champion de modélisme** : 3e prix catégorie HO au salon de Valmont en 2025, circuit autour du sapin chez les Delattre. Un homme doux et heureux, jamais suspect.
- **La Clio** : serrure passager cassée depuis février 2024 (devis de 340 € jamais payé, défaillance mineure au contrôle technique), petite boule à facettes au rétroviseur (cadeau de Jojo pour les 32 ans de Max).
- **Les cartes Pokémon** du motif de licenciement [Document] deviennent une passion : un Dracaufeu acheté 180 € en 2024, revendu 60 € en 2025, « un investissement ».

### 6.2 Fausses pistes drôles
- **Note « Mes 4 vérités », créée à 0:22** : 1. Ta synergie. 2. La machine à café du 4e. 3. Les Jeudis Synergie. 4. Mes cartes Pokémon, je les ai payées. Elle accuse Max en phase 1 (préméditation !) et prouve à la fin qu’il « y allait pour lui parler » [Document, déposition].
- **Le club de bridge** : Brigitte a partagé en octobre un post du club de bridge de Valmont, présidé par Marie-Christine Vanderbeck [Document] : « La présidente a encore gagné. Elle a cassé une table. » Fausse piste veuve, phase 3.
- **Synergex** : note de service « Ne répondez pas aux journalistes » du 5 novembre, qui fait écho à l’article sur les comptes douteux [Jeu].
- **La messagerie de Martine**, mère de Jojo, pendant l’enveloppe 1 : « Max, Jordan est avec toi ? Il a pris la perruque de mon grenier. » Elle rend Jojo un peu louche, sans conséquence.

### 6.3 Running gags (liste complète dans la bible §9)
Le 47, les cierges de Maman qui se comptent, « Tu manges bien au moins ? », la résolution « Rappeler Mamie Josette » qui revient chaque 1er janvier, Biscotte qui « donne son avis » sur les pulls de Max, les vocaux de 4 minutes interrompus, la raclette du 31 décembre chez Martine où Max s’endort avant minuit, la pluie partout où le couple part en vacances, la serrure de la Clio.

### 6.4 Trous du document comblés sans le contredire
- **Gaëtan « attend Max dans la Clio »** (PRD §14.13) : la portière passager ne ferme plus à clé depuis 2024. Rien n’accuse Gaëtan, et le procès-verbal de contrôle technique l’atteste.
- **Chemise et cravate sur le selfie, t-shirt dans l’inventaire** : vers 23:30, Max tombe la chemise sur la piste et reste en t-shirt blanc ; à 23:42, sa cravate finit sur le front de Gaëtan [Document, vidéo Boney M]. La chemise est restée sur le dossier d’une chaise du château.
- **Le GPS connaît 1 h 05 mais s’arrête à 1 h 20** : la localisation se coupe à 1 % (mode économie), mais le capteur de mouvement continue à compter le temps « en voiture ». La fiche du trajet dit « Durée en voiture (capteur de mouvement) : 1 h 05 · Position perdue à 1:20 » et n’affiche jamais d’heure d’arrivée.
- **Comment Maman sait que Max « n’est pas rentré »** : vers 6:25, à la fin de sa garde, Camille, sans réponse depuis 2:14, appelle Brigitte. Brigitte enchaîne 14 appels entre 6:31 et 6:58.
- **Comment Kelly connaît l’adresse du PDG** : elle est à la compta et traite ses notes de frais.
- **Pourquoi le message de Dédé de 0:41 n’arrive qu’à l’enveloppe 5** : le groupe de la soirée était en sourdine et le téléphone à 1 % ne chargeait plus les médias. Kelly l’épingle au moment de l’enveloppe 5 (« 📌 Kelly a épinglé un message »).

---

## 7. Points à trancher par Rocma

1. « Les Synergiques » (PDF) ou « Les Synergies » (`story.json`, jeu) ; « Jeudis Synergie » ou « Synergy ».
2. Le post de Gérard à 8 h 12 [Document] : heure de livraison ou saut d’horloge.
3. « 42 pas hier » [Document] : « Jeudi : 42 pas », ou une moyenne.
4. `@labestia` : 212 abonnés comme dans le document, ou très peu comme aujourd’hui.
5. Les ajouts structurants de la bible : rencontre aux urgences, Brigitte ancienne dame de cantine, serrure de la Clio, note « Mes 4 vérités ».

## 8. Ordre de correction conseillé

1. P0 : I1 (Magnolias) et F1 (Santé).
2. P1 : I2 (Luca), I5 (2:14), I9 (heures futures), D9.
3. Étendre `parseAt` et `shotDate` aux dates absolues (bible §1.4), sinon aucun souvenir ne pourra être daté.
4. Ensuite seulement, remplir la mémoire du téléphone en suivant la bible (§5 à §8).
5. P2 et P3 en passant.
