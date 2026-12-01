"use client";

// Livraison de repas (Ubair Eats, bible §6.4) : commander à nouveau, rien entre 23 h et 2 h 30.
// Appli de décor : un seul écran crédible, sans champ de code ni rien qui ressemble à une
// énigme, rien de daté entre 23 h et 2 h 30 (audit 01, SYS-30). Écran minimal posé en
// phase 1 ; l’agent « Système A » le remplace.
import { StubScreen } from "../stub";
import type { DecorProps } from "./index";

export default function UbaireatsDecor({ args = [] }: DecorProps) {
  void args;
  return <StubScreen id="ubaireats" title="Commandes" empty="Aucune commande" />;
}
