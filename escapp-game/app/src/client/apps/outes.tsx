"use client";

// OùT’es (parodie de Localiser) : carte dessinée de Valmont, personnes, appareils et objets
// de Max avec leur dernière position, fiche de chaque élément, onglet Moi. Contenu servi
// par le serveur (item « findmy », extra/perso.ts). Route : #/outes/<onglet>/<id>.
import "./outes.css";
import { useState } from "react";
import type { FindItem, Spot } from "@/shared/perso";
import { fmtList } from "@/shared/fiction-date";
import { useGame } from "../game";
import { back, go } from "../router";
import { hud, sysAlert } from "../ui/alert";
import { TabBar, Toggle } from "../ui/ios";
import { StatusBar } from "../ui/common";
import { Sym, symOf } from "../ui/sym";
import { persoItem } from "./perso-kit";

type Tab = "personnes" | "appareils" | "objets" | "moi";
const TITLES: Record<Tab, string> = { personnes: "Personnes", appareils: "Appareils", objets: "Objets", moi: "Moi" };
const ME = { x: 50, y: 47 };

const when = (s: Spot) => (s.when === "live" ? "Maintenant" : fmtList(s.when));
const dist = (s: Spot) => {
  const km = Math.hypot(s.x - ME.x, (s.y - ME.y) * 0.8) * 0.12;
  return km < 0.1 ? "Avec vous" : `${km.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} km`;
};

export function OutesApp({ args = [] }: { args?: string[] }) {
  const { state } = useGame();
  const data = persoItem(state, "findmy", "findmy");
  const tab: Tab = (["personnes", "appareils", "objets", "moi"] as Tab[]).includes(args[0] as Tab) ? (args[0] as Tab) : "appareils";
  const list: Spot[] = data ? (tab === "personnes" ? data.people : tab === "objets" ? data.objects : tab === "appareils" ? data.devices : []) : [];
  const sel = list.find((s) => s.id === args[1]);
  const pins = data ? (tab === "moi" ? [] : list) : [];
  return (
    <div className="screen ot">
      <div className="ot-top"><StatusBar /></div>
      <OtMap data={data} pins={pins} sel={sel} tab={tab} />
      <section className={`ot-sheet${sel ? " detail" : ""}`}>
        <span className="ot-grab" aria-hidden />
        {sel ? <Detail s={sel} tab={tab} /> : tab === "moi" ? <Me /> : <List list={list} tab={tab} />}
      </section>
      <TabBar<Tab>
        tabs={(Object.keys(TITLES) as Tab[]).map((t) => ({ id: t, label: TITLES[t], icon: <TabIc t={t} /> }))}
        value={tab}
        onChange={(t) => back(`#/outes/${t}`)}
        accent="#30d158"
      />
    </div>
  );
}

function OtMap({ data, pins, sel, tab }: { data?: FindItem; pins: Spot[]; sel?: Spot; tab: Tab }) {
  return (
    <div className="ot-map" role="img" aria-label="Carte de Valmont-sur-Deûle">
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
        <rect width="100" height="100" fill="#2a2f36" />
        <path d="M-5 78 C 20 70, 30 86, 52 80 S 85 66, 105 72" fill="none" stroke="#2f4f6f" strokeWidth="5" />
        <path d="M0 52 H100 M0 30 H100 M28 0 V100 M64 0 V100 M8 0 L46 100 M80 0 L58 100" stroke="#3d434c" strokeWidth="1.6" />
        <path d="M0 64 H100 M0 14 H100 M44 0 V100 M86 0 V100" stroke="#353a42" strokeWidth=".8" />
        <rect x="66" y="31" width="10" height="8" rx="1" fill="#3a3540" />
        <rect x="6" y="40" width="12" height="9" rx="2" fill="#2f3d2f" />
        {data?.landmarks.map((l) => (
          <text key={l.name} x={l.x < 30 ? l.x - 4 : l.x > 70 ? l.x + 4 : l.x} y={l.y + 6} fontSize="2.6" textAnchor={l.x < 30 ? "start" : l.x > 70 ? "end" : "middle"} fill="#8b93a3">{l.name}</text>
        ))}
        {tab !== "moi" && <circle cx={ME.x} cy={ME.y} r="1.6" fill="#0a84ff" stroke="#fff" strokeWidth=".6" />}
      </svg>
      {pins.map((p) => (
        <button
          key={p.id}
          className={`ot-pin${sel?.id === p.id ? " on" : ""}${p.offline ? " off" : ""}`}
          style={{ left: `${p.x}%`, top: `${p.y}%`, ["--c" as string]: p.color ?? "#30d158" }}
          onClick={() => go(`#/outes/${tab}/${p.id}`)}
          aria-label={p.name}
        >
          <span><SpotIcon icon={p.icon} size={18} /></span>
        </button>
      ))}
      {tab === "moi" && <span className="ot-me" style={{ left: `${ME.x}%`, top: `${ME.y}%` }} aria-hidden />}
    </div>
  );
}

function List({ list, tab }: { list: Spot[]; tab: Tab }) {
  return (
    <>
      <h1 className="ot-h">{TITLES[tab]}</h1>
      <div className="ot-list">
        {list.map((s) => (
          <button key={s.id} className="ot-row" onClick={() => go(`#/outes/${tab}/${s.id}`)}>
            <span className="ot-av" style={{ background: s.color ?? "#3a3a3c" }}><SpotIcon icon={s.icon} size={22} /></span>
            <span className="grow">
              <b>{s.name}</b>
              <small>{s.where}</small>
              <small className="ot-when">{s.offline ? "Hors ligne · " : ""}{when(s)}</small>
            </span>
            <span className="muted ot-dist">{dist(s)}</span>
          </button>
        ))}
        {tab === "objets" && <p className="ot-foot">Les objets avec une balise OùT’es apparaissent ici.</p>}
        {tab === "personnes" && <p className="ot-foot">Ces personnes partagent leur position avec vous.</p>}
      </div>
    </>
  );
}

function Detail({ s, tab }: { s: Spot; tab: Tab }) {
  const [lost, setLost] = useState(false);
  const isMe = s.id === "phone";
  const sound = () => {
    if (isMe) return void sysAlert({ title: "Ce jPhone", message: "Vous l’avez déjà en main." });
    if (s.offline) return void sysAlert({ title: "Impossible d’émettre un son", message: `« ${s.name} » est hors ligne. Le son sera émis à sa prochaine connexion.` });
    hud({ icon: "bell", text: "Son en cours", sub: s.name });
  };
  return (
    <>
      <div className="ot-dhead">
        <span className="ot-av big" style={{ background: s.color ?? "#3a3a3c" }}><SpotIcon icon={s.icon} size={28} /></span>
        <div className="grow">
          <h1>{s.name}</h1>
          <small>{s.where}</small>
          <small className="ot-when">{s.offline ? "Hors ligne · " : ""}{when(s)}{s.note ? ` · ${s.note}` : ""}</small>
        </div>
        <button className="ot-x" onClick={() => back(`#/outes/${tab}`)} aria-label="Fermer"><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
      </div>
      <div className="ot-acts">
        <button onClick={() => go("#/mapz")}><b><Sym name="car" size={20} /></b>Itinéraire<small>{dist(s)}</small></button>
        {tab === "personnes" ? (
          <button onClick={() => void sysAlert({ title: "Notifications", message: `Vous serez averti quand ${s.name} quitte ce lieu.` })}><b><Sym name="bell" size={20} /></b>M’avertir<small>Ajouter</small></button>
        ) : (
          <button onClick={sound}><b><Sym name="speaker" size={20} /></b>Faire sonner<small>{s.offline ? "Hors ligne" : "Désactivé"}</small></button>
        )}
      </div>
      {s.battery !== undefined && (
        <div className="group ot-gap"><div className="cell"><span className="grow t">Batterie</span><span className="muted num">{s.battery} %</span></div></div>
      )}
      {tab !== "personnes" && !isMe && (
        <div className="group ot-gap">
          <div className="cell">
            <span className="grow"><span className="t">Marquer comme perdu</span><span className="s">Verrouille l’appareil et affiche un message</span></span>
            <Toggle label="Marquer comme perdu" on={lost} onChange={(v) => { setLost(v); if (v) hud({ icon: "lock", text: "Mode Perdu activé" }); }} />
          </div>
        </div>
      )}
      {tab === "personnes" && (
        <div className="group ot-gap">
          <button className="cell" onClick={() => void sysAlert({ title: `Arrêter de partager avec ${s.name} ?`, message: "Nuage+ est inaccessible pour le moment.", actions: [{ id: "ok", label: "OK" }] })}>
            <span className="grow t ot-red">Arrêter de partager ma position</span>
          </button>
        </div>
      )}
    </>
  );
}

function Me() {
  const [share, setShare] = useState(true);
  const [ask, setAsk] = useState(true);
  return (
    <>
      <h1 className="ot-h">Moi</h1>
      <div className="group">
        <div className="cell"><span className="grow"><span className="t">Ma position</span><span className="s">Commissariat central</span></span></div>
        <div className="cell"><span className="grow t">Partager ma position</span><Toggle label="Partager ma position" on={share} onChange={setShare} /></div>
        <div className="cell"><span className="grow t">Autoriser les demandes d’ami</span><Toggle label="Autoriser les demandes d’ami" on={ask} onChange={setAsk} /></div>
      </div>
      <p className="ot-foot">Votre position est partagée avec ❤️ Camille et Maman 🙏.</p>
    </>
  );
}

const TAB_D: Record<Tab, string> = {
  personnes: "M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0M16 10.5a2.8 2.8 0 100-5.6M18 20a5 5 0 00-3-4.6",
  appareils: "M3.5 5.5h13v9h-13zM1.5 17h17M18.5 8.5h4v10h-4z",
  objets: "M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17zM12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z",
  moi: "M12 11.5a4 4 0 100-8 4 4 0 000 8zM4.5 20.5a7.5 7.5 0 0115 0",
};
function TabIc({ t }: { t: Tab }) {
  return <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden><path d={TAB_D[t]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

/** Initiale d’une personne en texte ; l’emoji d’un appareil ou d’un objet devient un pictogramme. */
function SpotIcon({ icon, size }: { icon: string; size: number }) {
  return /\p{Extended_Pictographic}/u.test(icon) ? <Sym name={symOf(icon)} size={size} /> : <>{icon}</>;
}
