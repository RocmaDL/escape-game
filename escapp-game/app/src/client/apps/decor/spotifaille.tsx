"use client";

// Musique (Spotifaille, bible §6.4). Le titre en cours est celui du lecteur du centre de
// contrôle (screens/system.tsx) : « Synergie (remix) — Le Président et ses slides ».
// Playlists tirées de la bible : « Afterwork 🔥 » de Jojo (14 titres ajoutés vendredi 20:40,
// audit 01 §3.1), « Braderie disco » (le vinyle à 5 € du 5 sept. 2026, §7 n° 52 ; Boney M. vient
// du document), « Mamie Josette · accordéon » (ses 92 ans, dimanche), le mariage de Baptiste et
// Clémence (12 avril 2025, §7 n° 29). [Ajout] : artistes et titres parodiques, chiffres du récap,
// podcast abandonné en janvier. Dernière écoute : vendredi 19:36 dans la Clio, rien de la nuit.
// Abonnement Premium : 11,99 € prélevé le 25 (relevé du Crédit Nordique).
import "./spotifaille.css";
import { useState } from "react";
import { hud } from "../../ui/alert";
import { DcScreen, DcTabs, Glyph, t } from "./kit";
import type { DecorProps } from "./index";

type Track = [title: string, artist: string, dur: string];
interface Playlist {
  name: string;
  by: string;
  info: string;
  desc?: string;
  grad: [string, string];
  mark?: string;
  tracks: Track[];
}

const SYNERGIE: Track = ["Synergie (remix)", "Le Président et ses slides", "3:31"];

const PL: Record<string, Playlist> = {
  liked: {
    name: "Titres likés", by: "Max", info: "312 titres", grad: ["#4b2bd9", "#9ad7cf"], mark: "♥",
    tracks: [SYNERGIE, ["Vinyle à 5 €", "Disco Nordique", "4:21"], ["La valse du dimanche", "Roger Delbecq et son accordéon", "2:58"], ["Paillettes sur la Deûle", "Disco Nordique", "4:02"], ["Danse, ma Clio", "DJ Fricadelle", "3:05"]],
  },
  afterwork: {
    name: "Afterwork 🔥", by: "Jojo le Boss", info: "62 titres · 3 h 52 min", grad: ["#ff2d55", "#ff9f0a"],
    desc: "Pour vendredi. Pas de slow. Pas de discussion. — Jojo",
    tracks: [SYNERGIE, ["Paillettes sur la Deûle", "Disco Nordique", "4:02"], ["La Femme parfaite", "Les Cœurs Roses", "3:18"], ["Fièvre du vendredi (Valmont Edit)", "Les Frères Boule-à-Facettes", "5:44"], ["Danse, ma Clio", "DJ Fricadelle", "3:05"], ["Garage 100 % disco (live 21/06)", "Jojo_H4ck", "11:20"], ["Tout le monde en piste", "Patrice et les Paillettes", "3:44"]],
  },
  braderie: {
    name: "Braderie disco", by: "Max", info: "38 titres · 2 h 26 min", grad: ["#c2185b", "#ffca28"],
    desc: "Tout ce qui ressemble au vinyle à 5 € de la braderie. Dont 9 titres de Boney M.",
    tracks: [["Vinyle à 5 €", "Disco Nordique", "4:21"], ["Boogie des moules-frites", "Les Brocanteurs du Disco", "3:58"], ["Rue de la Braderie", "Patrice et les Paillettes", "3:36"], ["Lundi, c’est disco (quand même)", "Les Frères Boule-à-Facettes", "4:10"], ["Paillettes sur la Deûle", "Disco Nordique", "4:02"]],
  },
  mamie: {
    name: "Mamie Josette · accordéon", by: "Max", info: "21 titres · 1 h 14 min", grad: ["#6a3fa0", "#f3a6c8"],
    desc: "Pour dimanche. Mamie aime la valse, pas le tango.",
    tracks: [["La valse du dimanche", "Roger Delbecq et son accordéon", "2:58"], ["Bal à l’Épeule", "Les Musettes de Roubaix", "3:12"], ["Joyeux anniversaire (version musette)", "Roger Delbecq et son accordéon", "1:46"], ["Le petit bal du samedi", "Les Musettes de Roubaix", "3:05"], ["Tango des corons", "Les Musettes de Roubaix", "3:30"]],
  },
  focus: {
    name: "Pour se concentrer (au bureau)", by: "Max", info: "17 titres · 9 h 02 min", grad: ["#355c7d", "#8aa1b1"],
    desc: "Ne fonctionne pas.",
    tracks: [["Machine à café en panne (ambiance)", "Open Space Sounds", "1:00:00"], ["Pluie sur Valmont", "Sons du Nord", "3:00:00"], ["Lo-fi pour faire des slides", "Beats Transverses", "2:41"], ["Réunion qui aurait pu être un mail", "Beats Transverses", "58:12"]],
  },
  mariage: {
    name: "Mariage B & C", by: "Baptiste Lemaire", info: "44 titres · 2 h 58 min", grad: ["#e8d5b5", "#b08d57"],
    desc: "La playlist du 12 avril 2025. Merci à la table 9 d’avoir tenu jusqu’au bout.",
    tracks: [["Tout le monde en piste", "Patrice et les Paillettes", "3:44"], ["Fièvre du vendredi (Valmont Edit)", "Les Frères Boule-à-Facettes", "5:44"], ["La valse du dimanche", "Roger Delbecq et son accordéon", "2:58"]],
  },
};

const ARTISTS: [string, string][] = [["Boney M.", "#b3261e"], ["Le Président et ses slides", "#1e88e5"], ["Disco Nordique", "#8e24aa"], ["Roger Delbecq et son accordéon", "#6d4c41"], ["Les Frères Boule-à-Facettes", "#00897b"]];

type Tab = "home" | "search" | "lib";
type Sheet = { k: "pl"; id: string } | { k: "player"; tr: Track } | { k: "recap" } | null;

function Cover({ p, size, radius = 4 }: { p: Playlist; size: number; radius?: number }) {
  return (
    <span className="sp-cover" style={{ width: size, height: size, borderRadius: radius, background: `linear-gradient(135deg, ${p.grad[0]}, ${p.grad[1]})` }} aria-hidden>
      {p.mark ? <b style={{ fontSize: size * 0.42 }}>{p.mark}</b> : <i style={{ fontSize: Math.max(9, size * 0.13) }}>{p.name.replace(/ 🔥$/, "")}</i>}
    </span>
  );
}

const unavailable = () => hud({ icon: "info", text: "Lecture impossible", sub: "Impossible de lire ce titre pour le moment." });

export default function SpotifailleDecor({ args = [] }: DecorProps) {
  void args;
  const [tab, setTab] = useState<Tab>("home");
  const [sheet, setSheet] = useState<Sheet>(null);
  const [lib, setLib] = useState<"pl" | "ar" | "po">("pl");
  const open = (id: string) => setSheet({ k: "pl", id });
  return (
    <DcScreen
      className="sp"
      dock={
        <button className="sp-mini" onClick={() => setSheet({ k: "player", tr: SYNERGIE })} aria-label="Synergie (remix), Le Président et ses slides. Ouvrir le lecteur.">
          <span className="sp-mini-art" aria-hidden />
          <span className="grow"><b>Synergie (remix)</b><small>Le Président et ses slides</small></span>
          <span className="sp-mini-play" aria-hidden><Glyph name="play" size={24} color="#fff" /></span>
          <span className="sp-mini-bar" aria-hidden><i /></span>
        </button>
      }
      tabs={<DcTabs accent="#fff" value={tab} onChange={setTab} tabs={[{ id: "home", label: "Accueil", icon: "home" }, { id: "search", label: "Rechercher", icon: "search" }, { id: "lib", label: "Bibliothèque", icon: "library" }]} />}
    >
      {tab === "home" && (
        <div className="sp-home">
          <div className="sp-top">
            <span className="sp-me" aria-hidden>M</span>
            <span className="sp-chip on">Tout</span><span className="sp-chip">Musique</span><span className="sp-chip">Podcasts</span>
          </div>
          <div className="sp-grid">
            {["liked", "afterwork", "braderie", "mamie", "focus", "mariage"].map((id) => (
              <button key={id} className="sp-tile" onClick={() => open(id)}>
                <Cover p={PL[id]} size={52} radius={4} />
                <b>{PL[id].name}</b>
              </button>
            ))}
          </div>
          <button className="sp-recap" onClick={() => setSheet({ k: "recap" })}>
            <small>Ton année en musique</small>
            <b>2026, jusqu’ici</b>
            <span>{t("11 482 minutes, un artiste n° 1 et un genre que tu n’assumes pas.")}</span>
          </button>
          <h2 className="sp-h2">Écouté récemment</h2>
          <div className="sp-row">
            {["afterwork", "braderie", "liked", "mamie", "focus"].map((id) => (
              <button key={id} className="sp-card" onClick={() => open(id)}>
                <Cover p={PL[id]} size={128} />
                <b>{PL[id].name}</b>
                <small>{PL[id].by === "Max" ? "Playlist" : `Playlist · ${PL[id].by}`}</small>
              </button>
            ))}
          </div>
          <h2 className="sp-h2">Nouveautés de tes amis</h2>
          <button className="sp-news" onClick={() => open("afterwork")}>
            <span className="dc-av" style={{ width: 40, height: 40, fontSize: 16, background: "#e5533d" }}>J</span>
            <span className="grow"><b>{t("Jojo le Boss a ajouté 14 titres à « Afterwork 🔥 »")}</b><small>Hier · 20:40</small></span>
          </button>
          <button className="sp-news" onClick={() => open("mariage")}>
            <span className="dc-av" style={{ width: 40, height: 40, fontSize: 16, background: "#3b7d4f" }}>B</span>
            <span className="grow"><b>{t("Baptiste Lemaire a renommé « Mariage B & C »")}</b><small>Il y a 3 semaines</small></span>
          </button>
          <div className="sp-pad" aria-hidden />
        </div>
      )}

      {tab === "search" && (
        <div className="sp-search">
          <h1 className="sp-h1">Rechercher</h1>
          <div className="sp-field" role="search" aria-label="Rechercher">
            <Glyph name="search" size={22} color="#121212" />
            <span>{t("Que veux-tu écouter ?")}</span>
          </div>
          <h2 className="sp-h2">Recherches récentes</h2>
          <div className="sp-recent">
            {["boney m", "valse accordéon anniversaire 92 ans", "musique pour courir motivation", "bruit blanc open space"].map((q) => (
              <div key={q} className="sp-rq"><Glyph name="search" size={18} color="#b3b3b3" /><span>{q}</span></div>
            ))}
          </div>
          <h2 className="sp-h2">Parcourir tout</h2>
          <div className="sp-genres">
            {([["Disco", "#e13300"], ["Musette", "#8d67ab"], ["Concentration", "#477d95"], ["Podcasts", "#006450"], ["Sport", "#e8115b"], ["Variété", "#1e3264"], ["Mariages", "#b49bc8"], ["Années 80", "#ba5d07"]] as const).map(([g, c]) => (
              <div key={g} className="sp-genre" style={{ background: c }}><b>{g}</b><i aria-hidden /></div>
            ))}
          </div>
          <div className="sp-pad" aria-hidden />
        </div>
      )}

      {tab === "lib" && (
        <div className="sp-lib">
          <div className="sp-top"><span className="sp-me" aria-hidden>M</span><h1 className="sp-h1 in">Bibliothèque</h1><Glyph name="plus" size={26} color="#fff" /></div>
          <div className="sp-top chips">
            {([["pl", "Playlists"], ["ar", "Artistes"], ["po", "Podcasts"]] as const).map(([id, l]) => (
              <button key={id} className={`sp-chip${lib === id ? " on" : ""}`} aria-pressed={lib === id} onClick={() => setLib(id)}>{l}</button>
            ))}
          </div>
          <p className="sp-sort"><Glyph name="arrows" size={14} color="#fff" /> Récents</p>
          {lib === "pl" && Object.entries(PL).map(([id, p]) => (
            <button key={id} className="sp-li" onClick={() => open(id)}>
              <Cover p={p} size={60} />
              <span className="grow"><b>{p.name}</b><small>{id === "liked" ? <><span className="sp-pin" aria-label="Épinglée">▲</span> Playlist · 312 titres</> : `Playlist · ${p.by}`}</small></span>
            </button>
          ))}
          {lib === "ar" && ARTISTS.map(([a, c]) => (
            <div key={a} className="sp-li">
              <span className="sp-cover round" style={{ width: 60, height: 60, background: c }} aria-hidden><b style={{ fontSize: 22 }}>{a[0]}</b></span>
              <span className="grow"><b>{a}</b><small>Artiste</small></span>
            </div>
          ))}
          {lib === "po" && (
            <>
              <button className="sp-li" onClick={unavailable}>
                <span className="sp-cover" style={{ width: 60, height: 60, background: "linear-gradient(135deg,#f7b733,#fc4a1a)" }} aria-hidden><i style={{ fontSize: 9 }}>Deviens la meilleure version de toi-même</i></span>
                <span className="grow"><b>Deviens la meilleure version de toi-même</b><small>{t("Épisode 3 sur 112 · « Se lever à 5 h » · reste 41 min")}</small></span>
              </button>
              <div className="sp-li">
                <span className="sp-cover" style={{ width: 60, height: 60, background: "#0b3d91" }} aria-hidden><i style={{ fontSize: 10 }}>Les Matins Synergex</i></span>
                <span className="grow"><b>Les Matins Synergex</b><small>Podcast interne · 24 épisodes non écoutés</small></span>
              </div>
              <p className="dc-note">{t("Dernière écoute d’un podcast : mardi 6 janvier.")}</p>
            </>
          )}
          <div className="sp-pad" aria-hidden />
        </div>
      )}

      {sheet?.k === "pl" && (() => {
        const p = PL[sheet.id];
        return (
          <div className="dc-sheet-bg" onClick={() => setSheet(null)}>
            <div className="dc-sheet sp-pl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={p.name} style={{ background: `linear-gradient(180deg, ${p.grad[0]}99 0%, #121212 340px)` }}>
              <div className="dc-grab" />
              <div className="sp-pl-head"><Cover p={p} size={190} /></div>
              <h2 className="sp-pl-t">{p.name}</h2>
              {p.desc && <p className="sp-pl-d">{t(p.desc)}</p>}
              <p className="sp-pl-by"><b>{p.by}</b> · {p.info}</p>
              <div className="sp-pl-acts">
                <Glyph name="plus" size={24} color="#b3b3b3" /><Glyph name="more" size={24} color="#b3b3b3" />
                <button className="sp-big" onClick={unavailable} aria-label="Lecture"><Glyph name="play" size={26} color="#000" /></button>
              </div>
              {p.tracks.map((tr, i) => (
                <button key={i} className="sp-tr" onClick={() => setSheet({ k: "player", tr })}>
                  <span className="grow"><b className={tr === SYNERGIE ? "now" : undefined}>{t(tr[0])}</b><small>{tr[1]}</small></span>
                  <Glyph name="more" size={20} color="#b3b3b3" />
                </button>
              ))}
            </div>
          </div>
        );
      })()}

      {sheet?.k === "player" && (
        <div className="dc-sheet-bg" onClick={() => setSheet(null)}>
          <div className="dc-sheet sp-player" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Lecteur">
            <div className="dc-grab" />
            <p className="sp-from"><small>Lecture depuis la playlist</small><b>Afterwork 🔥</b></p>
            <span className="sp-art-big" aria-hidden><i>{sheet.tr[0]}</i></span>
            <div className="sp-meta"><span className="grow"><b>{t(sheet.tr[0])}</b><small>{sheet.tr[1]}</small></span><span className="sp-liked" aria-label="Titre liké">♥</span></div>
            <div className="sp-prog" aria-hidden><i /></div>
            <div className="sp-times num" aria-hidden><span>1:12</span><span>−{sheet.tr[2] === SYNERGIE[2] ? "2:19" : sheet.tr[2]}</span></div>
            <div className="sp-ctrl">
              <button aria-label="Précédent" onClick={unavailable}><svg width="30" height="30" viewBox="0 0 24 24" aria-hidden><path d="M6 5h2v14H6zm3.5 7L19 5v14z" fill="#fff" /></svg></button>
              <button className="sp-big w" aria-label="Lecture" onClick={unavailable}><Glyph name="play" size={32} color="#000" /></button>
              <button aria-label="Suivant" onClick={unavailable}><svg width="30" height="30" viewBox="0 0 24 24" aria-hidden><path d="M16 5h2v14h-2zM5 5l9.5 7L5 19z" fill="#fff" /></svg></button>
            </div>
            <p className="sp-dev"><Glyph name="record" size={16} color="#1ed760" /> Ce jPhone</p>
          </div>
        </div>
      )}

      {sheet?.k === "recap" && (
        <div className="dc-sheet-bg" onClick={() => setSheet(null)}>
          <div className="dc-sheet sp-recap-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Ton année en musique">
            <div className="dc-grab" />
            {([
              ["Ton année en musique", "11 482 minutes", "Soit huit jours entiers. Dont une bonne partie dans la Clio, entre 8:41 et 8:59.", "#1ed760", "#000"],
              ["Ton artiste n° 1", "Boney M.", "1 204 écoutes depuis le 5 septembre. Tu fais partie des 0,1 % de fans les plus fidèles. Le vinyle à 5 € a été rentabilisé.", "#ff4632", "#fff"],
              ["Ton titre n° 1", "Synergie (remix)", "Le Président et ses slides. 312 écoutes cette année, dont 47 cette semaine.", "#2d46b9", "#fff"],
              ["Ton genre", "Disco de braderie", "Suivi de : musette du dimanche, bruit de machine à café.", "#f573a0", "#000"],
              ["Ton âge musical", "67 ans", "Mamie Josette approuve. Jojo, moins.", "#ffc864", "#000"],
            ] as const).map(([k, big, sub, bg, fg]) => (
              <div key={k} className="sp-rc" style={{ background: bg, color: fg }}>
                <small>{k}</small>
                <b>{t(big)}</b>
                <p>{t(sub)}</p>
              </div>
            ))}
            <p className="dc-note">{t("Ton récap complet arrive en décembre.")}</p>
          </div>
        </div>
      )}
    </DcScreen>
  );
}
