"use client";

// Météo (parodie de l’appli iOS) : une page par ville (Ma position d’abord), prévision heure
// par heure qui commence à « Maint. » avec lever et coucher du soleil, dix jours avec barres
// de températures, vigilance, cartes de détail ; liste des villes. Contenu servi par le
// serveur (item « forecast », extra/system.ts) ; repli sur le widget (« weather »).
import "./meteo.css";
import { useMemo, useRef, useState } from "react";
import type { WeatherItem } from "@/shared/types";
import type { ForecastCity, ForecastItem, Sky } from "@/shared/perso";
import { fictionMin, useGame, useTicker } from "../game";
import { StatusBar } from "../ui/common";
import { SearchField } from "../ui/ios";
import { typo } from "../ui/typo";
import { persoItem } from "./perso-kit";

const ICON: Record<Sky, string> = {
  soleil: "☀️", eclaircie: "⛅", nuage: "☁️", pluie: "🌧️", averse: "🌦️", orage: "⛈️",
  brouillard: "🌫️", vent: "💨", lune: "🌙", "nuit-nuage": "☁️", neige: "❄️",
};
const RAIN: Sky[] = ["pluie", "averse", "orage", "neige"];

function fromWidget(w: WeatherItem): ForecastCity {
  return {
    name: w.city, sub: "Ma position", offset: 0, now: w.now, sky: (w.hours[0]?.sky as Sky) ?? "pluie", skyLabel: w.sky, hi: w.max, lo: w.min,
    summary: w.summary ?? "", bg: "linear-gradient(180deg, #4a5568 0%, #1a2029 100%)",
    hours: w.hours.map((x) => ({ d: 0, h: Number(/\d+/.exec(x.h)?.[0] ?? 0), t: x.t, sky: x.sky as Sky })),
    days: w.days.map((x) => ({ d: x.d, lo: x.min, hi: x.max, sky: x.sky as Sky, rain: x.rain })),
    cards: w.cards,
  };
}

let lastIdx = 0;

export function MeteoApp() {
  const { state, now } = useGame();
  useTicker(30_000);
  const fc = persoItem(state, "forecast", "forecast") as ForecastItem | undefined;
  const w = state.items.weather as WeatherItem | undefined;
  const cities = useMemo(() => fc?.cities ?? (w ? [fromWidget(w)] : []), [fc, w]);
  const [idx, setIdxState] = useState(lastIdx);
  const [list, setList] = useState(false);
  const setIdx = (i: number) => {
    lastIdx = i;
    setIdxState(i);
  };
  const min = fictionMin(state, now());
  const touch = useRef<number | null>(null);
  if (!cities.length) return <div className="screen wx"><StatusBar /><p className="empty">Aucune donnée météo</p></div>;
  if (list) return <CityList cities={cities} min={min} onPick={(i) => { setIdx(i); setList(false); }} />;
  const c = cities[Math.min(idx, cities.length - 1)];
  return (
    <div className="screen wx" style={{ background: c.bg }}>
      <StatusBar />
      <div
        className="scroll wx-scroll"
        onPointerDown={(e) => (touch.current = e.clientX)}
        onPointerUp={(e) => {
          const x0 = touch.current;
          touch.current = null;
          if (x0 === null || Math.abs(e.clientX - x0) < 70) return;
          if (e.clientX < x0 && idx < cities.length - 1) setIdx(idx + 1);
          if (e.clientX > x0 && idx > 0) setIdx(idx - 1);
        }}
      >
        <City c={c} min={min} />
      </div>
      <nav className="wx-bar">
        <button aria-label="Carte" className="wx-ic" onClick={() => setList(true)}><MapIc /></button>
        <span className="wx-dots" aria-label={`Ville ${idx + 1} sur ${cities.length}`}>
          {cities.map((x, i) => <i key={x.name} className={i === idx ? "on" : ""}>{i === 0 && x.sub ? "➤" : ""}</i>)}
        </span>
        <button aria-label="Liste des villes" className="wx-ic" onClick={() => setList(true)}><ListIc /></button>
      </nav>
    </div>
  );
}

function City({ c, min }: { c: ForecastCity; min: number }) {
  const hourNow = Math.floor(min / 60) % 24;
  const start = Math.max(0, c.hours.findIndex((x) => x.d === 0 && x.h === hourNow));
  const next = c.hours.slice(start + 1, start + 25);
  const local = (h: number) => (((h + Math.round(c.offset / 60)) % 24) + 24) % 24;
  const sunAt = (s?: string) => (s ? Number(s.split(":")[0]) : -1);
  const strip: { k: string; top: string; icon: string; bottom: string; rain?: number }[] = [{ k: "now", top: "Maint.", icon: ICON[c.sky], bottom: `${c.now}°` }];
  for (const x of next) {
    strip.push({ k: `${x.d}-${x.h}`, top: `${local(x.h)} h`, icon: ICON[x.sky], bottom: `${x.t}°`, rain: RAIN.includes(x.sky) ? x.rain : undefined });
    if (c.sun && x.h === sunAt(c.sun.rise)) strip.push({ k: `r${x.d}`, top: c.sun.rise, icon: "🌅", bottom: "Lever du soleil" });
    if (c.sun && x.h === sunAt(c.sun.set)) strip.push({ k: `s${x.d}`, top: c.sun.set, icon: "🌇", bottom: "Coucher du soleil" });
  }
  const gmin = Math.min(...c.days.map((d) => d.lo));
  const gmax = Math.max(...c.days.map((d) => d.hi));
  const pct = (t: number) => ((t - gmin) / Math.max(1, gmax - gmin)) * 100;
  return (
    <>
      <header className="wx-head">
        <h1>{c.sub ?? c.name}</h1>
        {c.sub && <small>{c.name}</small>}
        <b className="num">{c.now}°</b>
        <span>{c.skyLabel}</span>
        <span className="num">Max. : {c.hi}° Min. : {c.lo}°</span>
      </header>
      {c.alert && (
        <section className="wx-card wx-alert">
          <h3>⚠︎ {c.alert.title}</h3>
          <p>{typo(c.alert.text)}</p>
          <small>{c.alert.source}</small>
        </section>
      )}
      <section className="wx-card">
        {c.summary && <p className="wx-sum">{typo(c.summary)}</p>}
        <div className="wx-hours" role="list" aria-label="Prévisions heure par heure">
          {strip.map((s) => (
            <div key={s.k} role="listitem" className={s.k.startsWith("r") || s.k.startsWith("s") ? "sun" : ""}>
              <small className="num">{s.top}</small>
              <span className="wx-i" aria-hidden>{s.icon}</span>
              {s.rain !== undefined && s.rain >= 30 && <em className="num">{s.rain} %</em>}
              <b className="num">{s.bottom}</b>
            </div>
          ))}
        </div>
      </section>
      <section className="wx-card">
        <h3 className="wx-cap">📅 Prévisions sur 10 jours</h3>
        {c.days.map((d, i) => (
          <div key={`${d.d}${i}`} className="wx-day">
            <span className="wx-dn">{i === 0 ? "Auj." : d.d}</span>
            <span className="wx-di" aria-hidden>{ICON[d.sky]}{d.rain !== undefined && d.rain >= 30 && <em className="num">{d.rain} %</em>}</span>
            <span className="wx-lo num">{d.lo}°</span>
            <span className="wx-range" aria-label={`de ${d.lo}° à ${d.hi}°`}>
              <i style={{ left: `${pct(d.lo)}%`, width: `${Math.max(6, pct(d.hi) - pct(d.lo))}%` }} />
              {i === 0 && <u style={{ left: `${pct(c.now)}%` }} />}
            </span>
            <span className="wx-hi num">{d.hi}°</span>
          </div>
        ))}
      </section>
      {!!c.cards?.length && (
        <div className="wx-grid">
          {c.cards.map((x) => (
            <section key={x.title} className="wx-card wx-tile">
              <h3 className="wx-cap">{x.title}</h3>
              <b className="num">{x.value}</b>
              <p>{typo(x.note)}</p>
            </section>
          ))}
        </div>
      )}
      <p className="wx-src">Météo pour {c.name} · Données Météo Nord</p>
    </>
  );
}

function CityList({ cities, min, onPick }: { cities: ForecastCity[]; min: number; onPick: (i: number) => void }) {
  const [q, setQ] = useState("");
  const clock = (off: number) => {
    const m = (((min + off) % 1440) + 1440) % 1440;
    return `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, "0")}`;
  };
  const shown = cities.map((c, i) => ({ c, i })).filter(({ c }) => !q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="screen wx wx-list">
      <StatusBar />
      <div className="scroll">
        <h1 className="lt">Météo</h1>
        <SearchField value={q} onChange={setQ} placeholder="Rechercher une ville ou un aéroport" />
        {shown.length === 0 && <p className="empty">Aucun résultat</p>}
        {shown.map(({ c, i }) => (
          <button key={c.name} className="wx-city" style={{ background: c.bg }} onClick={() => onPick(i)}>
            <span className="wx-cl">
              <b>{c.sub ?? c.name}</b>
              <small className="num">{c.sub ? c.name : clock(c.offset)}</small>
              <span>{c.skyLabel}</span>
            </span>
            <span className="wx-cr">
              <b className="num">{c.now}°</b>
              <small className="num">Max. : {c.hi}° Min. : {c.lo}°</small>
            </span>
          </button>
        ))}
        <p className="wx-src">Données Météo Nord</p>
        <div style={{ height: 40 }} />
      </div>
    </div>
  );
}

function MapIc() {
  return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d="M3 6.5l5.5-2.5 7 2.5L21 4v13.5L15.5 20l-7-2.5L3 20z M8.5 4v13.5 M15.5 6.5V20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>;
}
function ListIc() {
  return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d="M8 6.5h12M8 12h12M8 17.5h12" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /><circle cx="4.2" cy="6.5" r="1.3" fill="currentColor" /><circle cx="4.2" cy="12" r="1.3" fill="currentColor" /><circle cx="4.2" cy="17.5" r="1.3" fill="currentColor" /></svg>;
}
