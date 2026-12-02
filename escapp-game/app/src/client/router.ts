"use client";

import { useEffect, useState } from "react";

// Routeur interne du téléphone, porté par le hash (#/messages/t-avocat) :
// le bouton retour du navigateur marche, et une notification peut ouvrir un écran précis.

export function parseHash(h: string): string[] {
  return h
    .replace(/^#\/?/, "")
    .split("/")
    .filter(Boolean)
    .map((seg) => {
      try {
        return decodeURIComponent(seg);
      } catch {
        return seg; // hash mal encodé : on garde le segment brut plutôt que de planter
      }
    });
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

// Chaque entrée poussée par `go` retient, dans son état d’historique, l’écran d’où l’on vient
// (`afwFrom`). `close` y revient : un simple compteur se désynchronisait (retour du navigateur,
// remplacements d’entrée) et renvoyait parfois sur une tout autre appli.
type AfwState = { afwFrom?: string; __NA?: boolean } | null;
const cur = () => window.location.hash || "#/";
// État interne du routeur Next.js (`__NA` et son arbre). Une entrée d’historique sans `__NA`
// ferait recharger la page au retour (popstate) : on le recopie sur chaque entrée marquée.
// Toutes les vues du téléphone sont la même page, donc le même arbre.
let nextBase: Record<string, unknown> | null = null;
function rememberNext() {
  const st = window.history.state as Record<string, unknown> | null;
  if (st?.__NA) nextBase = { __NA: st.__NA, __PRIVATE_NEXTJS_INTERNALS_TREE: st.__PRIVATE_NEXTJS_INTERNALS_TREE };
}

export function go(path: string) {
  const h = path.startsWith("#") ? path : `#/${path.replace(/^\//, "")}`;
  if (window.location.hash === h || (h === "#/" && !window.location.hash)) return;
  rememberNext();
  const from = cur();
  window.location.hash = h;
  if (!nextBase) return;
  try {
    // Sans URL : Next.js n’y voit pas de navigation ; `__NA` présent, il laisse passer tel quel.
    window.history.replaceState({ ...(window.history.state ?? {}), ...nextBase, afwFrom: from }, "");
  } catch {
    /* historique indisponible : `close` prendra le repli */
  }
}

/**
 * Retour à l’écran d’accueil, toujours sur la page 1 (iOS) : l’accueil reste monté sous les
 * applis et gardait le panneau quitté, d’où un retour sur la Bibliothèque d’apps.
 */
export function goHome() {
  window.dispatchEvent(new Event("afw:home"));
  go("#/");
}

function toHash(p: string) {
  return p.startsWith("#") ? p : `#/${p.replace(/^\//, "")}`;
}

/** Retour vers l’écran parent (remplace l’entrée courante : l’historique reste propre). */
export function back(parent: string) {
  window.location.replace(toHash(parent));
}

/** Écran d’où l’on a ouvert l’écran courant (null s’il n’a pas été ouvert par `go`). */
export function openerOf(): string | null {
  const from = (window.history.state as AfwState)?.afwFrom;
  return typeof from === "string" ? from : null;
}

/**
 * Fermer une vue ouverte par-dessus (pièce, visionneuse) : revient d’où l’on vient. Si l’entrée
 * précédente n’est pas celle attendue (historique modifié entre-temps), on la corrige ; sans
 * origine connue, on va au repli.
 */
export function close(fallback = "#/") {
  const from = openerOf();
  if (!from) {
    window.location.replace(toHash(fallback));
    return;
  }
  let guard: ReturnType<typeof setTimeout> | null = null;
  const check = () => {
    window.removeEventListener("popstate", check);
    if (guard) clearTimeout(guard);
    if (cur() !== from) window.location.replace(from);
  };
  window.addEventListener("popstate", check);
  // Sans entrée précédente, history.back() ne déclenche rien : on ne laisse pas l’écouteur traîner.
  guard = setTimeout(check, 400);
  window.history.back();
}
