# Chambre noire — concepteur d’escape game

Éditeur visuel (Next.js 16, React Flow) pour concevoir les scènes, les énigmes et les liens narratifs d’un escape game, le tester en mode joueur et le co-éditer à plusieurs.

## Lancer en local

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # logique de synchronisation collaborative
npm run build
```

## Mode multi-utilisateurs

Le bouton **Inviter** crée un salon (`/#salon=…`) et copie son lien. Toute personne qui ouvre ce lien rejoint la même toile : curseurs, scènes, liens, titre et carnet sont synchronisés en direct. Une scène modifiée en même temps par deux personnes converge vers la version la plus récente.

La synchronisation passe par [Supabase Realtime](https://supabase.com/docs/guides/realtime) (diffusion + présence, aucune table). Sans configuration, l’éditeur fonctionne en solo et le bouton affiche « Multi indisponible ».

1. Créer un projet Supabase (offre gratuite suffisante).
2. Copier `.env.example` en `.env.local` et renseigner `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (l’ancien nom `NEXT_PUBLIC_SUPABASE_ANON_KEY` reste accepté) (Project Settings → API).
3. Sur Vercel : ajouter les mêmes deux variables (Production, Preview, Development), puis redéployer.

Limites connues : le salon n’est pas conservé côté serveur (il existe tant qu’au moins une personne l’a ouvert ; chacun garde sa copie locale) ; quiconque possède le lien peut éditer ; les images importées depuis l’ordinateur trop lourdes pour un message temps réel ne sont pas partagées (préférer un lien web).
