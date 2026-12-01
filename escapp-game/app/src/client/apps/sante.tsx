"use client";

import { useEffect, useMemo, useState } from "react";
import type { ArticleItem, GpsItem, HealthItem, NoteItem, PhotoItem, SearchResult, VideoItem, WifiItem } from "@/shared/types";
import { battery, useGame, useTicker, useView } from "../game";
import { go } from "../router";
import { NavBar, StatusBar } from "../ui/common";
import { Ico } from "../ui/icons";
import { ArticleView } from "../ui/media";

export function SanteApp({ sub: _sub }: { sub?: string } = {}) {
  const { state } = useGame();
  const h = state.items.health as HealthItem | undefined;
  const max = Math.max(...(h?.hours.map((x) => x.steps) ?? [1]));
  const total = h?.hours.reduce((a, b) => a + b.steps, 0) ?? 0;
  return (
    <div className="screen">
      <StatusBar />
      <NavBar backTo="#/" backLabel="Accueil" />
      <h1 className="lt">Santé</h1>
      <div className="scroll" style={{ paddingBottom: 120 }}>
        <div className="group" style={{ padding: "14px 0" }}>
          <div className="rings" aria-hidden>
            <i style={{ ["--p" as string]: "78%" }} />
            <i style={{ ["--p" as string]: "42%" }} />
            <i style={{ ["--p" as string]: "20%" }} />
          </div>
          <div className="pad"><span style={{ color: "#ff453a", fontWeight: 600 }}>🔥 Pas</span><div style={{ fontSize: 34, fontWeight: 700 }} className="num">{total.toLocaleString("fr-FR")}</div><div className="small">Hier soir, de 18 h à 2 h · bouger, exercice, debout</div></div>
          <div className="chart" role="img" aria-label="Pas par heure">
            {h?.hours.map((x) => (
              <div key={x.h}><b style={{ height: `${(x.steps / max) * 100}%` }} /><span>{x.h}</span></div>
            ))}
          </div>
        </div>
        <p className="pad" style={{ fontSize: 16, lineHeight: 1.45 }}>{h?.comment}</p>
        <div className="group" style={{ marginTop: 12 }}>
          <div className="cell"><span className="grow t">❤️ Rythme cardiaque à 1:30</span><span className="muted">Pas de données (batterie)</span></div>
          <div className="cell"><span className="grow t">☕ Caféine</span><span className="muted">47 gobelets</span></div>
          <div className="cell"><span className="grow t">😴 Sommeil</span><span className="muted">« Inconscient » 1:36 – 7:00</span></div>
          <div className="cell"><span className="grow t">💧 Eau</span><span className="muted">Un verre. Le reste était du café.</span></div>
          <div className="cell"><span className="grow t">🧍 Debout</span><span className="muted">Beaucoup. Surtout entre deux morceaux.</span></div>
        </div>
      </div>
    </div>
  );
}
