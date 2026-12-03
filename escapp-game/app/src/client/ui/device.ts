// Vrai téléphone ou cadre sur ordinateur.
//
// La classe « on-phone » est posée sur <html> avant le premier rendu par app/layout.tsx (écran
// tactile étroit). Sur un vrai téléphone, iOS ou Android garde ses propres gestes sur les bords de
// l’écran : ceux du jPhone partent de sa barre d’état et de sa barre blanche, placées plus à
// l’intérieur (voir globals.css).

/** Vrai téléphone (et aperçu ?vue=safari sur ordinateur). */
export function onPhone(): boolean {
  return typeof document !== "undefined" && document.documentElement.classList.contains("on-phone");
}

let insets: { t: number; b: number } | null = null;

/**
 * Marges de l’encoche et de la barre d’accueil du vrai téléphone, en pixels. Mesurées sur
 * --safe-t et --safe-b (et non directement sur env()) : un test peut ainsi simuler un iPhone.
 */
export function safeInsets(): { t: number; b: number } {
  if (insets) return insets;
  if (typeof document === "undefined") return { t: 0, b: 0 };
  const p = document.createElement("div");
  p.style.cssText = "position:fixed;left:0;top:0;width:1px;padding-top:var(--safe-t);padding-bottom:var(--safe-b);visibility:hidden;pointer-events:none";
  document.body.appendChild(p);
  const cs = getComputedStyle(p);
  insets = { t: parseFloat(cs.paddingTop) || 0, b: parseFloat(cs.paddingBottom) || 0 };
  p.remove();
  return insets;
}

if (typeof window !== "undefined") window.addEventListener("resize", () => (insets = null));
