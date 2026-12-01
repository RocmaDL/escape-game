"use client";

// Fichiers — Documents de Max (audit 03 §3.10), ouverts dans le lecteur de documents papier.
// Écran minimal posé en phase 1 ; l’agent « applis perso » le remplace par le vrai contenu.
import { StubScreen } from "./stub";

export function FichiersApp({ args = [] }: { args?: string[] }) {
  void args;
  return (
    <StubScreen
      id="fichiers"
      title="Parcourir"
      empty="Aucun fichier récent"
    />
  );
}
