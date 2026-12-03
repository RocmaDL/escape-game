"use client";

/**
 * Tutoriel accompagné (audit 08, §2), à la place du mode d’emploi du salon. Il se joue dans le
 * téléphone juste après le premier déverrouillage, par des bulles d’aide façon iOS (« Astuces »)
 * posées près de l’endroit à toucher. Le joueur fait chaque geste une fois ; l’étape se valide
 * toute seule quand le geste est fait :
 *   1. centre de notifications (glisser depuis le haut à gauche) ;
 *   2. Messages, la conversation de l’avocat ;
 *   3. lui répondre (ou, s’il attend une réponse précise, toucher le champ) ;
 *   4. retour à l’accueil par la barre du bas (il faut être dans une appli : d’où l’ordre) ;
 *   5. la pastille Équipe (journal, fil du groupe, aides) ;
 *   6. le premier appel, quand il arrive : le premier qui décroche parle pour l’équipe.
 *
 * Règles : une fois par joueur (localStorage, tous jeux confondus), « Passer » toujours dans la
 * bulle, rien pour un joueur arrivé en retard (il n’a pas vu le déverrouillage en direct).
 * Le tutoriel ne bloque rien : la bulle ne capte aucun toucher hors de « Passer », elle se cache
 * derrière les bannières, les alertes, les centres et l’écran d’appel (sauf l’étape de l’appel),
 * et les événements du serveur continuent. Il ne donne jamais de réponse : il montre où agir.
 */
import "./tutorial.css";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useGame } from "../game";
import { useRoute } from "../router";
import { onPhone } from "../ui/device";
import { AppIcon } from "../ui/icons";
import { useSys } from "../ui/ios";
import { typo } from "../ui/typo";

// ————————————————————————————————— Mémoire

const DONE_KEY = "afw:tuto"; // « done » : vu ou passé ; « call » : il ne reste que l’appel
const sessKey = (code: string, pid: string) => `afw:tuto:${code}:${pid}`;

type Progress = { i: number; call: boolean };
const LINEAR = ["nc", "messages", "reply", "home", "team"] as const;
type StepId = (typeof LINEAR)[number] | "call";

function readDone(): string | null {
  try {
    return localStorage.getItem(DONE_KEY);
  } catch {
    return null;
  }
}
function writeDone(v: "done" | "call") {
  try {
    localStorage.setItem(DONE_KEY, v);
  } catch {
    /* rien */
  }
}
function readProgress(code: string, pid: string): Progress | null {
  try {
    const raw = sessionStorage.getItem(sessKey(code, pid));
    return raw ? (JSON.parse(raw) as Progress) : null;
  } catch {
    return null;
  }
}
function writeProgress(code: string, pid: string, p: Progress | null) {
  try {
    if (p) sessionStorage.setItem(sessKey(code, pid), JSON.stringify(p));
    else sessionStorage.removeItem(sessKey(code, pid));
  } catch {
    /* rien */
  }
}

/**
 * À appeler quand ce joueur voit le téléphone se déverrouiller en direct (GameRoot). Renvoie
 * vrai si le tutoriel démarre. Un joueur qui l’a déjà vu ne le revoit pas ; s’il ne lui restait
 * que l’appel, seule cette étape l’attend.
 */
export function startTutorial(code: string, pid: string): boolean {
  const done = readDone();
  if (done === "done") return false;
  if (readProgress(code, pid)) return true;
  writeProgress(code, pid, done === "call" ? { i: LINEAR.length, call: false } : { i: 0, call: false });
  return true;
}

/** Le tutoriel était en cours dans cet onglet (rechargement de la page) ? */
export function tutorialPending(code: string, pid: string): boolean {
  return readDone() !== "done" && !!readProgress(code, pid);
}

// ————————————————————————————————— Textes

interface Copy {
  title: string;
  body: string;
  icon: ReactNode;
}

const BellGlyph = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M12 3a6 6 0 00-6 6v3.6L4.3 15.5a1 1 0 00.9 1.5h13.6a1 1 0 00.9-1.5L18 12.6V9a6 6 0 00-6-6zM9.5 19a2.5 2.5 0 005 0" fill="currentColor" /></svg>
);
const BarGlyph = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><rect x="4" y="16.5" width="16" height="3" rx="1.5" fill="currentColor" /><path d="M12 13V4.5M8.5 8L12 4.5 15.5 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const TeamGlyph = () => (
  <span className="tut-pill" aria-hidden><i /><i /></span>
);
const Check = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

function copyFor(step: StepId, ctx: { pending: boolean; outCall: boolean }): Copy {
  switch (step) {
    case "nc":
      // Sur un vrai téléphone, le coin supérieur gauche ouvre les notifications du téléphone
      // lui-même : on montre l’heure du jPhone, qui les ouvre d’un toucher.
      return onPhone()
        ? { title: "Vos notifications", body: "Votre jPhone a reçu des messages pendant la nuit. Touchez son heure, en haut à gauche, pour les revoir.", icon: <BellGlyph /> }
        : { title: "Vos notifications", body: "Votre jPhone a reçu des messages pendant la nuit. Glissez vers le bas depuis le coin supérieur gauche pour les revoir.", icon: <BellGlyph /> };
    case "messages":
      return { title: "Maître Lacombe-Fontaine vous a écrit", body: "Ouvrez Messages, puis sa conversation. Votre avocat ne communique que par écrit.", icon: <AppIcon id="messages" /> };
    case "reply":
      return ctx.pending
        ? { title: "Il attend votre réponse", body: "Touchez le champ en bas pour lui écrire. Ce que vous enverrez comptera pour toute l’équipe : envoyez quand vous aurez trouvé.", icon: <AppIcon id="messages" /> }
        : { title: "Répondez-lui", body: "Écrivez dans le champ en bas, puis envoyez. Quand il vous pose une question, votre réponse vaut pour toute l’équipe.", icon: <AppIcon id="messages" /> };
    case "home":
      // Tout en bas d’un vrai téléphone, c’est son propre geste « accueil » qui répond (il quitte le jeu).
      return onPhone()
        ? { title: "Revenir à l’accueil", body: "Touchez la barre blanche du jPhone, ou glissez vers le haut en partant d’elle. Plus bas, au bord de l’écran, c’est votre vrai téléphone qui répond.", icon: <BarGlyph /> }
        : { title: "Revenir à l’accueil", body: "Glissez vers le haut depuis la barre en bas de l’écran.", icon: <BarGlyph /> };
    case "team":
      return { title: "Votre équipe", body: "Cette pastille ouvre le journal de l’enquête et le fil du groupe. Bloqués ? Demandez un indice à l’avocat, dans sa conversation.", icon: <TeamGlyph /> };
    case "call":
      return ctx.outCall
        ? { title: "Un appel pour l’équipe", body: "Celui qui appelle parle pour l’équipe. Les autres suivent la conversation en direct sur leur téléphone.", icon: <AppIcon id="telephone" /> }
        : { title: "Un appel pour l’équipe", body: "Il sonne chez tous les joueurs. Le premier qui décroche parle pour l’équipe, les autres suivent la conversation.", icon: <AppIcon id="telephone" /> };
  }
}

// ————————————————————————————————— Ancrage

type Place = { top?: number; bottom?: number; left: number; width: number; arrow: number | null; above: boolean; ring: DOMRect | null };

function anchorFor(step: StepId, route: string[]): Element | null {
  const q = (s: string) => document.querySelector(s);
  switch (step) {
    case "messages":
      if (route[0] === "messages") return q('.im-row[aria-label^="Maître Lacombe-Fontaine"]');
      if (route.length === 0) return q('.hm .app-ico[aria-label^="Messages"]');
      return null;
    case "reply":
      return route[0] === "messages" && route[1] === "t-avocat" ? q(".im-compose") : null;
    case "home":
      return q(".homebar");
    case "team":
      return q(".teamx");
    default:
      return null;
  }
}

/** Champs de saisie visibles (Messages, WhatsUp, Gmaille…) : une bulle ne s’y pose jamais. */
const FIELDS = [".im-cwrap", ".wa-cwrap", ".composer-wrap"].map((c) => `.app-view:not(.leaving) ${c}`).join(", ");

/**
 * Déplace la bulle si elle couvre la cible (anneau) ou un champ de saisie : partie à l’aveugle,
 * les bulles masquaient le champ tant qu’on ne touchait pas « Passer ». On essaie de la poser
 * au-dessus du plus haut obstacle du bas de l’écran, sinon sous la barre d’état. La flèche ne
 * reste que si la bulle touche encore sa cible.
 */
function avoid(p: Place, d: DOMRect, top0: number): Place {
  const h = document.querySelector<HTMLElement>(".tut")?.offsetHeight || 150;
  const rel = (r: DOMRect) => new DOMRect(r.left - d.left, r.top - d.top, r.width, r.height);
  const obstacles = [...document.querySelectorAll(FIELDS)].map((e) => rel(e.getBoundingClientRect())).filter((r) => r.height > 0 && r.bottom > 0 && r.top < d.height);
  if (p.ring) obstacles.push(p.ring);
  const span = (q: Place) => {
    const y = q.top ?? d.height - (q.bottom ?? 0) - h;
    return [y, y + h] as const;
  };
  const hits = (q: Place) => {
    const [a, b] = span(q);
    return obstacles.some((r) => a < r.bottom + 4 && b > r.top - 4);
  };
  if (!hits(p)) return p;
  const low = obstacles.filter((r) => r.top > d.height * 0.4);
  const ceiling = low.length ? Math.min(...low.map((r) => r.top)) : d.height;
  const tries: Place[] = [
    { ...p, top: undefined, bottom: d.height - ceiling + 12, above: true },
    { ...p, top: top0, bottom: undefined, above: false },
  ];
  const ok = tries.find((q) => !hits(q) && span(q)[0] >= top0 - 1) ?? tries[1];
  // Flèche gardée seulement si la bulle borde encore la cible (moins de 16 px d’écart).
  const [a, b] = span(ok);
  const near = !!p.ring && (Math.abs(a - 12 - p.ring.bottom) < 16 || Math.abs(p.ring.top - 12 - b) < 16);
  return { ...ok, arrow: near && ok.above === p.above ? p.arrow : null };
}

function measure(step: StepId, route: string[]): Place | null {
  const dev = document.querySelector<HTMLElement>(".device");
  if (!dev) return null;
  const d0 = dev.getBoundingClientRect();
  const sb0 = document.querySelector(".app-view:not(.leaving) .sbar, .hm > .sbar");
  const top0 = sb0 ? sb0.getBoundingClientRect().bottom - d0.top + 10 : 54;
  const p = place(step, route, dev);
  return p && step !== "call" && step !== "nc" ? avoid(p, d0, top0) : p;
}

function place(step: StepId, route: string[], dev: HTMLElement): Place | null {
  if (!dev) return null;
  const d = dev.getBoundingClientRect();
  const width = Math.min(330, d.width - 24);
  // Sous la barre d’état (réelle ou fausse), la flèche vers le coin supérieur gauche.
  const sb = document.querySelector(".app-view:not(.leaving) .sbar, .hm > .sbar");
  const top = sb ? sb.getBoundingClientRect().bottom - d.top + 10 : 54;
  if (step === "nc") return { top, left: 12, width, arrow: 30, above: false, ring: null };
  if (step === "call") {
    // Appel en bannière (téléphone ouvert) : la bulle se pose dessous, flèche vers « Accepter ».
    const ban = document.querySelector(".cs-banner");
    if (ban) {
      const r = ban.getBoundingClientRect();
      const ok = ban.querySelector(".cs-bannerbtn.g")?.getBoundingClientRect();
      const left = (d.width - width) / 2;
      return { top: r.bottom - d.top + 12, left, width, arrow: ok ? Math.max(22, Math.min(width - 22, ok.left + ok.width / 2 - d.left - left)) : null, above: false, ring: null };
    }
    return { top: d.height * 0.36, left: (d.width - width) / 2, width, arrow: null, above: false, ring: null };
  }
  if (step === "reply") {
    // Sous l’en-tête de la conversation : la bulle ne cache pas le dernier message de l’avocat,
    // l’anneau désigne le champ en bas.
    const head = document.querySelector(".app-view:not(.leaving) .im-chead");
    const field = anchorFor(step, route);
    if (head && field) {
      const h = head.getBoundingClientRect();
      const f = field.getBoundingClientRect();
      return { top: h.bottom - d.top + 8, left: (d.width - width) / 2, width, arrow: null, above: false, ring: new DOMRect(f.left - d.left, f.top - d.top, f.width, f.height) };
    }
  }
  const el = anchorFor(step, route);
  if (!el) return { bottom: 96, left: (d.width - width) / 2, width, arrow: null, above: true, ring: null };
  const r = el.getBoundingClientRect();
  const rel = new DOMRect(r.left - d.left, r.top - d.top, r.width, r.height);
  const cx = rel.x + rel.width / 2;
  const left = Math.max(12, Math.min(d.width - width - 12, cx - width / 2));
  const arrow = Math.max(22, Math.min(width - 22, cx - left));
  const above = rel.y > d.height * 0.45;
  return above
    ? { bottom: d.height - rel.y + 12, left, width, arrow, above, ring: rel }
    : { top: rel.bottom + 12, left, width, arrow, above, ring: rel };
}

// ————————————————————————————————— Composant

export function Tutorial({ teamOpen, callVisible, hidden, onEnd }: { teamOpen: boolean; callVisible: boolean; hidden: boolean; onEnd: () => void }) {
  const { state, identity } = useGame();
  const route = useRoute();
  const sys = useSys();
  const { code, playerId } = identity;
  const [prog, setProg] = useState<Progress>(() => readProgress(code, playerId) ?? { i: 0, call: false });
  const [ready, setReady] = useState(false);
  const [ticked, setTicked] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const [, setPoke] = useState(0);
  const stepStart = useRef(Date.now());
  const wasInApp = useRef(false);
  const composerFocused = useRef(false);
  const callSeen = useRef<{ id: string; at: number } | null>(null);

  const call = state.call && state.call.state !== "ended" ? state.call : null;
  const linear: StepId | null = prog.i < LINEAR.length ? LINEAR[prog.i] : null;
  // L’appel passe devant, quel que soit le moment où il arrive.
  const step: StepId | null = !prog.call && call && callVisible ? "call" : linear;
  const pending = Object.values(state.items).some((it) => it.kind === "request" && it.thread === "t-avocat" && !it.solved);

  // Un temps pour l’animation du déverrouillage avant la première bulle.
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 1400);
    return () => clearTimeout(t);
  }, []);

  const progRef = useRef(prog);
  const save = (p: Progress) => {
    progRef.current = p;
    setProg(p);
    if (p.i >= LINEAR.length && p.call) {
      writeDone("done");
      writeProgress(code, playerId, null);
      onEnd();
      return;
    }
    if (p.i >= LINEAR.length) writeDone("call");
    writeProgress(code, playerId, p);
  };

  // Validation : une coche brève, puis l’étape suivante.
  const tickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (tickTimer.current) clearTimeout(tickTimer.current);
  }, []);
  const complete = (which: StepId) => {
    if (ticked) return;
    setTicked(true);
    if (tickTimer.current) clearTimeout(tickTimer.current);
    tickTimer.current = setTimeout(() => {
      tickTimer.current = null;
      setTicked(false);
      stepStart.current = Date.now();
      composerFocused.current = false;
      const cur = progRef.current;
      if (which === "call") save({ ...cur, call: true });
      else save({ ...cur, i: cur.i + 1 });
    }, 650);
  };

  const skip = () => {
    // Une validation en cours ne doit pas réécrire la progression après « Passer ».
    if (tickTimer.current) clearTimeout(tickTimer.current);
    tickTimer.current = null;
    writeDone("done");
    writeProgress(code, playerId, null);
    onEnd();
  };

  // Le champ de l’avocat touché (étape 3, quand il attend une réponse précise).
  useEffect(() => {
    const on = (e: Event) => {
      if ((e.target as Element | null)?.closest?.(".im-compose")) {
        composerFocused.current = true;
        setPoke((n) => n + 1);
      }
    };
    document.addEventListener("focusin", on);
    document.addEventListener("pointerdown", on, true);
    return () => {
      document.removeEventListener("focusin", on);
      document.removeEventListener("pointerdown", on, true);
    };
  }, []);

  // Détection des gestes.
  useEffect(() => {
    if (!ready || ticked || !step) return;
    switch (step) {
      case "nc":
        if (sys.nc) complete("nc");
        break;
      case "messages":
        if (route[0] === "messages" && route[1] === "t-avocat") complete("messages");
        break;
      case "reply": {
        const replied = Object.values(state.items).some((it) => it.kind === "msg" && it.thread === "t-avocat" && it.from === "me" && it.by === playerId && it.t >= stepStart.current - 60_000);
        // S’il attend une réponse précise, toucher le champ suffit (pas d’essai pour rien).
        if (replied || (pending && composerFocused.current)) complete("reply");
        break;
      }
      case "home":
        if (route.length === 0 && wasInApp.current) complete("home");
        break;
      case "team":
        if (teamOpen) complete("team");
        break;
      case "call":
        if (!call) break;
        if (callSeen.current?.id !== call.id) callSeen.current = { id: call.id, at: Date.now() };
        // Appel entrant : validé quand quelqu’un décroche. Appel sortant : une fois la bulle lue.
        if (call.direction === "in" && call.state !== "ringing") complete("call");
        else if (call.direction === "out" && Date.now() - callSeen.current.at > 7000) complete("call");
        break;
    }
  });
  // Relance de la détection pour l’appel sortant (le délai de lecture).
  useEffect(() => {
    if (step !== "call") return;
    const t = setInterval(() => setPoke((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [step]);
  // L’appel vu s’est arrêté avant la validation (raccroché très vite) : l’étape compte quand même.
  useEffect(() => {
    if (!prog.call && callSeen.current && (!call || call.id !== callSeen.current.id) && !ticked) {
      callSeen.current = null;
      save({ ...progRef.current, call: true });
    }
  });
  // « Retour à l’accueil » s’arme quand on est dans une appli pendant cette étape.
  useEffect(() => {
    if (step === "home" && route.length > 0) wasInApp.current = true;
    if (step !== "home") wasInApp.current = false;
  }, [route, step]);

  // Où poser la bulle : mesurée en continu (transitions, clavier, rotation).
  const visible = ready && !!step && !hidden && !sys.nc && !sys.cc && !sys.spotlight && !sys.switcher && !sys.cam && !sys.asleep && sys.cover === null && !teamOpen && (step === "call" || !callVisible) && (step !== "home" || route.length > 0) && (step !== "reply" || (route[0] === "messages" && route[1] === "t-avocat"));
  useLayoutEffect(() => {
    if (!visible || !step) return;
    // Nouvel objet seulement si la position change : pas de rendu inutile toutes les 250 ms.
    const run = () => {
      const next = measure(step, route);
      setPlace((cur) => (JSON.stringify(cur) === JSON.stringify(next) ? cur : next));
    };
    run();
    const t = setInterval(run, 250);
    window.addEventListener("resize", run);
    return () => {
      clearInterval(t);
      window.removeEventListener("resize", run);
    };
  }, [visible, step, route]);


  if (!visible || !place || !step) return null;
  const c = copyFor(step, { pending, outCall: call?.direction === "out" });
  const n = step === "call" ? null : prog.i + 1;
  return (
    <>
      {place.ring && <span className="tut-ring" style={{ left: place.ring.x - 6, top: place.ring.y - 6, width: place.ring.width + 12, height: place.ring.height + 12 }} aria-hidden />}
      <div
        className={`tut${place.above ? " above" : ""}${step === "call" ? " on-call" : ""}${ticked ? " ok" : ""}`}
        style={{ top: place.top, bottom: place.bottom, left: place.left, width: place.width }}
        role="status"
        aria-live="polite"
      >
        {place.arrow !== null && <span className="tut-arrow" style={{ left: place.arrow }} aria-hidden />}
        <div className="tut-card">
          <span className={`tut-ic${ticked ? " done" : ""}`}>{ticked ? <Check /> : c.icon}</span>
          <div className="tut-txt">
            <b>{typo(c.title)}</b>
            <p>{typo(c.body)}</p>
          </div>
        </div>
        <div className="tut-foot">
          <span className="num">{n ? `Astuce ${n} sur ${LINEAR.length}` : "Astuce"}</span>
          <button onClick={skip}>Passer</button>
        </div>
      </div>
    </>
  );
}
