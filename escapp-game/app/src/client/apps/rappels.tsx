"use client";

// Rappels (parodie de l’appli iOS) : listes intelligentes (Aujourd’hui, Programmés, Tous,
// Avec drapeau, Terminés), listes de Max (dont « Courses » partagée avec Camille), cases à
// cocher gardées sur cet appareil. Contenu servi par le serveur (item « reminders »,
// extra/perso.ts). Routes : #/rappels, #/rappels/<liste>.
import "./rappels.css";
import { useMemo, useState } from "react";
import type { Reminder, RemindersItem } from "@/shared/perso";
import { fmtList, parseFictionDate } from "@/shared/fiction-date";
import { useGame } from "../game";
import { go } from "../router";
import { sysAlert } from "../ui/alert";
import { IosPage, SearchField } from "../ui/ios";
import { typo } from "../ui/typo";
import { persoItem, updateLocal, useLocal } from "./perso-kit";

type List = RemindersItem["lists"][number];
interface Row { r: Reminder; key: string; list: List }

const SMART = [
  { id: "aujourdhui", name: "Aujourd’hui", color: "#0a84ff", glyph: "today" },
  { id: "programmes", name: "Programmés", color: "#ff453a", glyph: "cal" },
  { id: "tous", name: "Tous", color: "#636366", glyph: "tray" },
  { id: "drapeau", name: "Avec drapeau", color: "#ff9f0a", glyph: "flag" },
  { id: "termines", name: "Terminés", color: "#8e8e93", glyph: "check" },
] as const;
type SmartId = (typeof SMART)[number]["id"];

const dayOfDue = (due?: string) => {
  const fd = parseFictionDate(due);
  return fd ? Math.floor(fd.m / 1440) : null;
};
/** Ce qui a été coché ou décoché pendant cette visite reste visible jusqu’à la sortie de la liste. */
const touched = new Set<string>();

function useRows(): { lists: List[]; rows: Row[]; done: (row: Row) => boolean } {
  const { state } = useGame();
  const loc = useLocal();
  const data = persoItem(state, "reminders", "reminders");
  return useMemo(() => {
    const lists = data?.lists ?? [];
    const rows = lists.flatMap((list) => list.items.map((r, i) => ({ r, list, key: `rem:${list.id}:${i}` })));
    return { lists, rows, done: (row: Row) => loc.checks[row.key] ?? !!row.r.done };
  }, [data, loc.checks]);
}

export function RappelsApp({ args = [] }: { args?: string[] }) {
  const id = args[0];
  if (!id) return <Home />;
  return <ListView id={id} />;
}

// ————————————————————————————————— accueil

function Home() {
  const { lists, rows, done } = useRows();
  const [q, setQ] = useState("");
  const count = (id: SmartId) => smartRows(id, rows, done).length;
  const needle = q.trim().toLowerCase();
  const hits = needle ? rows.filter((x) => `${x.r.title} ${x.r.note ?? ""}`.toLowerCase().includes(needle)) : [];
  return (
    <IosPage
      title=""
      large={false}
      className="rm"
      below={<SearchField value={q} onChange={setQ} placeholder="Rechercher" />}
      tabbar={
        <nav className="rm-bar">
          <button onClick={() => void sysAlert({ title: "Nouveau rappel", message: "Ouvrez une liste pour y ajouter un rappel." })}><span className="rm-plus">+</span> Nouveau rappel</button>
          <button onClick={() => void sysAlert({ title: "Liste non créée", message: "Le stockage Nuage+ est saturé : impossible de synchroniser une nouvelle liste." })}>Ajouter une liste</button>
        </nav>
      }
    >
      {needle ? (
        hits.length ? <Items rows={hits} done={done} showList /> : <p className="empty">Aucun résultat</p>
      ) : (
        <>
          <div className="rm-smart">
            {SMART.map((s) => (
              <button key={s.id} className={`rm-tile${s.id === "termines" ? " wide" : ""}`} onClick={() => go(`#/rappels/${s.id}`)}>
                <span className="rm-ic" style={{ background: s.color }}><Glyph g={s.glyph} /></span>
                {s.id !== "termines" && <b className="num">{count(s.id)}</b>}
                <span>{s.name}</span>
              </button>
            ))}
          </div>
          <h2 className="rm-mine">Mes listes</h2>
          <div className="group">
            {lists.map((l) => (
              <button key={l.id} className="cell chev" onClick={() => go(`#/rappels/${l.id}`)}>
                <span className="rm-ic sm" style={{ background: l.color }}><Glyph g={l.icon} /></span>
                <span className="grow"><span className="t">{l.name}</span>{l.shared && <span className="s">Partagée avec {l.shared}</span>}</span>
                <span className="muted num">{rows.filter((x) => x.list.id === l.id && !done(x)).length}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </IosPage>
  );
}

function smartRows(id: SmartId, rows: Row[], done: (r: Row) => boolean): Row[] {
  switch (id) {
    case "aujourdhui":
      return rows.filter((x) => !done(x) && (dayOfDue(x.r.due) ?? 1) <= 0);
    case "programmes":
      return rows.filter((x) => !done(x) && x.r.due);
    case "tous":
      return rows.filter((x) => !done(x));
    case "drapeau":
      return rows.filter((x) => !done(x) && x.r.flag);
    case "termines":
      return rows.filter((x) => done(x));
  }
}

// ————————————————————————————————— liste

function ListView({ id }: { id: string }) {
  const { lists, rows, done } = useRows();
  const [showDone, setShowDone] = useState(false);
  useState(() => touched.clear());
  const smart = SMART.find((s) => s.id === id);
  const list = lists.find((l) => l.id === id);
  if (!smart && !list) {
    return <IosPage title="Rappels" backTo="#/rappels" backLabel="Listes"><p className="empty">Cette liste n’existe plus.</p></IosPage>;
  }
  const color = smart?.color ?? list!.color;
  const name = smart?.name ?? list!.name;
  // Une case cochée pendant la visite reste affichée (barrée) jusqu’à la sortie de la liste.
  const settled = (x: Row) => done(x) && !touched.has(x.key);
  const all = smart ? smartRows(smart.id, rows, smart.id === "termines" ? done : settled) : rows.filter((x) => x.list.id === id);
  const visible = smart || showDone ? all : all.filter((x) => !settled(x));
  const nDone = list ? all.filter(done).length : 0;
  return (
    <IosPage title={name} backTo="#/rappels" backLabel="Listes" className="rm" bg="#000">
      <style>{`.rm .ios-lt{color:${color}} .rm .ios-nav .back{color:${color}}`}</style>
      {list?.shared && <p className="rm-shared">Partagée avec {list.shared}</p>}
      {list && nDone > 0 && (
        <div className="rm-donebar">
          <span className="num">{nDone} terminé{nDone > 1 ? "s" : ""}</span>
          <button style={{ color }} onClick={() => setShowDone((v) => !v)}>{showDone ? "Masquer" : "Afficher"}</button>
        </div>
      )}
      {visible.length === 0 ? (
        <p className="empty">{smart?.id === "aujourdhui" ? "Aucun rappel aujourd’hui" : "Aucun rappel"}</p>
      ) : smart ? (
        lists.map((l) => {
          const part = visible.filter((x) => x.list.id === l.id);
          if (!part.length) return null;
          return (
            <section key={l.id}>
              <h3 className="rm-lh" style={{ color: l.color }}>{l.name}</h3>
              <Items rows={part} done={done} />
            </section>
          );
        })
      ) : (
        <Items rows={visible} done={done} />
      )}
    </IosPage>
  );
}

function Items({ rows, done, showList }: { rows: Row[]; done: (r: Row) => boolean; showList?: boolean }) {
  return (
    <div className="rm-items">
      {rows.map((x) => {
        const on = done(x);
        const d = dayOfDue(x.r.due);
        const late = !on && d !== null && d < 0;
        return (
          <div key={x.key} className={`rm-item${on ? " done" : ""}`}>
            <button
              className="rm-box"
              role="checkbox"
              aria-checked={on}
              aria-label={x.r.title}
              style={{ ["--c" as string]: x.list.color }}
              onClick={() => {
                touched.add(x.key);
                updateLocal((s) => ({ ...s, checks: { ...s.checks, [x.key]: !on } }));
              }}
            />
            <div className="rm-body">
              <span className="rm-title">{typo(x.r.title)}</span>
              {x.r.note && <span className="rm-note">{typo(x.r.note)}</span>}
              {(x.r.due || x.r.recur || showList) && (
                <span className={`rm-due${late ? " late" : ""}`}>
                  {showList && <>{x.list.name}{x.r.due ? " · " : ""}</>}
                  {x.r.due && fmtList(x.r.due)}
                  {x.r.recur && <> · {x.r.recur}</>}
                </span>
              )}
            </div>
            {x.r.flag && <span className="rm-flag" aria-label="Avec drapeau"><Glyph g="flag" /></span>}
          </div>
        );
      })}
    </div>
  );
}

const GLYPHS: Record<string, string> = {
  today: "M5 6.5h14v12H5zM5 10h14M9 4v4M15 4v4",
  cal: "M5 6.5h14v12H5zM5 10h14M9 4v4M15 4v4M8.5 13.5h2M13.5 13.5h2M8.5 16h2",
  tray: "M4 13l2.5-7h11L20 13v5H4zM4 13h5l1 2h4l1-2h5",
  flag: "M6 20V4.5M6 5h10l-2 3.5 2 3.5H6",
  check: "M5.5 12.5l4 4 9-9",
  list: "M9 7h10M9 12h10M9 17h10M5 7h.01M5 12h.01M5 17h.01",
  cart: "M4 5h2l2 10h10l2-7H7M9.5 19.5h.01M16.5 19.5h.01",
  case: "M4.5 8h15v10h-15zM9 8V5.5h6V8M4.5 12.5h15",
  gift: "M4.5 9h15v3.5h-15zM6 12.5h12V20H6zM12 9v11M12 9c-1-3-5-3.5-5-1s5 1 5 1c1-3 5-3.5 5-1s-5 1-5 1",
};

function Glyph({ g }: { g: string }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
      <path d={GLYPHS[g] ?? GLYPHS.list} fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
