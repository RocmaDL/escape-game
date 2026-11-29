"use client";

import dynamic from "next/dynamic";
import { Spinner } from "./ui/common";

// Le téléphone dépend de la session de l’onglet. On ne l’hydrate pas depuis le
// HTML du serveur : cette hydratation laissait l’écran sur « Connexion à la partie ».
const GameRoot = dynamic(() => import("./GameRoot").then((m) => m.GameRoot), {
  ssr: false,
  loading: () => (
    <div className="stage">
      <main className="device">
        <Spinner label="Connexion à la partie…" />
      </main>
      <p className="stage-note">L’Afterwork se joue sur téléphone. Sur ordinateur, il s’affiche dans un cadre de téléphone.</p>
    </div>
  ),
});

export function GameClient({ code }: { code: string }) {
  return <GameRoot code={code} />;
}
