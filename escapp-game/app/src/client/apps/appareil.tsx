"use client";

// Appareil photo (parodie de l’appli iOS) : viseur sur la cellule du commissariat
// (/system/camera-cellule.webp, repli dessiné si le fichier manque), zoom 0,5 / 1 / 2,
// modes, flash. Chaque déclenchement ajoute une photo dans la Galerie (état local de
// l’appareil, daté à l’heure de fiction) ; la vignette ouvre la Galerie.
import "./appareil.css";
import { useState } from "react";
import { useGame } from "../game";
import { go } from "../router";
import { hud, sysAlert } from "../ui/alert";
import { StatusBar } from "../ui/common";
import { addShot, SHOT_SRC, shotStyle } from "./galerie";
import { nowStamp, Thumb, useLocal } from "./perso-kit";

const MODES = ["CINÉMA", "VIDÉO", "PHOTO", "PORTRAIT", "PANO"] as const;
type Mode = (typeof MODES)[number];
const ZOOMS = [{ k: 0.5, label: "0,5" }, { k: 1, label: "1×" }, { k: 2, label: "2" }];
const FLASH = ["Auto", "Activé", "Désactivé"] as const;

export function AppareilApp({ args = [] }: { args?: string[] }) {
  void args;
  const { state, now } = useGame();
  const loc = useLocal();
  const [mode, setMode] = useState<Mode>("PHOTO");
  const [zoom, setZoom] = useState(1);
  const [flash, setFlash] = useState(0);
  const [blink, setBlink] = useState(false);
  const [broken, setBroken] = useState(false);
  const last = loc.shots[loc.shots.length - 1];
  const photo = mode === "PHOTO" || mode === "PORTRAIT";

  const shoot = async () => {
    if (!photo) {
      await sysAlert({
        title: "Impossible d’enregistrer",
        message: "Il ne reste pas assez d’espace pour filmer. Libérez de l’espace dans Réglages › Général › Stockage du jPhone.",
      });
      return;
    }
    setBlink(true);
    setTimeout(() => setBlink(false), 160);
    addShot(nowStamp(state, now()));
  };

  return (
    <div className="screen ap">
      <StatusBar />
      <div className="ap-top">
        <button className={`ap-flash${FLASH[flash] === "Activé" ? " on" : ""}`} onClick={() => setFlash((f) => (f + 1) % FLASH.length)} aria-label={`Flash : ${FLASH[flash]}`}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M13 2.5L5.5 13.5h5l-1.5 8 7.5-11h-5z" fill={FLASH[flash] === "Désactivé" ? "none" : "currentColor"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />{FLASH[flash] === "Désactivé" && <path d="M4 4l16 16" stroke="currentColor" strokeWidth="1.6" />}</svg>
          <small>{FLASH[flash]}</small>
        </button>
        <span className="ap-live" aria-hidden>{photo ? "LIVE" : "00:00:00"}</span>
      </div>
      <div className={`ap-view${mode === "PORTRAIT" ? " portrait" : ""}`} aria-label="Viseur" role="img">
        {broken ? (
          <CellSketch />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={SHOT_SRC} alt="" draggable={false} onError={() => setBroken(true)} style={{ transform: `scale(${zoom === 0.5 ? 1 : zoom})` }} />
        )}
        <span className="ap-grid" aria-hidden />
        {mode === "PORTRAIT" && <span className="ap-hint">Éloignez-vous. Aucun sujet détecté.</span>}
        <div className="ap-zoom" role="radiogroup" aria-label="Zoom">
          {ZOOMS.map((z) => (
            <button key={z.k} role="radio" aria-checked={zoom === z.k} className={zoom === z.k ? "on" : ""} onClick={() => setZoom(z.k)}>{z.label}</button>
          ))}
        </div>
      </div>
      <div className="ap-modes" role="tablist" aria-label="Mode">
        {MODES.map((m) => (
          <button key={m} role="tab" aria-selected={mode === m} className={mode === m ? "on" : ""} onClick={() => setMode(m)}>{m}</button>
        ))}
      </div>
      <div className="ap-bar">
        <button className="ap-thumb" onClick={() => go("#/galerie")} aria-label="Ouvrir la Galerie">
          {last ? <Thumb src={SHOT_SRC} label="cellule" style={shotStyle(last)} /> : <span className="ap-empty" />}
        </button>
        <button className={`ap-shutter${photo ? "" : " rec"}`} onClick={() => void shoot()} aria-label={photo ? "Prendre une photo" : "Filmer"}><i /></button>
        <button className="ap-flip" onClick={() => hud({ icon: "info", text: "Caméra avant indisponible" })} aria-label="Changer de caméra">
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d="M4 9a8 8 0 0114-3l1.5 1.5M20 15a8 8 0 01-14 3L4.5 16.5M19.5 3.5v4h-4M4.5 20.5v-4h4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </div>
      {blink && <div className="ap-blink" aria-hidden />}
    </div>
  );
}

/** Repli dessiné : mur de cellule, banc, barreaux (si la photo n’est pas encore produite). */
function CellSketch() {
  return (
    <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="ap-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#59564e" />
          <stop offset="1" stopColor="#34322d" />
        </linearGradient>
      </defs>
      <rect width="300" height="400" fill="url(#ap-wall)" />
      <rect y="270" width="300" height="130" fill="#26241f" />
      <rect x="30" y="215" width="240" height="22" rx="3" fill="#4d463c" />
      <rect x="40" y="237" width="12" height="45" fill="#3b352d" />
      <rect x="248" y="237" width="12" height="45" fill="#3b352d" />
      <rect x="196" y="40" width="64" height="30" rx="2" fill="#8fb3cf" opacity=".55" />
      {[40, 100, 160, 220, 280].map((x) => <rect key={x} x={x} y="0" width="8" height="400" fill="#0d0d0f" opacity=".8" />)}
    </svg>
  );
}
