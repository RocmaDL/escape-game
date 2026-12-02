"use client";

// Trains régionaux (Trains du Nord). Bible §7 : la braderie de Lille avec Jojo, sam. 5 sept.
// 2026 (moules-frites et vinyle). [Ajout] : le trajet favori Valmont-sur-Deûle → Lille Flandres
// (Max va au bureau en Clio, il ne prend le train que pour Lille), la grille des départs du
// samedi, le 7:48 supprimé, le train supplémentaire de la braderie, la carte de réduction expirée
// trois jours avant, l’aller-retour de décembre 2024. Les départs suivent l’heure de la fiction.
// Appli de décor : rien qui ressemble à une énigme, ni code ni référence de billet.
import "./trains.css";
import { useState } from "react";
import { fmtClock } from "@/shared/fiction-date";
import { fictionMin, useGame, useTicker } from "../../game";
import { hud } from "../../ui/alert";
import { DcScreen, DcTabs, euros, Glyph, t } from "./kit";
import type { DecorProps } from "./index";

const FROM = "Valmont-sur-Deûle";
const TO = "Lille Flandres";
/** Arrêts et minutes depuis le départ. */
const STOPS: [string, number][] = [[FROM, 0], ["Wambrechies", 7], ["Marquette-lez-Lille", 13], ["Saint-André-lez-Lille", 18], [TO, 24]];
/** Particularités de la grille du samedi (minutes depuis minuit). */
const STATUS: Record<number, { cancel?: true; late?: number }> = { [7 * 60 + 48]: { cancel: true }, [8 * 60 + 18]: { late: 12 }, [9 * 60 + 48]: { late: 5 } };
/** Départs du samedi : xx:18 et xx:48, de 6:18 à 21:48. */
const GRID = Array.from({ length: 32 }, (_, i) => 6 * 60 + 18 + i * 30);
const PRICE = 6.4;

interface Leg { from: string; to: string; dep: string; arr: string; note?: string }
interface Trip { id: string; date: string; title: string; legs: Leg[]; pax: string[]; total: number }
const PAST: Trip[] = [
  { id: "braderie", date: "Sam. 5 sept. 2026", title: "Aller-retour Lille Flandres", pax: ["Maxime Duroc", "Jordan Vasseur"], total: 4 * PRICE,
    legs: [{ from: FROM, to: TO, dep: "9:12", arr: "9:36", note: "Train supplémentaire Braderie" }, { from: TO, to: FROM, dep: "19:40", arr: "20:04" }] },
  { id: "dec24", date: "Sam. 14 déc. 2024", title: "Aller-retour Lille Flandres", pax: ["Maxime Duroc"], total: 2 * 6.2,
    legs: [{ from: FROM, to: TO, dep: "14:18", arr: "14:42" }, { from: TO, to: FROM, dep: "18:35", arr: "18:59" }] },
];

const LINES = [
  { n: "1", name: "Valmont-sur-Deûle ↔ Lille Flandres", state: "Perturbé", tone: "warn", text: "Samedi 28 novembre : suppressions ponctuelles faute de personnel. Le train de 7:48 ne circule pas. Pluie : ralentissements possibles entre Wambrechies et Marquette-lez-Lille." },
  { n: "2", name: "Lille Flandres ↔ Roubaix ↔ Tourcoing", state: "Normal", tone: "ok", text: "Trafic normal." },
  { n: "3", name: "Lille Flandres ↔ Arras", state: "Travaux", tone: "info", text: "Week-end des 28 et 29 novembre : autocars de remplacement entre Douai et Arras." },
  { n: "4", name: "Valmont-sur-Deûle ↔ Armentières", state: "Normal", tone: "ok", text: "Trafic normal." },
];

type Tab = "rechercher" | "billets" | "trafic" | "compte";
type Dep = { dep: number; cancel?: true; late?: number; voie: number };

export default function TrainsDecor({ args = [] }: DecorProps) {
  void args;
  const g = useGame();
  useTicker(20_000);
  const now = fictionMin(g.state, g.now());
  const [tab, setTab] = useState<Tab>("rechercher");
  const [searched, setSearched] = useState(false);
  const [dep, setDep] = useState<Dep | null>(null);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [seg, setSeg] = useState<"avenir" | "passes">("avenir");
  const deps: Dep[] = GRID.filter((m) => m >= now).slice(0, searched ? 8 : 3).map((m) => ({ dep: m, voie: m % 60 === 18 ? 1 : 2, ...STATUS[m] }));

  return (
    <DcScreen className="tn" tabs={<DcTabs accent="#6f9bff" value={tab} onChange={setTab} tabs={[
      { id: "rechercher", label: "Rechercher", icon: "search" },
      { id: "billets", label: "Mes billets", icon: "ticket" },
      { id: "trafic", label: "Infos trafic", icon: "info" },
      { id: "compte", label: "Compte", icon: "user" },
    ]} />}>
      {tab === "rechercher" && (
        <>
          <header className="tn-hero">
            <span className="tn-brand"><TrainGlyph />Trains du Nord</span>
            <div className="tn-form">
              <div className="tn-f"><small>Départ</small><b>{FROM}</b></div>
              <div className="tn-f"><small>Arrivée</small><b>{TO}</b></div>
              <span className="tn-swap" aria-hidden><Glyph name="arrows" size={18} color="#1b3a8a" /></span>
              <div className="tn-f2"><span><small>Date</small><b>{t("Aujourd’hui, dès maintenant")}</b></span><span><small>Voyageurs</small><b>1 adulte</b></span></div>
              <button className="tn-go" onClick={() => setSearched(true)}>Rechercher</button>
            </div>
          </header>
          <h2 className="tn-h2">{searched ? "Prochains départs" : "Trajet favori"}</h2>
          <p className="tn-route">{FROM} → {TO}</p>
          <div className="dc-group">
            {deps.length === 0 && <div className="dc-row"><span className="grow"><b>Plus de départ aujourd’hui</b></span></div>}
            {deps.map((d) => (
              <button key={d.dep} className={`dc-row tn-dep${d.cancel ? " off" : ""}`} onClick={() => setDep(d)}>
                <span className="tn-time num"><b>{fmtClock(d.dep)}</b><small>{fmtClock(d.dep + 24)}</small></span>
                <span className="grow"><b className={d.cancel ? "tn-bad" : d.late ? "tn-warn" : "tn-ok"}>{d.cancel ? "Supprimé" : d.late ? `Retard ${d.late} min` : "À l’heure"}</b><small>{d.cancel ? "Faute de personnel" : `Direct · 24 min · voie ${d.voie}`}</small></span>
                <span className="end num">{d.cancel ? "" : euros(PRICE)}</span>
              </button>
            ))}
          </div>
          {!searched && <button className="tn-more" onClick={() => setSearched(true)}>Voir tous les départs</button>}
        </>
      )}

      {tab === "billets" && (
        <>
          <h1 className="dc-h1">Mes billets</h1>
          <div className="dc-seg"><button aria-selected={seg === "avenir"} onClick={() => setSeg("avenir")}>À venir</button><button aria-selected={seg === "passes"} onClick={() => setSeg("passes")}>Passés</button></div>
          {seg === "avenir" ? (
            <div className="tn-empty">
              <Glyph name="ticket" size={44} color="#3a3a3c" />
              <b>Aucun voyage à venir</b>
              <small>Vos billets apparaîtront ici.</small>
              <button className="tn-go" onClick={() => setTab("rechercher")}>Réserver un trajet</button>
            </div>
          ) : PAST.map((p) => (
            <button key={p.id} className="tn-trip" onClick={() => setTrip(p)}>
              <span className="tn-trip-h"><small>{p.date}</small><em>Terminé</em></span>
              <b>{p.title}</b>
              {p.legs.map((l, i) => <span key={i} className="tn-leg num">{l.dep} {l.from} → {l.arr} {l.to}</span>)}
              <small>{p.pax.length} voyageur{p.pax.length > 1 ? "s" : ""} · {euros(p.total)}</small>
            </button>
          ))}
        </>
      )}

      {tab === "trafic" && (
        <>
          <h1 className="dc-h1">Infos trafic</h1>
          {LINES.map((l) => (
            <div key={l.n} className="tn-line">
              <span className="tn-ln">{l.n}</span>
              <span className="grow"><b>{l.name}</b><em className={`tn-${l.tone}`}>{l.state}</em><p>{t(l.text)}</p></span>
            </div>
          ))}
          <p className="dc-note">{t("Mise à jour à 7:00. Pensez à vérifier votre train avant de partir.")}</p>
        </>
      )}

      {tab === "compte" && (
        <>
          <div className="tn-me"><span className="tn-av">MD</span><span><b>Maxime Duroc</b><small>max.duroc@gmaille.fr</small></span></div>
          <p className="dc-sec">Carte de réduction</p>
          <div className="tn-card"><b>Carte Liberté Nord</b><small>−25 % sur tous les trajets régionaux</small><em>{t("Expirée le 2 septembre 2026")}</em></div>
          <button className="tn-more" onClick={() => hud({ icon: "info", text: "Renouvellement : 49,00 €", sub: "Disponible en gare" })}>Renouveler ma carte</button>
          <p className="dc-sec">Voyageurs enregistrés</p>
          <div className="dc-group">
            <div className="dc-row"><span className="grow"><b>Maxime Duroc</b><small>Titulaire du compte</small></span></div>
            <div className="dc-row"><span className="grow"><b>Jordan Vasseur</b><small>Ajouté le 5 sept. 2026</small></span></div>
          </div>
          <p className="dc-sec">Préférences</p>
          <div className="dc-group">
            <div className="dc-row"><span className="grow"><b>Paiement</b><small>Crédit Nordique ·· 4417</small></span></div>
            <div className="dc-row"><span className="grow"><b>Alertes du trajet favori</b><small>Activées · retards et suppressions</small></span></div>
          </div>
        </>
      )}

      {dep && (
        <div className="dc-sheet-bg" onClick={() => setDep(null)}>
          <div className="dc-sheet tn-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`Train de ${fmtClock(dep.dep)}`}>
            <div className="dc-grab" />
            <b className="tn-s-t num">{fmtClock(dep.dep)} · {FROM} → {TO}</b>
            {dep.cancel
              ? <p className="tn-banner bad">{t("Ce train est supprimé faute de personnel. Prenez le train suivant.")}</p>
              : dep.late ? <p className="tn-banner warn">{t(`Retard estimé : ${dep.late} min. Nous vous prions de nous excuser.`)}</p> : null}
            <ol className="tn-stops">
              {STOPS.map(([s, m]) => <li key={s} className={dep.cancel ? "off" : ""}><span className="num">{fmtClock(dep.dep + m + (dep.late ?? 0))}</span><i aria-hidden /><b>{s}</b></li>)}
            </ol>
            {!dep.cancel && <button className="tn-go wide" onClick={() => hud({ icon: "bell", text: "Alerte activée", sub: `Train de ${fmtClock(dep.dep)}` })}>Suivre ce train</button>}
          </div>
        </div>
      )}

      {trip && (
        <div className="dc-sheet-bg" onClick={() => setTrip(null)}>
          <div className="dc-sheet tn-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Billet">
            <div className="dc-grab" />
            <div className="tn-ticket">
              <span className="tn-tk-h"><TrainGlyph /><b>Billet électronique</b><em>Utilisé</em></span>
              <small>{trip.date}</small>
              {trip.legs.map((l, i) => (
                <div key={i} className="tn-tk-leg"><span className="num"><b>{l.dep}</b>{l.from}</span><span className="num"><b>{l.arr}</b>{l.to}</span>{l.note && <em>{l.note}</em>}</div>
              ))}
              <div className="tn-tk-pax">{trip.pax.map((p) => <span key={p}>{p} · Plein tarif</span>)}</div>
              <Barcode seed={trip.id.length * 7 + trip.pax.length} />
              <small>{euros(trip.total)} · payé par carte</small>
            </div>
          </div>
        </div>
      )}
    </DcScreen>
  );
}

function TrainGlyph() {
  return <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M7 3h10a3 3 0 013 3v9a3 3 0 01-2.2 2.9L20 21h-2.5l-2-3h-7l-2 3H4l2.2-3.1A3 3 0 014 15V6a3 3 0 013-3zm0 3v4h10V6zm1 7a1.3 1.3 0 100 2.6A1.3 1.3 0 008 13zm8 0a1.3 1.3 0 100 2.6 1.3 1.3 0 000-2.6z" fill="currentColor" /></svg>;
}

/** Code 2D décoratif d’un billet déjà utilisé (motif pseudo-aléatoire, aucun chiffre). */
function Barcode({ seed }: { seed: number }) {
  let x = seed;
  const cells: [number, number][] = [];
  for (let r = 0; r < 21; r++) for (let c = 0; c < 21; c++) {
    x = (x * 9301 + 49297) % 233280;
    const corner = (r < 6 && c < 6) || (r < 6 && c > 14) || (r > 14 && c < 6);
    if (!corner && x / 233280 > 0.52) cells.push([r, c]);
  }
  const finder = (cx: number, cy: number) => <g key={`${cx}-${cy}`}><rect x={cx} y={cy} width="6" height="6" fill="none" stroke="#000" strokeWidth="1" transform="translate(.5 .5)" /><rect x={cx + 2} y={cy + 2} width="3" height="3" /></g>;
  return (
    <svg className="tn-code" viewBox="0 0 22 22" width="150" height="150" aria-label="Code du billet (utilisé)" role="img">
      <rect width="22" height="22" fill="#fff" />
      <g fill="#000">{cells.map(([r, c]) => <rect key={`${r}-${c}`} x={c + 0.5} y={r + 0.5} width="1" height="1" />)}{finder(0, 0)}{finder(15, 0)}{finder(0, 15)}</g>
    </svg>
  );
}
