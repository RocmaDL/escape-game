import { useState, useEffect, useRef, useCallback } from "react";
import { CollabUser } from "@/types/escape-game";

const USER_COLORS = [
  "#f97316", // Orange
  "#8b5cf6", // Violet
  "#ec4899", // Rose
  "#06b6d4", // Cyan
  "#10b981", // Émeraude
  "#eab308", // Ambre
];

const RANDOM_NAMES = [
  "Camille",
  "Alexandre",
  "Morgane",
  "Sacha",
  "Sam",
  "Léa",
  "Maxime",
  "Robin",
];

export function useCollaboration(onSyncProject?: (data: unknown) => void) {
  const [currentUser, setCurrentUser] = useState<CollabUser | null>(null);
  const [peers, setPeers] = useState<Record<string, CollabUser>>({});
  const channelRef = useRef<BroadcastChannel | null>(null);
  const lastSentRef = useRef<number>(0);

  // Initialisation de l'utilisateur local
  useEffect(() => {
    let saved = null;
    try {
      const stored = sessionStorage.getItem("escape-collab-user");
      if (stored) saved = JSON.parse(stored);
    } catch {
      // Ignore
    }

    if (!saved) {
      const randomIdx = Math.floor(Math.random() * RANDOM_NAMES.length);
      const randomColor = USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)];
      saved = {
        id: `user-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: RANDOM_NAMES[randomIdx],
        color: randomColor,
        avatar: RANDOM_NAMES[randomIdx][0],
        x: 0,
        y: 0,
        lastActive: Date.now(),
      };
      try {
        sessionStorage.setItem("escape-collab-user", JSON.stringify(saved));
      } catch {
        // Ignore
      }
    }

    const initTimer = setTimeout(() => {
      setCurrentUser(saved);
    }, 0);

    // Initialisation du canal BroadcastChannel
    const channel = new BroadcastChannel("chambre-noire-collab-v1");
    channelRef.current = channel;

    channel.onmessage = (event) => {
      const { type, payload } = event.data;

      if (type === "CURSOR_MOVE") {
        if (payload.id !== saved.id) {
          setPeers((prev) => ({
            ...prev,
            [payload.id]: {
              ...payload,
              lastActive: Date.now(),
            },
          }));
        }
      } else if (type === "USER_LEAVE") {
        setPeers((prev) => {
          const next = { ...prev };
          delete next[payload.id];
          return next;
        });
      } else if (type === "PROJECT_UPDATE") {
        if (payload.senderId !== saved.id && onSyncProject) {
          onSyncProject(payload.project);
        }
      }
    };

    // Nettoyage des pairs inactifs après 5 secondes
    const cleanupInterval = setInterval(() => {
      const now = Date.now();
      setPeers((prev) => {
        let changed = false;
        const next: Record<string, CollabUser> = {};
        Object.entries(prev).forEach(([id, peer]) => {
          if (now - peer.lastActive < 6000) {
            next[id] = peer;
          } else {
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    }, 2000);

    return () => {
      clearTimeout(initTimer);
      clearInterval(cleanupInterval);
      if (channelRef.current && saved) {
        channelRef.current.postMessage({
          type: "USER_LEAVE",
          payload: { id: saved.id },
        });
        channelRef.current.close();
      }
    };
  }, [onSyncProject]);

  // Diffusion de la position de la souris
  const broadcastCursor = useCallback(
    (x: number, y: number, activeNodeId?: string | null) => {
      if (!currentUser || !channelRef.current) return;

      const now = Date.now();
      if (now - lastSentRef.current < 35) return; // Limiter à ~30fps
      lastSentRef.current = now;

      channelRef.current.postMessage({
        type: "CURSOR_MOVE",
        payload: {
          ...currentUser,
          x,
          y,
          activeNodeId,
          lastActive: now,
        },
      });
    },
    [currentUser]
  );

  // Diffusion des modifications du projet
  const broadcastProjectUpdate = useCallback(
    (project: unknown) => {
      if (!currentUser || !channelRef.current) return;
      channelRef.current.postMessage({
        type: "PROJECT_UPDATE",
        payload: {
          senderId: currentUser.id,
          project,
        },
      });
    },
    [currentUser]
  );

  return {
    currentUser,
    peers: Object.values(peers),
    broadcastCursor,
    broadcastProjectUpdate,
  };
}
