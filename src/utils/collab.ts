import { useState, useEffect, useRef, useCallback } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { CollabUser } from "@/types/escape-game";
import { getSupabase } from "@/utils/supabase";
import {
  MAX_PATCH_BYTES,
  Patch,
  SyncProject,
  SyncState,
  acceptFull,
  acceptRemote,
  createState,
  diffLocal,
  patchSize,
  sanitizePatch,
  stripEmbeddedMedia,
  toFullPatch,
} from "@/utils/collab-sync";

const USER_COLORS = ["#f97316", "#8b5cf6", "#ec4899", "#06b6d4", "#10b981", "#eab308"];
const RANDOM_NAMES = ["Camille", "Alexandre", "Morgane", "Sacha", "Sam", "Léa", "Maxime", "Robin"];

/**
 * solo        : pas de salon, on travaille seul
 * unavailable : un salon est demandé mais le service temps réel n’est pas configuré
 * connecting  : connexion au salon en cours
 * connected   : synchronisé avec le salon
 * error       : connexion impossible ou perdue
 */
export type CollabStatus = "solo" | "unavailable" | "connecting" | "connected" | "error";

type Options = {
  roomId: string | null;
  /** Dernier état local du projet (objet mémoïsé par l’appelant). */
  project: SyncProject;
  /** Applique à l’écran un patch distant déjà filtré. */
  onPatch: (patch: Patch) => void;
  /** Remplace tout le projet (arrivée dans un salon existant). */
  onFull: (project: SyncProject) => void;
  /** Message à afficher à la personne (ex. média trop lourd). */
  onNotice?: (message: string) => void;
};

type Presence = Pick<CollabUser, "id" | "name" | "color" | "avatar">;

const EMPTY_PROJECT: SyncProject = { title: "", nodes: [], edges: [], notesBlocks: [], entities: [], brief: {} };

const CURSOR_INTERVAL_MS = 80;
const FLUSH_INTERVAL_MS = 150;
const SYNC_FALLBACK_MS = 2500;

function loadLocalUser(): CollabUser {
  try {
    const stored = sessionStorage.getItem("escape-collab-user");
    if (stored) return JSON.parse(stored) as CollabUser;
  } catch {
    // sessionStorage indisponible : on tire une identité éphémère
  }
  const name = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
  const user: CollabUser = {
    id: `user-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    name,
    color: USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)],
    avatar: name[0],
    x: null,
    y: null,
    lastActive: Date.now(),
  };
  try {
    sessionStorage.setItem("escape-collab-user", JSON.stringify(user));
  } catch {
    // ignoré
  }
  return user;
}

export function useCollaboration({ roomId, project, onPatch, onFull, onNotice }: Options) {
  const [currentUser, setCurrentUser] = useState<CollabUser | null>(null);
  const [peers, setPeers] = useState<CollabUser[]>([]);
  const [status, setStatus] = useState<CollabStatus>("solo");
  const [synced, setSynced] = useState(false);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const stateRef = useRef<SyncState | null>(null);
  const syncedRef = useRef(false);
  const projectRef = useRef(project);
  const onPatchRef = useRef(onPatch);
  const onFullRef = useRef(onFull);
  const onNoticeRef = useRef(onNotice);
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCursorRef = useRef(0);

  useEffect(() => {
    projectRef.current = project;
    onPatchRef.current = onPatch;
    onFullRef.current = onFull;
    onNoticeRef.current = onNotice;
  });

  // Identité locale (propre à l’onglet)
  useEffect(() => {
    const timer = setTimeout(() => setCurrentUser(loadLocalUser()), 0);
    return () => clearTimeout(timer);
  }, []);

  // Envoi d’un patch en respectant la taille maximale d’un message temps réel
  const sendPatch = useCallback((patch: Patch) => {
    const channel = channelRef.current;
    const me = currentUser;
    if (!channel || !me) return;

    let toSend = patch;
    if (patchSize(toSend) > MAX_PATCH_BYTES) {
      const { patch: lighter, stripped } = stripEmbeddedMedia(toSend);
      toSend = lighter;
      if (stripped) {
        onNoticeRef.current?.(
          "Une image ou vidéo importée est trop lourde pour être partagée en direct. Utilisez plutôt un lien web."
        );
      }
    }

    const pieces: Patch[] =
      patchSize(toSend) > MAX_PATCH_BYTES && toSend.nodes
        ? [{ ...toSend, nodes: undefined }, ...toSend.nodes.map((n) => ({ nodes: [n] }))]
        : [toSend];

    for (const piece of pieces) {
      channel
        .send({ type: "broadcast", event: "patch", payload: { from: me.id, patch: piece } })
        .then((result) => {
          if (result !== "ok") {
            // Message perdu : on repart d’une mémoire vide pour tout renvoyer au prochain cycle
            stateRef.current = createState(EMPTY_PROJECT, 0);
          }
        })
        .catch(() => {
          stateRef.current = createState(EMPTY_PROJECT, 0);
        });
    }
  }, [currentUser]);

  // Connexion au salon
  useEffect(() => {
    if (!roomId) {
      const timer = setTimeout(() => {
        // Sans service temps réel configuré, inviter n’aurait aucun effet : on le dit d’emblée
        setStatus(getSupabase() ? "solo" : "unavailable");
        setPeers([]);
        setSynced(false);
      }, 0);
      return () => clearTimeout(timer);
    }
    const supabase = getSupabase();
    if (!supabase) {
      const timer = setTimeout(() => setStatus("unavailable"), 0);
      return () => clearTimeout(timer);
    }
    if (!currentUser) return;

    const me = currentUser;
    const channel = supabase.channel(`salon:${roomId}`, {
      config: { broadcast: { self: false, ack: false }, presence: { key: me.id } },
    });
    channelRef.current = channel;
    syncedRef.current = false;
    stateRef.current = null;

    const roster = new Map<string, CollabUser>();
    let rosterTimer: ReturnType<typeof setTimeout> | null = null;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let resyncPending = false;
    let hasBeenSubscribed = false;

    const publishRoster = () => {
      if (rosterTimer) return;
      rosterTimer = setTimeout(() => {
        rosterTimer = null;
        setPeers([...roster.values()]);
      }, 60);
    };

    const markSynced = () => {
      if (syncedRef.current) return;
      syncedRef.current = true;
      if (fallbackTimer) clearTimeout(fallbackTimer);
      setSynced(true);
    };

    channel
      .on("broadcast", { event: "patch" }, ({ payload }) => {
        const state = stateRef.current;
        if (!state || !payload || payload.from === me.id) return;
        const patch = sanitizePatch(payload.patch);
        if (!patch) return;
        const accepted = acceptRemote(state, patch);
        if (accepted) onPatchRef.current(accepted);
      })
      .on("broadcast", { event: "cursor" }, ({ payload }) => {
        if (!payload || payload.id === me.id) return;
        const peer = roster.get(payload.id);
        if (!peer) return;
        if (typeof payload.x === "number" && typeof payload.y === "number") {
          roster.set(payload.id, { ...peer, x: payload.x, y: payload.y, lastActive: Date.now() });
          publishRoster();
        }
      })
      .on("broadcast", { event: "sync-request" }, ({ payload }) => {
        const state = stateRef.current;
        if (!state || !syncedRef.current || !payload || payload.from === me.id) return;
        // Réponse décalée au hasard pour éviter que tout le monde réponde en même temps
        setTimeout(() => {
          const live = stateRef.current;
          if (!live) return;
          let full = toFullPatch(live, projectRef.current);
          if (patchSize(full) > MAX_PATCH_BYTES) full = stripEmbeddedMedia(full).patch;
          channel.send({
            type: "broadcast",
            event: "sync-state",
            payload: { from: me.id, to: payload.from, patch: full },
          });
        }, Math.random() * 250);
      })
      .on("broadcast", { event: "sync-state" }, ({ payload }) => {
        if (!payload || payload.to !== me.id) return;
        const patch = sanitizePatch(payload.patch);
        if (!patch) return;

        if (!syncedRef.current) {
          // Première arrivée : le salon fait foi
          const { project: incoming, state } = acceptFull(patch);
          stateRef.current = state;
          onFullRef.current(incoming);
          markSynced();
        } else if (resyncPending && stateRef.current) {
          // Reconnexion : on fusionne scène par scène, le plus récent gagne
          resyncPending = false;
          const accepted = acceptRemote(stateRef.current, patch);
          if (accepted) onPatchRef.current(accepted);
        }
      })
      .on("presence", { event: "sync" }, () => {
        const presence = channel.presenceState<Presence>();
        const seen = new Set<string>();
        for (const metas of Object.values(presence)) {
          for (const meta of metas) {
            if (meta.id === me.id) continue;
            seen.add(meta.id);
            if (!roster.has(meta.id)) {
              roster.set(meta.id, { ...meta, x: null, y: null, lastActive: Date.now() });
            }
          }
        }
        for (const id of [...roster.keys()]) if (!seen.has(id)) roster.delete(id);
        publishRoster();

        // Seul dans le salon : rien à attendre
        if (!syncedRef.current && seen.size === 0 && hasBeenSubscribed) markSynced();
      })
      .subscribe(async (subscription) => {
        if (subscription === "SUBSCRIBED") {
          setStatus("connected");
          const firstTime = !hasBeenSubscribed;

          if (firstTime) {
            // Mémoire et drapeau posés AVANT l’annonce de présence : l’événement
            // « sync » qui suit peut arriver avant la fin de l’appel track().
            hasBeenSubscribed = true;
            stateRef.current = createState(projectRef.current, 0);
            // Si des gens sont présents mais que personne ne répond, on démarre quand même.
            // Si personne n’est là, l’événement de présence nous déclare synchronisés tout de suite.
            fallbackTimer = setTimeout(markSynced, SYNC_FALLBACK_MS);
          } else {
            resyncPending = true;
          }

          await channel.track({ id: me.id, name: me.name, color: me.color, avatar: me.avatar });
          channel.send({ type: "broadcast", event: "sync-request", payload: { from: me.id } });
        } else if (subscription === "CHANNEL_ERROR" || subscription === "TIMED_OUT") {
          setStatus("error");
        } else if (subscription === "CLOSED") {
          setStatus("connecting");
        }
      });

    const connecting = setTimeout(() => setStatus("connecting"), 0);

    return () => {
      clearTimeout(connecting);
      if (rosterTimer) clearTimeout(rosterTimer);
      if (fallbackTimer) clearTimeout(fallbackTimer);
      if (flushTimerRef.current) {
        clearTimeout(flushTimerRef.current);
        flushTimerRef.current = null;
      }
      supabase.removeChannel(channel);
      channelRef.current = null;
      stateRef.current = null;
      syncedRef.current = false;
      setSynced(false);
      setPeers([]);
    };
  }, [roomId, currentUser]);

  // Diffusion des modifications locales (au plus une fois toutes les 150 ms)
  useEffect(() => {
    if (!roomId || !synced || status !== "connected") return;
    if (flushTimerRef.current) return;
    flushTimerRef.current = setTimeout(() => {
      flushTimerRef.current = null;
      const state = stateRef.current;
      if (!state || !syncedRef.current) return;
      const patch = diffLocal(state, projectRef.current, Date.now());
      if (patch) sendPatch(patch);
    }, FLUSH_INTERVAL_MS);
  }, [project, roomId, synced, status, sendPatch]);

  // Curseur (coordonnées de la toile, pas de l’écran)
  const broadcastCursor = useCallback(
    (x: number, y: number) => {
      const channel = channelRef.current;
      if (!currentUser || !channel || !syncedRef.current) return;
      const now = Date.now();
      if (now - lastCursorRef.current < CURSOR_INTERVAL_MS) return;
      lastCursorRef.current = now;
      channel.send({ type: "broadcast", event: "cursor", payload: { id: currentUser.id, x, y } });
    },
    [currentUser]
  );

  return { currentUser, peers, status, broadcastCursor };
}
