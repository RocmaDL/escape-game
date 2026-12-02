"use client";

// Calculatrice (parodie de l’appli iOS) : clavier rond, opérateur actif en surbrillance,
// AC / C, ±, %, « = » répété, effacement du dernier chiffre en glissant sur l’affichage,
// nombres à la française (espaces, virgule), « Erreur » pour la division par zéro.
import "./calculatrice.css";
import { useRef, useState } from "react";
import { StatusBar } from "../ui/common";

type Op = "+" | "−" | "×" | "÷";
interface Calc {
  /** Saisie brute, point décimal (« 12.5 », « -0. »), ou « Erreur ». */
  disp: string;
  acc: number | null;
  op: Op | null;
  /** La prochaine touche chiffre commence un nouveau nombre. */
  fresh: boolean;
  last: { op: Op; b: number } | null;
}
const START: Calc = { disp: "0", acc: null, op: null, fresh: true, last: null };
const MAX = 9;

const apply = (a: number, b: number, o: Op) => (o === "+" ? a + b : o === "−" ? a - b : o === "×" ? a * b : b === 0 ? Number.NaN : a / b);

function toRaw(n: number): string {
  if (!Number.isFinite(n)) return "Erreur";
  if (n === 0) return "0";
  const abs = Math.abs(n);
  if (abs >= 1e9 || abs < 1e-8) {
    const [m, e] = n.toExponential(6).split("e");
    return `${String(Number(m))}e${Number(e)}`;
  }
  const s = String(Number(n.toPrecision(MAX)));
  const [i, d = ""] = s.split(".");
  const room = Math.max(0, MAX - i.replace("-", "").length);
  return d ? `${i}.${d.slice(0, room)}`.replace(/\.?0+$/, "") || "0" : i;
}

/** Affichage : « 1 234 567,8 » (espace fine insécable entre les milliers). */
function show(raw: string): string {
  if (raw === "Erreur") return raw;
  if (raw.includes("e")) return raw.replace(".", ",");
  const neg = raw.startsWith("-");
  const [i, d] = raw.replace("-", "").split(".");
  const g = i.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${neg ? "-" : ""}${g}${d !== undefined ? `,${d}` : ""}`;
}

const val = (c: Calc) => (c.disp === "Erreur" ? 0 : Number(c.disp));

function press(c: Calc, k: string): Calc {
  if (/^[0-9.]$/.test(k)) {
    if (c.fresh || c.disp === "Erreur") return { ...c, disp: k === "." ? "0." : k, fresh: false };
    if (k === "." && c.disp.includes(".")) return c;
    if (c.disp.replace(/[-.]/g, "").length >= MAX) return c;
    if (c.disp === "0" && k !== ".") return { ...c, disp: k };
    if (c.disp === "-0" && k !== ".") return { ...c, disp: `-${k}` };
    return { ...c, disp: c.disp + k };
  }
  if (k === "AC") return START;
  if (k === "C") return { ...c, disp: "0", fresh: true };
  if (k === "±") {
    if (c.disp === "Erreur") return c;
    const disp = c.disp.startsWith("-") ? c.disp.slice(1) : `-${c.disp}`;
    return { ...c, disp, fresh: c.fresh && c.disp !== "0" ? false : c.fresh };
  }
  if (k === "%") {
    const v = val(c);
    const r = c.acc !== null && (c.op === "+" || c.op === "−") ? (c.acc * v) / 100 : v / 100;
    return { ...c, disp: toRaw(r), fresh: true };
  }
  if (k === "=") {
    if (c.op && c.acc !== null) {
      const b = val(c);
      return { disp: toRaw(apply(c.acc, b, c.op)), acc: null, op: null, fresh: true, last: { op: c.op, b } };
    }
    if (c.last) return { ...c, disp: toRaw(apply(val(c), c.last.b, c.last.op)), fresh: true };
    return { ...c, fresh: true };
  }
  const o = k as Op;
  if (c.op && c.acc !== null && !c.fresh) {
    const r = apply(c.acc, val(c), c.op);
    return { ...c, acc: r, disp: toRaw(r), op: o, fresh: true };
  }
  return { ...c, acc: val(c), op: o, fresh: true };
}

const ROWS: { k: string; label?: string; kind: "fn" | "op" | "num"; wide?: boolean }[][] = [
  [{ k: "CLR", kind: "fn" }, { k: "±", label: "+/−", kind: "fn" }, { k: "%", kind: "fn" }, { k: "÷", kind: "op" }],
  [{ k: "7", kind: "num" }, { k: "8", kind: "num" }, { k: "9", kind: "num" }, { k: "×", kind: "op" }],
  [{ k: "4", kind: "num" }, { k: "5", kind: "num" }, { k: "6", kind: "num" }, { k: "−", kind: "op" }],
  [{ k: "1", kind: "num" }, { k: "2", kind: "num" }, { k: "3", kind: "num" }, { k: "+", kind: "op" }],
  [{ k: "0", kind: "num", wide: true }, { k: ".", label: ",", kind: "num" }, { k: "=", kind: "op" }],
];

let saved: Calc = START;

export function CalculatriceApp({ args = [] }: { args?: string[] }) {
  void args;
  const [c, setC] = useState<Calc>(saved);
  const x0 = useRef<number | null>(null);
  const set = (n: Calc) => {
    saved = n;
    setC(n);
  };
  const text = show(c.disp);
  const len = text.replace(/\u202f/g, "").length;
  const size = len <= 6 ? 86 : len <= 7 ? 78 : len <= 8 ? 70 : len <= 9 ? 64 : len <= 10 ? 58 : 50;
  const clearKey = c.disp !== "0" && !c.fresh ? "C" : "AC";
  return (
    <div className="screen ca">
      <StatusBar />
      <div
        className="ca-disp"
        aria-live="polite"
        aria-label={`Résultat : ${text}`}
        onPointerDown={(e) => (x0.current = e.clientX)}
        onPointerUp={(e) => {
          const s = x0.current;
          x0.current = null;
          if (s === null || Math.abs(e.clientX - s) < 30 || c.fresh || c.disp === "Erreur") return;
          const disp = c.disp.length <= 1 || (c.disp.length === 2 && c.disp.startsWith("-")) ? "0" : c.disp.slice(0, -1);
          set({ ...c, disp });
        }}
      >
        <span className="num" style={{ fontSize: size }}>{text}</span>
      </div>
      <div className="ca-keys">
        {ROWS.flat().map((b) => {
          const k = b.k === "CLR" ? clearKey : b.k;
          const active = b.kind === "op" && b.k !== "=" && c.op === b.k && c.fresh;
          return (
            <button
              key={b.k}
              className={`ca-k ${b.kind}${b.wide ? " wide" : ""}${active ? " on" : ""}`}
              onClick={() => set(press(c, k))}
              aria-label={k === "AC" ? "Tout effacer" : k === "C" ? "Effacer" : b.label ?? k}
              aria-pressed={b.kind === "op" && b.k !== "=" ? active : undefined}
            >
              {b.k === "CLR" ? k : b.label ?? b.k}
            </button>
          );
        })}
      </div>
    </div>
  );
}
