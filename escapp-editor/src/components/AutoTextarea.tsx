import { TextareaHTMLAttributes, useCallback, useEffect, useLayoutEffect, useRef } from "react";

type AutoTextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "rows"> & {
  /** Référence vers l’élément, pour gérer le focus depuis l’extérieur. */
  elementRef?: (el: HTMLTextAreaElement | null) => void;
  minRows?: number;
};

/**
 * Zone de texte qui grandit avec son contenu : rien n’est jamais coupé et
 * aucune barre de défilement interne n’apparaît. Se recalcule aussi quand la
 * largeur change (le texte passe alors à la ligne autrement).
 */
export function AutoTextarea({ elementRef, minRows = 1, value, className = "", ...props }: AutoTextareaProps) {
  const localRef = useRef<HTMLTextAreaElement | null>(null);

  const resize = useCallback(() => {
    const el = localRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, []);

  useLayoutEffect(resize, [value, resize]);

  useEffect(() => {
    const el = localRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let lastWidth = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth !== lastWidth) {
        lastWidth = el.clientWidth;
        resize();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [resize]);

  return (
    <textarea
      {...props}
      ref={(el) => {
        localRef.current = el;
        elementRef?.(el);
      }}
      rows={minRows}
      value={value}
      className={`resize-none overflow-hidden ${className}`}
    />
  );
}
