"use client";

// Rappels — Listes de rappels (audit 03 §3.10) ; la notification « Rappel » d’events.ts y mène.
// Écran minimal posé en phase 1 ; l’agent « applis perso » le remplace par le vrai contenu.
import { StubScreen } from "./stub";

export function RappelsApp({ args = [] }: { args?: string[] }) {
  void args;
  return (
    <StubScreen
      id="rappels"
      title="Rappels"
      empty="Aucun rappel"
    />
  );
}
