"use client";

// Langues (Hiboulingo) : l’espagnol, une résolution de plus qui ne tient pas (bible §2.2, §9).
// Audit 01 (SYS-30, §3.1) : « Série perdue : 41 jours. Le hibou n’est pas en colère. Il est
// déçu. », rappel du vendredi 20:02 resté sans suite. [Ajout] : série du 17 octobre au jeudi
// 26 novembre (dernière leçon à 12:48, au self), ligue Bronze après une relégation, unités
// « Au bureau », « Au restaurant », « Les vacances », Jojo qui apprend l’anglais.
import "./hiboulingo.css";
import { useState } from "react";
import { hud, sysAlert } from "../../ui/alert";
import { DcScreen, DcTabs, Initials, t } from "./kit";
import type { DecorProps } from "./index";

type Tab = "learn" | "league" | "me";
type Node = "done" | "now" | "locked" | "chest";

const UNITS: { n: number; title: string; sub: string; color: string; nodes: Node[] }[] = [
  { n: 1, title: "Au bureau", sub: "Parler de son travail (même quand on ne le comprend pas)", color: "#58cc02", nodes: ["done", "done", "done", "chest", "done"] },
  { n: 2, title: "Au restaurant", sub: "Commander, payer, demander l’addition", color: "#ce82ff", nodes: ["done", "done", "now", "locked", "chest", "locked"] },
  { n: 3, title: "Les vacances", sub: "Réserver, se plaindre de la pluie", color: "#00cd9c", nodes: ["locked", "locked", "chest", "locked"] },
];
const OFFSETS = [0, 44, 66, 44, 0, -44, -66, -44];

const LEAGUE: [string, number, string][] = [
  ["Lucía_92", 1240, "#ff9600"], ["TapasTom", 980, "#1cb0f6"], ["Ginette L.", 812, "#ce82ff"], ["Paco de Lille", 640, "#ff4b4b"], ["hibou_fan_59", 515, "#58cc02"],
];

/** Le hibou, paupières à mi-hauteur : pas en colère, déçu. */
function Owl({ size = 96 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <path d="M18 88c-4-30 4-62 32-66 28 4 36 36 32 66z" fill="#58cc02" />
      <path d="M28 26l-8-14 18 8zM72 26l8-14-18 8z" fill="#58cc02" />
      <path d="M30 88c0-14 8-24 20-24s20 10 20 24z" fill="#d7ffb8" />
      <circle cx="36" cy="46" r="13" fill="#fff" /><circle cx="64" cy="46" r="13" fill="#fff" />
      <circle cx="38" cy="50" r="6" fill="#1c1c1e" /><circle cx="62" cy="50" r="6" fill="#1c1c1e" />
      <path d="M22 44c4-9 24-9 28 0z" fill="#46a302" /><path d="M50 44c4-9 24-9 28 0z" fill="#46a302" />
      <path d="M44 60l6 7 6-7z" fill="#ff9600" />
    </svg>
  );
}

function Flame({ on }: { on: boolean }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><path d="M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z" fill={on ? "#ff9600" : "#52656d"} /></svg>;
}

export default function HiboulingoDecor({ args = [] }: DecorProps) {
  void args;
  const [tab, setTab] = useState<Tab>("learn");
  const startLesson = async () => {
    const r = await sysAlert({
      title: "Leçon 3 · Au restaurant",
      message: t("« La cuenta, por favor. » 15 exercices, environ 5 minutes."),
      actions: [{ id: "later", label: "Plus tard", style: "cancel" }, { id: "go", label: "Commencer", bold: true }],
    });
    if (r === "go") void sysAlert({ title: "Micro indisponible", message: t("Hiboulingo a besoin du micro pour les exercices de prononciation. Autorisez l’accès dans Réglages.") });
  };
  let idx = 0;
  return (
    <DcScreen
      className="hb"
      tabs={<DcTabs accent="#58cc02" value={tab} onChange={setTab} tabs={[{ id: "learn", label: "Apprendre", icon: "home" }, { id: "league", label: "Ligues", icon: "trophy" }, { id: "me", label: "Profil", icon: "user" }]} />}
    >
      <header className="hb-top">
        <span className="hb-flag" aria-label="Espagnol"><svg width="30" height="22" viewBox="0 0 30 22" aria-hidden><rect width="30" height="22" rx="4" fill="#c60b1e" /><rect y="5.5" width="30" height="11" fill="#ffc400" /></svg></span>
        <span className="hb-stat off"><Flame on={false} /><b className="num">0</b></span>
        <span className="hb-stat gem"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M6 3h12l4 6-10 12L2 9z" fill="#1cb0f6" /><path d="M6 3l3 6h6l3-6M2 9h20M9 9l3 12 3-12" fill="none" stroke="#84d8ff" strokeWidth="1.2" /></svg><b className="num">240</b></span>
        <span className="hb-stat heart"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M12 21s-9-5.6-9-11.6A4.6 4.6 0 0112 7a4.6 4.6 0 019 2.4C21 15.4 12 21 12 21z" fill="#ff4b4b" /></svg><b className="num">5</b></span>
      </header>

      {tab === "learn" && (
        <>
          <section className="hb-lost">
            <Owl size={88} />
            <div>
              <b>{t("Série perdue : 41 jours")}</b>
              <p>{t("Le hibou n’est pas en colère. Il est déçu.")}</p>
              <button className="hb-btn ghost" onClick={() => void sysAlert({ title: "Pas assez de gemmes", message: t("Réparer la série coûte 350 gemmes. Vous en avez 240.") })}>Réparer la série</button>
            </div>
          </section>
          <p className="hb-remind">{t("Rappel d’hier, 20:02 : « C’est l’heure de ta leçon d’espagnol ! » Sans réponse.")}</p>
          {UNITS.map((u) => (
            <section key={u.n} className="hb-unit">
              <div className="hb-banner" style={{ background: u.color }}>
                <small>Section 1, unité {u.n}</small>
                <b>{u.title}</b>
                <span>{t(u.sub)}</span>
              </div>
              <div className="hb-path">
                {u.nodes.map((n, i) => {
                  const x = OFFSETS[idx++ % OFFSETS.length];
                  return (
                    <div key={i} className="hb-node-wrap" style={{ transform: `translateX(${x}px)` }}>
                      {n === "now" && <span className="hb-start">COMMENCER</span>}
                      <button
                        className={`hb-node ${n}`}
                        style={n === "done" || n === "now" ? { background: u.color } : undefined}
                        aria-label={n === "done" ? "Leçon terminée" : n === "now" ? "Leçon en cours, commencer" : n === "chest" ? "Coffre" : "Leçon verrouillée"}
                        aria-disabled={n === "locked"}
                        onClick={n === "now" ? () => void startLesson() : n === "chest" && u.n === 1 ? () => hud({ icon: "check", text: "Coffre déjà ouvert" }) : undefined}
                      >
                        {n === "chest" ? <svg width="30" height="26" viewBox="0 0 30 26" aria-hidden><rect x="2" y="8" width="26" height="16" rx="3" fill={u.n === 1 ? "#ffc800" : "#52656d"} /><path d="M2 12h26" stroke="#00000033" strokeWidth="2" /><rect x="12" y="10" width="6" height="7" rx="1.5" fill="#fff" opacity=".8" /></svg>
                          : n === "locked" ? <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6-4.5-4.1 6-.7z" fill="#52656d" /></svg>
                          : <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6-4.5-4.1 6-.7z" fill="#fff" /></svg>}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
          <section className="hb-phrase">
            <small>Phrase du jour</small>
            <b lang="es">¿Dónde está la sinergia?</b>
            <span>{t("Où est la synergie ?")}</span>
          </section>
        </>
      )}

      {tab === "league" && (
        <>
          <section className="hb-league">
            <svg width="76" height="84" viewBox="0 0 76 84" aria-hidden><path d="M38 2l34 12v26c0 20-15 34-34 42C19 74 4 60 4 40V14z" fill="#cd7f32" /><path d="M38 12l24 9v19c0 14-10 24-24 30-14-6-24-16-24-30V21z" fill="#e0a36a" /><path d="M38 26l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#fff" opacity=".9" /></svg>
            <b>Ligue Bronze</b>
            <p>{t("Relégué de la ligue Argent dimanche dernier. La semaine se termine demain.")}</p>
          </section>
          <div className="dc-group">
            {LEAGUE.map(([n, xp, c], i) => (
              <div key={n} className="dc-row"><span className="hb-rank num" style={{ color: i < 3 ? "#58cc02" : undefined }}>{i + 1}</span><Initials text={n.slice(0, 1).toUpperCase()} color={c} size={36} /><span className="grow"><b>{n}</b></span><span className="end num">{xp} XP</span></div>
            ))}
          </div>
          <p className="hb-zone">Zone de relégation</p>
          <div className="dc-group">
            <div className="dc-row hb-me"><span className="hb-rank num">28</span><Initials text="M" color="#58cc02" size={36} /><span className="grow"><b>Max</b><small>Vous</small></span><span className="end num">15 XP</span></div>
            <div className="dc-row"><span className="hb-rank num">29</span><Initials text="R" color="#a5a5a5" size={36} /><span className="grow"><b>Robert L.</b></span><span className="end num">0 XP</span></div>
            <div className="dc-row"><span className="hb-rank num">30</span><Initials text="S" color="#a5a5a5" size={36} /><span className="grow"><b>sergio.vacances</b></span><span className="end num">0 XP</span></div>
          </div>
        </>
      )}

      {tab === "me" && (
        <>
          <section className="hb-me-head">
            <span className="hb-av" aria-hidden>M</span>
            <b>Max</b>
            <small>{t("@maxou_hibou · Inscrit en octobre 2026")}</small>
            <p>{t("« Pour les vacances au soleil. Un jour. »")}</p>
          </section>
          <div className="hb-stats">
            {[["0", "Série actuelle"], ["41", "Record de série"], ["1 980", "XP au total"], ["Bronze", "Ligue"]].map(([v, l]) => (
              <span key={l}><b className="num">{v}</b><small>{l}</small></span>
            ))}
          </div>
          <h3 className="dc-sec">Activité</h3>
          <div className="dc-group">
            <div className="dc-row"><span className="grow"><b>Dernière leçon</b><small>Jeudi 26 novembre à 12:48 · Au restaurant, leçon 2</small></span></div>
            <div className="dc-row"><span className="grow"><b>Objectif quotidien</b><small>{t("10 minutes · atteint 41 jours de suite")}</small></span></div>
          </div>
          <h3 className="dc-sec">Amis</h3>
          <div className="dc-group">
            <div className="dc-row"><Initials text="J" color="#e5533d" size={36} /><span className="grow"><b>Jojo le Boss</b><small>{t("Anglais · série de 3 jours · « pour la femme parfaite »")}</small></span></div>
          </div>
          <h3 className="dc-sec">Succès</h3>
          <div className="hb-badges">
            {[["Infatigable", "41 jours de suite", "#ff9600"], ["Gourmet", "Unité « Au restaurant » commencée", "#ce82ff"], ["Pause déjeuner", "20 leçons entre 12 h et 14 h", "#1cb0f6"]].map(([n, d, c]) => (
              <span key={n} className="hb-badge"><i style={{ background: c }} aria-hidden /><b>{n}</b><small>{t(d)}</small></span>
            ))}
          </div>
        </>
      )}
    </DcScreen>
  );
}
