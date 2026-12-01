"use client";

// Le journal de Valmont (bible §4.2 : La Voix de Valmont) : articles, notifications, direct de l’audience.
// Appli de décor : un seul écran crédible, sans champ de code ni rien qui ressemble à une
// énigme, rien de daté entre 23 h et 2 h 30 (audit 01, SYS-30). Écran minimal posé en
// phase 1 ; l’agent « Système A » le remplace.
import { StubScreen } from "../stub";
import type { DecorProps } from "./index";

export default function LavoixDecor({ args = [] }: DecorProps) {
  void args;
  return <StubScreen id="lavoix" title="La Voix de Valmont" empty="Aucun article" />;
}
