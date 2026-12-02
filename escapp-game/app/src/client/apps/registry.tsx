"use client";

// Registre des applis du téléphone : identifiant (shared/types.ts, APP_IDS) → écran.
// GameRoot route toutes les applis par ici (#/<id>/<arg1>/<arg2>…). Pour ajouter une appli :
// son identifiant dans APP_IDS, son icône et son nom dans ui/icons.tsx, son entrée ici.
//   - « jeu »   : les 14 applis des énigmes et de la vie de Max, chargées avec la page ;
//   - « perso » : applis du quotidien (audit 03), un fichier apps/<id>.tsx chacune ;
//   - « décor » : un seul écran chacune (audit 01, SYS-30), apps/decor/<id>.tsx, chargées à la
//                 demande (React.lazy) et préchargées pendant un temps mort (preloadApps).
import type { ReactNode } from "react";
import type { AppId } from "@/shared/types";
import { APP_NAMES } from "../ui/icons";
import { AppareilApp } from "./appareil";
import { CalculatriceApp } from "./calculatrice";
import { CalendrierApp } from "./calendrier";
import { DecorApp, preloadDecorApps, type DecorId } from "./decor";
import { DictaphoneApp } from "./dictaphone";
import { FaceboucApp } from "./facebouc";
import { FichiersApp } from "./fichiers";
import { GalerieApp } from "./galerie";
import { GmailleApp } from "./gmaille";
import { HorlogeApp } from "./horloge";
import { InstagrimApp } from "./instagrim";
import { MapzApp } from "./mapz";
import { MessagesApp } from "./messages";
import { MeteoApp } from "./meteo";
import { NavigateurApp } from "./navigateur";
import { NotesApp } from "./notes";
import { OutesApp } from "./outes";
import { RappelsApp } from "./rappels";
import { ReglagesApp } from "./reglages";
import { SanteApp } from "./sante";
import { TelephoneApp } from "./phone";
import { WalletteApp } from "./wallette";

export type AppKind = "jeu" | "perso" | "decor";

export interface AppDef {
  id: AppId;
  /** Nom sous l’icône (ui/icons.tsx). */
  name: string;
  kind: AppKind;
  /** Écran de l’appli ; `args` = suite de la route (#/galerie/album/x → ["album", "x"]). */
  render: (args: string[]) => ReactNode;
}

type Entry = Omit<AppDef, "id" | "name">;
const jeu = (render: Entry["render"]): Entry => ({ kind: "jeu", render });
const perso = (render: Entry["render"]): Entry => ({ kind: "perso", render });
const decor = (id: DecorId): Entry => ({ kind: "decor", render: (args) => <DecorApp id={id} args={args} /> });

const ENTRIES: Record<AppId, Entry> = {
  // ——— jeu
  messages: jeu(([thread]) => <MessagesApp app="messages" thread={thread} />),
  whatsup: jeu(([thread, focus]) => <MessagesApp app="whatsup" thread={thread} focus={focus} />),
  gmaille: jeu(([id]) => <GmailleApp id={id} />),
  instagrim: jeu(([sub, arg]) => <InstagrimApp sub={sub} arg={arg} />),
  facebouc: jeu(([id]) => <FaceboucApp id={id} />),
  navigateur: jeu(([id]) => <NavigateurApp id={id} />),
  reglages: jeu(([sub]) => <ReglagesApp sub={sub} />),
  mapz: jeu(([sub]) => <MapzApp sub={sub} />),
  galerie: jeu(([sub, arg]) => <GalerieApp sub={sub} arg={arg} />),
  telephone: jeu(() => <TelephoneApp />),
  notes: jeu(([id, arg]) => <NotesApp id={id} arg={arg} />),
  sante: jeu(([sub]) => <SanteApp sub={sub} />),
  meteo: jeu(() => <MeteoApp />),
  calendrier: jeu(([day]) => <CalendrierApp day={day} />),
  // ——— perso
  wallette: perso((args) => <WalletteApp args={args} />),
  horloge: perso((args) => <HorlogeApp args={args} />),
  rappels: perso((args) => <RappelsApp args={args} />),
  fichiers: perso((args) => <FichiersApp args={args} />),
  outes: perso((args) => <OutesApp args={args} />),
  dictaphone: perso((args) => <DictaphoneApp args={args} />),
  appareil: perso((args) => <AppareilApp args={args} />),
  calculatrice: perso((args) => <CalculatriceApp args={args} />),
  // ——— décor
  jstore: decor("jstore"),
  linkedout: decor("linkedout"),
  tchims: decor("tchims"),
  spotifaille: decor("spotifaille"),
  ubaireats: decor("ubaireats"),
  hiboulingo: decor("hiboulingo"),
  creditnord: decor("creditnord"),
  doctoliste: decor("doctoliste"),
  stravaille: decor("stravaille"),
  bonrecoin: decor("bonrecoin"),
  candycrouche: decor("candycrouche"),
  trains: decor("trains"),
  boussole: decor("boussole"),
  lavoix: decor("lavoix"),
};

export const APPS: Record<AppId, AppDef> = Object.fromEntries(
  (Object.keys(ENTRIES) as AppId[]).map((id) => [id, { id, name: APP_NAMES[id], ...ENTRIES[id] }]),
) as Record<AppId, AppDef>;

export function isAppId(id: string | undefined): id is AppId {
  return !!id && Object.prototype.hasOwnProperty.call(ENTRIES, id);
}

/** Écran de la route #/<app>/…, ou null si ce n’est pas une appli connue. */
export function renderApp(route: string[]): ReactNode | null {
  const [app, ...args] = route;
  return isAppId(app) ? APPS[app].render(args) : null;
}

/** Précharge les applis chargées à la demande (décor), une fois, pendant un temps mort. */
export function preloadApps() {
  const run = () => preloadDecorApps();
  if (typeof window === "undefined") return;
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 2500);
}
