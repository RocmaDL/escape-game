"use client";

import type { WeatherItem } from "@/shared/types";
import { useGame } from "../game";
import { back } from "../router";
import { StatusBar } from "../ui/common";

const FALLBACK: Omit<WeatherItem, "t"> = {
  kind: "weather",
  id: "weather",
  city: "Valmont-sur-Deûle",
  now: 9,
  min: 6,
  max: 11,
  sky: "Pluie",
  quip: "Le ciel a choisi le gris.",
  hours: [
    { h: "7 h", t: 8, sky: "pluie" },
    { h: "9 h", t: 9, sky: "pluie" },
    { h: "12 h", t: 11, sky: "averse" },
    { h: "18 h", t: 8, sky: "pluie" },
  ],
  days: [{ d: "Sam.", min: 6, max: 11, sky: "pluie", rain: 80 }],
  cards: [{ title: "Ressenti", value: "6°", note: "Le vent du quai." }],
};

const GLYPH: Record<string, string> = { pluie: "🌧", averse: "💧", nuage: "☁", orage: "⚡", lune: "🌙" };

export function MeteoApp() {
  const { state } = useGame();
  const w = (state.items.weather as WeatherItem | undefined) ?? FALLBACK;
  return (
    <div className="screen" style={{ background: "linear-gradient(180deg, #3d4d66, #1c2433 55%, #12161e)" }}>
      <StatusBar />
      <header className="nav">
        <button className="back" onClick={() => back("#/")}>Accueil</button>
        <h2>Météo</h2>
        <span />
      </header>
      <div className="scroll" style={{ padding: "8px 16px 32px" }}>
        <p className="small" style={{ textAlign: "center", margin: "8px 0 0" }}>{w.city}</p>
        <p className="num" style={{ textAlign: "center", fontSize: 84, fontWeight: 200, margin: "0", lineHeight: 1 }}>{w.now}°</p>
        <p style={{ textAlign: "center", fontSize: 22, margin: "4px 0" }}>{w.sky}</p>
        <p className="num" style={{ textAlign: "center", color: "rgba(255,255,255,.8)" }}>Max. {w.max}° · Min. {w.min}°</p>
        <p className="small" style={{ textAlign: "center" }}>{w.quip}</p>
        <div style={{ display: "flex", gap: 8, overflowX: "auto", marginTop: 18 }}>
          {w.hours.map((h) => (
            <div key={h.h} style={{ flex: "none", width: 64, textAlign: "center", background: "rgba(255,255,255,.1)", borderRadius: 14, padding: "10px 0" }}>
              <div className="small">{h.h}</div>
              <div style={{ fontSize: 22, margin: "6px 0" }}>{GLYPH[h.sky] ?? "☁"}</div>
              <div className="num">{h.t}°</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 18, background: "rgba(255,255,255,.1)", borderRadius: 16, overflow: "hidden" }}>
          {w.days.map((d) => (
            <div key={d.d} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderBottom: "1px solid rgba(255,255,255,.08)" }}>
              <span style={{ width: 42 }}>{d.d}</span>
              <span>{GLYPH[d.sky] ?? "☁"}</span>
              <span className="small" style={{ flex: 1 }}>{d.rain} %</span>
              <span className="num">{d.min}° {d.max}°</span>
            </div>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 14 }}>
          {w.cards.map((c) => (
            <div key={c.title} style={{ background: "rgba(255,255,255,.1)", borderRadius: 16, padding: 12 }}>
              <div className="small">{c.title}</div>
              <div style={{ fontSize: 22, fontWeight: 650, margin: "4px 0" }}>{c.value}</div>
              <div className="small">{c.note}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
