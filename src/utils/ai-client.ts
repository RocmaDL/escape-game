import { useEffect, useState } from "react";

export type SuggestRequest = {
  kind: "brief" | "entity" | "scene" | "relation" | "free";
  label: string;
  question?: string;
  current?: string;
  instruction?: string;
  context: string;
};

export type SuggestResult = { ok: true; text: string } | { ok: false; error: string };

export async function requestSuggestion(req: SuggestRequest): Promise<SuggestResult> {
  try {
    const { context, ...task } = req;
    const res = await fetch("/api/suggest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task, context }),
    });
    const data = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
    if (res.ok && data.text) return { ok: true, text: data.text };
    return { ok: false, error: data.error || "Impossible d’obtenir une suggestion pour le moment." };
  } catch {
    return { ok: false, error: "Connexion impossible. Vérifiez votre réseau et réessayez." };
  }
}

// Un seul test de disponibilité par chargement de page, partagé par tous les boutons
let statusPromise: Promise<boolean> | null = null;

function fetchAiStatus(): Promise<boolean> {
  statusPromise ??= fetch("/api/suggest", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: "status" }),
  })
    .then((res) => res.json())
    .then((data: { enabled?: boolean }) => Boolean(data.enabled))
    .catch(() => false);
  return statusPromise;
}

/** true quand le serveur a une clé d’IA ; false tant que la réponse n’est pas arrivée. */
export function useAiEnabled(): boolean {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let alive = true;
    fetchAiStatus().then((value) => {
      if (alive) setEnabled(value);
    });
    return () => {
      alive = false;
    };
  }, []);
  return enabled;
}
