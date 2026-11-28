import { NotionBlock } from "@/types/escape-game";

// Plan type proposé au premier lancement et via « Partir d’un plan type ».
export const DEFAULT_NOTION_BLOCKS: NotionBlock[] = [
  { id: "b-1", type: "h1", content: "Synopsis et ambiance" },
  {
    id: "b-2",
    type: "paragraph",
    content:
      "Les joueurs sont plongés dans une atmosphère feutrée. La musique de fond est lente et mystérieuse. Lumière tamisée conseillée.",
  },
  {
    id: "b-3",
    type: "callout",
    content: "Règle du maître du jeu : ne donnez le deuxième indice que si l’équipe stagne depuis plus de 7 minutes.",
  },
  { id: "b-4", type: "h2", content: "Matériel physique à préparer" },
  {
    id: "b-5",
    type: "todo",
    content: "Imprimer la lettre déchirée en 4 morceaux et la placer sous le tapis",
    checked: true,
  },
  {
    id: "b-6",
    type: "todo",
    content: "Régler le cadenas à 3 chiffres sur la combinaison 4-2-5",
    checked: false,
  },
  { id: "b-7", type: "todo", content: "Cacher la clé dorée finale dans le faux livre", checked: false },
  { id: "b-8", type: "divider", content: "" },
  { id: "b-9", type: "h2", content: "Idées d’énigmes et pistes à tester" },
  { id: "b-10", type: "bullet", content: "Ajouter une loupe avec filtre rouge pour révéler un message caché sur le journal." },
  { id: "b-11", type: "bullet", content: "Prévoir un son de tic-tac de montre lors des 10 dernières minutes." },
];
