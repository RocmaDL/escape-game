"use client";

import { useEffect, useState } from "react";

// Routeur interne du téléphone, porté par le hash (#/messages/t-avocat) :
// le bouton retour du navigateur marche, et une notification peut ouvrir un écran précis.

export function parseHash(h: string): string[] {
  return h.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
}

export function useRoute(): string[] {
  const [parts, setParts] = useState<string[]>(() => (typeof window === "undefined" ? [] : parseHash(window.location.hash)));
  useEffect(() => {
    const on = () => setParts(parseHash(window.location.hash));
    on();
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return parts;
}

let stack = 0;

export function go(path: string) {
  const h = path.startsWith("#") ? path : `#/${path.replace(/^\//, "")}`;
  if (window.location.hash === h || (h === "#/" && !window.location.hash)) return;
  stack++;
  window.location.hash = h;
}

function toHash(p: string) {
  return p.startsWith("#") ? p : `#/${p.replace(/^\//, "")}`;
}

/** Retour vers l’écran parent (remplace l’entrée courante : l’historique reste propre). */
export function back(parent: string) {
  window.location.replace(toHash(parent));
}

/** Fermer une vue ouverte par-dessus (pièce, visionneuse) : revient d’où l’on vient. */
export function close(fallback = "#/") {
  if (stack > 0) {
    stack--;
    window.history.back();
  } else {
    window.location.replace(toHash(fallback));
  }
}

