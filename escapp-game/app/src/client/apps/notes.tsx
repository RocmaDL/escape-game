"use client";

// Notes (parodie de l’appli iOS) : dossiers Nuage+, liste rangée par périodes (épinglées,
// aujourd’hui, 7 et 30 jours, mois, années), recherche, listes à cocher, note partagée,
// note verrouillée (code du jPhone), nouvelles notes écrites par les joueurs (gardées sur
// cet appareil). Tout le contenu de Max vient du serveur (extra/perso.ts, content.ts).
import "./notes.css";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { NoteItem } from "@/shared/types";
import { calendarOf, dateKey, fmtList, MONTHS, parseFictionDate, toLocalDate } from "@/shared/fiction-date";
import { useGame } from "../game";
import { back, go } from "../router";
import { actionSheet } from "../ui/alert";
import { IosPage, SearchField } from "../ui/ios";
import { typo } from "../ui/typo";
import { askCode, fmtInt, nowStamp, plural, updateLocal, useLocal, type LocalNote } from "./perso-kit";

const ALL = "Toutes les notes Nuage+";
const YELLOW = "#e5b627";

interface N {
  id: string;
  title: string;
  at: string;
  body: string[];
  folder: string;
  pinned?: boolean;
  locked?: boolean;
  shared?: string;
  mine?: boolean;
}

const fromLocal = (n: LocalNote): N => {
  const lines = n.text.split("\n");
  return { id: n.id, title: lines[0]?.trim() || "Nouvelle note", body: lines.slice(1), at: n.at, folder: "Notes", mine: true };
};

function useNotes(): N[] {
  const { state } = useGame();
  const loc = useLocal();
  return useMemo(() => {
    const server = Object.values(state.items)
      .filter((i): i is NoteItem => i.kind === "note")
      .map((n) => ({ id: n.id, title: n.title, at: n.at, body: n.body, folder: n.folder ?? "Notes", pinned: n.pinned, locked: n.locked, shared: n.shared }));
    return [...server, ...loc.notes.map(fromLocal)].sort((a, b) => dateKey(b.at) - dateKey(a.at));
  }, [state.items, loc.notes]);
}

/** Section iOS d’une date : Aujourd’hui, Hier, 7 jours précédents, 30 jours précédents, Octobre, 2025… */
function period(at: string): string {
  const fd = parseFictionDate(at);
  if (!fd) return "Plus ancien";
  const day = Math.floor(fd.m / 1440);
  if (day >= 0) return "Aujourd’hui";
  if (day === -1) return "Hier";
  if (day >= -7) return "7 jours précédents";
  if (day >= -30) return "30 jours précédents";
  const c = calendarOf(day);
  return c.y === 2026 ? MONTHS[c.mo - 1].charAt(0).toUpperCase() + MONTHS[c.mo - 1].slice(1) : String(c.y);
}

const preview = (n: N) => (n.locked ? "Verrouillée" : n.body.find((l) => l.trim())?.replace(/^[☐☑]\s*|^-\s*|\*\*|~~/g, "") ?? "Aucun texte supplémentaire");

export function NotesApp({ id, arg }: { id?: string; arg?: string }) {
  if (id === "dossiers") return <Folders />;
  if (id === "dossier" && arg) return <NoteList folder={arg} />;
  if (id === "nouvelle") return <NewNote />;
  if (id) return <NoteView id={id} from={arg} />;
  return <NoteList folder={ALL} />;
}

// ————————————————————————————————— dossiers

function Folders() {
  const notes = useNotes();
  const folders = useMemo(() => {
    const m = new Map<string, number>();
    for (const n of notes) m.set(n.folder, (m.get(n.folder) ?? 0) + 1);
    const order = ["Notes", "Perso", "Boulot 💼"];
    return [...m.entries()].sort((a, b) => (order.indexOf(a[0]) + 1 || 99) - (order.indexOf(b[0]) + 1 || 99));
  }, [notes]);
  const shared = notes.filter((n) => n.shared).length;
  const row = (name: string, count: number, to: string, icon: ReactNode = <FolderIc />) => (
    <button key={name} className="cell chev nt-folder" onClick={() => go(to)}>
      <span className="nt-fic" aria-hidden>{icon}</span>
      <span className="grow t">{name}</span>
      <span className="muted num">{fmtInt(count)}</span>
    </button>
  );
  return (
    <IosPage title="Dossiers" className="nt" end={<button className="ios-icbtn nt-acc" onClick={() => go("#/notes/nouvelle")} aria-label="Nouvelle note"><ComposeIc /></button>}>
      <h2 className="nt-acc-h">Nuage+</h2>
      <div className="group">
        {row(ALL, notes.length, "#/notes")}
        {folders.map(([f, c]) => row(f, c, `#/notes/dossier/${encodeURIComponent(f)}`))}
        {shared > 0 && row("Partagées", shared, `#/notes/dossier/${encodeURIComponent("Partagées")}`, <PeopleIc />)}
        {row("Supprimées récemment", 0, `#/notes/dossier/${encodeURIComponent("Supprimées récemment")}`, <TrashIc />)}
      </div>
      <p className="nt-foot">Nuage+ synchronise vos notes sur tous vos appareils.</p>
    </IosPage>
  );
}

// ————————————————————————————————— liste

function NoteList({ folder }: { folder: string }) {
  const all = useNotes();
  const [q, setQ] = useState("");
  const notes = all.filter((n) => folder === ALL || (folder === "Partagées" ? !!n.shared : n.folder === folder));
  const needle = q.trim().toLowerCase();
  const found = needle ? notes.filter((n) => `${n.title} ${n.locked ? "" : n.body.join(" ")}`.toLowerCase().includes(needle)) : notes;
  const groups = useMemo(() => {
    const out: [string, N[]][] = [];
    const pinned = found.filter((n) => n.pinned);
    if (pinned.length && !needle) out.push(["Épinglées", pinned]);
    for (const n of found) {
      if (n.pinned && !needle) continue;
      const p = period(n.at);
      const last = out[out.length - 1];
      if (last && last[0] === p) last[1].push(n);
      else out.push([p, [n]]);
    }
    return out;
  }, [found, needle]);
  const from = folder === ALL ? undefined : folder;
  return (
    <IosPage
      title={folder === ALL ? "Notes" : folder}
      backTo="#/notes/dossiers"
      backLabel="Dossiers"
      className="nt"
      below={<SearchField value={q} onChange={setQ} placeholder="Rechercher" />}
      tabbar={<NotesBar count={notes.length} />}
    >
      {notes.length === 0 && <p className="empty">Aucune note</p>}
      {needle && found.length === 0 && <p className="empty">Aucun résultat</p>}
      {groups.map(([g, list]) => (
        <section key={g}>
          <h3 className="nt-sec">{g}</h3>
          <div className="group">
            {list.map((n) => (
              <button key={n.id} className="nt-row" onClick={() => go(`#/notes/${n.id}${from ? `/${encodeURIComponent(from)}` : ""}`)}>
                <b>{typo(n.title)}{n.locked && <LockIc />}</b>
                <span className="nt-meta"><span className="num">{fmtList(n.at)}</span> <span className="nt-pre">{typo(preview(n))}</span></span>
                {folder === ALL && (
                  <span className="nt-in">
                    {n.shared ? <PeopleIc small /> : <FolderIc small />} {n.shared ? `Partagée avec ${n.shared}` : n.folder}
                  </span>
                )}
              </button>
            ))}
          </div>
        </section>
      ))}
    </IosPage>
  );
}

function NotesBar({ count }: { count: number }) {
  return (
    <nav className="nt-bar">
      <span />
      <small className="num">{plural(count, "note")}</small>
      <button className="nt-acc" onClick={() => go("#/notes/nouvelle")} aria-label="Nouvelle note"><ComposeIc /></button>
    </nav>
  );
}

// ————————————————————————————————— note

function NewNote() {
  const { state, now } = useGame();
  const made = useRef(false);
  useEffect(() => {
    if (made.current) return;
    made.current = true;
    const id = `mine-${Date.now().toString(36)}`;
    updateLocal((s) => ({ ...s, notes: [...s.notes, { id, at: nowStamp(state, now()), text: "" }] }));
    back(`#/notes/${id}`);
  }, [state, now]);
  return null;
}

/** Date d’en-tête façon iOS : « 28 novembre 2026 à 0:22 ». */
function headDate(at: string): string {
  const d = toLocalDate(at);
  if (!d) return at;
  const fd = parseFictionDate(at);
  const t = fd?.timed ? ` à ${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}` : "";
  return `${d.getDate() === 1 ? "1er" : d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}${t}`;
}

const unlocked = new Set<string>();

function NoteView({ id, from }: { id: string; from?: string }) {
  const { state } = useGame();
  const notes = useNotes();
  const loc = useLocal();
  const n = notes.find((x) => x.id === id);
  const [open, setOpen] = useState(() => unlocked.has(id));
  const backTo = from ? `#/notes/dossier/${encodeURIComponent(from)}` : "#/notes";
  const backLabel = from ?? "Notes";
  if (!n) {
    return (
      <IosPage title="" backTo={backTo} backLabel={backLabel} large={false} className="nt">
        <p className="empty">Cette note n’existe plus.</p>
      </IosPage>
    );
  }
  const more = async () => {
    const r = await actionSheet({
      actions: [
        { id: "pin", label: n.pinned ? "Désépingler la note" : "Épingler la note", disabled: !n.mine },
        ...(n.mine ? [{ id: "del", label: "Supprimer", style: "destructive" as const }] : []),
      ],
    });
    if (r === "del") {
      updateLocal((s) => ({ ...s, notes: s.notes.filter((x) => x.id !== id) }));
      back(backTo);
    }
  };
  const end = <button className="ios-icbtn nt-acc" onClick={() => void more()} aria-label="Plus d’options"><MoreIc /></button>;
  if (n.locked && !open) {
    return (
      <IosPage title="" backTo={backTo} backLabel={backLabel} large={false} className="nt nt-note">
        <div className="nt-locked">
          <span className="nt-lockbig" aria-hidden><LockIc big /></span>
          <b>Cette note est verrouillée.</b>
          <button
            className="nt-unlock"
            onClick={async () => {
              if (await askCode(state, "Saisissez le code du jPhone pour afficher la note")) {
                unlocked.add(id);
                setOpen(true);
              }
            }}
          >
            Afficher la note
          </button>
        </div>
      </IosPage>
    );
  }
  if (n.mine) return <MineEditor note={loc.notes.find((x) => x.id === id)!} backTo={backTo} backLabel={backLabel} end={end} />;
  return (
    <IosPage title="" backTo={backTo} backLabel={backLabel} large={false} className="nt nt-note" end={end}>
      <p className="nt-date num">{headDate(n.at)}</p>
      {n.shared && <p className="nt-shared"><PeopleIc small /> Partagée avec {n.shared}</p>}
      <article className="nt-body">
        <h1>{typo(n.title)}</h1>
        {n.body.map((l, i) => <Line key={i} line={l} k={`${id}:${i}`} />)}
      </article>
    </IosPage>
  );
}

function MineEditor({ note, backTo, backLabel, end }: { note: LocalNote; backTo: string; backLabel: string; end: ReactNode }) {
  const { state, now } = useGame();
  const [text, setText] = useState(note.text);
  const save = (v: string) => {
    setText(v);
    updateLocal((s) => ({ ...s, notes: s.notes.map((x) => (x.id === note.id ? { ...x, text: v, at: nowStamp(state, now()) } : x)) }));
  };
  return (
    <IosPage title="" backTo={backTo} backLabel={backLabel} large={false} className="nt nt-note" end={end}>
      <p className="nt-date num">{headDate(note.at)}</p>
      <textarea className="nt-edit" value={text} onChange={(e) => save(e.target.value)} placeholder="Nouvelle note" aria-label="Texte de la note" autoFocus={!note.text} />
    </IosPage>
  );
}

/** Une ligne : case à cocher (☐ ☑), puce (- ), intertitre (**…**), barré (~~…~~). */
function Line({ line, k }: { line: string; k: string }) {
  const loc = useLocal();
  const box = /^([☐☑])\s*(.*)$/.exec(line);
  if (box) {
    const base = box[1] === "☑";
    const on = loc.checks[k] ?? base;
    return (
      <p className={`nt-check${on ? " on" : ""}`}>
        <button role="checkbox" aria-checked={on} aria-label={box[2]} onClick={() => updateLocal((s) => ({ ...s, checks: { ...s.checks, [k]: !on } }))}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden>
            {on ? <><circle cx="12" cy="12" r="11" fill={YELLOW} /><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#000" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></> : <circle cx="12" cy="12" r="10.2" fill="none" stroke="#636366" strokeWidth="1.6" />}
          </svg>
        </button>
        <span>{inline(box[2])}</span>
      </p>
    );
  }
  const head = /^\*\*(.+)\*\*$/.exec(line.trim());
  if (head) return <h2 className="nt-h">{typo(head[1])}</h2>;
  if (line.startsWith("- ")) return <p className="nt-li"><span aria-hidden>•</span><span>{inline(line.slice(2))}</span></p>;
  if (!line.trim()) return <p className="nt-p">&nbsp;</p>;
  return <p className="nt-p">{inline(line)}</p>;
}

function inline(s: string): ReactNode[] {
  return s.split(/(~~[^~]+~~|\*\*[^*]+\*\*)/).filter(Boolean).map((part, i) => {
    if (part.startsWith("~~")) return <s key={i}>{typo(part.slice(2, -2))}</s>;
    if (part.startsWith("**")) return <b key={i}>{typo(part.slice(2, -2))}</b>;
    return <span key={i}>{typo(part)}</span>;
  });
}

// ————————————————————————————————— icônes

function FolderIc({ small }: { small?: boolean }) {
  const s = small ? 13 : 24;
  return <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden><path d="M3 7.5A2.5 2.5 0 015.5 5h4l2 2h7A2.5 2.5 0 0121 9.5v8a2.5 2.5 0 01-2.5 2.5h-13A2.5 2.5 0 013 17.5z" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>;
}
function PeopleIc({ small }: { small?: boolean }) {
  const s = small ? 14 : 24;
  return <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden><circle cx="9" cy="8.5" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><circle cx="16.5" cy="9" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M17 13.6c2.2.3 3.6 1.8 4 4.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>;
}
function TrashIc() {
  return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d="M4 6.5h16M9 6.5V4h6v2.5M6 6.5l1 13.5h10l1-13.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>;
}
function LockIc({ big }: { big?: boolean }) {
  const s = big ? 44 : 13;
  return <svg className="nt-lock" viewBox="0 0 24 24" width={s} height={s} aria-label={big ? undefined : "verrouillée"}><rect x="5" y="10.5" width="14" height="10" rx="2.2" fill="currentColor" /><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="currentColor" strokeWidth="2.2" /></svg>;
}
function ComposeIc() {
  return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d="M19 13v5.5a1.5 1.5 0 01-1.5 1.5h-12A1.5 1.5 0 014 18.5v-12A1.5 1.5 0 015.5 5H11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><path d="M10 14l.6-3.1L18.4 3a1.6 1.6 0 012.3 2.3l-7.8 7.8z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>;
}
function MoreIc() {
  return <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.7" /><circle cx="7.6" cy="12" r="1.4" fill="currentColor" /><circle cx="12" cy="12" r="1.4" fill="currentColor" /><circle cx="16.4" cy="12" r="1.4" fill="currentColor" /></svg>;
}

