"use client";

// Minuteur et calculatrice du centre de contrôle. Rien à résoudre ici.
import { useEffect, useRef, useState } from "react";
import { useGame, useTicker } from "../game";
import { vibrate } from "../sound";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function custody(startedAt: number | null, now: number) {
  const elapsed = startedAt ? Math.max(0, (now - startedAt) / 1000) : 0;
  const left = Math.max(0, 48 * 3600 - elapsed);
  const h = Math.floor(left / 3600);
  const m = Math.floor((left % 3600) / 60);
  const s = Math.floor(left % 60);
  return { text: `${h}:${pad(m)}:${pad(s)}`, done: left <= 0 };
}

export function TimerSheet({ onClose }: { onClose: () => void }) {
  const { state, now } = useGame();
  useTicker(1000);
  const left = custody(state.startedAt, now());
  const [end, setEnd] = useState<number | null>(null);
  const rang = useRef(false);
  const remain = end ? Math.max(0, Math.ceil((end - Date.now()) / 1000)) : null;
  useEffect(() => {
    if (remain === 0 && end && !rang.current) {
      rang.current = true;
      vibrate([80, 60, 80, 60, 120]);
    }
  }, [remain, end]);
  return (
    <section className="cc-tool" aria-label="Minuteur">
      <header>
        <button type="button" onClick={onClose}>Fermer</button>
        <b>Minuteur</b>
        <span />
      </header>
      <p className="tool-k">Garde à vue</p>
      <p className="tool-big num">{left.text}</p>
      <p className="tool-sub">{left.done ? "Les 48 h sont passées." : "Il reste ça avant la fin des 48 h."}</p>
      <div className="tool-row">
        {[1, 5, 15].map((m) => (
          <button key={m} type="button" onClick={() => { rang.current = false; setEnd(Date.now() + m * 60000); }}>
            {m} min
          </button>
        ))}
      </div>
      {remain !== null && (
        <p className="tool-sub" role="status">
          {remain > 0 ? `Sonnerie dans ${Math.floor(remain / 60)}:${pad(remain % 60)}` : "Ça sonne. Personne ne vient."}
        </p>
      )}
    </section>
  );
}

function showNum(n: number): string {
  if (!Number.isFinite(n)) return "Erreur";
  const r = Math.round(n * 1e8) / 1e8;
  let s = String(r);
  if (s.replace("-", "").replace(".", "").length > 9) s = r.toExponential(3);
  return s.replace(".", ",");
}

export function CalcSheet({ onClose }: { onClose: () => void }) {
  const [disp, setDisp] = useState("0");
  const acc = useRef<number | null>(null);
  const op = useRef<string | null>(null);
  const fresh = useRef(true);

  const value = () => Number(disp.replace(",", "."));
  const apply = (a: number, b: number, o: string) => {
    if (o === "+") return a + b;
    if (o === "−") return a - b;
    if (o === "×") return a * b;
    return b === 0 ? Number.NaN : a / b;
  };
  const digit = (d: string) => {
    setDisp((cur) => {
      if (cur === "Erreur" || fresh.current) {
        fresh.current = false;
        return d === "," ? "0," : d;
      }
      if (d === "," && cur.includes(",")) return cur;
      if (cur.replace("-", "").replace(",", "").length >= 9) return cur;
      if (cur === "0" && d !== ",") return d;
      return cur + d;
    });
  };
  const operate = (next: string) => {
    const b = value();
    if (acc.current === null || op.current === null || fresh.current) acc.current = b;
    else acc.current = apply(acc.current, b, op.current);
    setDisp(showNum(acc.current));
    op.current = next;
    fresh.current = true;
  };
  const equals = () => {
    if (acc.current === null || op.current === null) return;
    const r = apply(acc.current, value(), op.current);
    acc.current = null;
    op.current = null;
    fresh.current = true;
    setDisp(showNum(r));
  };
  const keys = ["C", "+/−", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "0", ",", "="];
  const press = (k: string) => {
    if (k === "C") {
      acc.current = null;
      op.current = null;
      fresh.current = true;
      setDisp("0");
      return;
    }
    if (k === "+/−") {
      setDisp(showNum(-value()));
      return;
    }
    if (k === "%") {
      setDisp(showNum(value() / 100));
      fresh.current = true;
      return;
    }
    if (k === "=") return equals();
    if ("÷×−+".includes(k)) return operate(k);
    digit(k);
  };
  return (
    <section className="cc-tool" aria-label="Calculatrice">
      <header>
        <button type="button" onClick={onClose}>Fermer</button>
        <b>Calculatrice</b>
        <span />
      </header>
      <p className="tool-big num" aria-live="polite">{disp}</p>
      <div className="calc">
        {keys.map((k) => (
          <button key={k} type="button" className={k === "0" ? "zero" : ""} data-op={"÷×−+=÷".includes(k) ? "1" : undefined} onClick={() => press(k)}>
            {k}
          </button>
        ))}
      </div>
    </section>
  );
}
