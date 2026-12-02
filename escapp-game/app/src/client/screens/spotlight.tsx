"use client";

// Recherche (Spotlight, audit 01 SYS-34) : glisser vers le bas au milieu de l’écran d’accueil.
// On ne cherche que dans ce que le téléphone a déjà reçu (state.items est la projection du
// serveur : rien de verrouillé n’y figure), plus les applis, l’annuaire et quelques réglages.
// La ligne « Rechercher sur le Web » passe par la recherche du serveur, comme le Navigateur.
// Les notes verrouillées ne livrent que leur titre. Styles : ./spotlight.css (préfixe spl-).
import "./spotlight.css";
import { useEffect, useMemo, useRef, useState } from "react";
import type { AppId, Item, MailItem, MsgItem, NoteItem, SearchResult } from "@/shared/types";
import { APP_IDS } from "@/shared/types";
import { fmtList } from "@/shared/fiction-date";
import { useGame } from "../game";
import { go } from "../router";
import { AppIcon, APP_NAMES } from "../ui/icons";
import { setSys, useSys } from "../ui/ios";
import { Contact as ContactAv } from "../ui/common";
import { typo } from "../ui/typo";

export function openSpotlight() {
  setSys({ spotlight: true, nc: false, cc: false, switcher: false });
}
function closeSpotlight() {
  setSys({ spotlight: false });
}

/** Minuscules sans accents, pour comparer. */
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Recherches récentes de Max (d’avant la nuit). [Proposition] */
const RECENT = ["gueule de bois remède", "comment démissionner avec classe", "chat qui mange des élastiques"];
/** Suggestions Siri : les applis qu’il ouvre le plus. */
const SIRI: AppId[] = ["whatsup", "messages", "telephone", "galerie"];
/** Réglages trouvables par leur nom. */
const SETTINGS: { label: string; keys: string; hash: string }[] = [
  { label: "Wi-Fi", keys: "wifi wi-fi reseau internet", hash: "#/reglages/wifi" },
  { label: "Bluetooth", keys: "bluetooth ecouteurs", hash: "#/reglages/bluetooth" },
  { label: "Batterie", keys: "batterie charge economie energie", hash: "#/reglages/batterie" },
  { label: "Notifications", keys: "notifications alertes", hash: "#/reglages/notifs" },
  { label: "Informations", keys: "informations a propos stockage numero", hash: "#/reglages/infos" },
];

function snippet(text: string, q: string, len = 90): string {
  const i = fold(text).indexOf(q);
  if (i < 0 || text.length <= len) return text.length > len ? `${text.slice(0, len - 1)}…` : text;
  const start = Math.max(0, i - 28);
  const out = text.slice(start, start + len);
  return `${start > 0 ? "…" : ""}${out}${start + len < text.length ? "…" : ""}`;
}

interface Hit {
  key: string;
  kind: "app" | "contact" | "msg" | "mail" | "note" | "setting";
  title: string;
  sub?: string;
  when?: string;
  hash: string;
  app?: AppId | "app";
  initials?: string;
  color?: string;
}

export function Spotlight() {
  const { spotlight } = useSys();
  const { state, act } = useGame();
  const [q, setQ] = useState("");
  const [web, setWeb] = useState<{ q: string; res: SearchResult[] | null } | null>(null);
  const [closing, setClosing] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!spotlight) return;
    setQ("");
    setWeb(null);
    setClosing(false);
    const t = setTimeout(() => field.current?.focus(), 60);
    const k = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", k);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", k);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spotlight]);

  const nq = fold(q.trim());
  const hits = useMemo(() => {
    if (nq.length < 1) return null;
    const out: Hit[] = [];
    // Applis
    for (const id of APP_IDS) {
      const name = APP_NAMES[id];
      if (fold(name).includes(nq)) out.push({ key: `a-${id}`, kind: "app", title: name, hash: `#/${id}`, app: id });
    }
    // Contacts (annuaire public)
    for (const c of state.contacts) {
      if (!fold(`${c.name} ${c.subtitle}`).includes(nq)) continue;
      const th = c.thread ? state.threads.find((t) => t.id === c.thread) : undefined;
      out.push({ key: `c-${c.id}`, kind: "contact", title: c.name, sub: c.phones[0]?.number ?? c.subtitle, hash: th ? `#/${th.app}/${th.id}` : "#/telephone", initials: c.initials, color: c.color });
    }
    // Messages livrés, dans les fils visibles
    const threadIds = new Set(state.threads.map((t) => t.id));
    const msgs = (Object.values(state.items) as Item[]).filter((i): i is MsgItem => i.kind === "msg" && threadIds.has(i.thread) && !i.deleted && !!(i.text || i.voice?.transcript));
    const byThread = new Map<string, MsgItem>();
    for (const m of msgs.sort((a, b) => b.t - a.t)) {
      const text = m.text || m.voice?.transcript || "";
      if (!fold(text).includes(nq) || byThread.has(m.thread)) continue;
      byThread.set(m.thread, m);
    }
    for (const [tid, m] of byThread) {
      const th = state.threads.find((t) => t.id === tid)!;
      out.push({ key: `m-${m.id}`, kind: "msg", title: th.title, sub: snippet(m.text || m.voice?.transcript || "", nq), when: fmtList(m.at), hash: `#/${th.app}/${th.id}`, app: th.app });
    }
    // Mails
    for (const m of Object.values(state.items).filter((i): i is MailItem => i.kind === "mail" && (i.box ?? "inbox") !== "trash")) {
      if (!fold(`${m.subject} ${m.from}`).includes(nq)) continue;
      out.push({ key: `e-${m.id}`, kind: "mail", title: m.subject, sub: m.from, when: fmtList(m.at), hash: `#/gmaille/${m.id}`, app: "gmaille" });
    }
    // Notes (titre seul pour une note verrouillée)
    for (const n of Object.values(state.items).filter((i): i is NoteItem => i.kind === "note")) {
      const hay = n.locked ? n.title : `${n.title} ${n.body.join(" ")}`;
      if (!fold(hay).includes(nq)) continue;
      out.push({ key: `n-${n.id}`, kind: "note", title: n.title, sub: n.locked ? "Note verrouillée" : snippet(n.body.join(" "), nq, 70), hash: `#/notes/${n.id}`, app: "notes" });
    }
    // Réglages
    for (const s of SETTINGS) if (fold(`${s.label} ${s.keys}`).includes(nq)) out.push({ key: `s-${s.hash}`, kind: "setting", title: s.label, sub: "Réglages", hash: s.hash, app: "reglages" });
    return out;
  }, [nq, state.contacts, state.threads, state.items]);

  if (!spotlight) return null;

  function close() {
    field.current?.blur();
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      closeSpotlight();
    }, 200);
  }
  const openHash = (hash: string) => {
    field.current?.blur();
    closeSpotlight();
    go(hash);
  };
  const searchWeb = async (query: string) => {
    const qq = query.trim();
    if (!qq) return;
    field.current?.blur();
    setWeb({ q: qq, res: null });
    const r = await act({ type: "search", app: "navigateur", q: qq });
    setWeb({ q: qq, res: r.ok ? ((r.data as SearchResult[]) ?? []) : [] });
  };

  const apps = hits?.filter((h) => h.kind === "app") ?? [];
  const top = hits?.find((h) => h.kind === "app" || h.kind === "contact");
  const section = (kind: Hit["kind"], title: string) => {
    const list = (hits ?? []).filter((h) => h.kind === kind && h !== top).slice(0, kind === "msg" ? 6 : 4);
    if (!list.length) return null;
    return (
      <section className="spl-sec" key={kind}>
        <h3>{title}</h3>
        <div className="spl-group">
          {list.map((h) => <Row key={h.key} h={h} onOpen={() => openHash(h.hash)} />)}
        </div>
      </section>
    );
  };

  return (
    <div className={`spl${closing ? " out" : ""}`} role="dialog" aria-modal="true" aria-label="Recherche">
      <button className="spl-bg" aria-label="Fermer la recherche" onClick={close} />
      <div className="spl-in">
        <form className="spl-bar" role="search" onSubmit={(e) => { e.preventDefault(); void searchWeb(q); }}>
          <label className="spl-field">
            <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="M15.5 15.5l5 5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>
            <input ref={field} value={q} onChange={(e) => { setQ(e.target.value); setWeb(null); }} placeholder="Rechercher" aria-label="Rechercher dans le téléphone" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} />
            {q && <button type="button" className="spl-clr" aria-label="Effacer" onClick={() => { setQ(""); setWeb(null); field.current?.focus(); }}>×</button>}
          </label>
          <button type="button" className="spl-cancel" onClick={close}>Annuler</button>
        </form>
        <div className="spl-scroll">
          {!hits && (
            <>
              <section className="spl-sec">
                <h3>Suggestions Siri</h3>
                <div className="spl-apps">
                  {SIRI.map((id) => (
                    <button key={id} className="spl-app" onClick={() => openHash(`#/${id}`)}>
                      <span className="spl-ico"><AppIcon id={id} /></span>
                      <span>{APP_NAMES[id]}</span>
                    </button>
                  ))}
                </div>
              </section>
              <section className="spl-sec">
                <h3>Recherches récentes</h3>
                <div className="spl-group">
                  {RECENT.map((r) => (
                    <button key={r} className="spl-row" onClick={() => { setQ(r); void searchWeb(r); }}>
                      <span className="spl-glyph" aria-hidden><Clock /></span>
                      <span className="spl-tx"><b>{r}</b></span>
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}
          {hits && (
            <>
              {top && (
                <section className="spl-sec">
                  <h3>Meilleur résultat</h3>
                  <div className="spl-group"><Row h={top} big onOpen={() => openHash(top.hash)} /></div>
                </section>
              )}
              {apps.filter((a) => a !== top).length > 0 && (
                <section className="spl-sec">
                  <h3>Applications</h3>
                  <div className="spl-apps">
                    {apps.filter((a) => a !== top).slice(0, 4).map((h) => (
                      <button key={h.key} className="spl-app" onClick={() => openHash(h.hash)}>
                        <span className="spl-ico"><AppIcon id={h.app as AppId} /></span>
                        <span>{h.title}</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}
              {section("contact", "Contacts")}
              {section("msg", "Messages")}
              {section("mail", "Gmaille")}
              {section("note", "Notes")}
              {section("setting", "Réglages")}
              <section className="spl-sec">
                <h3>Cherchetout</h3>
                <div className="spl-group">
                  <button className="spl-row" onClick={() => void searchWeb(q)}>
                    <span className="spl-glyph" aria-hidden><Globe /></span>
                    <span className="spl-tx"><b>Rechercher sur le Web</b><small>« {q.trim()} »</small></span>
                  </button>
                  {web?.q === q.trim() && web.res === null && <p className="spl-note">Recherche…</p>}
                  {web?.q === q.trim() && web.res?.length === 0 && <p className="spl-note">Aucun résultat sur le Web.</p>}
                  {web?.q === q.trim() && web.res?.map((r) => (
                    <button key={r.id} className="spl-row" onClick={() => openHash(`#/navigateur/${r.id}`)}>
                      <span className="spl-glyph" aria-hidden><Globe /></span>
                      <span className="spl-tx"><b>{typo(r.title)}</b>{r.subtitle && <small>{r.subtitle}</small>}</span>
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ h, onOpen, big }: { h: Hit; onOpen: () => void; big?: boolean }) {
  return (
    <button className={`spl-row${big ? " big" : ""}`} onClick={onOpen}>
      {h.kind === "contact" ? (
        <span className="spl-av"><ContactAv initials={h.initials ?? "?"} color={h.color ?? "#8e8e93"} size={big ? 44 : 34} /></span>
      ) : (
        <span className={`spl-ico${big ? "" : " sm"}`}><AppIcon id={(h.app ?? "app") as AppId} /></span>
      )}
      <span className="spl-tx">
        <b>{typo(h.title)}</b>
        {h.sub && <small>{typo(h.sub)}</small>}
      </span>
      {h.when && <span className="spl-when">{h.when}</span>}
    </button>
  );
}

const Clock = () => <svg width="18" height="18" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
const Globe = () => <svg width="18" height="18" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M3.5 12h17M12 3.5c2.6 2.4 3.6 5.2 3.6 8.5s-1 6.1-3.6 8.5c-2.6-2.4-3.6-5.2-3.6-8.5s1-6.1 3.6-8.5z" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>;
