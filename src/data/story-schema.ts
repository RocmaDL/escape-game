import type { EntityKind, StoryBrief } from "@/types/escape-game";

// Schéma de la bible de l’histoire : questions guides et champs par type de fiche.
// Les questions servent à la fois d’aide à l’écriture (affichées sous chaque champ)
// et de consigne à l’IA quand on demande une suggestion.

export type BriefKey = keyof StoryBrief;

export const BRIEF_FIELDS: {
  key: BriefKey;
  label: string;
  question: string;
  placeholder: string;
  rows: number;
}[] = [
  {
    key: "pitch",
    label: "Accroche",
    question: "En deux phrases : qui sont les joueurs, que leur arrive-t-il, et que doivent-ils faire ?",
    placeholder: "Vous êtes enfermés dans le bureau d’un professeur disparu. Il vous reste 45 minutes pour retrouver sa clé de secours.",
    rows: 3,
  },
  {
    key: "setting",
    label: "Décor et époque",
    question: "Où et quand se passe l’histoire ? Qu’est-ce qui frappe en entrant dans la pièce ?",
    placeholder: "Un bureau des années 60, odeur de papier ancien, une lampe de banquier qui grésille.",
    rows: 2,
  },
  {
    key: "tone",
    label: "Ambiance",
    question: "Quel sentiment doivent ressentir les joueurs : mystère, humour, peur légère, urgence ?",
    placeholder: "Mystérieux et feutré, avec une pointe d’humour pour détendre.",
    rows: 2,
  },
  {
    key: "stakes",
    label: "Enjeu",
    question: "Que se passe-t-il si les joueurs échouent ? Pourquoi est-ce urgent ?",
    placeholder: "Si la clé n’est pas trouvée avant minuit, le laboratoire sera démoli.",
    rows: 2,
  },
  {
    key: "twist",
    label: "Rebondissement",
    question: "Quelle révélation change la lecture de l’histoire à mi-parcours ?",
    placeholder: "Le professeur n’a pas disparu : il a laissé ces indices volontairement.",
    rows: 2,
  },
  {
    key: "ending",
    label: "Dénouement",
    question: "Comment l’histoire se termine-t-elle quand les joueurs réussissent ?",
    placeholder: "La porte s’ouvre sur le professeur, qui applaudit : tout était un test.",
    rows: 2,
  },
];

export type EntityField = {
  key: string;
  label: string;
  question: string;
  placeholder: string;
  rows: number;
};

export const ENTITY_KINDS: Record<
  EntityKind,
  {
    label: string;
    plural: string;
    emptyHint: string;
    roles: string[];
    summaryQuestion: string;
    summaryPlaceholder: string;
    fields: EntityField[];
  }
> = {
  character: {
    label: "Personnage",
    plural: "Personnages",
    emptyHint: "Créez les personnes qui vivent dans votre histoire : le disparu, le gardien, le complice…",
    roles: ["Allié", "Antagoniste", "Victime", "Mentor", "Témoin", "Neutre"],
    summaryQuestion: "Qui est cette personne, en une phrase que les joueurs pourraient lire ?",
    summaryPlaceholder: "Gardien du bâtiment depuis trente ans, il ne dort jamais.",
    fields: [
      {
        key: "appearance",
        label: "Apparence",
        question: "Comment la reconnaît-on ? Un détail précis vaut mieux qu’une description complète.",
        placeholder: "Manteau trop grand, lunettes réparées avec du scotch.",
        rows: 2,
      },
      {
        key: "personality",
        label: "Caractère",
        question: "Comment réagit-elle sous pression ? Quelle est sa petite manie ?",
        placeholder: "Méfiante, répète toujours les phrases deux fois.",
        rows: 2,
      },
      {
        key: "motivation",
        label: "Ce qu’elle veut",
        question: "Quel est son objectif, et qu’est-elle prête à faire pour l’atteindre ?",
        placeholder: "Retrouver la lettre avant que quelqu’un d’autre la lise.",
        rows: 2,
      },
      {
        key: "secret",
        label: "Son secret",
        question: "Que cache-t-elle ? Où les joueurs peuvent-ils le découvrir ?",
        placeholder: "Elle a copié la clé du tiroir. L’empreinte est dans le carnet de la scène 2.",
        rows: 2,
      },
      {
        key: "voice",
        label: "Sa manière de parler",
        question: "Une réplique type, pour garder la même voix tout au long du jeu.",
        placeholder: "« Je n’ai rien vu, rien entendu. Enfin… presque rien. »",
        rows: 2,
      },
    ],
  },
  place: {
    label: "Lieu",
    plural: "Lieux",
    emptyHint: "Décrivez les pièces ou endroits : le bureau, la cave, le grenier…",
    roles: ["Pièce principale", "Passage secret", "Lieu interdit", "Extérieur"],
    summaryQuestion: "Que voit-on en entrant ? Donnez l’image d’ensemble.",
    summaryPlaceholder: "Une cave voûtée, éclairée par une seule ampoule nue.",
    fields: [
      {
        key: "senses",
        label: "Sons, odeurs, lumière",
        question: "Qu’entend-on, que sent-on ? Les sens rendent un lieu crédible.",
        placeholder: "Goutte à goutte régulier, odeur de terre humide.",
        rows: 2,
      },
      {
        key: "hidden",
        label: "À fouiller",
        question: "Quels éléments du décor cachent un indice ou un mécanisme ?",
        placeholder: "Le tapis, le dernier tiroir, la lame de parquet qui sonne creux.",
        rows: 2,
      },
      {
        key: "access",
        label: "Accès",
        question: "Comment entre-t-on et comment en sort-on ? Qu’est-ce qui est verrouillé ?",
        placeholder: "Porte fermée par un cadenas à 3 chiffres.",
        rows: 2,
      },
    ],
  },
  item: {
    label: "Objet ou indice",
    plural: "Objets et indices",
    emptyHint: "Listez les objets importants : la clé, la lettre déchirée, le carnet…",
    roles: ["Clé", "Document", "Outil", "Piège", "Fausse piste"],
    summaryQuestion: "Qu’est-ce que c’est, vu par les joueurs ?",
    summaryPlaceholder: "Une lettre déchirée en quatre morceaux, écrite à la main.",
    fields: [
      {
        key: "found",
        label: "Où le trouve-t-on ?",
        question: "Où est-il caché et que faut-il faire pour le trouver ?",
        placeholder: "Sous le tapis, après avoir déplacé le fauteuil.",
        rows: 2,
      },
      {
        key: "use",
        label: "À quoi sert-il ?",
        question: "Quelle énigme débloque-t-il, ou quelle information donne-t-il ?",
        placeholder: "Donne le mot de passe LOUPE pour ouvrir le tiroir.",
        rows: 2,
      },
      {
        key: "truth",
        label: "Ce qu’il révèle de l’histoire",
        question: "Que comprend-on du passé ou des personnages en le regardant de près ?",
        placeholder: "L’écriture est celle du gardien, pas du professeur.",
        rows: 2,
      },
    ],
  },
};

export const KIND_ORDER: EntityKind[] = ["character", "place", "item"];

/** Questions guides pour la narration d’une scène (affichées dans l’inspecteur). */
export const SCENE_PROMPTS: string[] = [
  "Où sommes-nous et qu’est-ce qui attire le regard en premier ?",
  "Qu’entend-on, que sent-on ?",
  "Qui est présent, et que veut-il ?",
  "Quel indice des scènes précédentes fait écho ici ?",
  "Quelle tension pousse les joueurs à agir maintenant ?",
];
