"use client";

// Calculette : la calculatrice du centre de contrôle (screens/tools.tsx, CalcSheet), en
// plein écran avec les grandes touches rondes d’iOS.
import { go } from "../router";
import { CalcSheet } from "../screens/tools";
import { StatusBar } from "../ui/common";

export function CalculatriceApp({ args = [] }: { args?: string[] }) {
  void args;
  return (
    <div className="screen calc-app">
      <StatusBar />
      <div className="calc-app-in">
        <CalcSheet onClose={() => go("#/")} />
      </div>
    </div>
  );
}
