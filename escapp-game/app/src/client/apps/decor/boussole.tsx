"use client";

// Boussole de jOS : un seul écran, le cadran gradué qui suit le cap. Le téléphone est dans la
// cellule du commissariat central (1 place de la République, bible §3) : cap de repos 34° NE.
// [Ajout] : coordonnées inventées et plausibles pour le Nord (50°36′42″ N, 3°01′58″ E),
// altitude 21 m. Si l’appareil fournit son orientation, le cadran la suit ; sinon il dérive
// doucement autour de 34°, comme un téléphone posé sur un banc.
import "./boussole.css";
import { useEffect, useRef, useState } from "react";
import { DcScreen, t } from "./kit";
import type { DecorProps } from "./index";

const DIRS = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
const dirOf = (h: number) => DIRS[Math.round((((h % 360) + 360) % 360) / 45) % 8];
const R = 150;

/** Cadran : graduations tous les 2°, chiffres tous les 30°, points cardinaux (O pour ouest). */
function Dial() {
  const ticks = [];
  for (let a = 0; a < 360; a += 2) {
    const major = a % 30 === 0;
    const mid = a % 10 === 0;
    ticks.push(<line key={a} x1="0" y1={-R + 6} x2="0" y2={-R + 6 + (major ? 15 : mid ? 11 : 8)} stroke={a === 0 ? "#ff3b30" : major ? "#fff" : "#8e8e93"} strokeWidth={major ? 2.4 : 1.2} transform={`rotate(${a})`} />);
  }
  return (
    <>
      {ticks}
      {Array.from({ length: 12 }, (_, i) => i * 30).map((a) => (
        <text key={a} transform={`rotate(${a}) translate(0 ${-R + 40}) rotate(${-a})`} textAnchor="middle" dominantBaseline="central" fontSize="15" fill="#fff" className="num">{a}</text>
      ))}
      {["N", "E", "S", "O"].map((c, i) => (
        <text key={c} transform={`rotate(${i * 90}) translate(0 ${-R + 70}) rotate(${-i * 90})`} textAnchor="middle" dominantBaseline="central" fontSize="27" fontWeight="600" fill={c === "N" ? "#ff3b30" : "#fff"}>{c}</text>
      ))}
      <path d={`M0 ${-R - 2}l-7 -12h14z`} fill="#ff3b30" />
    </>
  );
}

export default function BoussoleDecor({ args = [] }: DecorProps) {
  void args;
  const dial = useRef<SVGGElement>(null);
  const [h, setH] = useState(34);

  useEffect(() => {
    let real: number | null = null;
    let raf = 0;
    let last = 0;
    const t0 = performance.now();
    const onOri = (e: DeviceOrientationEvent) => {
      const w = (e as DeviceOrientationEvent & { webkitCompassHeading?: number }).webkitCompassHeading;
      if (typeof w === "number") real = w;
      else if (e.absolute && typeof e.alpha === "number") real = 360 - e.alpha;
    };
    window.addEventListener("deviceorientation", onOri);
    window.addEventListener("deviceorientationabsolute", onOri as EventListener);
    const loop = (now: number) => {
      const s = (now - t0) / 1000;
      // Dérive calme : deux sinusoïdes lentes, jamais plus de 3° d’écart.
      const head = real ?? 34 + 2.2 * Math.sin(s / 3.1) + 0.8 * Math.sin(s / 1.3);
      dial.current?.setAttribute("transform", `translate(${R + 20} ${R + 20}) rotate(${-head})`);
      if (now - last > 250) {
        last = now;
        setH(Math.round(((head % 360) + 360) % 360));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("deviceorientation", onOri);
      window.removeEventListener("deviceorientationabsolute", onOri as EventListener);
    };
  }, []);

  return (
    <DcScreen className="bs">
      <div className="bs-wrap">
        <svg className="bs-dial" viewBox={`0 0 ${2 * R + 40} ${2 * R + 40}`} role="img" aria-label={`Cap ${h} degrés ${dirOf(h)}`}>
          <line x1={R + 20} y1="2" x2={R + 20} y2="34" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
          <g ref={dial} transform={`translate(${R + 20} ${R + 20}) rotate(-34)`}><Dial /></g>
          <g stroke="#8e8e93" strokeWidth="1.2">
            <line x1={R + 20 - 34} y1={R + 20} x2={R + 20 + 34} y2={R + 20} />
            <line x1={R + 20} y1={R + 20 - 34} x2={R + 20} y2={R + 20 + 34} />
          </g>
          <circle cx={R + 20} cy={R + 20} r="9" fill="none" stroke="#fff" strokeWidth="1.6" />
        </svg>
        <p className="bs-head num" aria-live="off"><b>{h}°</b> <span>{dirOf(h)}</span></p>
        <p className="bs-coord num">50°36′42″ N  3°01′58″ E</p>
        <p className="bs-place">Valmont-sur-Deûle</p>
        <p className="bs-alt num">{t("Altitude : 21 m")}</p>
      </div>
    </DcScreen>
  );
}
