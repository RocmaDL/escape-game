// Le carrefour du Burger Titan : fast-food, statue de burger de 6 m, feu tricolore et son radar de feu rouge.
// AUCUNE adresse, aucun numéro, aucun nom de rue dans la scène (l’adresse est la réponse de l’enveloppe 5).
import { THREE, M, tex, drawCanvas, RoundedBoxGeometry, ground, glowSprite } from "./gl3d.js";

const rnd = (a) => () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Statue : pains, steak, cheddar fondu, salade, tomates, graines de sésame (≈ 3 m de large, 2,6 m de haut).
export function burgerStatue({ s = 1 } = {}) {
  const g = new THREE.Group(), r = rnd(7);
  const bun = new THREE.MeshPhysicalMaterial({ color: "#c97b2e", roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  const lathe = (pts) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 64);
  const bottom = new THREE.Mesh(lathe([[0, 0], [1.2, 0], [1.42, 0.08], [1.5, 0.25], [1.48, 0.42], [1.3, 0.48], [0, 0.48]]), bun); g.add(bottom);
  const patty = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.52, 0.38, 64, 4), new THREE.MeshStandardMaterial({ color: "#4a2a18", roughness: 0.8 }));
  const pp = patty.geometry.attributes.position;
  for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getZ(i), k = 1 + Math.sin(Math.atan2(z, x) * 9) * 0.015; pp.setX(i, x * k); pp.setZ(i, z * k); }
  patty.geometry.computeVertexNormals();
  patty.position.y = 0.67; g.add(patty);
  // Cheddar : carré qui pend aux coins
  const ch = new THREE.PlaneGeometry(3.0, 3.0, 30, 30), cp = ch.attributes.position;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), d = Math.max(0, Math.hypot(x, y) - 1.45); cp.setZ(i, -d * d * 1.6); }
  ch.computeVertexNormals();
  const cheese = new THREE.Mesh(ch, new THREE.MeshPhysicalMaterial({ color: "#f3a514", roughness: 0.35, clearcoat: 0.5, side: THREE.DoubleSide }));
  cheese.rotation.x = -Math.PI / 2; cheese.rotation.z = 0.4; cheese.position.y = 0.87; g.add(cheese);
  // Salade : couronne ondulée
  const lt = new THREE.TorusGeometry(1.45, 0.1, 12, 96), lp = lt.attributes.position;
  for (let i = 0; i < lp.count; i++) { const x = lp.getX(i), y = lp.getY(i), a = Math.atan2(y, x); lp.setZ(i, lp.getZ(i) + Math.sin(a * 22) * 0.08); }
  lt.computeVertexNormals();
  const lettuce = new THREE.Mesh(lt, new THREE.MeshStandardMaterial({ color: "#5fa83a", roughness: 0.6 }));
  lettuce.rotation.x = -Math.PI / 2; lettuce.position.y = 0.95; g.add(lettuce);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3, t = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 40), new THREE.MeshPhysicalMaterial({ color: "#d22b1e", roughness: 0.3, clearcoat: 0.8 })); t.position.set(Math.cos(a) * 1.05, 1.02, Math.sin(a) * 1.05); g.add(t); }
  const top = new THREE.Mesh(lathe([[0, 0], [1.52, 0], [1.56, 0.12], [1.5, 0.45], [1.3, 0.8], [0.9, 1.05], [0.45, 1.17], [0, 1.2]]), bun);
  top.position.y = 1.06; g.add(top);
  // Graines de sésame
  const seed = new THREE.MeshStandardMaterial({ color: "#f6e7c4", roughness: 0.6 });
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * 1.25, y = 1.06 + 1.2 * Math.sqrt(Math.max(0, 1 - (rr / 1.5) ** 2)) * 0.98;
    const sd = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), seed); sd.scale.set(1, 0.35, 0.55);
    sd.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); sd.lookAt(0, -2, 0); g.add(sd);
  }
  g.scale.setScalar(s);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// Feu tricolore sur mât + cabine grise de radar de feu rouge (flash) sur le même support.
export function trafficLight({ red = true, night = false } = {}) {
  const g = new THREE.Group();
  const grey = new THREE.MeshStandardMaterial({ color: "#5d6266", roughness: 0.55, metalness: 0.5 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 4.2, 16), grey); pole.position.y = 2.1; g.add(pole);
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.95, 0.26, 3, 0.04), M.plastic("#1b1d1f", 0.45)); head.position.set(0, 3.2, 0.12); g.add(head);
  const back = new THREE.Mesh(new RoundedBoxGeometry(0.5, 1.15, 0.03, 2, 0.01), M.plastic("#111", 0.6)); back.position.set(0, 3.2, -0.02); g.add(back);
  for (const [i, c, on] of [[0, "#ff2a1a", red], [1, "#ffae1a", false], [2, "#2aff7a", !red]]) {
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.1, 32), on ? M.glow(c, night ? 30 : 12) : new THREE.MeshPhysicalMaterial({ color: new THREE.Color(c).multiplyScalar(0.15), roughness: 0.1, clearcoat: 1 }));
    lens.position.set(0, 3.5 - i * 0.3, 0.255); g.add(lens);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 24, 1, true, -Math.PI / 2, Math.PI), M.plastic("#111", 0.5)); visor.material.side = THREE.DoubleSide;
    visor.rotation.x = Math.PI / 2; visor.position.set(0, 3.53 - i * 0.3, 0.32); g.add(visor);
    if (on) { const sp = glowSprite(c, 0.6, night ? 10 : 3); sp.position.set(0, 3.5 - i * 0.3, 0.3); g.add(sp); }
  }
  // Radar : bras horizontal + cabine grise avec deux hublots (objectif, flash)
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 10), grey); arm.rotation.z = Math.PI / 2; arm.position.set(-0.6, 3.95, 0); g.add(arm);
  const box = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.42, 0.5, 3, 0.05), new THREE.MeshStandardMaterial({ color: "#8c9196", roughness: 0.5, metalness: 0.3 }));
  box.position.set(-1.1, 3.95, 0.05); box.name = "radar"; g.add(box);
  const hood = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.05, 0.6, 2, 0.02), new THREE.MeshStandardMaterial({ color: "#7a7f84", roughness: 0.5 })); hood.position.set(-1.1, 4.19, 0.08); g.add(hood);
  for (const dx of [-0.12, 0.13]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.075, 24), new THREE.MeshPhysicalMaterial({ color: "#0a0c10", roughness: 0.05, clearcoat: 1 })); w.position.set(-1.1 + dx, 3.95, 0.305); g.add(w); }
  // Panneau « contrôle automatique » (pictogramme, sans texte d’adresse)
  const sign = drawCanvas(256, 256, (x, w, h) => { x.fillStyle = "#1f4fa8"; x.fillRect(0, 0, w, h); x.fillStyle = "#fff"; x.fillRect(10, 10, w - 20, h - 20); x.fillStyle = "#1f4fa8"; x.fillRect(22, 22, w - 44, h - 44); x.fillStyle = "#fff"; x.beginPath(); x.roundRect(60, 90, 110, 80, 10); x.fill(); x.beginPath(); x.arc(115, 130, 26, 0, 7); x.fillStyle = "#1f4fa8"; x.fill(); x.fillStyle = "#fff"; x.fillRect(170, 110, 30, 40); });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshStandardMaterial({ map: tex(sign, { wrap: false }), roughness: 0.4 })); sg.position.set(0, 2.2, 0.08); g.add(sg);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  return g;
}

// Restaurant : volume bas, vitrine, bandeau rouge avec « BURGER TITAN », statue de 6 m sur le toit.
export function burgerSet(st, { night = false } = {}) {
  const { scene } = st;
  const set = new THREE.Group(); scene.add(set);
  // Chaussée, marquages, trottoirs
  const asph = TX.asphalt({ w: 1024, h: 1024, seed: 12, wet: night ? 0.4 : 0.25 });
  const road = ground(200, { map: tex(asph), rough: night ? 0.55 : 0.75, tile: 4 }); set.add(road);
  const white = M.matte("#e8e6e0", 0.7);
  const mark = (w, d, x, z, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), white); m.rotation.x = -Math.PI / 2; m.rotation.z = ry; m.position.set(x, 0.004, z); m.receiveShadow = true; set.add(m); };
  for (let i = -8; i < 9; i++) mark(1.5, 0.15, i * 3.2, 0);              // axe en pointillés
  for (let i = 0; i < 7; i++) mark(0.5, 3, -6 - i * 0.9, 4.4);           // passage piéton
  mark(0.4, 3.2, -1.2, -2.0, 0);                                         // ligne d’arrêt
  const curbM = M.matte("#b8b4aa", 0.85);
  for (const z of [-6.2, 6.2]) { const c = new THREE.Mesh(new THREE.BoxGeometry(80, 0.14, 0.3), curbM); c.position.set(0, 0.07, z); c.receiveShadow = true; set.add(c); }
  const side = new THREE.Mesh(new THREE.BoxGeometry(80, 0.12, 6), M.matte("#9a968e", 0.9)); side.position.set(0, 0.06, -9.4); side.receiveShadow = true; set.add(side);
  // Restaurant
  const rest = new THREE.Group(); rest.position.set(4, 0, -16); set.add(rest);
  const body = new THREE.Mesh(new THREE.BoxGeometry(16, 4.6, 10), M.matte("#e9e2d4", 0.8)); body.position.y = 2.3; body.castShadow = true; body.receiveShadow = true; rest.add(body);
  const band = drawCanvas(2048, 256, (x, w, h) => {
    x.fillStyle = "#c4161c"; x.fillRect(0, 0, w, h);
    x.fillStyle = "#ffcc1a"; x.font = "400 190px Anton"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("BURGER TITAN", w / 2, h / 2 + 8);
    x.fillStyle = "#ffcc1a"; x.fillRect(0, 0, w, 10); x.fillRect(0, h - 10, w, 10);
  });
  const bandM = new THREE.MeshStandardMaterial({ map: tex(band, { wrap: false }), roughness: 0.4, emissive: night ? "#ffffff" : "#000000", emissiveMap: tex(band, { wrap: false }), emissiveIntensity: night ? 3 : 0 });
  const bandMesh = new THREE.Mesh(new THREE.BoxGeometry(16.4, 1.3, 0.3), [M.matte("#c4161c"), M.matte("#c4161c"), M.matte("#a01216"), M.matte("#a01216"), bandM, M.matte("#c4161c")]);
  bandMesh.position.set(0, 4.25, 5.1); bandMesh.name = "enseigne"; rest.add(bandMesh);
  // Vitrine (intérieur éclairé)
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(13, 2.6), night ? M.glow("#ffe2b0", 2.2) : new THREE.MeshPhysicalMaterial({ color: "#20262c", roughness: 0.05, metalness: 0.2, clearcoat: 1 }));
  glass.position.set(0, 1.6, 5.01); rest.add(glass);
  for (let i = 0; i < 6; i++) { const mu = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.8, 0.1), M.matte("#3a3d40", 0.5)); mu.position.set(-6.5 + i * 2.6, 1.6, 5.05); rest.add(mu); }
  // La statue sur le toit (bio de la marque : « 6 m, sur le toit ») : 6 m de diamètre, 4,5 m de haut, posée sur un socle.
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.5, 40), M.matte("#8a8278", 0.85)); plinth.position.set(-3.6, 4.85, -0.5); plinth.castShadow = true; plinth.receiveShadow = true; rest.add(plinth);
  const statue = burgerStatue({ s: 2.0 }); statue.position.set(-3.6, 5.1, -0.5); statue.rotation.y = 0.4; statue.name = "statue"; rest.add(statue);
  // Petit totem « Drive » sans adresse
  const totem = drawCanvas(256, 512, (x, w, h) => { x.fillStyle = "#c4161c"; x.fillRect(0, 0, w, h); x.fillStyle = "#ffcc1a"; x.font = "400 90px Anton"; x.textAlign = "center"; x.fillText("DRIVE", w / 2, 140); x.font = "400 54px Anton"; x.fillText("7 J / 7", w / 2, 250); x.fillStyle = "#fff"; x.beginPath(); x.moveTo(80, 330); x.lineTo(180, 400); x.lineTo(80, 470); x.fill(); });
  const tot = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 0.3), [M.matte("#c4161c"), M.matte("#c4161c"), M.matte("#c4161c"), M.matte("#c4161c"), new THREE.MeshStandardMaterial({ map: tex(totem, { wrap: false }), emissive: night ? "#fff" : "#000", emissiveMap: tex(totem, { wrap: false }), emissiveIntensity: night ? 2 : 0 }), M.matte("#c4161c")]);
  tot.position.set(9.5, 1.5, 1.5); tot.castShadow = true; rest.add(tot);
  // Feu tricolore et radar, au coin du carrefour
  const tl = trafficLight({ red: true, night }); tl.position.set(-1.6, 0.12, -6.8); tl.rotation.y = 0.15; set.add(tl);
  // Immeubles voisins sans enseigne lisible, arbres d’alignement
  for (const [x, w, h, c, sd] of [[-26, 14, 12, [176, 160, 146], 3], [24, 12, 9, [150, 120, 104], 5], [-14, 7, 8, [196, 188, 172], 8]]) {
    const fac = drawCanvas(512, 512, (g, ww, hh) => {
      g.drawImage(TX.stucco({ w: 512, h: 512, seed: sd, color: c }), 0, 0);
      const cols = Math.max(2, Math.round(w / 3)), rows = Math.max(2, Math.round(h / 3));
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const x0 = (i + 0.25) * ww / cols, y0 = (j + 0.25) * hh / rows, lw = ww / cols * 0.5, lh = hh / rows * 0.5;
        g.fillStyle = night && (i * 7 + j * 3 + sd) % 5 === 0 ? "#ffcf8a" : "#2a2e34"; g.fillRect(x0, y0, lw, lh);
        g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(x0, y0 + lh, lw, 4);
      }
    });
    const fm = new THREE.MeshStandardMaterial({ map: tex(fac, { wrap: false }), roughness: 0.9, emissive: night ? "#ffffff" : "#000", emissiveMap: night ? tex(fac, { wrap: false }) : null, emissiveIntensity: night ? 0.15 : 0 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 10), [M.matte("#8a8278"), M.matte("#8a8278"), M.matte("#555"), M.matte("#555"), fm, M.matte("#8a8278")]);
    b.position.set(x, h / 2, -20); b.receiveShadow = true; b.castShadow = true; set.add(b);
  }
  return { set, statue, sign: bandMesh, radar: tl.getObjectByName("radar"), light: tl };
}
