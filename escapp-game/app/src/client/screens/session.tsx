"use client";

import { useState } from "react";
import { PLAYER_COLOR_NAMES } from "@/shared/types";
import { useGame } from "../game";
import { api, getProfile, saveProfile } from "../identity";
import { enablePush, isIOS, isStandalone, type PushOutcome } from "../push";
import { Avatar } from "../ui/common";
import { Ico } from "../ui/icons";

export interface PublicInfo {
  code: string;
  status: string;
  players: { id: string; name: string; color: number; connected: boolean }[];
  full: boolean;
}

export function ProfileForm({
  title,
  lead,
  cta,
  taken = [],
  busy,
  error,
  suggestion,
  onSubmit,
  onBack,
}: {
  title: string;
  lead: string;
  cta: string;
  taken?: number[];
  busy?: boolean;
  error?: string;
  suggestion?: string;
  onSubmit: (name: string, color: number) => void;
  onBack?: () => void;
}) {
  const saved = typeof window !== "undefined" ? getProfile() : { name: "", color: 0 };
  const [name, setName] = useState(saved.name ?? "");
  const firstFree = [0, 1, 2, 3].find((c) => !taken.includes(c)) ?? 0;
  const [color, setColor] = useState(taken.includes(saved.color ?? 0) ? firstFree : saved.color ?? 0);
  const ok = name.trim().length > 0;
  return (
    <form
      className="screen app-layer"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok) return;
        saveProfile(name.trim(), color);
        onSubmit(name.trim(), color);
      }}
    >
      {onBack && <button type="button" className="back" onClick={onBack} style={{ marginLeft: 8 }}>Accueil</button>}
      <div className="scroll">
        <h1 className="lt" style={{ marginTop: 12 }}>{title}</h1>
        <p className="lead pad">{lead}</p>
        <label className="label" htmlFor="pseudo" style={{ marginTop: 24 }}>Pseudo</label>
        <div className="pad">
          <input id="pseudo" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ton pseudo" maxLength={18} autoComplete="nickname" autoFocus />
        </div>
        {suggestion && (
          <p className="small pad" style={{ marginTop: 8 }}>
            Pris. Proposition : <button type="button" className="link" style={{ minHeight: 24 }} onClick={() => setName(suggestion)}>{suggestion}</button>
          </p>
        )}
        <span className="label" style={{ marginTop: 24 }} id="color-l">Couleur</span>
        <div className="swatches" role="radiogroup" aria-labelledby="color-l">
          {[0, 1, 2, 3].map((c) => (
            <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={`${PLAYER_COLOR_NAMES[c]}${taken.includes(c) ? " (prise)" : ""}`} className={`swatch c${c}`} disabled={taken.includes(c)} onClick={() => setColor(c)}>
              {(name.trim()[0] ?? "A").toUpperCase()}
            </button>
          ))}
        </div>
        <p className="small pad" style={{ marginTop: 10 }}>Chaque joueur a une couleur et une initiale : la couleur ne porte jamais l’identité seule.</p>
        {error && <p className="err" role="alert">{error}</p>}
      </div>
      <div className="foot">
        <button className="btn" type="submit" disabled={!ok || busy}>{busy ? "Un instant…" : cta}</button>
      </div>
    </form>
  );
}

export function FullScreen({ info, onReclaim, onHome }: { info: PublicInfo; onReclaim: (id: string) => void; onHome: () => void }) {
  const off = info.players.filter((p) => !p.connected);
  return (
    <div className="screen app-layer">
      <div className="scroll" style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div className="pad" style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {info.players.map((p) => <Avatar key={p.id} p={p} size="xl" off={!p.connected} />)}
        </div>
        <h1 className="t1 pad">Partie complète</h1>
        <p className="lead pad">Quatre joueurs sont déjà dans cette partie. Demande à l’un d’eux de te laisser la place, ou lance une nouvelle partie.</p>
        {off.length > 0 && (
          <>
            <h2 className="sec">Tu étais déjà dans la partie ?</h2>
            <div className="group">
              {off.map((p) => (
                <button key={p.id} className="cell chev" onClick={() => onReclaim(p.id)}>
                  <Avatar p={p} />
                  <span className="grow t">Je suis {p.name}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <div className="foot">
        <button className="btn" onClick={onHome}>Nouvelle partie</button>
        <button className="btn sec2" onClick={onHome}>Retour à l’accueil</button>
      </div>
    </div>
  );
}

export function ReclaimList({ info, onReclaim }: { info: PublicInfo; onReclaim: (id: string) => void }) {
  const off = info.players.filter((p) => !p.connected);
  if (!off.length) return null;
  return (
    <div style={{ marginTop: 18 }}>
      <h2 className="sec">Tu as changé de téléphone ?</h2>
      <div className="group">
        {off.map((p) => (
          <button key={p.id} className="cell chev" onClick={() => onReclaim(p.id)}>
            <Avatar p={p} off />
            <span className="grow"><span className="t">Je suis {p.name}</span><span className="s">Reprendre sa place (déconnecté)</span></span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function NotifCard({ onInstall }: { onInstall: () => void }) {
  const { state, identity, toast } = useGame();
  const [res, setRes] = useState<PushOutcome | null>(null);
  const [busy, setBusy] = useState(false);
  const on = state.pushEnabled || res === "ok";
  const activate = async () => {
    setBusy(true);
    const r = await enablePush(identity.code, identity.token);
    setBusy(false);
    setRes(r);
    if (r === "needs-install") onInstall();
    else if (r === "ok") toast({ text: "Notifications activées pour cette partie", tone: "ok" });
  };
  const label = on ? "Activées" : res === "denied" ? "Refusées" : res === "unsupported" ? "Indisponibles" : res === "error" ? "Erreur, réessayer" : "Désactivées";
  return (
    <div className="group">
      <button className="cell chev" onClick={on ? undefined : activate} disabled={busy || on} aria-label={`Notifications hors de l’appli : ${label}`}>
        <span style={{ color: on ? "var(--ok)" : "var(--text2)" }}><Ico name="bell" /></span>
        <span className="grow">
          <span className="t">Notifications hors de l’appli</span>
          <span className="s wrap">{on ? "Tu seras prévenu même appli fermée." : res === "denied" ? "Le jeu reste jouable appli ouverte. Le journal rappelle tout." : "Un appel, une enveloppe, l’avocat : même écran verrouillé."}</span>
        </span>
        <span className="small">{busy ? "…" : label}</span>
      </button>
      {isIOS() && !isStandalone() && (
        <button className="cell chev" onClick={onInstall}><span style={{ color: "var(--action2)" }}><Ico name="plus" /></span><span className="grow t">Sur iPhone : installer d’abord l’appli</span></button>
      )}
    </div>
  );
}

/**
 * Mode d’emploi du téléphone (audit 01, SYS-71) : les gestes ne s’apprennent plus par une
 * bulle dans le téléphone, mais ici, au salon (couche application), et dans la feuille Équipe.
 */
const GESTURES: { zone: "tl" | "tr" | "bottom" | "hold" | "left" | "mid"; t: string; s: string }[] = [
  { zone: "tl", t: "Notifications", s: "Glisser vers le bas depuis le haut, à gauche." },
  { zone: "tr", t: "Centre de contrôle", s: "Glisser vers le bas depuis le haut, à droite." },
  { zone: "bottom", t: "Écran d’accueil", s: "Glisser vers le haut depuis la barre du bas." },
  { zone: "hold", t: "Applis ouvertes", s: "Glisser vers le haut et maintenir. Sur ordinateur : toucher deux fois la barre." },
  { zone: "left", t: "Retour", s: "Glisser depuis le bord gauche." },
  { zone: "mid", t: "Rechercher", s: "Sur l’écran d’accueil, glisser vers le bas au milieu." },
];

function GestureGlyph({ zone }: { zone: (typeof GESTURES)[number]["zone"] }) {
  // Un téléphone stylisé, la zone du geste en couleur et une flèche.
  const arrow: Record<string, string> = {
    tl: "M11 7v9m-3-3l3 3 3-3",
    tr: "M23 7v9m-3-3l3 3 3-3",
    bottom: "M17 39v-9m-3 3l3-3 3 3",
    hold: "M17 39v-11m-3 3l3-3 3 3",
    left: "M6 22h9m-3-3l3 3-3 3",
    mid: "M17 15v10m-3-3l3 3 3-3",
  };
  const hot: Record<string, string> = { tl: "M6 4h11v3H6z", tr: "M17 4h11v3H17z", bottom: "M11 40h12v2H11z", hold: "M11 40h12v2H11z", left: "M4 12h2v20H4z", mid: "M9 14h16v12H9z" };
  return (
    <svg width="34" height="46" viewBox="0 0 34 46" aria-hidden>
      <rect x="3" y="2" width="28" height="42" rx="6" fill="none" stroke="currentColor" strokeWidth="1.6" opacity=".55" />
      <path d={hot[zone]} fill="#0a84ff" opacity=".45" />
      <path d={arrow[zone]} fill="none" stroke="#4da3ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {zone === "hold" && <circle cx="17" cy="26" r="2.4" fill="#4da3ff" />}
    </svg>
  );
}

export function PhoneGuide() {
  return (
    <div className="group guide">
      {GESTURES.map((g) => (
        <div key={g.zone} className="cell">
          <span className="guide-ic"><GestureGlyph zone={g.zone} /></span>
          <span className="grow"><span className="t">{g.t}</span><span className="s wrap">{g.s}</span></span>
        </div>
      ))}
      <div className="cell">
        <span className="guide-ic guide-team"><span className="pill-mini" aria-hidden>●●</span></span>
        <span className="grow"><span className="t">Pastille Équipe</span><span className="s wrap">En bas à gauche : le journal de l’enquête et les messages du groupe.</span></span>
      </div>
      <div className="cell">
        <span className="guide-ic"><Ico name="phone" /></span>
        <span className="grow"><span className="t">Appels</span><span className="s wrap">Le téléphone sonne chez tout le monde. Le premier qui décroche parle pour l’équipe, les autres écoutent.</span></span>
      </div>
    </div>
  );
}

export function InstallHelp({ onClose }: { onClose: () => void }) {
  return (
    <div className="screen app-layer" style={{ zIndex: 80 }} role="dialog" aria-label="Installer l’appli">
      <button className="back" onClick={onClose} style={{ marginLeft: 8 }}>Retour</button>
      <div className="scroll">
        <h1 className="lt">Installer l’appli</h1>
        <p className="lead pad">Plein écran, comme un vrai téléphone. Sur iPhone, les notifications ne marchent que si l’appli est sur l’écran d’accueil.</p>
        <div className="group" style={{ marginTop: 20 }}>
          {[
            ["share", "1. Touche Partager", "Dans la barre du navigateur (Safari) ou le menu ⋮ (Chrome)."],
            ["plus", "2. « Sur l’écran d’accueil »", "Puis « Ajouter »."],
            ["bell", "3. Ouvre l’appli depuis son icône", "Elle se lance en plein écran. Active ensuite les notifications au salon."],
          ].map(([ic, t, s]) => (
            <div key={t} className="cell install-step">
              <span className="ic"><Ico name={ic as "share"} /></span>
              <span className="grow"><span className="t" style={{ whiteSpace: "normal" }}>{t}</span><span className="s wrap">{s}</span></span>
            </div>
          ))}
        </div>
      </div>
      <div className="foot"><button className="btn sec2" onClick={onClose}>Plus tard</button></div>
    </div>
  );
}

export function Lobby({ onInstall, onLeave }: { onInstall: () => void; onLeave: () => void }) {
  const { state, act, toast, identity } = useGame();
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const link = typeof window !== "undefined" ? `${location.origin}/p/${state.code}` : "";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ text: link, tone: "info" });
    }
  };
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "L’Afterwork", text: `On joue à L’Afterwork ! Code : ${state.code}`, url: link });
      else await copy();
    } catch {
      /* annulé */
    }
  };
  const start = async () => {
    setBusy(true);
    const r = await act({ type: "start" });
    setBusy(false);
    if (!r.ok) toast({ text: r.message, tone: "bad" });
  };
  if (editing) {
    return (
      <ProfileForm
        title="Ton profil"
        lead="Ton pseudo et ta couleur te désignent dans le journal et les messages."
        cta="Enregistrer"
        taken={state.players.filter((p) => p.id !== identity.playerId).map((p) => p.color)}
        onBack={() => setEditing(false)}
        onSubmit={async (name, color) => {
          const r = await act({ type: "rename", name, color });
          if (!r.ok) toast({ text: r.message, tone: "bad" });
          else setEditing(false);
        }}
      />
    );
  }
  const empty = 4 - state.players.length;
  return (
    <div className="screen app-layer">
      <div className="scroll">
        <h1 className="lt">Salon</h1>
        <p className="lead pad">Partage ce code ou ce lien. Quatre joueurs au maximum, dans la même pièce, chacun sur son téléphone.</p>
        <div className="code-box" style={{ marginTop: 18 }}>
          <div style={{ flex: 1 }}>
            <div className="small">Code de la partie</div>
            <div className="code-big" aria-label={`Code ${state.code.split("").join(" ")}`}>{state.code}</div>
            <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
              <button className="btn sec2 slim" onClick={copy}><Ico name="copy" size={16} /> {copied ? "Copié !" : "Copier le lien"}</button>
              <button className="btn sec2 slim" onClick={share} aria-label="Partager le lien"><Ico name="share" size={16} /></button>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="qr" src={`/api/games/${state.code}/qr`} alt={`QR code pour rejoindre la partie ${state.code}`} />
        </div>
        <h2 className="sec" style={{ marginTop: 22 }}>Notifications</h2>
        <NotifCard onInstall={onInstall} />
        <h2 className="sec">Dans le salon, {state.players.length} sur 4</h2>
        <div className="group">
          {state.players.map((p) => (
            <div key={p.id} className="cell">
              <Avatar p={p} off={!p.connected} />
              <span className="grow"><span className="t">{p.name}{p.id === identity.playerId ? " (toi)" : ""}</span><span className="s">{p.connected ? "Connecté" : "Déconnecté"}</span></span>
              {p.id === identity.playerId && <button className="link" onClick={() => setEditing(true)}>Modifier</button>}
            </div>
          ))}
          {Array.from({ length: empty }).map((_, i) => (
            <div key={i} className="cell"><span className="av empty">+</span><span className="grow t muted">Place libre</span></div>
          ))}
        </div>
        <h2 className="sec">Mode d’emploi du téléphone</h2>
        <PhoneGuide />
        <p className="note" style={{ marginTop: 14 }}>Pas de chrono, pas de pénalité. Une heure environ. On peut aussi arriver après le début.</p>
      </div>
      <div className="foot">
        <button className="btn" onClick={start} disabled={busy}>{busy ? "Lancement…" : "Commencer"}</button>
        <button className="btn ghost" onClick={onLeave}>Quitter le salon</button>
      </div>
    </div>
  );
}

export async function fetchInfo(code: string) {
  return api<PublicInfo>(`/api/games/${code}`);
}
