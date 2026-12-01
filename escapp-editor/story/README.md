# Histoire « L’Afterwork » dans l’éditeur

Le document de conception vit en ligne (Claude Docs) et change souvent :
https://claude.ai/artifact/6FvYDJ6Gy7CxGAWyvD64wE

## Voir l’histoire dans l’éditeur

```bash
npm run dev            # http://localhost:3000
```

Ouvrir **http://localhost:3000/?histoire=afterwork**. L’éditeur affiche alors l’histoire (scènes = prologue + enveloppes, fiches de personnages, lieux et objets, liens, carnet avec le texte du document) et la recharge toute seule quand elle change (vérification toutes les 15 secondes). Dans ce mode, rien n’est sauvegardé dans le navigateur : l’histoire reste une vue du document, pas votre projet personnel.

## Comment ça se met à jour

1. `story/story.json` recopie le document section par section (source de vérité structurée).
2. `node scripts/build-story.mjs` le transforme en `public/story/afterwork.json` (projet de l’éditeur, avec un numéro de version).
3. Toutes les 5 minutes, un sous-agent (Haiku) relit le document à l’écran, compare à `story/.baseline/`, met à jour `story.json` si besoin et relance le script. Procédure complète : `story/MISE-A-JOUR.md`.

Limite : le document s’affiche dans un cadre isolé, le texte ne peut pas être extrait directement. La relecture passe par des captures d’écran ; la colonne de droite du tableau « Plan de découverte » est relue à chaque passage à part.
