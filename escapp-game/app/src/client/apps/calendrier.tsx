"use client";

// Calendrier (parodie de l’appli iOS) : vue mois (semaines du lundi au dimanche, pastilles
// par calendrier), liste du jour touché, fiche d’événement, choix des calendriers affichés.
// Contenu servi par le serveur (extra/system.ts) ; récurrences lues ici :
// « weekly » ou « yearly », options « ;until=AAAA-MM-JJ » et « ;except=AAAA-MM-JJ,… ».
import "./calendrier.css";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CalendarItem } from "@/shared/types";
import { MONTHS, WEEKDAYS } from "@/shared/fiction-date";
import { useGame } from "../game";
import { IosPage } from "../ui/ios";
import { typo } from "../ui/typo";

type Ev = CalendarItem["events"][number];
type Cal = NonNullable<CalendarItem["calendars"]>[number];

const TODAY = "2026-11-28";
const DAYS = ["L", "M", "M", "J", "V", "S", "D"];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const utc = (s: string) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
const wdOf = (s: string) => new Date(utc(s)).getUTCDay();
const minOf = (t?: string) => (t ? Number(t.split(":")[0]) * 60 + Number(t.split(":")[1]) : -1);
const hidden = new Set<string>();

function occursOn(e: Ev, date: string): boolean {
  if (!e.recur) return e.date === date;
  if (date < e.date) return false;
  const [kind, ...opts] = e.recur.split(";");
  const o = Object.fromEntries(opts.map((x) => x.split("=") as [string, string]));
  if (o.until && date > o.until) return false;
  if (o.except?.split(",").includes(date)) return false;
  if (kind === "weekly") return Math.round((utc(date) - utc(e.date)) / 86_400_000) % 7 === 0;
  if (kind === "yearly") return e.date.slice(5) === date.slice(5);
  return e.date === date;
}

const MONTHS_SHORT = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

/** « samedi 28 nov. 2026 » (ou « samedi 28 novembre 2026 »). */
function longDay(date: string, short = true): string {
  const d = Number(date.slice(8, 10));
  const mo = Number(date.slice(5, 7)) - 1;
  return `${WEEKDAYS[wdOf(date)]} ${d === 1 ? "1er" : d} ${short ? MONTHS_SHORT[mo] : MONTHS[mo]} ${date.slice(0, 4)}`;
}

export function CalendrierApp({ day }: { day?: string }) {
  const { state } = useGame();
  const cal = state.items.calendar as CalendarItem | undefined;
  const cals = useMemo(() => cal?.calendars ?? [{ id: "perso", name: "Perso", color: "#0a84ff" }], [cal]);
  const start = day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : TODAY;
  const [sel, setSel] = useState(start);
  const [ym, setYm] = useState({ y: Number(start.slice(0, 4)), m: Number(start.slice(5, 7)) - 1 });
  const [open, setOpen] = useState<{ e: Ev; date: string } | null>(null);
  const [picker, setPicker] = useState(false);
  const [, force] = useState(0);
  const touch = useRef<number | null>(null);
  // Un lien vers un autre jour (#/calendrier/AAAA-MM-JJ) alors que l’appli est ouverte.
  useEffect(() => {
    setSel(start);
    setYm({ y: Number(start.slice(0, 4)), m: Number(start.slice(5, 7)) - 1 });
    setOpen(null);
  }, [start]);

  const colorOf = (e: Ev) => cals.find((c) => c.id === e.cal)?.color ?? e.color ?? "#0a84ff";
  const events = (cal?.events ?? []).filter((e) => !hidden.has(e.cal ?? "perso"));
  const on = (date: string) => events.filter((e) => occursOn(e, date)).sort((a, b) => (a.allDay ? -1 : b.allDay ? 1 : minOf(a.time) - minOf(b.time)));

  if (open) return <EventPage e={open.e} date={open.date} cal={cals.find((c) => c.id === open.e.cal)} color={colorOf(open.e)} onBack={() => setOpen(null)} />;
  if (picker) {
    return (
      <IosPage title="Calendriers" large={false} onBack={() => setPicker(false)} backLabel={cap(MONTHS[ym.m])} className="cl">
        <div className="group" style={{ marginTop: 12 }}>
          {cals.map((c) => {
            const shown = !hidden.has(c.id);
            return (
              <button key={c.id} className="cell" role="checkbox" aria-checked={shown} onClick={() => { if (shown) hidden.add(c.id); else hidden.delete(c.id); force((n) => n + 1); }}>
                <span className={`cl-check${shown ? " on" : ""}`} style={{ ["--c" as string]: c.color }} aria-hidden />
                <span className="grow"><span className="t">{c.name}</span>{c.shared && <span className="s">Partagé par {c.shared}</span>}</span>
              </button>
            );
          })}
        </div>
        <p className="small pad" style={{ marginTop: 10 }}>Les calendriers de Nuage+ sont synchronisés avec ce jPhone.</p>
      </IosPage>
    );
  }

  const first = new Date(Date.UTC(ym.y, ym.m, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const n = new Date(Date.UTC(ym.y, ym.m + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => iso(ym.y, ym.m, i + 1))];
  while (cells.length % 7) cells.push(null);
  const shift = (k: number) => setYm(({ y, m }) => ({ y: y + Math.floor((m + k) / 12), m: (((m + k) % 12) + 12) % 12 }));
  const list = on(sel);
  const selD = Number(sel.slice(8, 10));

  return (
    <IosPage
      title=""
      large={false}
      className="cl"
      end={<button className="ios-icbtn" onClick={() => setPicker(true)} aria-label="Calendriers"><ListIc /></button>}
      tabbar={
        <nav className="cl-bar">
          <button onClick={() => { setSel(TODAY); setYm({ y: 2026, m: 10 }); }}>Aujourd’hui</button>
          <button onClick={() => setPicker(true)}>Calendriers</button>
        </nav>
      }
    >
      <div className="cl-head">
        <button className="cl-arrow" onClick={() => shift(-1)} aria-label="Mois précédent">‹</button>
        <h1><span>{cap(MONTHS[ym.m])}</span> <small className="num">{ym.y}</small></h1>
        <button className="cl-arrow" onClick={() => shift(1)} aria-label="Mois suivant">›</button>
      </div>
      <div className="cl-wd" aria-hidden>{DAYS.map((d, i) => <span key={i} className={i > 4 ? "we" : ""}>{d}</span>)}</div>
      <div
        className="cl-grid"
        role="grid"
        aria-label={`${cap(MONTHS[ym.m])} ${ym.y}`}
        onPointerDown={(e) => (touch.current = e.clientX)}
        onPointerUp={(e) => {
          const x0 = touch.current;
          touch.current = null;
          if (x0 !== null && Math.abs(e.clientX - x0) > 60) shift(e.clientX < x0 ? 1 : -1);
        }}
      >
        {cells.map((c, i) => {
          if (!c) return <span key={`x${i}`} className="cl-day empty" />;
          const evs = on(c);
          const dots = [...new Set(evs.map(colorOf))].slice(0, 3);
          const isToday = c === TODAY;
          const isSel = c === sel;
          return (
            <button key={c} role="gridcell" aria-selected={isSel} className={`cl-day${isToday ? " today" : ""}${isSel ? " sel" : ""}${i % 7 > 4 ? " we" : ""}`} onClick={() => setSel(c)} aria-label={`${longDay(c, false)}${evs.length ? `, ${evs.length} événement${evs.length > 1 ? "s" : ""}` : ""}`}>
              <b className="num">{Number(c.slice(8))}</b>
              <span className="cl-dots">{dots.map((d) => <i key={d} style={{ background: d }} />)}</span>
            </button>
          );
        })}
      </div>
      <h2 className="cl-dayh">{cap(WEEKDAYS[wdOf(sel)])} {selD === 1 ? "1er" : selD} {MONTHS[Number(sel.slice(5, 7)) - 1]}{sel.slice(0, 4) !== String(ym.y) || sel.slice(0, 4) !== "2026" ? ` ${sel.slice(0, 4)}` : ""}</h2>
      {list.length === 0 ? (
        <p className="cl-none">Aucun événement</p>
      ) : (
        <div className="cl-list">
          {list.map((e) => (
            <button key={e.id} className={`cl-ev${e.status ? ` ${e.status}` : ""}`} onClick={() => setOpen({ e, date: sel })}>
              <span className="cl-time num">{e.allDay ? <small>toute la journée</small> : <><b>{e.time}</b><small>{e.end}</small></>}</span>
              <i style={{ background: colorOf(e) }} />
              <span className="grow">
                <b>{typo(e.title)}</b>
                {e.place && <small>{typo(e.place)}</small>}
                {e.status === "declined" && <small>Refusé</small>}
                {e.status === "cancelled" && <small className="bad">Annulé</small>}
              </span>
            </button>
          ))}
        </div>
      )}
    </IosPage>
  );
}

function EventPage({ e, date, cal, color, onBack }: { e: Ev; date: string; cal?: Cal; color: string; onBack: () => void }) {
  const overnight = !e.allDay && e.end && minOf(e.end) < minOf(e.time);
  const next = overnight ? new Date(utc(date) + 86_400_000).toISOString().slice(0, 10) : date;
  const recur = e.recur?.startsWith("weekly") ? "Se répète chaque semaine" : e.recur?.startsWith("yearly") ? "Se répète chaque année" : null;
  return (
    <IosPage title="Détails de l’événement" large={false} onBack={onBack} backLabel={cap(MONTHS[Number(date.slice(5, 7)) - 1])} className="cl cl-detail">
      <div className="cl-card">
        <h1 className={e.status === "cancelled" ? "struck" : ""}>{typo(e.title)}</h1>
        {e.place && <p className="cl-place">{typo(e.place)}</p>}
        <p className="cl-when">
          {e.allDay ? (
            <>{cap(longDay(date))}<br />toute la journée</>
          ) : overnight ? (
            <>du {longDay(date)} à {e.time}<br />au {longDay(next)} à {e.end}</>
          ) : (
            <>{cap(longDay(date))}<br />de {e.time}{e.end ? ` à ${e.end}` : ""}</>
          )}
          {recur && <><br /><span className="muted">{recur}</span></>}
        </p>
        {e.status === "declined" && <p className="cl-status">Vous avez refusé cette invitation.</p>}
        {e.status === "cancelled" && <p className="cl-status bad">Cet événement a été annulé.</p>}
      </div>
      <div className="group">
        <div className="cell"><span className="grow t">Calendrier</span><span className="muted cl-calname"><i style={{ background: color }} />{cal?.name ?? "Perso"}</span></div>
        {cal?.shared && <div className="cell"><span className="grow t">Partagé par</span><span className="muted">{cal.shared}</span></div>}
        <div className="cell"><span className="grow t">Alerte</span><span className="muted">{e.alert ?? "Aucune"}</span></div>
        {e.organizer && <div className="cell"><span className="grow t">Organisateur</span><span className="muted">{e.organizer}</span></div>}
      </div>
      {e.note && (
        <div className="group" style={{ marginTop: 20 }}>
          <div className="cell"><span className="grow"><span className="s">Notes</span><span className="t wrap cl-note">{typo(e.note)}</span></span></div>
        </div>
      )}
    </IosPage>
  );
}

function ListIc() {
  return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d="M8 6.5h12M8 12h12M8 17.5h12" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /><circle cx="4.2" cy="6.5" r="1.3" fill="currentColor" /><circle cx="4.2" cy="12" r="1.3" fill="currentColor" /><circle cx="4.2" cy="17.5" r="1.3" fill="currentColor" /></svg>;
}
