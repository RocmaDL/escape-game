"use client";

import "./gmaille.css";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Attachment, DocItem, MailBlock, MailItem, StoryItem, VideoItem } from "@/shared/types";
import { useGame, useView } from "../game";
import { back, go } from "../router";
import { actionSheet, sysAlert } from "../ui/alert";
import { StatusBar } from "../ui/common";
import { typo } from "../ui/typo";
import { dateKey, fmtDetail, fmtMail } from "@/shared/fiction-date";

// Gmaille (parodie de l’appli mail de Google) : recherche arrondie, catégories, gestes de balayage,
// bouton flottant « Nouveau message », pièces jointes en vignettes. Boîtes (Envoyés, Brouillons,
// Corbeille, Spam), lu ou non lu et mise en page HTML viennent du serveur (MailItem).

type Cat = "primary" | "promotions" | "social";
type Box = "inbox" | "promotions" | "social" | "starred" | "all" | "sent" | "drafts" | "spam" | "trash";

const BOX_LABEL: Record<Box, string> = {
  inbox: "Principale",
  promotions: "Promotions",
  social: "Réseaux sociaux",
  starred: "Messages suivis",
  all: "Tous les messages",
  sent: "Envoyés",
  drafts: "Brouillons",
  spam: "Spam",
  trash: "Corbeille",
};

const ME = "max.duroc@gmaille.fr";

function catOf(m: MailItem): Cat {
  if (m.labels?.includes("promotions")) return "promotions";
  if (m.labels?.includes("social")) return "social";
  const a = `${m.fromAddr} ${m.from}`.toLowerCase();
  if (/facebouc|instagrim|linkedout|reseau|social/.test(a)) return "social";
  if (/no-?reply|ne-pas-repondre|newsletter|promo|offres|inside@|infos@|wizh|bonplan|club/.test(a)) return "promotions";
  return "primary";
}

/** Boîte d’un mail : « inbox » par défaut ; un mail mis à la corbeille par le joueur y passe. */
function boxOf(m: MailItem, trashed: Record<string, boolean>): NonNullable<MailItem["box"]> {
  if (trashed[m.id]) return "trash";
  return m.box ?? "inbox";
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

/** Aperçu d’une ligne : on saute les formules d’appel courtes (« Maxime, », « Bonjour, »), P2-6. */
function snippet(m: MailItem) {
  return m.body.find((p) => !(p.length < 25 && /,\s*$/.test(p)) && !/^(Monsieur|Madame|Bonjour|Coucou)\b.{0,30},?$/.test(p)) ?? m.body[0] ?? "";
}

/** Expéditeurs d’un fil façon Gmail : « moi, Support IT 2 ». */
function senders(m: MailItem) {
  const all = [...(m.thread ?? []), { from: m.from, fromAddr: m.fromAddr }];
  const names = [...new Set(all.map((x) => (x.fromAddr === ME ? "moi" : x.from.split(/\s+[–-]\s+|\s+\(/)[0])))];
  return { label: names.join(", "), n: all.length };
}

interface Prefs {
  stars: Record<string, boolean>;
  archived: Record<string, boolean>;
  unread: Record<string, boolean>;
  trashed: Record<string, boolean>;
}

function usePrefs() {
  const { identity } = useGame();
  const key = `afw:gm:${identity.code}:${identity.playerId}`;
  const [p, setP] = useState<Prefs>(() => {
    try {
      return { stars: {}, archived: {}, unread: {}, trashed: {}, ...JSON.parse(localStorage.getItem(key) ?? "{}") };
    } catch {
      return { stars: {}, archived: {}, unread: {}, trashed: {} };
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

type Draft = { to?: string; subject?: string; body?: string };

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
  const [compose, setCompose] = useState<null | Draft>(null);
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
  // Lu au déverrouillage (`read`) ou ouvert depuis ; « Marquer non lu » l’emporte.
  const isUnread = (m: MailItem) => (prefs.unread[m.id] ? true : !m.read && !seen[`mail:${m.id}`] && boxOf(m, prefs.trashed) === "inbox");
  const trash = (m: MailItem) => {
    setPrefs((p) => ({ ...p, trashed: { ...p.trashed, [m.id]: true } }));
    showSnack("Conversation placée dans la corbeille", () => setPrefs((p) => ({ ...p, trashed: { ...p.trashed, [m.id]: false } })));
  };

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
          onTrash={() => {
            if (!m) return;
            trash(m);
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
    const b = boxOf(m, prefs.trashed);
    if (needle) return b !== "spam" && b !== "trash" && `${m.from} ${m.subject} ${m.body.join(" ")} ${m.to ?? ""}`.toLowerCase().includes(needle);
    if (box === "sent" || box === "drafts" || box === "spam" || box === "trash") return b === box;
    if (b === "spam" || b === "trash" || b === "drafts") return false;
    if (box === "all") return true;
    if (box === "starred") return !!prefs.stars[m.id];
    if (b === "sent") return false;
    if (prefs.archived[m.id]) return false;
    if (box === "inbox") return catOf(m) === "primary";
    return catOf(m) === box;
  };
  const shown = mails.filter(inBox);
  const inboxMail = (m: MailItem) => boxOf(m, prefs.trashed) === "inbox" && !prefs.archived[m.id];
  const catInfo = (c: Cat) => {
    const list = mails.filter((m) => inboxMail(m) && catOf(m) === c);
    const n = list.filter(isUnread).length;
    return { n, senders: [...new Set(list.map((m) => m.from))].slice(0, 3).join(", ") };
  };
  const promo = catInfo("promotions");
  const social = catInfo("social");
  const counts: Partial<Record<Box, number>> = {
    inbox: mails.filter((m) => inboxMail(m) && catOf(m) === "primary" && isUnread(m)).length,
    promotions: promo.n,
    social: social.n,
    drafts: mails.filter((m) => boxOf(m, prefs.trashed) === "drafts").length,
    spam: mails.filter((m) => boxOf(m, prefs.trashed) === "spam").length,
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
    if (boxOf(m, prefs.trashed) === "drafts") {
      setCompose({ to: m.to ?? "", subject: m.subject, body: m.body.join("\n\n") });
      return;
    }
    markSeen(`mail:${m.id}`);
    if (prefs.unread[m.id]) setPrefs((p) => ({ ...p, unread: { ...p.unread, [m.id]: false } }));
    go(`#/gmaille/${m.id}`);
  };
  const emptyText = needle ? "Aucun résultat." : box === "trash" ? "Aucun message dans la corbeille." : box === "spam" ? "Aucun spam. Bravo !" : "Aucun message.";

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
        {!needle && box === "trash" && shown.length > 0 && <p className="gm-boxnote">Les messages placés dans la corbeille depuis plus de 30 jours sont supprimés automatiquement.</p>}
        {!needle && box === "spam" && shown.length > 0 && <p className="gm-boxnote">Les messages placés dans le dossier Spam depuis plus de 30 jours sont supprimés automatiquement.</p>}
        {!needle && box === "inbox" && (
          <>
            <button className="gm-cat" onClick={() => setBox("promotions")}>
              <span className="gm-catico promo" aria-hidden><TagGlyph /></span>
              <span className="grow"><b>Promotions</b><span>{promo.senders || "Aucune promotion"}</span></span>
              {promo.n > 0 && <span className="gm-pill green">{promo.n} nouveau{promo.n > 1 ? "x" : ""}</span>}
            </button>
            <button className="gm-cat" onClick={() => setBox("social")}>
              <span className="gm-catico social" aria-hidden><PeopleGlyph /></span>
              <span className="grow"><b>Réseaux sociaux</b><span>{social.senders || "Aucun message"}</span></span>
              {social.n > 0 && <span className="gm-pill blue">{social.n} nouveau{social.n > 1 ? "x" : ""}</span>}
            </button>
          </>
        )}
        {shown.map((m) => (
          <SwipeRow key={m.id} onArchive={() => archive(m)} onRead={() => toggleRead(m)} unread={isUnread(m)}>
            <MailRow m={m} box={boxOf(m, prefs.trashed)} unread={isUnread(m)} starred={!!prefs.stars[m.id]} onOpen={() => open(m)} onStar={() => setPrefs((p) => ({ ...p, stars: { ...p.stars, [m.id]: !p.stars[m.id] } }))} />
          </SwipeRow>
        ))}
        {!shown.length && (
          <div className="gm-empty">
            <EmptyArt />
            <p>{emptyText}</p>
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

function MailRow({ m, box, unread, starred, onOpen, onStar }: { m: MailItem; box: NonNullable<MailItem["box"]>; unread: boolean; starred: boolean; onOpen: () => void; onStar: () => void }) {
  const { state } = useGame();
  const s = senders(m);
  const draft = box === "drafts";
  const name = box === "sent" ? `À : ${m.to || "(aucun destinataire)"}` : draft ? "Brouillon" : s.n > 1 ? s.label : m.from;
  const avName = box === "sent" || draft ? "Max Duroc" : m.from;
  return (
    <div className={`gm-row${unread ? " unread" : ""}`}>
      <button className="gm-rowbtn" onClick={onOpen} aria-label={`${unread ? "Non lu, " : ""}${name} : ${m.subject}`}>
        <span className="gm-av" style={{ background: m.brand?.color ?? avColor(avName) }} aria-hidden>{initialOf(avName)}</span>
        <span className="gm-mid">
          <span className="gm-top">
            <b className={draft ? "gm-red" : undefined}>{name}</b>
            {s.n > 1 && !draft && <span className="gm-n num">{s.n}</span>}
            <span className="gm-time num">{mailTime(m.at)}</span>
          </span>
          <span className="gm-subj">{m.subject}</span>
          <span className="gm-snip">{snippet(m)}</span>
          {((m.att?.length ?? 0) > 0 || (m.files?.length ?? 0) > 0) && (
            <span className="gm-chips">
              {(m.att ?? []).slice(0, 2).map((a, i) => <AttChip key={i} a={a} state={state} />)}
              {(m.files ?? []).slice(0, 2).map((f) => <span key={f.name} className="gm-chip"><i className={`gm-ft ${f.name.endsWith(".pdf") ? "pdf" : "img"}`} aria-hidden>{f.name.endsWith(".pdf") ? "PDF" : ""}</i>{f.name}</span>)}
              {(m.att?.length ?? 0) > 2 && <span className="gm-chip more">+{(m.att?.length ?? 0) - 2}</span>}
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
    ["spam", "Spam", <SpamGlyph key="sp" />],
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
              {counts[b] ? <span className="gm-drn num">{counts[b]}</span> : null}
            </button>
          </div>
        ))}
        <hr />
        <div className="gm-quotabar" aria-hidden><i style={{ width: "99%" }} /></div>
        <p className="gm-quota">14,9 Go utilisés sur 15 Go</p>
      </nav>
    </div>
  );
}

function MailView({ m, starred, onStar, onArchive, onTrash, onUnread, onReply }: { m?: MailItem; starred: boolean; onStar: () => void; onArchive: () => void; onTrash: () => void; onUnread: () => void; onReply: (k: "re" | "fw") => void }) {
  const { markSeen } = useGame();
  const [details, setDetails] = useState(false);
  const [openOld, setOpenOld] = useState<Record<number, boolean>>({});
  const [showOld, setShowOld] = useState(false);
  useView(m?.id);
  useEffect(() => {
    if (m) markSeen(`mail:${m.id}`);
  }, [m, markSeen]);
  const sent = m?.box === "sent" || m?.fromAddr === ME;
  const lbl = !m ? "" : m.box === "sent" ? "Envoyés" : m.box === "spam" ? "Spam" : m.box === "trash" ? "Corbeille" : catOf(m) === "primary" ? "Boîte de réception" : catOf(m) === "social" ? "Réseaux sociaux" : "Promotions";
  const old = m?.thread ?? [];
  return (
    <div className="screen gm">
      <StatusBar />
      <header className="gm-vbar">
        <button className="gm-ib" onClick={() => back("#/gmaille")} aria-label="Retour à la boîte de réception"><ArrowL /></button>
        <span className="grow" />
        <button className="gm-ib" onClick={onArchive} aria-label="Archiver"><ArchiveGlyph /></button>
        <button className="gm-ib" onClick={onTrash} aria-label="Supprimer"><TrashGlyph /></button>
        <button className="gm-ib" onClick={onUnread} aria-label="Marquer comme non lu"><MailOpenGlyph /></button>
      </header>
      {!m ? (
        <p className="empty">Ce message n’existe pas.</p>
      ) : (
        <div className="scroll gm-read" style={{ paddingBottom: 40 }}>
          <div className="gm-vsubj">
            <h1>{typo(m.subject)} <span className="gm-lbl">{lbl}</span></h1>
            <button className={`gm-star big${starred ? " on" : ""}`} onClick={onStar} aria-pressed={starred} aria-label={starred ? "Retirer le suivi" : "Suivre"}><StarGlyph filled={starred} /></button>
          </div>
          {m.box === "spam" && <p className="gm-warn">Pourquoi ce message est-il dans le spam ? Il ressemble à des messages qui ont été identifiés comme spam par le passé.</p>}
          {old.length > 0 && (
            <div className="gm-thread">
              {!showOld && old.length > 1 ? (
                <button className="gm-oldn" onClick={() => setShowOld(true)}><span className="num">{old.length}</span> messages plus anciens</button>
              ) : (
                old.map((o, i) => (
                  <button key={i} className={`gm-old${openOld[i] ? " open" : ""}`} onClick={() => setOpenOld((s) => ({ ...s, [i]: !s[i] }))} aria-expanded={!!openOld[i]}>
                    <span className="gm-av sm" style={{ background: avColor(o.from) }} aria-hidden>{initialOf(o.from)}</span>
                    <span className="grow">
                      <span className="gm-fromtop"><b>{o.fromAddr === ME ? "moi" : o.from}</b><span className="gm-time num">{mailTime(o.at)}</span></span>
                      {openOld[i] ? o.body.map((p, k) => <span key={k} className="gm-oldp">{typo(p)}</span>) : <span className="gm-snip">{o.body[0]}</span>}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
          <div className="gm-from">
            <span className="gm-av" style={{ background: m.brand?.color ?? avColor(m.from) }} aria-hidden>{initialOf(m.from)}</span>
            <div className="grow">
              <div className="gm-fromtop"><b>{sent ? "moi" : m.from}</b><span className="gm-time num">{mailTime(m.at)}</span></div>
              <button className="gm-tome" onClick={() => setDetails((d) => !d)} aria-expanded={details}>{sent ? `à ${m.to || "(aucun destinataire)"}` : m.cc ? "à moi et 1 autre" : "à moi"} <Caret /></button>
            </div>
            <button className="gm-ib" onClick={() => onReply("re")} aria-label="Répondre"><ReplyGlyph /></button>
          </div>
          {details && (
            <dl className="gm-details">
              <dt>De</dt><dd>{m.from} • {m.fromAddr}</dd>
              <dt>À</dt><dd>{sent ? m.to || "—" : m.to ?? ME}</dd>
              {m.cc && <><dt>Cc</dt><dd>{m.cc}</dd></>}
              <dt>Date</dt><dd>{fmtDetail(m.at)}</dd>
              <dt>Sécurité</dt><dd>Chiffrement standard (TLS)</dd>
            </dl>
          )}
          {m.blocks?.length ? (
            <MailHtml m={m} />
          ) : (
            <div className="gm-body">
              {m.body.map((p, i) => <p key={i}>{typo(p)}</p>)}
              {m.signature && <p className="gm-sig">{typo(m.signature)}</p>}
            </div>
          )}
          {((m.att?.length ?? 0) > 0 || (m.files?.length ?? 0) > 0) && (
            <div className="gm-atts">
              <p className="gm-attlabel">{(m.att?.length ?? 0) + (m.files?.length ?? 0)} pièce{(m.att?.length ?? 0) + (m.files?.length ?? 0) > 1 ? "s" : ""} jointe{(m.att?.length ?? 0) + (m.files?.length ?? 0) > 1 ? "s" : ""}</p>
              <div className="gm-attgrid">
                {(m.att ?? []).map((a, i) => <AttCard key={i} a={a} />)}
                {(m.files ?? []).map((f) => <FileCard key={f.name} f={f} />)}
              </div>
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

/** Lien d’un mail HTML : un vrai téléphone ouvrirait le navigateur, qui ne charge rien. */
const deadLink = () => void sysAlert({ title: "Impossible d’ouvrir la page", message: "La connexion au serveur a échoué. Réessayez plus tard." });

function HeroImg({ media }: { media: string }) {
  const { media: url } = useGame();
  const [broken, setBroken] = useState(false);
  if (broken) return null;
  return <img src={url(media)} alt="" loading="lazy" onError={() => setBroken(true)} />;
}

/** Mail mis en page (newsletter, reçu, invitation, notification) : carte claire, comme un vrai mail HTML. */
function MailHtml({ m }: { m: MailItem }) {
  const b = m.brand;
  return (
    <div className={`gm-html ${m.layout ?? "plain"}`}>
      {b && (
        <div className="gm-hbrand" style={{ background: b.color, color: b.fg ?? "#fff" }}>
          <span>{b.mark ?? b.name}</span>
        </div>
      )}
      <div className="gm-hbody">
        {(m.blocks ?? []).map((k, i) => <Block key={i} k={k} brand={b?.color} />)}
        {m.signature && <p className="gm-hsmall">{typo(m.signature)}</p>}
      </div>
    </div>
  );
}

function Block({ k, brand }: { k: MailBlock; brand?: string }) {
  switch (k.k) {
    case "hero": {
      const st: CSSProperties = { background: k.bg ?? brand ?? "#1a73e8", color: k.fg ?? "#fff" };
      return (
        <div className="gm-hhero" style={st}>
          {k.media && <HeroImg media={k.media} />}
          {k.emoji && <span className="gm-hemoji" aria-hidden>{k.emoji}</span>}
          <h2>{typo(k.title)}</h2>
          {k.sub && <p>{typo(k.sub)}</p>}
        </div>
      );
    }
    case "h":
      return <h3 className="gm-hh">{typo(k.text)}</h3>;
    case "p":
      return <p className="gm-hp">{typo(k.text)}</p>;
    case "small":
      return <p className="gm-hsmall">{typo(k.text)}</p>;
    case "btn":
      return <button className="gm-hbtn" style={{ background: k.color ?? brand ?? "#1a73e8" }} onClick={deadLink}>{k.label}</button>;
    case "kv":
      return (
        <table className="gm-hkv">
          <tbody>
            {k.rows.map(([a, v]) => (
              <tr key={a}><th scope="row">{a}</th><td>{typo(v)}</td></tr>
            ))}
          </tbody>
        </table>
      );
    case "items":
      return (
        <div className="gm-hitems">
          {k.items.map((it) => (
            <div key={it.name} className="gm-hitem">
              {it.emoji && <span className="gm-hitemico" aria-hidden>{it.emoji}</span>}
              <span className="grow"><b>{typo(it.name)}</b>{it.detail && <small>{typo(it.detail)}</small>}</span>
              <span className="num">{it.price}</span>
            </div>
          ))}
          {k.total && <div className="gm-htotal"><span>{k.total[0]}</span><b className="num">{k.total[1]}</b></div>}
        </div>
      );
    case "event": {
      const day = /(\d{1,2})/.exec(k.date)?.[1] ?? "";
      const month = /(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)/i.exec(k.date)?.[1] ?? "";
      return (
        <div className="gm-hevent">
          <div className="gm-hcal" aria-hidden><small>{`${month.slice(0, 3).toUpperCase()}.`}</small><b>{day}</b></div>
          <div className="grow">
            <b>{typo(k.title)}</b>
            <span>{k.date}{k.time ? ` · ${k.time}` : ""}</span>
            {k.place && <span>{typo(k.place)}</span>}
            <span className="gm-hrsvp" role="group" aria-label="Participer ?">
              {(["oui", "peut-être", "non"] as const).map((r) => (
                <span key={r} className={k.rsvp === r ? "on" : ""}>{r === "oui" ? "Oui" : r === "non" ? "Non" : "Peut-être"}</span>
              ))}
            </span>
          </div>
        </div>
      );
    }
    case "card":
      return (
        <div className="gm-hcard">
          <span className="gm-hcardav" style={{ background: k.color }} aria-hidden>{k.initials}</span>
          <span className="grow"><b>{typo(k.title)}</b><span>{typo(k.text)}</span></span>
          {k.media && <HeroImg media={k.media} />}
        </div>
      );
    case "code":
      return <p className="gm-hcode">{k.text}</p>;
    case "quote":
      return (
        <blockquote className="gm-hquote">
          {typo(k.text)}
          {k.from && <cite>{k.from}</cite>}
        </blockquote>
      );
    case "list":
      return <ul className="gm-hlist">{k.items.map((x) => <li key={x}>{typo(x)}</li>)}</ul>;
    case "hr":
      return <hr className="gm-hhr" />;
    default:
      return null;
  }
}

function FileCard({ f }: { f: { name: string; size: string } }) {
  const pdf = f.name.toLowerCase().endsWith(".pdf");
  return (
    <button
      className="gm-attcard"
      onClick={() => void sysAlert({ title: "Téléchargement impossible", message: "L’espace de stockage du jPhone est saturé. Libérez de l’espace pour ouvrir cette pièce jointe." })}
      aria-label={`Pièce jointe ${f.name}, ${f.size}`}
    >
      <span className="gm-thumb">
        {pdf ? <span className="gm-paper" aria-hidden>{[0, 1, 2, 3, 4, 5].map((k) => <s key={k} style={{ width: `${88 - ((k * 17) % 40)}%` }} />)}</span> : <span className="gm-fileico" aria-hidden>🖼️</span>}
      </span>
      <span className="gm-attname">
        <i className={`gm-ft ${pdf ? "pdf" : "img"}`} aria-hidden>{pdf ? "PDF" : ""}</i>
        <span>{f.name}</span>
        <small className="num">{f.size}</small>
      </span>
    </button>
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

function draftFor(m: MailItem, kind: "re" | "fw") {
  const quote = `\n\n— Le ${m.at ? fmtDetail(m.at) : "aujourd’hui"}, ${m.from} <${m.fromAddr}> a écrit :\n> ${m.body.slice(0, 2).join("\n> ")}`;
  if (kind === "re") {
    const lawyer = /lacombe/i.test(m.fromAddr);
    return {
      to: m.fromAddr,
      subject: `Re: ${m.subject}`,
      body: (lawyer ? "Maître,\n\nMerci. Je vous réponds plutôt par SMS, c’est plus rapide." : "") + quote,
    };
  }
  return { to: "", subject: `Fwd: ${m.subject}`, body: `\n\n---------- Message transféré ----------${quote}` };
}

function Compose({ init, onClose, onSnack }: { init: Draft; onClose: () => void; onSnack: (t: string) => void }) {
  const [to, setTo] = useState(init.to ?? "");
  const [subject, setSubject] = useState(init.subject ?? "");
  const [body, setBody] = useState(init.body ?? "");
  const [shake, setShake] = useState(false);
  // L’espace de stockage du compte est presque plein (14,9 Go sur 15) : Gmaille refuse l’envoi.
  const send = () => {
    if (!to.trim()) {
      void sysAlert({ title: "Ajoutez au moins un destinataire" });
      return;
    }
    setShake(true);
    setTimeout(() => setShake(false), 500);
    void sysAlert({
      title: "Échec de l’envoi",
      message: "Votre espace de stockage est saturé : vous ne pouvez plus envoyer d’e-mails. Libérez de l’espace ou passez à une offre supérieure.",
    });
  };
  const attach = async () => {
    const r = await actionSheet({ actions: [{ id: "photo", label: "Photos" }, { id: "files", label: "Fichiers" }, { id: "drive", label: "Insérer depuis Drive" }] });
    if (r) void sysAlert({ title: "Pièce jointe impossible", message: "L’espace de stockage du jPhone est saturé." });
  };
  return (
    <div className="gm-compose" role="dialog" aria-label="Nouveau message">
      <StatusBar />
      <header className="gm-vbar">
        <button className="gm-ib" onClick={() => { onClose(); onSnack("Brouillon enregistré"); }} aria-label="Fermer et garder le brouillon"><ArrowL /></button>
        <span className="grow" />
        <button className="gm-ib" onClick={() => void attach()} aria-label="Joindre un fichier"><ClipGlyph /></button>
        <button className={`gm-ib send${shake ? " shake" : ""}`} onClick={send} aria-label="Envoyer"><SendGlyph /></button>
      </header>
      <div className="scroll">
        <label className="gm-field"><span>De</span><input value={ME} readOnly aria-label="De" /></label>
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
function SpamGlyph() { return <svg {...P}><path d="M8.2 3.5h7.6l5.2 5.2v7.6l-5.2 5.2H8.2L3 16.3V8.7z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M12 7.5v5.5M12 16v.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>; }
function ClipGlyph() { return <svg {...P}><path d="M16.5 7l-7.8 7.8a2 2 0 102.8 2.8l8-8a4 4 0 10-5.7-5.6L5.5 12.3a6 6 0 008.5 8.5L20 15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>; }
function Caret() { return <svg width="10" height="10" viewBox="0 0 24 24" aria-hidden><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="3" /></svg>; }
function EmptyArt() { return <svg width="110" height="90" viewBox="0 0 110 90" aria-hidden><rect x="15" y="20" width="80" height="55" rx="8" fill="none" stroke="#5f6368" strokeWidth="3" /><path d="M17 24l38 28 38-28" fill="none" stroke="#5f6368" strokeWidth="3" /><circle cx="88" cy="20" r="10" fill="#1a73e8" /><path d="M84 20l3 3 5-6" fill="none" stroke="#fff" strokeWidth="2.5" /></svg>; }
