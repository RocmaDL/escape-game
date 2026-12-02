// Buffet de La Famiglia Corleoni (soirée du 27 novembre) : lasagnes, chafing-dishes, nappe, enseigne, bol de « bonbons ».
// Un seul décor pour buffet (Steven), buffet-2 (la maison), buffet-3 (Jojo) et buffet-4 (lasagnes vues de dessus).
import { THREE, M, tex, drawCanvas, RoundedBoxGeometry, envMap } from "./gl3d.js";
import { chefCanvas } from "./cars.js";

const rnd = (a) => () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Dessus de lasagne gratinée : mozzarella fondue en cloques dorées, bords brûlés, sauce tomate qui affleure, basilic.
export function lasagnaTop({ w = 1024, h = 768, seed = 3, burnt = 0.5, basil = false } = {}) {
  const wv = TX.worley(seed), n = PH.noise(seed + 1), m = PH.noise(seed + 7), q = PH.noise(seed + 11), r = rnd(seed);
  const c = TX.canvas(w, h, (x, y) => {
    const cl = wv(x / 22, y / 22), bubble = (1 - TX.smooth(0.0, 0.45, cl.f1)) * 0.25;
    const edge = Math.min(x, y, w - x, h - y) / Math.min(w, h);
    // Grandes plaques gratinées, petites cloques sombres, croûte sur les bords
    const patch = TX.smooth(-0.05, 0.45, PH.fbm(n, x * 0.005, y * 0.005, 5) + burnt * 0.25);
    const brown = Math.min(1, patch * 0.8 + bubble * cl.id * patch + TX.smooth(0.12, 0.0, edge) * 0.95);
    const sauce = TX.smooth(0.22, 0.48, PH.fbm(q, x * 0.009, y * 0.009, 4) + TX.smooth(0.1, 0.0, edge) * 0.3) * (1 - patch * 0.5);
    const k = 1 + PH.fbm(m, x * 0.05, y * 0.05, 3) * 0.1;
    let col = [240, 206, 128].map((v) => v * k);
    col = col.map((v, i) => TX.mix(v, [196, 122, 48][i], brown));
    col = col.map((v, i) => TX.mix(v, [96, 50, 22][i], Math.max(0, brown - 0.7) * 2.0));
    col = col.map((v, i) => TX.mix(v, [168, 46, 22][i], sauce * 0.9));
    return col;
  });
  const g = c.getContext("2d");
  if (basil) for (let i = 0; i < 9; i++) {
    const x = w * (0.15 + r() * 0.7), y = h * (0.15 + r() * 0.7), s = 18 + r() * 14, a = r() * 6;
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = "#2f6a22"; g.beginPath(); g.ellipse(0, 0, s, s * 0.55, 0, 0, 7); g.fill();
    g.strokeStyle = "rgba(160,220,120,.5)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke();
    g.restore();
  }
  return c;
}
// Tranche de lasagne vue de côté : pâte, ragù, béchamel en couches irrégulières.
export function lasagnaSide({ w = 512, h = 256, seed = 5, layers = 5 } = {}) {
  const n = PH.noise(seed);
  return TX.canvas(w, h, (x, y) => {
    const t = y / h * layers + PH.fbm(n, x * 0.02, y * 0.02, 3) * 0.35, f = t - Math.floor(t);
    const k = 1 + PH.fbm(n, x * 0.2, y * 0.2, 2) * 0.12;
    if (y < h * 0.06) return [196, 120, 50].map((v) => v * k);
    if (f < 0.22) return [238, 212, 150].map((v) => v * k);
    if (f < 0.62) return [150, 44, 20].map((v) => v * k * (0.85 + PH.fbm(n, x * 0.3, y * 0.3, 2) * 0.3));
    return [246, 236, 214].map((v) => v * k);
  });
}

// Plat inox rectangulaire avec la lasagne, une part déjà servie (on voit les couches).
export function lasagnaTray({ L = 0.53, W = 0.32, seed = 3, served = 1, burnt = 0.5 } = {}) {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: "#e0e2e4", metalness: 1, roughness: 0.3 });
  // Bac ouvert : fond + quatre parois (la lasagne est DANS le bac, sous le rebord)
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(L, 0.004, W), steel); bottom.position.y = 0.002; g.add(bottom);
  for (const [w, d, x, z] of [[L, 0.004, 0, W / 2], [L, 0.004, 0, -W / 2], [0.004, W, L / 2, 0], [0.004, W, -L / 2, 0]]) { const wl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.065, d), steel); wl.position.set(x, 0.0325, z); g.add(wl); }
  // Rebord roulé (cadre, pas une plaque)
  for (const [w, d, x, z] of [[L + 0.03, 0.02, 0, W / 2 + 0.008], [L + 0.03, 0.02, 0, -W / 2 - 0.008], [0.02, W, L / 2 + 0.008, 0], [0.02, W, -L / 2 - 0.008, 0]]) { const rm = new THREE.Mesh(new RoundedBoxGeometry(w, 0.008, d, 2, 0.003), steel); rm.position.set(x, 0.066, z); g.add(rm); }
  const topC = lasagnaTop({ seed, burnt });
  // Relief des cloques : la texture sert aussi de carte de bosses (gratiné = creux, fromage = bombé)
  const top = new THREE.MeshStandardMaterial({ map: tex(topC, { wrap: false }), bumpMap: tex(topC, { wrap: false, srgb: false }), bumpScale: 4, roughness: 0.34 });
  const side = new THREE.MeshStandardMaterial({ map: tex(lasagnaSide({ seed: seed + 2 }), { wrap: false }), roughness: 0.6 });
  // Bloc de lasagne (on retire `served` parts au bout)
  const cut = served * 0.12, bl = L - 0.008 - cut;
  const block = new THREE.Mesh(new THREE.BoxGeometry(bl, 0.05, W - 0.008, 24, 1, 16), [side, side, top, side, side, side]);
  const p = block.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + Math.sin(p.getX(i) * 40 + seed) * 0.003 + Math.cos(p.getZ(i) * 50) * 0.002);
  block.geometry.computeVertexNormals();
  block.position.set(-cut / 2, 0.03, 0); g.add(block);
  // Sauce au fond de la place vide
  if (served) { const sp = new THREE.Mesh(new THREE.PlaneGeometry(cut, W - 0.03), new THREE.MeshStandardMaterial({ color: "#7a1c0c", roughness: 0.25 })); sp.rotation.x = -Math.PI / 2; sp.position.set(L / 2 - cut / 2 - 0.01, 0.024, 0); g.add(sp); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// Chafing-dish (réchaud de buffet) : cuve, couvercle rabattu, pieds.
export function chafing({ L = 0.62, W = 0.38 } = {}) {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: "#e8eaec", metalness: 1, roughness: 0.28 });
  const base = new THREE.Mesh(new RoundedBoxGeometry(L, 0.11, W, 3, 0.02), steel); base.position.y = 0.11; g.add(base);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 8), steel); leg.position.set(sx * (L / 2 - 0.04), 0.04, sz * (W / 2 - 0.04)); g.add(leg); }
  // Couvercle à charnière, ouvert vers l’arrière
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(W * 0.5, W * 0.5, L, 32, 1, true, -Math.PI / 2, Math.PI * 0.45), new THREE.MeshStandardMaterial({ color: "#e8eaec", metalness: 1, roughness: 0.28, side: THREE.DoubleSide }));
  lid.rotation.z = Math.PI / 2; lid.position.set(0, 0.17, -W * 0.05); g.add(lid);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// Bol en verre de « bonbons » : dragées et bonbons acidulés de toutes les couleurs.
export function candyBowl({ r = 0.12, seed = 9, n = 140 } = {}) {
  const g = new THREE.Group(), rr = rnd(seed);
  const prof = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16, a = t * Math.PI * 0.5; prof.push(new THREE.Vector2(0.04 + Math.sin(a) * (r - 0.04), (1 - Math.cos(a)) * r * 0.95)); }
  prof.push(new THREE.Vector2(r + 0.004, r * 0.97));
  const glass = new THREE.MeshPhysicalMaterial({ color: "#f4fbff", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.22, clearcoat: 1, clearcoatRoughness: 0.02, side: THREE.DoubleSide, depthWrite: false });
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), glass);
  bowl.renderOrder = 2; g.add(bowl);
  const rimM = new THREE.Mesh(new THREE.TorusGeometry(r + 0.002, 0.003, 8, 64), new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.05, transparent: true, opacity: 0.6 }));
  rimM.rotation.x = Math.PI / 2; rimM.position.y = r * 0.95; g.add(rimM);
  const cols = ["#e8202a", "#ffd21f", "#2bb24c", "#1f6fe0", "#ff5ab4", "#ff8a10", "#8e3fd6", "#ffffff"];
  const mats = cols.map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }));
  for (let i = 0; i < n; i++) {
    const a = rr() * Math.PI * 2, d = Math.sqrt(rr()) * (r - 0.02), lay = rr();
    const y = 0.015 + lay * r * 0.75 * (0.4 + (1 - d / r) * 0.6);
    const kind = rr();
    const geo = kind < 0.5 ? new THREE.SphereGeometry(0.009, 10, 8) : kind < 0.8 ? new THREE.CapsuleGeometry(0.006, 0.01, 4, 8) : new THREE.CylinderGeometry(0.009, 0.009, 0.006, 12);
    const c = new THREE.Mesh(geo, mats[Math.floor(rr() * mats.length)]);
    if (kind < 0.5) c.scale.set(1, 0.7, 1);
    c.position.set(Math.cos(a) * d * (0.55 + 0.45 * y / r), y, Math.sin(a) * d * (0.55 + 0.45 * y / r));
    c.rotation.set(rr() * 6, rr() * 6, rr() * 6);
    c.castShadow = true;
    g.add(c);
  }
  // Petit tas au sommet (bol bien rempli)
  return g;
}

// Enseigne de La Famiglia (kakémono imprimé) : logo du chef, « La Famiglia » en italique, « Corleoni · dal 1987 ».
export function famigliaBanner() {
  const chef = chefCanvas();
  return drawCanvas(800, 2000, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#14100f"); g.addColorStop(1, "#231917");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    // Bande tricolore
    const band = [["#1f8a3a", 0], ["#f4f1ea", 1], ["#c4121a", 2]];
    for (const [c, i] of band) { x.fillStyle = c; x.fillRect(i * (w / 3), 120, w / 3, 26); x.fillRect(i * (w / 3), h - 146, w / 3, 26); }
    x.drawImage(chef, w / 2 - 210, 300, 420, 420);
    x.fillStyle = "#f4ead2"; x.textAlign = "center";
    x.font = "italic 800 150px Playfair Display"; x.fillText("La Famiglia", w / 2, 960);
    x.font = "700 92px Playfair Display"; x.fillText("Corleoni", w / 2, 1100);
    x.fillStyle = "#d8b45a"; x.font = "600 58px Inter"; x.fillText("· dal 1987 ·", w / 2, 1220);
    x.fillStyle = "#cfc4ad"; x.font = "500 44px Inter"; x.fillText("Traiteur · Valmont-sur-Deûle", w / 2, 1520);
    x.font = "italic 500 54px Playfair Display"; x.fillText("« Comme chez Nonna »", w / 2, 1640);
    x.strokeStyle = "#d8b45a"; x.lineWidth = 6; x.strokeRect(40, 230, w - 80, h - 480);
  });
}

// Nappe blanche du buffet : tissu damassé, plis verticaux sur le devant.
export function tablecloth({ L = 3.2, W = 0.9, H = 0.76, color = "#f6f3ec" } = {}) {
  const g = new THREE.Group();
  const weave = TX.fabric({ w: 512, h: 512, seed: 4, color: [246, 243, 236], weave: 2 });
  const m = new THREE.MeshStandardMaterial({ color, map: tex(weave, { repeat: [L * 2, W * 2] }), roughness: 0.9 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(L, 0.02, W), m); top.position.y = H; g.add(top);
  const skirt = new THREE.PlaneGeometry(L, H, 160, 1), p = skirt.attributes.position;
  for (let i = 0; i < p.count; i++) { const xx = p.getX(i), yy = p.getY(i); p.setZ(i, Math.sin(xx * 34) * 0.012 * (0.5 - yy / H) + Math.sin(xx * 9) * 0.006); }
  skirt.computeVertexNormals();
  const front = new THREE.Mesh(skirt, m); front.position.set(0, H / 2, W / 2 + 0.012); g.add(front);
  for (const sx of [-1, 1]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(W, H), m); s.rotation.y = sx * Math.PI / 2; s.position.set(sx * (L / 2 + 0.01), H / 2, 0); g.add(s); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// Le buffet complet dans la salle de réception du château. luca : Luca derrière la table (mains et tablier).
// Renvoie les objets utiles (bol, enseigne, plats) pour les cadrages et les zones d’indice.
export function buffetSet(st, { luca = true, party = true, figure = null } = {}) {
  const { scene } = st;
  const room = new THREE.Group(); scene.add(room);
  // Reflets de la salle (lustre, fenêtres, spots colorés) sur l’inox et le verre
  scene.environment = envMap(st.renderer, { top: "#3a2a20", horizon: "#5a3a2a", ground: "#2a1a12", intensity: 3, lights: [{ dir: [0.1, 1, 0.3], color: "#ffd2a0", intensity: 14, w: 0.3, h: 0.3 }, { dir: [-1, 0.3, -0.2], color: "#ff3fa4", intensity: 5, w: 0.3, h: 0.2 }, { dir: [1, 0.25, -0.3], color: "#8a6aff", intensity: 5, w: 0.3, h: 0.2 }, { dir: [0, 0.4, 1], color: "#ffe8c8", intensity: 6, w: 0.8, h: 0.2 }] });
  // Sol parquet, mur sombre, rideau
  const parquet = TX.wood({ w: 1024, h: 1024, seed: 31, planks: 128, base: [150, 104, 64], dark: [92, 60, 34] });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ map: tex(parquet, { repeat: [10, 10] }), roughness: 0.45 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; room.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), M.matte("#3b2a24", 0.9)); wall.position.set(0, 4, -2.2); wall.receiveShadow = true; room.add(wall);
  const curtain = new THREE.PlaneGeometry(6, 4, 200, 1), cp = curtain.attributes.position;
  for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 14) * 0.05);
  curtain.computeVertexNormals();
  const cur = new THREE.Mesh(curtain, M.matte("#5a1220", 0.95)); cur.position.set(-0.5, 2, -2.1); cur.receiveShadow = true; room.add(cur);
  // Table et nappe
  const cloth = tablecloth({ L: 3.4, W: 0.9 }); room.add(cloth);
  const H = 0.77;
  // Kakémono de La Famiglia derrière la table
  const ban = new THREE.Group(); ban.position.set(0.95, 0, -1.25); room.add(ban);
  const bc = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 2.0), new THREE.MeshStandardMaterial({ map: tex(famigliaBanner(), { wrap: false }), roughness: 0.55 }));
  bc.position.y = 1.08; bc.name = "banner"; ban.add(bc);
  const foot = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.07, 0.22, 2, 0.02), new THREE.MeshStandardMaterial({ color: "#9aa0a6", metalness: 1, roughness: 0.3 })); foot.position.y = 0.035; ban.add(foot);
  // Plats : trois chafing-dishes de lasagnes
  const trays = [];
  for (const [x, s, sv] of [[-1.05, 3, 1], [-0.32, 8, 2], [0.42, 13, 0]]) {
    const c = chafing(); c.position.set(x, H, -0.05); room.add(c);
    const t = lasagnaTray({ seed: s, served: sv }); t.position.set(x, H + 0.166, -0.05); room.add(t);
    trays.push(t);
  }
  // Pile d’assiettes, serviettes rouges, verres
  for (let i = 0; i < 9; i++) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.012, 40), M.matte("#f7f6f2", 0.25)); pl.position.set(1.3, H + 0.012 + i * 0.013, 0.05); pl.castShadow = true; room.add(pl); }
  for (let i = 0; i < 6; i++) { const nap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.008, 0.16), M.matte("#b0181e", 0.9)); nap.position.set(1.3 + (i % 2) * 0.02, H + 0.02 + i * 0.008, -0.28 + (i % 3) * 0.01); nap.rotation.y = i * 0.2; room.add(nap); }
  const glassM = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.03, transparent: true, opacity: 0.25, clearcoat: 1, depthWrite: false });
  for (let i = 0; i < 8; i++) { const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.11, 24, 1, true), glassM); gl.position.set(-1.5 + (i % 4) * 0.09, H + 0.065, 0.12 + Math.floor(i / 4) * 0.09); room.add(gl); }
  // Le bol de « bonbons », au bout de la table, bien en vue, avec son étiquette pliée
  const bowl = candyBowl({ r: 0.12, seed: 21, n: 170 }); bowl.position.set(0.78, H + 0.01, 0.2); bowl.name = "bowl"; room.add(bowl);
  const lab = drawCanvas(256, 96, (x, w, h) => { x.fillStyle = "#f6f1e4"; x.fillRect(0, 0, w, h); x.fillStyle = "#6d1b24"; x.font = "italic 700 44px Playfair Display"; x.textAlign = "center"; x.fillText("Dolcetti", w / 2, 62); });
  const tent = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.045), new THREE.MeshStandardMaterial({ map: tex(lab, { wrap: false }), roughness: 0.8 }));
  tent.position.set(0.6, H + 0.03, 0.34); tent.rotation.x = -0.35; tent.rotation.y = 0.25; room.add(tent);
  // Fête en arrière-plan : projecteurs colorés sur le mur
  if (party) for (const [x, c] of [[-3, "#ff3fa4"], [2.6, "#7b5cff"], [-0.6, "#ffb347"]]) { const l = new THREE.SpotLight(c, 40, 12, 0.6, 0.8, 2); l.position.set(x, 3.6, 1.5); l.target.position.set(x * 0.8, 1.6, -2.2); room.add(l, l.target); }
  let lucaFig = null;
  if (luca && figure) {
    lucaFig = figure("luca", { armR: [0.95, 0.15, 1.0], armL: [0.8, 0.1, 1.15], head: [0, 0.35], lean: 0.12 });
    lucaFig.position.set(-0.3, 0, -0.75); room.add(lucaFig);
  }
  return { room, bowl, banner: bc, trays, luca: lucaFig, H };
}
