// La maison du PDG, 15 allée des Magnolias : une seule maison pour `suv-police`, `portail` et `enzo-anniv`
// (et la même que la vidéo de la sonnette : portail doré, allée en pente, hortensias, nains en marbre).
// Repère : le portail est sur la rue en z = 0, l’allée monte vers la maison (z < 0) ; x vers la droite vu de la rue.
import { THREE, M, tex, ground, drawCanvas, RoundedBoxGeometry, castAll } from "./gl3d.js";
import { foliage, treeCard, facade, rnd } from "./world3d.js";

// Portail doré à deux battants. broken : battant droit arraché et tordu, battant gauche enfoncé.
export function goldenGate({ broken = false } = {}) {
  const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: "#d4a640", metalness: 1, roughness: 0.32 });
  const leaf = (sgn) => {
    const l = new THREE.Group();
    for (let i = 0; i < 11; i++) {
      const x = sgn * (0.12 + i * 0.2), hgt = 1.7 + Math.sin((i / 10) * Math.PI) * 0.35 * (sgn > 0 ? 1 : 1);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, hgt, 8), gold); bar.position.set(x, hgt / 2 + 0.05, 0); l.add(bar);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 8), gold); tip.position.set(x, hgt + 0.1, 0); l.add(tip);
    }
    for (const y of [0.25, 1.1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 0.05), gold); rail.position.set(sgn * 1.12, y, 0); l.add(rail); }
    for (let k = 0; k < 4; k++) { const sc = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.012, 6, 20), gold); sc.position.set(sgn * (0.4 + k * 0.48), 0.68, 0); l.add(sc); }
    return l;
  };
  const L = leaf(-1), R = leaf(1);
  L.position.x = -0.02; R.position.x = 0.02;
  if (broken) {
    R.position.set(1.6, 0, -1.4); R.rotation.set(-1.25, -0.9, 0.25); // arraché, couché dans l’allée
    L.rotation.y = 0.85; // enfoncé vers l’intérieur
    L.children.forEach((c, i) => { if (c.isMesh && i % 3 === 0) c.rotation.z = 0.25; });
  }
  g.add(L, R);
  // Piliers en pierre avec boules
  const stone = TX.stucco({ w: 256, h: 256, seed: 11, color: [214, 206, 190] });
  for (const x of [-2.55, 2.55]) {
    const p = new THREE.Mesh(new RoundedBoxGeometry(0.55, 2.4, 0.55, 2, 0.03), new THREE.MeshStandardMaterial({ map: tex(stone), roughness: 0.9 })); p.position.set(x, 1.2, 0); g.add(p);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), gold); ball.position.set(x, 2.62, 0); g.add(ball);
  }
  return castAll(g);
}

// Le jardin et la maison. light : "aube" (photos de police) ou "jour" (enzo-anniv).
export function magnolias(st, { light = "aube" } = {}) {
  const { scene } = st;
  const dawn = light === "aube";
  scene.background = new THREE.Color(dawn ? "#8f98a3" : "#9fc0e0");
  scene.fog = new THREE.Fog(dawn ? "#9aa1a8" : "#c9d8e6", 25, 120);
  // Pelouse, allée pavée, trottoir et rue
  const grass = TX.grass({ w: 1024, h: 1024, seed: 7, dry: 0.15 });
  scene.add(ground(200, { map: tex(grass), rough: 0.95, tile: 3, color: dawn ? "#c8d0c4" : "#ffffff" }));
  const pav = drawCanvas(512, 512, (x) => { x.fillStyle = "#b9b0a2"; x.fillRect(0, 0, 512, 512); const r = rnd(5); for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) { const v = 150 + r() * 50; x.fillStyle = `rgb(${v},${v - 8},${v - 18})`; x.fillRect(i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28); } });
  const drive = new THREE.Mesh(new THREE.PlaneGeometry(5, 26), new THREE.MeshStandardMaterial({ map: tex(pav, { repeat: [5 / 2.4, 26 / 2.4] }), roughness: 0.8 }));
  drive.rotation.x = -Math.PI / 2 + 0.035; drive.position.set(0, 0.47, -13); drive.receiveShadow = true; scene.add(drive);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(200, 9), new THREE.MeshStandardMaterial({ map: tex(TX.asphalt({ seed: 3, tone: 1.3 }), { repeat: [40, 2] }), roughness: 0.85 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, 6.2); road.receiveShadow = true; scene.add(road);
  const kerb = new THREE.Mesh(new THREE.BoxGeometry(200, 0.14, 1.6), M.matte("#a9a8a2", 0.9)); kerb.position.set(0, 0.07, 1.2); kerb.receiveShadow = true; scene.add(kerb);
  // Portail (intact par défaut, remplacé par la page si besoin), haie de part et d’autre
  const hedgeTex = tex(TX.leaves({ seed: 4, size: 12, base: [44, 74, 36] }), { repeat: [6, 1] });
  for (const sx of [-1, 1]) { const h = new THREE.Mesh(new RoundedBoxGeometry(22, 1.9, 1.0, 3, 0.3), new THREE.MeshStandardMaterial({ map: hedgeTex, roughness: 1 })); h.position.set(sx * 13.9, 0.95, 0.1); h.castShadow = h.receiveShadow = true; scene.add(h); }
  // Hortensias le long de l’allée (roses et bleus) : massifs denses de grosses têtes de fleurs
  const hyd = [];
  for (const [x, z, s, c] of [[3.6, -4, 1, "#d98bb3"], [3.9, -6.2, 1.1, "#8aa6d8"], [4.2, -8.6, 0.95, "#d98bb3"], [-3.6, -5, 1, "#8aa6d8"], [-4.3, -7.2, 1.15, "#d98bb3"], [-4.6, -9.4, 1.1, "#8aa6d8"], [-3.2, -9.0, 0.9, "#c9a0d6"]]) {
    const b = hydrangea({ r: 0.8 * s, color: c, seed: Math.round(x * 10 - z * 7) });
    b.position.set(x, 0, z); scene.add(b); hyd.push(b);
  }
  // Nains de jardin en marbre (blanc veiné)
  const marble = new THREE.MeshPhysicalMaterial({ color: "#f2f0ea", roughness: 0.22, clearcoat: 0.6 });
  for (const [x, z] of [[2.9, -2.2], [-2.9, -2.6], [2.8, -11.5]]) {
    const n = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.3, 16), marble); body.position.y = 0.15; n.add(body);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), marble); hd.position.y = 0.37; n.add(hd);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 16), marble); hat.position.y = 0.53; hat.rotation.z = 0.15; n.add(hat);
    n.position.set(x, 0.1, z); castAll(n); scene.add(n);
  }
  // La maison : crépi crème, volets, toit sombre, perron
  const stucco = TX.stucco({ w: 512, h: 512, seed: 6, color: [232, 222, 200] });
  const wins = [];
  for (const x of [1.2, 4.2, 10.8, 13.8]) { wins.push({ x, y: 1.2, w: 1.4, h: 1.8, color: "#1a1e24" }); wins.push({ x, y: 4.4, w: 1.4, h: 1.5, color: "#1a1e24" }); }
  wins.push({ x: 7.3, y: 4.4, w: 1.4, h: 1.5, color: "#1a1e24" });
  const house = facade({ w: 16.5, h: 6.6, map: tex(stucco, { repeat: [3, 1.2] }), color: "#f1e9da", windows: wins, roof: "#4a3a34", roofH: 3.4, depth: 11 });
  house.position.set(-8.25, 0.9, -26); scene.add(house);
  const door = new THREE.Mesh(new RoundedBoxGeometry(1.4, 2.4, 0.12, 2, 0.03), M.paint("#3a2a1e", { metallic: 0, rough: 0.5 })); door.position.set(0, 2.1, -25.95); scene.add(door);
  const step = new THREE.Mesh(new THREE.BoxGeometry(4, 0.3, 1.5), M.matte("#d8d2c4", 0.8)); step.position.set(0, 1.05, -25.2); scene.add(step);
  // Arbres et maisons voisines
  for (const [x, z, h, s] of [[-14, -18, 12, 3], [15, -20, 11, 8], [-22, -8, 10, 12], [24, -6, 13, 15]]) { const t = treeCard({ h, w: h * 0.8, seed: s, color: dawn ? "#3e4a38" : "#4a6a3a", bare: 0.3, camera: st.camera }); t.position.set(x, 0, z); scene.add(t); }
  return { hydrangeas: hyd, house };
}

let leafTex = null;
const LEAF = () => leafTex ?? (leafTex = tex(TX.leaves({ w: 512, h: 512, seed: 21, size: 16, base: [70, 104, 56] }), { repeat: [2, 2] }));
// Massif d’hortensias : feuillage + têtes de fleurs faites de centaines de fleurons (instances, teintes variées).
export function hydrangea({ r = 0.8, color = "#d98bb3", seed = 1, heads = 18 } = {}) {
  const g = new THREE.Group(), rr = rnd(seed);
  const leaves = foliage({ r, n: 14, color: "#d8ecc8", seed, flatten: 0.7, map: LEAF() });
  leaves.position.y = r * 0.55; g.add(leaves);
  const per = 40, geo = new THREE.IcosahedronGeometry(0.045, 1);
  const inst = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.75 }), heads * per);
  const base = new THREE.Color(color), m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), col = new THREE.Color();
  let k = 0;
  for (let h = 0; h < heads; h++) {
    const a = rr() * Math.PI * 2, el = 0.25 + rr() * 1.0;
    const c = new THREE.Vector3(Math.cos(a) * Math.cos(el) * r * 1.02, r * 0.55 + Math.sin(el) * r * 0.78, Math.sin(a) * Math.cos(el) * r * 1.02);
    const n = c.clone().sub(new THREE.Vector3(0, r * 0.4, 0)).normalize();
    const tint = 0.75 + rr() * 0.4;
    for (let i = 0; i < per; i++) {
      const u = rr() * Math.PI * 2, v = Math.acos(rr() * 0.9), rad = 0.16 + rr() * 0.03;
      const t1 = new THREE.Vector3().crossVectors(n, new THREE.Vector3(0, 1, 0.3)).normalize(), t2 = new THREE.Vector3().crossVectors(n, t1);
      pos.copy(c).addScaledVector(n, Math.cos(v) * rad).addScaledVector(t1, Math.sin(v) * Math.cos(u) * rad).addScaledVector(t2, Math.sin(v) * Math.sin(u) * rad);
      q.setFromEuler(new THREE.Euler(rr() * 3, rr() * 3, 0)); sc.setScalar(0.8 + rr() * 0.5);
      m.compose(pos, q, sc); inst.setMatrixAt(k, m);
      col.copy(base).multiplyScalar(tint * (0.85 + rr() * 0.3)); inst.setColorAt(k, col); k++;
    }
  }
  inst.castShadow = inst.receiveShadow = true;
  g.add(inst);
  return g;
}

// Cavalier numéroté de police technique (jaune, chiffre noir).
export function marker(n) {
  const c = drawCanvas(256, 256, (x) => { x.fillStyle = "#ffd21f"; x.fillRect(0, 0, 256, 256); x.fillStyle = "#111"; x.font = "800 170px Inter"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(String(n), 128, 140); });
  const m = new THREE.MeshStandardMaterial({ map: tex(c, { wrap: false }), roughness: 0.45 });
  const g = new THREE.Group();
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), m); p.position.set(0, 0.07, s * 0.045); p.rotation.x = s * 0.55; if (s < 0) p.rotation.y = Math.PI; g.add(p); }
  return castAll(g);
}
