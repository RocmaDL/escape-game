"use client";

import { useEffect, useMemo, useState } from "react";
import type { ArticleItem, GpsItem, HealthItem, NoteItem, PhotoItem, SearchResult, VideoItem, WifiItem } from "@/shared/types";
import { battery, useGame, useTicker, useView } from "../game";
import { go } from "../router";
import { NavBar, StatusBar } from "../ui/common";
import { Ico } from "../ui/icons";
import { ArticleView } from "../ui/media";

// ————————————————————————————————— Notes & Santé

export function NotesApp({ id }: { id?: string; arg?: string }) {
  const { state } = useGame();
  const notes = Object.values(state.items).filter((i): i is NoteItem => i.kind === "note");
  const n = notes.find((x) => x.id === id);
  if (n) {
    return (
      <div className="screen" style={{ background: "#1c1c1e" }}>
        <StatusBar />
        <NavBar backTo="#/notes" backLabel="Notes" />
        <div className="scroll pad" style={{ userSelect: "text" }}>
          <h1 className="t1">{n.title}</h1>
          <p className="small">{n.at}</p>
          {n.body.map((l, i) => <p key={i} style={{ fontSize: 18, lineHeight: 1.5, margin: "6px 0" }}>{l}</p>)}
        </div>
      </div>
    );
  }
  return (
    <div className="screen">
      <StatusBar />
      <NavBar backTo="#/" backLabel="Accueil" />
      <h1 className="lt">Notes</h1>
      <div className="scroll" style={{ paddingBottom: 120 }}>
        <div className="note-grid">
          {notes.map((x) => (
            <button key={x.id} className="note-card" onClick={() => go(`#/notes/${x.id}`)}>
              <b>{x.title}</b>
              <span>{x.at}</span>
              <p>{x.body[0]}</p>
            </button>
          ))}
          {notes.length === 0 && <p className="empty">Aucune note. Max n’écrit que sous la contrainte.</p>}
        </div>
      </div>
    </div>
  );
}

