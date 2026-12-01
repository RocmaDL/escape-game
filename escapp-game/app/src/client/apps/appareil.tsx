"use client";

// Appareil photo : le même viseur que sur l’écran verrouillé et dans le centre de contrôle
// (screens/lock.tsx, CameraView). Fermer revient à l’accueil.
import { go } from "../router";
import { CameraView } from "../screens/lock";

export function AppareilApp({ args = [] }: { args?: string[] }) {
  void args;
  return (
    <div className="screen" style={{ background: "#000" }}>
      <CameraView onClose={() => go("#/")} />
    </div>
  );
}
