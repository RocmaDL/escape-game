"use client";

/**
 * Alertes système façon iOS (audit 01, SYS-110) : ce que dit la fiction passe par des
 * alertes, des feuilles d’actions et des petits panneaux (HUD), jamais par la bulle de la
 * couche « jeu ». `toast()` (game.tsx) reste réservé aux événements de partie (actions des
 * autres joueurs, codes, enveloppes).
 *
 * Les trois fonctions s’appellent de n’importe où (pas de hook), une fois <AlertHost />
 * monté (GameRoot le fait). Elles renvoient une promesse ; inutile de l’attendre si le
 * choix n’importe pas.
 *
 *   // Alerte centrée (270 px, matériau flouté). Renvoie l’`id` du bouton touché,
 *   // ou null si elle est fermée sans choix (Échap).
 *   const choix = await sysAlert({
 *     title: "Supprimer ce message ?",
 *     message: "Il restera dans « Supprimés récemment » pendant 30 jours.",
 *     actions: [
 *       { id: "annuler", label: "Annuler", style: "cancel" },
 *       { id: "supprimer", label: "Supprimer", style: "destructive" },
 *     ],
 *   });
 *   sysAlert({ title: "Échec de l’appel", message: "…" });   // un seul bouton « OK » par défaut
 *
 *   // Alerte avec un champ de saisie : renvoie { id, value }.
 *   const { id, value } = await sysPrompt({ title: "Nouveau dossier", input: { placeholder: "Nom" },
 *     actions: [{ id: "annuler", label: "Annuler", style: "cancel" }, { id: "ok", label: "Enregistrer", bold: true }] });
 *
 *   // Feuille d’actions (bas de l’écran). Le bouton « Annuler » est ajouté seul, à part ;
 *   // toucher le fond ou « Annuler » renvoie null.
 *   const r = await actionSheet({
 *     title: "Répondre par message",          // facultatif (petit texte gris)
 *     actions: [
 *       { id: "gav", label: "Je ne peux pas parler, je suis en garde à vue." },
 *       { id: "perso", label: "Personnaliser…" },
 *     ],
 *   });
 *
 *   // Petit panneau éphémère (1,6 s) en haut de l’écran : pictogramme + une ligne.
 *   hud({ icon: "check", text: "Copié" });
 *   hud({ icon: "bell", text: "Silencieux", sub: "Désactivé", style: "center", duration: 1200 });
 *
 * Essai en développement : `window.__afwAlert.sysAlert({ title: "…" })` dans la console.
 *
 * Libellés : ceux d’iOS, sobres (« OK », « Annuler », « Supprimer »). L’humour vit dans
 * `message`, jamais dans les boutons ni dans les titres système. Les textes passent par
 * `typo()` (espaces insécables).
 */
import "./alert.css";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Ico } from "./icons";
import { typo } from "./typo";

export interface AlertAction {
  id: string;
  label: string;
  /** « cancel » : en gras, en bas d’une pile ; « destructive » : en rouge. */
  style?: "default" | "cancel" | "destructive";
  /** Bouton préféré, en gras (iOS : `preferredAction`). */
  bold?: boolean;
  disabled?: boolean;
}

export interface SysAlertOptions {
  title: string;
  message?: ReactNode;
  /** Par défaut : un seul bouton « OK ». */
  actions?: AlertAction[];
}

export interface SysPromptOptions extends SysAlertOptions {
  input: { placeholder?: string; value?: string; secure?: boolean };
}

export interface ActionSheetOptions {
  title?: string;
  message?: ReactNode;
  actions: AlertAction[];
  /** Libellé du bouton d’annulation séparé (par défaut « Annuler » ; false pour l’enlever). */
  cancel?: string | false;
}

export type HudIcon = "check" | "x" | "copy" | "bell" | "lock" | "phone" | "info" | "send" | "wifi" | "signal" | "plane" | "moon" | "bluetooth" | "screen" | "speaker" | (string & {});

export interface HudOptions {
  icon?: HudIcon;
  text: string;
  sub?: string;
  /** « pill » (défaut) : capsule en haut, sous la Dynamic Island ; « center » : carré au centre. */
  style?: "pill" | "center";
  /** Durée d’affichage en ms (défaut 1 600). */
  duration?: number;
}

// ————————————————————————————————— petit magasin, hors React

type Entry =
  | { k: "alert"; key: number; o: SysAlertOptions; input?: SysPromptOptions["input"]; done: (id: string | null, value: string) => void }
  | { k: "sheet"; key: number; o: ActionSheetOptions; done: (id: string | null) => void };

interface Store {
  queue: Entry[];
  hud: (HudOptions & { key: number }) | null;
}

let store: Store = { queue: [], hud: null };
let seq = 0;
const listeners = new Set<() => void>();
const emit = (next: Store) => {
  store = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

const OK: AlertAction[] = [{ id: "ok", label: "OK", bold: true }];

/** Alerte centrée iOS. Renvoie l’id du bouton touché, ou null (fermée sans choix). */
export function sysAlert(o: SysAlertOptions): Promise<string | null> {
  return new Promise((resolve) => {
    emit({ ...store, queue: [...store.queue, { k: "alert", key: ++seq, o, done: (id) => resolve(id) }] });
  });
}

/** Alerte iOS avec un champ de saisie. Renvoie l’id du bouton et le texte saisi. */
export function sysPrompt(o: SysPromptOptions): Promise<{ id: string | null; value: string }> {
  return new Promise((resolve) => {
    emit({ ...store, queue: [...store.queue, { k: "alert", key: ++seq, o, input: o.input, done: (id, value) => resolve({ id, value }) }] });
  });
}

/** Feuille d’actions iOS. Renvoie l’id choisi, ou null (Annuler, fond, Échap). */
export function actionSheet(o: ActionSheetOptions): Promise<string | null> {
  return new Promise((resolve) => {
    emit({ ...store, queue: [...store.queue, { k: "sheet", key: ++seq, o, done: (id) => resolve(id) }] });
  });
}

let hudTimer: ReturnType<typeof setTimeout> | null = null;
/** Petit panneau éphémère façon iOS (« ✓ Copié »). Un nouveau HUD remplace le précédent. */
export function hud(o: HudOptions): void {
  if (hudTimer) clearTimeout(hudTimer);
  const key = ++seq;
  emit({ ...store, hud: { ...o, key } });
  hudTimer = setTimeout(() => {
    if (store.hud?.key === key) emit({ ...store, hud: null });
  }, o.duration ?? 1600);
}

/** Ferme tout (changement d’écran, fin de partie). Les promesses en attente renvoient null. */
export function dismissAllAlerts() {
  for (const e of store.queue) {
    if (e.k === "alert") e.done(null, "");
    else e.done(null);
  }
  emit({ queue: [], hud: null });
}

function close(key: number) {
  emit({ ...store, queue: store.queue.filter((e) => e.key !== key) });
}

// ————————————————————————————————— rendu

const t = (s: ReactNode) => (typeof s === "string" ? typo(s) : s);

/** À monter une fois, dans le cadre du téléphone (GameRoot). */
export function AlertHost() {
  const s = useSyncExternalStore(subscribe, () => store, () => store);
  // En développement seulement : window.__afwAlert.sysAlert({ … }) depuis la console ou un
  // script de capture, pour essayer les trois primitives sans passer par une appli.
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    (window as unknown as { __afwAlert?: unknown }).__afwAlert = { sysAlert, sysPrompt, actionSheet, hud };
  }, []);
  const top = s.queue[0];
  return (
    <>
      {top?.k === "alert" && <AlertView key={top.key} e={top} />}
      {top?.k === "sheet" && <SheetView key={top.key} e={top} />}
      {s.hud && <HudView key={s.hud.key} o={s.hud} />}
    </>
  );
}

function useLeave(ms: number) {
  const [leaving, setLeaving] = useState(false);
  const leave = (then: () => void) => {
    if (leaving) return;
    setLeaving(true);
    setTimeout(then, ms);
  };
  return [leaving, leave] as const;
}

function AlertView({ e }: { e: Extract<Entry, { k: "alert" }> }) {
  const actions = e.o.actions?.length ? e.o.actions : OK;
  const [value, setValue] = useState(e.input?.value ?? "");
  const [leaving, leave] = useLeave(170);
  const first = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const choose = (id: string | null) =>
    leave(() => {
      close(e.key);
      e.done(id, value);
    });
  const cancelId = actions.find((a) => a.style === "cancel")?.id ?? null;
  useEffect(() => {
    if (e.input) field.current?.focus();
    else first.current?.focus();
  }, [e.input]);
  useEffect(() => {
    const k = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") choose(cancelId);
      if (ev.key === "Enter" && e.input) choose(actions.find((a) => a.bold)?.id ?? actions[actions.length - 1].id);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  // Deux boutons côte à côte (Annuler à gauche), sinon une pile avec Annuler en bas.
  const row = actions.length === 2;
  const ordered = row ? [...actions].sort((a, b) => (a.style === "cancel" ? -1 : b.style === "cancel" ? 1 : 0)) : [...actions].sort((a, b) => (a.style === "cancel" ? 1 : b.style === "cancel" ? -1 : 0));
  // iOS : « Annuler » est en gras, sauf si une autre action est préférée (elle seule l’est alors).
  const preferred = actions.some((a) => a.bold);
  const isBold = (a: AlertAction) => a.bold || (!preferred && a.style === "cancel");
  const focusIdx = Math.max(0, ordered.findIndex(isBold));
  return (
    <div className={`ia-veil${leaving ? " out" : ""}`} role="presentation">
      <div className="ia-alert" role="alertdialog" aria-modal="true" aria-labelledby={`ia-t-${e.key}`} aria-describedby={e.o.message ? `ia-m-${e.key}` : undefined}>
        <div className="ia-body">
          <h2 id={`ia-t-${e.key}`}>{t(e.o.title)}</h2>
          {e.o.message && <p id={`ia-m-${e.key}`}>{t(e.o.message)}</p>}
          {e.input && (
            <input
              ref={field}
              className="ia-field"
              type={e.input.secure ? "password" : "text"}
              value={value}
              placeholder={e.input.placeholder}
              aria-label={e.input.placeholder ?? e.o.title}
              onChange={(ev) => setValue(ev.target.value)}
            />
          )}
        </div>
        <div className={`ia-btns${row ? " row" : ""}`}>
          {ordered.map((a, i) => (
            <button
              key={a.id}
              ref={i === focusIdx ? first : undefined}
              className={`${a.style === "destructive" ? "bad" : ""}${isBold(a) ? " bold" : ""}`}
              disabled={a.disabled}
              onClick={() => choose(a.id)}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function SheetView({ e }: { e: Extract<Entry, { k: "sheet" }> }) {
  const [leaving, leave] = useLeave(260);
  const first = useRef<HTMLButtonElement>(null);
  const choose = (id: string | null) =>
    leave(() => {
      close(e.key);
      e.done(id);
    });
  const cancel = e.o.cancel === false ? null : e.o.cancel ?? "Annuler";
  useEffect(() => first.current?.focus(), []);
  useEffect(() => {
    const k = (ev: KeyboardEvent) => ev.key === "Escape" && choose(null);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  return (
    <div className={`ia-veil sheet${leaving ? " out" : ""}`} onClick={() => choose(null)} role="presentation">
      <div className="ia-sheet" role="dialog" aria-modal="true" aria-label={e.o.title ?? "Actions"} onClick={(ev) => ev.stopPropagation()}>
        <div className="ia-group">
          {(e.o.title || e.o.message) && (
            <div className="ia-shead">
              {e.o.title && <b>{t(e.o.title)}</b>}
              {e.o.message && <p>{t(e.o.message)}</p>}
            </div>
          )}
          {e.o.actions.map((a, i) => (
            <button key={a.id} ref={i === 0 ? first : undefined} className={`${a.style === "destructive" ? "bad" : ""}${a.bold ? " bold" : ""}`} disabled={a.disabled} onClick={() => choose(a.id)}>
              {t(a.label)}
            </button>
          ))}
        </div>
        {cancel && (
          <div className="ia-group">
            <button className="bold" onClick={() => choose(null)}>{cancel}</button>
          </div>
        )}
      </div>
    </div>
  );
}

const HUD_GLYPHS = new Set(["check", "x", "copy", "bell", "lock", "phone", "info", "send", "wifi", "signal"]);

/** Pictogrammes système des HUD (centre de contrôle) : traits simples, sans emoji. */
function SysGlyph({ name, size }: { name: string; size: number }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": true } as const;
  switch (name) {
    case "plane":
      return <svg {...p}><path fill="currentColor" d="M21 15.5v-2l-7.5-4.7V4a1.5 1.5 0 00-3 0v4.8L3 13.5v2l7.5-2.3V18l-2 1.5V21l3.5-1 3.5 1v-1.5l-2-1.5v-4.8z" /></svg>;
    case "moon":
      return <svg {...p}><path fill="currentColor" d="M14.5 3.5a8.5 8.5 0 105.9 14.6A7 7 0 0114.5 3.5z" /></svg>;
    case "bluetooth":
      return <svg {...p}><path fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" d="M7 7.5l9.5 8.5L12 20V4l4.5 4L7 16.5" /></svg>;
    case "screen":
      return <svg {...p}><rect x="5" y="3" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2" /><rect x="9" y="11" width="14" height="10" rx="2" fill="currentColor" /></svg>;
    case "speaker":
      return <svg {...p}><path fill="currentColor" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M15 8.5a5 5 0 010 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
    case "mic":
      return <svg {...p}><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor" /><path d="M5 11a7 7 0 0014 0M12 18v3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
    case "star":
      return <svg {...p}><path fill="currentColor" d="M12 2.8l2.8 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17l-5.7 3.1 1.2-6.3-4.6-4.4 6.3-.8z" /></svg>;
    default:
      return null;
  }
}
const SYS_GLYPHS = new Set(["plane", "moon", "bluetooth", "screen", "speaker", "star", "mic"]);

function HudView({ o }: { o: HudOptions & { key: number } }) {
  const size = o.style === "center" ? 54 : 20;
  const icon = o.icon ? (HUD_GLYPHS.has(o.icon) ? <Ico name={o.icon as "check"} size={size} /> : SYS_GLYPHS.has(o.icon) ? <SysGlyph name={o.icon} size={size} /> : <span className="ia-emoji">{o.icon}</span>) : null;
  return (
    <div className={`ia-hud ${o.style === "center" ? "center" : "pill"}`} role="status" aria-live="polite" style={{ ["--hud-ms" as string]: `${o.duration ?? 1600}ms` }}>
      {icon && <span className="ia-hico" aria-hidden>{icon}</span>}
      <span className="ia-htxt">
        <b>{typo(o.text)}</b>
        {o.sub && <small>{typo(o.sub)}</small>}
      </span>
    </div>
  );
}
