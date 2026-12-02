"use client";

import { useEffect, useRef, useState } from "react";

// Dernier toucher du joueur, pour ne pas déplacer ce qu’il est en train de viser :
// bannières différées, listes qui ne se réordonnent pas sous le doigt.

let last = 0;
if (typeof window !== "undefined") window.addEventListener("pointerdown", () => (last = Date.now()), { capture: true, passive: true });

export const lastTouchAt = () => last;

const HOLD_MS = 1500;

/**
 * Garde l’ordre affiché d’une liste pendant 1,5 s après un toucher, puis applique le nouvel ordre.
 * Une ligne apparue entre-temps se place en bas, et remonte au moment de la mise à jour.
 */
export function useStableOrder<T>(rows: T[], key: (r: T) => string): T[] {
  const shown = useRef<string[]>([]);
  const [, refresh] = useState(0);
  const held = Date.now() - last < HOLD_MS && shown.current.length > 0;
  let out = rows;
  if (held) {
    const pos = new Map(shown.current.map((k, i) => [k, i]));
    out = [...rows].sort((a, b) => (pos.get(key(a)) ?? Infinity) - (pos.get(key(b)) ?? Infinity));
  }
  const order = out.map(key);
  useEffect(() => {
    shown.current = order;
    if (!held) return;
    const t = setTimeout(() => refresh((x) => x + 1), HOLD_MS - (Date.now() - last) + 30);
    return () => clearTimeout(t);
  });
  return out;
}
