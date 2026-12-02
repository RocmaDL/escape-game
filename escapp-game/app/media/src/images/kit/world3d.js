// Décors en volume réutilisables : ciel, lampadaires, arbres, haies, hortensias, guirlandes, façades.
import { THREE, M, tex, drawCanvas, shadowed, glowSprite, lightCone, RoundedBoxGeometry } from "./gl3d.js";

const rnd = (a) => () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export { rnd };

// Ciel de fond (plaqué sur l’écran) : dégradé + halo de pollution lumineuse + étoiles rares. Valeurs linéaires × k.
export function sky({ w = 512, h = 1024, top = "#03050b", mid = "#0d1424", low = "#3a2a28", glowY = 0.62, k = 1, stars = 0, seed = 2 } = {}) {
  const c = drawCanvas(w, h, (x) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, top); g.addColorStop(glowY * 0.7, mid); g.addColorStop(glowY, low); g.addColorStop(1, low);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const r = rnd(seed);
    for (let i = 0; i < stars; i++) { x.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.5})`; x.fillRect(r() * w, r() * h * glowY * 0.7, 1, 1); }
  });
  const t = tex(c, { wrap: false });
  t.userData = { k };
  return t;
}

// Lampadaire : mât, crosse, tête, lumière (SpotLight vers le bas, avec ombre) et halo visible.
export function streetLamp({ h = 6, color = "#ffb060", power = 600, angle = 1.0, cone = 0, arm = 1.2, shadow = true, glow = 14 } = {}) {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: "#3a3d40", roughness: 0.6, metalness: 0.6 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, h, 16), metal);
  pole.position.y = h / 2; g.add(pole);
  const crosse = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, arm, 10), metal);
  crosse.rotation.z = Math.PI / 2; crosse.position.set(arm / 2, h - 0.05, 0); g.add(crosse);
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.12, 0.3, 2, 0.04), metal);
  head.position.set(arm, h - 0.1, 0); g.add(head);
  const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.22), M.glow(color, 30));
  lens.rotation.x = Math.PI / 2; lens.position.set(arm, h - 0.17, 0); g.add(lens);
  const light = new THREE.SpotLight(color, power, 40, angle, 0.7, 2);
  light.position.set(arm, h - 0.2, 0);
  light.target.position.set(arm, 0, 0);
  if (shadow) shadowed(light, { size: 2048, radius: 6, near: 0.3, far: h * 4 });
  g.add(light, light.target);
  const sp = glowSprite(color, 1.1, glow);
  sp.position.set(arm, h - 0.22, 0); g.add(sp);
  if (cone) { const c = lightCone({ height: h - 0.2, radius: Math.tan(angle * 0.8) * (h - 0.2), color, intensity: cone }); c.position.set(arm, h - 0.2, 0); g.add(c); }
  g.userData.light = light;
  return g;
}

// Masse de feuillage (arbre, arbuste, hortensia) : amas de sphères bosselées.
export function foliage({ r = 1.5, n = 18, color = "#26361d", rough = 0.95, seed = 1, flatten = 1, map = null, flowers = null } = {}) {
  const g = new THREE.Group(), rr = rnd(seed);
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, map });
  for (let i = 0; i < n; i++) {
    const a = rr() * Math.PI * 2, b = Math.acos(2 * rr() - 1), d = r * (0.35 + rr() * 0.55);
    const geo = new THREE.IcosahedronGeometry(r * (0.35 + rr() * 0.3), 3);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) { const v = new THREE.Vector3().fromBufferAttribute(p, k), f = 1 + (Math.sin(v.x * 9 + seed) * Math.sin(v.y * 11) * Math.sin(v.z * 7)) * 0.18; p.setXYZ(k, v.x * f, v.y * f, v.z * f); }
    geo.computeVertexNormals();
    const s = new THREE.Mesh(geo, m);
    s.position.set(Math.cos(a) * Math.sin(b) * d, Math.cos(b) * d * flatten, Math.sin(a) * Math.sin(b) * d);
    g.add(s);
    if (flowers) for (let k = 0; k < 3; k++) {
      const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.16, 2), flowers);
      fl.position.copy(s.position).add(new THREE.Vector3((rr() - 0.5) * r * 0.6, r * 0.2 + rr() * r * 0.2, (rr() - 0.5) * r * 0.6));
      g.add(fl);
    }
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
// Arbre en « carte » (plan découpé, toujours face caméra) : silhouette feuillue irrégulière, bien plus crédible
// qu’un amas de sphères pour un arbre lointain ou de nuit. bare : branches nues (novembre).
export function treeCard({ h = 9, w = 7, seed = 3, color = "#1a2216", bare = 0.35, camera = null } = {}) {
  const r = rnd(seed), W = 512, H = Math.round((512 * h) / w);
  const c = drawCanvas(W, H, (x) => {
    x.clearRect(0, 0, W, H);
    x.strokeStyle = x.fillStyle = "#fff";
    const branch = (px, py, a, len, wd, d) => {
      if (d > 7 || len < 4) return;
      const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len;
      x.lineWidth = wd; x.lineCap = "round"; x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke();
      if (d > 3 && r() > bare) for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(ex + (r() - 0.5) * len, ey + (r() - 0.5) * len, 2 + r() * 7, 2 + r() * 5, r() * 3, 0, 7); x.fill(); }
      const n = 2 + (r() < 0.4 ? 1 : 0);
      for (let i = 0; i < n; i++) branch(ex, ey, a + (r() - 0.5) * 1.3, len * (0.62 + r() * 0.2), wd * 0.66, d + 1);
    };
    branch(W / 2, H, -Math.PI / 2 + (r() - 0.5) * 0.1, H * 0.28, W * 0.045, 0);
  });
  const m = new THREE.MeshStandardMaterial({ color, map: tex(c, { wrap: false }), alphaTest: 0.5, roughness: 1, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.geometry.translate(0, h / 2, 0);
  mesh.castShadow = true;
  mesh.userData.card = true;
  mesh.userData.noDepth = true;
  if (camera) mesh.onBeforeRender = () => { mesh.rotation.y = Math.atan2(camera.position.x - mesh.position.x, camera.position.z - mesh.position.z); };
  return mesh;
}

export function tree({ h = 8, r = 3, trunk = "#2a221c", color = "#1e2a17", seed = 3, map = null } = {}) {
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, h * 0.6, 10), M.matte(trunk, 0.95));
  t.position.y = h * 0.3; g.add(t);
  const f = foliage({ r, n: 22, color, seed, map });
  f.position.y = h - r * 0.9; g.add(f);
  return g;
}

// Guirlande guinguette entre deux points : ampoules + quelques vraies lumières ponctuelles.
export function stringLights(a, b, { n = 16, sag = 0.6, color = "#ffd29a", bulb = 9, lights = 3, power = 2 } = {}) {
  const g = new THREE.Group(), A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const pts = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40, p = A.clone().lerp(B, t); p.y -= Math.sin(Math.PI * t) * sag; pts.push(p); }
  const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.006, 4), M.plastic("#050505", 0.6));
  g.add(wire);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, p = A.clone().lerp(B, t);
    p.y -= Math.sin(Math.PI * t) * sag + 0.06;
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), M.glow(color, bulb));
    bl.position.copy(p); g.add(bl);
    const sp = glowSprite(color, 0.35, bulb * 0.4); sp.position.copy(p); g.add(sp);
    if (lights && i % Math.max(1, Math.floor(n / lights)) === 0) { const l = new THREE.PointLight(color, power, 12, 2); l.position.copy(p); g.add(l); }
  }
  return g;
}

// Façade simple (maison, château, immeuble) : mur texturé, fenêtres lumineuses ou sombres, toit.
// windows : [{ x, y, w, h, color?, glow? }] en mètres dans le plan du mur (origine en bas à gauche).
export function facade({ w = 20, h = 8, map = null, color = "#cfc6b4", windows = [], roof = "#22262b", roofH = 3, depth = 10 } = {}) {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), new THREE.MeshStandardMaterial({ color, map, roughness: 0.95 }));
  wall.position.set(w / 2, h / 2, -depth / 2); wall.receiveShadow = true; g.add(wall);
  const rf = new THREE.Mesh(new THREE.CylinderGeometry(0.01, depth * 0.62, roofH, 4, 1), M.matte(roof, 0.8));
  rf.rotation.y = Math.PI / 4; rf.scale.set(w / (depth * 0.88), 1, 1); rf.position.set(w / 2, h + roofH / 2, -depth / 2);
  g.add(rf);
  for (const wi of windows) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(wi.w + 0.16, wi.h + 0.16, 0.08), M.matte("#e8e4da", 0.7));
    frame.position.set(wi.x + wi.w / 2, wi.y + wi.h / 2, 0.02); g.add(frame);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(wi.w, wi.h), wi.glow ? M.glow(wi.color ?? "#ffcf8a", wi.glow) : M.darkGlass(wi.color ?? "#0a0c10"));
    pane.position.set(wi.x + wi.w / 2, wi.y + wi.h / 2, 0.065); g.add(pane);
    // Croisillons
    const bar = M.matte("#e8e4da", 0.7);
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.05, wi.h, 0.03), bar); v.position.set(wi.x + wi.w / 2, wi.y + wi.h / 2, 0.08); g.add(v);
    for (let k = 1; k < 3; k++) { const hb = new THREE.Mesh(new THREE.BoxGeometry(wi.w, 0.04, 0.03), bar); hb.position.set(wi.x + wi.w / 2, wi.y + (wi.h * k) / 3, 0.08); g.add(hb); }
    if (wi.glow && wi.light) { const l = new THREE.PointLight(wi.color ?? "#ffcf8a", wi.light, 15, 2); l.position.set(wi.x + wi.w / 2, wi.y + wi.h / 2, 0.8); g.add(l); }
  }
  return g;
}
