"use client";

import { useEffect, useMemo, useState } from "react";
import type { ArticleItem, GpsItem, HealthItem, NoteItem, PhotoItem, SearchResult, VideoItem, WifiItem } from "@/shared/types";
import { battery, useGame, useTicker, useView } from "../game";
import { go } from "../router";
import { NavBar, StatusBar } from "../ui/common";
import { Ico } from "../ui/icons";
import { ArticleView } from "../ui/media";

// ————————————————————————————————— Réglages

export function ReglagesApp({ sub }: { sub?: string }) {
  const { state, now } = useGame();
  useTicker(15000);
  const wifi = state.items.wifi as WifiItem | undefined;
  useView(sub === "wifi" ? "wifi" : null);
  const lvl = battery(state, now());
  if (sub === "wifi") {
    return (
      <div className="screen">
        <StatusBar />
        <NavBar backTo="#/reglages" backLabel="Réglages" title="Wi-Fi" />
        <div className="scroll" style={{ paddingBottom: 120 }}>
          <div className="group" style={{ marginTop: 8 }}>
            <div className="cell"><span className="grow t">Wi-Fi</span><span style={{ width: 50, height: 30, borderRadius: 16, background: "var(--ok)", position: "relative" }}><span style={{ position: "absolute", right: 2, top: 2, width: 26, height: 26, borderRadius: "50%", background: "#fff" }} /></span></div>
            <div className="cell"><span className="grow"><span className="t">Commissariat-Invités</span><span className="s">Non connecté : « accès réservé aux fonctionnaires »</span></span><Ico name="lock" size={14} /></div>
          </div>
          <h2 className="sec">{wifi?.where ?? "Réseaux"}</h2>
          <div className="group">
            {wifi?.networks.map((n) => (
              <div key={n.name} className="cell">
                <span className="grow t" style={{ fontFamily: "var(--font)" }}>{n.name}</span>
                {n.locked && <Ico name="lock" size={14} />}
                <span style={{ opacity: [0.4, 0.7, 1][n.strength - 1] }}><Ico name="wifi" size={18} /></span>
              </div>
            ))}
          </div>
          <p className="small pad" style={{ marginTop: 10 }}>Liste gardée en mémoire depuis la dernière position du téléphone.</p>
        </div>
      </div>
    );
  }
  if (sub === "batterie") {
    return (
      <div className="screen">
        <StatusBar />
        <NavBar backTo="#/reglages" backLabel="Réglages" title="Batterie" />
        <div className="scroll pad" style={{ paddingBottom: 120 }}>
          <div style={{ textAlign: "center", margin: "24px 0" }}>
            <div style={{ fontSize: 64, fontWeight: 800 }} className="num">{lvl} %</div>
            <div className="muted">⚡ En charge sur la prise de la cellule (merci le commissariat)</div>
          </div>
          <div className="group" style={{ margin: 0 }}>
            <div className="cell"><span className="grow t">Santé de la batterie</span><span className="muted">« Fatiguée, comme vous »</span></div>
            <div className="cell"><span className="grow t">Mode économie d’énergie</span><span className="muted">Activé automatiquement à 1 %</span></div>
            <div className="cell"><span className="grow t">Appli la plus gourmande</span><span className="muted">Mapz (GPS)</span></div>
          </div>
        </div>
      </div>
    );
  }
  if (sub === "infos") {
    return (
      <div className="screen">
        <StatusBar />
        <NavBar backTo="#/reglages" backLabel="Réglages" title="Informations" />
        <div className="scroll" style={{ paddingBottom: 120 }}>
          <div className="group" style={{ marginTop: 8 }}>
            {[["Nom", "jPhone de Max 🕺"], ["Modèle", "jPhone 12 (reconditionné, rayé)"], ["Opérateur", "Orangina Mobile"], ["Stockage", "98 % (photos de Biscotte)"], ["Code", "Date de naissance (on ne juge pas)"]].map(([k, v]) => (
              <div key={k} className="cell"><span className="grow t">{k}</span><span className="muted">{v}</span></div>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (sub === "bluetooth") {
    const devices = [
      ["Écouteurs de Camille", "À elle. Elle le rappelle à chaque garde."],
      ["Enceinte de Jojo", "Connue, trop connue. Nom : « LA MONTAGNE »."],
      ["Montre", "Dernière vue mardi. Elle a abandonné avant vous."],
    ];
    return (
      <div className="screen">
        <StatusBar />
        <NavBar backTo="#/reglages" backLabel="Réglages" title="Bluetooth" />
        <div className="scroll" style={{ paddingBottom: 120 }}>
          <h2 className="sec">Mes appareils</h2>
          <div className="group">
            {devices.map(([name, note]) => (
              <div key={name} className="cell"><span className="grow"><span className="t">{name}</span><span className="s">{note}</span></span></div>
            ))}
          </div>
          <p className="small pad">Rien à portée, ici. Le commissariat n’appaire pas les enceintes.</p>
        </div>
      </div>
    );
  }
  if (sub === "notifs") {
    const rows = [
      ["Messages", "Maman, l’avocat, le reste en silence"],
      ["WhatsUp", "Groupes inclus. Vous avez essayé de les quitter."],
      ["Gmaille", "Le gardien écrit. Vous lisez plus tard."],
      ["Facebouc", "La boulangerie, la mamie, le tram"],
      ["Santé", "« Vous avez peu bougé. » Mensonge, cette nuit."],
    ];
    return (
      <div className="screen">
        <StatusBar />
        <NavBar backTo="#/reglages" backLabel="Réglages" title="Notifications" />
        <div className="scroll" style={{ paddingBottom: 120 }}>
          <div className="group" style={{ marginTop: 8 }}>
            {rows.map(([name, note]) => (
              <div key={name} className="cell"><span className="grow"><span className="t">{name}</span><span className="s">{note}</span></span><span className="muted">Oui</span></div>
            ))}
          </div>
          <p className="small pad">Tout est allumé. Couper Maman n’a jamais tenu plus d’une heure.</p>
        </div>
      </div>
    );
  }
  return (
    <div className="screen">
      <StatusBar />
      <NavBar backTo="#/" backLabel="Accueil" />
      <h1 className="lt">Réglages</h1>
      <div className="scroll" style={{ paddingBottom: 120 }}>
        <div className="group">
          <button className="cell chev" onClick={() => go("#/reglages/infos")}><span className="av" style={{ background: "#56b4e9", width: 48, height: 48, fontSize: 20 }}>M</span><span className="grow"><span className="t">Maxime Duroc</span><span className="s">Identifiant, Nuage+, rien de payé</span></span></button>
        </div>
        <div className="group" style={{ marginTop: 20 }}>
          <div className="cell"><span className="grow t">✈️ Mode avion</span><span className="muted">Non</span></div>
          <button className="cell chev" onClick={() => go("#/reglages/wifi")}><span className="grow t">📶 Wi-Fi</span><span className="muted">Non connecté</span></button>
          <button className="cell chev" onClick={() => go("#/reglages/bluetooth")}><span className="grow t">🔵 Bluetooth</span><span className="muted">3 appareils</span></button>
          <button className="cell chev" onClick={() => go("#/reglages/batterie")}><span className="grow t">🔋 Batterie</span><span className="muted num">{lvl} %</span></button>
        </div>
        <div className="group" style={{ marginTop: 20 }}>
          <button className="cell chev" onClick={() => go("#/reglages/infos")}><span className="grow t">⚙️ Général</span></button>
          <button className="cell chev" onClick={() => go("#/reglages/notifs")}><span className="grow t">🔔 Notifications</span><span className="muted">Toutes (malheureusement)</span></button>
        </div>
      </div>
    </div>
  );
}
