import type { MetadataRoute } from "next";
import { baseManifest } from "@/shared/manifest";

// Manifeste de l’accueil. Sur la page d’une partie, install.tsx remplace le lien par
// /api/manifest/<code> : l’appli installée s’ouvre directement sur cette partie.
export default function manifest(): MetadataRoute.Manifest {
  return baseManifest("/");
}
