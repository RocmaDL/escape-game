"use client";

// Santé (parodie de l’appli iOS) : résumé (favoris, tendances, entraînements), pas par jour,
// semaine et mois, détail heure par heure, sommeil, fiche médicale. Tout le contenu vient du
// serveur (item « health », content.ts). Règle : rien n’est horodaté à la minute, et la nuit
// du 27 au 28 n’a aucune donnée après la tranche de minuit.
import "./sante.css";
import { useState } from "react";
import type { HealthItem } from "@/shared/types";
import { calendarOf, dayFromCalendar, MONTHS, WEEKDAYS } from "@/shared/fiction-date";
import { useGame } from "../game";
import { go } from "../router";
import { IosPage, Segmented } from "../ui/ios";
import { typo } from "../ui/typo";
import { Sym } from "../ui/sym";
import { fmtInt } from "./perso-kit";

const INITIALS = ["D", "L", "M", "M", "J", "V", "S"];
const MONTHS_SHORT = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function dayInfo(date: string) {
  const [y, mo, d] = date.split("-").map(Number);
  const off = dayFromCalendar(y, mo, d);
  const c = calendarOf(off);
  const label = off === 0 ? "Aujourd’hui" : off === -1 ? "Hier" : `${cap(WEEKDAYS[c.wd])} ${c.d === 1 ? "1er" : c.d} ${MONTHS[c.mo - 1]}`;
  return { off, wd: c.wd, d: c.d, label };
}

export function SanteApp({ sub }: { sub?: string } = {}) {
  const { state } = useGame();
  const h = state.items.health as HealthItem | undefined;
  if (!h) return <IosPage title="Résumé"><p className="empty">Aucune donnée</p></IosPage>;
  if (sub === "pas") return <Steps h={h} />;
  if (sub === "sommeil") return <Sleep h={h} />;
  if (sub === "fiche") return <Medical h={h} />;
  return <Summary h={h} />;
}

// ————————————————————————————————— résumé

function Summary({ h }: { h: HealthItem }) {
  const days = h.days ?? [];
  const today = days.find((d) => dayInfo(d.date).off === 0);
  const yest = days.find((d) => dayInfo(d.date).off === -1);
  const rows = h.rows ?? [];
  const row = (k: RegExp) => rows.find((r) => k.test(r.label));
  const lastNight = (h.sleep ?? [])[(h.sleep ?? []).length - 1];
  const others = rows.filter((r) => !/sommeil/i.test(r.label));
  const avatar = (
    <button className="hs-me" onClick={() => go("#/sante/fiche")} aria-label="Fiche médicale">
      MD
    </button>
  );
  return (
    <IosPage title="Résumé" end={avatar} className="hs">
      <div className="hs-sech"><h2>Favoris</h2></div>
      <button className="hs-card hs-tap" onClick={() => go("#/sante/pas")}>
        <div className="hs-head"><span className="hs-ico" aria-hidden><Sym name="flame" size={16} /></span><b>Pas</b><small>Aujourd’hui</small></div>
        <div className="hs-big num">{fmtInt(today?.steps ?? 0)}<small> pas</small></div>
      </button>
      <button className="hs-card hs-tap" onClick={() => go("#/sante/pas")}>
        <div className="hs-head"><span className="hs-ico" aria-hidden><Sym name="flame" size={16} /></span><b>Distance (marche et course)</b><small>Aujourd’hui</small></div>
        <div className="hs-big num">{(today?.km ?? 0).toLocaleString("fr-FR")}<small> km</small></div>
      </button>
      <button className="hs-card hs-tap" onClick={() => go("#/sante/sommeil")}>
        <div className="hs-head" style={{ color: "#5e5ce6" }}><span className="hs-ico" aria-hidden><Sym name="bed" size={16} /></span><b>Sommeil</b><small>Cette nuit</small></div>
        <div className="hs-val">{lastNight?.total ?? typo(row(/sommeil/i)?.value ?? "Aucune donnée")}</div>
      </button>
      {others.map((r) => (
        <div key={r.label} className="hs-card">
          <div className="hs-head" style={{ color: r.color }}><b>{r.label}</b></div>
          <div className="hs-val small">{typo(r.value)}</div>
        </div>
      ))}

      <div className="hs-sech"><h2>Tendances</h2></div>
      <button className="hs-card hs-tap" onClick={() => go("#/sante/pas")}>
        <div className="hs-head"><span className="hs-ico" aria-hidden><Sym name="flame" size={16} /></span><b>Pas</b>{yest && <small className="num">Hier : {fmtInt(yest.steps)}</small>}</div>
        <p className="hs-trend">{typo(h.comment)}</p>
      </button>

      {!!h.workouts?.length && (
        <>
          <div className="hs-sech"><h2>Entraînements</h2></div>
          <div className="group">
            {h.workouts.map((w) => {
              const d = w.date.slice(0, 10);
              const c = { y: Number(d.slice(0, 4)), mo: Number(d.slice(5, 7)), d: Number(d.slice(8, 10)) };
              return (
                <div key={w.date} className="cell">
                  <span className="hs-wk" aria-hidden><Sym name={/course/i.test(w.kind) ? "run" : /cano/i.test(w.kind) ? "kayak" : "walk"} size={18} /></span>
                  <span className="grow"><span className="t">{w.kind}</span><span className="s">{typo(w.detail)}</span></span>
                  <span className="muted small num">{String(c.d).padStart(2, "0")}/{String(c.mo).padStart(2, "0")}/{c.y}</span>
                </div>
              );
            })}
          </div>
        </>
      )}
      <button className="hs-link" onClick={() => go("#/sante/fiche")}>Fiche médicale</button>
    </IosPage>
  );
}

// ————————————————————————————————— pas

function Steps({ h }: { h: HealthItem }) {
  const days = h.days ?? [];
  const [mode, setMode] = useState<"j" | "s" | "m">("s");
  const [sel, setSel] = useState(() => days.find((d) => dayInfo(d.date).off === -1)?.date ?? days[days.length - 1]?.date ?? "");
  const span = mode === "m" ? days.slice(-31) : days.slice(-7);
  const max = Math.max(1, ...span.map((d) => d.steps));
  const avg = span.length ? Math.round(span.reduce((a, d) => a + d.steps, 0) / span.length) : 0;
  const cur = days.find((d) => d.date === sel);
  const hours = (h.byHour ?? {})[sel] ?? [];
  const hmax = Math.max(1, ...hours.map((x) => x.steps ?? 0));
  const first = span[0] ? dayInfo(span[0].date) : null;
  const last = span[span.length - 1] ? dayInfo(span[span.length - 1].date) : null;
  return (
    <IosPage title="Pas" large={false} backTo="#/sante" backLabel="Résumé" className="hs">
      <Segmented label="Période" value={mode} onChange={setMode} items={[{ id: "j", label: "J" }, { id: "s", label: "S" }, { id: "m", label: "M" }]} />
      {mode === "j" && cur ? (
        <div className="hs-panel">
          <small className="hs-cap">TOTAL</small>
          <div className="hs-big num">{fmtInt(cur.steps)}<small> pas</small></div>
          <small className="hs-cap2">{dayInfo(cur.date).label} 2026</small>
          {hours.length > 0 ? (
            <div className="hs-hours" role="img" aria-label="Pas par heure">
              {hours.map((x) => (
                <div key={x.h}>
                  <b className={x.steps === null ? "none" : ""} style={{ height: x.steps === null ? undefined : `${Math.max(2, (x.steps / hmax) * 100)}%` }} />
                  <span>{x.h}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="hs-sub">Aucun détail heure par heure pour ce jour.</p>
          )}
          <p className="hs-sub">
            {cur.km !== undefined && <>{cur.km.toLocaleString("fr-FR")}{" "}km</>}
            {cur.floors ? <> · {cur.floors} étage{cur.floors > 1 ? "s" : ""}</> : null}
            {cur.note && <> · {typo(cur.note)}</>}
          </p>
        </div>
      ) : (
        <div className="hs-panel">
          <small className="hs-cap">MOYENNE</small>
          <div className="hs-big num">{fmtInt(avg)}<small> pas</small></div>
          {first && last && <small className="hs-cap2">{first.d} {MONTHS_SHORT[calendarOf(first.off).mo - 1]} – {last.d} {MONTHS_SHORT[calendarOf(last.off).mo - 1]} 2026</small>}
          <div className={`hs-week${mode === "m" ? " month" : ""}`} role="tablist" aria-label="Pas par jour">
            {span.map((d) => {
              const info = dayInfo(d.date);
              return (
                <button key={d.date} role="tab" aria-selected={d.date === sel} aria-label={`${info.label} : ${d.steps} pas`} onClick={() => { setSel(d.date); setMode("j"); }}>
                  <span className="hs-bar"><b style={{ height: `${Math.max(1.5, (d.steps / max) * 100)}%` }} /></span>
                  <small>{mode === "m" ? (info.d % 7 === 1 ? info.d : "") : INITIALS[info.wd]}</small>
                </button>
              );
            })}
          </div>
          <p className="hs-sub">Touchez une barre pour voir le détail du jour.</p>
        </div>
      )}
      <div className="hs-sech"><h2>Faits marquants</h2></div>
      <div className="hs-card"><div className="hs-head"><span className="hs-ico" aria-hidden><Sym name="flame" size={16} /></span><b>Pas</b></div><p className="hs-trend">{typo(h.comment)}</p></div>
      <div className="group" style={{ marginTop: 20 }}>
        <div className="cell"><span className="grow t">Source des données</span><span className="muted">jPhone de Max 🕺</span></div>
        <div className="cell"><span className="grow t">jMontre de Max</span><span className="muted">Non connectée</span></div>
      </div>
      <p className="small pad" style={{ marginTop: 8 }}>Le jPhone compte les pas quand il est sur vous.</p>
    </IosPage>
  );
}

// ————————————————————————————————— sommeil

function Sleep({ h }: { h: HealthItem }) {
  const nights = h.sleep ?? [];
  const mins = (t: string | null) => (t ? Number(/(\d+) h/.exec(t)?.[1] ?? 0) * 60 + Number(/h (\d+)/.exec(t)?.[1] ?? 0) : 0);
  const known = nights.filter((n) => n.total);
  const avg = known.length ? Math.round(known.reduce((a, n) => a + mins(n.total), 0) / known.length) : 0;
  return (
    <IosPage title="Sommeil" large={false} backTo="#/sante" backLabel="Résumé" className="hs hs-sleep">
      <div className="hs-panel">
        <small className="hs-cap">DURÉE MOYENNE DE SOMMEIL</small>
        <div className="hs-big num">{Math.floor(avg / 60)}<small> h </small>{String(avg % 60).padStart(2, "0")}<small> min</small></div>
        <div className="hs-nights">
          {nights.map((n) => {
            const info = dayInfo(n.night);
            const next = calendarOf(info.off + 1);
            return (
              <div key={n.night} className="hs-night">
                <span className="hs-nl">{INITIALS[info.wd]} → {INITIALS[next.wd]}</span>
                <span className="hs-nb">{n.total ? <b style={{ width: `${Math.min(100, (mins(n.total) / 540) * 100)}%` }} /> : <i>Aucune donnée</i>}</span>
                <span className="hs-nt num">{n.total ?? "—"}</span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="group" style={{ marginTop: 20 }}>
        {[...nights].reverse().map((n) => {
          const info = dayInfo(n.night);
          const next = calendarOf(info.off + 1);
          return (
            <div key={n.night} className="cell">
              <span className="grow"><span className="t">Nuit du {WEEKDAYS[info.wd]} {info.d} au {WEEKDAYS[next.wd]} {next.d}</span><span className="s">{n.total ? (n.span ? `Au lit : ${n.span}` : "Horaires non enregistrés") : "Aucune donnée (mode économie d’énergie)"}</span></span>
              <span className="muted num">{n.total ?? "—"}</span>
            </div>
          );
        })}
      </div>
      <p className="small pad" style={{ marginTop: 8 }}>Sans jMontre, le jPhone estime le sommeil d’après son utilisation la nuit.</p>
    </IosPage>
  );
}

// ————————————————————————————————— fiche médicale

function Medical({ h }: { h: HealthItem }) {
  const rows = h.medical ?? [];
  const name = rows.find((r) => r.label === "Nom")?.value ?? "Maxime Duroc";
  return (
    <IosPage title="Fiche médicale" large={false} backTo="#/sante" backLabel="Résumé" className="hs hs-med">
      <div className="hs-medh">
        <span className="hs-star" aria-hidden>✱</span>
        <div><b>{name}</b><small>Fiche médicale</small></div>
      </div>
      <div className="group">
        {rows.filter((r) => r.label !== "Nom").map((r) => (
          <div key={r.label} className="cell hs-mrow">
            <span className="grow"><span className="s">{r.label}</span><span className="t wrap">{typo(r.value)}</span></span>
          </div>
        ))}
      </div>
      <p className="small pad" style={{ marginTop: 10 }}>Votre fiche médicale peut être consultée depuis l’écran verrouillé, en touchant Urgence.</p>
    </IosPage>
  );
}
