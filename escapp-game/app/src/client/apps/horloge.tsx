"use client";

// Horloge (parodie de l’appli iOS) : horloges (heure de fiction, décalages), alarmes de Max
// (bascules gardées sur cet appareil, ajout d’alarmes), chronomètre et minuteurs qui
// fonctionnent vraiment (temps réel). Contenu servi par le serveur (item « clock »,
// extra/system.ts). Route : #/horloge/<onglet>.
import "./horloge.css";
import { useEffect, useRef, useState } from "react";
import type { ClockItem } from "@/shared/perso";
import { fictionMin, useGame, useTicker } from "../game";
import { back } from "../router";
import { sysAlert, sysPrompt } from "../ui/alert";
import { IosPage, TabBar, Toggle } from "../ui/ios";
import { typo } from "../ui/typo";
import { persoItem, updateLocal, useLocal } from "./perso-kit";

type Tab = "horloges" | "alarmes" | "chrono" | "minuteurs";
// Glyphes des onglets (traits simples, couleur du texte).
const GLYPH: Record<Tab, string> = {
  horloges: "M12 2.5a9.5 9.5 0 100 19 9.5 9.5 0 000-19zM2.5 12h19M12 2.5c2.6 2.7 3.8 5.9 3.8 9.5s-1.2 6.8-3.8 9.5c-2.6-2.7-3.8-5.9-3.8-9.5s1.2-6.8 3.8-9.5z",
  alarmes: "M12 5.5a7.5 7.5 0 100 15 7.5 7.5 0 000-15zM12 9v4l2.6 1.6M4.5 5.5l3-2.5M19.5 5.5l-3-2.5M7 19.5L5.5 21.5M17 19.5l1.5 2",
  chrono: "M12 6a7.5 7.5 0 100 15 7.5 7.5 0 000-15zM12 13.5V9.5M10 2.5h4M12 2.5V6M18.5 6.5l1.4-1.4",
  minuteurs: "M12 3.5a8.5 8.5 0 108.5 8.5M12 3.5V7M12 12l-4-4",
};
const TABS: { id: Tab; label: string }[] = [
  { id: "horloges", label: "Horloges" },
  { id: "alarmes", label: "Alarmes" },
  { id: "chrono", label: "Chronomètre" },
  { id: "minuteurs", label: "Minuteurs" },
];
const TabIc = ({ t }: { t: Tab }) => (
  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden><path d={GLYPH[t]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export function HorlogeApp({ args = [] }: { args?: string[] }) {
  const { state } = useGame();
  const clock = persoItem(state, "clock", "clock");
  const tab = (TABS.find((t) => t.id === args[0])?.id ?? "alarmes") as Tab;
  const bar = <TabBar tabs={TABS.map((t) => ({ id: t.id, label: t.label, icon: <TabIc t={t.id} /> }))} value={tab} onChange={(id) => back(`#/horloge/${id}`)} accent="#ff9f0a" />;
  if (tab === "horloges") return <Clocks clock={clock} bar={bar} />;
  if (tab === "chrono") return <Chrono bar={bar} />;
  if (tab === "minuteurs") return <Timers clock={clock} bar={bar} />;
  return <Alarms clock={clock} bar={bar} />;
}

// ————————————————————————————————— horloges

function Face({ min }: { min: number }) {
  const h = ((min / 60) % 12) * 30;
  const m = (min % 60) * 6;
  return (
    <svg viewBox="0 0 64 64" width="64" height="64" className="hl-face" aria-hidden>
      <circle cx="32" cy="32" r="31" fill="#fff" />
      {Array.from({ length: 12 }, (_, i) => (
        <text key={i} x={32 + 23 * Math.sin((i + 1) * Math.PI / 6)} y={32 - 23 * Math.cos((i + 1) * Math.PI / 6) + 3.4} fontSize="9" textAnchor="middle" fill="#000" fontWeight="600">{i + 1}</text>
      ))}
      <line x1="32" y1="32" x2={32 + 13 * Math.sin((h * Math.PI) / 180)} y2={32 - 13 * Math.cos((h * Math.PI) / 180)} stroke="#000" strokeWidth="2.6" strokeLinecap="round" />
      <line x1="32" y1="32" x2={32 + 21 * Math.sin((m * Math.PI) / 180)} y2={32 - 21 * Math.cos((m * Math.PI) / 180)} stroke="#000" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="32" cy="32" r="2.2" fill="#ff9f0a" />
    </svg>
  );
}

const hm = (min: number) => {
  const m = ((Math.floor(min) % 1440) + 1440) % 1440;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
};

function Clocks({ clock, bar }: { clock?: ClockItem; bar: React.ReactNode }) {
  const { state, now } = useGame();
  useTicker(20_000);
  const min = fictionMin(state, now()) % 1440;
  const cities = clock?.cities ?? [{ name: "Valmont-sur-Deûle", offset: 0 }];
  return (
    <IosPage title="Horloges" className="hl" tabbar={bar}>
      <div className="hl-list">
        {cities.map((c) => {
          const t = min + c.offset;
          const day = t >= 1440 ? "Demain" : t < 0 ? "Hier" : "Aujourd’hui";
          const off = c.offset === 0 ? "+0 h" : `${c.offset > 0 ? "+" : "−"}${Math.abs(c.offset / 60)} h`;
          return (
            <div key={c.name} className="hl-city">
              <Face min={((t % 1440) + 1440) % 1440} />
              <span className="grow"><small>{day}, {off}</small><b>{c.name}</b></span>
              <span className="hl-time num">{hm(t)}</span>
            </div>
          );
        })}
      </div>
    </IosPage>
  );
}

// ————————————————————————————————— alarmes

function Alarms({ clock, bar }: { clock?: ClockItem; bar: React.ReactNode }) {
  const loc = useLocal();
  const [edit, setEdit] = useState(false);
  const alarms = clock?.alarms ?? [];
  const add = async () => {
    const r = await sysPrompt({
      title: "Nouvelle alarme",
      message: "Heure (format 7:30)",
      input: { placeholder: "7:30" },
      actions: [{ id: "x", label: "Annuler", style: "cancel" }, { id: "ok", label: "Enregistrer", bold: true }],
    });
    if (r.id !== "ok") return;
    const m = /^(\d{1,2})[:h]?(\d{2})$/.exec(r.value.trim());
    if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) {
      await sysAlert({ title: "Heure non valide", message: "Saisissez une heure comme 7:30 ou 18:05." });
      return;
    }
    const time = `${Number(m[1])}:${m[2]}`;
    updateLocal((s) => ({ ...s, newAlarms: [...s.newAlarms, { id: `al-${Date.now().toString(36)}`, time, label: "Alarme" }] }));
  };
  const info = (a: { time: string; label: string; days: string }) =>
    void sysAlert({ title: a.time, message: `${a.label}\n${a.days}\nSon : ${clock?.sound ?? "Radar"}\nRépétition d’alarme : activée` });
  const start = <button className="hl-txt" onClick={() => setEdit((e) => !e)}>{edit ? "OK" : "Modifier"}</button>;
  const end = <button className="ios-icbtn hl-acc" onClick={() => void add()} aria-label="Ajouter une alarme"><PlusIc /></button>;
  return (
    <IosPage title="Alarmes" className="hl" tabbar={bar} end={<>{start}{end}</>}>
      <h3 className="hl-h">🛏 Sommeil | Réveil</h3>
      <div className="hl-row muted-row"><span className="grow">Aucune alarme</span><button className="hl-pill" onClick={() => void sysAlert({ title: "Sommeil", message: "Configurez un horaire de sommeil dans l’app Santé." })}>Configurer</button></div>
      <h3 className="hl-h">Autres</h3>
      {loc.newAlarms.map((a) => {
        const on = loc.alarms[a.id] ?? true;
        return (
          <div key={a.id} className={`hl-row${on ? "" : " off"}`}>
            {edit && (
              <button className="hl-del" aria-label={`Supprimer l’alarme de ${a.time}`} onClick={() => updateLocal((s) => ({ ...s, newAlarms: s.newAlarms.filter((x) => x.id !== a.id) }))}>−</button>
            )}
            <button className="grow hl-al" onClick={() => info({ time: a.time, label: a.label, days: "Une seule fois" })}>
              <b className="num">{a.time}</b>
              <small>{a.label}</small>
            </button>
            {!edit && <Toggle label={`Alarme de ${a.time}`} on={on} onChange={(v) => updateLocal((s) => ({ ...s, alarms: { ...s.alarms, [a.id]: v } }))} />}
          </div>
        );
      })}
      {alarms.map((a) => {
        const key = `srv:${a.time}:${a.label}`;
        const on = loc.alarms[key] ?? a.on;
        return (
          <div key={key} className={`hl-row${on ? "" : " off"}`}>
            <button className="grow hl-al" onClick={() => info(a)}>
              <b className="num">{a.time}</b>
              <small>{typo(a.label)}, {a.days.toLowerCase()}</small>
            </button>
            {!edit && <Toggle label={`Alarme de ${a.time}`} on={on} onChange={(v) => updateLocal((s) => ({ ...s, alarms: { ...s.alarms, [key]: v } }))} />}
          </div>
        );
      })}
    </IosPage>
  );
}

// ————————————————————————————————— chronomètre (temps réel, survit à la navigation)

const chrono = { start: 0, acc: 0, running: false, laps: [] as number[] };
const fmtCs = (ms: number) => {
  const cs = Math.floor(ms / 10);
  return `${String(Math.floor(cs / 6000)).padStart(2, "0")}:${String(Math.floor(cs / 100) % 60).padStart(2, "0")},${String(cs % 100).padStart(2, "0")}`;
};

function useFrame(active: boolean) {
  const [, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const loop = () => {
      setN((n) => n + 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active]);
}

function Chrono({ bar }: { bar: React.ReactNode }) {
  const [, force] = useState(0);
  useFrame(chrono.running);
  const elapsed = chrono.acc + (chrono.running ? Date.now() - chrono.start : 0);
  const lapsSum = chrono.laps.reduce((a, b) => a + b, 0);
  const current = elapsed - lapsSum;
  const toggle = () => {
    if (chrono.running) {
      chrono.acc += Date.now() - chrono.start;
      chrono.running = false;
    } else {
      chrono.start = Date.now();
      chrono.running = true;
    }
    force((n) => n + 1);
  };
  const lapOrReset = () => {
    if (chrono.running) chrono.laps = [...chrono.laps, current];
    else Object.assign(chrono, { acc: 0, laps: [] });
    force((n) => n + 1);
  };
  const best = chrono.laps.length > 1 ? Math.min(...chrono.laps) : -1;
  const worst = chrono.laps.length > 1 ? Math.max(...chrono.laps) : -1;
  return (
    <IosPage title="" large={false} className="hl hl-chrono" tabbar={bar}>
      <div className="hl-big num" role="timer" aria-live="off">{fmtCs(elapsed)}</div>
      <div className="hl-btns">
        <button className="hl-round grey" onClick={lapOrReset} disabled={!chrono.running && elapsed === 0}>{chrono.running || elapsed === 0 ? "Tour" : "Réinit."}</button>
        <button className={`hl-round ${chrono.running ? "red" : "green"}`} onClick={toggle}>{chrono.running ? "Arrêter" : "Démarrer"}</button>
      </div>
      <div className="hl-laps">
        {(elapsed > 0 || chrono.laps.length > 0) && (
          <div className="hl-lap"><span>Tour {chrono.laps.length + 1}</span><span className="num">{fmtCs(current)}</span></div>
        )}
        {[...chrono.laps].map((l, i) => ({ l, i })).reverse().map(({ l, i }) => (
          <div key={i} className={`hl-lap${l === best ? " best" : l === worst ? " worst" : ""}`}><span>Tour {i + 1}</span><span className="num">{fmtCs(l)}</span></div>
        ))}
      </div>
    </IosPage>
  );
}

// ————————————————————————————————— minuteurs

interface Running { label: string; total: number; end: number; left: number; paused: boolean }
let running: Running | null = null;
let fireTimer: ReturnType<typeof setTimeout> | null = null;
const timerListeners = new Set<() => void>();
const ping = () => timerListeners.forEach((l) => l());

function arm() {
  if (fireTimer) clearTimeout(fireTimer);
  fireTimer = null;
  if (!running || running.paused) return;
  fireTimer = setTimeout(() => {
    const label = running?.label ?? "Minuteur";
    running = null;
    ping();
    void sysAlert({ title: "Minuteur", message: label, actions: [{ id: "stop", label: "Arrêter", bold: true }] });
  }, Math.max(0, running.end - Date.now()));
}

function startTimer(sec: number, label: string) {
  running = { label, total: sec * 1000, end: Date.now() + sec * 1000, left: sec * 1000, paused: false };
  arm();
  ping();
}

const fmtSec = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor(s / 60) % 60;
  const ss = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}` : `${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
};
const fmtDur = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor(s / 60) % 60;
  return [h ? `${h} h` : "", m ? `${m} min` : "", s % 60 ? `${s % 60} s` : ""].filter(Boolean).join(" ");
};

function Wheel({ max, value, onChange, unit }: { max: number; value: number; onChange: (v: number) => void; unit: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const H = 34;
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = value * H;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="hl-wheel">
      <div
        ref={ref}
        className="hl-wcol"
        role="listbox"
        aria-label={unit}
        onScroll={(e) => {
          const v = Math.max(0, Math.min(max, Math.round(e.currentTarget.scrollTop / H)));
          if (v !== value) onChange(v);
        }}
      >
        {Array.from({ length: max + 1 }, (_, i) => (
          <div key={i} role="option" aria-selected={i === value} className={i === value ? "on" : ""} onClick={() => ref.current?.scrollTo({ top: i * H, behavior: "smooth" })}>{i}</div>
        ))}
      </div>
      <span className="hl-unit">{unit}</span>
    </div>
  );
}

function Timers({ clock, bar }: { clock?: ClockItem; bar: React.ReactNode }) {
  const [, force] = useState(0);
  const [h, setH] = useState(0);
  const [m, setM] = useState(15);
  const [s, setS] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    timerListeners.add(l);
    return () => void timerListeners.delete(l);
  }, []);
  useFrame(!!running && !running.paused);
  const r = running;
  const left = r ? (r.paused ? r.left : Math.max(0, r.end - Date.now())) : 0;
  const pause = () => {
    if (!r) return;
    if (r.paused) {
      r.end = Date.now() + r.left;
      r.paused = false;
    } else {
      r.left = Math.max(0, r.end - Date.now());
      r.paused = true;
    }
    arm();
    force((n) => n + 1);
  };
  const cancel = () => {
    running = null;
    arm();
    force((n) => n + 1);
  };
  const total = h * 3600 + m * 60 + s;
  const C = 2 * Math.PI * 140;
  return (
    <IosPage title="Minuteurs" className="hl" tabbar={bar}>
      {r ? (
        <div className="hl-run">
          <svg viewBox="0 0 300 300" className="hl-ring" aria-hidden>
            <circle cx="150" cy="150" r="140" fill="none" stroke="#2c2c2e" strokeWidth="8" />
            <circle cx="150" cy="150" r="140" fill="none" stroke="#ff9f0a" strokeWidth="8" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - left / r.total)} transform="rotate(-90 150 150)" />
          </svg>
          <div className="hl-runin">
            <b className="num" role="timer">{fmtSec(Math.ceil(left / 1000))}</b>
            <small>{typo(r.label)}</small>
          </div>
        </div>
      ) : (
        <div className="hl-pick">
          <Wheel max={23} value={h} onChange={setH} unit="heures" />
          <Wheel max={59} value={m} onChange={setM} unit="min" />
          <Wheel max={59} value={s} onChange={setS} unit="s" />
        </div>
      )}
      <div className="hl-btns">
        <button className="hl-round grey" onClick={cancel} disabled={!r}>Annuler</button>
        {r ? (
          <button className={`hl-round ${r.paused ? "green" : "orange"}`} onClick={pause}>{r.paused ? "Reprendre" : "Pause"}</button>
        ) : (
          <button className="hl-round green" disabled={!total} onClick={() => startTimer(total, "Minuteur")}>Démarrer</button>
        )}
      </div>
      <div className="hl-sound"><span className="grow">Fin du minuteur</span><span className="muted">{clock?.sound ?? "Radar"}</span></div>
      <h3 className="hl-h2">Récents</h3>
      {(clock?.timers ?? []).map((t) => (
        <div key={t.label} className="hl-row">
          <span className="grow hl-al"><b className="num">{fmtSec(t.sec)}</b><small>{typo(t.label)} · {fmtDur(t.sec)}</small></span>
          <button className="hl-play" aria-label={`Lancer ${t.label}`} onClick={() => startTimer(t.sec, t.label)}>▶︎</button>
        </div>
      ))}
    </IosPage>
  );
}

function PlusIc() {
  return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>;
}
