"use client";

// Applis de décor (audit 01, SYS-30 et SYS-31) : chacune dans son fichier, chargée à la
// demande (React.lazy) pour ne pas alourdir le premier affichage. Le registre
// (../registry.tsx) les route ; `preloadDecorApps()` les précharge pendant un temps mort
// pour que l’ouverture depuis l’accueil ne montre jamais d’écran vide.
import "./decor.css";
import { lazy, Suspense, type ComponentType } from "react";
import type { AppId } from "@/shared/types";

export interface DecorProps {
  /** Suite de la route après l’identifiant de l’appli (#/jstore/a/b → ["a", "b"]). */
  args?: string[];
}

type Loader = () => Promise<{ default: ComponentType<DecorProps> }>;

const LOADERS = {
  jstore: () => import("./jstore"),
  linkedout: () => import("./linkedout"),
  tchims: () => import("./tchims"),
  spotifaille: () => import("./spotifaille"),
  ubaireats: () => import("./ubaireats"),
  hiboulingo: () => import("./hiboulingo"),
  creditnord: () => import("./creditnord"),
  doctoliste: () => import("./doctoliste"),
  stravaille: () => import("./stravaille"),
  bonrecoin: () => import("./bonrecoin"),
  candycrouche: () => import("./candycrouche"),
  trains: () => import("./trains"),
  boussole: () => import("./boussole"),
  lavoix: () => import("./lavoix"),
} satisfies Partial<Record<AppId, Loader>>;

export type DecorId = keyof typeof LOADERS;

/** Identifiants des applis de décor, dans l’ordre du registre. */
export const DECOR_APPS = Object.keys(LOADERS) as DecorId[];

const LAZY = {} as Record<DecorId, ComponentType<DecorProps>>;
for (const id of DECOR_APPS) LAZY[id] = lazy(LOADERS[id] as Loader);

export function isDecorApp(id: string): id is DecorId {
  return id in LOADERS;
}

/** Écran d’une appli de décor (fond noir pendant le chargement, sans indicateur). */
export function DecorApp({ id, args }: { id: DecorId; args?: string[] }) {
  const C = LAZY[id];
  return (
    <Suspense fallback={<div className="screen dc-blank" aria-busy="true" />}>
      <C args={args} />
    </Suspense>
  );
}

let preloaded = false;
/** Précharge toutes les applis de décor (à appeler pendant un temps mort, une seule fois). */
export function preloadDecorApps() {
  if (preloaded) return;
  preloaded = true;
  for (const id of DECOR_APPS) void LOADERS[id]().catch(() => { preloaded = false; });
}
