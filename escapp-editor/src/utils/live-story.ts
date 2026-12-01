"use client";

import { useEffect, useRef } from "react";
import type { SyncProject } from "@/utils/collab-sync";

// Mode « histoire » : l’éditeur affiche le projet généré depuis le document de
// conception (public/story/afterwork.json) et se met à jour tout seul quand
// ce fichier change. Activé par l’adresse ?histoire=afterwork.

type SortieHistoire = { version: string; generatedAt: string; project: SyncProject };

type Options = {
  enabled: boolean;
  onProject: (project: SyncProject) => void;
  onNotice: (message: string) => void;
  intervalMs?: number;
};

export function useLiveStory({ enabled, onProject, onNotice, intervalMs = 15000 }: Options) {
  const versionRef = useRef<string | null>(null);
  const onProjectRef = useRef(onProject);
  const onNoticeRef = useRef(onNotice);

  useEffect(() => {
    onProjectRef.current = onProject;
    onNoticeRef.current = onNotice;
  }, [onProject, onNotice]);

  useEffect(() => {
    if (!enabled) return;
    let arrete = false;

    const verifier = async () => {
      try {
        const reponse = await fetch(`/story/afterwork.json?t=${Date.now()}`, { cache: "no-store" });
        if (!reponse.ok) return;
        const data = (await reponse.json()) as SortieHistoire;
        if (arrete || !data?.version || !data.project) return;
        if (data.version === versionRef.current) return;
        const premiere = versionRef.current === null;
        versionRef.current = data.version;
        onProjectRef.current(data.project);
        const heure = new Date(data.generatedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
        onNoticeRef.current(
          premiere
            ? `Histoire « L’Afterwork » chargée (version ${data.version}). Elle se met à jour toute seule.`
            : `Histoire mise à jour à ${heure} (version ${data.version}).`
        );
      } catch {
        // Fichier absent ou illisible : on réessaiera au prochain passage
      }
    };

    verifier();
    const timer = setInterval(verifier, intervalMs);
    return () => {
      arrete = true;
      clearInterval(timer);
    };
  }, [enabled, intervalMs]);
}
