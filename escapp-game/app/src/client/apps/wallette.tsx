"use client";

// Wallette — Cartes et paiements (audit 03 §3.10) : cartes empilées, paiements récents, badge Synergex.
// Écran minimal posé en phase 1 ; l’agent « applis perso » le remplace par le vrai contenu.
import { StubScreen } from "./stub";

export function WalletteApp({ args = [] }: { args?: string[] }) {
  void args;
  return (
    <StubScreen
      id="wallette"
      title="Wallette"
      empty="Aucune carte"
      hint="Les cartes de paiement, les billets et les cartes de fidélité ajoutés apparaissent ici."
    />
  );
}
