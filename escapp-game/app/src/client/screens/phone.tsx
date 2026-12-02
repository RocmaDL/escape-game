"use client";

import { useCallback, useEffect, useState } from "react";
import { useGame } from "../game";
import { startAmbience, stopAmbience, unlockAudio } from "../sound";
import { threadItems } from "../apps/messages";
import { typo } from "../ui/typo";
import { BootSequence, bootSeenBefore, markFreshBoot, rememberBootSeen } from "./boot";

// Écran verrouillé, accueil et couche système : voir lock.tsx, home.tsx, system.tsx.
export { LockScreen } from "./lock";
export { PhoneHome, useBadges } from "./home";

// ————————————————————————————————— Prologue

/**
 * Début de partie (audit 01, SYS-10 et SYS-12), en deux temps :
 *  1. couche application : trois phrases sur fond noir, l’ambiance de la cellule ;
 *  2. le téléphone lui-même : on le branche, il s’allume (boot.tsx), puis l’écran verrouillé
 *     joue l’arrivée des notifications et le SMS de l’avocat (lock.tsx).
 * Le joueur qui a déjà vu l’allumage (une autre partie) peut tout passer.
 * Un joueur arrivé en cours de partie ne voit pas ce prologue (GameRoot, « late »).
 */
export function Prologue({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<"intro" | "boot">("intro");
  const [canSkip] = useState(bootSeenBefore);

  // Ambiance de la cellule (néon, ventilation) par le moteur sonore : volume maître, coupure
  // quand l’onglet est caché. Le premier geste débloque le son si ce n’est pas déjà fait.
  useEffect(() => {
    startAmbience("cell", 2.5);
    const kick = () => {
      unlockAudio();
      startAmbience("cell", 2.5);
    };
    window.addEventListener("pointerdown", kick);
    return () => {
      window.removeEventListener("pointerdown", kick);
      stopAmbience(2);
    };
  }, []);

  const finish = useCallback(() => {
    rememberBootSeen();
    markFreshBoot();
    onDone();
  }, [onDone]);

  if (phase === "boot") {
    return (
      <div className="screen pro-wrap">
        <BootSequence onDone={finish} />
        {canSkip && <button className="pro-skip-top" onClick={finish}>Passer</button>}
      </div>
    );
  }

  const lines: { t: string; c?: string }[] = [
    { t: "Commissariat central de Valmont-sur-Deûle.", c: "pro-place" },
    { t: "Samedi 28 novembre, 7 h 02. Cellule de dégrisement n° 3.", c: "pro-time" },
    { t: "Vous vous réveillez sur un banc en béton. Mal au crâne, un t-shirt plein de sang, et aucun souvenir de la nuit." },
    { t: "Les policiers ont oublié votre téléphone dans votre poche. Il est éteint : batterie vide." },
    { t: "Au mur, un vieux chargeur pend de la prise." },
  ];
  // Le premier texte est là dès l’arrivée : plus d’écran noir d’une seconde après « Commencer ».
  const delay = (i: number) => (i === 0 ? 0 : 0.15 + i * 0.8);
  return (
    <div className="screen pro-x">
      <div className="pro-tape" aria-hidden><span>NE PAS FRANCHIR · NE PAS FRANCHIR · NE PAS FRANCHIR · NE PAS FRANCHIR</span></div>
      {canSkip && <button className="pro-skip-top" onClick={finish}>Passer</button>}
      <div className="pro-body">
        {lines.map((l, i) => (
          <p key={i} className={l.c} style={{ animationDelay: `${delay(i)}s` }}>{typo(l.t)}</p>
        ))}
      </div>
      <div className="pro-foot" style={{ animationDelay: `${delay(lines.length) + 0.2}s` }}>
        <button
          className="pro-go"
          onClick={() => {
            unlockAudio();
            setPhase("boot");
          }}
        >
          <svg width="18" height="22" viewBox="0 0 18 22" aria-hidden><path d="M5 1v6M13 1v6" stroke="#000" strokeWidth="2.2" strokeLinecap="round" /><path d="M2 7h14v4a7 7 0 01-14 0z" fill="#000" /><path d="M9 18v4" stroke="#000" strokeWidth="2.4" strokeLinecap="round" /></svg>
          Brancher le téléphone
        </button>
      </div>
    </div>
  );
}

export function useThreadCount() {
  const { state } = useGame();
  return state.threads.map((t) => threadItems(state.items, t.id).length).reduce((a, b) => a + b, 0);
}
