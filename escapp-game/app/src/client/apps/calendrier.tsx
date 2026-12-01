"use client";

import type { CalendarItem } from "@/shared/types";
import { useGame } from "../game";
import { back } from "../router";
import { StatusBar } from "../ui/common";

const WEEK = [
  { date: "2026-11-23", label: "L" },
  { date: "2026-11-24", label: "M" },
  { date: "2026-11-25", label: "M" },
  { date: "2026-11-26", label: "J" },
  { date: "2026-11-27", label: "V" },
  { date: "2026-11-28", label: "S" },
  { date: "2026-11-29", label: "D" },
];

const TODAY = "2026-11-28";

export function CalendrierApp({ day }: { day?: string }) {
  const { state } = useGame();
  const cal = state.items.calendar as CalendarItem | undefined;
  const events = [...(cal?.events ?? [])].sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));
  const focus = day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : TODAY;
  const shown = events.filter((e) => e.date === focus);
  const later = events.filter((e) => e.date !== focus);
  return (
    <div className="screen">
      <StatusBar />
      <header className="nav">
        <button className="back" onClick={() => back("#/")}>Accueil</button>
        <h2>Calendrier</h2>
        <span />
      </header>
      <div className="scroll" style={{ padding: "8px 16px 32px" }}>
        <p style={{ fontSize: 28, fontWeight: 700, margin: "8px 0 2px" }}>Novembre</p>
        <p className="small">Samedi 28 · rien de prévu. Le téléphone, lui, a tout noté avant.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6, margin: "16px 0" }}>
          {WEEK.map((d) => {
            const on = d.date === focus;
            const has = events.some((e) => e.date === d.date);
            return (
              <div key={d.date} style={{ textAlign: "center" }}>
                <div className="small">{d.label}</div>
                <div className="num" style={{ margin: "4px auto", width: 32, height: 32, borderRadius: 16, display: "grid", placeItems: "center", background: on ? "#ff3b30" : "transparent", fontWeight: 650 }}>{d.date.slice(8)}</div>
                {has && <i style={{ display: "block", width: 5, height: 5, borderRadius: 3, background: "#ff9f0a", margin: "0 auto" }} />}
              </div>
            );
          })}
        </div>
        <h3 style={{ fontSize: 15, color: "var(--text2)", margin: "8px 0" }}>{focus === TODAY ? "Aujourd’hui" : focus}</h3>
        {shown.length === 0 && <p className="small">Aucun évènement. La garde à vue n’était pas dans l’agenda.</p>}
        {shown.map((e) => <EventRow key={e.id} e={e} />)}
        {later.length > 0 && <h3 style={{ fontSize: 15, color: "var(--text2)", margin: "18px 0 8px" }}>Autour</h3>}
        {later.map((e) => <EventRow key={e.id} e={e} />)}
      </div>
    </div>
  );
}

function EventRow({ e }: { e: CalendarItem["events"][number] }) {
  return (
    <div style={{ display: "flex", gap: 10, padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
      <i style={{ width: 4, borderRadius: 2, background: e.color ?? "#0a84ff", flex: "none" }} />
      <div>
        <b>{e.title}</b>
        <div className="small">{[e.time, e.place, e.date === TODAY ? "aujourd’hui" : e.date.slice(8) + " nov."].filter(Boolean).join(" · ")}</div>
        {e.note && <div className="small">{e.note}</div>}
      </div>
    </div>
  );
}
