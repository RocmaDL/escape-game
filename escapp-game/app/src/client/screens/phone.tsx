"use client";

import { useEffect, useState } from "react";
import { useGame } from "../game";
import { startAmbience, stopAmbience, unlockAudio, vibrate } from "../sound";
import { threadItems } from "../apps/messages";
import { typo } from "../ui/typo";

// Écran verrouillé, accueil et couche système : voir lock.tsx, home.tsx, system.tsx.
export { LockScreen } from "./lock";
export { PhoneHome, useBadges } from "./home";

// ————————————————————————————————— Prologue

export function Prologue({ onDone }: { onDone: () => void }) {
  const lines = [
    "Écran noir. Bruit de verrou.",
    "Commissariat central de Valmont, 7 h 02.",
    "Vous vous réveillez en cellule. Vous avez mal au crâne, votre t-shirt est plein de sang, et vous ne vous souvenez de rien.",
    "Dans votre poche, quelque chose vibre. Les policiers ont oublié votre téléphone.",
  ];
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 2200);
    // Ambiance de cellule par le moteur sonore (public/audio/music/cell, repli synthétisé).
    const start = () => startAmbience("cell");
    start();
    window.addEventListener("pointerdown", start);
    return () => {
      clearTimeout(t);
      window.removeEventListener("pointerdown", start);
      stopAmbience(1.5);
    };
  }, []);
  return (
    <div className="screen prologue">
      <div className="band" aria-hidden style={{ margin: "0 -26px 20px" }}><span>NE PAS FRANCHIR · NE PAS FRANCHIR · NE PAS FRANCHIR · NE PAS FRANCHIR</span></div>
      <div className="big7">{typo("7 h 02")}</div>
      <h1 className="t1" style={{ marginBottom: 22 }}>Garde à vue.</h1>
      {lines.map((l, i) => (
        <p key={i} style={{ animationDelay: `${0.3 + i * 0.6}s`, fontSize: i === 0 ? 16 : 20, color: i === 0 ? "var(--text2)" : undefined }}>{typo(l)}</p>
      ))}
      <div style={{ marginTop: "auto" }}>
        <button className="btn" onClick={() => { unlockAudio(); vibrate([80, 60, 80]); onDone(); }} style={{ opacity: ready ? 1 : 0.5 }}>Allumer le téléphone</button>
      </div>
    </div>
  );
}

export function useThreadCount() {
  const { state } = useGame();
  return state.threads.map((t) => threadItems(state.items, t.id).length).reduce((a, b) => a + b, 0);
}
