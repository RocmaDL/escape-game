"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getRecent, setIdentity, type Identity } from "./identity";
import { InstallReminder, InstallScreen, shouldOfferInstall } from "./install";
import { isStandalone } from "./push";
import { ProfileForm } from "./screens/session";
import { unlockAudio } from "./sound";

export function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<"home" | "create" | "install">("home");
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState<(Identity & { status?: string; alive?: boolean })[]>([]);
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    setStandalone(isStandalone());
    // Onglet de navigateur sur téléphone : l’écran d’installation passe d’abord (audit 08, §1).
    if (shouldOfferInstall()) setMode("install");
    if (new URLSearchParams(location.search).get("nouvelle") === "1") setMode("create");
    const list = getRecent();
    setRecent(list);
    // Vérifie quelles parties récentes existent encore.
    Promise.all(list.map(async (r) => {
      const info = await api<{ status: string }>(`/api/games/${r.code}`);
      return { ...r, status: info.ok ? info.status : undefined, alive: info.ok };
    })).then((l) => setRecent(l.filter((x) => x.alive)));
  }, []);

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (c.length !== 6) {
      setErr("Le code fait 6 caractères.");
      return;
    }
    setBusy(true);
    const r = await api(`/api/games/${c}`);
    setBusy(false);
    if (!r.ok) setErr(r.message ?? "Partie introuvable.");
    else router.push(`/p/${c}`);
  };

  // Appli installée (iPhone) : le code copié dans Safari se colle ici. iOS demande la
  // permission par une bulle « Coller » : c’est la confirmation du joueur.
  const paste = async () => {
    try {
      const t = (await navigator.clipboard.readText()).toUpperCase();
      const m = /\/P\/([A-Z0-9]{6})|\b([A-Z0-9]{6})\b/.exec(t);
      if (m) {
        setCode(m[1] ?? m[2]);
        setErr("");
      } else setErr("Le presse-papiers ne contient pas de code de partie.");
    } catch {
      setErr("Colle le code à la main : le presse-papiers est fermé à l’appli.");
    }
  };

  const shell = (child: React.ReactNode) => (
    <div className="stage">
      <main className="device">{child}</main>
      <p className="stage-note">L’Afterwork se joue sur téléphone : ouvre ce lien sur ton téléphone ou joue ici, dans le cadre.</p>
    </div>
  );

  if (mode === "install") return shell(<InstallScreen onSkip={() => setMode("home")} />);
  if (mode === "create") {
    return shell(
      <ProfileForm
        title="Ton profil"
        lead="Ton pseudo et ta couleur te désignent dans le journal et les messages du groupe."
        cta={busy ? "Création…" : "Créer le salon"}
        busy={busy}
        error={err}
        onBack={() => { setMode("home"); setErr(""); }}
        onSubmit={async (name, color) => {
          unlockAudio();
          setBusy(true);
          const r = await api<{ code: string; playerId: string; token: string }>("/api/games", { method: "POST", body: JSON.stringify({ name, color }) });
          if (!r.ok) {
            setBusy(false);
            setErr(r.message ?? "Impossible de créer la partie.");
            return;
          }
          setIdentity({ code: r.code, playerId: r.playerId, token: r.token, name, color });
          router.push(`/p/${r.code}`);
        }}
      />,
    );
  }

  return shell(
    <div className="screen app-layer">
      <div className="scroll">
        <div className="band" aria-hidden><span>GARDE À VUE · GARDE À VUE · GARDE À VUE · GARDE À VUE · GARDE À VUE</span></div>
        <h1 className="hero-title">L’Afterwork</h1>
        <p className="lead" style={{ margin: "0 24px" }}>Vous vous réveillez en cellule, couvert de sang, accusé du meurtre de votre patron. Vous avez gardé votre téléphone. Prouvez votre innocence.</p>
        <p className="small" style={{ margin: "10px 24px 0" }}>1 à 4 joueurs, chacun sur son téléphone, dans la même pièce · environ 1 h · sans chrono</p>

        {recent.length > 0 && (
          <>
            <h2 className="sec">Reprendre une partie</h2>
            <div className="group">
              {recent.map((r) => (
                <button key={r.code + r.playerId} className="cell chev" onClick={() => { setIdentity(r); router.push(`/p/${r.code}`); }}>
                  <span className={`av c${r.color ?? 0}`}>{(r.name ?? "?").charAt(0).toUpperCase()}</span>
                  <span className="grow">
                    <span className="t num">Partie {r.code}</span>
                    <span className="s">{r.name ? `${r.name} · ` : ""}{r.status === "lobby" ? "au salon" : r.status === "ended" ? "terminée" : "en cours"}</span>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        <h2 className="sec">Rejoindre une partie</h2>
        <form onSubmit={join} style={{ display: "flex", gap: 8, margin: "0 16px" }}>
          <input className="field num" value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setErr(""); }} placeholder="Code de la partie" aria-label="Code de la partie" maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} style={{ letterSpacing: 3 }} />
          {standalone && !code.trim() ? (
            <button className="btn sec2 slim" style={{ height: 50 }} type="button" onClick={paste}>Coller</button>
          ) : (
            <button className="btn sec2 slim" style={{ height: 50 }} type="submit" disabled={busy || !code.trim()}>Rejoindre</button>
          )}
        </form>
        {err && <p className="err" role="alert">{err}</p>}
      </div>
      <div className="foot">
        <button className="btn" onClick={() => { unlockAudio(); setMode("create"); }}>Nouvelle partie</button>
        <InstallReminder onOpen={() => setMode("install")} />
      </div>
    </div>,
  );
}
