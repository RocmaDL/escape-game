"use client";

// Magasin d’applis du jPhone (jStore). Repris de la bible : stockage plein à 98 %, surtout des
// photos de Biscotte (§2.7) ; compte Nuage+ max.duroc@gmaille.fr ; la lampe Wizh « jour 47 »
// (§7, n° 54) ; les vocaux de 4 minutes de Camille ; les deux appels du dentiste (§1.2) ;
// la notification d’allumage « 9 mises à jour disponibles » (audit 01, §3.1).
// [Ajout] : numéros de version, tailles, notes de version, recherches récentes, la répartition
// du stockage (jPhone 12 de 64 Go). Appli de décor : un seul écran crédible.
import "./jstore.css";
import { useState, type ReactNode } from "react";
import type { AppId } from "@/shared/types";
import { APP_NAMES, AppIcon } from "../../ui/icons";
import { go } from "../../router";
import { sysAlert } from "../../ui/alert";
import { DcScreen, DcTabs, Glyph, t } from "./kit";
import type { DecorProps } from "./index";

type Tab = "today" | "jeux" | "applis" | "search";
type Ic = AppId | { ini: string; color: string };

interface Upd { id: AppId; name: string; v: string; size: string; age: string; note: string }

const UPDATES: Upd[] = [
  { id: "hiboulingo", name: "Hiboulingo", v: "7.12.0", size: "148,2 Mo", age: "Il y a 1 j", note: "Le hibou est encore plus déçu. Rappels plus fréquents, et plus personnels." },
  { id: "whatsup", name: "WhatsUp", v: "24.23.1", size: "211,7 Mo", age: "Il y a 1 j", note: "Les messages vocaux de plus de 4 minutes peuvent maintenant être écoutés en vitesse ×2." },
  { id: "instagrim", name: "Instagrim", v: "352.0", size: "389,4 Mo", age: "Il y a 2 j", note: "Les stories publiées en rafale sont désormais regroupées. Merci de votre patience." },
  { id: "mapz", name: "Mapz", v: "6.4", size: "96,1 Mo", age: "Il y a 2 j", note: "Nouvel affichage des trajets à pied. La pluie est maintenant prévue sur tout l’itinéraire." },
  { id: "candycrouche", name: "Candy Crouche", v: "1.290.3", size: "302,8 Mo", age: "Il y a 3 j", note: "15 nouveaux niveaux. Les vies se rechargent toujours à la même vitesse." },
  { id: "linkedout", name: "LinkedOut", v: "9.1.4", size: "174,0 Mo", age: "Il y a 3 j", note: "Célébrez les arrivées, les départs et tout ce qu’il y a entre les deux." },
  { id: "ubaireats", name: "Ubair Eats", v: "6.188", size: "158,9 Mo", age: "Il y a 4 j", note: "Vos restaurants habituels s’affichent en premier. Nous savons." },
  { id: "spotifaille", name: "Spotifaille", v: "9.0.12", size: "121,3 Mo", age: "Il y a 4 j", note: "Votre récap de l’année arrive bientôt. Préparez-vous." },
  { id: "creditnord", name: "Crédit Nordique", v: "4.3.1", size: "88,6 Mo", age: "Il y a 6 j", note: "Corrections de bugs et améliorations des performances." },
];

const RECENT: Upd[] = [
  { id: "tchims", name: "Tchims", v: "5.2", size: "", age: "Il y a 1 sem.", note: "Les administrateurs peuvent désormais désactiver un compte plus rapidement." },
  { id: "trains", name: "Trains du Nord", v: "3.8", size: "", age: "Il y a 1 sem.", note: "Les suppressions de trains sont annoncées plus tôt. Et avec plus d’assurance." },
  { id: "doctoliste", name: "Doctoliste", v: "12.4", size: "", age: "Il y a 2 sem.", note: "Rappels de rendez-vous par notification et par SMS. Et par téléphone, chez certains dentistes." },
];

const APPS_TOP: { ic: Ic; name: string; sub: string; inst: "open" | "cloud" | "get"; id?: AppId }[] = [
  { ic: "whatsup", name: "WhatsUp", sub: "Réseaux sociaux", inst: "open", id: "whatsup" },
  { ic: "instagrim", name: "Instagrim", sub: "Photo et vidéo", inst: "open", id: "instagrim" },
  { ic: { ini: "W", color: "#2fb7ec" }, name: "Wizh", sub: "Tout à petit prix. Livraison en 7 à 47 jours", inst: "cloud" },
  { ic: "ubaireats", name: "Ubair Eats", sub: "Repas livrés", inst: "open", id: "ubaireats" },
  { ic: "bonrecoin", name: "Le Bon Recoin", sub: "Petites annonces", inst: "open", id: "bonrecoin" },
  { ic: { ini: "VM", color: "#0b7285" }, name: "Valmont Mobilité", sub: "Bus et tram de Valmont", inst: "get" },
  { ic: { ini: "HN", color: "#d9480f" }, name: "Hyper Nordis", sub: "Courses et carte de fidélité", inst: "get" },
  { ic: { ini: "NS", color: "#0ca678" }, name: "Mutuelle Nord-Sourire", sub: "Remboursements", inst: "get" },
];

const GAMES_TOP: { ic: Ic; name: string; sub: string; inst: "open" | "get"; id?: AppId }[] = [
  { ic: "candycrouche", name: "Candy Crouche", sub: "Puzzle", inst: "open", id: "candycrouche" },
  { ic: { ini: "CJ", color: "#495057" }, name: "Chats Qui Jugent : le jeu", sub: "Ils vous regardent. Vous perdez.", inst: "get" },
  { ic: { ini: "VQ", color: "#7048e8" }, name: "Valmont Memes : le quiz", sub: "Quiz", inst: "get" },
];

const SEARCHES: Record<string, AppId[]> = {
  "lampe chat": [],
  "compteur de cafés": [],
  "réveil impossible à ignorer": ["horloge"],
  "espagnol facile": ["hiboulingo"],
  "reprendre la course": ["stravaille"],
};

function Icon({ ic, size = 62 }: { ic: Ic; size?: number }) {
  if (typeof ic === "string") return <span className="js-ic" style={{ width: size, height: size }}><AppIcon id={ic} /></span>;
  return <span className="js-ic js-ini" style={{ width: size, height: size, background: ic.color, fontSize: size * 0.32 }}>{ic.ini}</span>;
}

export default function JStoreDecor({ args = [] }: DecorProps) {
  const [tab, setTab] = useState<Tab>("today");
  const [acct, setAcct] = useState(args[0] === "compte");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [q, setQ] = useState<string | null>(null);

  const full = async () => {
    const r = await sysAlert({
      title: "Espace insuffisant",
      message: t("Impossible de télécharger. Le stockage du jPhone est plein (98 %). Vous pouvez gérer votre stockage dans Réglages."),
      actions: [{ id: "ok", label: "OK" }, { id: "reg", label: "Réglages", bold: true }],
    });
    if (r === "reg") go("#/reglages");
  };
  const pill = (inst: "open" | "cloud" | "get" | "upd", id?: AppId) =>
    inst === "cloud" ? (
      <button className="js-cloud" aria-label="Télécharger à nouveau" onClick={() => void full()}><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden><path d="M7 18.5a4.5 4.5 0 01-.6-9 6 6 0 0111.5 1.3A3.9 3.9 0 0117.5 18.5z" fill="none" stroke="#0a84ff" strokeWidth="1.8" /><path d="M12 10.5v6m-2.5-2.5L12 16.5l2.5-2.5" fill="none" stroke="#0a84ff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
    ) : (
      <button className="js-pill" onClick={() => (inst === "open" && id ? go(`#/${id}`) : void full())}>{inst === "open" ? "OUVRIR" : inst === "upd" ? "METTRE À JOUR" : "OBTENIR"}</button>
    );

  const head = (title: string, date = true) => (
    <header className="js-head">
      <span className="grow">{date && <small>SAMEDI 28 NOVEMBRE</small>}<h1>{title}</h1></span>
      <button className="js-me" aria-label="Compte, 9 mises à jour" onClick={() => setAcct(true)}><span>MD</span><b>9</b></button>
    </header>
  );

  return (
    <DcScreen
      className="js"
      tabs={
        <DcTabs
          accent="#0a84ff"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "today", label: "Aujourd’hui", icon: "doc" },
            { id: "jeux", label: "Jeux", icon: "trophy" },
            { id: "applis", label: "Applis", icon: "library" },
            { id: "search", label: "Rechercher", icon: "search" },
          ]}
        />
      }
    >
      {tab === "today" && (
        <>
          {head("Aujourd’hui")}
          <button className="js-story js-st-storage" onClick={() => void full()}>
            <small>ASTUCE DU JOUR</small>
            <b>{t("Votre jPhone est presque plein")}</b>
            <span className="js-bar" aria-hidden><i style={{ width: "80%" }} /><i style={{ width: "15%" }} /><i style={{ width: "3%" }} /></span>
            <span>{t("Photos 51,2 Go · Applis 9,8 Go · Système 1,7 Go. Libérez de l’espace en quelques gestes.")}</span>
          </button>
          <div className="js-story js-st-owl">
            <small>APPLI DU JOUR</small>
            <b>Cinq minutes par jour</b>
            <span>{t("Une langue de plus, un hibou de moins à décevoir.")}</span>
            <div className="js-strip"><Icon ic="hiboulingo" size={48} /><span className="grow"><b>Hiboulingo</b><small>Apprendre une langue</small></span>{pill("open", "hiboulingo")}</div>
          </div>
          <div className="js-story js-st-list">
            <small>NOS FAVORIS</small>
            <b>Bien finir l’année</b>
            {([["stravaille", "Stravaille", "Reprendre en douceur"], ["doctoliste", "Doctoliste", "Prendre soin de soi"], ["bonrecoin", "Le Bon Recoin", "Vider ses placards"]] as const).map(([id, n, s]) => (
              <div key={id} className="js-strip"><Icon ic={id} size={48} /><span className="grow"><b>{n}</b><small>{s}</small></span>{pill("open", id)}</div>
            ))}
          </div>
          <div className="js-story js-st-candy">
            <small>JEU DU JOUR</small>
            <b>Les vies se rechargent. Lentement.</b>
            <div className="js-strip"><Icon ic="candycrouche" size={48} /><span className="grow"><b>Candy Crouche</b><small>Puzzle</small></span>{pill("open", "candycrouche")}</div>
          </div>
        </>
      )}

      {tab === "jeux" && (
        <>
          {head("Jeux")}
          <p className="js-sec">Vos jeux</p>
          {GAMES_TOP.slice(0, 1).map((g) => <Row key={g.name} ic={g.ic} name={g.name} sub="Dernière partie : jeudi" btn={pill("open", g.id)} />)}
          <p className="js-sec">Top gratuit</p>
          {GAMES_TOP.map((g, i) => <Row key={g.name} rank={i + 1} ic={g.ic} name={g.name} sub={t(g.sub)} btn={pill(g.inst, g.id)} />)}
        </>
      )}

      {tab === "applis" && (
        <>
          {head("Applis")}
          <p className="js-sec">Top gratuit</p>
          {APPS_TOP.map((a, i) => <Row key={a.name} rank={i + 1} ic={a.ic} name={a.name} sub={t(a.sub)} btn={pill(a.inst, a.id)} />)}
        </>
      )}

      {tab === "search" && (
        <>
          {head("Rechercher", false)}
          <div className="js-field"><Glyph name="search" size={18} color="#8e8e93" /><span>{q ?? "Jeux, applis, articles et plus"}</span>{q && <button onClick={() => setQ(null)} aria-label="Effacer">×</button>}</div>
          {q === null ? (
            <>
              <p className="js-sec">Recherches récentes</p>
              <div className="js-sugg">
                {Object.keys(SEARCHES).map((s) => (
                  <button key={s} onClick={() => setQ(s)}><Glyph name="search" size={16} color="#8e8e93" /><span>{s}</span></button>
                ))}
              </div>
            </>
          ) : SEARCHES[q]?.length ? (
            SEARCHES[q].map((id) => <Row key={id} ic={id} name={APP_NAMES[id]} sub="Installée" btn={pill("open", id)} />)
          ) : (
            <p className="js-empty">{t(`Aucun résultat pour « ${q} ».`)}</p>
          )}
        </>
      )}

      {acct && (
        <div className="dc-sheet-bg" onClick={() => setAcct(false)}>
          <div className="dc-sheet js-acct" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Compte">
            <div className="js-acct-h"><b>Compte</b><button onClick={() => setAcct(false)}>OK</button></div>
            <div className="dc-group">
              <div className="dc-row"><span className="js-av">MD</span><span className="grow"><b>Max Duroc</b><small>max.duroc@gmaille.fr</small></span><Glyph name="chevron" size={16} color="#636366" /></div>
            </div>
            <div className="dc-group" style={{ marginTop: 14 }}>
              {["Achats", "Abonnements", "Notifications"].map((l) => <div key={l} className="dc-row"><span className="grow"><b>{l}</b></span><Glyph name="chevron" size={16} color="#636366" /></div>)}
            </div>
            <div className="js-uh"><b>Mises à jour disponibles</b><button onClick={() => void full()}>Tout mettre à jour</button></div>
            {UPDATES.map((u) => (
              <div key={u.id} className="js-upd">
                <div className="js-upd-t"><Icon ic={u.id} size={56} /><span className="grow"><b>{u.name}</b><small>{u.age}</small></span>{pill("upd")}</div>
                <p className={open[u.id] ? "" : "clip"}>{t(u.note)}</p>
                {open[u.id] ? <small className="js-ver">Version {u.v} · {u.size}</small> : <button className="js-plus" onClick={() => setOpen({ ...open, [u.id]: true })}>plus</button>}
              </div>
            ))}
            <div className="js-uh"><b>Mises à jour récentes</b></div>
            {RECENT.map((u) => (
              <div key={u.id} className="js-upd">
                <div className="js-upd-t"><Icon ic={u.id} size={56} /><span className="grow"><b>{u.name}</b><small>{u.age}</small></span>{pill("open", u.id)}</div>
                <p>{t(u.note)}</p>
                <small className="js-ver">Version {u.v}</small>
              </div>
            ))}
          </div>
        </div>
      )}
    </DcScreen>
  );
}

function Row({ ic, name, sub, btn, rank }: { ic: Ic; name: string; sub: string; btn: ReactNode; rank?: number }) {
  return (
    <div className="js-row">
      <Icon ic={ic} size={62} />
      {rank !== undefined && <span className="js-rank num">{rank}</span>}
      <span className="grow"><b>{name}</b><small>{sub}</small></span>
      {btn}
    </div>
  );
}
