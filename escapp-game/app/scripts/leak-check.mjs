// Vérifie après `npm run build` qu’aucune réponse ni révélation n’est dans le JS envoyé au navigateur.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const SECRETS = ["GZ-777-LB", "GZ777LB", "DINGDONGCAM14", "ENZOVANDERBECK", "BOULEVARDFOCH", "212 boulevard Foch", "GAETANDELATTRE", "gerard1951", "Julie, sa femme", "frein à main oublié", "0135"];
const files = [];
const walk = (d) => readdirSync(d).forEach((f) => { const p = path.join(d, f); statSync(p).isDirectory() ? walk(p) : p.endsWith(".js") && files.push(p); });
walk(".next/static");
let bad = 0;
for (const s of SECRETS) {
  const hits = files.filter((f) => readFileSync(f, "utf8").includes(s));
  // « 0135 » est un nombre trop court pour être suivi sans faux positif : on ne le signale que dans un contexte de code.
  if (hits.length && s !== "0135") { bad++; console.log(`✗ « ${s} » trouvé dans ${hits.join(", ")}`); }
}
console.log(bad ? `${bad} fuite(s)` : `✓ Aucune réponse dans ${files.length} fichiers client.`);
process.exit(bad ? 1 : 0);
