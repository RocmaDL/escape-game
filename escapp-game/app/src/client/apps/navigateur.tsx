"use client";

import { useEffect, useMemo, useState } from "react";
import type { ArticleItem, GpsItem, HealthItem, NoteItem, PhotoItem, SearchResult, VideoItem, WifiItem } from "@/shared/types";
import { battery, useGame, useTicker, useView } from "../game";
import { go } from "../router";
import { NavBar, StatusBar } from "../ui/common";
import { Ico } from "../ui/icons";
import { ArticleView } from "../ui/media";

// ————————————————————————————————— Navigateur

const HISTORY = [
  "comment se faire virer avec dignité",
  "synergie transverse définition",
  "peut-on mourir de 47 cafés",
  "Facebouc",
  "chemise à paillettes taille L livraison 2 h",
  "horaires tram valmont",
  "boulangerie ouverte dimanche",
  "météo valmont ce soir",
  "menu du self vendredi",
  "vétérinaire de garde",
];

export function NavigateurApp({ id }: { id?: string }) {
  const { state, act, markSeen } = useGame();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<SearchResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const articles = Object.values(state.items).filter((i): i is ArticleItem => i.kind === "article").sort((a, b) => b.t - a.t);
  useEffect(() => markSeen("navigateur"), [markSeen, articles.length]);

  const search = async (query: string) => {
    if (query.trim().length < 2) return;
    setBusy(true);
    const r = await act({ type: "search", app: "navigateur", q: query });
    setBusy(false);
    setRes(r.ok ? (r.data as SearchResult[]) : []);
  };

  if (id) {
    const a = articles.find((x) => x.id === id);
    return (
      <div className="screen">
        <StatusBar />
        <NavBar backTo="#/navigateur" backLabel="Onglets" />
        <div className="urlbar"><Ico name="lock" size={14} /> <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a?.url ?? "page introuvable"}</span></div>
        <div className="scroll" style={{ paddingBottom: "calc(160px + var(--home-row))" }}>{a ? <ArticleView a={a} /> : <p className="empty">Cette page n’existe pas (encore).</p>}</div>
        <SafariBar count={articles.length || 1} share={a?.url} backHash="#/navigateur" />
      </div>
    );
  }
  return (
    <div className="screen">
      <StatusBar />
      <NavBar backTo="#/" backLabel="Accueil" title="Navigateur" />
      <form className="urlbar" onSubmit={(e) => { e.preventDefault(); void search(q); }} role="search">
        <Ico name="search" size={16} />
        <input value={q} onChange={(e) => { setQ(e.target.value); if (!e.target.value) setRes(null); }} placeholder="Rechercher sur Cherchetout" aria-label="Rechercher sur le web" enterKeyHint="search" />
        {q && <button type="submit" className="link" style={{ minHeight: 30 }}>OK</button>}
      </form>
      <div className="scroll" style={{ paddingBottom: "calc(160px + var(--home-row))" }}>
        {busy && <p className="empty">Recherche…</p>}
        {res && !busy && (
          <>
            <h2 className="sec">Résultats pour « {q} »</h2>
            {res.length === 0 ? (
              <p className="empty">Aucun résultat. Cherchetout vous suggère : « Facebouc ».</p>
            ) : (
              <div className="group">
                {res.map((r) => (
                  <button key={r.id} className="cell chev" onClick={() => go(`#/navigateur/${r.id}`)}>
                    <span className="grow"><span className="t" style={{ color: "var(--action2)", whiteSpace: "normal" }}>{r.title}</span><span className="s">{r.subtitle}</span></span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        <h2 className="sec">Onglets ouverts</h2>
        <div className="group">
          {articles.map((a) => (
            <button key={a.id} className="cell chev" onClick={() => go(`#/navigateur/${a.id}`)}>
              <span className="grow"><span className="t" style={{ whiteSpace: "normal" }}>{a.title}</span><span className="s">{a.site} · {a.url}</span></span>
            </button>
          ))}
        </div>
        <h2 className="sec">Historique</h2>
        <div className="group">
          {HISTORY.map((h) => (
            <button key={h} className="cell" onClick={() => { setQ(h); void search(h); }}>
              <Ico name="search" size={16} /><span className="grow"><span className="t">{h}</span></span>
            </button>
          ))}
        </div>
      </div>
      <SafariBar count={articles.length || 1} share={articles[0]?.url} />
    </div>
  );
}

function SafariBar({ count, share, backHash = "#/" }: { count: number; share?: string; backHash?: string }) {
  return (
    <div className="safari-bar" role="toolbar" aria-label="Navigation">
      <button type="button" onClick={() => go(backHash)} aria-label="Retour">←</button>
      <button type="button" onClick={() => go("#/navigateur")} aria-label="Onglets">{count}</button>
      <button type="button" onClick={() => go("#/")} aria-label="Accueil">⌂</button>
      <button type="button" aria-label="Partager le lien" onClick={() => { void navigator.clipboard?.writeText(share ?? "https://cherchetout.example"); }}>↗</button>
    </div>
  );
}
