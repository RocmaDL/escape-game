"use client";

import "./gmaille.css";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Attachment, DocItem, MailItem, StoryItem, VideoItem } from "@/shared/types";
import { useGame, useView } from "../game";
import { back, go } from "../router";
import { StatusBar } from "../ui/common";
import { dateKey, fmtDetail, fmtMail } from "@/shared/fiction-date";

// Gmaille (parodie de l’appli mail de Google) : recherche arrondie, catégories, gestes de balayage,
// bouton flottant « Nouveau message », pièces jointes en vignettes.

type Cat = "primary" | "promotions" | "social";
type Box = "inbox" | "promotions" | "social" | "starred" | "all" | "sent" | "drafts" | "trash";

const BOX_LABEL: Record<Box, string> = {
  inbox: "Principale",
  promotions: "Promotions",
  social: "Réseaux sociaux",
  starred: "Messages suivis",
  all: "Tous les messages",
  sent: "Envoyés",
  drafts: "Brouillons",
  trash: "Corbeille",
};

function catOf(m: MailItem): Cat {
  const a = `${m.fromAddr} ${m.from}`.toLowerCase();
  if (/facebouc|instagrim|linkedout|reseau|social/.test(a)) return "social";
  if (/no-?reply|ne-pas-repondre|newsletter|promo|offres|inside@|infos@|wizh|bonplan|club/.test(a)) return "promotions";
  return "primary";
}

const AV_COLORS = ["#e8710a", "#1e8e3e", "#d93025", "#9334e6", "#1a73e8", "#e52592", "#12b5cb", "#f29900", "#5f6368"];
function avColor(s: string) {
  let h = 3;
  for (const ch of s) h = (h * 33 + ch.charCodeAt(0)) % 9973;
  return AV_COLORS[h % AV_COLORS.length];
}
function initialOf(from: string) {
  return from.replace(/^(Maître|Me|Dr)\s+/, "").replace(/[^\p{L}]/gu, "").charAt(0).toUpperCase() || "?";
}

function slug(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’'«»]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 34);
}

interface Prefs {
  stars: Record<string, boolean>;
  archived: Record<string, boolean>;
  unread: Record<string, boolean>;
}

function usePrefs() {
  const { identity } = useGame();
  const key = `afw:gm:${identity.code}:${identity.playerId}`;
  const [p, setP] = useState<Prefs>(() => {
    try {
      return { stars: {}, archived: {}, unread: {}, ...JSON.parse(localStorage.getItem(key) ?? "{}") };
    } catch {
      return { stars: {}, archived: {}, unread: {} };
    }
  });
  const update = (fn: (p: Prefs) => Prefs) =>
    setP((cur) => {
      const next = fn(cur);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* rien */
      }
      return next;
    });
  return [p, update] as const;
}

let boxMemo: Box = "inbox";

interface Snack {
  id: number;
  text: string;
  undo?: () => void;
}

export function GmailleApp({ id }: { id?: string }) {
  const { state, seen, markSeen } = useGame();
  const [prefs, setPrefs] = usePrefs();
  const [box, setBoxState] = useState<Box>(boxMemo);
  const setBox = (b: Box) => {
    boxMemo = b;
    setBoxState(b);
  };
  const [drawer, setDrawer] = useState(false);
  const [q, setQ] = useState("");
  const [searching, setSearching] = useState(false);
  const [compose, setCompose] = useState<null | { to?: string; subject?: string; body?: string }>(null);
  const [snack, setSnack] = useState<Snack | null>(null);
  const [fabSmall, setFabSmall] = useState(false);
  const snackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showSnack = (text: string, undo?: () => void) => {
    if (snackTimer.current) clearTimeout(snackTimer.current);
    setSnack({ id: Date.now(), text, undo });
    snackTimer.current = setTimeout(() => setSnack(null), 4200);
  };
  const mails = Object.values(state.items)
    .filter((i): i is MailItem => i.kind === "mail")
    .sort((a, b) => mailKey(b) - mailKey(a) || b.t - a.t || (a.id < b.id ? 1 : -1));
  const isUnread = (m: MailItem) => (prefs.unread[m.id] ? true : !seen[`mail:${m.id}`]);

  if (id) {
    const m = mails.find((x) => x.id === id);
    return (
      <>
        <MailView
          m={m}
          starred={!!(m && prefs.stars[m.id])}
          onStar={() => m && setPrefs((p) => ({ ...p, stars: { ...p.stars, [m.id]: !p.stars[m.id] } }))}
          onArchive={() => {
            if (!m) return;
            setPrefs((p) => ({ ...p, archived: { ...p.archived, [m.id]: true } }));
            back("#/gmaille");
          }}
          onUnread={() => {
            if (!m) return;
            setPrefs((p) => ({ ...p, unread: { ...p.unread, [m.id]: true } }));
            back("#/gmaille");
          }}
          onReply={(kind) => m && setCompose(draftFor(m, kind))}
        />
        {compose && <Compose init={compose} onClose={() => setCompose(null)} onSnack={showSnack} />}
        {snack && <SnackBar s={snack} onClose={() => setSnack(null)} />}
      </>
    );
  }

  const needle = q.trim().toLowerCase();
  const inBox = (m: MailItem) => {
    if (needle) return `${m.from} ${m.subject} ${m.body.join(" ")}`.toLowerCase().includes(needle);
    if (box === "all") return true;
    if (box === "starred") return !!prefs.stars[m.id];
    if (box === "sent" || box === "drafts" || box === "trash") return false;
    if (prefs.archived[m.id]) return false;
    if (box === "inbox") return catOf(m) === "primary";
    return catOf(m) === box;
  };
  const shown = mails.filter(inBox);
  const catInfo = (c: Cat) => {
    const list = mails.filter((m) => catOf(m) === c && !prefs.archived[m.id]);
    const n = list.filter(isUnread).length;
    return { n, senders: [...new Set(list.map((m) => m.from))].slice(0, 3).join(", ") };
  };
  const promo = catInfo("promotions");
  const social = catInfo("social");
  const counts: Partial<Record<Box, number>> = {
    inbox: mails.filter((m) => catOf(m) === "primary" && !prefs.archived[m.id] && isUnread(m)).length,
    promotions: promo.n,
    social: social.n,
  };

  const archive = (m: MailItem) => {
    setPrefs((p) => ({ ...p, archived: { ...p.archived, [m.id]: true } }));
    showSnack("1 conversation archivée", () => setPrefs((p) => ({ ...p, archived: { ...p.archived, [m.id]: false } })));
  };
  const toggleRead = (m: MailItem) => {
    if (isUnread(m)) {
      markSeen(`mail:${m.id}`);
      setPrefs((p) => ({ ...p, unread: { ...p.unread, [m.id]: false } }));
      showSnack("Marquée comme lue");
    } else {
      setPrefs((p) => ({ ...p, unread: { ...p.unread, [m.id]: true } }));
      showSnack("Marquée comme non lue");
    }
  };
  const open = (m: MailItem) => {
    markSeen(`mail:${m.id}`);
    if (prefs.unread[m.id]) setPrefs((p) => ({ ...p, unread: { ...p.unread, [m.id]: false } }));
    go(`#/gmaille/${m.id}`);
  };

  return (
    <div className="screen gm">
      <StatusBar />
      <div className={`gm-searchbar${searching ? " on" : ""}`}>
        {searching ? (
          <button className="gm-ib" onClick={() => { setSearching(false); setQ(""); }} aria-label="Fermer la recherche"><ArrowL /></button>
        ) : (
          <button className="gm-ib" onClick={() => setDrawer(true)} aria-label="Menu"><MenuGlyph /></button>
        )}
        <input
          value={q}
          onFocus={() => setSearching(true)}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Rechercher dans les e-mails"
          aria-label="Rechercher dans les e-mails"
        />
        {!searching && <span className="gm-me" aria-label="Compte de Max">M</span>}
      </div>
      <div className="scroll" onScroll={(e) => setFabSmall((e.target as HTMLElement).scrollTop > 40)} style={{ paddingBottom: 120 }}>
        <p className="gm-label">{needle ? `Résultats pour « ${q.trim()} »` : BOX_LABEL[box]}</p>
        {!needle && box === "inbox" && (
          <>
            <button className="gm-cat" onClick={() => setBox("promotions")}>
              <span className="gm-catico promo" aria-hidden><TagGlyph /></span>
              <span className="grow"><b>Promotions</b><span>{promo.senders || "Aucune promotion"}</span></span>
              {promo.n > 0 && <span className="gm-pill green">{promo.n} nouveau{promo.n > 1 ? "x" : ""}</span>}
            </button>
            <button className="gm-cat" onClick={() => setBox("social")}>
              <span className="gm-catico social" aria-hidden><PeopleGlyph /></span>
              <span className="grow"><b>Réseaux sociaux</b><span>{social.senders || "Rien de neuf"}</span></span>
              {social.n > 0 && <span className="gm-pill blue">{social.n} nouveau{social.n > 1 ? "x" : ""}</span>}
            </button>
          </>
        )}
        {shown.map((m) => (
          <SwipeRow key={m.id} onArchive={() => archive(m)} onRead={() => toggleRead(m)} unread={isUnread(m)}>
            <MailRow m={m} unread={isUnread(m)} starred={!!prefs.stars[m.id]} onOpen={() => open(m)} onStar={() => setPrefs((p) => ({ ...p, stars: { ...p.stars, [m.id]: !p.stars[m.id] } }))} />
          </SwipeRow>
        ))}
        {box === "drafts" && !needle && (
          <button className="gm-row draft" onClick={() => setCompose(DRAFT_DEMISSION)}>
            <span className="gm-av" style={{ background: "#5f6368" }}>M</span>
            <span className="gm-mid">
              <span className="gm-top"><b className="gm-red">Brouillon</b><span className="gm-time">Mar.</span></span>
              <span className="gm-subj">{DRAFT_DEMISSION.subject}</span>
              <span className="gm-snip">{DRAFT_DEMISSION.body}</span>
            </span>
          </button>
        )}
        {!shown.length && box !== "drafts" && (
          <div className="gm-empty">
            <EmptyArt />
            <p>{needle ? "Aucun résultat. Même la police n’a rien trouvé, c’est dire." : box === "sent" ? "Rien n’est parti de cette cellule." : box === "trash" ? "La corbeille est vide. Synergex, elle, est pleine." : "Rien ici."}</p>
          </div>
        )}
      </div>
      <button className={`gm-fab${fabSmall ? " small" : ""}`} onClick={() => setCompose({})} aria-label="Nouveau message">
        <PenGlyph />
        <span>Nouveau message</span>
      </button>
      {drawer && (
        <Drawer
          box={box}
          counts={counts}
          onPick={(b) => {
            setBox(b);
            setDrawer(false);
          }}
          onClose={() => setDrawer(false)}
        />
      )}
      {compose && <Compose init={compose} onClose={() => setCompose(null)} onSnack={showSnack} />}
      {snack && <SnackBar s={snack} onClose={() => setSnack(null)} />}
    </div>
  );
}

// Dates de la fiction (shared/fiction-date.ts) : tri chronologique et libellés façon Gmail.
function mailKey(m: MailItem) {
  return dateKey(m.at);
}

/** « 7:02 » aujourd’hui, « 26 nov. » cette année, « 12/03/2025 » avant. */
function mailTime(at: string) {
  return fmtMail(at);
}

function SwipeRow({ children, onArchive, onRead, unread }: { children: ReactNode; onArchive: () => void; onRead: () => void; unread: boolean }) {
  const [dx, setDx] = useState(0);
  const start = useRef<{ x: number; y: number; locked: boolean | null } | null>(null);
  const moved = useRef(false);
  const W = 110;
  const end = () => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    if (dx > W) onArchive();
    else if (dx < -W) onRead();
    setDx(0);
  };
  return (
    <div
      className="gm-swipe"
      onPointerDown={(e) => {
        start.current = { x: e.clientX, y: e.clientY, locked: null };
        moved.current = false;
      }}
      onPointerMove={(e) => {
        const s = start.current;
        if (!s) return;
        const ddx = e.clientX - s.x;
        const ddy = e.clientY - s.y;
        if (s.locked === null && Math.hypot(ddx, ddy) > 8) s.locked = Math.abs(ddx) > Math.abs(ddy);
        if (s.locked) {
          moved.current = true;
          setDx(Math.max(-180, Math.min(180, ddx)));
        }
      }}
      onPointerUp={end}
      onPointerCancel={() => { start.current = null; setDx(0); }}
      onPointerLeave={end}
      onClickCapture={(e) => {
        if (moved.current) {
          e.stopPropagation();
          e.preventDefault();
          moved.current = false;
        }
      }}
    >
      <div className={`gm-under ${dx > 0 ? "arch" : "read"}${Math.abs(dx) > W ? " armed" : ""}`} aria-hidden>
        {dx > 0 ? <><ArchiveGlyph /><span>Archiver</span></> : <><span>{unread ? "Marquer comme lu" : "Marquer non lu"}</span><MailOpenGlyph /></>}
      </div>
      <div className="gm-over" style={{ transform: dx ? `translateX(${dx}px)` : undefined, transition: dx ? "none" : undefined }}>
        {children}
      </div>
    </div>
  );
}

function MailRow({ m, unread, starred, onOpen, onStar }: { m: MailItem; unread: boolean; starred: boolean; onOpen: () => void; onStar: () => void }) {
  const { state } = useGame();
  return (
    <div className={`gm-row${unread ? " unread" : ""}`}>
      <button className="gm-rowbtn" onClick={onOpen} aria-label={`${unread ? "Non lu, " : ""}${m.from} : ${m.subject}`}>
        <span className="gm-av" style={{ background: avColor(m.from) }} aria-hidden>{initialOf(m.from)}</span>
        <span className="gm-mid">
          <span className="gm-top"><b>{m.from}</b><span className="gm-time num">{mailTime(m.at)}</span></span>
          <span className="gm-subj">{m.subject}</span>
          <span className="gm-snip">{m.body.find((p) => !/^(Monsieur|Madame|Bonjour|Coucou)\b.{0,30},?$/.test(p)) ?? m.body[0]}</span>
          {m.att && m.att.length > 0 && (
            <span className="gm-chips">
              {m.att.slice(0, 2).map((a, i) => <AttChip key={i} a={a} state={state} />)}
              {m.att.length > 2 && <span className="gm-chip more">+{m.att.length - 2}</span>}
            </span>
          )}
        </span>
      </button>
      <button className={`gm-star${starred ? " on" : ""}`} onClick={onStar} aria-pressed={starred} aria-label={starred ? "Retirer le suivi" : "Suivre"}>
        <StarGlyph filled={starred} />
      </button>
    </div>
  );
}

function attMeta(a: Attachment, state: ReturnType<typeof useGame>["state"]): { name: string; kind: "pdf" | "img" | "vid" | "link" } {
  if (a.type === "doc") {
    const d = state.items[a.doc] as DocItem | undefined;
    return { name: `${slug(d?.title ?? "Document")}.pdf`, kind: "pdf" };
  }
  if (a.type === "image") return { name: `${slug(a.caption ?? (a.item ? (state.items[a.item] as { title?: string } | undefined)?.title ?? "IMG" : "IMG"))}.jpg`, kind: "img" };
  if (a.type === "video") return { name: `${slug((state.items[a.video] as VideoItem | undefined)?.title ?? "Video")}.mp4`, kind: "vid" };
  if (a.type === "story") return { name: `Capture_story_${(state.items[a.story] as StoryItem | undefined)?.account ?? ""}.png`, kind: "img" };
  return { name: "Lien", kind: "link" };
}

function AttChip({ a, state }: { a: Attachment; state: ReturnType<typeof useGame>["state"] }) {
  const meta = attMeta(a, state);
  return (
    <span className="gm-chip">
      <i className={`gm-ft ${meta.kind}`} aria-hidden>{meta.kind === "pdf" ? "PDF" : meta.kind === "img" ? "" : "▶"}</i>
      {meta.name}
    </span>
  );
}

function Drawer({ box, counts, onPick, onClose }: { box: Box; counts: Partial<Record<Box, number>>; onPick: (b: Box) => void; onClose: () => void }) {
  const items: [Box, string, ReactNode][] = [
    ["inbox", "Principale", <InboxGlyph key="i" />],
    ["promotions", "Promotions", <TagGlyph key="p" />],
    ["social", "Réseaux sociaux", <PeopleGlyph key="s" />],
    ["starred", "Messages suivis", <StarGlyph key="st" filled={false} />],
    ["all", "Tous les messages", <AllGlyph key="a" />],
    ["sent", "Envoyés", <SendGlyph key="se" />],
    ["drafts", "Brouillons", <DraftGlyph key="d" />],
    ["trash", "Corbeille", <TrashGlyph key="t" />],
  ];
  return (
    <div className="gm-veil" onClick={onClose}>
      <nav className="gm-drawer" aria-label="Libellés" onClick={(e) => e.stopPropagation()}>
        <p className="gm-brand">Gmaille</p>
        {items.map(([b, label, icon], i) => (
          <div key={b}>
            {(i === 3 || i === 5) && <hr />}
            <button className={`gm-dr${box === b ? " on" : ""}`} onClick={() => onPick(b)} aria-current={box === b}>
              <span className="gm-drico">{icon}</span>
              <span className="grow">{label}</span>
              {b === "drafts" ? <span className="gm-drn num">1</span> : counts[b] ? <span className="gm-drn num">{counts[b]}</span> : null}
            </button>
          </div>
        ))}
        <hr />
        <p className="gm-quota">Espace utilisé : 14,7 Go sur 15 Go. Principalement des photos de Biscotte.</p>
      </nav>
    </div>
  );
}

function MailView({ m, starred, onStar, onArchive, onUnread, onReply }: { m?: MailItem; starred: boolean; onStar: () => void; onArchive: () => void; onUnread: () => void; onReply: (k: "re" | "fw") => void }) {
  const { markSeen, toast } = useGame();
  const [details, setDetails] = useState(false);
  useView(m?.id);
  useEffect(() => {
    if (m) markSeen(`mail:${m.id}`);
  }, [m, markSeen]);
  return (
    <div className="screen gm">
      <StatusBar />
      <header className="gm-vbar">
        <button className="gm-ib" onClick={() => back("#/gmaille")} aria-label="Retour à la boîte de réception"><ArrowL /></button>
        <span className="grow" />
        <button className="gm-ib" onClick={onArchive} aria-label="Archiver"><ArchiveGlyph /></button>
        <button className="gm-ib" onClick={() => toast({ text: "Supprimer une pièce du dossier ? L’avocat ne le pardonnerait pas.", tone: "info" })} aria-label="Supprimer"><TrashGlyph /></button>
        <button className="gm-ib" onClick={onUnread} aria-label="Marquer comme non lu"><MailOpenGlyph /></button>
      </header>
      {!m ? (
        <p className="empty">Ce message n’existe pas.</p>
      ) : (
        <div className="scroll gm-read" style={{ paddingBottom: 40 }}>
          <div className="gm-vsubj">
            <h1>{m.subject} <span className="gm-lbl">{catOf(m) === "primary" ? "Boîte de réception" : catOf(m) === "social" ? "Réseaux sociaux" : "Promotions"}</span></h1>
            <button className={`gm-star big${starred ? " on" : ""}`} onClick={onStar} aria-pressed={starred} aria-label={starred ? "Retirer le suivi" : "Suivre"}><StarGlyph filled={starred} /></button>
          </div>
          <div className="gm-from">
            <span className="gm-av" style={{ background: avColor(m.from) }} aria-hidden>{initialOf(m.from)}</span>
            <div className="grow">
              <div className="gm-fromtop"><b>{m.from}</b><span className="gm-time num">{mailTime(m.at)}</span></div>
              <button className="gm-tome" onClick={() => setDetails((d) => !d)} aria-expanded={details}>à moi <Caret /></button>
            </div>
            <button className="gm-ib" onClick={() => onReply("re")} aria-label="Répondre"><ReplyGlyph /></button>
          </div>
          {details && (
            <dl className="gm-details">
              <dt>De</dt><dd>{m.from} • {m.fromAddr}</dd>
              <dt>À</dt><dd>max.duroc@gmaille.fr</dd>
              <dt>Date</dt><dd>{fmtDetail(m.at)}</dd>
              <dt>Sécurité</dt><dd>Chiffrement standard (TLS). En savoir plus</dd>
            </dl>
          )}
          <div className="gm-body">
            {m.body.map((p, i) => <p key={i}>{p}</p>)}
            {m.signature && <p className="gm-sig">{m.signature}</p>}
          </div>
          {m.att && m.att.length > 0 && (
            <div className="gm-atts">
              <p className="gm-attlabel">{m.att.length} pièce{m.att.length > 1 ? "s" : ""} jointe{m.att.length > 1 ? "s" : ""}</p>
              <div className="gm-attgrid">{m.att.map((a, i) => <AttCard key={i} a={a} />)}</div>
            </div>
          )}
          <div className="gm-replies">
            <button onClick={() => onReply("re")}><ReplyGlyph /> Répondre</button>
            <button onClick={() => onReply("fw")}><ForwardGlyph /> Transférer</button>
          </div>
        </div>
      )}
    </div>
  );
}

function AttCard({ a }: { a: Attachment }) {
  const { state, media } = useGame();
  const meta = attMeta(a, state);
  let thumb: ReactNode = null;
  let link = "";
  if (a.type === "doc") {
    const d = state.items[a.doc] as DocItem | undefined;
    if (!d) return null;
    link = `#/view/${d.id}`;
    thumb = (
      <span className={`gm-paper${d.face === "typewriter" ? " tw" : ""}`} aria-hidden>
        <b>{d.header}</b>
        <i>{d.title}</i>
        {[0, 1, 2, 3, 4, 5].map((k) => <s key={k} style={{ width: `${88 - ((k * 17) % 40)}%` }} />)}
        {d.stamp && <em>{d.stamp}</em>}
      </span>
    );
  } else if (a.type === "image") {
    link = `#/view/${a.item ?? `media:${a.media}`}`;
    thumb = <img src={media(a.media)} alt="" loading="lazy" />;
  } else if (a.type === "video") {
    const v = state.items[a.video] as VideoItem | undefined;
    if (!v) return null;
    link = `#/view/${v.id}`;
    thumb = <><img src={media(v.poster)} alt="" loading="lazy" /><span className="gm-playov" aria-hidden>▶</span></>;
  } else if (a.type === "story") {
    const s = state.items[a.story] as StoryItem | undefined;
    if (!s) return null;
    link = `#/instagrim/story/${s.id}`;
    thumb = <img src={media(s.frames[0].media)} alt="" loading="lazy" />;
  } else if (a.type === "article") {
    link = `#/navigateur/${a.article}`;
    thumb = <span className="gm-paper" aria-hidden><b>Lien</b></span>;
  }
  return (
    <button className="gm-attcard" onClick={() => go(link)} aria-label={`Ouvrir la pièce jointe ${meta.name}`}>
      <span className="gm-thumb">{thumb}</span>
      <span className="gm-attname">
        <i className={`gm-ft ${meta.kind}`} aria-hidden>{meta.kind === "pdf" ? "PDF" : meta.kind === "vid" ? "▶" : ""}</i>
        <span>{meta.name}</span>
      </span>
    </button>
  );
}

const DRAFT_DEMISSION = {
  to: "",
  subject: "Ma démission (version 14)",
  body: "Monsieur,\n\nJe vous écris pour vous annoncer que je",
};

function draftFor(m: MailItem, kind: "re" | "fw") {
  const quote = `\n\n— Le ${m.at ? fmtDetail(m.at) : "aujourd’hui"}, ${m.from} <${m.fromAddr}> a écrit :\n> ${m.body.slice(0, 2).join("\n> ")}`;
  if (kind === "re") {
    const lawyer = /lacombe/i.test(m.fromAddr);
    return {
      to: m.fromAddr,
      subject: `Re: ${m.subject}`,
      body: (lawyer ? "Maître,\n\nMerci. (Je vous réponds plutôt par SMS, c’est plus rapide.)" : "") + quote,
    };
  }
  return { to: "", subject: `Fwd: ${m.subject}`, body: `\n\n---------- Message transféré ----------${quote}` };
}

const SEND_FAILS = [
  "Échec de l’envoi : le Wi-Fi de la cellule est réservé au commandant Morel.",
  "Message placé dans la boîte d’envoi. Il partira quand vous serez libre. Ou jamais.",
  "Envoi impossible : pièce jointe trop lourde (votre conscience).",
];

function Compose({ init, onClose, onSnack }: { init: { to?: string; subject?: string; body?: string }; onClose: () => void; onSnack: (t: string) => void }) {
  const [to, setTo] = useState(init.to ?? "");
  const [subject, setSubject] = useState(init.subject ?? "");
  const [body, setBody] = useState(init.body ?? "");
  const [shake, setShake] = useState(false);
  const tries = useRef(0);
  const send = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
    onSnack(SEND_FAILS[tries.current++ % SEND_FAILS.length]);
  };
  return (
    <div className="gm-compose" role="dialog" aria-label="Nouveau message">
      <StatusBar />
      <header className="gm-vbar">
        <button className="gm-ib" onClick={() => { onClose(); onSnack("Brouillon enregistré"); }} aria-label="Fermer et garder le brouillon"><ArrowL /></button>
        <span className="grow" />
        <button className="gm-ib" onClick={() => onSnack("Pièce jointe : la galerie de Max ne sortira pas d’ici.")} aria-label="Joindre un fichier"><ClipGlyph /></button>
        <button className={`gm-ib send${shake ? " shake" : ""}`} onClick={send} aria-label="Envoyer"><SendGlyph /></button>
      </header>
      <div className="scroll">
        <label className="gm-field"><span>De</span><input value="max.duroc@gmaille.fr" readOnly aria-label="De" /></label>
        <label className="gm-field"><span>À</span><input value={to} onChange={(e) => setTo(e.target.value)} aria-label="À" autoComplete="off" /></label>
        <label className="gm-field"><input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Objet" aria-label="Objet" /></label>
        <textarea className="gm-text" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Rédiger un e-mail" aria-label="Message" />
      </div>
    </div>
  );
}

function SnackBar({ s, onClose }: { s: Snack; onClose: () => void }) {
  return (
    <div className="gm-snack" role="status" key={s.id}>
      <span>{s.text}</span>
      {s.undo && <button onClick={() => { s.undo?.(); onClose(); }}>Annuler</button>}
    </div>
  );
}

// ——— pictos (dessinés pour l’occasion)
const P = { width: 24, height: 24, viewBox: "0 0 24 24", "aria-hidden": true } as const;
function MenuGlyph() { return <svg {...P}><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>; }
function ArrowL() { return <svg {...P}><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>; }
function StarGlyph({ filled }: { filled: boolean }) { return <svg {...P}><path d="M12 3.5l2.6 5.5 6 .6-4.5 4.1 1.3 5.9L12 16.6l-5.4 3 1.3-5.9L3.4 9.6l6-.6z" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>; }
function ArchiveGlyph() { return <svg {...P}><rect x="3.5" y="4" width="17" height="4.5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M5 8.5v10a1.5 1.5 0 001.5 1.5h11a1.5 1.5 0 001.5-1.5v-10M12 11v5M9.5 13.5L12 16l2.5-2.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>; }
function TrashGlyph() { return <svg {...P}><path d="M4.5 6.5h15M9.5 6.5V4.5h5v2M6.5 6.5l1 13h9l1-13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>; }
function MailOpenGlyph() { return <svg {...P}><rect x="3" y="5.5" width="18" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M3.5 7l8.5 6 8.5-6" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="19" cy="5.5" r="3" fill="currentColor" /></svg>; }
function ReplyGlyph() { return <svg {...P}><path d="M10 8L5 12.5 10 17M5.5 12.5H14a5 5 0 015 5v1" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>; }
function ForwardGlyph() { return <svg {...P}><path d="M14 8l5 4.5-5 4.5M18.5 12.5H10a5 5 0 00-5 5v1" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>; }
function PenGlyph() { return <svg {...P}><path d="M4 20l1-4.5L15.5 5a2 2 0 012.8 0l.7.7a2 2 0 010 2.8L8.5 19z" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" /><path d="M13.5 7l3.5 3.5" stroke="currentColor" strokeWidth="1.9" /></svg>; }
function TagGlyph() { return <svg {...P}><path d="M3.5 12.5V4.5h8l9 9-8 8z" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" /><circle cx="8" cy="9" r="1.6" fill="currentColor" /></svg>; }
function PeopleGlyph() { return <svg {...P}><circle cx="9" cy="8.5" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M3 19c.5-3.2 3-5 6-5s5.5 1.8 6 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><circle cx="17" cy="9" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M17 14c2.3.2 3.7 1.7 4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>; }
function InboxGlyph() { return <svg {...P}><path d="M4 13l2.5-8h11L20 13v5.5a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 18.5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M4 13h4.5a3.5 3.5 0 007 0H20" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>; }
function AllGlyph() { return <svg {...P}><rect x="4" y="6" width="16" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M7 3.5h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>; }
function SendGlyph() { return <svg {...P}><path d="M4 12l16-8-6 16-2.5-6.5z" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" /></svg>; }
function DraftGlyph() { return <svg {...P}><path d="M6 3.5h8l4 4V20.5H6z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M9 13h6M9 16.5h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>; }
function ClipGlyph() { return <svg {...P}><path d="M16.5 7l-7.8 7.8a2 2 0 102.8 2.8l8-8a4 4 0 10-5.7-5.6L5.5 12.3a6 6 0 008.5 8.5L20 15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>; }
function Caret() { return <svg width="10" height="10" viewBox="0 0 24 24" aria-hidden><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="3" /></svg>; }
function EmptyArt() { return <svg width="110" height="90" viewBox="0 0 110 90" aria-hidden><rect x="15" y="20" width="80" height="55" rx="8" fill="none" stroke="#5f6368" strokeWidth="3" /><path d="M17 24l38 28 38-28" fill="none" stroke="#5f6368" strokeWidth="3" /><circle cx="88" cy="20" r="10" fill="#1a73e8" /><path d="M84 20l3 3 5-6" fill="none" stroke="#fff" strokeWidth="2.5" /></svg>; }
