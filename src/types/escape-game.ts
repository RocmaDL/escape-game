import { Edge, Node } from "@xyflow/react";

export type SceneKind = "Start" | "Enigme" | "Branche" | "Fin";

export type PuzzleType =
  | "code"
  | "padlock"
  | "puzzle_pieces"
  | "switches"
  | "fouille"
  | "logique"
  | "manipulation";

export type ScenePuzzle = {
  id: string;
  title: string;
  prompt: string; // Ce que les joueurs doivent accomplir
  type: PuzzleType; // Type d'interaction
  answer: string; // Code secret, mot-clé ou combinaison finale
  hints: string[]; // [Indice léger, Indice guidé]
  explanation: string; // Solution détaillée pour le maître du jeu
  puzzlePieces?: string[]; // Pour type "puzzle_pieces" : liste des morceaux de phrase ou fragments dans le bon ordre
  switchCount?: number; // Pour type "switches" : nombre de leviers (ex: 4)
  switchTarget?: string; // Pour type "switches" : motif binaire attendu (ex: "1011")
};

export type SceneItem = {
  id: string;
  name: string;
  description: string;
  category: "cle" | "document" | "cadenas" | "objet";
};

export type SceneData = {
  label: string;
  kind: SceneKind;
  meta: string;
  color: string;
  story: string; // Narration / immersion affichée en mode joueur
  durationMinutes: number;
  mediaType?: "image" | "video";
  mediaUrl?: string; // URL web ou base64 data URL
  mediaCaption?: string;
  puzzle?: ScenePuzzle;
  items: SceneItem[];
};

export type SceneNode = Node<SceneData>;

export type NotionBlock = {
  id: string;
  type: "h1" | "h2" | "paragraph" | "todo" | "callout" | "divider";
  content: string;
  checked?: boolean;
};

export type EscapeGameProject = {
  id?: string;
  title: string;
  pitch: string;
  targetDuration: number;
  nodes: SceneNode[];
  edges: Edge[];
  notesBlocks?: NotionBlock[];
};

export type DiagnosticIssue = {
  id: string;
  type: "error" | "warning" | "tip";
  title: string;
  message: string;
  nodeId?: string;
};

export type DiagnosticReport = {
  score: number; // 0 à 100
  totalEstimatedMinutes: number;
  hasStart: boolean;
  hasEnd: boolean;
  orphanCount: number;
  deadEndCount: number;
  puzzlesWithoutHintsCount: number;
  puzzlesWithoutCodeCount: number;
  issues: DiagnosticIssue[];
};

export type GameTemplate = {
  id: string;
  name: string;
  badge: string;
  description: string;
  duration: number;
  difficulty: "Débutant" | "Intermédiaire";
  project: {
    title: string;
    pitch: string;
    targetDuration: number;
    nodes: SceneNode[];
    edges: Edge[];
    notesBlocks?: NotionBlock[];
  };
};

export type CollabUser = {
  id: string;
  name: string;
  color: string;
  avatar: string;
  /** Position du curseur en coordonnées de la toile (null = pas encore vu). */
  x: number | null;
  y: number | null;
  lastActive: number;
  activeNodeId?: string | null;
};
