"use client";

// Santé (parodie de l’appli iOS) : résumé, pas de la semaine jour par jour, détail heure par
// heure du jour choisi. Tout le contenu vient du serveur (item « health », content.ts).
// Règle : rien n’est horodaté à la minute, et la nuit (de 1 h à 7 h) n’a aucune donnée.
import "./sysapps.css";
import { useState } from "react";
import type { HealthItem } from "@/shared/types";
import { calendarOf, dayFromCalendar, MONTHS, WEEKDAYS } from "@/shared/fiction-date";
import { IosPage } from "../ui/ios";
import { typo } from "../ui/typo";
import { useGame } from "../game";

const fmtInt = (n: number) => n.toLocaleString("fr-FR").replace(/\s/g, " ");
const INITIALS = ["D", "L", "M", "M", "J", "V", "S"];

function dayInfo(date: string) {
  const [y, mo, d] = date.split("-").map(Number);
  const off = dayFromCalendar(y, mo, d);
  const c = calendarOf(off);
  const label = off === 0 ? "Aujourd’hui" : off === -1 ? "Hier" : `${WEEKDAYS[c.wd].charAt(0).toUpperCase()}${WEEKDAYS[c.wd].slice(1)} ${c.d} ${MONTHS[c.mo - 1]}`;
  return { off, wd: c.wd, label };
}

export function SanteApp({ sub: _sub }: { sub?: string } = {}) {
  const { state } = useGame();
  const h = state.items.health as HealthItem | undefined;
  const days = h?.days ?? [];
  const [sel, setSel] = useState(() => days.find((d) => dayInfo(d.date).off === -1)?.date ?? days[days.length - 1]?.date ?? "");
  if (!h) return <IosPage title="Résumé"><p className="empty">Aucune donnée.</p></IosPage>;
  const today = days.find((d) => dayInfo(d.date).off === 0);
  const max = Math.max(1, ...days.map((d) => d.steps));
  const avg = days.length ? Math.round(days.reduce((a, d) => a + d.steps, 0) / days.length) : 0;
  const cur = days.find((d) => d.date === sel);
  const hours = (h.byHour ?? {})[sel] ?? [];
  const hmax = Math.max(1, ...hours.map((x) => x.steps ?? 0));
  return (
    <IosPage title="Résumé">
      <div className="hs-card">
        <div className="hs-head"><span className="hs-ico" aria-hidden>🔥</span><b>Pas</b><small>Aujourd’hui</small></div>
        <div className="hs-big num">{fmtInt(today?.steps ?? 0)}<small> pas</small></div>
      </div>

      <h2 className="sec">Cette semaine</h2>
      <div className="hs-card">
        <div className="hs-avg"><small>Moyenne</small><b className="num">{fmtInt(avg)}</b><small> pas par jour</small></div>
        <div className="hs-week" role="tablist" aria-label="Pas par jour">
          {days.map((d) => {
            const info = dayInfo(d.date);
            return (
              <button key={d.date} role="tab" aria-selected={d.date === sel} aria-label={`${info.label} : ${d.steps} pas`} onClick={() => setSel(d.date)}>
                <span className="hs-bar"><b style={{ height: `${Math.max(1.5, (d.steps / max) * 100)}%` }} /></span>
                <small>{INITIALS[info.wd]}</small>
              </button>
            );
          })}
        </div>
      </div>

      {cur && (
        <>
          <h2 className="sec">{dayInfo(cur.date).label}</h2>
          <div className="hs-card">
            <div className="hs-big num">{fmtInt(cur.steps)}<small> pas</small></div>
            <p className="hs-sub">
              {cur.km !== undefined && <>{cur.km.toLocaleString("fr-FR")}{" "}km</>}
              {cur.floors ? <> · {cur.floors} étage{cur.floors > 1 ? "s" : ""}</> : null}
              {cur.note && <> · {typo(cur.note)}</>}
            </p>
            {hours.length > 0 && (
              <div className="hs-hours" role="img" aria-label="Pas par heure">
                {hours.map((x) => (
                  <div key={x.h}>
                    <b className={x.steps === null ? "none" : ""} style={{ height: x.steps === null ? undefined : `${Math.max(2, (x.steps / hmax) * 100)}%` }} />
                    <span>{x.h}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      <h2 className="sec">Tendances</h2>
      <div className="hs-card"><p className="hs-trend">{typo(h.comment)}</p></div>

      {!!h.rows?.length && (
        <div className="group" style={{ marginTop: 20 }}>
          {h.rows.map((r) => (
            <div key={r.label} className="cell">
              <span className="grow"><span className="t" style={{ color: r.color }}>{r.label}</span><span className="s wrap">{typo(r.value)}</span></span>
            </div>
          ))}
        </div>
      )}
    </IosPage>
  );
}
