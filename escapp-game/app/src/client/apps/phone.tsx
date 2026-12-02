"use client";

import "./phone.css";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CallLine, CallLogEntry, ClientCall, Contact as ContactT, MsgItem } from "@/shared/types";
import { dateKey, fmtDetail, fmtList } from "@/shared/fiction-date";
import { playerById, useGame } from "../game";
import { go, useRoute } from "../router";
import { getVolume, playHangup, playRing, playSfx, soundOn, startDialTone, stopDialTone, vibrate } from "../sound";
import { actionSheet, hud, sysAlert, sysPrompt } from "../ui/alert";
import { Avatar, Contact, StatusBar } from "../ui/common";
import { Ico } from "../ui/icons";
import { Sym } from "../ui/sym";
import { typo } from "../ui/typo";
import { listTime, useVoice } from "./messages";

// Téléphone (parodie de l’appli iOS) : Favoris, Récents, Contacts, Clavier, Messagerie, et l’écran d’appel.

// ——— L’annuaire vient du serveur (state.contacts, server/scenario/contacts.ts) : noms,
// numéros des plages de fiction (06 39 98 / 03 53 01), favoris, fil de conversation.
// Tout le monde est joignable : un vrai téléphone sonne, puis tombe sur le correspondant ou
// sur sa messagerie (server/scenario/calls.ts). Le client ne garde que le numéro de Max.
const MY_NUMBER = "06 39 98 14 03";
const IMEI = "35 474747 474747 0";

/** Premier numéro d’un contact (« 06 39 98 14 07 »), ou « » s’il n’en a pas. */
export function phoneOf(c: ContactT | undefined): string {
  return c?.phones[0]?.number ?? "";
}

/** Libellé iOS du premier numéro (« mobile », « domicile », « travail »). */
function phoneLabel(c: ContactT | undefined): string {
  return c?.phones[0]?.label ?? "mobile";
}

/** Libellé d’une ligne de Récents : « mobile », « Audio WhatsUp », « Vidéo WhatsUp ». */
function callKind(l: CallLogEntry, c: ContactT | undefined): string {
  if (l.app === "whatsup") return l.video ? "Vidéo WhatsUp" : "Audio WhatsUp";
  return phoneLabel(c);
}

// Numéros d’urgence : un vrai téléphone les appelle et tombe sur l’attente du centre.
const SPECIAL_NUMBERS: Record<string, [string, string]> = {
  "17": ["Police secours", "Police secours. Ne quittez pas, votre appel va être traité."],
  "112": ["Urgences", "Numéro d’urgence européen. Ne quittez pas, un opérateur va vous répondre."],
  "15": ["SAMU", "SAMU, centre 15. Ne quittez pas, un assistant de régulation médicale va prendre votre appel."],
  "18": ["Pompiers", "Sapeurs-pompiers. Ne quittez pas, votre appel va être traité."],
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

// Souffle de ligne pendant un appel (SYS-84 b) : bruit filtré, très bas, coupé en attente.
let hiss: { src: AudioBufferSourceNode; g: GainNode } | null = null;
function setHiss(level: number) {
  if (level <= 0 || !soundOn()) {
    if (!hiss || !dtmfCtx) return;
    const h = hiss;
    hiss = null;
    try {
      h.g.gain.setTargetAtTime(0, dtmfCtx.currentTime, 0.08);
      h.src.stop(dtmfCtx.currentTime + 0.5);
    } catch {
      /* rien */
    }
    return;
  }
  try {
    dtmfCtx ??= new AudioContext();
    const ctx = dtmfCtx;
    if (!hiss) {
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        d[i] = last * 3.5;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 900;
      f.Q.value = 0.7;
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(f);
      f.connect(g);
      g.connect(ctx.destination);
      src.start();
      hiss = { src, g };
    }
    hiss.g.gain.setTargetAtTime(level * getVolume(), ctx.currentTime, 0.25);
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

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
/** « 1934-11-29 » → « 29 novembre 1934 » (fiche contact). */
function fmtBirthday(iso: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const d = Number(m[3]);
  return `${d === 1 ? "1er" : d} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

type Tab = "favoris" | "recents" | "contacts" | "clavier" | "messagerie";
const TABS: Tab[] = ["favoris", "recents", "contacts", "clavier", "messagerie"];

function useVoicemails(): MsgItem[] {
  const { state } = useGame();
  return useMemo(
    () =>
      Object.values(state.items)
        .filter((i): i is MsgItem => i.kind === "msg" && i.thread === "voicemail" && !!i.voice)
        .sort((a, b) => dateKey(b.at) - dateKey(a.at) || b.t - a.t),
    [state.items],
  );
}

/** Contact d’un message vocal : par le nom affiché (« Maman 🙏 », « Véto Biscotte »). */
function contactByName(contacts: ContactT[], name: string) {
  const norm = (s: string) => s.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
  const n = norm(name);
  return contacts.find((c) => c.name === name) ?? contacts.find((c) => norm(c.name) === n);
}

/** Appel composé au clavier hors annuaire : échec, numéro non attribué ou centre d’urgence. */
interface LocalCallT {
  number: string;
  name?: string;
  kind: "fail" | "unassigned" | "hold";
  line?: string;
}

export function TelephoneApp() {
  const { state, act, markSeen, seen } = useGame();
  const route = useRoute();
  const tab: Tab = TABS.includes(route[1] as Tab) ? (route[1] as Tab) : "recents";
  const setTab = (t: Tab) => window.location.replace(`#/telephone/${t}`);
  const [card, setCard] = useState<{ id: string; history: boolean } | null>(null);
  const [local, setLocal] = useState<LocalCallT | null>(null);
  useEffect(() => markSeen("telephone"), [markSeen, state.callLog.length]);
  const call = state.call && state.call.state !== "ended" ? state.call : null;
  const leader = playerById(state, call?.leaderId);
  const vms = useVoicemails();
  const unheard = vms.filter((v) => !seen[`voice:${v.id}`]).length;

  const dial = async (id: string) => {
    // Un appel est déjà en cours : on retourne à l’écran d’appel, comme iOS.
    if (call) return go("#/call");
    const r = await act({ type: "call", contact: id });
    if (!r.ok) void sysAlert({ title: "Échec de l’appel", message: r.message });
    else go("#/call");
  };

  const contact = card ? state.contacts.find((c) => c.id === card.id) : null;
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
      {tab === "favoris" && <Favorites onDial={dial} onInfo={(id) => setCard({ id, history: false })} onAdd={() => setTab("contacts")} />}
      {tab === "recents" && <Recents onDial={dial} onInfo={(id) => setCard({ id, history: true })} />}
      {tab === "contacts" && <Contacts onOpen={(id) => setCard({ id, history: false })} />}
      {tab === "clavier" && <Dialer onDial={dial} onLocal={setLocal} onVoicemail={() => setTab("messagerie")} />}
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
      {contact && <ContactCard c={contact} history={card?.history ?? false} onClose={() => setCard(null)} onDial={dial} />}
      {local && <LocalCall c={local} onClose={() => setLocal(null)} />}
    </div>
  );
}

function Header({ title, left, right, small, center }: { title: string; left?: ReactNode; right?: ReactNode; small?: boolean; center?: ReactNode }) {
  return (
    <header className={`ph-top${small ? " small" : ""}`}>
      {left ?? <span />}
      {/* P2-1 : un contrôle segmenté prend la place du petit titre, sans le chevaucher. */}
      {center ?? <h2 aria-hidden={!small}>{title}</h2>}
      <span className="ph-topr">{right}</span>
    </header>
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

function ContactPic({ c, size }: { c: ContactT | undefined; size: number }) {
  const { media } = useGame();
  const [broken, setBroken] = useState(false);
  if (c?.avatar && !broken) {
    return <img className="ph-pic" src={media(c.avatar)} alt="" width={size} height={size} style={{ width: size, height: size }} onError={() => setBroken(true)} />;
  }
  return <Contact initials={c?.initials ?? "?"} color={c?.color ?? "#636366"} size={size} />;
}

function Favorites({ onDial, onInfo, onAdd }: { onDial: (id: string) => void; onInfo: (id: string) => void; onAdd: () => void }) {
  const { state } = useGame();
  const [small, onScroll] = useSmall();
  const favs = state.contacts.filter((c) => c.favorite);
  return (
    <>
      <Header title="Favoris" small={small} right={<button className="ph-link" aria-label="Ajouter un favori" onClick={onAdd}>+</button>} />
      <div className="scroll" onScroll={onScroll}>
        <h1 className="ph-large">Favoris</h1>
        <div className="ph-list">
          {favs.map((c) => (
            <div key={c.id} className="ph-row">
              <button className="ph-hit" onClick={() => onDial(c.id)} aria-label={`Appeler ${c.name}`}>
                <ContactPic c={c} size={42} />
                <span className="ph-main"><b>{c.name}</b><span><PhoneMini /> {phoneLabel(c)}</span></span>
              </button>
              <InfoBtn onClick={() => onInfo(c.id)} name={c.name} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function Recents({ onDial, onInfo }: { onDial: (id: string) => void; onInfo: (id: string) => void }) {
  const { state } = useGame();
  const [only, setOnly] = useState(false);
  const [small, onScroll] = useSmall();
  // Date de la fiction remplie par le serveur (jamais l’heure de l’ordinateur, SYS-03),
  // libellés et tri façon iOS : « 7:02 », « Hier », « Mardi », « 12/03/2025 ».
  const rows = state.callLog
    .map((l) => ({ l, when: fmtList(l.at ?? ""), key: dateKey(l.at ?? "") }))
    .sort((a, b) => b.key - a.key || b.l.t - a.l.t)
    .filter((r) => !only || r.l.missed);
  const seg = (
    <div className="ph-seg" role="tablist" aria-label="Filtrer les appels">
      <button role="tab" aria-selected={!only} onClick={() => setOnly(false)}>Tous</button>
      <button role="tab" aria-selected={only} onClick={() => setOnly(true)}>Manqués</button>
    </div>
  );
  return (
    <>
      <Header title="Récents" small={small} center={seg} />
      <div className="scroll" onScroll={onScroll}>
        <h1 className="ph-large">Récents</h1>
        <div className="ph-list">
          {rows.map(({ l, when }) => {
            const c = state.contacts.find((x) => x.id === l.contact);
            return (
              <div key={l.id} className="ph-row">
                <button className="ph-hit" onClick={() => onDial(l.contact)} aria-label={`${l.missed ? "Appel manqué de" : "Rappeler"} ${l.contactName}`}>
                  <span className="ph-dir" aria-hidden>{l.direction === "out" ? <OutGlyph /> : null}</span>
                  <span className="ph-main">
                    <b className={l.missed ? "missed" : ""}>{l.contactName}{l.count ? ` (${l.count})` : ""}</b>
                    <span>{callKind(l, c)}</span>
                  </span>
                  <span className="ph-when num">{when}</span>
                </button>
                <InfoBtn onClick={() => onInfo(l.contact)} name={l.contactName} />
              </div>
            );
          })}
          {!rows.length && <p className="empty">Aucun appel manqué.</p>}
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
    .filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()) || (c.company ?? "").toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => sortKey(a.name).localeCompare(sortKey(b.name), "fr"));
  const groups: Record<string, ContactT[]> = {};
  for (const c of list) (groups[sortKey(c.name).normalize("NFD").charAt(0).toUpperCase() || "#"] ??= []).push(c);
  const add = () =>
    void sysAlert({ title: "Impossible d’enregistrer le contact", message: "L’espace de stockage du jPhone est saturé. Libérez de l’espace dans Réglages › Général › Stockage du jPhone." });
  return (
    <>
      <Header title="Contacts" small={small} right={<button className="ph-link" aria-label="Nouveau contact" onClick={add}>+</button>} />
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
        {!list.length && <p className="empty">Aucun résultat.</p>}
        <p className="ph-count">{state.contacts.length} contacts</p>
      </div>
      <div className="ph-index" aria-hidden>{"ABCDEFGHIJKLMNOPQRSTUVWXYZ#".split("").map((l) => <span key={l}>{l}</span>)}</div>
    </>
  );
}

function Dialer({ onDial, onLocal, onVoicemail }: { onDial: (id: string) => void; onLocal: (c: LocalCallT) => void; onVoicemail: () => void }) {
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
  // Code de service : l’IMEI s’affiche dès que la séquence est complète, sans appeler.
  useEffect(() => {
    if (d !== "*#06#") return;
    setD("");
    void sysAlert({ title: "IMEI", message: IMEI });
  }, [d]);
  const digits = d.replace(/^\+33/, "0").replace(/\D/g, "");
  const match = state.contacts.find((c) => c.phones.some((p) => p.number.replace(/\s/g, "") === digits))?.id;
  const matchName = match ? state.contacts.find((c) => c.id === match)?.name : null;
  const callIt = () => {
    if (!d) {
      const last = [...state.callLog].filter((l) => l.direction === "out").sort((a, b) => dateKey(b.at ?? "") - dateKey(a.at ?? "") || b.t - a.t)[0];
      if (last) setD(phoneOf(state.contacts.find((c) => c.id === last.contact)).replace(/\s/g, ""));
      return;
    }
    if (digits === "888") return onVoicemail();
    const sp = SPECIAL_NUMBERS[digits];
    if (sp) return onLocal({ number: digits, name: sp[0], kind: "hold", line: sp[1] });
    if (digits === MY_NUMBER.replace(/\s/g, "")) return onLocal({ number: fmtNumber(digits), kind: "fail" });
    if (match) return onDial(match);
    // Numéro hors annuaire : un vrai réseau répond par l’annonce de l’opérateur.
    if (digits.length === 10 && digits.startsWith("0")) {
      return onLocal({ number: fmtNumber(digits), kind: "unassigned", line: "Le numéro de votre correspondant n’est plus attribué. Veuillez consulter l’annuaire ou le service des renseignements." });
    }
    onLocal({ number: fmtNumber(d), kind: "fail" });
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

function Greeting() {
  const p = useVoice("vm-annonce", "0:11");
  return (
    <div className="ph-greet">
      <button className="ph-play sm" onClick={p.toggle} aria-label={p.playing ? "Pause" : "Écouter l’annonce d’accueil"}>
        {p.playing ? <PauseBig /> : <PlayBig />}
      </button>
      <span className="ph-main">
        <b>Personnalisé</b>
        <span>Enregistré le 03/09/2019 · 0:11</span>
      </span>
    </div>
  );
}

function Voicemail({ list, onDial }: { list: MsgItem[]; onDial: (id: string) => void }) {
  const { state, seen, identity } = useGame();
  const [open, setOpen] = useState<string | null>(null);
  const [greet, setGreet] = useState(false);
  const key = `afw:vmdel:${identity.code}:${identity.playerId}`;
  const [deleted, setDeleted] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "[]");
    } catch {
      return [];
    }
  });
  const save = (next: string[]) => {
    setDeleted(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* rien */
    }
  };
  const shown = list.filter((v) => !deleted.includes(v.id));
  const [small, onScroll] = useSmall();
  const restore = async () => {
    const r = await actionSheet({ title: `Messages supprimés (${deleted.length})`, actions: [{ id: "back", label: "Tout récupérer" }] });
    if (r) save([]);
  };
  return (
    <>
      <Header title="Messagerie" small={small} right={<button className="ph-link" onClick={() => setGreet((g) => !g)} aria-expanded={greet}>Accueil vocal</button>} />
      <div className="scroll" onScroll={onScroll}>
        <h1 className="ph-large">Messagerie</h1>
        {greet && <Greeting />}
        {!shown.length && <p className="empty">Aucun message vocal.</p>}
        <div className="ph-list">
          {shown.map((v) => {
            const vc = contactByName(state.contacts, v.from);
            const cid = vc?.id;
            return (
              <VmRow
                key={v.id}
                v={v}
                label={phoneLabel(vc)}
                heard={!!seen[`voice:${v.id}`]}
                open={open === v.id}
                onToggle={() => setOpen(open === v.id ? null : v.id)}
                onCall={cid ? () => onDial(cid) : undefined}
                onDelete={() => save([...deleted, v.id])}
              />
            );
          })}
        </div>
        {deleted.length > 0 && (
          <button className="ph-deleted" onClick={() => void restore()}>
            Messages supprimés ({deleted.length})
          </button>
        )}
      </div>
    </>
  );
}

function VmRow({ v, label, heard, open, onToggle, onCall, onDelete }: { v: MsgItem; label: string; heard: boolean; open: boolean; onToggle: () => void; onCall?: () => void; onDelete: () => void }) {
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
          <span>{label}</span>
        </span>
        <span className="ph-vmright">
          <span className="ph-when num">{listTime(v.at)}</span>
          <span className="ph-when num">{v.voice!.duration}</span>
        </span>
      </button>
      {open && (
        <div className="ph-vmbody">
          <p className="ph-tr"><b>Transcription</b> {typo(v.voice!.transcript)}</p>
          <div className="ph-scrub" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p.frac * 100)} aria-label="Progression">
            <i style={{ width: `${p.frac * 100}%` }} />
            <b style={{ left: `${p.frac * 100}%` }} />
          </div>
          <div className="ph-scrubt num"><span>{fmt(elapsed)}</span><span>-{fmt(remain)}</span></div>
          <div className="ph-vmbtns">
            <button className={`ph-round${speaker ? " on" : ""}`} onClick={() => setSpeaker((s) => !s)} aria-pressed={speaker} aria-label="Haut-parleur"><SpeakerGlyph /></button>
            <button className="ph-play" onClick={p.toggle} aria-label={p.playing ? "Pause" : `Écouter le message de ${v.from}`}>
              {p.playing ? <PauseBig /> : <PlayBig />}
            </button>
            {onCall && <button className="ph-round" onClick={onCall} aria-label={`Rappeler ${v.from}`}><Ico name="phone" size={22} /></button>}
            <button className="ph-round bad" onClick={onDelete} aria-label="Supprimer"><TrashGlyph /></button>
          </div>
        </div>
      )}
    </div>
  );
}

function ContactCard({ c, history, onClose, onDial }: { c: ContactT; history: boolean; onClose: () => void; onDial: (id: string) => void }) {
  const { state } = useGame();
  const thread = c.thread;
  const app = thread?.startsWith("w-") ? "whatsup" : "messages";
  const calls = history
    ? state.callLog.filter((l) => l.contact === c.id).sort((a, b) => dateKey(b.at ?? "") - dateKey(a.at ?? "") || b.t - a.t).slice(0, 6)
    : [];
  const message = () => {
    if (thread) go(`#/${app}/${thread}`);
    else void sysAlert({ title: "Nouvelle conversation", message: "Impossible de démarrer une nouvelle conversation pour le moment. Réessayez plus tard." });
  };
  const share = async () => {
    const r = await actionSheet({ title: c.name, actions: [{ id: "msg", label: "Messages" }, { id: "mail", label: "Mail" }, { id: "air", label: "AirLâche" }] });
    if (r) void sysAlert({ title: "Partage impossible", message: "La connexion est trop faible pour partager cette fiche." });
  };
  const block = async () => {
    const r = await actionSheet({
      message: "Vous ne recevrez plus d’appels, de messages ni de FaceTemps de la part des personnes de votre liste de contacts bloqués.",
      actions: [{ id: "block", label: "Bloquer ce contact", style: "destructive" }],
    });
    if (r) void sysAlert({ title: "Action impossible", message: "Ce réglage ne peut pas être modifié pour le moment. Réessayez plus tard." });
  };
  return (
    <div className="ph-card" role="dialog" aria-label={`Fiche de ${c.name}`}>
      <StatusBar />
      <header className="ph-top">
        <button className="ph-link" onClick={onClose}><ChevronL /> {history ? "Récents" : "Retour"}</button>
        <span />
        <button className="ph-link" onClick={() => void sysAlert({ title: "Modification impossible", message: "Ce contact est en cours de synchronisation avec Nuage+. Réessayez dans quelques minutes." })}>Modifier</button>
      </header>
      <div className="scroll">
        <div className="ph-cardhero" style={{ background: `linear-gradient(180deg, ${c.color}55, transparent)` }}>
          <ContactPic c={c} size={110} />
          <h2>{c.name}</h2>
          {c.company && <p className="ph-company">{c.company}</p>}
        </div>
        <div className="ph-actions">
          <button onClick={message}><BubbleMini />message</button>
          <button onClick={() => onDial(c.id)}><Ico name="phone" size={22} />appeler</button>
          <button onClick={() => void sysAlert({ title: "Appel vidéo impossible", message: "La connexion est trop faible pour passer un appel vidéo." })}><Ico name="play" size={22} />vidéo</button>
          <button onClick={() => (c.email ? go("#/gmaille") : void sysAlert({ title: "Aucune adresse e-mail", message: `La fiche de ${c.name} ne contient pas d’adresse e-mail.` }))} disabled={!c.email}><MailMini />mail</button>
        </div>
        {calls.length > 0 && (
          <div className="ph-cgroup">
            {calls.map((l) => (
              <div key={l.id} className="ph-crow2 hist">
                <small>{fmtDetail(l.at ?? "", { relative: true }).replace(/^./, (x) => x.toUpperCase())}</small>
                <span>
                  {l.missed ? (l.label === "refusé" ? "Appel refusé" : `Appel manqué${l.count && l.count > 1 ? ` (${l.count})` : ""}`) : l.direction === "out" ? "Appel sortant" : "Appel entrant"}
                  {l.app === "whatsup" ? " · WhatsUp" : ""}
                  {l.dur ? ` · ${l.dur}` : ""}
                </span>
              </div>
            ))}
          </div>
        )}
        <div className="ph-cgroup">
          {c.phones.length ? (
            c.phones.map((p) => (
              <button key={p.number} className="ph-crow2" onClick={() => onDial(c.id)}><small>{p.label}</small><span className="link num">{p.number}</span></button>
            ))
          ) : (
            <div className="ph-crow2"><small>mobile</small><span className="link num">—</span></div>
          )}
          {c.email && <div className="ph-crow2"><small>e-mail</small><span className="link">{c.email}</span></div>}
        </div>
        {(c.birthday || c.address || c.relation) && (
          <div className="ph-cgroup">
            {c.relation && <div className="ph-crow2"><small>lien</small><span>{c.relation} de Max</span></div>}
            {c.birthday && <div className="ph-crow2"><small>anniversaire</small><span>{fmtBirthday(c.birthday)}</span></div>}
            {c.address && <div className="ph-crow2"><small>domicile</small><span className="link">{c.address}</span></div>}
          </div>
        )}
        <div className="ph-cgroup">
          <div className="ph-crow2"><small>notes</small><span>{typo(c.subtitle)}</span></div>
        </div>
        <div className="ph-cgroup">
          <button className="ph-crow2 link" onClick={message}>Envoyer un message</button>
          <button className="ph-crow2 link" onClick={() => void share()}>Partager la fiche</button>
          {!c.favorite && <button className="ph-crow2 link" onClick={() => hud({ icon: "star", text: "Ajouté aux favoris" })}>Ajouter aux favoris</button>}
        </div>
        <div className="ph-cgroup">
          <button className="ph-crow2 bad" onClick={() => void block()}>Bloquer ce correspondant</button>
        </div>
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
function HoldGlyph() {
  return <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden><rect x="6" y="4.5" width="4" height="15" rx="1.2" fill="currentColor" /><rect x="14" y="4.5" width="4" height="15" rx="1.2" fill="currentColor" /></svg>;
}
function AddGlyph() {
  return <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>;
}
function CamGlyph() {
  return <svg width="30" height="28" viewBox="0 0 24 24" aria-hidden><rect x="2.5" y="6" width="13" height="12" rx="3" fill="currentColor" /><path d="M16 10.5l5.5-3.5v10L16 13.5z" fill="currentColor" /></svg>;
}
function PlayBig() {
  return <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden><path d="M7 4.5v15l12.5-7.5z" fill="currentColor" /></svg>;
}
function PauseBig() {
  return <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden><rect x="6" y="4.5" width="4" height="15" rx="1.2" fill="currentColor" /><rect x="14" y="4.5" width="4" height="15" rx="1.2" fill="currentColor" /></svg>;
}
function XGlyph() {
  return <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>;
}

// ————————————————————————————————— Écran d’appel

/** Temps de parole d’une réplique (ms) ; même calcul que le serveur (engine.ts, finishCall). */
const lineDur = (l: CallLine) => 900 + l.text.length * 45;

/**
 * Calendrier d’affichage des répliques : le serveur les date toutes du décroché ; le client
 * les révèle l’une après l’autre, au rythme où elles seraient dites (sous-titres en direct).
 */
function schedule(call: ClientCall) {
  let free = 0;
  const lines = call.lines.map((l) => {
    const at = Math.max(l.t, free);
    free = at + lineDur(l);
    return { l, at };
  });
  return { lines, doneAt: free, lastAt: lines.length ? lines[lines.length - 1].at : 0 };
}

/** Affiche de contact (SYS-85) : photo plein écran si le média existe, sinon l’initiale. */
function Poster({ contact, fallback }: { contact: string; fallback: ReactNode }) {
  const [broken, setBroken] = useState(false);
  if (broken) return <div className="cs-avring">{fallback}</div>;
  return <img className="cs-poster" src={`/system/poster-${contact}.webp`} alt="" onError={() => setBroken(true)} />;
}

const QUICK_REPLIES = ["Je ne peux pas parler, je suis en garde à vue.", "Je te rappelle plus tard.", "En réunion avec un commandant."];

/** Écran d’appel : entrant (tous), meneur (actions), spectateur (lecture seule). */
export function CallScreen({ onMinimize }: { onMinimize: () => void }) {
  const { state, act, identity, mountedAt, now } = useGame();
  const call = state.call;
  const [val, setVal] = useState("");
  const [busy, setBusy] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const [held, setHeld] = useState(false);
  const [pad, setPad] = useState(false);
  const [padDigits, setPadDigits] = useState("");
  const [typing, setTyping] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 250);
    return () => clearInterval(t);
  }, []);

  const t = now();
  const sched = call ? schedule(call) : null;
  const outRinging = !!call && call.direction === "out" && call.state !== "ringing" && !!call.answeredAt && t < call.answeredAt && !(call.endedAt && call.endedAt <= t);
  // Fin réelle : la messagerie (« done ») parle jusqu’au bout ; raccrocher coupe net.
  const endAt = call && call.state === "ended" ? (call.endedReason === "done" ? Math.max(call.endedAt ?? 0, sched?.doneAt ?? 0) : call.endedAt ?? t) : Infinity;
  const over = !!call && t >= endAt;
  const shown = sched ? sched.lines.filter((x) => x.at <= Math.min(t, endAt)) : [];
  const allShown = !!sched && shown.length === sched.lines.length && t >= sched.lastAt + 700;
  const active = !!call && call.state !== "ringing" && !outRinging && !over;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [shown.length]);
  useEffect(() => {
    if (call?.state !== "ringing" || call.startedAt < mountedAt - 40000) return;
    playRing();
    vibrate([300, 200, 300]);
    const i = setInterval(() => {
      playRing();
      vibrate([300, 200, 300]);
    }, 2400);
    return () => clearInterval(i);
  }, [call?.state, call?.id, call?.startedAt, mountedAt]);
  // Tonalité de retour d’appel tant que ça sonne chez le correspondant (SYS-80).
  useEffect(() => {
    if (!outRinging) return;
    startDialTone();
    return () => stopDialTone();
  }, [outRinging]);
  // Souffle de ligne pendant la conversation (coupé en attente).
  useEffect(() => {
    setHiss(active && !held ? (speaker ? 0.045 : 0.022) : 0);
  }, [active, held, speaker]);
  useEffect(() => () => setHiss(0), []);
  // Un appel terminé sonne la fin et se referme tout seul, comme sur un vrai téléphone.
  const overId = over ? call?.id : null;
  // Appel entrant jamais décroché (refusé ou manqué) : l’écran disparaît aussitôt, comme iOS.
  const silentEnd = over && call?.direction === "in" && !call.answeredAt;
  // `onMinimize` change à chaque rendu du parent (chaque état reçu du serveur) : le minuteur de
  // fermeture ne doit pas repartir de zéro à chaque fois, sinon l’écran ne se referme jamais.
  const minimizeRef = useRef(onMinimize);
  useEffect(() => {
    minimizeRef.current = onMinimize;
  });
  useEffect(() => {
    if (!overId) return;
    if (!silentEnd) playHangup();
    const i = setTimeout(() => minimizeRef.current(), silentEnd ? 0 : 2600);
    return () => clearTimeout(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overId]);
  useEffect(() => {
    if (!call?.input) setTyping(false);
  }, [call?.input]);
  useEffect(() => setExpanded(false), [call?.id]);

  if (!call || silentEnd) return null;
  const leader = playerById(state, call.leaderId);
  const iLead = call.leaderId === identity.playerId;
  const c = state.contacts.find((x) => x.id === call.contact);
  const run = async (fn: () => Promise<{ ok: boolean; message?: string }>) => {
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (!r.ok && r.message) hud({ icon: "info", text: r.message });
  };
  const secs = call.answeredAt && !outRinging ? Math.max(0, Math.floor((Math.min(t, endAt) - call.answeredAt) / 1000)) : 0;
  // « 0:02 », comme iOS : minutes sans zéro devant (SYS-83).
  const chrono = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  const initial = c?.initials ?? call.contactName.replace(/[^\p{L}]/gu, "").charAt(0);
  const avatar = <Contact initials={initial} color={c?.color ?? "#636366"} size={96} />;
  const label = c ? phoneLabel(c) : "mobile";
  const players = state.players.length;

  if (call.state === "ringing") {
    const locked = !state.phoneUnlocked;
    const decline = () => run(() => act({ type: "call-decline" }));
    const remind = async () => {
      const r = await actionSheet({ title: "Me le rappeler", actions: [{ id: "1h", label: "Dans 1 heure" }, { id: "go", label: "En partant" }] });
      if (r) await decline();
    };
    // SYS-82 : on choisit la réponse, puis elle part dans la conversation du contact.
    const reply = async () => {
      const r = await actionSheet({ actions: [...QUICK_REPLIES.map((q, i) => ({ id: String(i), label: q })), { id: "custom", label: "Personnaliser…" }] });
      if (!r) return;
      let text = r === "custom" ? "" : QUICK_REPLIES[Number(r)];
      if (r === "custom") {
        const p = await sysPrompt({ title: "Réponse", input: { placeholder: "Message" }, actions: [{ id: "cancel", label: "Annuler", style: "cancel" }, { id: "send", label: "Envoyer", bold: true }] });
        if (p.id !== "send" || !p.value.trim()) return;
        text = p.value.trim();
      }
      await decline();
      if (c?.thread) {
        const s = await act({ type: "say", thread: c.thread, text });
        if (s.ok) hud({ icon: "send", text: "Message envoyé" });
      }
    };
    // SYS-86 : téléphone déverrouillé, l’appel arrive en bannière ; plein écran au toucher.
    if (!locked && !expanded) {
      return (
        <div className="cs-banner" role="alertdialog" aria-label={`Appel entrant : ${call.contactName}`}>
          <span className="sr" aria-live="assertive">{call.contactName} appelle.</span>
          <button className="cs-bannerhit" onClick={() => setExpanded(true)} aria-label="Afficher l’appel en plein écran">
            <ContactPic c={c} size={46} />
            <span className="ph-main">
              <b>{call.contactName}</b>
              <span>{label}</span>
            </span>
          </button>
          <button className="cs-bannerbtn r" disabled={busy} onClick={() => void decline()} aria-label="Refuser"><Ico name="hangup" size={24} /></button>
          <button className="cs-bannerbtn g" disabled={busy} onClick={() => run(() => act({ type: "call-answer" }))} aria-label="Accepter"><Ico name="phone" size={24} /></button>
        </div>
      );
    }
    return (
      <div className="cs cs-ring" role="alertdialog" aria-label={`Appel entrant : ${call.contactName}`} style={{ ["--cc" as string]: c?.color ?? "#636366" }}>
        <Poster contact={call.contact} fallback={avatar} />
        <StatusBar />
        <span className="sr" aria-live="assertive">{call.contactName} appelle.</span>
        <div className="cs-head">
          <span className="cs-sub">{label}</span>
          <h2>{call.contactName}</h2>
        </div>
        {locked ? (
          <div className="cs-locked">
            <SlideToAnswer disabled={busy} onDone={() => run(() => act({ type: "call-answer" }))} />
          </div>
        ) : (
          <>
            <div className="cs-mini">
              <button onClick={() => void remind()} disabled={busy}><span><ClockMini /></span>Me le rappeler</button>
              <button onClick={() => void reply()} disabled={busy}><span><BubbleMini /></span>Message</button>
            </div>
            <div className="cs-ringbtns">
              <button className="cs-big" disabled={busy} onClick={() => void decline()}>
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

  const bye = call.options.find((o) => o.id === "bye");
  const options = call.options.filter((o) => o.id !== "bye");
  // Raccrocher dit au revoir (réplique « bye ») ; si l’au revoir est déjà parti (appel terminé
  // côté serveur, dernières répliques en cours), un second appui ferme l’écran tout de suite.
  const hang = () => {
    if (call.state === "ended") return minimizeRef.current();
    // Le bouton rouge répond toujours, même pendant une réplique en cours d’envoi.
    if (busy) return void act({ type: "call-hangup" });
    return run(() => (bye && !outRinging ? act({ type: "call-choose", option: bye.id }) : act({ type: "call-hangup" })));
  };
  // Un appel sans réplique (« Appel refusé », « Pas de réponse ») : le statut remplace le chrono.
  const onlySys = call.lines.length > 0 && call.lines.every((l) => l.who === "sys");
  const status = over
    ? call.endedReason === "declined" ? "Appel refusé" : call.endedReason === "missed" ? "Appel manqué" : onlySys && shown.length ? shown[shown.length - 1].l.text : "Appel terminé"
    : outRinging ? "appel…"
    : onlySys ? (shown.length ? shown[shown.length - 1].l.text : "appel…")
    : held ? "en attente" : chrono;
  const subs = shown.filter((x) => !(onlySys && x.l.who === "sys"));
  const canSay = iLead && active && allShown && !held && (options.length > 0 || !!call.input);
  const chip = players > 1 && !over && (iLead || leader) ? (iLead ? "Tu parles pour l’équipe" : `${leader!.name} parle pour l’équipe`) : null;

  return (
    <div className={`cs${over ? " ended" : ""}`} role="dialog" aria-label={`Appel avec ${call.contactName}`} style={{ ["--cc" as string]: c?.color ?? "#636366" }}>
      <StatusBar />
      <div className="cs-bar">
        <button className="cs-min" onClick={onMinimize} aria-label="Réduire l’écran d’appel"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
        {!over && !iLead && !leader && <span className="cs-follow lost" role="status">Le meneur a perdu la connexion</span>}
      </div>
      <div className="cs-head small">
        <h2>{call.contactName}</h2>
        <span className="cs-sub num">{status}</span>
      </div>
      {outRinging && <div className="cs-avring calling">{avatar}</div>}
      <div className="cs-subs" aria-live="polite">
        {subs.length > 0 && <span className="cs-live">Sous-titres en direct</span>}
        {subs.map(({ l }, i) => {
          const age = subs.length - 1 - i;
          return (
            <p key={l.id} className={`cs-line ${l.who}${age > 2 ? " old" : ""}`}>
              {l.who === "me" ? <><b>{leader && !iLead ? leader.name : "Toi"} :</b> {typo(l.text)}</> : typo(l.text)}
            </p>
          );
        })}
        <div ref={endRef} />
      </div>
      {canSay && (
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
      {pad && !over ? (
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
            {iLead ? <button className="cs-end" onClick={hang} aria-label="Raccrocher"><Ico name="hangup" size={36} /></button> : <span />}
            <button className="cs-hide" onClick={() => setPad(false)}>Masquer</button>
          </div>
        </div>
      ) : (
        <div className={`cs-grid${!iLead || over ? " dim" : ""}`}>
          <GridBtn label="haut-parleur" on={speaker} onClick={() => setSpeaker((s) => !s)} icon={<SpeakerGlyph />} disabled={over} />
          <GridBtn label="FaceTemps" onClick={() => void sysAlert({ title: "Appel vidéo impossible", message: "La connexion est trop faible pour passer un appel vidéo." })} icon={<CamGlyph />} disabled={over || outRinging} />
          <GridBtn label="silence" on={muted} onClick={() => setMuted((m) => !m)} icon={<MuteGlyph />} disabled={over} />
          <GridBtn label="attente" on={held} onClick={() => setHeld((h) => !h)} icon={<HoldGlyph />} disabled={over || outRinging || !iLead} />
          <span className="cs-endcell">
            {iLead && !over ? (
              <button className="cs-end" onClick={hang} aria-label="Raccrocher"><Ico name="hangup" size={36} /></button>
            ) : !over && !leader ? (
              <button className="cs-end take" onClick={() => run(() => act({ type: "call-takeover" }))} aria-label="Reprendre l’appel"><Ico name="phone" size={32} /></button>
            ) : (
              <button className="cs-end leave" onClick={onMinimize} aria-label={over ? "Fermer" : "Quitter l’écran d’appel"}><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
            )}
            <small>{iLead && !over ? "fin" : !over && !leader ? "reprendre" : over ? "fermer" : "quitter"}</small>
          </span>
          <GridBtn label="clavier" onClick={() => setPad(true)} icon={<GridGlyph />} disabled={over} />
        </div>
      )}
      {chip && <p className="cs-team" role="status"><Sym name="headphones" size={14} />{chip}</p>}
    </div>
  );
}

/** Appel composé au clavier vers un numéro hors annuaire (géré sur cet appareil seulement). */
function LocalCall({ c, onClose }: { c: LocalCallT; onClose: () => void }) {
  const [t0, setT0] = useState(() => Date.now());
  const [now, setNow] = useState(t0);
  const [endedAt, setEndedAt] = useState<number | null>(null);
  const [speaker, setSpeaker] = useState(false);
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(i);
  }, []);
  const ringFor = c.kind === "hold" ? 2600 : c.kind === "unassigned" ? 1500 : 0;
  const ringing = c.kind !== "fail" && !endedAt && now - t0 < ringFor;
  const answered = c.kind !== "fail" && now - t0 >= ringFor;
  // L’annonce d’un numéro non attribué passe deux fois, puis le réseau coupe.
  const autoEnd = c.kind === "unassigned" ? t0 + ringFor + 9000 : null;
  const over = c.kind === "fail" || (endedAt !== null && now >= endedAt) || (autoEnd !== null && now >= autoEnd);
  useEffect(() => {
    if (!ringing) return;
    startDialTone();
    return () => stopDialTone();
  }, [ringing]);
  useEffect(() => {
    setHiss(answered && !over && c.kind === "hold" ? (speaker ? 0.045 : 0.022) : 0);
  }, [answered, over, speaker, c.kind]);
  useEffect(() => () => setHiss(0), []);
  // Appel impossible : tonalité « occupé » trois secondes, comme le réseau.
  useEffect(() => {
    if (c.kind !== "fail") return;
    const tone = playSfx("busy", { loop: true });
    const t = setTimeout(() => tone.stop(0.05), 3000);
    return () => {
      clearTimeout(t);
      tone.stop(0.05);
    };
  }, [c.kind]);
  useEffect(() => {
    if (!over || c.kind === "fail") return;
    playHangup();
    const i = setTimeout(onClose, 1800);
    return () => clearTimeout(i);
  }, [over, c.kind, onClose]);
  const secs = answered ? Math.floor((Math.min(now, endedAt ?? autoEnd ?? now) - t0 - ringFor) / 1000) : 0;
  const chrono = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  const status = c.kind === "fail" ? "Échec de l’appel" : over ? "Appel terminé" : ringing ? "appel…" : chrono;
  const title = c.name ?? c.number;
  return (
    <div className={`cs${over ? " ended" : ""}`} role="dialog" aria-label={`Appel : ${title}`} style={{ ["--cc" as string]: "#636366" }}>
      <StatusBar />
      <div className="cs-bar" />
      <div className="cs-head small">
        <h2 className="num">{title}</h2>
        {c.name && <span className="cs-sub num">{c.number}</span>}
        <span className="cs-sub">{status}</span>
      </div>
      <div className="cs-subs" aria-live="polite">
        {answered && c.line && <span className="cs-live">Sous-titres en direct</span>}
        {answered && c.line && <p className="cs-line them">{typo(c.line)}</p>}
      </div>
      {c.kind === "fail" ? (
        <div className="cs-ringbtns">
          <button className="cs-big" onClick={onClose}>
            <i className="gray"><XGlyph /></i>Annuler
          </button>
          <button className="cs-big" onClick={() => { setT0(Date.now()); setNow(Date.now()); hud({ icon: "phone", text: "Échec de l’appel" }); }}>
            <i className="g"><Ico name="phone" size={34} /></i>Rappeler
          </button>
        </div>
      ) : (
        <div className={`cs-grid${over ? " dim" : ""}`}>
          <GridBtn label="haut-parleur" on={speaker} onClick={() => setSpeaker((s) => !s)} icon={<SpeakerGlyph />} disabled={over} />
          <GridBtn label="FaceTemps" onClick={() => undefined} icon={<CamGlyph />} disabled />
          <GridBtn label="silence" on={muted} onClick={() => setMuted((m) => !m)} icon={<MuteGlyph />} disabled={over} />
          <GridBtn label="ajouter" onClick={() => undefined} icon={<AddGlyph />} disabled />
          <span className="cs-endcell">
            <button className="cs-end" onClick={() => (over ? onClose() : setEndedAt(Date.now()))} aria-label="Raccrocher"><Ico name="hangup" size={36} /></button>
            <small>fin</small>
          </span>
          <GridBtn label="clavier" onClick={() => undefined} icon={<GridGlyph />} disabled />
        </div>
      )}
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
    <div ref={track} className="cs-slide">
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
