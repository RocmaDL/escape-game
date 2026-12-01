"use client";

// Écran d’accueil : pages balayables avec points, widgets, dock, badges, Bibliothèque d’apps.
import "./home.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { APP_IDS, type AppId, type CalendarItem, type ClientState, type Item, type PhotoItem, type WeatherItem } from "@/shared/types";
import { battery, useGame, useTicker } from "../game";
import { unreadIn } from "../apps/messages";
import { StatusBar } from "../ui/common";
import { AppIcon, APP_NAMES } from "../ui/icons";
import { reducedMotion, SearchField, Wallpaper } from "../ui/ios";
import { launch } from "./system";

const PAGE1: AppId[] = ["whatsup", "instagrim", "facebouc", "galerie", "mapz", "notes", "sante", "reglages"];
const DOCK: AppId[] = ["telephone", "messages", "gmaille", "navigateur"];
const ALL: AppId[] = ["calendrier", "facebouc", "galerie", "gmaille", "instagrim", "mapz", "messages", "meteo", "navigateur", "notes", "reglages", "sante", "telephone", "whatsup"];

const LIBRARY: { name: string; apps: AppId[] }[] = [
  { name: "Suggestions", apps: ["messages", "whatsup", "telephone", "mapz"] },
  { name: "Ajouts récents", apps: ["meteo", "calendrier", "sante"] },
  { name: "Réseaux sociaux", apps: ["whatsup", "instagrim", "facebouc", "messages", "telephone"] },
  { name: "Utilitaires", apps: ["reglages", "navigateur", "calendrier", "meteo", "mapz"] },
  { name: "Productivité et finance", apps: ["gmaille", "notes", "calendrier"] },
  { name: "Photo et vidéo", apps: ["galerie"] },
  { name: "Santé et forme", apps: ["sante"] },
  { name: "Infos et lecture", apps: ["navigateur", "meteo"] },
];

export function useBadges(): Record<AppId, number> {
  const { state, seen } = useGame();
  return useMemo(() => computeBadges(state, seen), [state, seen]);
}

function computeBadges(state: ClientState, seen: Record<string, number>): Record<AppId, number> {
  const base = (state.unlockedAt ?? 0) + 1500;
  const items = Object.values(state.items);
  const newer = (pred: (i: Item) => boolean, key: string) => items.filter((i) => pred(i) && i.t > Math.max(base, seen[key] ?? 0)).length;
  const sumThreads = (app: "messages" | "whatsup") => state.threads.filter((t) => t.app === app).reduce((a, t) => a + unreadIn(state.items, t.id, seen[t.id] ?? 0, base), 0);
  // Les applis sans compteur (perso, décor) partent de zéro ; state.initialBadges (phase 2) s’y ajoutera.
  const zero = Object.fromEntries(APP_IDS.map((id) => [id, 0])) as Record<AppId, number>;
  return {
    ...zero,
    messages: sumThreads("messages"),
    whatsup: sumThreads("whatsup"),
    gmaille: items.filter((i) => i.kind === "mail" && i.t > base && !seen[`mail:${i.id}`]).length,
    instagrim: items.filter((i) => i.kind === "story" && i.t > base && !seen[`story:${i.id}`]).length,
    facebouc: newer((i) => i.kind === "post", "facebouc"),
    navigateur: newer((i) => i.kind === "article", "navigateur"),
    galerie: newer((i) => i.kind === "photo" || i.kind === "video", "galerie"),
    telephone: state.callLog.filter((c) => c.missed && c.t > (seen.telephone ?? 0)).length,
    reglages: seen["reglages:maj"] ? 0 : 1,
    mapz: 0,
    notes: 0,
    sante: 0,
    meteo: 0,
    calendrier: 0,
  };
}

function Icon({ id, badge, dock, size }: { id: AppId; badge: number; dock?: boolean; size?: "sm" }) {
  return (
    <button
      className={`app-ico${size === "sm" ? " sm" : ""}`}
      onClick={(e) => launch(id, (e.currentTarget as HTMLElement).querySelector(".ico"))}
      aria-label={`${APP_NAMES[id]}${badge ? `, ${badge} nouveau${badge > 1 ? "x" : ""}` : ""}`}
    >
      <span className="ico"><AppIcon id={id} /></span>
      {!dock && size !== "sm" && <span className="lbl">{APP_NAMES[id]}</span>}
      {badge > 0 && size !== "sm" && <span className="app-badge">{badge > 99 ? "99+" : badge}</span>}
    </button>
  );
}

export function PhoneHome({ entering = false }: { entering?: boolean }) {
  const { state, media } = useGame();
  const badges = useBadges();
  useTicker(20000);
  const pagesRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const NPAGES = 3;

  const lawyerPending = Object.values(state.items).find((i) => i.kind === "request" && !i.solved);
  const weather = state.items.weather as WeatherItem | undefined;
  const cal = state.items.calendar as CalendarItem | undefined;
  const memory = (state.items["ph-biscotte-1"] ?? Object.values(state.items).find((i) => i.kind === "photo")) as PhotoItem | undefined;

  const onScroll = () => {
    const el = pagesRef.current;
    if (!el) return;
    setPage(Math.round(el.scrollLeft / el.clientWidth));
  };
  const goPage = (p: number) => {
    const el = pagesRef.current;
    if (!el) return;
    el.scrollTo({ left: p * el.clientWidth, behavior: reducedMotion() ? "auto" : "smooth" });
  };
  // Glisser à la souris (sur écran tactile, le défilement natif s’en charge).
  const md = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  useEffect(() => {
    const el = pagesRef.current;
    if (!el) return;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      md.current = { x: e.clientX, left: el.scrollLeft, moved: false };
    };
    const move = (e: PointerEvent) => {
      const d = md.current;
      if (!d) return;
      const dx = e.clientX - d.x;
      if (Math.abs(dx) > 6) {
        d.moved = true;
        el.style.scrollSnapType = "none";
        el.scrollLeft = d.left - dx;
      }
    };
    const up = (e: PointerEvent) => {
      const d = md.current;
      md.current = null;
      if (!d || !d.moved) return;
      const dx = e.clientX - d.x;
      const cur = Math.round(d.left / el.clientWidth);
      const target = Math.max(0, Math.min(NPAGES - 1, Math.abs(dx) > 50 ? cur + (dx < 0 ? 1 : -1) : cur));
      el.style.scrollSnapType = "";
      el.scrollTo({ left: target * el.clientWidth, behavior: "smooth" });
      const stop = (ev: Event) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      el.addEventListener("click", stop, { capture: true, once: true });
      setTimeout(() => el.removeEventListener("click", stop, { capture: true }), 50);
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, []);

  const next = cal?.events.find((e) => e.date >= "2026-11-29");
  return (
    <div className={`screen hm${entering ? " hm-enter" : ""}`}>
      <Wallpaper variant="home" dim={page === NPAGES - 1 ? 0.35 : 0} />
      <StatusBar />
      <div className="hm-pages" ref={pagesRef} onScroll={onScroll}>
        {/* Page 1 */}
        <section className="hm-page" aria-label="Écran d’accueil, page 1">
          <div className="hm-grid">
            <button className="hm-w s meteo" style={{ gridArea: "1 / 1 / 3 / 3" }} onClick={(e) => launch("meteo", e.currentTarget)} aria-label="Météo">
              <span className="wm-city">{weather?.city ?? "Valmont-sur-Deûle"} ➤</span>
              <span className="wm-t num">{weather?.now ?? 9}°</span>
              <span className="wm-rain" aria-hidden><RainIcon /></span>
              <span className="wm-sky">{weather?.sky ?? "Pluie"}</span>
              <span className="wm-mm num">Max. {weather?.max ?? 11}° Min. {weather?.min ?? 6}°</span>
            </button>
            <button className="hm-w s cal" style={{ gridArea: "1 / 3 / 3 / 5" }} onClick={(e) => launch("calendrier", e.currentTarget)} aria-label="Calendrier">
              <span className="wc-day">SAMEDI</span>
              <span className="wc-n num">28</span>
              {next ? (
                <span className="wc-ev"><i style={{ background: next.color ?? "#ff9f0a" }} /><span><b>{next.title}</b><small>{next.date === "2026-11-29" ? "Dimanche" : next.date.slice(8)}{next.time ? ` · ${next.time}` : ""}</small></span></span>
              ) : (
                <span className="wc-none">Aucun évènement aujourd’hui</span>
              )}
            </button>
            {PAGE1.map((id, i) => (
              <div key={id} style={{ gridArea: `${3 + Math.floor(i / 4)} / ${1 + (i % 4)}` }} className="hm-cell">
                <Icon id={id} badge={badges[id]} />
              </div>
            ))}
            <button className="hm-w m siri" style={{ gridArea: "5 / 1 / 7 / 5" }} onClick={(e) => launch("messages", e.currentTarget, "#/messages/t-avocat")} aria-label={lawyerPending ? "L’avocat attend votre réponse" : "Conversation avec l’avocat"}>
              <span className="sw-h">Suggestions</span>
              <span className="sw-row">
                <span className="sw-av">HL</span>
                <span className="sw-tx">
                  <b>Maître Lacombe-Fontaine</b>
                  <span>{lawyerPending ? "Il vous a posé une question. Répondez-lui." : "Votre avocat · Messages"}</span>
                </span>
                {lawyerPending && <span className="app-badge inline">1</span>}
              </span>
              <span className="sw-apps" aria-hidden>
                {(["messages", "telephone", "whatsup", "mapz"] as AppId[]).map((a) => <span key={a} className="sw-ic"><AppIcon id={a} /></span>)}
              </span>
            </button>
          </div>
        </section>

        {/* Page 2 */}
        <section className="hm-page" aria-label="Écran d’accueil, page 2">
          <div className="hm-grid">
            <button className="hm-w m photos" style={{ gridArea: "1 / 1 / 3 / 5" }} onClick={(e) => launch("galerie", e.currentTarget, "#/galerie/souvenirs")} aria-label="Photos : souvenirs">
              {memory && <img src={media(memory.media)} alt="" />}
              <span className="ph-cap"><small>SOUVENIR</small><b>Biscotte au fil des jours</b></span>
            </button>
            <div className="hm-cell" style={{ gridArea: "3 / 1" }}><Icon id="meteo" badge={0} /></div>
            <div className="hm-cell" style={{ gridArea: "3 / 2" }}><Icon id="calendrier" badge={0} /></div>
            <BatteryWidget state={state} />
          </div>
        </section>

        {/* Bibliothèque d’apps */}
        <section className="hm-page lib" aria-label="Bibliothèque d’apps">
          <AppLibrary badges={badges} />
        </section>
      </div>

      <div className="hm-dots" role="tablist" aria-label="Pages">
        {Array.from({ length: NPAGES }).map((_, i) => (
          <button key={i} role="tab" aria-selected={i === page} aria-label={i === NPAGES - 1 ? "Bibliothèque d’apps" : `Page ${i + 1}`} onClick={() => goPage(i)}><i /></button>
        ))}
      </div>
      <div className="hm-dock">
        {DOCK.map((id) => <Icon key={id} id={id} badge={badges[id]} dock />)}
      </div>
      <div className="hm-homerow" aria-hidden><i /></div>
    </div>
  );
}

function BatteryWidget({ state }: { state: ClientState }) {
  const { now } = useGame();
  const lvl = battery(state, now());
  return (
    <div className="hm-w s batt" style={{ gridArea: "3 / 3 / 5 / 5" }} role="img" aria-label={`Batteries : jPhone ${lvl} %, en charge`}>
      <span className="bw-ring" style={{ ["--p" as string]: `${lvl}%` }}><i /><b>⚡︎</b></span>
      <span className="bw-l"><b className="num">{lvl} %</b><small>jPhone de Max</small></span>
      <span className="bw-l off"><b>—</b><small>Écouteurs : perdus à l’afterwork</small></span>
    </div>
  );
}

function AppLibrary({ badges }: { badges: Record<AppId, number> }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const found = q.trim() ? ALL.filter((a) => norm(APP_NAMES[a]).includes(norm(q.trim()))) : null;
  const cat = LIBRARY.find((c) => c.name === open);
  return (
    <div className="lib-in">
      <SearchField value={q} onChange={setQ} placeholder="Bibliothèque d’apps" label="Rechercher dans la Bibliothèque d’apps" />
      {found ? (
        <div className="lib-list">
          {found.length === 0 && <p className="empty">Aucune app.</p>}
          {found.map((a) => (
            <button key={a} className="lib-row" onClick={(e) => launch(a, (e.currentTarget as HTMLElement).querySelector(".lib-ri"))}>
              <span className="lib-ri"><AppIcon id={a} /></span>
              <span>{APP_NAMES[a]}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="lib-grid">
          {LIBRARY.map((c) => (
            <div key={c.name} className="lib-cat">
              <div className="lib-tile">
                {c.apps.slice(0, c.apps.length > 4 ? 3 : 4).map((a) => (
                  <Icon key={a} id={a} badge={badges[a]} dock />
                ))}
                {c.apps.length > 4 && (
                  <button className="lib-mini" aria-label={`Afficher toutes les apps de ${c.name}`} onClick={() => setOpen(c.name)}>
                    {c.apps.slice(3, 7).map((a) => <span key={a}><AppIcon id={a} /></span>)}
                  </button>
                )}
              </div>
              <span className="lib-name">{c.name}</span>
            </div>
          ))}
        </div>
      )}
      {cat && (
        <div className="lib-folder" role="dialog" aria-label={cat.name} onClick={() => setOpen(null)}>
          <h3>{cat.name}</h3>
          <div className="lib-fgrid" onClick={(e) => e.stopPropagation()}>
            {cat.apps.map((a) => <Icon key={a} id={a} badge={badges[a]} />)}
          </div>
        </div>
      )}
    </div>
  );
}

const RainIcon = () => (
  <svg width="26" height="24" viewBox="0 0 24 22" aria-hidden>
    <path d="M7 12a4.5 4.5 0 01.6-8.9A6 6 0 0118.7 6 3.5 3.5 0 0118 13H7z" fill="#fff" />
    <path d="M8 16l-1.5 3M12.5 16L11 19M17 16l-1.5 3" stroke="#7fc6ff" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
