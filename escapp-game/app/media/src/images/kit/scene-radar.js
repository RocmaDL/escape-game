// Radar de feu rouge du 212 bd Foch, 28/11/2026, 0 h 52 min 17 s : la Bestia grille le feu à 87 km/h.
// Une seule scène pour `radar-flou` (cliché infrarouge officiel) et `radar-net` (le même, « défloutée » par Jojo).
// Deux vues comme sur un vrai cliché : vue d’ensemble (le véhicule, le feu rouge) et agrandissement du pare-brise.
// Au volant : quelque chose noué sur la tête (la cravate de Max, façon Rambo) ; un passager à l’arrière.
import { THREE, stage, renderLinear, M, tex, ground, envMap, castAll, glowSprite, drawCanvas, RoundedBoxGeometry } from "./gl3d.js";
import { bestia } from "./cars.js";
import { figure, LOOKS } from "./people3d.js";
import { streetLamp } from "./world3d.js";

export function radarScene({ w, h }) {
  const st = stage({ w, h, ss: 2, fov: 30, shadows: false });
  const { scene, renderer } = st;
  scene.background = new THREE.Color("#000");
  scene.environment = envMap(renderer, { top: "#020203", horizon: "#0c0c0e", ground: "#030303", lights: [{ dir: [0.3, 0.5, 0.6], color: "#ffd8a0", intensity: 30, w: 0.08, h: 0.03 }, { dir: [-0.6, 0.45, 0.3], color: "#ffd8a0", intensity: 25, w: 0.06, h: 0.03 }, { dir: [0.1, 0.9, 0.1], color: "#ffffff", intensity: 6, w: 0.5, h: 0.2 }] });
  // Chaussée : bitume, ligne d’arrêt, passage piéton, marquages
  const asph = TX.asphalt({ w: 1024, h: 1024, seed: 9, tone: 1.1 });
  scene.add(ground(200, { map: tex(asph), rough: 0.8, tile: 3 }));
  const paint = M.matte("#e8e8e2", 0.6);
  const strip = (x, z, sx, sz) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), paint); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.006, z); scene.add(m); };
  strip(6.5, 0, 0.4, 7.5);                                   // ligne d’arrêt
  for (let i = 0; i < 6; i++) strip(9.5, -3 + i * 1.2, 2.6, 0.55); // passage piéton
  for (let i = 0; i < 8; i++) strip(-30 + i * 7, 0.08, 3, 0.15);   // ligne médiane
  // La Bestia, lancée vers le radar, phares allumés
  const car = castAll(bestia({ lights: "on", plate: "GZ-777-LB" }), false, false);
  car.position.set(0, 0, 1.9); car.rotation.y = 0.04;
  scene.add(car);
  for (const z of [0.7, -0.7]) { const l = new THREE.SpotLight("#fff4dc", 400, 60, 0.45, 0.5, 2); l.position.set(2.6, 0.95, z); l.target.position.set(30, 0, z * 3); car.add(l, l.target); }
  // Le conducteur : roux, lunettes rondes, la cravate rouge nouée sur le front ; un passager à l’arrière
  const S = { seatX: 0.05, floorY: 0.5 };
  const drv = figure("gaetan", { legL: [1.45, 0.06, 1.45], legR: [1.4, 0.06, 1.4], armL: [1.0, 0.25, 0.75], armR: [1.05, 0.22, 0.7], head: [-0.08, -0.1], lean: -0.12 });
  drv.position.set(S.seatX - 0.12, S.floorY + 0.38 - 0.98, -0.42); drv.rotation.y = Math.PI / 2;
  car.add(drv);
  const head = drv.userData.parts.head;
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.026, 8, 40), M.matte("#d01a20", 0.55));
  tie.rotation.x = Math.PI / 2 - 0.15; tie.position.y = 0.17; tie.scale.set(0.95, 1.08, 1);
  head.add(tie);
  // Les deux pans de la cravate dépassent derrière et sur le côté de la tête (nœud à l’arrière)
  for (const [dx, rz, rx] of [[0.11, -0.7, 0.5], [0.13, -1.1, 0.9]]) { const t = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.24, 0.014, 2, 0.004), M.matte("#d01a20", 0.55)); t.geometry.translate(0, -0.12, 0); t.position.set(dx * 0.6, 0.17, -0.09); t.rotation.set(rx, 0, rz); head.add(t); }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), M.matte("#d01a20", 0.55)); knot.position.set(0.05, 0.17, -0.1); head.add(knot);
  // Yeux grands ouverts (visibles seulement une fois « défloutés »)
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), M.matte("#f4f4f0", 0.3)); e.position.set(sx * 0.04, 0.135, 0.092); head.add(e); const p = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), M.matte("#1a1a1a", 0.3)); p.position.set(sx * 0.04, 0.135, 0.105); head.add(p); }
  const pas = figure("enzo", { legL: [1.4, 0.06, 1.4], legR: [1.4, 0.06, 1.4], armL: [0.8, 0.5, 1.4], armR: [0.6, 0.3, 1.6], head: [0.4, 0.1], lean: 0.25 });
  pas.position.set(S.seatX - 0.95 - 0.1, S.floorY + 0.36 - 0.98, 0.4); pas.rotation.y = Math.PI / 2;
  car.add(pas);
  // Le flash infrarouge traverse le pare-brise : les occupants ressortent clairs, comme sur un vrai cliché
  car.userData.windshield.material = M.glass("#9aa2a6", { transmission: 0.96, rough: 0.02 });
  const fill = new THREE.PointLight("#ffffff", 9, 6, 2); fill.position.set(2.2, 1.7, -0.1); car.add(fill);
  // Le feu tricolore (rouge) et le boîtier du radar, lampadaires de la rue
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4, 12), M.plastic("#2a2a2a", 0.6)); pole.position.set(7.2, 2, -4.6); scene.add(pole);
  const head2 = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.9, 0.3, 2, 0.04), M.plastic("#111", 0.5)); head2.position.set(7.2, 3.6, -4.6); scene.add(head2);
  const red = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), M.glow("#ff2a1a", 40)); red.position.set(7.04, 3.88, -4.6); red.rotation.y = -Math.PI / 2; scene.add(red);
  const rs = glowSprite("#ff2a1a", 0.9, 12); rs.position.copy(red.position); scene.add(rs);
  for (const [x, z, r] of [[-12, -7, 0], [14, 7, Math.PI], [-35, 7, Math.PI]]) { const l = streetLamp({ h: 7, color: "#ffc070", power: 700, angle: 1.0, arm: 1.8, glow: 18, shadow: false }); l.position.set(x, 0, z); l.rotation.y = r; scene.add(l); }
  // Façades sombres
  for (const [x, z, sx, sy] of [[-10, -14, 26, 14], [-10, 14, 26, 12], [25, -16, 18, 16]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, 6), M.matte("#2a2a2c", 0.95)); b.position.set(x, sy / 2, z); scene.add(b); }
  scene.add(new THREE.HemisphereLight("#202020", "#080808", 0.4));
  // Flash infrarouge du radar (au niveau de l’appareil, réglé par la page)
  const flash = new THREE.PointLight("#ffffff", 1, 0, 2);
  scene.add(flash);
  return { st, car, drv, pas, flash, plate: car.getObjectByName("plateF"), windshield: car.userData.windshield };
}

// Bandeaux de données incrustés par l’appareil (texte exact de l’indice).
export function radarBars(x, W, H, { top = 56, bottom = 72 } = {}) {
  x.fillStyle = "#000"; x.fillRect(0, 0, W, top); x.fillRect(0, H - bottom, W, bottom);
  x.fillStyle = "#f2f2f2"; x.font = "600 24px JetBrains Mono"; x.textBaseline = "middle";
  x.textAlign = "left"; x.fillText("RADAR FEU ROUGE · N° 59-0412", 24, top / 2);
  x.textAlign = "right"; x.fillText("LIMITE 50 · FEU ROUGE DEPUIS 4,1 s · VUE 2/2", W - 24, top / 2);
  x.textAlign = "left"; x.fillStyle = "#ffd60a"; x.font = "700 30px JetBrains Mono"; x.fillText("28/11/2026 · 0 h 52 min 17 s – 212 bd Foch – 87 km/h", 24, H - bottom / 2);
  x.textAlign = "right"; x.fillStyle = "#fff"; x.font = "600 22px JetBrains Mono"; x.fillText("FEU ROUGE FRANCHI", W - 24, H - bottom / 2);
}

// Page complète (1440 × 960) : net = false → cliché infrarouge officiel ; net = true → « défloutage » de Jojo.
export async function radarPage({ net = false } = {}) {
  const W = 1440, H = 960, TOP = 56, BOT = 72, LW = 560, RW = W - LW - 8, PH_ = H - TOP - BOT;
  const sc = radarScene({ w: LW, h: PH_ });
  const { st, flash } = sc, cam = st.camera;
  const eye = new THREE.Vector3(27, 3.3, -4.2);
  flash.position.copy(eye).add(new THREE.Vector3(0, 0.4, 0));
  flash.intensity = 26000;
  // Vue d’ensemble
  cam.position.copy(eye); cam.fov = 21; cam.aspect = LW / PH_; cam.lookAt(1.5, 1.2, 1.2); cam.updateProjectionMatrix();
  st.w = LW; st.h = PH_;
  const a = renderLinear(st);
  // Agrandissement du pare-brise (zoom numérique de l’appareil)
  st.w = RW; st.h = PH_;
  cam.fov = 3.9; cam.aspect = RW / PH_; cam.lookAt(0.4, 1.45, 1.9); cam.updateProjectionMatrix();
  const b = renderLinear(st);
  const out = drawCanvas(W, H, () => {});
  const x = out.getContext("2d");
  x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
  const ovw = await DEV.develop(a.im, "radar", { exposure: 0.55, mono: net ? null : [1, 1, 1], sat: net ? 0.75 : 0, jpeg: 0.7, iso: 2500, seed: 4 });
  let zoom;
  if (!net) {
    zoom = await DEV.develop(b.im, "radar", { exposure: 0.6, soften: 7, iso: 4200, read: 0.01, sharp: { radius: 2, amount: 0.25 }, nr: { chroma: 0.5, luma: 2.6 }, jpeg: 0.55, seed: 7, shake: { dx: 11, dy: 2, steps: 9 } });
  } else {
    // « Reconstruction maison » : couleurs devinées, contours sur-accentués, aplats, halos, artefacts
    zoom = await DEV.develop(b.im, "jphone", { exposure: 0.62, soften: 2, iso: 900, sat: 1.35, sharp: { radius: 2.4, amount: 1.9 }, nr: { chroma: 4, luma: 1.8 }, jpeg: 0.8, seed: 7, vig: 0.1, ca: 0, k1: 0, bloom: null,
      post: (cv) => { const g = cv.getContext("2d"), d = g.getImageData(0, 0, cv.width, cv.height), p = d.data; for (let i = 0; i < p.length; i += 4) for (let c = 0; c < 3; c++) p[i + c] = Math.round(p[i + c] / 24) * 24 + (c === 0 ? 6 : 0); g.putImageData(d, 0, 0); g.filter = "contrast(1.15) saturate(1.2)"; g.drawImage(cv, 0, 0); g.filter = "none"; } });
  }
  x.drawImage(ovw, 0, TOP);
  x.drawImage(zoom, LW + 8, TOP);
  x.fillStyle = "#000"; x.fillRect(LW, TOP, 8, PH_);
  radarBars(x, W, H, { top: TOP, bottom: BOT });
  if (net) {
    x.font = "600 20px Inter"; x.textAlign = "right"; x.textBaseline = "alphabetic";
    x.fillStyle = "rgba(255,255,255,.55)"; x.fillText("NetteTout · défloutage IA · version d’essai", W - 22, TOP + PH_ - 18);
  }
  return { canvas: out, zones: [{ label: "Bandeau du bas (date, heure, lieu, vitesse)", x: 0, y: H - BOT - 4, w: W, h: BOT + 4 }, { label: "Bandeau du haut (feu rouge depuis 4,1 s)", x: W / 2, y: 0, w: W / 2, h: TOP }, { label: "Conducteur (agrandissement)", x: LW + 8 + RW * 0.42, y: TOP + 60, w: RW * 0.5, h: PH_ * 0.6 }] };
}
