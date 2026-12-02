// Open space de Synergex, 4e étage de la Tour Synergie, vendredi 27 novembre vers 19 h (stories de Kelly 19:05 et 19:06).
// Décor partagé pour que les deux images de la story montrent le même lieu : dalles de plafond et néons, rangées de bureaux,
// écrans, cloisons, baies vitrées sur la ville de nuit. Kelly filme par-dessus son écran (premier plan flou).
import { THREE, M, tex, drawCanvas, RoundedBoxGeometry, glowSprite } from "./gl3d.js";

export function openspace(st) {
  const { scene } = st;
  scene.background = new THREE.Color("#000");
  const L = 22, Wd = 14, Hc = 2.8;
  // Sol : moquette grise en dalles
  const carpet = TX.carpet({ w: 512, h: 512, seed: 8, color: [92, 96, 104], pattern: false });
  const cTex = tex(carpet, { repeat: [Wd / 2, L / 2] });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(Wd, L), new THREE.MeshStandardMaterial({ map: cTex, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -L / 2 + 2); floor.receiveShadow = true; scene.add(floor);
  // Plafond en dalles 60 × 60 et pavés lumineux
  const tiles = drawCanvas(256, 256, (x) => { x.fillStyle = "#d9dbdc"; x.fillRect(0, 0, 256, 256); x.strokeStyle = "#9a9ea2"; x.lineWidth = 6; x.strokeRect(0, 0, 256, 256); for (let i = 0; i < 600; i++) { x.fillStyle = "rgba(120,120,120,.18)"; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(Wd, L), new THREE.MeshStandardMaterial({ map: tex(tiles, { repeat: [Wd / 0.6, L / 0.6] }), roughness: 0.95 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, Hc, -L / 2 + 2); scene.add(ceil);
  for (let z = 0; z > -L + 3; z -= 3.6) for (const x of [-3.6, 0, 3.6]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.6), M.glow("#f4f7ff", 5.5)); p.rotation.x = Math.PI / 2; p.position.set(x, Hc - 0.005, z); scene.add(p);
    if (x !== 0 && Math.round(-z / 3.6) % 2 === 0) { const pl = new THREE.PointLight("#f2f5ff", 16, 12, 2); pl.position.set(x, Hc - 0.25, z); scene.add(pl); }
  }
  // Murs : baies vitrées sur la ville de nuit (reflets), mur plein au fond avec un écran de télé
  const city = drawCanvas(1024, 256, (x) => { x.fillStyle = "#06080e"; x.fillRect(0, 0, 1024, 256); const r = PH.rng(3); for (let i = 0; i < 40; i++) { const bx = r() * 1024, bw = 20 + r() * 60, bh = 40 + r() * 160; x.fillStyle = "#0b0e16"; x.fillRect(bx, 256 - bh, bw, bh); for (let k = 0; k < 14; k++) if (r() < 0.45) { x.fillStyle = r() < 0.7 ? "#ffcf7a" : "#cfe2ff"; x.fillRect(bx + 3 + r() * (bw - 6), 256 - bh + 4 + r() * (bh - 8), 3, 3); } } });
  const glassW = new THREE.Mesh(new THREE.PlaneGeometry(L, Hc), new THREE.MeshStandardMaterial({ map: tex(city, { wrap: false }), emissive: "#ffffff", emissiveMap: tex(city, { wrap: false }), emissiveIntensity: 0.9, roughness: 0.05, metalness: 0.4 }));
  glassW.rotation.y = -Math.PI / 2; glassW.position.set(Wd / 2, Hc / 2, -L / 2 + 2); scene.add(glassW);
  for (let z = 2; z > -L + 2; z -= 2.4) { const mul = new THREE.Mesh(new THREE.BoxGeometry(0.08, Hc, 0.1), M.plastic("#2a2c30", 0.5)); mul.position.set(Wd / 2 - 0.05, Hc / 2, z); scene.add(mul); }
  const wallM = M.matte("#cfd2d0", 0.9);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(Wd, Hc), wallM); back.position.set(0, Hc / 2, -L + 2); scene.add(back);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(L, Hc), wallM); left.rotation.y = Math.PI / 2; left.position.set(-Wd / 2, Hc / 2, -L / 2 + 2); scene.add(left);
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.1), M.glow("#3a78ff", 1.2)); tv.position.set(-1.5, 1.6, -L + 2.02); scene.add(tv);
  const kpi = drawCanvas(512, 280, (x) => { x.fillStyle = "#0a2a6a"; x.fillRect(0, 0, 512, 280); x.fillStyle = "#fff"; x.font = "800 34px Inter"; x.fillText("synergex", 24, 50); x.fillStyle = "#7fb0ff"; for (let i = 0; i < 8; i++) x.fillRect(40 + i * 54, 250 - (40 + ((i * 37) % 140)), 32, 40 + ((i * 37) % 140)); });
  tv.material = new THREE.MeshBasicMaterial({ map: tex(kpi, { wrap: false }), color: new THREE.Color(1.6, 1.6, 1.6) });
  // Rangées de bureaux : plateau blanc, pieds, cloison grise, écrans allumés, fauteuils
  const deskM = M.matte("#e6e4df", 0.5), legM = M.plastic("#3a3c40", 0.4), partM = M.matte("#6c7480", 0.95), chairM = M.plastic("#16181c", 0.7);
  const screens = ["#cfe0ff", "#e8f0ff", "#ffffff", "#bcd2ff"];
  const desks = new THREE.Group();
  for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) for (const side of [1, -1]) {
    const x = -4.2 + col * 3.2, z = -2.2 - row * 3.6 + side * 0.42;
    const top = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.03, 0.8, 2, 0.01), deskM); top.position.set(x, 0.74, z); desks.add(top);
    for (const dx of [-0.75, 0.75]) { const lg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.74, 0.7), legM); lg.position.set(x + dx, 0.37, z); desks.add(lg); }
    const pt = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.42, 0.04, 2, 0.015), partM); pt.position.set(x, 0.96, z - side * 0.4); desks.add(pt);
    const scr = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.38, 0.03, 2, 0.008), M.plastic("#111", 0.4)); scr.position.set(x + 0.1, 1.06, z - side * 0.22); scr.rotation.y = side > 0 ? 0 : Math.PI; desks.add(scr);
    if ((row + col + (side > 0 ? 1 : 0)) % 3 !== 0) { const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.33), M.glow(screens[(row + col) % 4], 1.1)); pane.position.set(x + 0.1, 1.06, z - side * 0.22 + side * 0.017); pane.rotation.y = side > 0 ? 0 : Math.PI; desks.add(pane); }
    const ch = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.55, 0.08, 2, 0.03), chairM); ch.position.set(x - 0.2, 0.85, z + side * 0.55); ch.rotation.y = (col - 1) * 0.3; desks.add(ch);
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.08, 0.48, 2, 0.03), chairM); seat.position.set(x - 0.2, 0.5, z + side * 0.4); desks.add(seat);
  }
  desks.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
  scene.add(desks);
  // Plantes vertes et une imprimante
  for (const [x, z] of [[-6.2, -6], [5.9, -12]]) { const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.45, 20), M.matte("#e9e6e0", 0.6)); pot.position.set(x, 0.22, z); scene.add(pot); for (let i = 0; i < 9; i++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), M.matte("#2f5a2a", 0.8)); lf.position.set(x + Math.sin(i * 2.3) * 0.2, 0.6 + (i % 3) * 0.22, z + Math.cos(i * 2.3) * 0.2); lf.scale.set(1, 1.6, 0.5); scene.add(lf); } }
  scene.add(new THREE.HemisphereLight("#eef2ff", "#9a9ca2", 2.6)); // rebond de lumière (plafond et moquette clairs)
  return { L, Wd, Hc };
}

// Premier plan : le bord de l’écran de Kelly, flou (elle filme par-dessus), et sa tasse.
export function kellyForeground(st, camPos) {
  const g = new THREE.Group();
  const mon = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.42, 0.035, 3, 0.012), M.plastic("#0c0c0e", 0.35));
  mon.position.set(-0.05, -0.36, -0.55); g.add(mon);
  const lightPane = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.38), M.glow("#dfe9ff", 0.3)); lightPane.position.set(-0.05, -0.36, -0.53); lightPane.rotation.y = Math.PI; g.add(lightPane);
  g.position.copy(camPos);
  st.scene.add(g);
  return g;
}
