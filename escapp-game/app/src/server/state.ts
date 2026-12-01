import "server-only";
import type { ClockJump } from "@/shared/clock";
import type {
  CallLine,
  CallLogEntry,
  ChatMsg,
  FictionNotif,
  GameStatus,
  JournalEntry,
  MsgItem,
} from "@/shared/types";

export interface Player {
  id: string;
  name: string;
  color: number;
  tokenHash: string;
  joinedAt: number;
  lastSeen: number;
  left?: boolean;
}

export interface CallState {
  id: string;
  contact: string;
  direction: "in" | "out";
  state: "ringing" | "active" | "ended";
  leaderId: string | null;
  startedAt: number;
  answeredAt?: number;
  endedAt?: number;
  endedReason?: "hangup" | "missed" | "declined" | "done";
  lines: CallLine[];
  options: { id: string; label: string }[];
  input?: { placeholder: string } | null;
  turn: number;
  leaderLostSince?: number;
}

export interface Scheduled {
  id: string;
  at: number;
  trigger: string;
  step: number;
  /** Message dynamique à livrer (réponse de l’avocat, d’un contact). */
  dyn?: MsgItem;
  /** Drapeau ou enveloppe à appliquer avec ce message. */
  after?: { open?: number; flag?: string; trial?: boolean; by?: string };
}

export interface PushSub {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface GameState {
  v: 1;
  code: string;
  createdAt: number;
  updatedAt: number;
  version: number;
  status: GameStatus;
  startedAt: number | null;
  endedAt: number | null;
  /** Sauts de l’horloge de la fiction (audience, fin). Voir shared/clock.ts. */
  clock: ClockJump[];
  players: Player[];
  phoneUnlocked: boolean;
  unlockedBy: string | null;
  unlockedAt: number | null;
  envelopes: Record<string, { by: string | null; at: number }>;
  flags: Record<string, number>;
  delivered: Record<string, number>;
  solved: Record<string, { by: string; value: string; t: number }>;
  hints: Record<string, number>;
  dynItems: Record<string, MsgItem>;
  journal: JournalEntry[];
  chat: ChatMsg[];
  call: CallState | null;
  callLog: CallLogEntry[];
  scheduled: Scheduled[];
  views: Record<string, string[]>;
  notifications: FictionNotif[];
  typing: Record<string, number>;
  lastAutoReply: Record<string, number>;
  deposition: {
    step: number;
    draft: Record<string, string>;
    attempts: number;
    solved: boolean;
    lastVerdict?: { t: number; kind: "fausse-fin" | "rejet"; text: string; by: string };
  };
  profilesSeen: string[];
  push: Record<string, PushSub[]>;
  stats: { codesTried: number; codesWrong: number; calls: number };
  seq: number;
}

export function newGame(code: string, now: number): GameState {
  return {
    v: 1,
    code,
    createdAt: now,
    updatedAt: now,
    version: 1,
    status: "lobby",
    startedAt: null,
    endedAt: null,
    clock: [],
    players: [],
    phoneUnlocked: false,
    unlockedBy: null,
    unlockedAt: null,
    envelopes: {},
    flags: {},
    delivered: {},
    solved: {},
    hints: {},
    dynItems: {},
    journal: [],
    chat: [],
    call: null,
    callLog: [],
    scheduled: [],
    views: {},
    notifications: [],
    typing: {},
    lastAutoReply: {},
    deposition: { step: -1, draft: {}, attempts: 0, solved: false },
    profilesSeen: [],
    push: {},
    stats: { codesTried: 0, codesWrong: 0, calls: 0 },
    seq: 0,
  };
}

export function nextId(game: GameState, prefix: string): string {
  game.seq += 1;
  return `${prefix}${game.seq.toString(36)}`;
}

export function activePlayers(game: GameState): Player[] {
  return game.players.filter((p) => !p.left);
}
