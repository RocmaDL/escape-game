"use client";

// Magasin d’applis parodique : « Mises à jour (9) », « jOS 18.2 · Installer cette nuit ? ».
// Appli de décor : un seul écran crédible, sans champ de code ni rien qui ressemble à une
// énigme, rien de daté entre 23 h et 2 h 30 (audit 01, SYS-30). Écran minimal posé en
// phase 1 ; l’agent « Système A » le remplace.
import { StubScreen } from "../stub";
import type { DecorProps } from "./index";

export default function JstoreDecor({ args = [] }: DecorProps) {
  void args;
  return <StubScreen id="jstore" title="Mises à jour" empty="Aucune mise à jour" />;
}
