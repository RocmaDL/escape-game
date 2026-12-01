// Vérifie après `npm run build` :
//  1. qu’aucune réponse ni révélation n’est dans le JS envoyé au navigateur (tout le contenu
//     de la fiction vit côté serveur, docs/BIBLE-TELEPHONE.md §10.1) ;
//  2. que le flou des matériaux iOS survit à la compilation CSS : aucune règle servie ne doit
//     garder `-webkit-backdrop-filter` sans `backdrop-filter` (audit 01, SYS-01).
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

// Réponses des énigmes et révélations par enveloppe. `ci` : recherche sans tenir compte de la casse.
const SECRETS = [
  // codes et réponses
  { s: "GZ-777-LB" }, { s: "GZ777LB" }, { s: "DINGDONGCAM14" }, { s: "DingDongCam-14" }, { s: "ENZOVANDERBECK" },
  { s: "BOULEVARDFOCH" }, { s: "212 boulevard Foch" }, { s: "boulevard Foch" }, { s: "GAETANDELATTRE" }, { s: "gerard1951" },
  // la vidéo, le compte du SUV et son propriétaire (env. 3 et 4)
  { s: "labestia", ci: true }, { s: "Enzo" }, { s: "Marzetti" },
  // la vérité (env. 5 et 6) : le conducteur, la maîtresse, l’accident
  { s: "Julie, sa femme" }, { s: "Julie M." }, { s: "Marchal" }, { s: "léopard" }, { s: "frein à main" }, { s: "point mort" },
  { s: "Pourquoi elle m’a fait ça" }, { s: "Tu me trompes" },
  // « 0135 » est trop court pour être suivi sans faux positif : signalé seulement s’il est cité entre guillemets.
  { s: "\"0135\"" }, { s: "'0135'" },
];

const walk = (d, ext, out = []) => {
  for (const f of readdirSync(d)) {
    const p = path.join(d, f);
    if (statSync(p).isDirectory()) walk(p, ext, out);
    else if (p.endsWith(ext)) out.push(p);
  }
  return out;
};

let bad = 0;
const js = walk(".next/static", ".js");
const texts = js.map((f) => [f, readFileSync(f, "utf8")]);
for (const { s, ci } of SECRETS) {
  const needle = ci ? s.toLowerCase() : s;
  const hits = texts.filter(([, t]) => (ci ? t.toLowerCase() : t).includes(needle)).map(([f]) => f);
  if (hits.length) {
    bad++;
    console.log(`✗ « ${s} » trouvé dans ${hits.join(", ")}`);
  }
}
console.log(bad ? `${bad} fuite(s)` : `✓ Aucune réponse dans ${js.length} fichiers client.`);

// CSS : une règle qui ne garde que le préfixe perd son flou dans Chrome et Android.
let cssBad = 0;
const css = walk(".next/static", ".css");
for (const f of css) {
  const t = readFileSync(f, "utf8");
  for (const m of t.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const body = m[2];
    if (/-webkit-backdrop-filter\s*:/.test(body) && !/(^|[;\s{])backdrop-filter\s*:/.test(body)) {
      cssBad++;
      if (cssBad <= 10) console.log(`✗ flou perdu : « ${m[1].trim().slice(0, 80)} » (${path.basename(f)})`);
    }
  }
}
console.log(cssBad ? `${cssBad} règle(s) CSS sans backdrop-filter` : `✓ Flou des matériaux intact dans ${css.length} feuilles CSS.`);

process.exit(bad || cssBad ? 1 : 0);
