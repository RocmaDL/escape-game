# Bible du téléphone de Max — L’Afterwork

Statut : canon commun, 1er déc. 2026 · À lire avant d’écrire le moindre message, photo, post, note ou mail.
Rapport d’audit associé : `docs/audit/06-histoire.md` (incohérences à corriger, avec fichier et ligne).

**Pour qui.** Les agents qui remplissent le téléphone (système iOS, communication, applis perso, réseaux sociaux et web, médias). Toutes les applis doivent raconter la même vie, aux mêmes dates et aux mêmes heures.

**Règle d’or.** Le document de conception prime (`Escape game – L'Afterwork (document de conception).pdf`, version du 29/11 à 13 h 35, et `escapp-editor/story/story.json`). Viennent ensuite les décisions de Rocma (PRD §7.2), puis ce qui est déjà dans le jeu, puis les ajouts de cette bible. Un ajout qui contredit le document est faux, même s’il est drôle.

**Légende.** **[Document]** dit par le document · **[Jeu]** déjà dans le code · **[Ajout]** inventé ici, modifiable par Rocma · **[À corriger]** présent dans le jeu mais contraire à cette bible (détail dans l’audit).

**Avant d’écrire :** lire §10 (INTERDITS), vérifier qu’un nom n’est pas déjà pris (§10.4), dater dans le temps de la fiction (§1).

---

## 1. Le temps du jeu

### 1.1 Date et heure [Jeu]

- **La partie se joue le samedi 28 novembre 2026.** L’écran verrouillé affiche « samedi 28 novembre » (`client/screens/lock.tsx:160`) et l’agenda considère ce jour comme aujourd’hui (`client/apps/calendrier.tsx:18`).
- **L’afterwork a eu lieu la veille, vendredi 27 novembre 2026**, de 20 h à la fin de la nuit. Dans les applis, c’est « Hier ».
- **L’horloge démarre à 7:02** au lancement de la partie, puis avance d’une minute par minute réelle (`server/engine.ts:53-58`). Une partie d’une heure finit donc vers 8:00.
- **Dimanche 29 novembre** : anniversaire de Mamie Josette [Document], tournoi de golf du commandant Morel [Document], visite du petit-fils de Gérard [Document].

### 1.2 La semaine de la partie

| Jour | Ce qui se passe | Source |
|---|---|---|
| Dim. 22 nov. | Mamie Josette reçoit sa tablette (cadeau de Brigitte) : premier SMS, premier mail, premier post | [Jeu] |
| Lun. 23 | Le badge de Max ne passe plus (Nadège, 8:55). Café du 4e en panne. Camille de nuit | [Jeu] ; planning [Ajout] |
| Mar. 24 | Max en retard (8:02). La chemise à paillettes de Jojo est au pressing. Le dentiste appelle deux fois | [Jeu] |
| Mer. 25 | Rappel du dentiste. Brigitte poste le gratin. Max ne dort pas : brouillon de démission à 2:04 | [Jeu] ; heure [Ajout] |
| Jeu. 26 | Dentiste à 14:30. Max réserve des lunettes disco chez Disco & Paillettes. Camille de nuit. Lampe Wizh : « jour 47 » | [Jeu] ; lunettes [Ajout] |
| Ven. 27 | Licenciement (18:47), afterwork, la nuit (§8). Camille de nuit | [Document] |
| **Sam. 28** | **7:02 : la partie.** Camille finit sa garde à 8 h, et reprend une garde de nuit à 20 h | [Document] ; [Ajout] |
| Dim. 29 | Mamie Josette, 92 ans, à 11:00 à Roubaix. Morel au golf. Le petit-fils de Gérard vient | [Document] ; [Jeu] |

### 1.3 Batterie, réseau, livraisons [Jeu]

- Batterie : **1 %** au lancement [Document], puis + 1 point toutes les 30 s grâce à la prise de la cellule (`client/game.tsx:217-220`).
- Un contenu livré pendant la partie avec `at: ""` prend l’heure de fiction du moment de la livraison (`server/projection.ts:54`). **Règle : rien de ce qui arrive pendant la partie ne porte d’heure fixe postérieure à 7:02.** Pour un commentaire, utiliser une durée relative (« à l’instant », « 2 min »).

### 1.4 Formats d’horodatage

| Ancienneté | Format de `at` | Exemple |
|---|---|---|
| Aujourd’hui | `H:MM` | `6:58` |
| Hier, vendredi 27 | `Hier H:MM` | `Hier 19:20` |
| Jeudi 26 | `Avant-hier` ou `Jeu. H:MM` | `Jeu. 7:30` |
| Du dimanche 22 au mercredi 25 | `Dim.` … `Mer.` + heure | `Lun. 21:10` |
| **Plus ancien** [Ajout] | **date ISO locale `AAAA-MM-JJ HH:MM`** | `2024-09-01 15:42` |

**Attention [À corriger] :** `parseAt` (`client/apps/messages.tsx:63-78`) et `shotDate` (`client/apps/galerie.tsx:22-34`) ne comprennent pas encore le format ISO. Sans cette extension, un souvenir de 2024 se range au 28 novembre 2026. L’agent qui ajoute les souvenirs étend d’abord ces deux fonctions. Les libellés affichés suivent l’usage iOS : « 14/03/2024 » dans les listes, « samedi 16 mars 2024 » dans les détails.

---

## 2. Max

### 2.1 Identité

| Champ | Valeur | Source |
|---|---|---|
| Nom | Maxime « Max » Duroc, 32 ans | [Document] |
| Naissance | lundi 14 mars 1994, à Roubaix (maternité) | [Document] (jour de la semaine calculé) |
| Code du téléphone | `140394` (JJMMAA) | [Jeu], décision de Rocma |
| Famille | Fils unique de Brigitte Duroc, qui l’a élevé seule ; il porte son nom, comme Mamie Josette, la mère de Brigitte. Il n’en parle jamais : c’est son seul sujet sans blague | « ma maman Josette » (`extra/social.ts:98`) [Jeu] ; le reste [Ajout] |
| Enfance | À Valmont-sur-Deûle depuis ses 5 ans. École Jules-Ferry, où il rencontre Jojo en CP (septembre 2000) et où Brigitte sert à la cantine | [Ajout] |
| Études | École de commerce, « Sup de Co Métropole » à Lille, promo 2017. Les meilleures années de sa vie, d’après lui | [Document] (nostalgie) ; école [Ajout] |
| Travail | « Chargé de synergie transverse junior » chez Synergex depuis le lundi 20 novembre 2017, sans promotion ni compréhension du poste. Licencié le 27 novembre 2026 à 18:47 | [Document] ; date d’entrée [Ajout], cohérente avec le souvenir Facebouc « il y a 9 ans » [Jeu] |
| Voiture | Renault Clio grise de 2011, achetée d’occasion en 2019, 187 000 km. Serrure de la portière passager cassée depuis février 2024. Petite boule à facettes au rétroviseur depuis mars 2026 | Clio [Document] ; le reste [Ajout] |
| Domicile | Résidence du Beffroi, bâtiment B, 3e étage, appartement 32, 27 rue des Tanneurs, Valmont-sur-Deûle. Avec Camille et Biscotte depuis le 1er septembre 2024 | [Ajout] (remplace « Les Magnolias », voir §10.4) |
| Couple | Avec Camille Delattre depuis la nuit du 18 au 19 mars 2022 | [Ajout] |

### 2.2 Personnalité

- En pleine crise de la trentaine. Il s’ennuie, déteste son poste, regrette ses années de fête [Document].
- Prend des résolutions et n’en tient aucune [Document]. Boit 47 cafés par jour [Document].
- Gentil, lâche devant les conflits, puis explose une fois par an. Le 27 novembre, c’était le jour [Ajout].
- Plus tendre qu’il ne le montre : il garde les messages vocaux de Mamie et les photos de Biscotte, qui le méprise [Ajout].
- Bon public pour Jojo, patient avec sa mère, sincèrement amoureux de Camille [Ajout].

### 2.3 Boulot [Document] et [Ajout]

- Open space du 4e étage de la Tour Synergie. Le café du 4e est en panne une semaine sur deux [Jeu].
- Son travail : transformer des slides en réunions, puis des réunions en slides. Une recherche « synergie transverse définition » [Document].
- Refuse chaque semaine les Jeudis Synergie (jeudi, 17 h : atelier briques, yoga de bureau, blind test corporate) [Document : motif du licenciement].
- Son N+1 : Jean-Baptiste « JB » Hautecœur, « Head of Transverse Synergy » [Ajout]. Les RH : Nadège [Jeu].
- Entretien annuel chaque janvier, avec le même objectif reconduit : « comprendre votre poste » [Ajout].
- Un gobelet en carton daté pour chaque anniversaire d’entreprise, empilés sur son bureau (6, 7, 8 ans) [Ajout].
- Les cartes Pokémon imprimées sur l’imprimante couleur de la direction [Document] : Max collectionne les cartes (§7, 2024 et 2025) [Ajout].

### 2.4 Semaine type [Ajout]

Réveil 7:40, « encore 5 min » jusqu’à 7:58. 18 min de Clio jusqu’à la Tour. Le self à 12:30 (« Le Self de la Tour » [Jeu]). Retour vers 18:30. Les soirs de garde de Camille : pâtes au beurre, série, Biscotte qui le fixe. Le dimanche, un déjeuner par mois chez Maman et un chez Mamie à Roubaix. Santé : 42 pas par jour en moyenne (le document dit « 42 pas hier » : lu ici comme une moyenne, voir l’audit D10).

### 2.5 Humour

Pince-sans-rire, phrases courtes, autodérision, parodie du jargon Synergex. Il répond à une catastrophe par une métaphore administrative (« Elle est en mode portes ouvertes. Comme Synergex. »). Ses répliques existantes [Jeu] donnent le ton : « Biscotte a vomi sur le canapé. Je crois que c’est un avis. » ; « Je synergise déjà dans l’ascenseur, Nadège. »

### 2.6 Façon d’écrire

| Avec | Registre | Exemples |
|---|---|---|
| Camille | Phrases complètes, ponctuées, tendresse en sous-texte, un seul ❤️ quand ça compte | « Meilleure décision médicale de ma vie. » |
| Jojo | Relâché, minuscules, « mdr », « jsp », « tkt », jamais « frérot » (c’est le mot de Jojo) | « mdr non » / « tkt jsuis là dans 10 min » |
| Maman | Patient, rassurant, « Oui maman », « Bisous » | « Je mange, promis. Des légumes. Enfin, des frites. » |
| Mamie Josette | Vouvoie la technique, tutoie Mamie, écrit lentement et sans abréviation | « Garde-moi le bout qui n’a pas brûlé. » [Jeu] |
| Collègues | Ironie corporate | « Bienvenue. La machine du 4e est en panne. C’est tout ce qu’il faut savoir. » |
| L’avocat | Max ne lui écrit pas de lui-même : ce sont les joueurs qui répondent | — |

- **Emojis** : ☕ (signature), 🙃, 🤙 avec Jojo, ❤️ seulement pour Camille. Jamais 🙏 : c’est celui de Maman.
- **Fautes** : presque aucune à jeun. Ivre (après 23 h), il oublie les apostrophes et la correction automatique s’en mêle : « jaime ce dj », « gaetan danse comme un pingouin magnifique ». [Ajout]
- **Gag de la correction automatique** [Ajout] : le téléphone remplace « synergie » par « énergie ». Max a renoncé à corriger.

### 2.7 Son téléphone

| Élément | Valeur | Source |
|---|---|---|
| Appareil | jPhone 12 reconditionné, rayé | [Jeu] `client/apps/reglages.tsx:70` |
| Nom | « jPhone de Max 🕺 » | [Jeu] |
| Opérateur | Orangina Mobile | [Jeu] |
| Compte | Nuage+, `max.duroc@gmaille.fr` | [Jeu] (`client/apps/gmaille.tsx:443`) |
| Numéro | 06 39 98 14 03 | [Jeu] (`client/apps/phone.tsx:29`) |
| Wi-Fi du domicile | Biscotte-5G | [Jeu] |
| Instagrim | `le_maxou`, 143 abonnés | [Jeu] |
| Facebouc | Max Duroc. « Chargé de synergie transverse junior chez Synergex (jusqu’à hier) · A étudié à Sup de Co Métropole · Habite à Valmont-sur-Deûle · Originaire de Roubaix » | nom [Jeu] ; fiche [Ajout] |
| LinkedOut | Profil vu 41 fois cette nuit, dont 38 fois par la DRH | [Jeu] |
| Stockage | 98 %, surtout des photos de Biscotte | [Jeu] |

### 2.8 Apparence (fiches de référence pour les médias)

Tirées des images déjà produites (`app/media/out/`) [Jeu] :
- **Max** : brun, cheveux courts en bataille, barbe de trois jours. À 20:05 : chemise blanche et cravate rouge (`selfie-tablier.webp`). Vers 23:30, il tombe la chemise ; après 23:42 : t-shirt blanc, sans cravate (`dance-3.webp`, `depart.webp`).
- **Jojo** pendant la soirée : perruque rousse frisée (empruntée au grenier de Martine [Jeu]), lunettes en cœur roses, chemise à paillettes rose.
- **Gaëtan** : roux, cheveux courts, lunettes rondes, chemise vert d’eau et gilet beige, une tasse de tisane à la main.
- **Biscotte** : chatte rousse tigrée, yeux verts, paupières mi-closes de mépris (`biscotte-1.webp`).
- **Mamie Josette** : cheveux blancs frisés, lunettes, gilet violet (`mamie.webp`).
- **Julie** : n’apparaît qu’à l’enveloppe 6 (§10).

---

## 3. Géographie

Valmont-sur-Deûle : ville fictive du Nord, près de Lille, 280 jours de pluie par an [Document].

| Lieu | Adresse | Qui, quoi | Source |
|---|---|---|---|
| Tour Synergie (Synergex) | Parvis de la Synergie | Le bureau de Max, 4e étage. 400 salariés | [Document] ; adresse [Jeu] |
| Domaine de la Colombière | Route de la Colombière, ouest de la ville | Château loué pour la soirée | [Document] ; adresse [Jeu] |
| Maison du PDG | 15 allée des Magnolias, nord-est, quartier de villas | Portail doré, allée en pente, nains en marbre. **Max n’y était jamais allé avant la nuit** | [Document] |
| Maison de Gérard | 14 allée des Magnolias, en face | DingDong Cam | [Document] |
| Burger Titan | 212 boulevard Foch | Statue de 6 m, radar de feu rouge, ouvert jusqu’à 4 h | [Document] ; horaires [Jeu] |
| CHU de Valmont, urgences | Avenue Pasteur | Camille y travaille | [Document] ; adresse [Jeu] |
| Commissariat central | 1 place de la République | Cellule de Max, machine à café en panne depuis 2019 | [Document] ; adresse [Jeu] |
| La Famiglia Corleoni | 8 rue des Oliviers | Traiteur « depuis 1987 » | [Document] ; adresse [Jeu] |
| Golf de Valmont | Chemin des Greens | Bar du club : le PDG et sa femme, de 22 h 20 à 1 h | [Document] ; adresse [Jeu] |
| Chicha Royale | 3 rue du Commerce | Bar d’Enzo, « fermé définitivement » | [Document] ; [Jeu] |
| **Domicile de Max et Camille** | Résidence du Beffroi, bât. B, apt 32, 27 rue des Tanneurs. Épicerie « Proxi » au rez-de-chaussée | 18 min de la Tour en Clio | [Ajout] |
| Ancien studio de Max | 18 rue de Lille (jusqu’au 31 août 2024) | — | [Ajout] |
| Brigitte | 18 rue du Marché, 2e étage, avec balcon (celui de Jean-Pierre le pigeon). À 50 m de la boulangerie Au Levain | 6 min du domicile de Max | [Ajout] ; boulangerie et pigeon [Jeu] |
| Martine et Jojo | 31 rue Jean-Jaurès, maison avec garage (fêtes de la musique, LAN, réveillons) | 9 min | [Ajout] |
| Gaëtan et Julie | 9 impasse des Mésanges, lotissement du Clos des Mésanges, Valmont-Ouest, à 4 min de la Colombière et à 13 km de l’allée des Magnolias | D’où « Emmène Gaëtan » : il est sur la route | [Ajout] ; 13 km [Document] |
| Mamie Josette | Roubaix, quartier de l’Épeule, téléphone fixe | 25 min de Valmont | [Ajout] |
| Parents de Camille | Danièle et Francis Delattre, Marcq-en-Barœul | 20 min | [Ajout] |
| Du quotidien | Garage Deûle Auto (zone artisanale nord), Hyper Nordis (supermarché), Friterie Chez Momo, Clinique des 4 pattes (18 rue Pasteur [Jeu]), Dr El Yazidi (rue Pasteur [Jeu]), Le P’tit Beffroi (restaurant) | — | [Ajout] sauf mention |

Trajet habituel de la Colombière à l’allée des Magnolias : 25 min [Document]. **Le tracé de Max dans la nuit ne passe jamais par le boulevard Foch** : Max a perdu le SUV à 0:45, avant le feu rouge de 0:52 [Document].

---

## 4. Les personnages du document

Numéros : plage 06 39 98 XX XX pour les mobiles et 03 53 01 XX XX pour les fixes, déjà utilisées par le jeu et présentées comme réservées à la fiction (`client/apps/phone.tsx:15`). Ne jamais sortir de ces plages.

### 4.1 Ceux qui sont dans les contacts de Max

| Nom affiché | Qui | Lien | Numéro | Ville | Ton d’écriture |
|---|---|---|---|---|---|
| **❤️ Camille** | Camille Delattre, 31 ans, née le 21 mai 1995 [Ajout] | Sa copine depuis mars 2022, ils vivent ensemble depuis sept. 2024 | 06 39 98 31 22 [Jeu] | Valmont | Tendre, cash, humour d’urgentiste. Vocaux de 4 minutes [Document], toujours interrompus. « stp », « 😘 ». Anecdotes de patients sans nom (télécommande avalée…) |
| **Jojo le Boss** | Jordan « Jojo » Vasseur, 32 ans, né le 7 juillet 1994 [Ajout] | Ami d’enfance depuis le CP | 06 39 98 14 07 [Jeu] | Valmont, chez sa mère Martine | « frérot », « frangin », majuscules d’enthousiasme, 😍🕺, fautes (« jsui », « ctait »). Parle de la « femme parfaite » [Document] |
| **Maman 🙏** | Brigitte Duroc, 61 ans, née le 2 août 1965 [Ajout] | Sa mère. Ancienne dame de cantine à Jules-Ferry, retraitée [Ajout], « la dame du gratin » [Jeu] | 06 39 98 52 61 [Jeu] | Valmont | « Mon loulou » [Document], 🙏😱 partout [Document], transfère tout [Document], « Tu manges bien au moins ? » [Document], pas de ponctuation sauf « !!! » |
| **Mamie Josette** | Josette Duroc, née le 29 novembre 1934, 92 ans dimanche (« 91 ans » sur la photo de 2025 [Jeu] ; date [Ajout]) | Sa grand-mère, la mère de Brigitte | fixe 03 53 01 19 40 [Jeu] | Roubaix | Depuis le 22 nov. : MAJUSCULES sur la tablette, phrases formelles, « Bisous. Mamie. ». Appelle Max « Maxime ». Le cake penche [Jeu] |
| **Gaëtan** | Gaëtan Delattre, 35 ans, né le 2 février 1991 [Ajout] | Frère de Camille | 06 39 98 87 35 [Jeu] | Valmont-Ouest | **Ne lui a jamais écrit directement avant l’enveloppe 6** [Document : « pour la première fois »]. Dans le groupe de famille : poli, phrases complètes, photos de trains, « Bonne nuit à tous 🍵 » |
| **Maître Lacombe-Fontaine** | Hubert Lacombe-Fontaine, 64 ans | Avocat commis d’office. « Numéro inconnu » jusqu’au déverrouillage | 06 39 98 00 64 [Jeu] | Valmont | XIXe siècle, « Veuillez agréer… » même par SMS, son chat Montesquieu [Document] |
| **Kelly Compta 😂** [Ajout] | Kelly, de la compta [Document] | Collègue depuis 2021 | 06 39 98 27 71 | Valmont | « 😂😂 » partout [Document], minuscules, potins. Traite les notes de frais du PDG : c’est comme ça qu’elle connaît son adresse [Ajout] |
| **Steven (stagiaire)** [Ajout] | Steven, le stagiaire [Document], arrivé le 7 sept. 2026 | Collègue | 06 39 98 90 02 | Valmont | Jargon LinkedOut, « 🚀 », hashtags, « Agree ? ». Filme tout « pour le LinkedIn » [Document] |

### 4.2 Ceux que Max ne connaît pas (ou pas assez pour les enregistrer)

| Personnage | Comment il apparaît dans le téléphone | Ce qui est permis avant leur enveloppe |
|---|---|---|
| Philippe-Henri Vanderbeck, 61 ans, PDG [Document] | Signature de la lettre, newsletters, Facebouc et Instagrim de Synergex, photo de golf avec Morel | Tout ce qui le montre en patron et en golfeur. Sa phrase fétiche : « On n’est pas là pour être bien, on est là pour être mieux » [Document] |
| Marie-Christine Vanderbeck, 58 ans [Document] | Témoignage (env. 1), story de 21:31 (env. 3), article de 1989 (env. 3), club de bridge | Son nom et la présidence du club de bridge. Fausse piste [Ajout] : le post du club partagé par Brigitte (§7, oct. 2026) |
| Enzo Vanderbeck, 24 ans [Document] | Compte `enzo.vanderbeck`, seulement après la vidéo [Jeu] | **Rien avant la vidéo** : ni prénom, ni « fils du PDG » |
| Julie Delattre, née Marchal, 33 ans [Document] | Le « Julie est en soirée » de 19:20 et le « Julie M. » du flyer, rien d’autre avant l’enveloppe 6 | Voir §10. Pas de contact « Julie » dans le répertoire de Max |
| André « Dédé » Lefebvre, 67 ans [Document] | Membre du groupe « Synergie Disco Night 🕺 », affiché « Dédé » | Deux messages anodins à 16:40 [Jeu]. Jamais « Monsieur Enzo » avant l’enveloppe 5 |
| Don Totò et Luca « Lasagne » Corleoni [Document] | Pages et posts de la Famiglia, photo avec Enzo (env. 4), le « Luca » du message de Kelly | « Luca » ne désigne personne d’autre (§10.4) |
| Bruno « La Montagne » Esposito [Document] | Photo floue de 23:04, voix grave et barbe dans les répliques de Jojo | Le surnom « La Montagne » attend l’épilogue (« La Montagne qui danse ») |
| Commandant Patrick Morel [Document] | Photo de golf, PV signés « Cdt P. Morel » [Jeu] | Tout, c’est la fausse piste du document |
| Gérard Lemoine, 74 ans, né en décembre 1951 [Ajout, d’après « gerard1951 »] | Post « Voisins vigilants » (env. 3), groupe des Magnolias en suggestion | Voir §6.2 |
| Nadine Pelletier, journaliste de La Voix de Valmont [Jeu] | Signe les faits divers | — |

### 4.3 Le planning de Camille [Ajout, corrige `extra/messaging.ts:158`]

Gardes de nuit de 20 h à 8 h. Semaine de la partie : lundi 23, jeudi 26, vendredi 27, samedi 28. Elle a admis Enzo à 1:21 sans savoir qui il était [Document]. Pauses vers 21:15 et 2:10. Biscotte mange à 19 h, pas à 19 h 05 [Jeu].

### 4.4 Biscotte [Jeu] et [Ajout]

Chatte rousse tigrée, adoptée par Camille au refuge de Valmont en septembre 2021, avant Max. Méprise Max depuis le premier jour. « Donne son avis » en vomissant sur ses affaires (le premier, le 14 sept. 2024). Compte Instagrim `biscotte.lechat`, « géré par mon humaine » [Jeu].

---

## 5. Contacts secondaires

Noms affichés tels que Max les a enregistrés. **[Jeu]** = existe déjà, éventuellement à renommer.

| Nom affiché | Qui | Lien | Numéro | Ville | Ton, usage |
|---|---|---|---|---|---|
| Martine (maman de Jojo) 🏠 | Martine Vasseur, 60 ans | La deuxième mère de Max | 06 39 98 19 66 | Valmont | Appelle son fils « Jordan », « Bises », s’inquiète par SMS. Réveillons raclette |
| Danièle 🌷 | Danièle Delattre, mère de Camille et de Gaëtan | Belle-mère officieuse | 06 39 98 73 40 | Marcq-en-Barœul | Chaleureuse, « Bonjour Max » au début, cœurs ensuite |
| Francis Delattre | Père de Camille et de Gaëtan | — | 06 39 98 73 41 | Marcq-en-Barœul | Répond « Ok. » ou transfère la météo |
| Tonton Fred | Frédéric Duroc, frère de Brigitte | Oncle | 06 39 98 58 12 | Roubaix | Vend des vérandas, appelle Max « le cadre », blagues de repas de famille |
| JB (N+1) 📈 | Jean-Baptiste Hautecœur | Son chef | 06 39 98 44 58 | Lille | « On se fait un quick call », « C’est un sujet », « ASAP » |
| Nadège · RH [Jeu] | Nadège | RH de Synergex | 06 39 98 66 13 | Valmont | Sèche, passive-agressive [Jeu] |
| Synergex – Standard [Jeu] | Standard automatique | — | 03 53 01 47 47 | — | « Pour être mieux, tapez 1 » [Jeu] |
| Rachid ex-Synergex 🌱 | Rachid Benali, parti le 29 nov. 2024 | Ancien voisin de bureau | 06 39 98 61 17 | Bondues | Maraîcher bio, heureux, envoie des photos de poireaux |
| Seb Five ⚽ | Sébastien Caron | Organise le foot à cinq du jeudi | 06 39 98 91 19 | Valmont | « Max t’es chaud jeudi ? » chaque semaine depuis 2023, sans réponse |
| Baptiste Promo 🍻 | Baptiste Lemaire | Ami d’école de commerce, papa de jumeaux | 06 39 98 35 17 | Lille | Photos de bébés, « On se fait une bière ? (en 2029) » |
| Hugo Dubaï 🌴 | Hugo Delcourt | Ami d’école, « dans la crypto » | 06 39 98 42 42 | Dubaï | Vocaux sur un rooftop, conseils d’investissement douteux |
| ⚠️ NE PAS RÉPONDRE | Laura Mercier, ex d’école de commerce (2014-2016) | Ex | 06 39 98 69 96 | Lille | « Bonne année toi 🙂 » chaque 1er janvier vers 1 h. Max ne répond jamais. Camille est au courant et en rit |
| Inès (collègue de Camille) | Inès Haddad, infirmière | Le numéro « au cas où Camille ne répond pas » | 06 39 98 24 07 | Valmont | Brève, pro |
| Mme Khelifi (3e) [Jeu, à déplacer] | Voisine de palier | Groupe de l’immeuble | 06 39 98 63 30 | Résidence du Beffroi | « Je note, je date, je soupire » [Jeu] |
| Yannick · Proxi d’en bas [Jeu, à renommer : c’était « Luca · épicerie »] | Épicier du rez-de-chaussée | Garde les plats de Brigitte | 06 39 98 20 20 [Jeu] | Résidence du Beffroi | Vouvoie Max, pince-sans-rire [Jeu] |
| Gardien Beffroi (M. Ferreira) [remplace « Syndic Les Magnolias »] | Gardien | — | 06 39 98 38 05 | Résidence du Beffroi | Mails collectifs sur les odeurs du hall et l’ascenseur [Jeu] |
| Agence Deûle Immo | Gestion du bail | Loyer de 980 € charges comprises, prélevé le 5 | 03 53 01 65 30 | Valmont | Mails froids |
| Dr El Yazidi [Jeu] | Dentiste | — | 03 53 01 32 10 | rue Pasteur | Rappels de rendez-vous [Jeu] |
| Dr Vandamme | Médecin traitant | Le seul à qui Max avoue 47 cafés | 03 53 01 27 15 | place du Marché | Ordonnances, « Moins de café » |
| Véto Biscotte | Clinique des 4 pattes [Jeu] | Vaccins de Biscotte (chaque octobre) | 03 53 01 44 44 | 18 rue Pasteur | Rappels de vaccin |
| Garage Deûle Auto (Sébastien) | Garagiste | Devis de serrure jamais payé | 03 53 01 56 20 | zone nord | « Votre devis est toujours valable. Comme votre serrure : non. » |
| Pharmacie du Beffroi | Pharmacie | — | 03 53 01 36 36 | rue des Tanneurs | Ordonnance prête |
| Friterie Chez Momo | Friterie | Les soirs de garde de Camille | 03 53 01 59 59 | Valmont | — |
| Kev Barbier ✂️ | Barbier | — | 06 39 98 77 10 | Valmont | « Créneau samedi 10 h ? » |
| Taxi Valmont | Taxis | Jamais appelé : Max a la Clio | 03 53 01 70 70 | — | — |
| Plombier Kowalski | Plombier | Fuite de mars 2025 | 06 39 98 51 51 | Valmont | — |

Avec les 8 contacts de §4.1, le répertoire compte **34 fiches**.

---

## 6. Groupes, fils et comptes

### 6.1 WhatsUp et Messages

| Fil | Appli | Membres | Contenu | Source |
|---|---|---|---|---|
| ❤️ Camille | WhatsUp | — | Toute l’histoire du couple depuis mars 2022 | [Jeu] ; historique [Ajout] |
| Jojo le Boss | WhatsUp | — | Vingt-six ans d’amitié, la quête de la femme parfaite, Bruno | [Jeu] ; historique [Ajout] |
| Maman 🙏 | Messages (SMS) | — | Gratins, cierges, chaînes, « Tu manges bien au moins ? » | [Jeu] |
| Mamie Josette | Messages | — | Depuis le 22 nov. 2026 seulement (la tablette) | [Jeu] |
| Maître Lacombe-Fontaine | Messages | — | Depuis 7:02 | [Jeu] |
| Gaëtan | WhatsUp | — | **Vide jusqu’à l’enveloppe 6** | [Document] |
| Synergie Disco Night 🕺 | WhatsUp | Kelly (admin) et 86 invités, dont Steven et Dédé | Créé le 12 nov. 2026 par Kelly. Flyer, vidéo du micro, Dédé à 0:41 | [Document] ; [Jeu] |
| Les Synergiques 🔥 | WhatsUp | Kelly, Steven, Max | Créé par Kelly le 7 sept. 2026 | nom [Document, PDF] ; tranché le 2 déc. 2026 : « Les Synergiques » partout, et « Jeudis Synergie » dans la lettre |
| Famille Delattre 🌷 [Ajout] | WhatsUp | Danièle (admin), Francis, Camille, Gaëtan, Max. **Pas Julie** | Fêtes, photos de trains, météo de Francis | [Ajout] |
| Famille Duroc 🙏 [Ajout] | WhatsUp | Brigitte (admin), Tonton Fred, Max ; Mamie Josette depuis le 22 nov. | Chaînes, prières, photos de gratin | [Ajout] |
| Promo 2017 🍻 Les Légendes [Ajout] | WhatsUp | Baptiste, Hugo, Clémence, Max et 9 autres | Bébés, mariages, Dubaï, nostalgie de Max | [Ajout] |
| Five du jeudi ⚽ [Ajout] | WhatsUp | Seb et 11 autres | Max ne vient plus depuis 2023, on le garde « par respect » | [Ajout] |
| Résidence du Beffroi – Bât. B [Jeu, à renommer : « Immeuble Les Magnolias »] | WhatsUp | Mme Khelifi, Yannick, M. Vercruysse, Max | Local vélos, ascenseur, avis de Biscotte | [Jeu] |
| Nadège · RH | WhatsUp | — | Le badge | [Jeu] |
| LASAGNES-PROMO | Messages | — | Spam | [Jeu] |

### 6.2 Les deux vies du nom « Magnolias »

« Magnolias » désigne **uniquement** l’allée du PDG et ses riverains. Le groupe Facebouc « Voisins Vigilants – Les Magnolias » (Gérard admin, Monique R., Paulette V., Jean-Marc D.) est un **groupe public**. Max n’en est pas membre : ses posts apparaissent ce matin comme suggestion, avec la mention « Parce que vous étiez près de l’allée des Magnolias cette nuit ». Paulette V. est la « Mamie Paulette » du Wi-Fi [Document] : même personne.

### 6.3 Facebouc, Instagrim, autres comptes

- **Facebouc de Max** : il ne publie presque rien (dernier post en 2023). Brigitte l’identifie partout [Jeu]. Souvenir « Il y a 9 ans, vous rejoigniez Synergex » [Jeu].
- **Instagrim `le_maxou`** : une quinzaine de publications sur trois ans (§7), légendes sèches et drôles. La dernière : « Le chat de ma copine me méprise », il y a 2 semaines [Jeu].
- **Kelly** : `kelly.compta`, stories en rafale, la « Djerba 23 » à la une [Jeu].
- **Steven** : `steven.stagiaire`, posts LinkedOut recyclés [Jeu].
- **Jojo** : `jojo_h4ck` [Jeu].
- **Gaëtan** n’a pas Instagrim. Il est sur un forum de modélisme, « HO-Passion Nord », sous le pseudo `Tisane_Express` [Ajout].

### 6.4 Marques parodiques

Déjà dans le jeu [Jeu] : jPhone, Nuage+, Orangina Mobile, WhatsUp, Gmaille, Instagrim, Facebouc, Mapz, Cherchetout (moteur), LinkedOut, Wizh, Mousse & Moi (capsules), Disco & Paillettes, Mutuelle Nord-Sourire, Valmont Mobilité, Santé Magazine Plus, Tuto Senior, Chats Qui Jugent, Valmont Memes.
Du document [Document] : Synergex, La Voix de Valmont, La Famiglia Corleoni, Burger Titan, DingDong Cam, Marzetti Bestia GT, Chicha Royale, Mutuelle des Flandres.
À utiliser si une nouvelle appli le demande [Ajout] : **Le Bon Recoin** (petites annonces), **Crédit Nordique** (banque, expéditeur SMS « CREDITNORD »), **Hyper Nordis** (supermarché), **Ubair Eats** (livraison de repas), **Spotifaille** (musique), **Doctoliste** (rendez-vous médicaux).
Pas d’autre marque réelle dans les messages (règle du design système §8). Les noms de lieux réels (Roubaix, Lille, Bruges, Biarritz) sont permis.

---

## 7. Chronologie des souvenirs (nov. 2023 → 26 nov. 2026)

Tous les événements sont **[Ajout]**, sauf mention. Pour chacun : les traces à fabriquer. Les photos portent l’identifiant `mem-<slug>`.

**Consignes pour les photos.** Rendu de photo de téléphone (jPhone 12, grand-angle, un peu de bruit la nuit, cadrage imparfait). Pas de gros plan de visage : des personnes de dos, de profil lointain, en contre-jour, des mains, des pieds, des objets, des plats, des paysages, des documents, des captures d’écran. Si le chantier médias garde le style illustré des images existantes, la composition reste la même. **Julie n’apparaît sur aucune photo de cette chronologie** (§10).

Abréviations : **Ph** photos · **Msg** messages · **No** notes · **Ag** agenda · **Ma** mails · **Tr** trajets (Mapz) · **Dé** dépenses · **Po** posts.

### 2023

**1. Lun. 20 nov. 2023 — Six ans chez Synergex**
- Ph `mem-gobelet-6ans` : gobelet en carton sur un bureau gris d’open space, « 6 ANS ☕ » écrit au feutre noir, badge Synergex posé à côté, néons au plafond, écran en veille flou au fond.
- Ma : RH automatique, « Joyeux anniversaire d’entreprise, Maxime ! 6 ans de synergie 🎉 ».
- Msg : Kelly, « 6 ans et toujours junior 😂😂 ».

**2. Mer. 29 nov. 2023 — Les 89 ans de Mamie Josette, à Roubaix**
- Ph `mem-mamie89-cake` : cake marbré qui penche nettement à gauche sur une assiette à fleurs, toile cirée jaune, bougies chiffres « 8 » et « 9 », lumière d’une suspension en opaline.
- Msg : Maman, « Merci d’être venu mon loulou 🙏 Mamie dit que tu as maigri. C’est vrai ? 😱 ».
- Tr : Valmont → Roubaix, 25 min, 19:10.

**3. Dim. 24 déc. 2023 — Noël chez Maman, avec Mamie et Camille**
- Ph `mem-noel23-gratin` : plat à gratin géant vu du dessus, croûte dorée, une cuillère de service plantée debout au milieu, nappe rouge à motifs de houx.
- Ph `mem-noel23-pull` : pull de Noël vert avec un renne au nez lumineux, plié sur une chaise, une étiquette « Pour mon loulou » épinglée dessus.
- Msg : Maman, 23:58, « Tu as oublié le pull 🙏 Je te le garde ».

**4. Dim. 31 déc. 2023 — Réveillon raclette chez Martine (1re édition)**
- Ph (reçues de Jojo sur WhatsUp, **pas** dans l’album partagé, vide jusqu’à l’enveloppe 4 [Document]) `mem-raclette-martine` : appareil à raclette à huit poêlons vu du dessus, fromage qui coule, charcuterie, nappe à carreaux rouges. `mem-max-dort-reveillon` : deux pieds en chaussettes dépassent d’un plaid sur un canapé à fleurs, un chapeau pointu en carton posé sur les orteils, télé floue au fond.
- Msg : Jojo, 0:02, « frérot t’as dormi pendant le décompte 😂 2024 commence sans toi ». « ⚠️ NE PAS RÉPONDRE », 0:47, « Bonne année toi 🙂 » (pas de réponse).
- Po : Facebouc, dernier post de Max : « Bonne année. Je dormais. » (12 j’aime, dont 11 de Maman).

### 2024

**5. Lun. 1er janv. 2024 — Résolutions 2024**
- No : « Résolutions 2024 : 1. 30 cafés max. 2. Comprendre mon poste. 3. Rappeler Mamie Josette. »

**6. Jeu. 18 janv. 2024 — Entretien annuel**
- Ma : RH, « Compte rendu de votre entretien annuel. Objectif 2024 : comprendre votre poste (reconduit). Point d’attention : participation aux Jeudis Synergie (0 sur 48). »
- No : « Phrases de JB » (mise à jour pendant trois ans) : « On va pas se mentir, on va s’aligner. » « C’est un sujet. » « Prends de la hauteur, mais pas trop. » « On n’est pas là pour être bien. »
- Ag : « Jeudi Synergie », chaque jeudi à 17:00, invitation récurrente, statut « Refusé ».

**7. Sam. 10 févr. 2024 — La serrure passager de la Clio casse (gel)**
- Ph `mem-clio-serrure` : poignée de portière passager d’une Clio grise couverte de givre, un morceau de scotch argenté en travers, parking de supermarché au fond.
- Ph `mem-devis-garage` : devis papier « Garage Deûle Auto — remplacement barillet et poignée AVD : 340,00 € TTC » posé sur le tableau de bord, un gobelet de café à côté.
- No : « Clio : la porte passager ne ferme plus à clé. 340 €. Plus tard. Qui volerait une Clio de 2011 ? »
- Msg : Camille, « Tu as fait réparer la porte ? » ; Max, « Elle est en mode portes ouvertes. Comme Synergex. »
- *C’est la porte par laquelle Gaëtan s’installe dans la Clio à 1:37 [Document]. Ne jamais faire le lien dans le téléphone.*

**8. Mer. 14 févr. 2024 — Saint-Valentin à la cafétéria du CHU, à 3 h**
- Ph `mem-valentin24-cafet` : deux plateaux orange sur une table en formica, deux gobelets de distributeur, un cœur tracé au ketchup sur une barquette de frites, néons blafards, horloge murale à 3:05.
- Msg : Camille, 2:31, « Pause à 3 h. Cafèt. Tu viens ? (C’est romantique, il y a des néons) ».
- Tr : 18 rue de Lille → CHU, 2:41.

**9. Jeu. 14 mars 2024 — 30 ans de Max ; surprise de Jojo le samedi 16**
- Ph `mem-30ans-gateau` : gâteau en forme de gobelet de café géant, bougies « 3 » et « 0 », contre-jour d’une fenêtre, mains floues qui applaudissent.
- Ph `mem-30ans-laser` : gilets de laser game lumineux suspendus dans un vestiaire, fumée violette, deux silhouettes de dos.
- Msg : Maman, 0:00, « Joyeux anniversaire mon loulou 🎂🙏 30 ans !!! Tu manges bien ? ». Camille, « 30 ans. Ta Clio en a 13 et elle a l’air plus fatiguée que toi. De peu. »
- Cadeau de Camille : un mug isotherme d’un litre « pour limiter les allers-retours ».
- Dé : 22 €, part de Max au laser game (Jojo a payé le reste).

**10. Lun. 18 mars 2024 — Deux ans de « l’anniversaire de la tachycardie »**
- Ph `mem-ecg-frigo` : tracé d’électrocardiogramme imprimé, plié en accordéon, aimanté sur un frigo par un aimant en forme de tasse, un cœur dessiné au feutre rouge autour d’un pic.
- Msg : Camille, 7:40, « Joyeux anniversaire de ta tachycardie ❤️ 52 cafés, une nuit de mars, et me voilà coincée avec toi. » ; Max, « Meilleure décision médicale de ma vie. »
- *Origine [Ajout] : la nuit du 18 au 19 mars 2022, Max arrive aux urgences avec des palpitations après 52 cafés. Camille est l’infirmière de nuit. Elle lui dit « moins de café », il lui demande son numéro.*

**11. Sam. 6 avril 2024 — La carte du dragon holographique, 180 €**
- Ph `mem-carte-dragon` : carte à collectionner au dragon orange dans un étui rigide transparent, sous une lampe de bureau, reflet sur le plastique, deux doigts qui la tiennent par les bords.
- Ph `mem-capture-bonrecoin-achat` : capture d’écran Le Bon Recoin, annonce « Carte rare dragon holographique, état parfait, 180 € », bouton « Acheter » vert.
- Msg : Camille, « 180 € ??? » ; Max, « C’est un investissement. » ; Camille, « Dans quoi ? » ; Max, « Dans moi. »
- Dé : 180,00 € Le Bon Recoin.

**12. Jeu. 9 → dim. 12 mai 2024 — Pont de l’Ascension à Wimereux, sous la pluie**
- Ph `mem-wimereux-digue` : digue sous une pluie fine, mer gris acier, parapluie retourné par le vent au premier plan.
- Ph `mem-wimereux-gaufre` : gaufre au sucre glace dans une serviette en papier, sucre détrempé par les gouttes.
- Ph `mem-wimereux-fenetre` : fenêtre de gîte couverte de gouttes, deux tasses de café sur le rebord, mer floue derrière.
- Ma : réservation « Gîte Les Mouettes », 3 nuits, 285 €.
- Tr : Valmont → Wimereux, 1 h 35.
- Msg : Maman, « Ici il fait beau 🙏 » (chez Maman, il fait toujours beau).
- Po : Instagrim, « La Côte d’Opale. Opale comme : on ne voit rien. »

**13. Ven. 21 juin 2024 — Fête de la musique : Jojo DJ, « 100 % disco », dans le garage de Martine**
- Ph `mem-fdlm24-garage` : porte de garage relevée la nuit, guirlande lumineuse, platines sur un établi, petite boule à facettes pendue à une ampoule, silhouettes de dos sur le trottoir.
- Msg : Jojo, « Frérot ce soir garage de ma mère, 100 % disco, ma mère fait des crêpes 🕺 ».

**14. Dim. 7 juillet 2024 — Les 30 ans de Jojo : LAN chez Martine**
- Ph `mem-jojo30-lan` : quatre écrans allumés sur des tables pliantes dans un garage, câbles partout, canettes, une part de gâteau posée sur un clavier.
- Cadeau de Max : un tapis de souris géant floqué « Jojo_H4ck ».
- Msg : Jojo, « Merci frérot pour le tapis. Ma mère veut le mettre dans l’entrée. »

**15. Sam. 20 → sam. 27 juillet 2024 — Ardèche, camping et canoë chaviré**
- Ph `mem-ardeche-canoe` : canoë jaune retourné sur des galets, deux pagaies croisées, rivière vert émeraude.
- Ph `mem-ardeche-tente` : tente bleue sous des chênes verts en contre-jour, linge qui sèche sur une corde.
- Ph `mem-ardeche-arche` : grande arche de pierre au-dessus de la rivière, kayaks minuscules dessous.
- Ph `mem-ardeche-sac` : sac de congélation zippé contenant des clés de voiture et un portefeuille, posé sur un rocher mouillé.
- Ma : camping « Les Galets d’Or », 7 nuits, 312 €. Dé : location de canoë, 46 €.
- Tr : Valmont → Vallon-Pont-d’Arc, 8 h 40 en Clio.
- Msg : Maman, « Mettez de la crème 🙏 Il fait beau ? Ici oui. »
- Po : Instagrim, « Le canoë s’est retourné. Moi aussi, intérieurement. »

**16. Sam. 17 août 2024 — Barbecue chez Gaëtan, au Clos des Mésanges**
- Ph `mem-bbq-train` : petit train de jardin qui passe entre des pieds de tomates, saucisses floues sur un barbecue au fond.
- Ph `mem-bbq-tisane` : thermos à fleurs et tasse blanche « GAËTAN LA TISANE » sur une table de jardin en plastique, sous un parasol.
- Msg : Camille, « Merci d’avoir fait semblant de t’intéresser aux aiguillages ❤️ ».

**17. Sam. 31 août → dim. 1er sept. 2024 — Emménagement à la Résidence du Beffroi**
- Ph `mem-cartons-salon` : salon vide aux murs blancs, cartons empilés et étiquetés « CAFÉ — URGENT », « CAMILLE — FRAGILE », « MAX — DIVERS (??) ».
- Ph `mem-biscotte-carton` : chatte rousse tigrée assise dans un carton ouvert, regard noir vers l’objectif.
- Ph `mem-frigo-escalier` : frigo sanglé dans une cage d’escalier étroite, deux silhouettes de dos qui le portent, l’une en sweat à capuche, l’autre en chemise vert d’eau.
- Ph `mem-cles-beffroi` : deux clés sur un porte-clés en forme de tasse, posées sur un bail signé.
- Ma : Agence Deûle Immo, « Votre bail — Résidence du Beffroi, bât. B, apt 32 ». Loyer de 980 € charges comprises.
- Msg : Jojo, « Frérot j’ai plus de dos ». Camille, « Gaëtan a monté le frigo presque seul. Il dit que c’est la tisane. »
- No : « Wi-Fi du salon » (épinglée) [Jeu], créée ce jour-là.
- Dé : camionnette, 89 €. Tr : quatre allers-retours rue de Lille → rue des Tanneurs.
- Po : Instagrim (photo du carton), « Elle a choisi son carton. Nous, on dormira par terre. »

**18. Sam. 14 sept. 2024 — Le premier « avis » de Biscotte**
- Ph `mem-pull-avis` : pull gris roulé en boule sur le parquet, une tache au milieu, une queue rousse qui sort du cadre.
- Msg : Max, « Biscotte a vomi sur mon pull. » ; Camille, « C’est un avis. » (la formule reviendra [Jeu]).

**19. Jeu. 31 oct. 2024 — Halloween**
- Ph `mem-halloween-biscotte` : chatte rousse coiffée d’un petit bonnet citrouille, floue parce qu’elle s’enfuit.
- Ag : « Jeudi Synergie : Halloween — déguisement obligatoire », refusé.

**20. Mer. 20 nov. 2024 — Sept ans chez Synergex**
- Ph `mem-gobelet-7ans` : deux gobelets empilés, « 6 ANS » et « 7 ANS », sur le même bureau, une plante verte un peu jaune au fond.

**21. Ven. 29 nov. 2024 — Max rate les 90 ans de Mamie Josette**
- Ce soir-là : pot de départ de Rachid. Ph `mem-pot-rachid` : table de bureau couverte de gobelets et de chips, ballon « BON VENT » à moitié dégonflé.
- Ph reçue de Maman `mem-mamie90-chaise-vide` : salle des fêtes, nappes en papier, ballons « 90 », une chaise vide avec un carton « Maxime ».
- Msg : Maman, 20:14, « Tu as oublié les 90 ans de ta grand-mère 😱😱🙏 » ; 20:16, « Elle a demandé où tu étais. J’ai dit au travail. J’ai menti pour toi 🙏 ». Max, 23:48, « Je suis nul. Je l’appelle demain. »
- Téléphone : appel sortant à Mamie Josette (fixe), dim. 1er déc. 2024 à 11:02, durée 47 min.
- *C’est l’origine du « NE PAS OUBLIER CETTE ANNÉE » [Document].*

**22. Mer. 25 déc. 2024 — Noël chez les Delattre, à Marcq-en-Barœul**
- Ph `mem-noel24-train-sapin` : circuit de train miniature tout autour d’un sapin, vu d’en haut, une patte rousse qui entre dans le cadre pour attraper la locomotive.
- Ph `mem-noel24-cafetiere` : cafetière italienne à moitié déballée, étiquette « Pour Max, pour réduire — Danièle ».
- Msg (groupe Famille Delattre 🌷) : Danièle, « Joyeux Noël à tous mes enfants ❤️ et à Max » ; Gaëtan, « Merci pour la journée. La locomotive va bien. 🍵 ».

**23. Mar. 31 déc. 2024 — Réveillon raclette chez Martine (2e édition)**
- Ph `mem-raclette-2024` : même appareil, même nappe, une bouteille de crémant, un chapeau pointu posé sur une statuette de chat.
- Msg : Jojo, 0:01, « 2 ans de suite frérot. Tradition. » « ⚠️ NE PAS RÉPONDRE », 0:33, « Bonne année toi 🙂 ».

### 2025

**24. Mer. 1er janv. 2025 — Résolutions 2025**
- No : « Résolutions 2025 : 1. 40 cafés max. 2. Demander une augmentation (ou un titre). 3. Rappeler Mamie Josette. »

**25. Jeu. 16 janv. 2025 — Entretien annuel**
- Ma : RH, « Objectif 2025 : comprendre votre poste (reconduit). »
- No : « Phrases de JB » + « On a tous un rôle. Le tien, on le cherche. »

**26. Ven. 14 févr. 2025 — Saint-Valentin : Camille de garde, dîner avec Biscotte**
- Ph `mem-valentin25-biscotte` : table pour deux, deux assiettes de pâtes au beurre, une bougie, une chatte rousse de dos assise sur la chaise d’en face.
- Msg : Camille, 21:30, « Bon appétit à vous deux ❤️ Ne lui donne pas de pâtes. »
- Po : Instagrim, « Dîner aux chandelles. Elle n’a pas parlé. »

**27. Ven. 14 mars 2025 — 31 ans**
- Ph `mem-mug-47` : mug blanc gravé « N° 47 », fumant, sur un rebord de fenêtre sous la pluie.
- Cadeau de Camille : le mug. Téléphone : Mamie Josette appelle depuis son fixe (appel entrant, 4 min).

**28. Mar. 18 mars 2025 — Trois ans de « tachycardie »**
- Msg : Camille, « 3 ans ❤️ » + photo `mem-ecg-gateau` : petit gâteau au chocolat avec un tracé d’ECG dessiné au glaçage blanc.

**29. Sam. 12 avril 2025 — Mariage de Baptiste et Clémence (promo 2017), Camille de garde**
- Ph `mem-mariage-baptiste-carton` : carton de table « Max — Table n° 9 : Les Éternels Étudiants » contre un verre à pied.
- Ph `mem-mariage-baptiste-piste` : piste de danse sous une grange, guirlandes, silhouettes floues bras levés.
- Msg (groupe Promo 2017 🍻) : Hugo depuis Dubaï, « Envoyez une vidéo de Max qui danse ».

**30. Sam. 24 → dim. 25 mai 2025 — Les 30 ans de Camille (21 mai) : week-end à Bruges**
- Ph `mem-bruges-canal` : canal, façades à pignons, pluie fine, barque vide amarrée.
- Ph `mem-bruges-frites` : cornet de frites mayonnaise posé sur un muret de briques.
- Ph `mem-bruges-pralines` : boîte de pralines ouverte, deux cases vides.
- Ma : hôtel « Het Kleine Huis », 1 nuit, 189 €. Tr : Valmont → Bruges, 1 h 20 en Clio.
- Po : Instagrim, « Bruges. Il pleut, mais en néerlandais. »

**31. Sam. 7 juin 2025 — Revente du dragon holographique, 60 €**
- Ph `mem-capture-bonrecoin-vente` : capture d’écran de l’annonce « VENDU — 60 € », message de l’acheteur « Merci, je cherchais une bonne affaire ».
- Msg : Jojo, « Frérot t’as perdu 120 balles sur un dragon. » ; Max, « J’ai gagné une leçon. » ; Jojo, « Elle t’a coûté 120 balles. »
- No : « Cartes : ne plus acheter. (Sauf si.) »

**32. Lun. 7 juillet 2025 — 31 ans de Jojo, troisième rendez-vous raté de l’année**
- Msg : Jojo, « Elle m’a dit que j’étais trop gentil. C’est un compliment ? » puis « Frérot la femme parfaite existe. Je le sens. »

**33. Sam. 12 → sam. 19 juillet 2025 — Biarritz : six jours de pluie sur sept**
- Ph `mem-biarritz-pluie` : grande plage vide sous la pluie, rangée de planches de surf sous un auvent.
- Ph `mem-biarritz-soleil` : le seul jour de soleil, deux paires de pieds dans le sable, une crème solaire jamais ouverte.
- Ph `mem-biarritz-carte-postale` : carte postale « Biarritz sous le soleil » posée contre une vitre ruisselante.
- Ma : location d’appartement, 540 €. Tr : Valmont → Biarritz, 9 h 50, deux pauses.
- Msg : Maman, « Ici il fait beau 🙏 ».

**34. Sam. 23 août 2025 — La box de Martine**
- Msg : Jojo, « J’ai remis la box de ma mère. Mot de passe : martine1966. Les vieux mettent toujours leur prénom et leur année, frérot. TOUJOURS. »
- *Écho de « gerard1951 » [Document] : un trait de Jojo, pas un indice (ce mot de passe n’est jamais un code à taper).*

**35. Sam. 20 sept. 2025 — Salon du modélisme ferroviaire de Valmont : Gaëtan, 3e prix en catégorie HO**
- Ph `mem-salon-train-prix` : maquette d’une petite gare « VALMONT-SUR-DEÛLE 1958 » sous une vitrine, rosette « 3e PRIX — HO » posée sur le quai miniature, reflets de néons.
- Msg : Camille, « Il a pleuré de joie. En silence. Avec sa tisane. » ; Max, « Dis-lui qu’il méritait le 2e. »
- Groupe Famille Delattre : Gaëtan, « Merci à tous. Prochaine étape : le viaduc. 🍵 »
- Po : Instagrim, « Mon beau-frère a fait une gare. Moi, j’ai fait huit ans de synergie. »

**36. Sam. 18 oct. 2025 — Contrôle technique de la Clio**
- Ph `mem-pv-ct-clio` : procès-verbal de contrôle technique posé sur le siège passager, une ligne surlignée en jaune « Serrure porte AVD : ne se verrouille pas — défaillance mineure », kilométrage 187 412 km.
- Ma : centre de contrôle, « Votre véhicule est valide jusqu’au 17/10/2027 ». Dé : 79 €.

**37. Jeu. 20 nov. 2025 — Huit ans chez Synergex**
- Ph `mem-gobelet-8ans` : trois gobelets empilés « 6 », « 7 », « 8 », à côté d’un gobelet neuf imprimé « 47 » avec un ruban (cadeau de Kelly).

**38. Sam. 29 nov. 2025 — Les 91 ans de Mamie Josette : Max est là**
- Ph [Jeu] `ph-mamie` (« L’an dernier »).
- Ph `mem-cadre-numerique` : cadre photo numérique éteint sur un buffet en bois, posé sur un napperon, câble enroulé avec un élastique.
- Msg : Maman, « Elle est contente mon loulou 🙏 Elle demande comment on l’allume. »
- *C’est pour ça qu’en 2026 Max promet « rien d’électrique » [Jeu].*

**39. Mer. 24 déc. 2025 — Noël chez Maman**
- Ph `mem-noel25-pulls` : trois pulls de Noël pliés en pile sur un lit, du plus ancien au plus récent, le dernier avec un pingouin à pompon.

**40. Mer. 31 déc. 2025 — Réveillon raclette chez Martine (3e édition)**
- Msg : Jojo, 0:01, « 2026 = L’ANNÉE DE LA FEMME PARFAITE. Note-le frérot. » ; Max, 0:03, « Noté. »
- No : « Jojo : 2026 = femme parfaite. (Témoin : moi.) »
- « ⚠️ NE PAS RÉPONDRE », 1:12, « Bonne année toi 🙂 ».

### 2026

**41. Jeu. 1er janv. 2026 — Résolutions 2026** [Document] [Jeu] (`note-resolutions`).

**42. Ven. 9 janv. 2026 — Galette des rois chez Synergex : Max a la fève**
- Ph `mem-galette-couronne` : couronne en carton dorée posée sur un clavier, une fève en forme de petite tasse à côté de la souris.
- Msg : Kelly, « Le roi de la synergie 😂😂 ».

**43. Jeu. 22 janv. 2026 — Entretien annuel : « point de vigilance : café »**
- Ma : RH, « Point de vigilance : consommation de café (estimée à 47 gobelets par jour). Objectif : comprendre votre poste (reconduit). »
- *Il annonce le motif du licenciement [Document] sans rien révéler.*

**44. Sam. 14 févr. 2026 — Saint-Valentin au P’tit Beffroi**
- Ph `mem-valentin26-dessert` : fondant au chocolat en forme de cœur, deux cuillères, une bougie, nappe en papier.
- Dé : 74 €.

**45. Sam. 14 mars 2026 — 32 ans : la boule à facettes de la Clio**
- Ph `mem-boule-facettes-clio` : petite boule à facettes pendue au rétroviseur intérieur de la Clio, reflets sur le plafond, pare-brise mouillé, ticket de parking sur le tableau de bord.
- Msg : Maman, 0:00, « Joyeux anniversaire mon loulou 🎂🙏 32 ans !!! » ; Camille, « 32 ans. Je t’aime même avec ta Clio. » ; Jojo, « Ta Clio est enfin disco frérot ».
- Po : Instagrim, « Ma voiture a plus de vie sociale que moi. »

**46. Mer. 18 mars 2026 — Quatre ans de « tachycardie »**
- Msg : Camille, « 4 ans ❤️ Combien de cafés aujourd’hui ? » ; Max, « 47. Pour toi je descends à 46. »

**47. Dim. 5 avril 2026 — Pâques chez Maman : elle cache encore des œufs pour Max**
- Ph `mem-paques-oeufs` : œufs en chocolat cachés dans une jardinière de géraniums sur un balcon à rambarde blanche, immeuble en face.

**48. Sam. 23 → dim. 24 mai 2026 — Les 31 ans de Camille : la baie de Somme**
- Ph `mem-somme-phoques` : phoques minuscules sur un banc de sable au loin, ciel gris, herbes au premier plan.
- Ph `mem-somme-velos` : deux vélos de location appuyés contre une barrière en bois, un K-way plié dans le panier.
- Tr : Valmont → Saint-Valery-sur-Somme, 1 h 50.
- Po : Instagrim, « Des phoques. Ils nous ont regardés comme Biscotte. »

**49. Dim. 21 juin 2026 — Fête de la musique : Jojo passe le même tube disco onze fois**
- Ph `mem-fdlm26` : rue la nuit, guirlandes, une enceinte posée sur un rebord de fenêtre, un voisin en peignoir de dos.
- Msg : Jojo, « Onze fois frérot. Record. »

**50. Mar. 7 juillet 2026 — 32 ans de Jojo, septième rendez-vous raté de l’année**
- Msg : Jojo, « Elle m’a demandé si je vivais encore chez ma mère. J’ai dit non. Ma mère a crié « JORDAN À TABLE ». »

**51. Sam. 11 → sam. 18 juillet 2026 — Max sans vacances (« plan Synergie Estivale »), Camille chez son amie à Marseille**
- Ph `mem-ete-pq` : rouleau de papier toilette déchiqueté dans un couloir, traces de pattes.
- Ph `mem-ete-plateau-tele` : plateau-repas devant une télé, pâtes au beurre, la chatte installée à la place de Camille sur le canapé.
- Ma : Synergex, « Plan Synergie Estivale : vos congés sont reportés dans l’intérêt du collectif ».
- Msg : Camille (photo d’une calanque), « Il fait 34°. Ça va avec Biscotte ? » ; Max, « Elle a pris le pouvoir. »

**52. Sam. 5 sept. 2026 — Braderie de Lille avec Jojo**
- Ph `mem-braderie-moules` : montagne de coquilles de moules vides devant la vitrine d’un restaurant, foule floue.
- Ph `mem-vinyle-disco` : vinyle disco à pochette rouge tenu à bout de bras au-dessus d’un bac de brocante.
- Dé : 23 € (moules-frites), 5 € (le vinyle).
- *Max le passe en boucle tout l’automne : voilà pourquoi il connaît toutes les paroles à 23:40 [Document : vidéo Boney M.].*

**53. Lun. 7 sept. 2026 — Arrivée de Steven ; Kelly crée « Les Synergiques 🔥 »**
- Msg (groupe) : Kelly, « Bienvenue au stagiaire 😂😂 » ; Steven, « Ravi de rejoindre cette aventure humaine 🚀 #onboarding » ; Max, « Bienvenue. La machine du 4e est en panne. C’est tout ce qu’il faut savoir. »
- Ma : LinkedOut, « Steven vous invite à rejoindre son réseau ».

**54. Sam. 10 oct. 2026 — Commande Wizh : la lampe en forme de chat, 12,99 €**
- Ph `mem-capture-wizh` : capture d’écran d’une lampe en forme de chat, « Livraison estimée : 7 à 12 jours ».
- Ma : Wizh, confirmation de commande. Le mail « jour 47 » [Jeu] tombe le 26 nov.
- Msg : Max à Camille, « J’ai commandé une rivale à Biscotte. »

**55. Sam. 17 oct. 2026 — Le club de bridge (fausse piste veuve)**
- Po : Facebouc, Brigitte partage la page du Club de bridge de Valmont : « Notre présidente, Mme Vanderbeck, remporte encore le tournoi d’automne. La table n° 4 n’a pas survécu. » Brigitte commente : « Elle me fait peur cette dame 🙏 ». (Brigitte s’était inscrite au club en septembre. Elle a arrêté en octobre.)

**56. Jeu. 5 nov. 2026 — Note de service Synergex**
- Ma : Direction de la communication, « Suite à un article malveillant, merci de ne répondre à aucune sollicitation de la presse. Pour toute question : ne posez pas de question. » (Écho de l’article sur les comptes douteux [Jeu].)

**57. Jeu. 12 nov. 2026 — Invitation officielle à la Synergie Disco Night**
- Ma : Synergex Events, « Vendredi 27 novembre, 20 h, Domaine de la Colombière. Tenue disco exigée. Merci de confirmer votre présence (obligatoire). » Max a répondu « Oui ».
- Ag : `ev-disco` [Jeu], note « Dress code : disco. Y aller 1 h, pas plus. » [Ajout, remplace « Jojo insiste »].
- Msg : Kelly crée le groupe « Synergie Disco Night 🕺 ».

**58. Dim. 22 nov. 2026 — Mamie Josette reçoit sa tablette** [Jeu]
- Ph (reçue de Maman) `mem-tablette-mamie` : tablette posée sur une toile cirée à fruits, écran rempli de majuscules, une loupe et une paire de lunettes à côté.
- Ag : Max crée le rappel « Dimanche : anniversaire de Mamie Josette 🎂 (NE PAS OUBLIER CETTE ANNÉE) » [Document].

Ensuite viennent la semaine de la partie (§1.2) et la journée du 27 (§8).

### Mamie Josette, année par année (récapitulatif)

2023 : 89 ans, Max est là · 2024 : 90 ans, Max oublie · 2025 : 91 ans, Max est là avec un cadre numérique · 2026 : 92 ans, dimanche, chaussons « pas connectés » (et non un foulard : voir §10.2).

---

## 8. La journée du 27 et la nuit

### 8.1 Vendredi 27 novembre, la journée

| Heure | Ce qui se passe | Trace | Source |
|---|---|---|---|
| 7:58 | Camille sort de garde : vocal de 3 min 47 (durée affichée ; le fichier audio doit suivre) | WhatsUp | [Jeu] |
| 8:41 → 8:59 | Domicile → Tour Synergie | Mapz | [Ajout] |
| 9:00 | Newsletter « 10 conseils pour être mieux » | Gmaille | [Document] [Jeu] |
| 11:02 | Confirmation de location des lunettes disco chez Disco & Paillettes, 9,90 € | Gmaille | [Ajout] (corrige la chemise de `extra/messaging.ts:117`) |
| 12:02 | Max à Maman : « je passe dimanche » | Messages | [Jeu] |
| 12:31 | Le Self de la Tour, 6,40 € | Dépenses | [Ajout] |
| 16:02 → 16:40 | Groupe de la soirée : Steven, Kelly, Dédé | WhatsUp | [Jeu] |
| 17:30 | Kelly transfère le flyer | WhatsUp | [Document] [Jeu] |
| 18:12 | Appel de l’épicier : « votre mère a sonné » | Téléphone | [Jeu] |
| 18:40 | Maman : gratin ; épicier : le plat déborde | Messages | [Jeu] |
| **18:47** | **Lettre de licenciement** | Gmaille | [Document] |
| 18:52 | Synergex laisse un message vocal (badge, plante verte) | Téléphone, appel manqué et messagerie | [Jeu] |
| **19:05** | **Max sur son bureau : « Vanderbeck, tu vas me le payer ! »** Kelly filme | Story `kelly.compta` | [Document] |
| 19:06 | « Max t’es une légende 😂😂 », « J’ai filmé pour le LinkedIn » | Les Synergiques | [Jeu] |
| **19:12** | **Max à Jojo : « Ce soir on s’incruste à l’afterwork. »** | WhatsUp | [Document] |
| 19:14 | Max appelle Jojo (2 min) | Téléphone | [Jeu] |
| 19:15 | Vocal de Jojo : perruque du grenier | WhatsUp | [Jeu] |
| **19:20** | **Camille : « Fais pas de bêtises… » puis « Emmène Gaëtan, il s’ennuie, Julie est en soirée. »** (les deux à 19:20, juste après le message de Max) | WhatsUp | [Document] |
| 19:31 | Max à Jojo : « Camille veut que j’emmène Gaëtan » | WhatsUp | [Jeu] |
| 19:36 → 20:02 | Tour Synergie → 31 rue Jean-Jaurès (Jojo, 19:47) → Clos des Mésanges (Gaëtan, 19:57) → Domaine de la Colombière | Mapz, « Trajets importants » | [Ajout] |

### 8.2 La nuit, de 20 h à 7 h

Ce que dit le document [Document], et ce que chaque appli doit montrer. « **aucune** » veut dire : rien dans le téléphone de Max.

| Heure | Ce qui se passe | Trace dans le téléphone (appli) | Source |
|---|---|---|---|
| 20:05 | Les trois entrent par la porte de service, en tabliers « La Famiglia » | Selfie, Gaëtan souriant une tisane à la main (Galerie, `ph-selfie`) | [Document] [Jeu] |
| 20:45 | Discours du PDG, Max lui arrache le micro | Vidéo de Steven (WhatsUp, `vid-micro`) | [Document] [Jeu] |
| 20:47 | Kelly : « 😂😂😂😂 » | Groupe de la soirée (WhatsUp) | [Jeu] |
| 21:00 | Atelier lâcher-prise de « Julie M. » ; Gaëtan, au buffet, ne la voit pas | **aucune** | [Document] |
| 21:15 | Camille en pause : vocal coupé, messagerie pleine | Messagerie (Téléphone) | [Jeu] |
| 21:30-21:31 | Le bureau, « Tu me trompes ! » | Story de Steven, livrée à l’enveloppe 3 (Instagrim) | [Document] |
| 21:40 | Julie part en taxi, Gaëtan se met à boire | **aucune** | [Document] |
| 22:00 | Le PDG et Enzo s’embrouillent ; Max et Jojo enregistrent derrière la fontaine à chocolat | Sur le téléphone de **Jojo** ; arrive dans l’album partagé à l’enveloppe 4 (Galerie) | [Document] |
| 22:06 / 22:09 | Le buffet ouvre ; photo du buffet, story de Steven | Album partagé (env. 4), story (Instagrim) | [Jeu] ; heures [Ajout] (corrige 21:50 et 21:58) |
| 22:20 | Le PDG et sa femme partent au bar du golf | **aucune** | [Document] |
| 23:00 | La soirée part en vrille ; Luca vend des « bonbons » à Gaëtan ; Jojo rencontre Bruno | **aucune** (et aucune trace de bonbons) | [Document] |
| 23:04 | Jojo : « J’ai rencontré la femme de ma vie 😍 » et une photo floue de Bruno | WhatsUp, Galerie | [Document] [Jeu] |
| 23:05 | Max, ivre, répond : « elle a lair… grande » | WhatsUp | [Ajout] |
| 23:12 | Kelly : « Le DJ passe Boney M pour la 4e fois » | Groupe de la soirée (WhatsUp) | [Jeu] |
| 23:13 | Story de Kelly « Boney M pour la 4e fois. Quelqu’un arrête le DJ ». Avec celles de 23:37, 0:28 et 0:30 : les « 4 stories en 2 heures » du mail de 0:31 | Instagrim | [Ajout] |
| 23:20 | « Batterie faible : 10 % » | Notification système | [Ajout] |
| 23:30 | Vocal de Kelly. Max tombe la chemise sur la piste et reste en t-shirt blanc | Groupe de la soirée (WhatsUp) | [Jeu] ; chemise [Ajout] |
| 23:40-23:42 | Danse sur Boney M., la cravate de Max nouée sur le front de Gaëtan (« RAMBO ! »), filmée avec le téléphone de Max calé contre un seau à glace | Galerie, `vid-dance` | [Document] (récompense) [Jeu] |
| 23:47 | Steven mentionne Max sur LinkedOut | Gmaille | [Jeu] |
| 23:58 | Statut de Kelly | WhatsUp | [Jeu] |
| 0:15 | Story d’Enzo « Je dors dans la Bestia » | Visible seulement après la vidéo (Instagrim) | [Document] |
| 0:20 | Kelly donne l’adresse du PDG à Max, de vive voix ; il l’écrit sur sa main | **aucune** (pas de SMS de Kelly) | [Document] |
| 0:22 | Note « Mes 4 vérités » : « 1. Ta synergie. 2. La machine à café du 4e. 3. Les Jeudis Synergie. 4. Mes cartes Pokémon, je les ai payées. » | Notes | [Ajout] |
| 0:24 | Max à Jojo : « jy vais. chez lui. tu viens ? », un seul trait gris (Jojo danse et ne le lira qu’à 6:12). Notification « Batterie faible : 5 % » | WhatsUp, notification système | [Ajout] |
| 0:25 | Max hurle l’adresse sur le parking ; Gaëtan l’entend | **aucune** | [Document] |
| 0:28 | Story de Kelly sur le parking, plaque GZ-777-LB lisible | Instagrim | [Document] [Jeu] |
| 0:29 | Max tape « 15 allée des Magnolias » | Mapz, Récents | [Ajout] |
| 0:30 | Gaëtan part avec le SUV, Max le suit. Story du départ, début du GPS | Instagrim, Mapz | [Document] |
| 0:31 | « kelly.compta a publié 4 stories en 2 heures » | Gmaille | [Jeu] |
| 0:41-0:43 | Dédé panique dans le groupe ; Kelly 😂😂 ; Steven « Je partage sur LinkedIn » | Groupe de la soirée, **affiché à l’enveloppe 5** (§8.5) | [Document] |
| 0:45 | Max perd le SUV, se trompe de sortie, tourne 30 min | Tracé Mapz : boucle au sud-est | [Document] [Jeu] |
| 0:52 | Le SUV grille le feu du Burger Titan ; Enzo saute | **aucune** (Max n’y est pas) | [Document] |
| 1:00 | Le PDG et sa femme rentrent chez eux | **aucune** | [Document] |
| 1:15 | Gaëtan défonce le portail | **aucune** | [Document] |
| 1:20 | Batterie à 1 %, mode économie, la localisation s’arrête | Mapz « Position perdue à 1:20 » ; Réglages, Wi-Fi « Dernière position 1:20 (mode économie d’énergie) · Réseaux captés ensuite, à l’arrêt » ; notification « Mode économie d’énergie activé » | [Document] [Jeu]. La position s’arrête **en route** ; les réseaux des Magnolias sont captés après, à l’arrêt. Ne jamais écrire que Max était allée des Magnolias à 1:20 |
| 1:21 | Camille admet Enzo aux urgences | **aucune** | [Document] |
| 1:30 | L’accident | **aucune** | [Document] |
| 1:35 | Max arrive, se gare, entre | **AUCUNE, sous aucune forme** (§10.1) | [Document] |
| 1:36 | Le coup de batte | **AUCUNE** | [Document] |
| 1:37 | Marie-Christine appelle la police ; Gaëtan s’installe dans la Clio par la portière passager sans serrure | **aucune** | [Document] ; serrure [Ajout] |
| 1:50-1:52 | Police, interpellation ; Gaëtan s’enfuit à pied | PV, livré à l’enveloppe 1 (Gmaille) | [Document] |
| 2:10 | Déposition de Marie-Christine | Livrée à l’enveloppe 1 (Gmaille) | [Jeu] |
| 2:14 | Camille, en pause : « T’es rentré ? Réponds stp », et un appel manqué | WhatsUp, Téléphone | [Document] (texte) [Jeu] (heure) |
| 4:10 | Gaëtan rentre chez lui, couvert de boue | **aucune** | [Document] |
| 6:12 | Jojo appelle (manqué), laisse un message vocal et lit enfin le message de 0:24 (deux traits bleus) | Téléphone, WhatsUp | [Jeu] ; lecture [Ajout] |
| 6:25 | Camille, en fin de garde, appelle Brigitte : « Max ne répond pas, il est chez toi ? » | **aucune** chez Max | [Ajout] |
| 6:31 | Brigitte vous a identifié (mail Facebouc) | Gmaille | [Jeu] |
| 6:31 → 6:58 | 14 appels manqués de Maman ; messages vocaux à 6:44 et 6:57 ; SMS à 6:51, 6:52 (« Je t’ai appelé 11 fois ») et 6:58 | Téléphone, Messages | [Document] (14 appels) [Jeu] |
| 6:40-6:41 | Jojo : « Frérot j’ai trouvé l’amour 😍😍😍 » (vocal), puis un appel manqué | WhatsUp, Téléphone | [Document] [Jeu] |
| 6:47 | La Voix de Valmont (notification, écran verrouillé) : « Une personne sur trois utilise sa date de naissance comme code de téléphone » (chiffre d’un « sondage maison », parodique). Article dans La Voix, rubrique Société | La Voix | [Jeu] |
| 7:00 | Max se réveille en cellule | — | [Document] |
| 7:02 | « Numéro inconnu » : Maître Lacombe-Fontaine | Écran verrouillé | [Document] [Jeu] |

### 8.3 Pas, batterie, réseau

- **Pas par heure** [Jeu] (`content.ts:504-505`) : 18 h 120 · 19 h 640 · 20 h 4 200 · 21 h 5 800 · 22 h 6 100 · 23 h 4 900 · 0 h 1 980 · 1 h 260 · 2 h 0. De 20 h à 0 h 59 : 22 980 pas, soit les « 23 000 » du document. **Granularité : l’heure, jamais la minute.**
- **Batterie** [Ajout] : 100 % à 7:30 le vendredi, 52 % à 18:47, 37 % à 20:45, 24 % à 22:00, 11 % à 23:42, 5 % à 0:24, 1 % à 1:20 [Document], 1 % à 7:02 [Document]. Réglages > Batterie : « Le jPhone a tenu 5 h 42 à 1 %. Record personnel. »
- **Temps d’écran** [Ajout] : dernière utilisation active à 0:30 (Mapz). Rien d’autre ensuite.

### 8.4 Le trajet de la nuit dans Mapz

- Départ du Domaine de la Colombière à **0:30** [Document]. Durée **1 h 05** [Document]. Arrivée « non enregistrée » [Document].
- Pour que la durée tienne alors que la position s’arrête à 1:20 [Ajout] : « Durée en voiture (capteur de mouvement) : 1 h 05 · Position perdue à 1:20 ». Le capteur de mouvement continue de compter à 1 % ; le GPS, non.
- Le tracé : autoroute, mauvaise sortie à 0:45, boucle au sud-est, puis remontée vers le nord [Jeu]. **Il ne passe pas par le boulevard Foch.**
- Récents : « 15 allée des Magnolias », recherché à 0:29. Aucun lieu de la nuit ne figure dans les favoris.

### 8.5 Le message de Dédé (0:41) n’arrive qu’à l’enveloppe 5

Le document le range dans l’enveloppe 5. Explication dans la fiction [Ajout] : le groupe « Synergie Disco Night 🕺 » était en sourdine, et à 1 % le téléphone ne chargeait plus que les messages des favoris. À l’enveloppe 5, la bannière dit « 📌 Kelly a épinglé un message » et le message de 0:41 s’affiche. Avant l’enveloppe 5, le fil s’arrête à 23:58 et montre « Messages plus anciens non chargés (mode économie) ».

### 8.6 Pendant la partie (samedi, à partir de 7:02)

**Relances contre les blocages** [Ajout, 2 déc. 2026, d’après `docs/audit/07-blocages-joueur-naif.md`] :

| Moment | De qui | Message | Pourquoi sans danger |
|---|---|---|---|
| Env. 1 | Camille | « T’es où ?? Tu réponds pas. Je finis à 8 h, t’as intérêt à être à la maison 😠 » | Remplace « Gaëtan répond pas non plus » du document : signaler l’absence de Gaëtan à 7:04 le désignait (§10.1, messages de Camille anodins jusqu’à l’env. 5). Écart assumé |
| Env. 2, + 200 s | Kelly (WhatsUp) | « max t’es au commissariat ?? 😂😂 … t’as vu mes stories d’hier au moins ? celle du parking à la fin on dirait un clip » | Montre où chercher, sans plaque ni image : la plaque ne se lit que dans la story (§10.1) |
| Env. 3, + 110 s | L’avocat | « … Votre ami informaticien a-t-il des talents avouables ? Téléphonez-lui : pour ma part, je ne communique que par écrit… » | L’étape de la caméra est un appel, pas une réponse |
| Env. 3, + 165 s | Jojo | « Frérot ton avocat m’a écrit… Il veut des images de cette nuit ? APPELLE-MOI 📞 » | Jojo ignore tout de la caméra ; il réclame un appel |
| `videoHacked` | Jojo, avec la vidéo | « Sur la vitre arrière du SUV y a un autocollant, « @labestia » je crois » | `@labestia` est libre à partir de la vidéo (§10.1) ; le pseudo est presque illisible dans l’image |
| Env. 5, + 100 s | L’avocat | « … pourvu qu’on lui donne un nom… Si vous séchez, demandez-moi un indice. » | — |

**Jojo et le défloutage** [Ajout] : à un mauvais nom, Jojo distingue une personne qu’il trouve dans la galerie (« J’ai comparé avec ta mère. C’est pas ta mère. »), une personne connue sans photo (il dit pourquoi ce n’est pas elle : Enzo est le passager, la veuve sort de chez elle à 1 h 36…) et un nom qu’il ne trouve nulle part (« Y a personne de ce nom dans ta galerie »). À « Julie », il rappelle que c’est le conducteur qui crie « Julie ». La réplique « Je sais pas qui ça peut être… » le fait raisonner sans donner le nom. Jamais un mot de Julie et Synergex, ni de Gaëtan.

**Appel refusé ou manqué** [Ajout] : l’appelant tombe sur la messagerie de Max. Maman laisse un message vocal puis un SMS (« Tu m’as raccroché au nez mon loulou 😱🙏 … Tu manges bien au moins ? »). Jojo, à l’enveloppe 5, laisse un vocal sur la photo du radar, écrit « Frérot tu me raccroches au nez ?? 😤 », et rappelle une fois, 90 s plus tard. Ces vocaux n’ont pas de fichier audio (transcription seule).


Les messages du document [Document] sont déjà programmés par enveloppe dans `server/scenario/events.ts`. Ajouts possibles [Ajout], pour que le reste du monde réagisse aussi. Tous avec `at: ""` :

| Moment | De qui | Message | Pourquoi sans danger |
|---|---|---|---|
| Env. 1, + 60 s | Martine (SMS) | « Max c’est Martine. Jordan est avec toi ? Il est pas rentré et il a pris la perruque du grenier. Bises » | Jojo était à la fête toute la nuit [Document] |
| Env. 1, + 3 min | La Voix de Valmont (notification d’article) | « Mort du PDG de Synergex : un salarié licencié la veille placé en garde à vue ». Le commandant Morel : « L’affaire est pliée. » | La version de la police, sans la cause de la mort (qui attend l’enveloppe 2) |
| Env. 1, + 4 min | JB (N+1) | « Max, sans rancune pour hier. Enfin si, un peu. Tu peux rendre la plante lundi ? » | — |
| Env. 1, + 5 min | Synergex DSI (mail) | « Votre compte a été désactivé. Votre plante verte aussi. » | — |
| Env. 2, + 2 min | Danièle | « Max, Camille m’a dit… C’est une erreur, n’est-ce pas ? Je prie pour toi. » | **Pas un mot sur Gaëtan** |
| Env. 2, + 4 min | Rachid | « J’ai vu ton nom passer. Si t’as besoin d’un avocat, j’ai un cousin. Il fait des divorces. » | — |
| Env. 3 | Groupe Promo 2017 🍻 | Baptiste : « C’est notre Max dans La Voix de Valmont ?? » ; Hugo : « Il a toujours été intense en soirée » | — |
| Env. 3, + 3 min | Martine | « Il m’a appelée, il est chez une certaine Bruna. Tu la connais ? Bises » | Fait écho à Jojo [Document] |
| Env. 4 | Wizh (mail) | « Votre lampe a changé de pays. Elle va bien. » | — |
| Env. 4 | Seb Five ⚽ | « Max t’es chaud jeudi ? (Ah. Bon courage.) » | — |
| Fin (épilogue) | JB | « Synergex souhaiterait te réintégrer. On en parle lundi ? » | [Document] : Synergex propose de le réengager, il refuse |
| Fin | Groupe Promo 2017, Kelly, Steven, Martine, Danièle | Félicitations | — |

**Interdits pendant la partie** : aucun message du groupe Famille Delattre, ni de Danièle ou de Francis, qui parle de Gaëtan avant l’enveloppe 6. Rien de Julie. Rien qui date une action de Max entre 0:31 et 7:00.

---

### 8.7 L’épilogue [Ajout]

Après le dernier SMS de l’audience (9:52), Max est libre. Le téléphone se verrouille sur un matin dégagé (« ⛅︎ 11° ») et les messages de la fin (La Voix, Camille, Jojo, Maman) arrivent un à un sur l’écran verrouillé. Balayer vers le haut, ou toucher la barre « Déverrouiller », ouvre aussitôt la carte « La vérité » : plus de code à saisir, Max a récupéré son téléphone. « Voir le téléphone » rend le téléphone déverrouillé, et l’îlot dynamique permet de revoir le verdict.

---

## 9. Running gags et fils rouges

| Gag | Où il vit | Règle |
|---|---|---|
| **Le 47** | Cafés [Document], jours du colis Wizh [Document], capsules [Jeu], mug « N° 47 », appel de 47 min à Mamie, recherche Facebouc « 47 résultats » [Jeu] | Un 47 par appli, pas plus |
| **« Mon loulou » et les cierges** | Maman [Document]. Les cierges se comptent : 1, 2 [Document], 3 [Jeu], carte de fidélité [Jeu] | Le compte ne recule jamais |
| **« Tu manges bien au moins ? »** | Maman [Document] | Toujours en fin de message |
| **Le gratin** | Maman, épicier, boulangerie « la dame du gratin » [Jeu] | Brigitte, ancienne dame de cantine [Ajout] |
| **« Rappeler Mamie Josette »** | Résolution n° 3, chaque 1er janvier depuis 2024 | Jamais rayée |
| **Le cake qui penche** | Mamie Josette [Jeu], depuis 2023 [Ajout] | « artisanal », pas « accident » [Jeu] |
| **Biscotte et ses « avis »** | Vomit sur les affaires de Max, le fixe du regard, mange à 19 h pile [Jeu] | Elle n’aime que Camille |
| **Les vocaux de 4 minutes** | Camille [Document] | Transcription toujours interrompue [Jeu] |
| **La femme parfaite** | Jojo, depuis 2025 (« 2026 = l’année de la femme parfaite ») | Aboutit à Bruno [Document] |
| **Gaëtan la Tisane** | Tisane, trains, « Tchou tchou » [Jeu], 3e prix HO | Toujours doux et heureux, jamais louche |
| **« Pour le LinkedIn »** | Steven [Document] | Il veut tout partager, même le malheur des autres |
| **« 😂😂 »** | Kelly [Document] | Même aux mauvaises nouvelles |
| **Le jargon Synergex** | « Être mieux », « au-delà du possible », Jeudis Synergie [Document] | Le standard, les mails RH, JB |
| **La pluie** | Valmont, 280 jours [Document], et partout où Max part en vacances (Wimereux, Biarritz, Bruges) ; « Ici il fait beau 🙏 » chez Maman | — |
| **La Clio** | Serrure passager HS depuis 2024, boule à facettes, « 13 ans et plus fatiguée que toi » | Ne jamais la relier à Gaëtan avant l’enveloppe 6 |
| **Les résolutions** | Notes 2024, 2025, 2026 [Document pour 2026] | Aucune tenue |
| **La raclette du 31 chez Martine** | 2023, 2024, 2025 : Max s’endort avant minuit | « Tradition » |
| **« ⚠️ NE PAS RÉPONDRE »** | L’ex, chaque 1er janvier vers 1 h | Jamais de réponse |
| **Les machines à café en panne** | 4e étage [Jeu], commissariat depuis 2019 [Document] | — |
| **« Ce n’est pas le groupe pour ça »** | Monique R., groupe des Magnolias [Document] [Jeu] | — |
| **Jean-Pierre le pigeon** | Balcon de Brigitte, 7:01 chaque matin [Jeu] | Brigitte lui parle au téléphone |
| **Montesquieu** | Le chat de l’avocat, « excellent juge de caractère » [Document] | — |

---

## 10. INTERDITS

### 10.1 Informations sensibles : à partir de quand

« Env. N » = à partir de l’ouverture de l’enveloppe N (le contenu d’une enveloppe fermée n’est jamais envoyé, PRD §8.3).

| Information | Elle résout | Seule source permise avant | Libre à partir de |
|---|---|---|---|
| L’heure d’arrivée de Max (1:35) et tout horodatage d’une action de Max entre 0:31 et 7:00 : pas, sommeil, cœur, photo, appel, message envoyé, dépense, péage, lieu, temps d’écran, voiture garée | Code de l’env. 2 (`0135`) | Story du départ (0:30) et durée du GPS (1 h 05) [Document]. Exceptions permises : la perte de position à 1:20 [Document] et le total de pas de la tranche « 1 h » [Jeu] | « 1 h 35 » écrit en toutes lettres : audience seulement. 1:36 : vidéo de la caméra (après `videoHacked`) |
| Heure du décès (1:30), écrasement par un véhicule | Phase 2 | — | Env. 2 |
| Plaque partielle « GZ-7… », SUV dans les hortensias, peinture jaune et violette sur le portail | Phase 2 | — | Env. 2 |
| Plaque complète GZ-777-LB | Code de l’env. 3 | **Uniquement** la story du parking de Kelly (0:28) [Document]. Aucune autre image du SUV avec une plaque lisible | Env. 3 |
| Empreintes de Marie-Christine, batte, « Tu me trompes » | Phase 3 | — | Env. 3 |
| Marque « DingDong Cam » | Piratage de la vidéo | L’article « Tuto Senior » [Jeu] | Env. 3 (post de Gérard) |
| Nom du réseau `DingDongCam-14` | Piratage de la vidéo | Liste Wi-Fi des Réglages [Document] | — |
| Mot de passe `gerard1951` | — | — | Réplique de Jojo après le bon réseau [Document] |
| `@labestia` | Chemin vers l’env. 4 | — | Vidéo (`videoHacked`). Pas de suggestion de compte, pas d’abonnement visible avant |
| Enzo, « le fils du PDG », le propriétaire du SUV | Code de l’env. 4 | — | Abonnements de `@labestia` (après la vidéo) ; env. 4 (carte grise) |
| Le testament, Enzo et les Corleoni | Phase 4 | — | Env. 4 |
| Le nom « Burger Titan » | — | Libre (pubs, comptes, statue) | — |
| **L’adresse 212 boulevard Foch** | Code de l’env. 5 | **Uniquement** la recherche Mapz côté serveur [Jeu]. Jamais dans une bio, un post, un mail, un reçu, les Récents ou les favoris de Mapz | Env. 5 |
| Enzo a sauté du SUV avant l’accident | Phase 4 → 5 | — | Env. 4 (article de Maman) |
| Photo du radar, « quelque chose noué autour de la tête » | Phase 5 | — | Env. 5 |
| « Pourquoi elle m’a fait ça, Julie ?! », la voiture volée à Dédé | Phase 5 | — | Env. 5 |
| **Gaëtan au volant, ou Gaëtan suspect sous n’importe quelle forme** : colère, jalousie, drogue, alcool fort, trace la nuit, message direct, Gaëtan associé à la cravate (hors la vidéo Boney M. [Document]) | Code de l’env. 6 | — | Env. 6 |
| **Julie maîtresse du PDG** ; Julie = « Julie M. » = Julie Marchal ; le mot « Marchal » ; Julie coach en bien-être ou en lâcher-prise ; Julie et Synergex ; ses absences (« soirée pro ») ; son foulard léopard ; une photo de Julie ; un contact « Julie » | Phase 6 | « Julie est en soirée » à 19:20 [Document], « Julie M. » sur le flyer [Document], un bout de foulard sur la story de 21:31 (env. 3) [Document] | Env. 6 |
| Gaëtan rentré à 4 h, à pied, couvert de boue, après 13 km | Phase 6 | — | Env. 6 (message de Camille) |
| Frein à main, point mort, accident | Phase 6 | — | Env. 6 |
| Messages de Camille sur Gaëtan | — | Anodins jusqu’à l’enveloppe 5 [Document]. Pas même son absence (« Gaëtan répond pas ») | — |
| Où trouver la plaque | Code de l’env. 3 | Kelly peut renvoyer vers « ses stories » ou « celle du parking » (env. 2), sans image ni plaque | — |

### 10.2 Ce qui contredirait le document

- **Max n’avait jamais mis les pieds allée des Magnolias** avant la nuit. Il n’en connaissait pas l’adresse avant 0:20. Aucun lieu, groupe, voisin ou commerce de sa vie ne porte le nom « Magnolias » (§6.2).
- **Max était ivre, pas drogué.** Le message de Kelly sur les « 20 balles pour les bonbons » est la seule ambiguïté [Document, point à valider]. Aucun achat, aucun contact avec Luca, aucun message sur des bonbons.
- **Jojo est resté à la fête jusqu’à 6 h** et ne sait rien [Document]. Pas de position de Jojo ailleurs.
- **Camille était de garde de 20 h à 8 h** au CHU [Document]. Elle n’est sortie à aucun moment.
- **L’idée de « s’incruster » naît à 19:12, après le licenciement** [Document]. Avant, Max devait y aller seul, en salarié invité ; Jojo n’avait rien prévu.
- **L’album « Jojo & Max 🤙 » est vide jusqu’à l’enveloppe 4** [Document]. Les vieilles photos de Jojo passent par WhatsUp.
- **Gaëtan n’a jamais écrit directement à Max avant l’enveloppe 6** [Document : « pour la première fois »].
- **La police a oublié le téléphone** : il n’est pas dans l’inventaire [Document].
- Les âges, métiers, liens et lieux de §2, §3 et §4 marqués [Document].
- **Pas de foulard ailleurs** : le mot « foulard » est réservé à Julie. Le cadeau de Mamie devient des chaussons [Ajout, corrige `extra/messaging.ts:11` et `extra/system.ts:27`].

### 10.3 Les faits fixés par cette bible (à ne pas contredire entre applis)

Résidence du Beffroi (bât. B, apt 32, 27 rue des Tanneurs) · emménagement le 1er sept. 2024 · rencontre aux urgences la nuit du 18 au 19 mars 2022 · Mamie née le 29 nov. 1934 · Camille née le 21 mai 1995 · Jojo né le 7 juillet 1994 · Gaëtan né le 2 février 1991 · Brigitte née le 2 août 1965 · mariage de Gaëtan et Julie le vendredi 12 juin 2020 (photo livrée à l’env. 6 seulement) · Max chez Synergex depuis le 20 nov. 2017 · gardes de Camille lun., jeu., ven., sam. · serrure de la Clio cassée le 10 févr. 2024 · 14 appels de Maman entre 6:31 et 6:58.

### 10.4 Noms réservés : ne jamais les réutiliser pour quelqu’un d’autre

Gérard (le voisin du PDG) · Luca (le neveu Corleoni) · Julie · Bruno · Enzo · André/Dédé · Patrick (Morel) · Philippe-Henri · Marie-Christine · Hubert · Montesquieu (le chat de l’avocat) · Biscotte · Paulette (riveraine des Magnolias, « Mamie Paulette » du Wi-Fi) · Monique R. · Jean-Marc D. · Martine (mère de Jojo) · Kelly · Steven · Nadine Pelletier (journaliste) · Caramel (chat des Magnolias) · Jean-Pierre (le pigeon) · le nom « Magnolias » · « La Montagne » (attend l’épilogue).

### 10.5 Ton

- Comique, second degré, jamais méchant avec un personnage réel ou une marque réelle. Drogue et mort restent dans le registre du document (« bonbons », pas de détail réaliste).
- Pas de scène de jeu vidéo : tout est une trace plausible dans un vrai téléphone.
- Chaque blague doit pouvoir exister telle quelle dans le téléphone d’un trentenaire du Nord.

---

## 11. Annexes

### 11.0 Ajouts des applis de décor reportés ici [Jeu, 2 déc. 2026]

Faits fixés par les agents de décor, désormais canon. Toute nouvelle appli s’y aligne.

- **Crédit Nordique** (`client/apps/decor/creditnord.tsx`) : compte courant et carte « Nordique Classic » ·· 4417, expire 03/28, plafond 1 500 € ; Livret A ·· 0921, 0,03 €. Conseillère **Sophie Dufresnoy**, agence Valmont Beffroi, 03 53 01 61 10 ; service client 03 53 01 10 10. Camille vire 490 € « loyer moitié ❤️ » le 3 ; loyer de 980 € prélevé le 5. Salaire net d’octobre 1 987,40 € (base 2 541 €). Découvert du 14 au 26 nov. (−283,63 € au plus bas) ; solde de tout compte Synergex 312,40 € le 27 ; solde 12,47 € le 28. Abonnements : Nuage+ 0,99 € (le 30), mutuelle 32,50 € (10), Stravaille 7,99 € (16), Orangina 19,99 € (20), Spotifaille 11,99 € (25). Self 6,40 € chaque midi. Virements : Maman 20 € « pour les cierges 🙏 » (12 oct.), Jordan 14 € « moules + vinyle » (5 sept.). La Wallette (`extra/perso.ts`) suit ce relevé.
- **L’expert automobile** de l’enveloppe 6 s’appelle désormais **J. Vermeulen** (Cabinet Vermeulen) : « Dufresnoy » est la conseillère bancaire.
- **Ubair Eats** : Sushi Deûle (6 nov., livreur Kevin), Pizza Beffroi (14 nov., Théo), Friterie Chez Momo (23 nov., Nadia ; 26 nov., 16,80 €, livré à 20:31, Samir), Poké Valmont. Consigne : « interphone en panne… ne pas sonner chez Mme Khelifi ».
- **Hiboulingo** : `@maxou_hibou`, espagnol depuis octobre 2026, série de 41 jours du 17 oct. au jeu. 26 nov. (dernière leçon 12:48), perdue le 27. Jojo : anglais, 3 jours.
- **Spotifaille** : Boney M. écouté 1 204 fois depuis le 5 sept. ; Jojo ajoute 14 titres à « Afterwork 🔥 » ven. 20:40 ; dernière écoute de Max ven. 19:36.
- **Stravaille** : cinq sorties en 2026, la dernière le 8 mars (1,2 km), Premium jamais résilié ; Running Club de Steven le jeudi à 12:30.
- **Candy Crouche** : Max niveau 1 287, Maman 2 341. **Le Bon Recoin** : compte depuis mai 2019 (achat de la Clio à « Bernard59 »), tapis de course à 120 € en vente depuis le 15 nov. **Trains du Nord** : Valmont → Lille Flandres, 24 min, 6,40 €. **Doctoliste** : dentiste jeu. 26 à 14:30 (30 €), Dr Vandamme le 2 févr. 2026. **Tchims** : compte de Max désactivé ven. 27 à 19:00. **jPhone** : 64 Go, jOS 19.1.
- **Wallette** : carte Crédit Nordique ·· 4417, badge Synergex désactivé le 27 nov. à 18:47, mutuelle NS 59 2031 7718, pass tram Valmont Mobilité, concert Disco Revival (14 févr. 2027, Colisée, rang F 14-15, 78 €), fidélités Au Levain 8/10, Momo 7/10, Nordis+ 1 284 points, Laser Arena (16 mars 2024), Salon du modélisme (20 sept. 2025).
- **Agenda** : Kev Barbier le samedi 21 nov. à 10:00 (SMS de Kev le 19) ; vaccin de Biscotte le mardi 6 oct. à 18:15 (68 €) ; dentiste du 26 maintenu.
- **OùT’es** : clés au commissariat, vues à 7:02 ; balise sur le collier de Biscotte ; jMontre de Max déchargée depuis mardi.

Alignés le 2 déc. (finitions) : SMS CREDITNORD du 5 nov. « Solde : 262,73 EUR » (après le loyer, avant le self) et du ven. 27 à 16:05 « compte débiteur (−299,93 EUR) », tirés du relevé ; Orangina prélevé le **20** ; Nuage+ = offre **50 Go** à 0,99 € (celle du relevé), saturée (49,7 Go le 1er nov., 50 Go au jeu), l’offre proposée devient 200 Go à 2,99 € ; livreur du lun. 23 nov. : **Nadia** (récupère à 20:03, livre à 20:22, 14,40 € pourboire compris). Le quota Gmaille (15 Go) est un autre compte.

Reste à aligner (décor, sans enjeu d’énigme) : commandes « pour deux » des soirs de garde de Camille.

### 11.1 Annuaire

| Numéro | Contact | Statut |
|---|---|---|
| 06 39 98 14 03 | Max | [Jeu] |
| 06 39 98 31 22 | ❤️ Camille | [Jeu] |
| 06 39 98 14 07 | Jojo le Boss | [Jeu] |
| 06 39 98 52 61 | Maman 🙏 | [Jeu] |
| 06 39 98 87 35 | Gaëtan | [Jeu] |
| 06 39 98 00 64 | Maître Lacombe-Fontaine | [Jeu] |
| 06 39 98 66 13 | Nadège · RH | [Jeu] |
| 06 39 98 20 20 | Yannick · Proxi d’en bas (ex « Luca · épicerie ») | [Jeu], à renommer |
| 03 53 01 47 47 | Synergex – Standard | [Jeu] |
| 03 53 01 19 40 | Mamie Josette (fixe) | [Jeu] |
| 03 53 01 32 10 | Dr El Yazidi | [Jeu] |
| 03 53 01 88 00 | ex « Syndic Les Magnolias » → libérer | [Jeu], à supprimer |
| 06 39 98 27 71 | Kelly Compta 😂 | [Ajout] |
| 06 39 98 90 02 | Steven (stagiaire) | [Ajout] |
| 06 39 98 44 58 | JB (N+1) 📈 | [Ajout] |
| 06 39 98 61 17 | Rachid ex-Synergex 🌱 | [Ajout] |
| 06 39 98 19 66 | Martine (maman de Jojo) 🏠 | [Ajout] |
| 06 39 98 73 40 | Danièle 🌷 | [Ajout] |
| 06 39 98 73 41 | Francis Delattre | [Ajout] |
| 06 39 98 58 12 | Tonton Fred | [Ajout] |
| 06 39 98 91 19 | Seb Five ⚽ | [Ajout] |
| 06 39 98 35 17 | Baptiste Promo 🍻 | [Ajout] |
| 06 39 98 42 42 | Hugo Dubaï 🌴 | [Ajout] |
| 06 39 98 69 96 | ⚠️ NE PAS RÉPONDRE | [Ajout] |
| 06 39 98 24 07 | Inès (collègue de Camille) | [Ajout] |
| 06 39 98 63 30 | Mme Khelifi (3e) | [Ajout] |
| 06 39 98 38 05 | Gardien Beffroi (M. Ferreira) | [Ajout] |
| 06 39 98 77 10 | Kev Barbier ✂️ | [Ajout] |
| 06 39 98 51 51 | Plombier Kowalski | [Ajout] |
| 03 53 01 65 30 | Agence Deûle Immo | [Ajout] |
| 03 53 01 27 15 | Dr Vandamme | [Ajout] |
| 03 53 01 44 44 | Véto Biscotte | [Ajout] |
| 03 53 01 56 20 | Garage Deûle Auto | [Ajout] |
| 03 53 01 36 36 | Pharmacie du Beffroi | [Ajout] |
| 03 53 01 59 59 | Friterie Chez Momo | [Ajout] |
| 03 53 01 70 70 | Taxi Valmont | [Ajout] |
| 03 53 01 61 10 | Crédit Nordique, agence Valmont Beffroi (Sophie Dufresnoy) | [Jeu] décor |
| 03 53 01 10 10 | Crédit Nordique, service client | [Jeu] décor |

Mamie Josette, Synergex et les fixes n’ont pas WhatsUp. Le PDG, la veuve, Enzo, les Corleoni, Bruno, Morel et Gérard n’ont pas de fiche.

### 11.2 Renommages demandés par cette bible

| Avant [Jeu] | Après | Fichiers |
|---|---|---|
| « Immeuble Les Magnolias » | « Résidence du Beffroi – Bât. B » | `world.ts:17` |
| « Syndic Les Magnolias », `magnolias-syndic.fr` | « Gardien Beffroi » ou « Agence Deûle Immo » | `world.ts:32`, `calls.ts:107`, `:279`, `extra/system.ts:35`, `server/projection.ts:12` |
| « Luca · épicerie », `courses-magnolias.fr` | « Yannick · Proxi d’en bas », `yannick@proxi-beffroi.fr` | `world.ts:9`, `:28`, `calls.ts:78-84`, `:275`, `extra/messaging.ts:31-33`, `:49`, `:83-90`, `server/projection.ts:13` |
| « M. Pelletier » (voisin) | « M. Vercruysse » | `world.ts:17`, `extra/messaging.ts:45`, `extra/social.ts:22` |
| « Les Synergies 🔥 » | « Les Synergiques 🔥 » (à confirmer) | `world.ts:14` |
| Mme Khelifi et l’épicier dans le groupe des Magnolias | Retirés ; `fb-khelifi` déplacé dans un groupe Facebouc de la Résidence du Beffroi | `extra/social.ts:25-31`, `:227`, `client/apps/facebouc.tsx:57-58` |

### 11.3 Liste de contrôle avant de livrer

1. La date et l’heure tombent-elles juste avec §1 et §8 ? Rien de daté après 7:02 parmi ce qui est livré pendant la partie ?
2. Le contenu respecte-t-il §10.1, enveloppe par enveloppe ? Y a-t-il une trace de Max entre 0:31 et 7:00 ?
3. Les noms sont-ils libres (§10.4) et les numéros dans l’annuaire (§11.1) ?
4. La même scène est-elle identique dans chaque appli : même heure, mêmes personnes, même météo ?
5. Chaque ajout est-il marqué « [Proposition] » en commentaire dans le code, comme le reste du scénario ?
6. Une photo montre-t-elle un visage en gros plan, Julie ou son foulard ?
