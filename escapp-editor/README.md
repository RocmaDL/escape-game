# Chambre noire — concepteur d’escape game

Éditeur visuel (Next.js 16, React Flow) pour concevoir les scènes, les énigmes et les liens narratifs d’un escape game, le tester en mode joueur et le co-éditer à plusieurs.

## Lancer en local

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # logique de synchronisation collaborative
npm run build
```

## Atelier d’écriture

Le bouton **Écriture** ouvre un atelier en quatre onglets :

- **Histoire** : la trame en six questions guides (accroche, décor, ambiance, enjeu, rebondissement, dénouement).
- **Fiches** : personnages, lieux, objets et indices, avec champs guidés, liens entre fiches (« cache », « connaît »…) et scènes où ils apparaissent.
- **Carnet** : éditeur de blocs (Entrée, `/`, raccourcis Markdown, glisser-déposer, Alt+↑/↓, annulation de suppression).
- **Liens** : contrôle de cohérence (personnage jamais utilisé, fiche citée mais non liée, scène sans narration…), carte des relations et présence par scène.

Les boutons **Suggérer** demandent un texte à Gemini via la route `POST /api/suggest`. Rien n’est modifié sans accord (Utiliser, Ajouter à la suite, Autre idée). Définir `GEMINI_API_KEY` côté serveur pour les activer ; sans clé, ils restent grisés. Le contexte envoyé à Google se limite à la trame, aux fiches et aux titres de scènes. Selon l’offre de la clé (gratuite ou payante), Google peut utiliser ces données pour améliorer ses produits : voir les conditions de l’API Gemini avant d’y mettre du contenu confidentiel.

Garde-fous de la route : même origine uniquement, corps limité à 24 Ko, 20 suggestions par 10 minutes et par adresse, plafond quotidien (`AI_DAILY_LIMIT`). Ces compteurs vivent en mémoire d’instance : pour une protection stricte, ajouter une règle de limitation au pare-feu Vercel.

## Mode multi-utilisateurs

Le bouton **Inviter** crée un salon (`/#salon=…`) et copie son lien. Toute personne qui ouvre ce lien rejoint la même toile : curseurs, scènes, liens, titre, trame, fiches et carnet sont synchronisés en direct. Chaque scène, chaque fiche, chaque champ de la trame et chaque bloc du carnet est fusionné séparément : deux personnes qui écrivent à des endroits différents ne s’écrasent pas, et sur un même élément la version la plus récente l’emporte.

La synchronisation passe par [Supabase Realtime](https://supabase.com/docs/guides/realtime) (diffusion + présence, aucune table). Sans configuration, l’éditeur fonctionne en solo et le bouton affiche « Multi indisponible ».

1. Créer un projet Supabase (offre gratuite suffisante).
2. Copier `.env.example` en `.env.local` et renseigner `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (l’ancien nom `NEXT_PUBLIC_SUPABASE_ANON_KEY` reste accepté) (Project Settings → API).
3. Sur Vercel : ajouter les mêmes deux variables (Production, Preview, Development), puis redéployer.

Limites connues : le salon n’est pas conservé côté serveur (il existe tant qu’au moins une personne l’a ouvert ; chacun garde sa copie locale) ; quiconque possède le lien peut éditer ; les images importées depuis l’ordinateur trop lourdes pour un message temps réel ne sont pas partagées (préférer un lien web).
