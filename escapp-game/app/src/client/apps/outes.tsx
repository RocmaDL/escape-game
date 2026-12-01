"use client";

// OùT’es — Localisation des proches et des appareils (audit 03 §3.10). Jamais Gaëtan, jamais la Clio, jamais une heure de cette nuit.
// Écran minimal posé en phase 1 ; l’agent « applis perso » le remplace par le vrai contenu.
import { StubScreen } from "./stub";

export function OutesApp({ args = [] }: { args?: string[] }) {
  void args;
  return (
    <StubScreen
      id="outes"
      title="Appareils"
      empty="Aucun appareil"
    />
  );
}
