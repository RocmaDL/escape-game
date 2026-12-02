"use client";

// Pont sonore (audit 01, SYS-91) : les applis ne jouent aucun son elles-mêmes. Ce composant
// compare deux états successifs du jeu et fait parler le téléphone comme un vrai :
//   - message reçu dans la conversation ouverte → « recv » de l’appli (iMessage, WhatsUp) ;
//   - message envoyé par ce joueur → « sent » de l’appli ;
//   - indice de l’avocat reçu dans le fil ouvert → « hint » ;
//   - appel sortant qui sonne chez le correspondant → tonalité de retour d’appel ;
//   - fin d’un appel mené → tonalité de fin ; enveloppe obtenue → « reveal » ;
//   - frappe au clavier physique (ordinateur) dans un champ du téléphone → clic du clavier iOS.
// Les bannières (screens/overlays.tsx) jouent le son de leur appli ; ici, seulement ce qu’aucune
// bannière n’annonce. Monté une fois par GameRoot.
import { useEffect, useRef } from "react";
import type { ClientState, Item } from "@/shared/types";
import { useGame } from "./game";
import { useRoute } from "./router";
import { haptic, playHangup, playHint, playKey, playReceivedIn, playReveal, playSentIn, startDialTone, stopDialTone, unlockAudio } from "./sound";

function threadApp(state: ClientState, thread: string): "messages" | "whatsup" | undefined {
  return state.threads.find((t) => t.id === thread)?.app;
}

export function SfxBridge() {
  const { state } = useGame();
  const route = useRoute();
  const prev = useRef<ClientState | null>(null);
  const routeRef = useRef(route);
  routeRef.current = route;

  useEffect(() => {
    const before = prev.current;
    prev.current = state;
    // Premier état reçu (ou reconnexion) : rien à annoncer, tout était déjà là.
    if (!before || before.code !== state.code) return;

    // — messages
    const [app, thread] = routeRef.current;
    const fresh: Item[] = [];
    for (const [id, it] of Object.entries(state.items)) if (!before.items[id]) fresh.push(it);
    let recv = false;
    let sent = false;
    let hint = false;
    for (const it of fresh) {
      if (it.kind !== "msg") continue;
      const a = threadApp(state, it.thread);
      if (it.from === "me") {
        if (it.by === state.you.id) sent = true;
        continue;
      }
      if ((app === "messages" || app === "whatsup") && thread === it.thread && a === app) {
        if (it.tag === "hint") hint = true;
        else recv = true;
      }
    }
    if (sent) playSentIn(app);
    if (hint) playHint();
    else if (recv) playReceivedIn(app);

    // — enveloppe obtenue (l’avocat a eu sa pièce) : une fois, chez tous
    const opened = state.envelopes.filter((e) => e.open).length;
    const openedBefore = before.envelopes.filter((e) => e.open).length;
    if (opened > openedBefore && opened > 1) {
      playReveal();
      haptic("success");
    }

    // — appels
    const c = state.call;
    const pc = before.call;
    // Tonalité de retour d’appel : seulement au passage en sonnerie, sinon chaque état reçu
    // pendant qu’il sonne la relancerait depuis le début.
    const ringOut = (x: ClientState["call"]) => !!x && x.direction === "out" && x.state === "ringing";
    const sameCall = !!c && !!pc && c.id === pc.id;
    if (ringOut(pc) && !(ringOut(c) && sameCall)) stopDialTone();
    if (ringOut(c) && !(ringOut(pc) && sameCall)) startDialTone();
    const ended = pc && pc.state === "active" && (!c || c.id !== pc.id || c.state === "ended");
    if (ended) {
      playHangup();
      haptic("tap");
    }
  }, [state]);

  // Arrêt de la tonalité si le composant disparaît (fin de partie, départ).
  useEffect(() => () => stopDialTone(), []);

  // Clic du clavier iOS quand on tape sur un vrai clavier (ordinateur). Sur un téléphone, le
  // clavier du système fait déjà son propre bruit : on ne double pas.
  useEffect(() => {
    if (!window.matchMedia?.("(pointer: fine)").matches) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t || !t.closest(".device") || t.closest(".app-layer")) return;
      if (!(t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement)) return;
      if (e.key.length === 1 || e.key === "Backspace" || e.key === "Enter") {
        unlockAudio();
        playKey();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  return null;
}
