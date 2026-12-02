import type { MetadataRoute } from "next";

/**
 * Manifeste commun (audit 08, §1). `id` reste « / » : que l’appli soit ajoutée depuis l’accueil
 * ou depuis le lien d’une partie, c’est la même appli pour le navigateur.
 */
export function baseManifest(startUrl = "/"): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "L’Afterwork",
    short_name: "L’Afterwork",
    description: "Une enquête comique à plusieurs, chacun sur son téléphone.",
    start_url: startUrl,
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#000000",
    theme_color: "#000000",
    lang: "fr",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
