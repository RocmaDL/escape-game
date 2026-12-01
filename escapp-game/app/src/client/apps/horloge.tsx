"use client";

// Horloge — Alarmes, horloges, minuteur (audit 03 §3.10).
// Écran minimal posé en phase 1 ; l’agent « applis perso » le remplace par le vrai contenu.
import { StubScreen } from "./stub";

export function HorlogeApp({ args = [] }: { args?: string[] }) {
  void args;
  return (
    <StubScreen
      id="horloge"
      title="Alarmes"
      empty="Aucune alarme"
    />
  );
}
