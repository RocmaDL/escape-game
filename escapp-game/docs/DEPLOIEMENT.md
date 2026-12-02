# Déployer « L’Afterwork » sur Vercel et Supabase

Préparation du 2 décembre 2026. Décisions prises seul, sur délégation de Rocma.

## Pourquoi le serveur actuel ne tient pas sur Vercel

`src/server/store.ts` est un serveur **à état**, pensé pour un processus Node unique et durable. Il :
- garde les parties en mémoire (`globalThis.__afw`) et les recopie sur disque (`.data/games/CODE.json`) ;
- pousse l’état à chaque appareil par un flux SSE ouvert en continu (`/api/games/[code]/stream`) ;
- fait tourner une horloge (`setInterval` d’une seconde) qui déclenche les événements programmés (`processDue`) ;
- limite le débit en mémoire (`joinAttempts`) ;
- range les clés VAPID dans `.data/` si les variables d’environnement manquent.

Sur Vercel, chaque requête peut tomber sur une instance différente, la mémoire et le disque ne durent pas, aucune horloge ne tourne entre deux requêtes, et un flux SSE est coupé à la durée maximale de la fonction.

## Architecture cible

| Besoin | Aujourd’hui | Sur Vercel + Supabase |
|---|---|---|
| État des parties | Mémoire et disque | Table Postgres `afw_games` (`code`, `state jsonb`, `version`, `updated_at`), lue et écrite par le serveur seulement, avec la clé secrète |
| Écritures concurrentes | Un seul processus | Verrou optimiste : `update … where version = n`, puis relecture et nouvel essai en cas de conflit |
| Temps réel | SSE, un état projeté par joueur | **SSE conservé, alimenté par Postgres** : chaque flux lit la version de la partie chaque seconde (requête légère, sans l’état) et renvoie SA projection quand elle change. Le flux se ferme 20 s avant la limite de 300 s de la fonction ; le client se reconnecte déjà seul en 1,5 s. Rien ne change côté client, aucun contenu ne passe par un canal public. |
| Horloge des événements | `setInterval` | **Rattrapage à la demande** : chaque écriture appelle d’abord `processDue`, et chaque flux déclenche une écriture dès que `next_due_at` est échu. Un joueur connecté suffit donc à faire avancer la partie. |
| Présence | Flux ouverts | `lastSeen` rafraîchi toutes les 20 s par le flux et à chaque action ; « connecté » = signe de vie depuis moins de 45 s. |
| Notifications hors de l’appli (push) | Envoyées par l’horloge | Envoyées par `processDue`, quand un appareil déclenche l’événement. Pour les pousser quand tous les écrans sont fermés : `pg_cron` et `pg_net` dans Supabase appellent `POST /api/tick` chaque minute (le cron de Vercel Hobby ne tourne qu’une fois par jour). |
| Limitation de débit | Mémoire | Mémoire **par instance** (garde-fou). Pour une vraie barrière : règle de limite par IP du pare-feu Vercel sur `/api/games`. La table `afw_rate` est prête si besoin. |
| Médias privés (45 Mo, dont 20 de vidéo) | `media/out` lu sur disque | Embarqués dans la fonction de la route média par `outputFileTracingIncludes`, bien sous la limite de 250 Mo. Plus tard, possibilité de passer à Supabase Storage (bucket privé et URL signées). |
| Clés VAPID | `.data/` | Variables `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` et `VAPID_SUBJECT`, générées une fois |

Le développement local garde le mode actuel, mémoire et SSE, quand `SUPABASE_URL` est absent. Un seul module, `store.ts`, choisit son adaptateur.

## Supabase

- **Projet :** celui de l’éditeur (`dnmwqwxvckrmxxvrozwa`), avec des tables préfixées `afw_`. Si l’éditeur et le jeu doivent un jour vivre séparément, il suffira de créer un second projet.
- **Sécurité :** RLS activée et aucune politique sur `afw_*`. Seul le serveur y accède, avec la clé secrète. Le navigateur n’utilise que la clé publique, pour s’abonner au canal Broadcast.
- **Migration :** `escapp-game/app/supabase/migrations/0001_afw_games.sql`.

## Vercel

- **Nouveau projet `afterwork`**, distinct du projet `escape-game`, qui sert l’éditeur. Il pointe sur le même dépôt GitHub, avec pour dossier racine `escapp-game/app`, le framework Next.js et Node 26 (celle du projet `escape-game` existant).
- **Région :** celle du projet Supabase, pour limiter la latence. Ce sera `cdg1` si Supabase est à Paris (eu-west-3) ; à vérifier.
- **Variables d’environnement :**

  | Variable | Contenu | Qui la saisit |
  |---|---|---|
  | `SUPABASE_URL` | URL du projet | moi |
  | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | URL et clé publique, pour s’abonner aux signaux | moi |
  | `SUPABASE_SECRET_KEY` | clé secrète | **Rocma**, dans le tableau de bord, jamais dans le dépôt |
  | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | clés du push | `VAPID_PRIVATE_KEY` par **Rocma** |
  | `AFW_TICK_SECRET` | jeton exigé par `/api/tick` | **Rocma** |

- **Protection :** la protection SSO de Vercel bloque les joueurs sur les URL de prévisualisation. Elle reste en place pour les prévisualisations et ne s’applique pas au domaine de production.

## Fait le 2 décembre

- `src/server/db.ts` : accès PostgREST par `fetch` (aucune dépendance ajoutée), écriture conditionnelle sur la version.
- `src/server/store.ts` : deux modes, choisis par la présence de `SUPABASE_URL` et `SUPABASE_SECRET_KEY`. Écritures par `mutate()` (relecture, rattrapage de l’horloge, écriture conditionnelle, jusqu’à 12 essais, file par partie dans l’instance).
- Routes passées en asynchrone ; flux SSE en boucle d’interrogation en mode distant.
- Vérifié contre un faux PostgREST local (même verrou de version) : e2e complet « Tout est bon. » en mode local et en mode distant ; 40 actions simultanées sur une partie, sans perte.
- Pas encore essayé contre le vrai Supabase : il faut la clé secrète (à saisir par Rocma).

## Ordre de travail

1. ~~Adaptateur Supabase de `store.ts`~~ (fait).
2. Route `/api/tick`, protégée par jeton, appelée chaque minute par `pg_cron` : seulement pour les notifications quand tous les écrans sont fermés.
3. ~~`outputFileTracingIncludes` pour `media/out`~~ (fait).
4. Tests :
   - e2e contre un `next start` branché sur un projet Supabase de test ;
   - partie à deux appareils ;
   - coupure réseau puis reprise.
5. Création du projet Vercel et des variables, puis premier déploiement en prévisualisation. Rocma saisit les secrets et pousse la branche.
6. Partie complète sur la prévisualisation, puis passage en production.

## En production depuis le 2 décembre

- **Adresse :** https://afterwork-three-sage.vercel.app (projet Vercel `afterwork`, fonctions à Dublin `dub1`, au plus près de Supabase `eu-west-1`). La protection Vercel ne couvre que les prévisualisations.
- **Supabase :** tables `afw_games` et `afw_rate` créées dans le projet `escape-game` (RLS active, aucune politique). Clé serveur : `service_role` (la nouvelle clé `sb_secret_…` reste masquée par la CLI).
- **Variables de production :** `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `AFW_TICK_SECRET`. Copies des secrets dans `~/.claude/.env` (préfixe `AFW_`).
- **Vérifié en production :** partie à deux joueurs, déverrouillage, flux temps réel (mise à jour reçue en environ 1 s), images, vidéo et audio servis depuis la fonction, indice non livré refusé (403), `/api/tick` refusé sans jeton (401), clé push stable.
- **Reste à faire :** programmer la tâche `afw-tick` (pg_cron, chaque minute) avec `programmer-tick.sh`, que Rocma lance lui-même : l’action qui écrit le jeton dans la base a été refusée à l’agent.
