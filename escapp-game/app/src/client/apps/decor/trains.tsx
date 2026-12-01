"use client";

// Trains régionaux (Trains du Nord) : billets passés, train de 7:48 supprimé.
// Appli de décor : un seul écran crédible, sans champ de code ni rien qui ressemble à une
// énigme, rien de daté entre 23 h et 2 h 30 (audit 01, SYS-30). Écran minimal posé en
// phase 1 ; l’agent « Système A » le remplace.
import { StubScreen } from "../stub";
import type { DecorProps } from "./index";

export default function TrainsDecor({ args = [] }: DecorProps) {
  void args;
  return <StubScreen id="trains" title="Mes voyages" empty="Aucun voyage à venir" />;
}
