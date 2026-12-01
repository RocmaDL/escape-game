"use client";

// Dictaphone — Enregistrements vocaux (audit 03 §2.7).
// Écran minimal posé en phase 1 ; l’agent « applis perso » le remplace par le vrai contenu.
import { StubScreen } from "./stub";

export function DictaphoneApp({ args = [] }: { args?: string[] }) {
  void args;
  return (
    <StubScreen
      id="dictaphone"
      title="Tous les enregistrements"
      empty="Aucun enregistrement"
    />
  );
}
