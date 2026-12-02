"use client";

// Course à pied (Stravaille) : la résolution sportive de janvier 2026, abandonnée en mars.
// Bible : 42 pas par jour en moyenne (§2.4), Seb Five et Steven (§4.1, §5), « Tu manges bien au
// moins ? » de Maman (§9), Rachid maraîcher à vélo (§5), JB et le jargon Synergex (§9).
// [Ajout] : les cinq sorties de 2026 (4, 11, 25 janv., 15 févr., 8 mars « Je reprends lundi »,
// 1,2 km, il y a 265 jours), le Synergex Running Club créé par Steven en septembre, le défi de
// novembre à 0 / 50 km, l’abonnement Premium jamais résilié (7,99 € le 16, Crédit Nordique).
import "./stravaille.css";
import { useState } from "react";
import { sysAlert } from "../../ui/alert";
import { DcScreen, DcTabs, Glyph, Initials, t } from "./kit";
import type { DecorProps } from "./index";

interface Run {
  id: string;
  date: string;
  title: string;
  km: number;
  time: string;
  pace: string;
  kudos: number;
  desc?: string;
  comments: [who: string, color: string, when: string, text: string][];
}

/** Les sorties de Max en 2026, de la plus récente à la plus ancienne. */
const RUNS: Run[] = [
  {
    id: "r5", date: "Dimanche 8 mars 2026 à 10:37", title: "Je reprends lundi", km: 1.2, time: "11:58", pace: "9:58", kudos: 6,
    desc: "Point de côté au premier virage. Le reste du parcours était surfait.",
    comments: [
      ["Maman", "#c2185b", "8 mars", "Bravo mon loulou 🙏 Tu manges bien au moins ?"],
      ["Jojo le Boss", "#e5533d", "8 mars", "frérot c’est la distance canapé-frigo ça 😂"],
      ["Steven", "#2e7d32", "8 sept.", "Bravo Max ! La régularité, c’est la clé 🚀 Agree ? #mindset"],
    ],
  },
  { id: "r4", date: "Dimanche 15 février 2026 à 11:20", title: "Lendemain de Saint-Valentin", km: 1.5, time: "13:20", pace: "8:53", kudos: 4, desc: "Le fondant au chocolat était encore là.", comments: [["Camille", "#d81b60", "15 févr.", "Je t’ai vu passer sous la fenêtre. Tu marchais. ❤️"]] },
  { id: "r3", date: "Dimanche 25 janvier 2026 à 10:05", title: "Il pleut (évidemment)", km: 2.0, time: "16:30", pace: "8:15", kudos: 5, comments: [["Sébastien Caron", "#1565c0", "25 janv.", "Max t’es chaud jeudi ?"]] },
  { id: "r2", date: "Dimanche 11 janvier 2026 à 10:12", title: "Ça pique", km: 2.6, time: "19:55", pace: "7:40", kudos: 7, comments: [] },
  { id: "r1", date: "Dimanche 4 janvier 2026 à 9:48", title: "Résolution 2026", km: 3.1, time: "22:40", pace: "7:19", kudos: 11, desc: "Première sortie de l’année. Objectif : un semi en juin.", comments: [["Maman", "#c2185b", "4 janv.", "Il fait froid mets un bonnet 🙏🙏"]] },
];

const FEED = [
  { who: "Steven", color: "#2e7d32", when: "Dimanche 22 novembre à 8:15 · Valmont-sur-Deûle", title: "Run matinal avant le brunch 🚀 #mindset #grind", sport: "Course", stats: [["Distance", "5,02 km"], ["Allure", "5:19 /km"], ["Temps", "26:42"]], kudos: 9 },
  { who: "Rachid Benali", color: "#558b2f", when: "Samedi 21 novembre à 7:40 · Bondues", title: "Au marché, avec les poireaux", sport: "Vélo", stats: [["Distance", "18,4 km"], ["Dénivelé", "42 m"], ["Temps", "52:10"]], kudos: 6 },
  { who: "Jean-Baptiste Hautecœur", color: "#455a64", when: "Mardi 24 novembre à 6:45 · Lille", title: "Running = leadership. On aligne les foulées.", sport: "Course", stats: [["Distance", "8,10 km"], ["Allure", "5:02 /km"], ["Temps", "40:50"]], kudos: 14 },
  { who: "Sébastien Caron", color: "#1565c0", when: "Jeudi 26 novembre à 19:30 · Valmont-sur-Deûle", title: "Five du jeudi (on était 9)", sport: "Football", stats: [["Temps", "1 h 02"], ["Calories", "640"], ["Effort", "Élevé"]], kudos: 3 },
] as const;

const LEADERS: [string, string, string][] = [["Steven", "#2e7d32", "32,4 km"], ["Jean-Baptiste Hautecœur", "#455a64", "18,1 km"], ["Nadège", "#8e24aa", "11,0 km"], ["Kelly", "#f9a825", "0,8 km"], ["Max Duroc", "#fc5200", "0,0 km"]];
const MONTHS: [string, number][] = [["J", 7.7], ["F", 1.5], ["M", 1.2], ["A", 0], ["M", 0], ["J", 0], ["J", 0], ["A", 0], ["S", 0], ["O", 0], ["N", 0]];

type Tab = "home" | "rec" | "groups" | "you";
const km = (n: number) => n.toFixed(2).replace(".", ",");

function RouteMap({ k }: { k: number }) {
  // Boucle sur les berges de la Deûle, plus courte à chaque sortie.
  const s = Math.max(0.42, k / 3.1);
  return (
    <svg className="st-map" viewBox="0 0 360 190" aria-hidden>
      <rect width="360" height="190" fill="#e9e5dc" />
      <rect x="60" y="30" width="230" height="120" rx="18" fill="#cfe3b9" />
      <path d="M-10 170C60 150 120 175 190 160S320 120 370 135" fill="none" stroke="#a9cbe8" strokeWidth="16" />
      <path d="M0 60H360M40 0V190M310 0V190M0 120H60" stroke="#fff" strokeWidth="5" />
      <g transform={`translate(180 95) scale(${s}) translate(-180 -95)`}>
        <path d="M180 150C120 152 82 128 92 92S160 38 222 52S292 126 236 146C214 152 198 150 180 150Z" fill="none" stroke="#fc5200" strokeWidth={4 / s} strokeLinejoin="round" />
        <circle cx="180" cy="150" r={6 / s} fill="#2e7d32" stroke="#fff" strokeWidth={2 / s} />
      </g>
    </svg>
  );
}

export default function StravailleDecor({ args = [] }: DecorProps) {
  void args;
  const [tab, setTab] = useState<Tab>("home");
  const [run, setRun] = useState<Run | null>(null);
  const onTab = (v: Tab) => {
    if (v === "rec") void sysAlert({ title: "Position indisponible", message: t("Stravaille n’obtient pas de signal GPS. Réessayez à l’extérieur.") });
    else setTab(v);
  };
  return (
    <DcScreen
      className="st"
      tabs={<DcTabs accent="#fc5200" value={tab} onChange={onTab} tabs={[{ id: "home", label: "Accueil", icon: "home" }, { id: "rec", label: "Enregistrer", icon: "record" }, { id: "groups", label: "Groupes", icon: "people" }, { id: "you", label: "Vous", icon: "user" }]} />}
    >
      <header className="st-head">
        <h1>{tab === "home" ? "Accueil" : tab === "groups" ? "Groupes" : "Vous"}</h1>
        <Glyph name="search" size={24} color="#fff" />
        <span className="st-bell"><Glyph name="bell" size={24} color="#fff" /><i>2</i></span>
      </header>

      {tab === "home" && (
        <>
          <div className="st-nudge">
            <b>{t("Ça fait 265 jours, Max.")}</b>
            <p>{t("Votre dernière activité date du 8 mars. Une petite sortie de 10 minutes pour reprendre ?")}</p>
          </div>
          <div className="st-card st-chal">
            <span className="st-chal-ic" aria-hidden><Glyph name="trophy" size={26} color="#fc5200" /></span>
            <span className="grow">
              <b>Défi de novembre : 50 km</b>
              <span className="st-bar" aria-hidden><i style={{ width: "0%" }} /></span>
              <small>0 / 50 km · 2 jours restants</small>
            </span>
          </div>
          {FEED.map((f) => (
            <article key={f.who} className="st-card st-post">
              <div className="st-who"><Initials text={f.who.split(" ").map((w) => w[0]).join("").slice(0, 2)} color={f.color} size={40} /><span className="grow"><b>{f.who}</b><small>{f.when}</small></span></div>
              <h3>{t(f.title)}</h3>
              <div className="st-stats">{f.stats.map(([k, v]) => <span key={k}><small>{k}</small><b className="num">{v}</b></span>)}</div>
              {f.sport !== "Football" && <RouteMap k={f.sport === "Vélo" ? 3.1 : 2.6} />}
              <p className="st-kudos">{f.kudos} kudos</p>
            </article>
          ))}
        </>
      )}

      {tab === "groups" && (
        <>
          <div className="st-card st-club">
            <span className="st-club-logo" aria-hidden>SRC</span>
            <b>Synergex Running Club</b>
            <small>Course · 12 membres · Valmont-sur-Deûle</small>
            <p>{t("Créé par Steven le 14 septembre. « On court ensemble, on performe ensemble 🚀 » Sortie chaque jeudi à 12:30 sur le parvis de la Synergie.")}</p>
            <span className="dc-pill st-joined">Membre</span>
          </div>
          <h3 className="dc-sec">Classement de la semaine</h3>
          <div className="dc-group">
            {LEADERS.map(([n, c, d], i) => (
              <div key={n} className={`dc-row${n === "Max Duroc" ? " st-me" : ""}`}>
                <span className="st-rank num">{i === LEADERS.length - 1 ? 12 : i + 1}</span>
                <Initials text={n.split(" ").map((w) => w[0]).join("").slice(0, 2)} color={c} size={32} />
                <span className="grow"><b>{n}</b></span>
                <span className="end num">{d}</span>
              </div>
            ))}
          </div>
          <h3 className="dc-sec">Défis</h3>
          <div className="dc-group">
            <div className="dc-row"><span className="grow"><b>Défi de novembre : 50 km</b><small>0 %</small></span></div>
            <div className="dc-row"><span className="grow"><b>Défi de janvier : 4 sorties</b><small>{t("3 / 4 · Terminé le 31 janvier")}</small></span></div>
          </div>
        </>
      )}

      {tab === "you" && (
        <>
          <div className="st-me-head">
            <Initials text="MD" color="#fc5200" size={72} />
            <span className="grow"><b>Max Duroc</b><small>Valmont-sur-Deûle, Hauts-de-France</small><small><b className="num">14</b> abonnés · <b className="num">9</b> abonnements</small></span>
          </div>
          <div className="st-prem"><Glyph name="bolt" size={18} color="#fff" /><span className="grow"><b>Premium</b><small>{t("Abonné depuis le 16 janvier 2026 · 7,99 € par mois")}</small></span></div>
          <div className="st-card">
            <div className="st-week"><span><small>Cette semaine</small><b className="num">0,0 km</b></span><span><small>Temps</small><b className="num">0 h 0 min</b></span><span><small>Dénivelé</small><b className="num">0 m</b></span></div>
            <div className="st-chart" aria-label="Kilomètres par mois en 2026">
              {MONTHS.map(([m, v], i) => (
                <span key={i}><i style={{ height: `${Math.max(2, (v / 7.7) * 100)}%`, opacity: v ? 1 : 0.35 }} /><small>{m}</small></span>
              ))}
            </div>
            <p className="dc-note">{t("2026 : 5 activités · 10,4 km · 1 h 24 min")}</p>
          </div>
          <h3 className="dc-sec">Activités</h3>
          {RUNS.map((r) => (
            <button key={r.id} className="st-card st-act" onClick={() => setRun(r)}>
              <small>{r.date}</small>
              <b>{t(r.title)}</b>
              <div className="st-stats"><span><small>Distance</small><b className="num">{km(r.km)} km</b></span><span><small>Allure</small><b className="num">{r.pace} /km</b></span><span><small>Temps</small><b className="num">{r.time}</b></span></div>
            </button>
          ))}
        </>
      )}

      {run && (
        <div className="dc-sheet-bg" onClick={() => setRun(null)}>
          <div className="dc-sheet st-detail" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={run.title}>
            <div className="dc-grab" />
            <RouteMap k={run.km} />
            <div className="st-d-body">
              <small>{run.date} · Berges de la Deûle</small>
              <h2>{t(run.title)}</h2>
              {run.desc && <p>{t(run.desc)}</p>}
              <div className="st-grid">
                {[["Distance", `${km(run.km)} km`], ["Allure moy.", `${run.pace} /km`], ["Temps", run.time], ["Dénivelé", "4 m"], ["Calories", `${Math.round(run.km * 68)}`], ["Pas", `${Math.round(run.km * 1420)}`]].map(([k, v]) => (
                  <span key={k}><small>{k}</small><b className="num">{v}</b></span>
                ))}
              </div>
              <p className="st-kudos">{run.kudos} kudos · {run.comments.length} commentaire{run.comments.length > 1 ? "s" : ""}</p>
              {run.comments.map(([w, c, d, txt], i) => (
                <div key={i} className="st-com"><Initials text={w.split(" ").map((x) => x[0]).join("").slice(0, 2)} color={c} size={34} /><span className="grow"><b>{w}</b> <small>{d}</small><p>{t(txt)}</p></span></div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DcScreen>
  );
}
