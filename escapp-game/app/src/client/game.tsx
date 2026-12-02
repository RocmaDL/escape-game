"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { batteryLevel, fictionMinutes, fmtClock } from "@/shared/clock";
import type { ActionResult, ClientAction, ClientState } from "@/shared/types";
import { api, type Identity } from "./identity";

export type Conn = "connecting" | "open" | "lost";

export interface Toast {
  id: string;
  text: string;
  tone?: "ok" | "bad" | "info";
  link?: string;
}

interface GameCtx {
  state: ClientState;
  identity: Identity;
  conn: Conn;
  missed: number;
  clearMissed: () => void;
  act: (a: ClientAction) => Promise<ActionResult>;
  media: (id: string) => string;
  now: () => number;
  seen: Record<string, number>;
  markSeen: (key: string, t?: number) => void;
  toasts: Toast[];
  toast: (t: Omit<Toast, "id">) => void;
  dismissToast: (id: string) => void;
  mountedAt: number;
}

const Ctx = createContext<GameCtx | null>(null);

/** Onglet caché au-delà de ce délai : le flux du serveur est fermé jusqu’au retour. */
const HIDDEN_CLOSE_MS = 30_000;

export function useGame() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useGame hors GameProvider");
  return c;
}

export function useGameMaybe() {
  return useContext(Ctx);
}

interface Props {
  identity: Identity;
  onUnauthorized: () => void;
  fallback: ReactNode;
  children: ReactNode;
}

export function GameProvider({ identity, onUnauthorized, fallback, children }: Props) {
  const [state, setState] = useState<ClientState | null>(null);
  const [conn, setConn] = useState<Conn>("connecting");
  const [missed, setMissed] = useState(0);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const offset = useRef(0);
  const lastJournalLen = useRef<number | null>(null);
  const wasLost = useRef(false);
  const [mountedAt] = useState(() => Date.now());
  const seenKey = `afw:seen:${identity.code}:${identity.playerId}`;
  const [seen, setSeen] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem(seenKey) ?? "{}");
    } catch {
      return {};
    }
  });

  useEffect(() => {
    let es: EventSource | null = null;
    let closed = false;
    let retry: ReturnType<typeof setTimeout> | null = null;
    let lostTimer: ReturnType<typeof setTimeout> | null = null;
    // Onglet caché depuis longtemps : le flux est fermé, puis rouvert au retour. En HTTP/1.1, un
    // navigateur n’ouvre que six connexions par serveur ; des onglets oubliés de la même partie
    // les gardaient toutes, et un rechargement restait sur « Connexion à la partie » (partie à
    // l’aveugle). Le serveur renvoie l’état complet à la reconnexion : rien n’est perdu.
    let paused = false;
    let hideTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      if (closed || paused) return;
      es = new EventSource(`/api/games/${identity.code}/stream?t=${encodeURIComponent(identity.token)}`);
      es.addEventListener("state", (ev) => {
        const s = JSON.parse((ev as MessageEvent).data) as ClientState;
        offset.current = s.serverNow - Date.now();
        if (lostTimer) {
          clearTimeout(lostTimer);
          lostTimer = null;
        }
        if (wasLost.current && lastJournalLen.current !== null) {
          const diff = Math.max(0, s.journal.length - lastJournalLen.current);
          setMissed(diff);
          wasLost.current = false;
        }
        lastJournalLen.current = s.journal.length;
        // L’événement arrive hors de React : on peint tout de suite, sinon la
        // mise à jour peut rester en file et l’écran reste sur « Connexion ».
        flushSync(() => {
          setState(s);
          setConn("open");
        });
      });
      es.onerror = () => {
        if (closed || paused) return;
        es?.close();
        // Courte coupure : on ne montre le bandeau qu’après 2,5 s.
        if (!lostTimer) {
          lostTimer = setTimeout(() => {
            setConn("lost");
            wasLost.current = true;
          }, 2500);
        }
        // Vérifie qu’on est encore joueur (sinon : écran de reprise).
        fetch(`/api/games/${identity.code}/action`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-player-token": identity.token },
          body: JSON.stringify({ type: "noop" }),
        })
          .then((r) => {
            if (r.status === 401 || r.status === 404) {
              closed = true;
              onUnauthorized();
            }
          })
          .catch(() => {});
        retry = setTimeout(connect, 1500);
      };
    };
    connect();
    const onOnline = () => {
      es?.close();
      connect();
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (hideTimer) clearTimeout(hideTimer);
        hideTimer = setTimeout(() => {
          hideTimer = null;
          paused = true;
          es?.close();
          if (retry) clearTimeout(retry);
          if (lostTimer) clearTimeout(lostTimer);
          lostTimer = null;
        }, HIDDEN_CLOSE_MS);
        return;
      }
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = null;
      if (paused) {
        paused = false;
        connect();
      }
    };
    // Page quittée (rechargement, navigation) : la connexion est rendue tout de suite.
    const onPageHide = () => es?.close();
    // Page rendue par le cache d’historique : on rouvre le flux fermé en partant.
    const onPageShow = (e: PageTransitionEvent) => {
      if (!e.persisted || paused) return;
      es?.close();
      connect();
    };
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      closed = true;
      es?.close();
      if (retry) clearTimeout(retry);
      if (lostTimer) clearTimeout(lostTimer);
      if (hideTimer) clearTimeout(hideTimer);
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [identity.code, identity.token, onUnauthorized]);

  const toast = useCallback((t: Omit<Toast, "id">) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((ts) => [...ts.slice(-2), { ...t, id }]);
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 3800);
  }, []);

  const act = useCallback(
    async (a: ClientAction): Promise<ActionResult> => {
      if (conn === "lost") {
        return { ok: false, error: "offline", message: "Connexion perdue : action en attente du réseau." };
      }
      const res = await api<{ data?: unknown }>(`/api/games/${identity.code}/action`, { method: "POST", body: JSON.stringify(a), token: identity.token });
      if (!res.ok && res.error === "unauthorized") onUnauthorized();
      return res as ActionResult;
    },
    [conn, identity.code, identity.token, onUnauthorized],
  );

  const markSeen = useCallback(
    (key: string, t?: number) => {
      setSeen((s) => {
        const v = t ?? Date.now() + offset.current;
        if ((s[key] ?? 0) >= v) return s;
        const next = { ...s, [key]: v };
        try {
          localStorage.setItem(seenKey, JSON.stringify(next));
        } catch {
          /* rien */
        }
        return next;
      });
    },
    [seenKey],
  );

  const value = useMemo<GameCtx | null>(() => {
    if (!state) return null;
    return {
      state,
      identity,
      conn,
      missed,
      clearMissed: () => setMissed(0),
      act,
      media: (id: string) => `/api/games/${identity.code}/media/${id}?t=${encodeURIComponent(identity.token)}&v=2`,
      now: () => Date.now() + offset.current,
      seen,
      markSeen,
      toasts,
      toast,
      dismissToast: (id: string) => setToasts((ts) => ts.filter((x) => x.id !== id)),
      mountedAt,
    };
  }, [state, identity, conn, missed, act, seen, markSeen, toasts, toast, mountedAt]);

  if (!value) return <>{fallback}</>;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// ——— petits hooks

export function useTicker(ms: number) {
  const [, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((n) => n + 1), ms);
    return () => clearInterval(t);
  }, [ms]);
}

// Règle : aucun `new Date()` n’est affiché dans la fiction. L’heure d’un instant serveur
// passe par `fictionTime` (ou `fictionMin` pour calculer), qui suit les sauts d’horloge.

/** Minutes de fiction depuis minuit (samedi 28 novembre) à l’instant serveur `t`. */
export function fictionMin(state: ClientState, t: number): number {
  return fictionMinutes(state.startedAt, state.clock, t);
}

/** Heure de la fiction « H:MM » à l’instant serveur `t` (7:02 au lancement, 9:00 à l’audience). */
export function fictionTime(state: ClientState, t: number): string {
  return fmtClock(fictionMin(state, t));
}

/** Batterie affichée : 1 % au lancement, charge lente, pleine après le saut de l’audience. */
export function battery(state: ClientState, now: number): number {
  return batteryLevel(state.startedAt, state.clock, now);
}

export function playerById(state: ClientState, id: string | null | undefined) {
  return state.players.find((p) => p.id === id) ?? null;
}

/** Enregistre une consultation (une fois par onglet et par pièce). */
const viewedOnce = new Set<string>();
export function useView(ref: string | null | undefined) {
  const { act, identity } = useGame();
  useEffect(() => {
    if (!ref) return;
    const k = `${identity.code}:${identity.playerId}:${ref}`;
    if (viewedOnce.has(k)) return;
    viewedOnce.add(k);
    void act({ type: "view", ref });
  }, [ref, act, identity.code, identity.playerId]);
}
