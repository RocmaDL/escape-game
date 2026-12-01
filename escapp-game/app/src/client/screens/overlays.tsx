"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChatMsg, FictionNotif, JournalEntry, MsgItem } from "@/shared/types";
import { playerById, useGame } from "../game";
import { go } from "../router";
import { playPing, stopMusic, vibrate } from "../sound";
import { Avatar, PlayerStack, rel, StatusBar } from "../ui/common";
import { AppIcon, Ico } from "../ui/icons";
import { useSys } from "../ui/ios";

// ————————————————————————————————— Pastille et feuille « Équipe »

export function TeamPill({ onOpen }: { low?: boolean; top?: boolean; onOpen: () => void }) {
  const { state, seen } = useGame();
  const unread = state.chat.filter((m) => m.by !== state.you.id && m.t > (seen.chat ?? 0)).length + state.journal.filter((j) => j.by !== state.you.id && j.t > (seen.journal ?? 0) && j.kind !== "chat").length;
  // Couche « Application » (hors fiction) : rangée de la barre d’accueil, à gauche, jamais sur un contenu.
  return (
    <button className="teamx" onClick={onOpen} aria-label={`Équipe : journal et messages du groupe${unread ? `, ${unread} nouveautés` : ""}`}>
      <span className="pill">
        <PlayerStack players={state.players} />
        {unread > 0 && <span className="app-badge">{unread > 99 ? "99+" : unread}</span>}
      </span>
    </button>
  );
}

type Row = { kind: "j"; e: JournalEntry } | { kind: "c"; m: ChatMsg };

export function TeamSheet({ initialTab, onClose }: { initialTab: "journal" | "messages"; onClose: () => void }) {
  const { state, markSeen, act, toast, identity, seen } = useGame();
  const [tab, setTab] = useState(initialTab);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState<"all" | "code" | "discovery" | "lawyer">("all");
  const endRef = useRef<HTMLDivElement>(null);
  const [showLink, setShowLink] = useState(false);
  const chatUnread = state.chat.filter((m) => m.by !== state.you.id && m.t > (seen.chat ?? 0)).length;
  const jUnread = state.journal.filter((j) => j.by !== state.you.id && j.t > (seen.journal ?? 0)).length;

  useEffect(() => {
    markSeen(tab === "journal" ? "journal" : "chat");
  }, [tab, markSeen, state.journal.length, state.chat.length]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [tab, state.chat.length]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  const rows: Row[] = useMemo(() => {
    const j = state.journal.filter((e) => filter === "all" || e.kind === filter).map((e) => ({ kind: "j" as const, e }));
    const c = filter === "all" ? state.chat.map((m) => ({ kind: "c" as const, m })) : [];
    return [...j, ...c].sort((a, b) => (b.kind === "j" ? b.e.t : b.m.t) - (a.kind === "j" ? a.e.t : a.m.t));
  }, [state.journal, state.chat, filter]);

  const send = async () => {
    const t = text.trim();
    if (!t) return;
    setText("");
    const r = await act({ type: "chat", text: t });
    if (!r.ok) {
      toast({ text: r.message, tone: "bad" });
      setText(t);
    }
  };
  const share = async () => {
    const url = `${location.origin}/p/${state.code}`;
    try {
      if (navigator.share) await navigator.share({ title: "L’Afterwork", text: `Rejoins l’enquête ! Code ${state.code}`, url });
      else {
        await navigator.clipboard.writeText(url);
        toast({ text: "Lien copié", tone: "ok" });
      }
    } catch {
      setShowLink(true);
    }
  };

  return (
    <>
      <div className="sheet-bg" onClick={onClose} />
      <section className="sheet" role="dialog" aria-label="Partie" aria-modal="true">
        <div className="grab" />
        <div className="nav">
          <button className="link" style={{ justifySelf: "start", paddingLeft: 8 }} onClick={share}><Ico name="share" size={18} /> Inviter</button>
          <h2>Partie {state.code}</h2>
          <button className="link end" style={{ paddingRight: 8 }} onClick={onClose}>Fermer</button>
        </div>
        {showLink && <p className="small pad" style={{ userSelect: "text" }}>{location.origin}/p/{state.code}</p>}
        <div style={{ display: "flex", gap: 10, padding: "0 16px 6px", flexWrap: "wrap" }}>
          {state.players.map((p) => (
            <span key={p.id} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 14 }}>
              <Avatar p={p} off={!p.connected} />
              {p.name}{p.id === identity.playerId ? " (toi)" : ""}
              <i className={p.connected ? "dot-on" : "dot-off"} aria-label={p.connected ? "connecté" : "déconnecté"} />
            </span>
          ))}
        </div>
        <div className="seg" role="tablist">
          <button role="tab" aria-selected={tab === "journal"} onClick={() => setTab("journal")}>Journal{jUnread > 0 && tab !== "journal" && <span className="app-badge inline">{jUnread}</span>}</button>
          <button role="tab" aria-selected={tab === "messages"} onClick={() => setTab("messages")}>Messages{chatUnread > 0 && tab !== "messages" && <span className="app-badge inline">{chatUnread}</span>}</button>
        </div>
        {tab === "journal" ? (
          <>
            <div className="filters" role="group" aria-label="Filtrer le journal">
              {([["all", "Tout"], ["code", "Codes tentés"], ["discovery", "Découvertes"], ["lawyer", "Avocat"]] as const).map(([k, l]) => (
                <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>
              ))}
            </div>
            <div className="scroll" aria-live="polite">
              {rows.length === 0 && <p className="empty">Le journal rappellera tout : messages de l’avocat, découvertes, enveloppes, essais de code, appels et messages du groupe.</p>}
              {rows.map((r) => (r.kind === "j" ? <JournalRow key={r.e.id} e={r.e} onGo={onClose} /> : <ChatRow key={r.m.id} m={r.m} compact />))}
              <div style={{ height: 30 }} />
            </div>
          </>
        ) : (
          <>
            <div className="scroll" style={{ padding: "4px 0" }}>
              {state.chat.length === 0 && <p className="empty">Le fil du groupe, à part de l’avocat. Écrivez vos pistes ici.</p>}
              {state.chat.map((m) => <ChatRow key={m.id} m={m} />)}
              <div ref={endRef} />
            </div>
            <form className="composer" onSubmit={(e) => { e.preventDefault(); void send(); }}>
              <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Message au groupe" aria-label="Message au groupe" maxLength={400} />
              <button className="sendbtn" type="submit" disabled={!text.trim()} aria-label="Envoyer"><Ico name="send" /></button>
            </form>
          </>
        )}
      </section>
    </>
  );
}

function JournalRow({ e, onGo }: { e: JournalEntry; onGo: () => void }) {
  const { state, now } = useGame();
  const p = playerById(state, e.by);
  const icon = e.kind === "lawyer" ? "⚖️" : e.kind === "envelope" ? "✉️" : e.kind === "call" && !p ? "📞" : e.kind === "ending" ? "🏛️" : "•";
  return (
    <div className="jrow">
      {p ? <Avatar p={p} /> : <span className="sysav" aria-hidden>{icon}</span>}
      <div className="tx">
        {p && <b>{p.name}{p.id === state.you.id ? " (toi)" : ""} </b>}
        {e.text}
        {e.value !== undefined && (
          <>
            {" "}
            <span className={`chip ${e.ok ? "ok" : "bad"}`}>{e.value}</span> <span className="small">({e.ok ? "juste" : "faux"})</span>
          </>
        )}
        <div className="tm">
          <span>{rel(e.t, now())}</span>
          {e.link && (
            <button className="link" style={{ minHeight: 24, fontSize: 13 }} onClick={() => { onGo(); go(e.link!); }}>Voir</button>
          )}
        </div>
      </div>
    </div>
  );
}

function ChatRow({ m, compact }: { m: ChatMsg; compact?: boolean }) {
  const { state, act, now } = useGame();
  const p = playerById(state, m.by);
  return (
    <div className="jrow" style={compact ? { background: "rgba(10,108,255,.06)" } : undefined}>
      <Avatar p={p} />
      <div className="tx">
        <b>{p?.name ?? "?"}{p?.id === state.you.id ? " (toi)" : ""}</b>
        {compact && <span className="small"> (message)</span>}
        <div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{m.text}</div>
        {!compact && (
          <div className="reacts">
            {["👍", "😂", "😱", "🤔", "🔥"].map((em) => (
              <button key={em} onClick={() => act({ type: "react", entry: m.id, emoji: em })} aria-pressed={m.react === em} style={m.react === em ? { background: "var(--btn)" } : undefined} aria-label={`Réagir ${em}`}>{em}</button>
            ))}
          </div>
        )}
        <div className="tm">{rel(m.t, now())}</div>
      </div>
    </div>
  );
}

// ————————————————————————————————— Bannières de la fiction et toasts

export function FictionBanners({ currentHash }: { currentHash: string }) {
  const { state, mountedAt } = useGame();
  const { dnd } = useSys();
  const shownRef = useRef<Set<string>>(new Set());
  const [queue, setQueue] = useState<FictionNotif[]>([]);
  useEffect(() => {
    const fresh = state.notifications.filter((n) => !n.silent && n.t > mountedAt - 3000 && !shownRef.current.has(n.id));
    if (!fresh.length) return;
    fresh.forEach((n) => shownRef.current.add(n.id));
    const visible = fresh.filter((n) => n.link !== currentHash);
    if (!visible.length || dnd) return;
    // Plusieurs messages du même fil arrivés ensemble : une seule bannière.
    const merged: FictionNotif[] = [];
    for (const n of visible) {
      const same = merged.find((m) => m.title === n.title);
      if (same) same.body = `${same.body.startsWith("(") ? same.body.replace(/^\((\d+)/, (_, k) => `(${Number(k) + 1}`) : `(2 messages) ${same.body}`}`;
      else merged.push({ ...n });
    }
    playPing();
    vibrate(25);
    setQueue((q) => [...q.filter((x) => !merged.some((m) => m.title === x.title)), ...merged].slice(-2));
    for (const n of merged) setTimeout(() => setQueue((q) => q.filter((x) => x.id !== n.id)), 4500);
  }, [state.notifications, mountedAt, currentHash, dnd]);
  if (!queue.length) return null;
  return (
    <div className="banners" aria-live="polite">
      {queue.map((n) => (
        <button key={n.id} className="notif"
          onPointerDown={(e) => { (e.currentTarget as HTMLElement).dataset.y = String(e.clientY); }}
          onPointerUp={(e) => { const y0 = Number((e.currentTarget as HTMLElement).dataset.y); if (y0 - e.clientY > 24) { (e.currentTarget as HTMLElement).dataset.swiped = "1"; setQueue((q) => q.filter((x) => x.id !== n.id)); } }}
          onClick={(e) => { if ((e.currentTarget as HTMLElement).dataset.swiped) return; setQueue((q) => q.filter((x) => x.id !== n.id)); go(n.link); }}>
          <span className="ic"><AppIcon id={n.app === "systeme" ? "app" : n.app} /></span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span className="h">{n.title}<small>maintenant</small></span>
            <span className="b clamp">{n.body}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

/** Toasts « hors fiction » : ce que font les autres joueurs. */
export function PeerToasts() {
  const { state, toast, mountedAt, identity } = useGame();
  const seenIds = useRef<Set<string>>(new Set());
  useEffect(() => {
    for (const e of state.journal) {
      if (seenIds.current.has(e.id)) continue;
      seenIds.current.add(e.id);
      if (e.t < mountedAt || e.by === identity.playerId || !e.by) continue;
      const p = playerById(state, e.by);
      if (!p) continue;
      if (e.kind === "code") toast({ text: `${p.name} : « ${e.value} » (${e.ok ? "juste" : "faux"})`, tone: e.ok ? "ok" : "bad" });
      else if (e.kind === "discovery") toast({ text: `${p.name} ${e.text}`, tone: "info" });
      else if (e.kind === "join") toast({ text: `${p.name} ${e.text}`, tone: "info" });
      else if (e.kind === "hint") toast({ text: `${p.name} a demandé une aide à l’avocat`, tone: "info" });
    }
    for (const m of state.chat) {
      if (seenIds.current.has(m.id)) continue;
      seenIds.current.add(m.id);
      if (m.t < mountedAt || m.by === identity.playerId) continue;
      const p = playerById(state, m.by);
      toast({ text: `💬 ${p?.name ?? "?"} : ${m.text.slice(0, 80)}`, tone: "info", link: "#/equipe/messages" });
      playPing();
    }
  }, [state.journal, state.chat, state, toast, mountedAt, identity.playerId]);
  return null;
}

export function Toasts() {
  const { toasts, dismissToast } = useGame();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <button key={t.id} className={`toast ${t.tone ?? ""}`} onClick={() => { dismissToast(t.id); if (t.link) go(t.link); }}>
          {t.text}
        </button>
      ))}
    </div>
  );
}

export function ConnBanner({ onJournal }: { onJournal: () => void }) {
  const { conn, missed, clearMissed } = useGame();
  const [showBack, setShowBack] = useState(false);
  const prev = useRef(conn);
  useEffect(() => {
    if (prev.current === "lost" && conn === "open") {
      setShowBack(true);
      const t = setTimeout(() => {
        setShowBack(false);
        clearMissed();
      }, 6000);
      prev.current = conn;
      return () => clearTimeout(t);
    }
    prev.current = conn;
  }, [conn, clearMissed]);
  if (conn === "lost") return <div className="conn lost" role="alert">Connexion perdue, reconnexion en cours</div>;
  if (showBack)
    return (
      <div className="conn back" role="status">
        Connexion rétablie{missed > 0 ? `, ${missed} événement${missed > 1 ? "s" : ""} manqué${missed > 1 ? "s" : ""}` : ""}
        {missed > 0 && <button onClick={() => { setShowBack(false); onJournal(); }}>Voir le journal</button>}
      </div>
    );
  return null;
}

// ————————————————————————————————— Audience, fin

export function TrialScreen() {
  const { state } = useGame();
  const msgs = Object.values(state.items).filter((i): i is MsgItem => i.kind === "msg" && i.tag === "trial").sort((a, b) => a.t - b.t);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    stopMusic(0.4);
    const a = new Audio("/ambience/court.wav");
    a.loop = true;
    a.volume = 0.22;
    void a.play().catch(() => {});
    return () => a.pause();
  }, []);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    if (msgs.length) {
      playPing();
      vibrate(20);
    }
  }, [msgs.length]);
  return (
    <div className="screen" style={{ zIndex: 70, background: "linear-gradient(#1a1406, #000 60%)" }}>
      <StatusBar />
      <div className="pad" style={{ textAlign: "center", marginTop: 6 }}>
        <span className="live">Audience en direct</span>
        <h1 className="t1" style={{ marginTop: 8 }}>Tribunal de Valmont</h1>
        <p className="small">Maître Lacombe-Fontaine commente pour vous, par SMS.</p>
      </div>
      <div className="scroll conv" aria-live="polite" style={{ paddingTop: 16 }}>
        {msgs.map((m) => (
          <div key={m.id} className="bub in" style={{ maxWidth: "92%" }}>{m.text}</div>
        ))}
        <div className="bub in" style={{ opacity: 0.6 }} aria-hidden>…</div>
        <div ref={endRef} />
      </div>
    </div>
  );
}

export function EndScreen({ onPhone, onJournal, onNew }: { onPhone: () => void; onJournal: () => void; onNew: () => void }) {
  const { state } = useGame();
  const e = state.ending!;
  const colors = ["#ffd60a", "#ff4fb3", "#30d158", "#0a84ff", "#bf5af2"];
  return (
    <div className="screen end-scr" style={{ zIndex: 70 }}>
      <div className="confetti" aria-hidden>
        {Array.from({ length: 36 }).map((_, i) => (
          <i key={i} style={{ left: `${(i * 37) % 100}%`, background: colors[i % 5], animationDuration: `${3 + (i % 5)}s`, animationDelay: `${(i % 7) * 0.4}s` }} />
        ))}
      </div>
      <StatusBar />
      <div className="scroll" style={{ position: "relative", zIndex: 1, paddingBottom: 30 }}>
        <div className="band" aria-hidden><span>LIBÉRÉ · LIBÉRÉ · LIBÉRÉ · LIBÉRÉ · LIBÉRÉ · LIBÉRÉ</span></div>
        <div className="pad">
          <h1 className="hero-title" style={{ margin: "10px 0 6px", fontSize: 40 }}>La vérité.</h1>
          <p style={{ fontSize: 18, lineHeight: 1.45 }}>{e.summary}</p>
        </div>
        <div className="stat">
          <div><b>{e.stats.durationMin}</b><span>minutes</span></div>
          <div><b>{e.stats.codesTried}</b><span>codes tentés</span></div>
          <div><b>{e.stats.hintsUsed}</b><span>indices</span></div>
          <div><b>{e.stats.calls}</b><span>appels</span></div>
          <div><b>{e.stats.discoveries}</b><span>pièces vues</span></div>
          <div><b>{e.stats.players}</b><span>enquêteurs</span></div>
        </div>
        <h2 className="sec">Épilogue</h2>
        <div className="group">
          {e.epilogue.map((l, i) => <div key={i} className="cell"><span className="s wrap" style={{ color: "#fff", fontSize: 15 }}>{l}</span></div>)}
        </div>
        <div className="foot" style={{ marginTop: 16 }}>
          <button className="btn" onClick={onJournal}>Relire le journal</button>
          <button className="btn sec2" onClick={onPhone}>Revenir au téléphone</button>
          <button className="btn sec2" onClick={onNew}>Nouvelle partie</button>
        </div>
      </div>
    </div>
  );
}
