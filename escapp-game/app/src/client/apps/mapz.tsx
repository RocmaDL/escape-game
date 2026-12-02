"use client";

// Mapz (parodie de Plans) : carte plein écran de Valmont-sur-Deûle dessinée en SVG,
// déplacement et zoom, feuille du bas à trois hauteurs, recherche, fiche de lieu,
// historique animé de la nuit. Les adresses ne viennent que du serveur (recherche).
// [Social 2] Domicile (Résidence du Beffroi), favoris, récents, guides, avis de Max, historique
// des trajets sur des mois (bible §7 et §8.1), fiche de lieu servie par le serveur (note, avis,
// horaires, téléphone, site). Verrous (bible §10.1, audit 04 §3) : aucune heure de départ ni
// d’arrivée pour la nuit du 27 au 28, rien d’horodaté entre 0:30 et 7:00, jamais le Burger
// Titan ni son adresse dans les favoris, les récents ou les guides.
import "./sysapps.css";
import "./mapz.css";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GpsItem, SearchResult } from "@/shared/types";
import { useGame, useView } from "../game";
import { go } from "../router";
import { StatusBar } from "../ui/common";
import { Ico } from "../ui/icons";
import { Sym, symOf } from "../ui/sym";
import { reducedMotion, SearchField } from "../ui/ios";
import { actionSheet, hud, sysAlert } from "../ui/alert";
import { SafeImg, T } from "./social-ui";

const W = 1000;
const H = 1600;
const toWorld = (x: number, y: number) => ({ X: x * 10, Y: y * 16 });

// Points d’intérêt dessinés (sans adresse : la fiche vient de la recherche serveur).
const POIS: { id: string; q: string; label: string; x: number; y: number; glyph: string; color: string }[] = [
  { id: "burger", q: "burger titan", label: "Burger Titan", x: 58, y: 40, glyph: "🍔", color: "#ff9f0a" },
  { id: "colombiere", q: "colombiere", label: "Domaine de la Colombière", x: 14, y: 72, glyph: "🏰", color: "#bf5af2" },
  { id: "magnolias", q: "magnolias", label: "Allée des Magnolias", x: 82, y: 22, glyph: "📍", color: "#8e8e93" },
  { id: "chu", q: "chu urgences", label: "CHU de Valmont", x: 66, y: 64, glyph: "🏥", color: "#ff453a" },
  { id: "synergie", q: "synergie", label: "Tour Synergie", x: 30, y: 30, glyph: "🏢", color: "#64d2ff" },
  { id: "famiglia", q: "famiglia", label: "La Famiglia Corleoni", x: 24, y: 48, glyph: "🍝", color: "#ff9f0a" },
  { id: "golf", q: "golf", label: "Golf de Valmont", x: 88, y: 60, glyph: "⛳", color: "#30d158" },
  { id: "chicha", q: "chicha", label: "Chicha Royale", x: 50, y: 18, glyph: "💨", color: "#8e8e93" },
  { id: "domicile", q: "domicile", label: "Domicile", x: 35, y: 61, glyph: "🏠", color: "#0a84ff" },
];
const HERE = toWorld(44, 55); // commissariat : position actuelle

// Trajet de la nuit (Max s’est perdu : boucle au sud-est), jusqu’à la perte du signal.
const TRIP: [number, number][] = [
  [140, 1152], [150, 1060], [210, 1000], [320, 990], [420, 1060], [520, 1170], [640, 1250], [760, 1240], [800, 1150],
  [760, 1060], [690, 1000], [700, 900], [760, 820], [800, 700], [790, 580], [760, 500], [740, 448],
];
const LOST = { X: 740, Y: 448 };

/** Raccourci vers un lieu : la fiche (adresse comprise) vient toujours de la recherche serveur. */
type Spot = { id: string; q: string; title: string; sub: string; glyph: string; color: string };
const spot = (id: string, q: string, title: string, sub: string, glyph: string, color: string): Spot => ({ id, q, title, sub, glyph, color });

const FAVS: Spot[] = [
  spot("domicile", "domicile", "Domicile", "Résidence du Beffroi", "🏠", "#0a84ff"),
  spot("synergie", "synergie", "Travail", "Tour Synergie", "💼", "#5e5ce6"),
  spot("maman", "maman", "Maman", "Rue du Marché", "🙏", "#cc79a7"),
  spot("chu", "chu urgences", "Camille", "CHU (travail)", "❤️", "#ff453a"),
  spot("martine", "martine jojo", "Jojo", "Chez Martine", "🤙", "#ffb340"),
];

// Récents : pas d’heure, pas de Burger Titan (bible §8.4 et §10.1). « 15 allée des Magnolias »
// a été tapé à 0:29 (bible) : l’heure n’est pas affichée, seule la veille l’est.
const RECENTS: Spot[] = [
  spot("magnolias", "magnolias", "15 allée des Magnolias", "Hier", "📍", "#8e8e93"),
  spot("colombiere", "colombiere", "Domaine de la Colombière", "Hier · Synergie Disco Night", "🏰", "#bf5af2"),
  spot("martine", "martine jojo", "31 rue Jean-Jaurès", "Hier · chez Martine", "🏠", "#ffb340"),
  spot("disco", "disco paillettes", "Disco & Paillettes", "Hier · retrait des lunettes", "🪩", "#c2407a"),
  spot("self", "self tour", "Le Self de la Tour", "Hier", "🍽️", "#8e8e93"),
  spot("dentiste", "dentiste yazidi", "Cabinet du Dr El Yazidi", "Jeudi · rendez-vous 14:30", "🦷", "#64d2ff"),
  spot("kebab", "kebab bosphore", "Kebab Le Bosphore", "Dimanche", "🥙", "#ff9f0a"),
  spot("veto", "veterinaire", "Clinique des 4 pattes", "La semaine dernière", "🐾", "#30d158"),
  spot("levain", "boulangerie levain", "Au Levain de Valmont", "La semaine dernière", "🥖", "#c27a1d"),
];

const GUIDES: { title: string; sub: string; color: string; glyph: string; spots: Spot[] }[] = [
  {
    title: "Restos pour un dîner avec Camille", sub: "3 lieux · 0 visité", color: "#c2407a", glyph: "🕯️",
    spots: [
      spot("ptitbeffroi", "ptit beffroi", "Le P’tit Beffroi", "Cuisine du Nord · le fondant de la Saint-Valentin", "🍲", "#c27a1d"),
      spot("famiglia", "famiglia", "La Famiglia Corleoni", "Traiteur italien · « un jour, sur place »", "🍝", "#ff9f0a"),
      spot("friterie", "friterie momo", "Friterie Chez Momo", "Plan B, ou plan A", "🍟", "#ffd60a"),
    ],
  },
  {
    title: "Quand Camille est de garde", sub: "3 lieux", color: "#5e5ce6", glyph: "🌙",
    spots: [
      spot("friterie", "friterie momo", "Friterie Chez Momo", "Jusqu’à 22:30", "🍟", "#ffd60a"),
      spot("kebab", "kebab bosphore", "Kebab Le Bosphore", "Jusqu’à 4:00", "🥙", "#ff9f0a"),
      spot("hyper", "hyper nordis", "Hyper Nordis", "Pâtes au beurre, rayon 7", "🛒", "#ff375f"),
    ],
  },
  {
    title: "Endroits où j’ai perdu mes clés", sub: "4 lieux", color: "#8e8e93", glyph: "🔑",
    spots: [
      spot("synergie", "synergie", "Tour Synergie", "Dans le tiroir du bureau, deux fois", "🏢", "#64d2ff"),
      spot("domicile", "domicile", "Domicile", "Dans la porte, côté extérieur", "🏠", "#0a84ff"),
      spot("friterie", "friterie momo", "Friterie Chez Momo", "Momo les a gardées une semaine", "🍟", "#ffd60a"),
      spot("garage", "garage deule", "Garage Deûle Auto", "Sur le contact de la Clio", "🔧", "#8e8e93"),
    ],
  },
];

/** Avis laissés par Max (les mêmes que dans les fiches servies par le serveur, world.ts). */
const CONTRIB: { s: Spot; stars: number; text: string; at: string }[] = [
  { s: spot("kebab", "kebab bosphore", "Kebab Le Bosphore", "", "🥙", "#ff9f0a"), stars: 5, text: "M’a sauvé la vie en 2019. Et en 2021. Et dimanche dernier.", at: "il y a 6 jours" },
  { s: spot("self", "self tour", "Le Self de la Tour", "", "🍽️", "#8e8e93"), stars: 1, text: "La soupe change de nom, pas de couleur.", at: "il y a 8 mois" },
  { s: spot("synergie", "synergie", "Tour Synergie (Synergex)", "", "🏢", "#64d2ff"), stars: 2, text: "L’ascenseur fait une annonce de motivation à chaque étage. Je travaille au 4e.", at: "il y a 1 an" },
  { s: spot("commissariat", "commissariat", "Commissariat central de Valmont", "", "🚓", "#0a84ff"), stars: 2, text: "Venu déclarer le vol de mon vélo. Accueil correct. Machine à café en panne.", at: "il y a 2 ans" },
  { s: spot("garage", "garage deule", "Garage Deûle Auto", "", "🔧", "#8e8e93"), stars: 3, text: "Devis clair : 340 €. Je reviendrai. Un jour.", at: "il y a 2 ans" },
];

/** Historique des trajets. Le vendredi s’arrête au Domaine de la Colombière : la nuit n’a ni heure
 *  de départ ni heure d’arrivée (seule la story de Kelly donne le départ, bible §10.1). */
type TripRow = { from: string; to: string; when?: string; info?: string; night?: boolean };
const TRIPS: { day: string; rows: TripRow[] }[] = [
  {
    day: "Hier · vendredi 27 novembre",
    rows: [
      { night: true, from: "Domaine de la Colombière", to: "Signal perdu", info: "Heure de départ non enregistrée · 1 h 05 de conduite" },
      { from: "Tour Synergie", to: "Domaine de la Colombière", when: "19:36 → 20:02", info: "Arrêts : rue Jean-Jaurès, Clos des Mésanges" },
      { from: "Disco & Paillettes", to: "Tour Synergie", when: "13:08 → 13:17" },
      { from: "Tour Synergie", to: "Disco & Paillettes", when: "12:49 → 12:58", info: "Retrait d’une réservation" },
      { from: "Domicile", to: "Tour Synergie", when: "8:41 → 8:59" },
    ],
  },
  {
    day: "Jeudi 26 novembre",
    rows: [
      { from: "Tour Synergie", to: "Domicile", when: "18:31 → 18:50" },
      { from: "Cabinet du Dr El Yazidi", to: "Tour Synergie", when: "15:06 → 15:19" },
      { from: "Tour Synergie", to: "Cabinet du Dr El Yazidi", when: "14:12 → 14:24" },
      { from: "Domicile", to: "Tour Synergie", when: "8:44 → 9:02" },
    ],
  },
  { day: "Mercredi 25 novembre", rows: [{ from: "Tour Synergie", to: "Domicile", when: "18:36 → 18:55" }, { from: "Domicile", to: "Tour Synergie", when: "8:47 → 9:05" }] },
  { day: "Mardi 24 novembre", rows: [{ from: "Tour Synergie", to: "Domicile", when: "18:44 → 19:01" }, { from: "Domicile", to: "Tour Synergie", when: "8:04 → 8:27", info: "Ralentissements sur le pont" }] },
  { day: "Lundi 23 novembre", rows: [{ from: "Tour Synergie", to: "Domicile", when: "18:40 → 18:58" }, { from: "Domicile", to: "Tour Synergie", when: "8:37 → 8:54" }] },
  { day: "Dimanche 22 novembre", rows: [{ from: "Kebab Le Bosphore", to: "Domicile", when: "21:41 → 21:49" }, { from: "Domicile", to: "Kebab Le Bosphore", when: "21:12 → 21:20" }] },
  {
    day: "Trajets importants",
    rows: [
      { from: "Valmont", to: "Saint-Valery-sur-Somme", when: "23 mai 2026", info: "1 h 50 · les 31 ans de Camille" },
      { from: "Valmont", to: "Biarritz", when: "12 juillet 2025", info: "9 h 50 · deux pauses" },
      { from: "Valmont", to: "Bruges", when: "24 mai 2025", info: "1 h 20" },
      { from: "Rue de Lille", to: "Rue des Tanneurs", when: "31 août 2024", info: "4 allers-retours · emménagement" },
      { from: "Valmont", to: "Vallon-Pont-d’Arc", when: "20 juillet 2024", info: "8 h 40 en Clio" },
      { from: "Valmont", to: "Wimereux", when: "9 mai 2024", info: "1 h 35" },
      { from: "Rue de Lille", to: "CHU de Valmont", when: "14 février 2024", info: "Départ 2:41" },
      { from: "Valmont", to: "Roubaix", when: "29 novembre 2023", info: "25 min · les 89 ans de Mamie" },
    ],
  },
];
const PLACES_OFTEN: { s: Spot; n: string }[] = [
  { s: spot("synergie", "synergie", "Tour Synergie", "", "🏢", "#64d2ff"), n: "1 974 visites depuis 2017" },
  { s: spot("domicile", "domicile", "Domicile", "", "🏠", "#0a84ff"), n: "Depuis septembre 2024" },
  { s: spot("maman", "maman", "Maman", "", "🙏", "#cc79a7"), n: "112 visites" },
  { s: spot("kebab", "kebab bosphore", "Kebab Le Bosphore", "", "🥙", "#ff9f0a"), n: "31 visites" },
];

type Sheet = "s" | "m" | "l";
type Mode =
  | { k: "home" }
  | { k: "results" }
  | { k: "place"; p: SearchResult; route?: boolean }
  | { k: "trip" }
  | { k: "trips" }
  | { k: "guide"; i: number }
  | { k: "contrib" };

export function MapzApp({ sub }: { sub?: string }) {
  const { state, act } = useGame();
  const gps = state.items.gps as GpsItem | undefined;
  useView("gps");
  const [mode, setMode] = useState<Mode>(sub === "trajet" ? { k: "trip" } : { k: "home" });
  const [sheet, setSheet] = useState<Sheet>("m");
  const [q, setQ] = useState("");
  const [res, setRes] = useState<SearchResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [vb, setVb] = useState({ x: 0, y: 260, w: W, h: W * 2 });
  const [follow, setFollow] = useState(0); // déclenche un recentrage

  useEffect(() => {
    if (sub === "trajet") setMode({ k: "trip" });
  }, [sub]);

  useEffect(() => {
    if (q.trim().length < 2) {
      setRes(null);
      return;
    }
    setSearching(true);
    const t = setTimeout(async () => {
      const r = await act({ type: "search", app: "mapz", q });
      setSearching(false);
      if (r.ok) setRes(r.data as SearchResult[]);
    }, 250);
    return () => clearTimeout(t);
  }, [q, act]);

  const focusOn = (X: number, Y: number, zoomW = 600) => {
    setVb((v) => {
      const ratio = v.h / v.w;
      const w = zoomW;
      const h = w * ratio;
      return { x: X - w / 2, y: Y - h * 0.38, w, h };
    });
    setFollow((f) => f + 1);
  };

  const pick = (r: SearchResult) => {
    setMode({ k: "place", p: r });
    setSheet("m");
    setRes(null);
    setQ("");
    (document.activeElement as HTMLElement | null)?.blur?.();
    void act({ type: "view", ref: `place:${r.id}` });
    const x = Number(r.extra?.x);
    const y = Number(r.extra?.y);
    if (!Number.isNaN(x) && !Number.isNaN(y)) focusOn(x * 10, y * 16);
  };

  /** Ouvre un lieu connu : la fiche vient de la recherche serveur (jamais d’adresse côté client). */
  const openSpot = async (s: { id: string; q: string }) => {
    const r = await act({ type: "search", app: "mapz", q: s.q });
    const hit = r.ok ? (r.data as SearchResult[]).find((x) => x.id === s.id) : undefined;
    if (hit) pick(hit);
    else void sysAlert({ title: "Lieu introuvable", message: "Mapz n’a pas pu charger ce lieu. Réessayez dans un instant." });
  };
  const tapHere = () => void openSpot({ id: "commissariat", q: "commissariat" });

  const openTrip = () => {
    setMode({ k: "trip" });
    setSheet("m");
    setVb({ x: 40, y: 330, w: 920, h: 920 * (vb.h / vb.w) });
    setFollow((f) => f + 1);
  };

  const placeSel = mode.k === "place" ? mode.p : null;
  return (
    <div className="screen mz">
      <MapCanvas vb={vb} setVb={setVb} follow={follow} onPoi={(p) => void openSpot(p)} onHere={tapHere} selected={placeSel?.id} trip={mode.k === "trip"} route={mode.k === "place" && mode.route ? placeSel : null} />
      <div className="mz-top"><StatusBar /></div>
      <div className="mz-ctrls">
        <button aria-label="Ma position" onClick={() => focusOn(HERE.X, HERE.Y, 520)}><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path d="M21 3L3 10.5l7.5 2.9L13.4 21z" fill="currentColor" /></svg></button>
        <button aria-label="Vue d’ensemble" onClick={() => setVb({ x: 0, y: 200, w: W, h: W * (vb.h / vb.w) })}><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg></button>
      </div>

      <BottomSheet value={sheet} onChange={setSheet}>
        {(mode.k === "home" || mode.k === "results") && (
          <>
            <SearchField value={q} onChange={(v) => { setQ(v); setMode({ k: "results" }); }} placeholder="Rechercher dans Mapz" onFocus={() => { setSheet("l"); setMode({ k: "results" }); }} />
            {mode.k === "results" && q.trim().length >= 2 ? (
              <div className="mz-list">
                {searching && !res && <p className="small pad">Recherche…</p>}
                {res && res.length === 0 && <p className="mz-empty">Aucun résultat pour « {q} ».<small>Vérifiez l’orthographe, ou cherchez une adresse, un commerce, une catégorie.</small></p>}
                {res?.map((r) => (
                  <button key={r.id} className="mz-row" onClick={() => pick(r)}>
                    <span className="mz-pin" style={{ background: r.place?.color ?? POIS.find((p) => p.id === r.id)?.color ?? "#ff453a" }}>{r.place?.glyph ? <Sym name={symOf(r.place.glyph)} size={16} /> : <Ico name="pin" size={16} />}</span>
                    <span className="grow"><b>{r.title}</b><small className="mz-sub">{r.subtitle}{r.place?.rating ? ` · ${r.place.rating.toFixed(1).replace(".", ",")} ★` : ""}</small></span>
                  </button>
                ))}
              </div>
            ) : (
              <>
                {mode.k === "results" && (
                  <div className="mz-chips">
                    {([["fork-knife", "Restaurants", "restaurant traiteur"], ["wineglass", "Bars", "bar"], ["cross", "Hôpitaux", "hopital"], ["pill", "Pharmacies", "pharmacie"], ["building", "Bureaux", "bureau"]] as const).map(([e, l, qq]) => (
                      <button key={l} onClick={() => setQ(qq)}><span><Sym name={e} size={15} /></span>{l}</button>
                    ))}
                  </div>
                )}
                <h3 className="mz-h">Favoris</h3>
                <div className="mz-favs">
                  {FAVS.map((f) => (
                    <button key={f.title} onClick={() => void openSpot(f)}><span style={{ background: f.color }}><Sym name={symOf(f.glyph)} size={26} /></span><b>{f.title}</b><small>{f.sub}</small></button>
                  ))}
                  <button onClick={() => void sysAlert({ title: "Ajouter un favori", message: "Recherchez un lieu, puis touchez « Plus » sur sa fiche." })}><span style={{ background: "#3a3a3c" }}>＋</span><b>Ajouter</b><small> </small></button>
                </div>
                <h3 className="mz-h">Récents</h3>
                <div className="mz-list grouped">
                  <button className="mz-row hot" onClick={() => setMode({ k: "trips" })}>
                    <span className="mz-pin" style={{ background: "#0a84ff" }}><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><path d="M4 18c4-1 4-8 8-9s5 4 8-3" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" /></svg></span>
                    <span className="grow"><b>Historique des trajets</b><small className="mz-sub">Hier · {TRIPS[0].rows.length} trajets · le dernier n’est pas terminé</small></span>
                    <span className="chev" />
                  </button>
                  {RECENTS.map((r) => (
                    <button key={r.title} className="mz-row" onClick={() => void openSpot(r)}>
                      <span className="mz-pin" style={{ background: r.color }}><Sym name={symOf(r.glyph)} size={16} /></span>
                      <span className="grow"><b>{r.title}</b><small className="mz-sub">{T(r.sub)}</small></span>
                    </button>
                  ))}
                </div>
                <h3 className="mz-h">Vos guides</h3>
                <div className="mz-guides">
                  {GUIDES.map((g, i) => (
                    <button key={g.title} onClick={() => setMode({ k: "guide", i })} style={{ background: `linear-gradient(160deg, ${g.color}, #1c1c1e 85%)` }}>
                      <span className="e" aria-hidden><Sym name={symOf(g.glyph)} size={22} /></span><b>{T(g.title)}</b><small>{g.sub}</small>
                    </button>
                  ))}
                </div>
                <h3 className="mz-h">Vos contributions</h3>
                <div className="mz-list grouped">
                  <button className="mz-row" onClick={() => setMode({ k: "contrib" })}>
                    <span className="mz-pin" style={{ background: "#ff9f0a" }}>★</span>
                    <span className="grow"><b>Guide local · niveau 2</b><small className="mz-sub">{CONTRIB.length} avis · 0 photo · 1 modification refusée</small></span>
                    <span className="chev" />
                  </button>
                </div>
                <p className="mz-foot">Mapz · Données cartographiques : un stagiaire de la mairie</p>
              </>
            )}
          </>
        )}

        {mode.k === "place" && <PlaceCard p={mode.p} routeOn={!!mode.route} onRoute={() => setMode({ ...mode, route: !mode.route })} onClose={() => setMode({ k: "home" })} />}
        {mode.k === "trip" && gps && <TripCard gps={gps} onClose={() => { setMode({ k: "trips" }); if (sub === "trajet") go("#/mapz"); }} />}
        {mode.k === "trip" && !gps && <p className="mz-empty">Aucun trajet enregistré.</p>}
        {mode.k === "trips" && <TripsCard hasNight={!!gps} onNight={openTrip} onSpot={(s) => void openSpot(s)} onClose={() => setMode({ k: "home" })} />}
        {mode.k === "guide" && <SpotList title={GUIDES[mode.i].title} sub={`Guide de Max · ${GUIDES[mode.i].sub}`} rows={GUIDES[mode.i].spots.map((s) => ({ s, text: s.sub }))} onSpot={(s) => void openSpot(s)} onClose={() => setMode({ k: "home" })} />}
        {mode.k === "contrib" && <SpotList title="Vos contributions" sub="Max D. · Guide local, niveau 2 · 120 points" rows={CONTRIB.map((c) => ({ s: c.s, text: c.text, stars: c.stars, at: c.at }))} onSpot={(s) => void openSpot(s)} onClose={() => setMode({ k: "home" })} />}
      </BottomSheet>
    </div>
  );
}

// ————————————————————————————————— Carte

function MapCanvas({ vb, setVb, follow, onPoi, onHere, selected, trip, route }: {
  vb: { x: number; y: number; w: number; h: number };
  setVb: (f: (v: { x: number; y: number; w: number; h: number }) => { x: number; y: number; w: number; h: number }) => void;
  follow: number;
  onPoi: (p: (typeof POIS)[number]) => void;
  onHere: () => void;
  selected?: string;
  trip: boolean;
  route: SearchResult | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const last = useRef<{ x: number; y: number; d: number; t: number } | null>(null);
  const [smooth, setSmooth] = useState(false);

  // Garde le rapport hauteur/largeur de la vue égal à celui de l’écran.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setVb((v) => ({ ...v, h: v.w * (el.clientHeight / Math.max(1, el.clientWidth)) }));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [setVb]);

  useEffect(() => {
    if (!follow || reducedMotion()) return;
    setSmooth(true);
    const t = setTimeout(() => setSmooth(false), 500);
    return () => clearTimeout(t);
  }, [follow]);

  const clamp = (v: { x: number; y: number; w: number; h: number }) => {
    const w = Math.min(1400, Math.max(260, v.w));
    const h = v.h * (w / v.w);
    return { w, h, x: Math.min(W - w * 0.3, Math.max(-w * 0.7, v.x)), y: Math.min(H - h * 0.3, Math.max(-h * 0.5, v.y)) };
  };
  const scale = () => vb.w / Math.max(1, ref.current?.clientWidth ?? 393);

  const zoomAt = (cx: number, cy: number, f: number) => {
    const el = ref.current!;
    const b = el.getBoundingClientRect();
    setVb((v) => {
      const px = (cx - b.left) / b.width;
      const py = (cy - b.top) / b.height;
      const w = v.w * f;
      const h = v.h * f;
      return clamp({ x: v.x + (v.w - w) * px, y: v.y + (v.h - h) * py, w, h });
    });
  };

  const onDown = (e: React.PointerEvent) => {
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const now = Date.now();
    if (pts.current.size === 1) {
      if (last.current && now - last.current.t < 280 && Math.hypot(e.clientX - last.current.x, e.clientY - last.current.y) < 30) {
        setSmooth(true);
        zoomAt(e.clientX, e.clientY, 0.55);
        setTimeout(() => setSmooth(false), 400);
        last.current = null;
        return;
      }
      last.current = { x: e.clientX, y: e.clientY, d: 0, t: now };
    }
  };
  const onMove = (e: React.PointerEvent) => {
    const p = pts.current.get(e.pointerId);
    if (!p) return;
    const el = e.currentTarget as HTMLElement;
    if (!el.hasPointerCapture(e.pointerId)) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 5 && pts.current.size === 1) return;
      el.setPointerCapture(e.pointerId);
    }
    const all = [...pts.current.values()];
    if (pts.current.size === 2) {
      const other = all.find((q) => q !== p)!;
      const d0 = Math.hypot(p.x - other.x, p.y - other.y);
      const d1 = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (d0 > 0 && d1 > 0) zoomAt((e.clientX + other.x) / 2, (e.clientY + other.y) / 2, d0 / d1);
    } else {
      const s = scale();
      const dx = (e.clientX - p.x) * s;
      const dy = (e.clientY - p.y) * s;
      setVb((v) => clamp({ ...v, x: v.x - dx, y: v.y - dy }));
    }
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onUp = (e: React.PointerEvent) => {
    pts.current.delete(e.pointerId);
  };

  const [prog, setProg] = useState(1);
  useEffect(() => {
    if (!trip) return;
    if (reducedMotion()) {
      setProg(1);
      return;
    }
    setProg(0);
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / 6500);
      setProg(p);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [trip]);

  const tripD = useMemo(() => TRIP.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" "), []);
  const tripLen = useMemo(() => TRIP.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - TRIP[i - 1][0], p[1] - TRIP[i - 1][1]) : 0), 0), []);
  const dot = useMemo(() => {
    let target = prog * tripLen;
    for (let i = 1; i < TRIP.length; i++) {
      const [x0, y0] = TRIP[i - 1];
      const [x1, y1] = TRIP[i];
      const l = Math.hypot(x1 - x0, y1 - y0);
      if (target <= l) return { x: x0 + ((x1 - x0) * target) / l, y: y0 + ((y1 - y0) * target) / l };
      target -= l;
    }
    return { x: LOST.X, y: LOST.Y };
  }, [prog, tripLen]);
  const s = vb.w / 1000; // taille des étiquettes constante à l’écran
  const routeTo = route ? toWorld(Number(route.extra?.x), Number(route.extra?.y)) : null;

  return (
    <div
      ref={ref}
      className={`mz-map${smooth ? " smooth" : ""}`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onWheel={(e) => zoomAt(e.clientX, e.clientY, e.deltaY > 0 ? 1.12 : 0.89)}
      role="application"
      aria-label="Carte de Valmont-sur-Deûle. Faites glisser pour vous déplacer, pincez ou touchez deux fois pour zoomer."
    >
      <svg viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} preserveAspectRatio="xMidYMid slice">
        <CityArt />
        {/* Étiquettes de quartiers */}
        <g className="mz-q" fontSize={22 * s} letterSpacing={3 * s}>
          {[["VIEUX-VALMONT", 470, 230], ["LES MAGNOLIAS", 830, 300], ["CENTRE", 420, 820], ["LES OLIVIERS", 190, 700], ["QUARTIER PASTEUR", 700, 1110], ["LES GREENS", 900, 900], ["LA COLOMBIÈRE", 150, 1290], ["PORT FLUVIAL", 300, 1420], ["SYNERGIE", 290, 430]].map(([t, x, y]) => (
            <text key={t as string} x={x as number} y={y as number} textAnchor="middle">{t}</text>
          ))}
        </g>
        <g className="mz-street" fontSize={14 * s}>
          <text x="520" y="1040" transform="rotate(-8 520 1040)">Avenue Pasteur</text>
          <text x="150" y="1100" transform="rotate(-80 150 1100)">Route de la Colombière</text>
          <text x="610" y="770" transform="rotate(32 610 770)">Quai de la Deûle</text>
          <text x="420" y="300">Rue du Commerce</text>
          <text x="760" y="388" transform="rotate(-20 760 388)">Allée des Magnolias</text>
          <text x="180" y="800">Rue des Oliviers</text>
          <text x="330" y="920">Place de la République</text>
        </g>
        {/* Trajet de la nuit */}
        {trip && (
          <g>
            <path d={tripD} fill="none" stroke="#0a84ff" strokeOpacity=".25" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
            <path d={tripD} fill="none" stroke="#0a84ff" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={tripLen} strokeDashoffset={tripLen * (1 - prog)} />
            <path d={`M${LOST.X} ${LOST.Y} L${LOST.X + 40} ${LOST.Y - 50}`} stroke="#8e8e93" strokeWidth={5} strokeDasharray="10 10" opacity={prog >= 1 ? 1 : 0} />
            <circle cx={TRIP[0][0]} cy={TRIP[0][1]} r={14} fill="#30d158" stroke="#fff" strokeWidth={4} />
            <circle cx={dot.x} cy={dot.y} r={13} fill="#fff" />
            <circle cx={dot.x} cy={dot.y} r={9} fill="#0a84ff" />
            {prog >= 1 && (
              <g>
                <circle cx={LOST.X} cy={LOST.Y} r={18} fill="#ff9f0a" stroke="#fff" strokeWidth={4} />
                <text x={LOST.X} y={LOST.Y + 6} textAnchor="middle" fontSize={18} fontWeight={800} fill="#000">!</text>
                <g transform={`translate(${LOST.X - 10} ${LOST.Y + 30}) scale(${s})`}>
                  <rect x="-110" y="0" width="220" height="40" rx="20" fill="#1c1c1e" stroke="#ff9f0a" strokeWidth="2" />
                  <text x="0" y="26" textAnchor="middle" fontSize="16" fontWeight="700" fill="#ff9f0a">Signal perdu · batterie 1 %</text>
                </g>
              </g>
            )}
          </g>
        )}
        {/* Itinéraire demandé (impossible : garde à vue) */}
        {routeTo && (
          <path d={`M${HERE.X} ${HERE.Y} Q ${(HERE.X + routeTo.X) / 2 + 60} ${(HERE.Y + routeTo.Y) / 2 - 80} ${routeTo.X} ${routeTo.Y}`} fill="none" stroke="#0a84ff" strokeWidth={9} strokeLinecap="round" strokeDasharray="2 16" />
        )}
        {/* Points d’intérêt */}
        {POIS.map((p) => {
          const { X, Y } = toWorld(p.x, p.y);
          const sel = selected === p.id;
          return (
            <g key={p.id} className="mz-poi" transform={`translate(${X} ${Y}) scale(${s * (sel ? 1.4 : 1)})`} onClick={() => onPoi(p)} role="button" aria-label={p.label}>
              {sel ? (
                <g>
                  <path d="M0 0 C -6 -14, -22 -22, -22 -40 A 22 22 0 1 1 22 -40 C 22 -22, 6 -14, 0 0 Z" fill="#ff453a" stroke="#fff" strokeWidth="2.5" />
                  <g color="#fff"><Sym name={symOf(p.glyph)} size={20} x={-10} y={-50} /></g>
                </g>
              ) : (
                <g>
                  <circle r="17" fill={p.color} stroke="#fff" strokeWidth="2" />
                  <g color="#fff"><Sym name={symOf(p.glyph)} size={18} x={-9} y={-9} /></g>
                </g>
              )}
              <text className="mz-poil" x="0" y={sel ? 22 : 36} textAnchor="middle" fontSize="15" fontWeight="600">{p.label}</text>
            </g>
          );
        })}
        {/* Position actuelle */}
        <g transform={`translate(${HERE.X} ${HERE.Y}) scale(${s})`} onClick={onHere} role="button" aria-label="Ma position : commissariat central">
          <circle r="34" fill="#0a84ff" opacity=".18" className="mz-pulse" />
          <circle r="13" fill="#fff" />
          <circle r="10" fill="#0a84ff" />
          <text className="mz-poil" y="36" textAnchor="middle" fontSize="15" fontWeight="600">Commissariat (vous)</text>
        </g>
      </svg>
      <div className="mz-scale" aria-hidden>
        <i /> {Math.round(vb.w * 0.4)} m
      </div>
    </div>
  );
}

/** Le décor de la ville (fleuve, parcs, îlots, routes). */
function CityArt() {
  const blocks = useMemo(() => {
    const out: { x: number; y: number; w: number; h: number }[] = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (let gx = 0; gx < 1000; gx += 62) {
      for (let gy = 0; gy < 1600; gy += 58) {
        const r = rnd();
        if (r < 0.28) continue;
        const inRiver = Math.abs(gy - (180 + gx * 1.05 + 120 * Math.sin(gx / 160))) < 70;
        if (inRiver) continue;
        out.push({ x: gx + 6 + rnd() * 6, y: gy + 6 + rnd() * 6, w: 36 + rnd() * 14, h: 30 + rnd() * 14 });
      }
    }
    return out;
  }, []);
  const river = useMemo(() => {
    const pts: string[] = [];
    for (let x = -100; x <= 1100; x += 25) pts.push(`${x} ${180 + x * 1.05 + 120 * Math.sin(x / 160)}`);
    return `M${pts.join(" L")}`;
  }, []);
  return (
    <g>
      <rect x="-1000" y="-1000" width="3000" height="3600" fill="#20252d" />
      {/* parcs et espaces verts */}
      <path d="M20 1060 C 80 1020, 260 1040, 280 1140 S 220 1330, 90 1320 S -20 1120, 20 1060 Z" fill="#1d3527" />
      <path d="M800 860 C 900 830, 1000 880, 990 1000 S 880 1090, 820 1040 S 740 900, 800 860 Z" fill="#1d3527" />
      <circle cx="880" cy="960" r="12" fill="#2c5a3d" /><circle cx="930" cy="920" r="9" fill="#2c5a3d" />
      <rect x="120" y="560" width="120" height="70" rx="14" fill="#1d3527" />
      {/* îlots */}
      <g fill="#2a3039">
        {blocks.map((b, i) => <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx="4" />)}
      </g>
      {/* fleuve */}
      <path d={river} fill="none" stroke="#173550" strokeWidth="78" strokeLinecap="round" />
      <path d={river} fill="none" stroke="#1d4366" strokeWidth="58" strokeLinecap="round" />
      {/* routes secondaires */}
      <g stroke="#363d49" strokeWidth="9" fill="none" strokeLinecap="round">
        <path d="M0 300 H1000 M0 640 H1000 M0 1300 H1000 M250 0 V1600 M560 0 V1600 M860 0 V1600" />
        <path d="M100 0 L 900 1600" />
      </g>
      {/* grands axes */}
      <g stroke="#4d5566" strokeWidth="16" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M140 1160 C 150 1040, 200 1000, 330 990 S 600 1030, 1000 1000" />
        <path d="M300 480 C 420 600, 520 620, 580 640 S 760 520, 830 350" />
        <path d="M440 880 C 520 760, 560 700, 580 640 S 600 420, 500 288" />
        <path d="M660 1024 C 700 900, 760 820, 800 700 S 790 520, 760 470" />
      </g>
      {/* ponts */}
      <g stroke="#6a7385" strokeWidth="20" strokeLinecap="butt">
        <path d="M540 640 L 600 640" />
        <path d="M770 880 L 830 860" />
      </g>
      <text x="380" y="560" fontSize="20" fill="#5d8fbf" fontStyle="italic" transform="rotate(50 380 560)" letterSpacing="4">La Deûle</text>
    </g>
  );
}

// ————————————————————————————————— Feuille du bas à trois hauteurs

function BottomSheet({ value, onChange, children }: { value: Sheet; onChange: (s: Sheet) => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y0: number; h0: number } | null>(null);
  const [h, setH] = useState<number | null>(null);
  const heights = () => {
    const parent = ref.current?.parentElement;
    const ph = parent?.clientHeight ?? 800;
    return { s: 104, m: Math.round(ph * 0.46), l: ph - 70 };
  };
  const onDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { y0: e.clientY, h0: ref.current?.getBoundingClientRect().height ?? 300 };
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const hs = heights();
    setH(Math.max(80, Math.min(hs.l + 20, drag.current.h0 + (drag.current.y0 - e.clientY))));
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const moved = d.y0 - e.clientY;
    const hs = heights();
    if (Math.abs(moved) < 6) {
      onChange(value === "s" ? "m" : value === "m" ? "l" : "m");
    } else {
      const cur = d.h0 + moved;
      const best = (Object.entries(hs) as [Sheet, number][]).sort((a, b) => Math.abs(a[1] - cur) - Math.abs(b[1] - cur))[0][0];
      onChange(best);
    }
    setH(null);
  };
  const labels: Record<Sheet, string> = { s: "réduite", m: "moyenne", l: "agrandie" };
  return (
    <section ref={ref} className={`mz-sheet ${value}${h !== null ? " dragging" : ""}`} style={h !== null ? { height: h } : undefined} aria-label={`Feuille Mapz, ${labels[value]}`}>
      {/* Clavier (Entrée, Espace) : `detail === 0`, le doigt passe par les événements pointeur. */}
      <button className="mz-grab" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onClick={(e) => { if (e.detail === 0) onChange(value === "s" ? "m" : value === "m" ? "l" : "m"); }} aria-label="Changer la hauteur de la feuille">
        <i />
      </button>
      <div className="mz-sheet-in">{children}</div>
    </section>
  );
}


// ————————————————————————————————— Fiche de lieu

const stars = (n: number) => {
  const full = Math.round(n);
  return "★★★★★".slice(0, full) + "☆☆☆☆☆".slice(0, 5 - full);
};
const fr1 = (n: number) => n.toFixed(1).replace(".", ",");

function PlaceCard({ p, onClose, onRoute, routeOn }: { p: SearchResult; onClose: () => void; onRoute: () => void; routeOn: boolean }) {
  const { media } = useGame();
  const d = p.place;
  const x = Number(p.extra?.x ?? 50);
  const y = Number(p.extra?.y ?? 50);
  const lat = (50.65 - y * 0.0011).toFixed(4);
  const lon = (3.02 + x * 0.0014).toFixed(4);
  const dist = Math.hypot((x - 44) * 10, (y - 55) * 16) * 4;
  const distTxt = dist < 30 ? "Vous êtes ici" : dist > 1000 ? `${fr1(dist / 1000)} km` : `${Math.round(dist)} m`;
  const call = async () => {
    if (!d?.phone) return;
    const r = await sysAlert({ title: d.phone, actions: [{ id: "cancel", label: "Annuler", style: "cancel" }, { id: "call", label: "Appeler", bold: true }] });
    if (r === "call") go("#/telephone");
  };
  const more = async () => {
    const r = await actionSheet({ title: p.title, actions: [{ id: "share", label: "Partager le lieu" }, { id: "copy", label: "Copier l’adresse" }, { id: "report", label: "Signaler un problème" }] });
    if (r === "share" || r === "copy") {
      void navigator.clipboard?.writeText(`${p.title}, ${p.extra?.address ?? ""}`).catch(() => {});
      hud({ icon: "copy", text: r === "copy" ? "Adresse copiée" : "Lien copié" });
    }
    if (r === "report") void sysAlert({ title: "Merci", message: "Votre signalement sera examiné par l’équipe Mapz. Délai moyen : un stagiaire." });
  };
  const review = () => void sysAlert({ title: "Avis non publié", message: "Mapz n’a pas pu envoyer votre avis : réseau trop faible (une barre). Il est gardé en brouillon." });
  return (
    <div className="mz-place">
      <div className="mz-ph" style={d?.color ? { background: `linear-gradient(160deg, ${d.color}66, #1a2030 75%)` } : undefined}>
        <div style={{ minWidth: 0 }}>
          <h2 className="t2">{d?.glyph && <span className="mz-glyph" aria-hidden style={{ background: d.color }}><Sym name={symOf(d.glyph)} size={18} /></span>}{p.title}</h2>
          <p className="mz-cat">{p.subtitle} · {distTxt}</p>
        </div>
        <button className="mz-x" onClick={onClose} aria-label="Fermer la fiche"><Ico name="x" size={16} /></button>
      </div>
      {(d?.rating || d?.note) && (
        <div className="mz-meta">
          {d.rating ? <span className="mz-rate"><b>{fr1(d.rating)}</b><span className="st" aria-label={`${fr1(d.rating)} sur 5`}>{stars(d.rating)}</span><small>({(d.reviewsCount ?? 0).toLocaleString("fr-FR")} avis)</small></span> : null}
          {d.note && <span className="mz-note">{T(d.note)}</span>}
        </div>
      )}
      <div className="mz-acts">
        <button className="pri" onClick={onRoute} aria-pressed={routeOn}><Sym name="walk" size={20} />{routeOn ? "Masquer" : "Itinéraire"}</button>
        <button onClick={() => void call()} disabled={!d?.phone}><Sym name="phone" size={20} />Appeler</button>
        <button onClick={() => d?.site && go(`#/navigateur/${d.site}`)} disabled={!d?.site}><Sym name="compass" size={20} />Site web</button>
        <button onClick={() => void more()}><span aria-hidden>•••</span>Plus</button>
      </div>
      {routeOn && (
        <div className="mz-route" role="status">
          <b>Itinéraire depuis votre position</b>
          <span><Sym name="car" size={16} /> En voiture : {Math.max(3, Math.round((dist / 1000 / 25) * 60) + 2)} min</span>
          <span><Sym name="walk" size={16} /> À pied : {Math.max(2, Math.round((dist / 1000 / 5) * 60))} min</span>
          <span><Sym name="tram" size={16} /> En tram : ligne A, un passage toutes les 6 minutes</span>
        </div>
      )}
      {d?.photos && d.photos.length > 0 && (
        <div className="mz-photos">{d.photos.map((m) => <SafeImg key={m} src={media(m)} alt={`Photo : ${p.title}`} />)}</div>
      )}
      {d?.hours && d.hours.length > 0 && (
        <div className="group mz-group">
          <div className="cell"><span className="grow"><span className="s">Horaires</span>{d.hours.map(([k, h]) => <span key={k} className="mz-hr"><span>{k}</span><b>{h}</b></span>)}</span></div>
        </div>
      )}
      {d?.reviews && d.reviews.length > 0 && (
        <section className="mz-reviews" aria-label="Avis">
          <h3 className="mz-h">Avis</h3>
          {d.reviews.map((r, i) => (
            <div key={i} className="mz-review">
              <p className="who"><b>{r.who}</b><small> · {r.at}</small></p>
              <p className="st" aria-label={`${r.stars} sur 5`}>{stars(r.stars)}</p>
              <p>{T(r.text)}</p>
            </div>
          ))}
          <button className="mz-write" onClick={review}>Noter et donner son avis</button>
        </section>
      )}
      <div className="group mz-group">
        <div className="cell"><span className="grow"><span className="s">Adresse</span><span className="t" style={{ whiteSpace: "normal", userSelect: "text" }}>{p.extra?.address}</span></span></div>
        {d?.phone && <div className="cell"><span className="grow"><span className="s">Téléphone</span><span className="t num">{d.phone}</span></span></div>}
        <div className="cell"><span className="grow"><span className="s">Coordonnées</span><span className="t num" style={{ userSelect: "text" }}>{lat}° N, {lon}° E</span></span></div>
      </div>
      <p className="mz-foot">Signaler un problème · Données cartographiques : un stagiaire de la mairie</p>
    </div>
  );
}

// ————————————————————————————————— Historique des trajets, guides, contributions

function TripsCard({ hasNight, onNight, onSpot, onClose }: { hasNight: boolean; onNight: () => void; onSpot: (s: Spot) => void; onClose: () => void }) {
  return (
    <div className="mz-place">
      <div className="mz-hd">
        <div><h2 className="t2">Historique des trajets</h2><p className="mz-cat">Lieux importants · jPhone de Max</p></div>
        <button className="mz-x" onClick={onClose} aria-label="Fermer l’historique"><Ico name="x" size={16} /></button>
      </div>
      <div className="mz-often">
        {PLACES_OFTEN.map((o) => (
          <button key={o.s.id} onClick={() => onSpot(o.s)}><span style={{ background: o.s.color }}><Sym name={symOf(o.s.glyph)} size={18} /></span><b>{o.s.title}</b><small>{o.n}</small></button>
        ))}
      </div>
      {TRIPS.map((d) => (
        <section key={d.day} className="mz-day">
          <h3 className="mz-h">{d.day}</h3>
          <ol className="mz-tl">
            {d.rows.map((r, i) => (r.night ? (
              <li key={i} className="night">
                <button onClick={onNight} disabled={!hasNight}>
                  <b>{r.from} → {r.to}</b>
                  <small>{r.info}</small>
                  <small className="warn">Position perdue · batterie 1 %</small>
                </button>
              </li>
            ) : (
              <li key={i}>
                <div><b>{r.from} → {r.to}</b>{r.when && <small className="num">{r.when}</small>}{r.info && <small>{T(r.info)}</small>}</div>
              </li>
            )))}
          </ol>
        </section>
      ))}
      <p className="mz-foot">Les « Lieux importants » restent sur ce jPhone. Ils servent à vous proposer des trajets et des lieux.</p>
    </div>
  );
}

function SpotList({ title, sub, rows, onSpot, onClose }: { title: string; sub: string; rows: { s: Spot; text: string; stars?: number; at?: string }[]; onSpot: (s: Spot) => void; onClose: () => void }) {
  return (
    <div className="mz-place">
      <div className="mz-hd">
        <div><h2 className="t2">{T(title)}</h2><p className="mz-cat">{sub}</p></div>
        <button className="mz-x" onClick={onClose} aria-label="Fermer"><Ico name="x" size={16} /></button>
      </div>
      <div className="mz-list grouped">
        {rows.map(({ s, text, stars: n, at }) => (
          <button key={s.title + text} className="mz-row" onClick={() => onSpot(s)}>
            <span className="mz-pin" style={{ background: s.color }}><Sym name={symOf(s.glyph)} size={16} /></span>
            <span className="grow">
              <b>{s.title}</b>
              {n ? <small className="mz-sub"><span className="mz-st">{stars(n)}</span> · {at}</small> : null}
              <small className="mz-sub wrap">{T(text)}</small>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ————————————————————————————————— Historique de la nuit

function TripCard({ gps, onClose }: { gps: GpsItem; onClose: () => void }) {
  const [prog, setProg] = useState(reducedMotion() ? 1 : 0);
  useEffect(() => {
    if (reducedMotion()) return;
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / 6500);
      setProg(p);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);
  const m = /(\d+)\s*h\s*(\d+)/.exec(gps.duration);
  const total = m ? Number(m[1]) * 60 + Number(m[2]) : 65;
  const el = Math.round(total * prog);
  return (
    <div className="mz-place">
      <div className="mz-hd">
        <div>
          <h2 className="t2">Trajet de la nuit</h2>
          <p className="mz-cat">Trajets importants · hier soir</p>
        </div>
        <button className="mz-x" onClick={onClose} aria-label="Fermer le trajet"><Ico name="x" size={16} /></button>
      </div>
      <div className="mz-trip-live" aria-live="off">
        <span className="num">{Math.floor(el / 60)} h {String(el % 60).padStart(2, "0")}</span>
        <small>{prog < 1 ? "lecture du trajet…" : "durée enregistrée"}</small>
        <i style={{ width: `${prog * 100}%` }} />
      </div>
      <div className="group mz-group">
        <div className="cell"><span className="grow t">Départ</span><span className="muted">{gps.from}</span></div>
        {/* Pas d’heure de départ ni d’arrivée : seule la story de Kelly donne l’heure du départ. */}
        <div className="cell"><span className="grow t">Heure de départ</span><span className="muted">non enregistrée</span></div>
        <div className="cell"><span className="grow t">Durée</span><span className="num">{gps.duration}</span></div>
        <div className="cell"><span className="grow t">Heure d’arrivée</span><span className="muted">{gps.arrival}</span></div>
      </div>
      <p className="mz-foot">{T(gps.note)}</p>
      <p className="mz-foot">Le tracé fait un détour au sud-est avant de remonter vers le nord. Mapz suggère : « Avez-vous essayé de suivre les panneaux ? »</p>
    </div>
  );
}
