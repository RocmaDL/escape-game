"use client";

// Le journal local (La Voix de Valmont, bible §4.2 et §6.4). La une se construit UNIQUEMENT avec
// les articles déjà livrés par le serveur (state.items, site « La Voix de Valmont ») : ce sont les
// enveloppes qui décident de ce qui paraît sur la nuit et l’affaire ; cette appli n’écrit rien
// en dur à ce sujet. Toucher un article l’ouvre dans le Navigateur (#/navigateur/<id>).
// Autour : la météo du jour (9°, pluie, comme l’appli Météo), les rubriques, les éditions
// numériques (réservées aux abonnés) et les réglages de notifications.
// [Ajout] : quatre brèves d’ambiance de la semaine (marché de Noël place du Marché, travaux rue
// des Tanneurs, caisses automatiques d’Hyper Nordis, défaite de l’US Valmont), anodines.
import "./lavoix.css";
import { useState } from "react";
import type { ArticleItem } from "@/shared/types";
import { useGameMaybe } from "../../game";
import { go } from "../../router";
import { hud, sysAlert } from "../../ui/alert";
import { DcScreen, DcTabs, Glyph, t } from "./kit";
import type { DecorProps } from "./index";

type Tab = "une" | "journal" | "vous";
type Rub = "une" | "valmont" | "faits" | "eco" | "sports" | "sortir" | "deces";

const RUBS: { id: Rub; label: string; secs?: string[] }[] = [
  { id: "une", label: "À la une" },
  { id: "valmont", label: "Valmont", secs: ["Valmont", "Société", "Chiens perdus", "Insolite", "Horoscope"] },
  { id: "faits", label: "Faits divers", secs: ["Faits divers"] },
  { id: "eco", label: "Économie", secs: ["Économie"] },
  { id: "sports", label: "Sports", secs: ["Sports"] },
  { id: "sortir", label: "Sortir", secs: ["Sortir"] },
  { id: "deces", label: "Avis de décès", secs: [] },
];

interface Breve { id: string; section: string; title: string; lead: string; date: string; body: string[] }

const BREVES: Breve[] = [
  {
    id: "b-noel", section: "Valmont", date: "Jeudi 26 novembre",
    title: "Marché de Noël : les chalets s’installent place du Marché",
    lead: "Ouverture vendredi 4 décembre. Le vin chaud sera servi « sous abri », promet la mairie.",
    body: ["Vingt-deux chalets sont attendus place du Marché, du 4 au 27 décembre. La patinoire synthétique revient, « parce que la vraie fondait sous la pluie ».", "Nouveauté cette année : une allée couverte entre la fontaine et la boulangerie. Les commerçants saluent « un progrès humain »."],
  },
  {
    id: "b-tanneurs", section: "Valmont", date: "Mercredi 25 novembre",
    title: "Rue des Tanneurs : la circulation alternée prolongée jusqu’au 18 décembre",
    lead: "Les travaux sur le réseau d’eau ont pris du retard. « À cause de l’eau », précise le chantier.",
    body: ["Les feux provisoires installés à hauteur de la Résidence du Beffroi resteront en place trois semaines de plus. Le stationnement reste interdit côté pair.", "Les riverains sont invités à prévoir « quelques minutes de patience, et un parapluie »."],
  },
  {
    id: "b-nordis", section: "Économie", date: "Mardi 24 novembre",
    title: "Hyper Nordis teste les caisses automatiques",
    lead: "Six bornes en libre-service depuis lundi. Le message « article inattendu dans la zone d’ensachage » est déjà célèbre.",
    body: ["La direction du magasin promet « un passage en caisse deux fois plus rapide ». Une hôtesse reste présente « pour les articles inattendus », soit, selon nos observations, tous les articles."],
  },
  {
    id: "b-usv", section: "Sports", date: "Lundi 23 novembre",
    title: "Football : l’US Valmont s’incline 0-3 sous la pluie",
    lead: "« On a perdu, mais on a été mouillés avec dignité », résume l’entraîneur.",
    body: ["Sur une pelouse détrempée, les Valmontois ont encaissé trois buts en seconde période. Prochain match dimanche, à domicile. La météo annonce de la pluie."],
  },
];

const EDITIONS: { d: string; h: string }[] = [
  { d: "Ven. 27 nov.", h: "Marché de Noël : J−7" },
  { d: "Jeu. 26 nov.", h: "Les chalets s’installent place du Marché" },
  { d: "Mer. 25 nov.", h: "Rue des Tanneurs : les travaux prolongés" },
  { d: "Mar. 24 nov.", h: "Hyper Nordis passe aux caisses automatiques" },
  { d: "Lun. 23 nov.", h: "L’US Valmont coule sous la pluie" },
];

export default function LaVoixDecor({ args = [] }: DecorProps) {
  void args;
  const g = useGameMaybe();
  const [tab, setTab] = useState<Tab>("une");
  const [rub, setRub] = useState<Rub>("une");
  const [breve, setBreve] = useState<Breve | null>(null);
  const [notif, setNotif] = useState<Record<string, boolean>>({ info: true, faits: true, valmont: true, sports: false, horo: false });

  // Articles déjà dans le téléphone, du plus récent au plus ancien.
  const arts = g ? Object.values(g.state.items).filter((i): i is ArticleItem => i.kind === "article" && i.site === "La Voix de Valmont").sort((a, b) => b.t - a.t) : [];
  const cur = RUBS.find((r) => r.id === rub)!;
  const match = (sec: string) => !cur.secs || cur.secs.some((s) => sec.startsWith(s));
  const list = arts.filter((a) => match(a.section));
  const breves = BREVES.filter((b) => match(b.section));
  const [lead, ...rest] = list;
  const abo = () => void sysAlert({ title: "Réservé aux abonnés", message: t("L’édition numérique est incluse dans l’offre Intégrale."), actions: [{ id: "later", label: "Plus tard" }, { id: "offre", label: "Voir les offres", bold: true }] });

  return (
    <DcScreen
      className="lv"
      tabs={
        <DcTabs
          accent="#ff4d5e"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "une", label: "À la une", icon: "home" },
            { id: "journal", label: "Journal", icon: "book" },
            { id: "vous", label: "Pour vous", icon: "bell" },
          ]}
        />
      }
    >
      <header className="lv-mast">
        <b>La Voix <span>de Valmont</span></b>
        <div className="lv-sub"><span>samedi 28 novembre 2026</span><span className="lv-wx"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path d="M7 15.5a4 4 0 01-.5-8 5.5 5.5 0 0110.6 1.2A3.4 3.4 0 0117 15.5z" fill="#c9ced6" /><path d="M8.5 18l-1 2.5M12.5 18l-1 2.5M16.5 18l-1 2.5" stroke="#6ea8ff" strokeWidth="1.6" strokeLinecap="round" /></svg>9° · Pluie</span></div>
      </header>

      {tab === "une" && (
        <>
          <nav className="lv-rubs" aria-label="Rubriques">
            {RUBS.map((r) => <button key={r.id} aria-pressed={rub === r.id} onClick={() => setRub(r.id)}>{r.label}</button>)}
          </nav>
          {rub === "deces" ? (
            <p className="lv-empty">{t("Aucun avis publié pour le moment.")}</p>
          ) : (
            <>
              {lead && (
                <button className="lv-lead" onClick={() => go(`#/navigateur/${lead.id}`)}>
                  <small>{lead.section}</small>
                  <h2>{t(lead.title)}</h2>
                  {lead.lead && <p>{t(lead.lead)}</p>}
                  <span className="lv-meta">{lead.date}{lead.byline ? ` · ${lead.byline}` : ""}</span>
                </button>
              )}
              {rest.map((a) => (
                <button key={a.id} className="lv-item" onClick={() => go(`#/navigateur/${a.id}`)}>
                  <small>{a.section}</small>
                  <b>{t(a.title)}</b>
                  <span className="lv-meta">{a.date}</span>
                </button>
              ))}
              {breves.length > 0 && <h3 className="lv-h3">En bref</h3>}
              {breves.map((b) => (
                <button key={b.id} className="lv-item" onClick={() => setBreve(b)}>
                  <small>{b.section}</small>
                  <b>{t(b.title)}</b>
                  <span className="lv-meta">{b.date}</span>
                </button>
              ))}
              {!lead && breves.length === 0 && <p className="lv-empty">{t("Aucun article dans cette rubrique aujourd’hui.")}</p>}
            </>
          )}
        </>
      )}

      {tab === "journal" && (
        <>
          <h1 className="dc-h1 lv-serif">Le journal</h1>
          <button className="lv-today" onClick={abo}>
            <span className="lv-page big" aria-hidden><b>La Voix</b><i /><i /><i className="s" /><i /><i className="s" /></span>
            <span className="grow"><small>ÉDITION DU JOUR</small><b>Samedi 28 novembre</b><span>Réservée aux abonnés</span></span>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="#8e8e93" /><path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5" fill="none" stroke="#8e8e93" strokeWidth="2" /></svg>
          </button>
          <p className="dc-sec">Éditions précédentes</p>
          <div className="lv-grid">
            {EDITIONS.map((e) => (
              <button key={e.d} className="lv-ed" onClick={abo}>
                <span className="lv-page" aria-hidden><b>La Voix</b><em>{t(e.h)}</em><i /><i className="s" /><i /></span>
                <small>{e.d}</small>
              </button>
            ))}
          </div>
        </>
      )}

      {tab === "vous" && (
        <>
          <h1 className="dc-h1 lv-serif">Pour vous</h1>
          <div className="dc-group">
            <div className="dc-row"><span className="grow"><b>Ma ville</b><small>Valmont-sur-Deûle</small></span></div>
            <div className="dc-row"><span className="grow"><b>Abonnement</b><small>{t("Découverte · 3 articles offerts par mois")}</small></span><button className="lv-cta" onClick={abo}>Offres</button></div>
          </div>
          <p className="dc-sec">Notifications</p>
          <div className="dc-group">
            {([["info", "Alertes info"], ["faits", "Faits divers"], ["valmont", "Valmont"], ["sports", "Sports"], ["horo", "Horoscope"]] as const).map(([k, l]) => (
              <button key={k} className="dc-row" role="switch" aria-checked={notif[k]} onClick={() => { setNotif({ ...notif, [k]: !notif[k] }); hud({ icon: "bell", text: notif[k] ? "Notifications désactivées" : "Notifications activées" }); }}>
                <span className="grow"><b>{l}</b></span>
                <span className={`lv-sw${notif[k] ? " on" : ""}`} aria-hidden><i /></span>
              </button>
            ))}
          </div>
          <p className="dc-note">{t("Les alertes info s’affichent sur l’écran verrouillé, même en mode Concentration.")}</p>
        </>
      )}

      {breve && (
        <div className="dc-sheet-bg" onClick={() => setBreve(null)}>
          <div className="dc-sheet lv-art" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={breve.title}>
            <div className="dc-grab" />
            <small>{breve.section} · {breve.date}</small>
            <h2>{t(breve.title)}</h2>
            <p className="lv-chapo">{t(breve.lead)}</p>
            {breve.body.map((p, i) => <p key={i}>{t(p)}</p>)}
            <button className="lv-close" onClick={() => setBreve(null)}><Glyph name="back" size={18} color="#ff4d5e" />Retour à la une</button>
          </div>
        </div>
      )}
    </DcScreen>
  );
}
