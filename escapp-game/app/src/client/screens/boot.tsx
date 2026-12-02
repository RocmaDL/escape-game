"use client";

// Allumage du téléphone de Max (audit 01, SYS-10). Le jPhone s’est éteint vers 7 h, après
// 5 h 42 à 1 % ; Max le branche sur le vieux chargeur de la cellule. Séquence diégétique,
// environ 5 s : noir, écran « batterie vide » (pile rouge, câble), noir, logo et barre de
// progression, puis l’écran verrouillé. Ce dernier joue l’arrivée des notifications et le
// SMS de l’avocat en direct (lock.tsx, `isFreshBoot()`).
import "./boot.css";
import { useEffect, useState } from "react";
import { vibrate } from "../sound";
import { reducedMotion } from "../ui/ios";

// ————————————————————————————————— Passage de relais à l’écran verrouillé

let freshBootAt = 0;

/** À appeler juste avant de quitter l’allumage : l’écran verrouillé jouera l’arrivée des notifications. */
export function markFreshBoot() {
  freshBootAt = Date.now();
}

/**
 * L’écran verrouillé vient-il d’apparaître au sortir de l’allumage ? Fenêtre de 6 s (et non un
 * drapeau consommé) : React rejoue les initialisations en développement (StrictMode).
 */
export function isFreshBoot() {
  return freshBootAt > 0 && Date.now() - freshBootAt < 6000;
}

const SEEN_KEY = "afw:allumage-vu";

/** Le joueur a-t-il déjà vu l’allumage (une autre partie) ? Il peut alors le passer. */
export function bootSeenBefore() {
  try {
    return localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function rememberBootSeen() {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* navigation privée : on montrera l’allumage en entier la prochaine fois */
  }
}

// ————————————————————————————————— Séquence

type Step = "off" | "charge" | "dark" | "logo" | "out";

/** Durées (ms) de chaque étape ; divisées par trois si l’utilisateur réduit les animations. */
const STEPS: [Step, number][] = [
  ["off", 650],
  ["charge", 2100],
  ["dark", 550],
  ["logo", 1900],
  ["out", 380],
];

export function BootSequence({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<Step>("off");
  useEffect(() => {
    const k = reducedMotion() ? 0.35 : 1;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let at = 0;
    for (const [s, ms] of STEPS) {
      timers.push(
        setTimeout(() => {
          setStep(s);
          // Le câble entre dans la prise : petite vibration, comme un vrai branchement.
          // TODO(fusion) : playSfx("charge") ici (son de Médias 3, 0,95 s) dès que Système B l’ajoute à SfxName.
          if (s === "charge") vibrate(30);
        }, at),
      );
      at += ms * k;
    }
    timers.push(setTimeout(onDone, at));
    return () => timers.forEach(clearTimeout);
  }, [onDone]);

  return (
    <div className={`boot-x st-${step}`} role="img" aria-label={step === "logo" ? "Le téléphone démarre" : "Le téléphone est en charge"}>
      {step === "charge" && (
        <div className="boot-charge" aria-hidden>
          <svg className="boot-bat" viewBox="0 0 120 56" width="150" height="70">
            <rect x="2" y="2" width="104" height="52" rx="12" fill="none" stroke="#5c5c60" strokeWidth="3.4" />
            <rect x="110" y="18" width="7" height="20" rx="3.2" fill="#5c5c60" />
            <rect className="boot-red" x="8" y="8" width="7" height="40" rx="5" fill="#ff3b30" />
          </svg>
          <svg className="boot-cable" viewBox="0 0 40 92" width="26" height="60">
            <path d="M20 92V54" stroke="#9a9aa0" strokeWidth="5" strokeLinecap="round" />
            <rect x="11" y="30" width="18" height="26" rx="4" fill="#c7c7cc" />
            <rect x="15" y="6" width="10" height="26" rx="2.4" fill="#d8d8dc" />
            <path d="M15 12h10M15 18h10M15 24h10" stroke="#a1a1a6" strokeWidth="1.4" />
          </svg>
        </div>
      )}
      {(step === "logo" || step === "out") && (
        <div className="boot-logo" aria-hidden>
          <svg viewBox="0 0 64 80" width="58" height="72">
            {/* Le « j » de jPhone : une hampe arrondie et un point, sans rien emprunter à une vraie marque. */}
            <circle cx="40" cy="9" r="7.5" fill="#f5f5f7" />
            <path d="M40 26v32c0 10.5-7 18-17.5 18-6 0-10.6-2.4-13.5-6.2" fill="none" stroke="#f5f5f7" strokeWidth="11" strokeLinecap="round" />
          </svg>
          <span className="boot-prog"><i /></span>
        </div>
      )}
    </div>
  );
}
