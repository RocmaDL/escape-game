"use client";

import "./phone.css";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CallLogEntry, Contact as ContactT, MsgItem } from "@/shared/types";
import { fictionTime, playerById, useGame } from "../game";
import { go, useRoute } from "../router";
import { playRing, soundOn, vibrate } from "../sound";
import { Avatar, Contact, StatusBar } from "../ui/common";
import { Ico } from "../ui/icons";
import { listTime, parseAt, useVoice } from "./messages";

// Téléphone (parodie de l’appli iOS) : Favoris, Récents, Contacts, Clavier, Messagerie, et l’écran d’appel.

// ——— Annuaire fictif (tranche 06 39 98 réservée aux œuvres de fiction). Rien de secret ici.
const NUMBERS: Record<string, string> = {
  jojo: "06 39 98 14 07",
  maman: "06 39 98 52 61",
  camille: "06 39 98 31 22",
  avocat: "06 39 98 00 64",
  gaetan: "06 39 98 87 35",
  synergex: "03 53 01 47 47",
  luca: "06 39 98 20 20",
  josette: "03 53 01 19 40",
  nadege: "06 39 98 66 13",
  dentiste: "03 53 01 32 10",
  syndic: "03 53 01 88 00",
};
const MY_NUMBER = "06 39 98 14 03";

export function phoneOf(contactId: string) {
  return NUMBERS[contactId] ?? "";
}

export const CONTACT_OF_THREAD: Record<string, string> = {
  "t-avocat": "avocat",
  "t-maman": "maman",
  "w-camille": "camille",
  "w-jojo": "jojo",
  "w-gaetan": "gaetan",
  "t-luca": "luca",
  "t-josette": "josette",
  "w-nadege": "nadege",
};
const THREAD_OF_CONTACT: Record<string, string> = Object.fromEntries(Object.entries(CONTACT_OF_THREAD).map(([t, c]) => [c, t]));
const FAVORITES = ["camille", "jojo", "maman", "josette"];

/** Ce que répondent les contacts qu’on ne peut pas joindre (alerte façon iOS). */
const UNREACHABLE: Record<string, [string, string]> = {
  luca: ["Échec de l’appel", "Luca est en train de rendre la monnaie. Il rappelle « dans deux minutes », comme depuis 2019."],
  josette: ["Ligne occupée", "Mamie Josette est au téléphone avec Maman. Ça peut durer jusqu’à dimanche."],
  nadege: ["Appel refusé", "Nadège ne prend pas les appels des badges désactivés."],
  dentiste: ["Cabinet fermé", "Le cabinet rouvre lundi à 8 h 30. Pensez à venir avec vos dents."],
  syndic: ["Musique d’attente", "Vous êtes le 47e dans la file. Votre appel est important pour nous, mais moins que l’ascenseur."],
};

const SPECIAL_NUMBERS: Record<string, [string, string]> = {
  "17": ["Police secours", "Vous êtes déjà au commissariat. Ils sont juste derrière la porte, en train de finir les croissants."],
  "112": ["Urgences", "Votre urgence a été notée : « être innocent ». Délai estimé : un bon avocat."],
  "15": ["SAMU", "Camille est de garde, et elle a déjà assez de patients avec une télécommande dans la poche."],
  "18": ["Pompiers", "Rien ne brûle. À part votre carrière chez Synergex."],
  "3615": ["Minitel", "Ce service n’existe plus depuis 2012. Vous non plus, d’après Synergex."],
};

const DIGIT_TONES: Record<string, [number, number]> = {
  "1": [697, 1209], "2": [697, 1336], "3": [697, 1477], "4": [770, 1209], "5": [770, 1336], "6": [770, 1477],
  "7": [852, 1209], "8": [852, 1336], "9": [852, 1477], "*": [941, 1209], "0": [941, 1336], "#": [941, 1477],
};
let dtmfCtx: AudioContext | null = null;
function dtmf(k: string) {
  const f = DIGIT_TONES[k];
  if (!f || !soundOn()) return;
  try {
    dtmfCtx ??= new AudioContext();
    const t0 = dtmfCtx.currentTime;
    const g = dtmfCtx.createGain();
    g.gain.setValueAtTime(0.07, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
    g.connect(dtmfCtx.destination);
    for (const hz of f) {
      const o = dtmfCtx.createOscillator();
      o.frequency.value = hz;
      o.connect(g);
      o.start(t0);
      o.stop(t0 + 0.17);
    }
  } catch {
    /* pas de son */
  }
}

const KEYS: [string, string][] = [["1", " "], ["2", "ABC"], ["3", "DEF"], ["4", "GHI"], ["5", "JKL"], ["6", "MNO"], ["7", "PQRS"], ["8", "TUV"], ["9", "WXYZ"], ["*", ""], ["0", "+"], ["#", ""]];

function fmtNumber(d: string) {
  if (d.length <= 4 || /[*#]/.test(d)) return d;
  return d.replace(/(\d{2})(?=\d)/g, "$1 ").trim();
}

function sortKey(name: string) {
  return name.replace(/^(Maître|Dr)\s+/, "").replace(/[^\p{L}\s]/gu, "").trim().toLowerCase();
}

type Tab = "favoris" | "recents" | "contacts" | "clavier" | "messagerie";
const TABS: Tab[] = ["favoris", "recents", "contacts", "clavier", "messagerie"];

function useVoicemails(): MsgItem[] {
  const { state } = useGame();
  return useMemo(
    () =>
      Object.values(state.items)
        .filter((i): i is MsgItem => i.kind === "msg" && i.thread === "voicemail" && !!i.voice)
        .sort((a, b) => b.t - a.t || (parseAt(b.at).day * 1440 + (parseAt(b.at).min ?? 0)) - (parseAt(a.at).day * 1440 + (parseAt(a.at).min ?? 0))),
    [state.items],
  );
}

export function TelephoneApp() {
  const { state, act, toast, markSeen, seen } = useGame();
  const route = useRoute();
  const tab: Tab = TABS.includes(route[1] as Tab) ? (route[1] as Tab) : "recents";
  const setTab = (t: Tab) => window.location.replace(`#/telephone/${t}`);
  const [card, setCard] = useState<string | null>(null);
  const [alert, setAlert] = useState<[string, string] | null>(null);
  useEffect(() => markSeen("telephone"), [markSeen, state.callLog.length]);
  const call = state.call && state.call.state !== "ended" ? state.call : null;
  const leader = playerById(state, call?.leaderId);
  const vms = useVoicemails();
  const unheard = vms.filter((v) => !seen[`voice:${v.id}`]).length;

  const dial = async (id: string) => {
    const c = state.contacts.find((x) => x.id === id);
    if (c && !c.callable) {
      setAlert(UNREACHABLE[id] ?? ["Échec de l’appel", `${c.name} n’est pas joignable.`]);
      return;
    }
    if (call) {
      toast({ text: "Un seul appel à la fois : un appel est déjà en cours.", tone: "info" });
      return;
    }
    const r = await act({ type: "call", contact: id });
    if (!r.ok) toast({ text: r.message, tone: "info" });
    else go("#/call");
  };

  const contact = card ? state.contacts.find((c) => c.id === card) : null;
  return (
    <div className="screen ph">
      <StatusBar />
      {call && (
        <button className="ph-live" onClick={() => go("#/call")}>
          <Avatar p={leader} />
          <span className="grow">
            <b>{call.state === "ringing" ? `${call.contactName} appelle…` : leader ? `${leader.name} est en ligne avec ${call.contactName}` : `Appel avec ${call.contactName}`}</b>
            <span>{call.state === "ringing" ? "Toucher pour répondre" : "Toucher pour suivre l’appel"}</span>
          </span>
          <span className="ph-livedot" aria-hidden />
        </button>
      )}
      {tab === "favoris" && <Favorites onDial={dial} onInfo={setCard} />}
      {tab === "recents" && <Recents onDial={dial} onInfo={setCard} />}
      {tab === "contacts" && <Contacts onOpen={setCard} />}
      {tab === "clavier" && <Dialer onDial={dial} onAlert={setAlert} />}
      {tab === "messagerie" && <Voicemail list={vms} onDial={dial} />}
      <nav className="ph-tabs" role="tablist" aria-label="Onglets du Téléphone">
        {(
          [
            ["favoris", "Favoris", <StarGlyph key="f" />],
            ["recents", "Récents", <ClockGlyph key="r" />],
            ["contacts", "Contacts", <PersonGlyph key="c" />],
            ["clavier", "Clavier", <GridGlyph key="k" />],
            ["messagerie", "Messagerie", <VmGlyph key="v" />],
          ] as [Tab, string, ReactNode][]
        ).map(([id, label, icon]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
            <span className="ph-tabico">
              {icon}
              {id === "messagerie" && unheard > 0 && <b className="ph-badge num">{unheard}</b>}
            </span>
            {label}
          </button>
        ))}
      </nav>
      {contact && <ContactCard c={contact} onClose={() => setCard(null)} onDial={dial} />}
      {alert && <IosAlert title={alert[0]} text={alert[1]} onClose={() => setAlert(null)} />}
    </div>
  );
}

function Header({ title, left, right, small }: { title: string; left?: ReactNode; right?: ReactNode; small?: boolean }) {
  return (
    <>
      <header className={`ph-top${small ? " small" : ""}`}>
        {left ?? <span />}
        <h2 aria-hidden={!small}>{title}</h2>
        <span className="ph-topr">{right}</span>
      </header>
    </>
  );
}

function useSmall() {
  const [small, setSmall] = useState(false);
  return [small, (e: React.UIEvent) => setSmall((e.target as HTMLElement).scrollTop > 30)] as const;
}

function InfoBtn({ onClick, name }: { onClick: () => void; name: string }) {
  return (
    <button className="ph-info" onClick={(e) => { e.stopPropagation(); onClick(); }} aria-label={`Informations sur ${name}`}>
      <Ico name="info" size={22} />
    </button>
  );
}

function Favorites({ onDial, onInfo }: { onDial: (id: string) => void; onInfo: (id: string) => void }) {
  const { state } = useGame();
  const [small, onScroll] = useSmall();
  const favs = FAVORITES.map((id) => state.contacts.find((c) => c.id === id)).filter((c): c is ContactT => !!c);
  return (
    <>
      <Header title="Favoris" small={small} right={<button className="ph-link" aria-label="Ajouter un favori" onClick={() => onInfo("jojo")}>+</button>} />
      <div className="scroll" onScroll={onScroll}>
        <h1 className="ph-large">Favoris</h1>
        <div className="ph-list">
          {favs.map((c) => (
            <div key={c.id} className="ph-row">
              <button className="ph-hit" onClick={() => onDial(c.id)} aria-label={`Appeler ${c.name}`}>
                <Contact initials={c.initials} color={c.color} size={42} />
                <span className="ph-main"><b>{c.name}</b><span><PhoneMini /> {c.id === "josette" ? "domicile" : "mobile"}</span></span>
              </button>
              <InfoBtn onClick={() => onInfo(c.id)} name={c.name} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

const DECOR_RECENTS: CallLogEntry[] = [
  { id: "dr-1", contact: "synergex", contactName: "Synergex – Standard", direction: "in", missed: false, t: 0, label: "Hier 18:52" },
  { id: "dr-2", contact: "jojo", contactName: "Jojo le Boss", direction: "out", missed: false, t: 0, label: "Hier 19:14" },
  { id: "dr-3", contact: "josette", contactName: "Mamie Josette", direction: "out", missed: false, t: 0, label: "Dim. 14:05" },
  { id: "dr-4", contact: "dentiste", contactName: "Dr El Yazidi", direction: "in", missed: true, t: 0, label: "Mar. 10:05" },
];

function Recents({ onDial, onInfo }: { onDial: (id: string) => void; onInfo: (id: string) => void }) {
  const { state } = useGame();
  const [only, setOnly] = useState(false);
  const [small, onScroll] = useSmall();
  const rows = [...DECOR_RECENTS, ...state.callLog]
    .map((l) => {
      const label = l.label ?? "";
      const count = /×\s?(\d+)/.exec(label)?.[1];
      // Heure de la fiction, jamais celle de l’ordinateur (SYS-03).
      const when = l.t ? fictionTime(state, l.t) : label.split(" · ")[0];
      const w = parseAt(l.t ? "" : when);
      const key = l.t ? 10_000_000 + l.t / 1000 : w.day * 1440 + (w.min ?? 0);
      return { l, count, when: l.t ? when : listTime(when), key };
    })
    .sort((a, b) => b.key - a.key)
    .filter((r) => !only || r.l.missed);
  return (
    <>
      <Header
        title="Récents"
        small={small}
        left={
          <div className="ph-seg" role="tablist" aria-label="Filtrer les appels">
            <button role="tab" aria-selected={!only} onClick={() => setOnly(false)}>Tous</button>
            <button role="tab" aria-selected={only} onClick={() => setOnly(true)}>Manqués</button>
          </div>
        }
      />
      <div className="scroll" onScroll={onScroll}>
        <h1 className="ph-large">Récents</h1>
        <div className="ph-list">
          {rows.map(({ l, count, when }) => {
            const c = state.contacts.find((x) => x.id === l.contact);
            return (
              <div key={l.id} className="ph-row">
                <button className="ph-hit" onClick={() => onDial(l.contact)} aria-label={`${l.missed ? "Appel manqué de" : "Rappeler"} ${l.contactName}`}>
                  <span className="ph-dir" aria-hidden>{l.direction === "out" ? <OutGlyph /> : null}</span>
                  <span className="ph-main">
                    <b className={l.missed ? "missed" : ""}>{l.contactName}{count ? ` (${count})` : ""}</b>
                    <span>{l.label === "refusé" ? "Refusé" : l.missed ? "Appel manqué" : c?.id === "josette" || c?.id === "synergex" ? "domicile" : "mobile"}</span>
                  </span>
                  <span className="ph-when num">{l.label === "refusé" ? when : when}</span>
                </button>
                <InfoBtn onClick={() => onInfo(l.contact)} name={l.contactName} />
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

function Contacts({ onOpen }: { onOpen: (id: string) => void }) {
  const { state } = useGame();
  const [q, setQ] = useState("");
  const [small, onScroll] = useSmall();
  const list = [...state.contacts]
    .filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => sortKey(a.name).localeCompare(sortKey(b.name), "fr"));
  const groups: Record<string, ContactT[]> = {};
  for (const c of list) (groups[sortKey(c.name).charAt(0).toUpperCase() || "#"] ??= []).push(c);
  return (
    <>
      <Header title="Contacts" small={small} right={<button className="ph-link" aria-label="Nouveau contact" onClick={() => onOpen("jojo")}>+</button>} />
      <div className="scroll" onScroll={onScroll}>
        <h1 className="ph-large">Contacts</h1>
        <form className="ph-search" role="search" onSubmit={(e) => e.preventDefault()}>
          <Ico name="search" size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" aria-label="Rechercher un contact" />
        </form>
        {!q && (
          <div className="ph-me">
            <Contact initials="MD" color="#56b4e9" size={60} />
            <span><b>Max Duroc</b><span>Ma fiche · {MY_NUMBER}</span></span>
          </div>
        )}
        {Object.entries(groups).map(([letter, cs]) => (
          <section key={letter} aria-label={letter}>
            <h3 className="ph-letter">{letter}</h3>
            <div className="ph-list plain">
              {cs.map((c) => (
                <button key={c.id} className="ph-crow" onClick={() => onOpen(c.id)}>{c.name}</button>
              ))}
            </div>
          </section>
        ))}
        {!list.length && <p className="empty">Aucun contact.</p>}
        <p className="ph-count">{state.contacts.length} contacts</p>
      </div>
      <div className="ph-index" aria-hidden>{"ABCDEFGHIJKLMNOPQRSTUVWXYZ#".split("").map((l) => <span key={l}>{l}</span>)}</div>
    </>
  );
}

function Dialer({ onDial, onAlert }: { onDial: (id: string) => void; onAlert: (a: [string, string]) => void }) {
  const { state } = useGame();
  const [d, setD] = useState("");
  const press = (k: string) => {
    dtmf(k);
    setD((v) => (v + k).slice(0, 15));
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (/^[\d*#]$/.test(e.key)) press(e.key);
      if (e.key === "Backspace") setD((v) => v.slice(0, -1));
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
  const digits = d.replace(/^\+33/, "0").replace(/\D/g, "");
  const match = Object.entries(NUMBERS).find(([, n]) => n.replace(/\s/g, "") === digits)?.[0];
  const matchName = match ? state.contacts.find((c) => c.id === match)?.name : null;
  const callIt = () => {
    if (!d) {
      const last = state.callLog.filter((l) => l.direction === "out").slice(-1)[0];
      if (last) setD(NUMBERS[last.contact]?.replace(/\s/g, "") ?? "");
      return;
    }
    if (SPECIAL_NUMBERS[digits]) return onAlert(SPECIAL_NUMBERS[digits]);
    if (digits === MY_NUMBER.replace(/\s/g, "")) return onAlert(["Occupé", "Vous essayez de vous appeler vous-même. Le psy de la cellule passe jeudi."]);
    if (match) return onDial(match);
    onAlert([
      "Échec de l’appel",
      digits.length < 6
        ? "Ce numéro est trop court. Comme votre carrière chez Synergex."
        : "Le numéro que vous avez demandé n’est pas attribué. Ou alors il dort. Il est très tôt, et vous êtes en garde à vue.",
    ]);
  };
  return (
    <div className="ph-dialer">
      <div className="ph-dtop" />
      <div className="ph-number" aria-live="polite">
        <span className="num">{fmtNumber(d)}</span>
        {matchName && <small>{matchName}</small>}
        {d && !matchName && <small className="add">Ajouter le numéro</small>}
      </div>
      <div className="ph-keys">
        {KEYS.map(([k, l]) => (
          <button key={k} className="ph-key" onClick={() => press(k)} aria-label={k === "*" ? "étoile" : k === "#" ? "dièse" : k}>
            <span className={k === "*" ? "star" : ""}>{k}</span>
            {l && <small>{l}</small>}
          </button>
        ))}
        <span />
        <button className="ph-key call" onClick={callIt} aria-label={d ? `Appeler le ${fmtNumber(d)}` : "Rappeler le dernier numéro"}>
          <Ico name="phone" size={34} />
        </button>
        {d ? (
          <button className="ph-key del" onClick={() => setD((v) => v.slice(0, -1))} aria-label="Effacer un chiffre">
            <svg width="30" height="24" viewBox="0 0 30 24" aria-hidden><path d="M9 3h17a2 2 0 012 2v14a2 2 0 01-2 2H9l-7-9z" fill="currentColor" /><path d="M14 8l8 8M22 8l-8 8" stroke="#000" strokeWidth="2.2" strokeLinecap="round" /></svg>
          </button>
        ) : <span />}
      </div>
    </div>
  );
}

function Voicemail({ list, onDial }: { list: MsgItem[]; onDial: (id: string) => void }) {
  const { state, seen, toast, identity } = useGame();
  const [open, setOpen] = useState<string | null>(null);
  const key = `afw:vmdel:${identity.code}:${identity.playerId}`;
  const [deleted, setDeleted] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "[]");
    } catch {
      return [];
    }
  });
  const del = (id: string) => {
    const next = [...deleted, id];
    setDeleted(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* rien */
    }
    toast({ text: "Message supprimé (il reste dans « Messages supprimés »).", tone: "info" });
  };
  const shown = list.filter((v) => !deleted.includes(v.id));
  const [small, onScroll] = useSmall();
  return (
    <>
      <Header title="Messagerie" small={small} right={<button className="ph-link" onClick={() => toast({ text: "Message d’accueil actuel : « Gné ? ». Enregistré à 1 h 52, apparemment.", tone: "info" })}>Accueil vocal</button>} />
      <div className="scroll" onScroll={onScroll}>
        <h1 className="ph-large">Messagerie</h1>
        {!shown.length && <p className="empty">Aucun message vocal.</p>}
        <div className="ph-list">
          {shown.map((v) => {
            const cid = state.contacts.find((c) => c.name === v.from)?.id;
            return (
              <VmRow
                key={v.id}
                v={v}
                heard={!!seen[`voice:${v.id}`]}
                open={open === v.id}
                onToggle={() => setOpen(open === v.id ? null : v.id)}
                onCall={cid ? () => onDial(cid) : undefined}
                onDelete={() => del(v.id)}
              />
            );
          })}
        </div>
        {deleted.length > 0 && (
          <button className="ph-deleted" onClick={() => { setDeleted([]); try { localStorage.removeItem(key); } catch { /* rien */ } }}>
            Messages supprimés ({deleted.length}) · Tout récupérer
          </button>
        )}
      </div>
    </>
  );
}

function VmRow({ v, heard, open, onToggle, onCall, onDelete }: { v: MsgItem; heard: boolean; open: boolean; onToggle: () => void; onCall?: () => void; onDelete: () => void }) {
  const p = useVoice(v.id, v.voice!.duration);
  const [speaker, setSpeaker] = useState(false);
  const elapsed = p.pos;
  const remain = Math.max(0, p.len - p.pos);
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  return (
    <div className={`ph-vm${open ? " open" : ""}`}>
      <button className="ph-vmhead" onClick={onToggle} aria-expanded={open}>
        <span className="ph-vmdot">{!heard && <i aria-label="Non écouté" />}</span>
        <span className="ph-main">
          <b>{v.from}</b>
          <span>{v.from.includes("Synergex") || v.from.includes("Dr") ? "bureau" : "mobile"}</span>
        </span>
        <span className="ph-vmright">
          <span className="ph-when num">{listTime(v.at)}</span>
          <span className="ph-when num">{v.voice!.duration}</span>
        </span>
      </button>
      {open && (
        <div className="ph-vmbody">
          <p className="ph-tr"><b>Transcription</b> {v.voice!.transcript}</p>
          <div className="ph-scrub" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p.frac * 100)} aria-label="Progression">
            <i style={{ width: `${p.frac * 100}%` }} />
            <b style={{ left: `${p.frac * 100}%` }} />
          </div>
          <div className="ph-scrubt num"><span>{fmt(elapsed)}</span><span>-{fmt(remain)}</span></div>
          <div className="ph-vmbtns">
            <button className={`ph-round${speaker ? " on" : ""}`} onClick={() => setSpeaker((s) => !s)} aria-pressed={speaker} aria-label="Haut-parleur"><SpeakerGlyph /></button>
            <button className="ph-play" onClick={p.toggle} aria-label={p.playing ? "Pause" : `Écouter le message de ${v.from}`}>
              {p.playing ? <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden><rect x="6" y="4.5" width="4" height="15" rx="1.2" fill="currentColor" /><rect x="14" y="4.5" width="4" height="15" rx="1.2" fill="currentColor" /></svg> : <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden><path d="M7 4.5v15l12.5-7.5z" fill="currentColor" /></svg>}
            </button>
            {onCall && <button className="ph-round" onClick={onCall} aria-label={`Rappeler ${v.from}`}><Ico name="phone" size={22} /></button>}
            <button className="ph-round bad" onClick={onDelete} aria-label="Supprimer"><TrashGlyph /></button>
          </div>
        </div>
      )}
    </div>
  );
}

function ContactCard({ c, onClose, onDial }: { c: ContactT; onClose: () => void; onDial: (id: string) => void }) {
  const { toast } = useGame();
  const thread = THREAD_OF_CONTACT[c.id];
  const app = thread?.startsWith("w-") ? "whatsup" : "messages";
  return (
    <div className="ph-card" role="dialog" aria-label={`Fiche de ${c.name}`}>
      <header className="ph-top">
        <button className="ph-link" onClick={onClose}><ChevronL /> Retour</button>
        <span />
        <button className="ph-link" onClick={() => toast({ text: "Modifier la fiche de quelqu’un depuis une cellule : très mauvaise idée.", tone: "info" })}>Modifier</button>
      </header>
      <div className="scroll">
        <div className="ph-cardhero" style={{ background: `linear-gradient(180deg, ${c.color}55, transparent)` }}>
          <Contact initials={c.initials} color={c.color} size={110} />
          <h2>{c.name}</h2>
        </div>
        <div className="ph-actions">
          <button onClick={() => (thread ? go(`#/${app}/${thread}`) : toast({ text: "Aucune conversation avec ce contact.", tone: "info" }))}><BubbleMini />message</button>
          <button onClick={() => onDial(c.id)}><Ico name="phone" size={22} />appeler</button>
          <button onClick={() => toast({ text: "La vidéo est coupée : la cellule n’a pas de lumière flatteuse.", tone: "info" })}><Ico name="play" size={22} />vidéo</button>
          <button onClick={() => go("#/gmaille")}><MailMini />mail</button>
        </div>
        <div className="ph-cgroup">
          <div className="ph-crow2"><small>{c.id === "josette" || c.id === "synergex" ? "domicile" : "mobile"}</small><span className="link num">{phoneOf(c.id) || "—"}</span></div>
        </div>
        <div className="ph-cgroup">
          <div className="ph-crow2"><small>notes</small><span>{c.subtitle}</span></div>
        </div>
        <div className="ph-cgroup">
          <button className="ph-crow2 link" onClick={() => toast({ text: "Fiche partagée avec… personne. Tu es en garde à vue.", tone: "info" })}>Partager la fiche</button>
          <button className="ph-crow2 link" onClick={() => toast({ text: FAVORITES.includes(c.id) ? "Déjà dans les favoris." : "Ajouté aux favoris. Enfin, presque.", tone: "info" })}>{FAVORITES.includes(c.id) ? "Dans les favoris" : "Ajouter aux favoris"}</button>
        </div>
        <div className="ph-cgroup">
          <button className="ph-crow2 bad" onClick={() => toast({ text: "Bloquer ce contact ? Pas aujourd’hui : chaque allié compte.", tone: "info" })}>Bloquer ce correspondant</button>
        </div>
      </div>
    </div>
  );
}

function IosAlert({ title, text, onClose }: { title: string; text: string; onClose: () => void }) {
  const ok = useRef<HTMLButtonElement>(null);
  useEffect(() => ok.current?.focus(), []);
  return (
    <div className="ph-alertveil" role="alertdialog" aria-label={title} aria-describedby="ph-alert-t">
      <div className="ph-alert">
        <b>{title}</b>
        <p id="ph-alert-t">{text}</p>
        <button ref={ok} onClick={onClose}>OK</button>
      </div>
    </div>
  );
}

// ——— pictos
function ChevronL() {
  return <svg width="12" height="20" viewBox="0 0 12 20" aria-hidden><path d="M10 2L2 10l8 8" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function StarGlyph() {
  return <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden><path d="M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.9 6.4 20l1.3-6.2L3 9.5l6.3-.7z" fill="currentColor" /></svg>;
}
function ClockGlyph() {
  return <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="9.5" fill="currentColor" /><path d="M12 6.5V12l3.5 2.2" fill="none" stroke="#000" strokeWidth="2" strokeLinecap="round" /></svg>;
}
function PersonGlyph() {
  return <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="9.5" fill="currentColor" /><circle cx="12" cy="9.5" r="3.2" fill="#000" /><path d="M6.3 18.2c1.2-2.4 3.3-3.6 5.7-3.6s4.5 1.2 5.7 3.6" fill="#000" /></svg>;
}
function GridGlyph() {
  return <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden fill="currentColor">{[5, 12, 19].flatMap((y) => [5, 12, 19].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.4" />))}</svg>;
}
function VmGlyph() {
  return <svg width="30" height="26" viewBox="0 0 30 24" aria-hidden><circle cx="8" cy="12" r="5" fill="none" stroke="currentColor" strokeWidth="2.4" /><circle cx="22" cy="12" r="5" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="M8 17h14" stroke="currentColor" strokeWidth="2.4" /></svg>;
}
function PhoneMini() {
  return <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden><path d="M6.6 3.5l2.6.4 1.3 4-1.9 1.6a12 12 0 006 6l1.6-1.9 4 1.3.4 2.6c0 1.1-1 2-2.2 2A15.8 15.8 0 014.5 5.7c0-1.2.9-2.2 2.1-2.2z" fill="currentColor" /></svg>;
}
function OutGlyph() {
  return <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden><path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function BubbleMini() {
  return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><path d="M12 4C6.8 4 3 7.3 3 11.3c0 2.3 1.3 4.3 3.3 5.6L5.5 20l3.6-1.9c.9.2 1.9.3 2.9.3 5.2 0 9-3.3 9-7.3S17.2 4 12 4z" fill="currentColor" /></svg>;
}
function MailMini() {
  return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M3.5 7l8.5 6 8.5-6" fill="none" stroke="currentColor" strokeWidth="2" /></svg>;
}
function SpeakerGlyph() {
  return <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" /><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
}
function TrashGlyph() {
  return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><path d="M4.5 6.5h15M9.5 6.5V4.5h5v2M6.5 6.5l1 13h9l1-13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function MuteGlyph() {
  return <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" /><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M4 4l16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
}
function AddGlyph() {
  return <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>;
}
function CamGlyph() {
  return <svg width="30" height="28" viewBox="0 0 24 24" aria-hidden><rect x="2.5" y="6" width="13" height="12" rx="3" fill="currentColor" /><path d="M16 10.5l5.5-3.5v10L16 13.5z" fill="currentColor" /></svg>;
}

// ————————————————————————————————— Écran d’appel

/** Écran d’appel : entrant (tous), meneur (actions), spectateur (lecture seule). */
export function CallScreen({ onMinimize }: { onMinimize: () => void }) {
  const { state, act, toast, identity, mountedAt, now } = useGame();
  const call = state.call;
  const [val, setVal] = useState("");
  const [busy, setBusy] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const [pad, setPad] = useState(false);
  const [padDigits, setPadDigits] = useState("");
  const [typing, setTyping] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [call?.lines.length]);
  useEffect(() => {
    if (call?.state !== "ringing" || call.startedAt < mountedAt - 40000) return;
    playRing();
    vibrate([300, 200, 300]);
    const t = setInterval(() => {
      playRing();
      vibrate([300, 200, 300]);
    }, 2400);
    return () => clearInterval(t);
  }, [call?.state, call?.id, call?.startedAt, mountedAt]);
  // Un appel terminé se referme tout seul, comme sur un vrai téléphone.
  useEffect(() => {
    if (call?.state !== "ended") return;
    const t = setTimeout(onMinimize, 3200);
    return () => clearTimeout(t);
  }, [call?.state, call?.id, onMinimize]);
  useEffect(() => {
    if (!call?.input) setTyping(false);
  }, [call?.input]);

  if (!call) return null;
  const leader = playerById(state, call.leaderId);
  const iLead = call.leaderId === identity.playerId;
  const c = state.contacts.find((x) => x.id === call.contact);
  const run = async (fn: () => Promise<{ ok: boolean; message?: string }>) => {
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (!r.ok && r.message) toast({ text: r.message, tone: "info" });
  };
  const secs = call.answeredAt ? Math.floor(((call.endedAt ?? now()) - call.answeredAt) / 1000) : 0;
  // « 0:02 », comme iOS : minutes sans zéro devant (SYS-83).
  const chrono = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  const avatar = <Contact initials={c?.initials ?? call.contactName.replace(/[^\p{L}]/gu, "").charAt(0)} color={c?.color ?? "#636366"} size={96} />;

  if (call.state === "ringing") {
    const locked = !state.phoneUnlocked;
    return (
      <div className="cs cs-ring" role="alertdialog" aria-label={`Appel entrant : ${call.contactName}`} style={{ ["--cc" as string]: c?.color ?? "#636366" }}>
        <StatusBar />
        <span className="sr" aria-live="assertive">{call.contactName} appelle.</span>
        <div className="cs-head">
          <span className="cs-sub">mobile</span>
          <h2>{call.contactName}</h2>
          <span className="cs-hint">Sonne chez tout le monde · le premier qui décroche mène l’appel</span>
        </div>
        <div className="cs-avring">{avatar}</div>
        {locked ? (
          <div className="cs-locked">
            <SlideToAnswer disabled={busy} onDone={() => run(() => act({ type: "call-answer" }))} />
          </div>
        ) : (
          <>
            <div className="cs-mini">
              <button onClick={() => run(() => act({ type: "call-decline" }))} disabled={busy}><span><ClockMini /></span>Me le rappeler</button>
              <button onClick={() => { void run(() => act({ type: "call-decline" })); toast({ text: "Réponse envoyée : « Je ne peux pas parler, je suis en garde à vue. »", tone: "info" }); }} disabled={busy}><span><BubbleMini /></span>Message</button>
            </div>
            <div className="cs-ringbtns">
              <button className="cs-big" disabled={busy} onClick={() => run(() => act({ type: "call-decline" }))}>
                <i className="r"><Ico name="hangup" size={36} /></i>Refuser
              </button>
              <button className="cs-big" disabled={busy} onClick={() => run(() => act({ type: "call-answer" }))}>
                <i className="g pulse"><Ico name="phone" size={36} /></i>Accepter
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  const ended = call.state === "ended";
  const bye = call.options.find((o) => o.id === "bye");
  const options = call.options.filter((o) => o.id !== "bye");
  const hang = () => run(() => (bye ? act({ type: "call-choose", option: bye.id }) : act({ type: "call-hangup" })));
  const lines = call.lines;

  return (
    <div className={`cs${ended ? " ended" : ""}`} role="dialog" aria-label={`Appel avec ${call.contactName}`} style={{ ["--cc" as string]: c?.color ?? "#636366" }}>
      <StatusBar />
      <div className="cs-bar">
        <button className="cs-min" onClick={onMinimize} aria-label="Réduire l’écran d’appel"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
        {!ended && !iLead && (
          <span className={`cs-follow${leader ? "" : " lost"}`} role="status">
            {leader ? <><Avatar p={leader} /> Tu suis l’appel de <b>{leader.name}</b></> : "Le meneur a perdu la connexion"}
          </span>
        )}
        {!ended && iLead && state.players.length > 1 && <span className="cs-follow me" role="status">Tu mènes l’appel · les autres écoutent</span>}
      </div>
      <div className="cs-head small">
        <h2>{call.contactName}</h2>
        <span className="cs-sub num">{ended ? `Appel terminé${call.endedReason === "missed" ? " · manqué" : call.endedReason === "declined" ? " · refusé" : ""}` : call.answeredAt ? chrono : "appel…"}</span>
      </div>
      <div className="cs-subs" aria-live="polite">
        {lines.map((l, i) => {
          const age = lines.length - 1 - i;
          return (
            <p key={l.id} className={`cs-line ${l.who}${age > 2 ? " old" : ""}`}>
              {l.who === "me" ? <><b>{leader && !iLead ? leader.name : "Toi"} :</b> {l.text}</> : l.who === "sys" ? l.text : l.text}
            </p>
          );
        })}
        <div ref={endRef} />
      </div>
      {!ended && iLead && (options.length > 0 || call.input) && (
        <div className="cs-say" role="group" aria-label="Que répondre ?">
          {typing && call.input ? (
            <form
              className="cs-input"
              onSubmit={(e) => {
                e.preventDefault();
                if (!val.trim()) return;
                const v = val;
                setVal("");
                setTyping(false);
                void run(() => act({ type: "call-input", value: v }));
              }}
            >
              <span className="cs-mic" aria-hidden><MuteMini /></span>
              <input autoFocus value={val} onChange={(e) => setVal(e.target.value)} placeholder={call.input.placeholder} aria-label={`Ta réplique : ${call.input.placeholder}`} autoCapitalize="characters" autoCorrect="off" spellCheck={false} maxLength={60} enterKeyHint="send" />
              <button type="submit" disabled={!val.trim() || busy} aria-label="Dire">Dire</button>
            </form>
          ) : (
            <>
              {call.input && (
                <button className="cs-opt hot" disabled={busy} onClick={() => setTyping(true)}>
                  « {call.input.placeholder}… »
                </button>
              )}
              {options.map((o) => (
                <button key={o.id} className="cs-opt" disabled={busy} onClick={() => run(() => act({ type: "call-choose", option: o.id }))}>
                  « {o.label} »
                </button>
              ))}
            </>
          )}
        </div>
      )}
      {pad && !ended ? (
        <div className="cs-pad">
          <div className="cs-paddigits num" aria-live="polite">{padDigits}</div>
          <div className="cs-padkeys">
            {KEYS.map(([k, l]) => (
              <button key={k} className="ph-key glass" onClick={() => { dtmf(k); setPadDigits((d) => (d + k).slice(-14)); }} aria-label={k}>
                <span>{k}</span>
                {l && <small>{l}</small>}
              </button>
            ))}
          </div>
          <div className="cs-endrow">
            <span />
            {iLead ? <button className="cs-end" onClick={hang} disabled={busy} aria-label="Raccrocher"><Ico name="hangup" size={36} /></button> : <span />}
            <button className="cs-hide" onClick={() => setPad(false)}>Masquer</button>
          </div>
        </div>
      ) : (
        <div className={`cs-grid${!iLead || ended ? " dim" : ""}`}>
          <GridBtn label="haut-parleur" on={speaker} onClick={() => setSpeaker((s) => !s)} icon={<SpeakerGlyph />} disabled={ended} />
          <GridBtn label="vidéo" onClick={() => toast({ text: "La vidéo est coupée : la cellule n’a pas de lumière flatteuse.", tone: "info" })} icon={<CamGlyph />} disabled={ended} />
          <GridBtn label="silence" on={muted} onClick={() => setMuted((m) => !m)} icon={<MuteGlyph />} disabled={ended} />
          <GridBtn label="ajouter" onClick={() => toast({ text: "Conférence à trois ? Le commandant Morel écoute déjà.", tone: "info" })} icon={<AddGlyph />} disabled={ended || !iLead} />
          <span className="cs-endcell">
            {iLead && !ended ? (
              <button className="cs-end" onClick={hang} disabled={busy} aria-label="Raccrocher"><Ico name="hangup" size={36} /></button>
            ) : !ended && !leader ? (
              <button className="cs-end take" onClick={() => run(() => act({ type: "call-takeover" }))} aria-label="Reprendre l’appel"><Ico name="phone" size={32} /></button>
            ) : (
              <button className="cs-end leave" onClick={onMinimize} aria-label={ended ? "Fermer" : "Quitter l’écran d’appel"}><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
            )}
            <small>{iLead && !ended ? "fin" : !ended && !leader ? "reprendre" : ended ? "fermer" : "quitter"}</small>
          </span>
          <GridBtn label="clavier" onClick={() => setPad(true)} icon={<GridGlyph />} disabled={ended} />
        </div>
      )}
      {!ended && !iLead && leader && <p className="cs-note">{leader.name} parle pour vous tous. Soufflez-lui les réponses : vous êtes dans la même pièce !</p>}
    </div>
  );
}

function GridBtn({ label, icon, on, onClick, disabled }: { label: string; icon: ReactNode; on?: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button className={`cs-gb${on ? " on" : ""}`} onClick={onClick} disabled={disabled} aria-pressed={on} aria-label={label}>
      <i>{icon}</i>
      <small>{label}</small>
    </button>
  );
}

function ClockMini() {
  return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
}
function MuteMini() {
  return <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" /><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
}

function SlideToAnswer({ onDone, disabled }: { onDone: () => void; disabled?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [x, setX] = useState(0);
  const start = useRef<number | null>(null);
  const max = () => (track.current ? track.current.clientWidth - 66 : 240);
  const end = () => {
    if (start.current === null) return;
    start.current = null;
    if (x > max() * 0.82) {
      setX(max());
      onDone();
    } else setX(0);
  };
  return (
    <div
      ref={track}
      className="cs-slide"
    >
      <span className="cs-slidetxt" style={{ opacity: 1 - x / max() }}>glisser pour répondre</span>
      <button
        className="cs-knob"
        style={{ transform: `translateX(${x}px)` }}
        disabled={disabled}
        aria-label="Glisser pour répondre (ou toucher deux fois)"
        onPointerDown={(e) => {
          start.current = e.clientX - x;
          (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => start.current !== null && setX(Math.max(0, Math.min(max(), e.clientX - start.current)))}
        onPointerUp={end}
        onPointerCancel={end}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onDone()}
        onDoubleClick={onDone}
      >
        <Ico name="phone" size={28} />
      </button>
    </div>
  );
}
