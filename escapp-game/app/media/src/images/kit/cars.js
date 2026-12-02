// Voitures en volume pour les scènes three.js : la Bestia (Marzetti Bestia GT, SUV jaune à bandes violettes,
// une seule et même voiture dans tous les médias) et la Clio grise de Max.
// Repère : x vers l’avant, y vers le haut ; la gauche de la voiture est du côté −z : le conducteur (conduite à gauche) est en z < 0.
// Origine au sol, au milieu de l’empattement. Unités : mètres.
import { THREE, M, extrude, bez, arc, drawCanvas, tex, mergeGeometries, RoundedBoxGeometry } from "./gl3d.js";

export const BESTIA = { yellow: "#f2b705", purple: "#5b2a86", plate: "GZ-777-LB" };

// ——— Plaque française (520 × 110 mm) dessinée sur canvas. mud : 0..1, masque de boue ; keep : nb de caractères épargnés.
export function plateCanvas(text = BESTIA.plate, { mud = 0, keep = 99, dept = "59", seed = 3, dirt = 0.15 } = {}) {
  return drawCanvas(1040, 220, (x, w, h) => {
    x.fillStyle = "#f4f4f0"; x.fillRect(0, 0, w, h);
    // Bandes bleues UE / département
    x.fillStyle = "#1d3fa6"; x.fillRect(0, 0, 92, h); x.fillRect(w - 92, 0, 92, h);
    x.fillStyle = "#ffd200";
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; x.beginPath(); x.arc(46 + Math.cos(a) * 26, 70 + Math.sin(a) * 26, 4, 0, 7); x.fill(); }
    x.fillStyle = "#fff"; x.font = "700 64px Inter"; x.textAlign = "center"; x.fillText("F", 46, 182);
    x.font = "700 56px Inter"; x.fillText(dept, w - 46, 182);
    x.fillStyle = "#fff"; x.beginPath(); x.moveTo(w - 70, 40); x.lineTo(w - 22, 40); x.lineTo(w - 46, 90); x.closePath(); x.fill();
    // Caractères : police « plaque » approchée (étroite, grasse)
    x.fillStyle = "#101010"; x.font = "800 150px Inter"; x.textAlign = "center"; x.textBaseline = "middle";
    x.save(); x.translate(w / 2, h / 2 + 6); x.scale(0.78, 1); x.fillText(text, 0, 0); x.restore();
    // Abscisse (px) de la fin des `keep` premiers caractères, mesurée sur la vraie police
    const keepEnd = w / 2 + 0.78 * (x.measureText(text.slice(0, Math.min(keep, text.length))).width - x.measureText(text).width / 2);
    // Bordure, rivets, salissures
    x.strokeStyle = "#111"; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6);
    const r = mulberry(seed);
    for (let i = 0; i < 300 * dirt; i++) { x.fillStyle = `rgba(80,60,30,${0.05 + r() * 0.12})`; x.beginPath(); x.arc(r() * w, h * (0.5 + r() * 0.5), 2 + r() * 10, 0, 7); x.fill(); }
    if (mud > 0) {
      // La boue couvre la plaque à partir du caractère `keep` (la fin reste illisible).
      const start = keep < 99 ? keepEnd + 14 : w;
      for (let i = 0; i < 900 * mud; i++) {
        const px = start + 18 + r() * (w - start) + (r() < 0.2 ? -r() * 26 : 0), py = r() * h, s = 6 + r() * 22;
        x.fillStyle = `rgba(${70 + r() * 30},${52 + r() * 20},${30 + r() * 10},${0.55 + r() * 0.45})`;
        x.beginPath(); x.ellipse(px, py, s, s * (0.5 + r()), r() * 3, 0, 7); x.fill();
      }
      for (let i = 0; i < 60 * mud; i++) { x.fillStyle = `rgba(60,45,25,${0.15 + r() * 0.25})`; x.beginPath(); x.arc(r() * start, r() * h, 1 + r() * 4, 0, 7); x.fill(); }
    }
  });
}
function mulberry(a) { return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Logo du chef (La Famiglia Corleoni), autocollant de portière.
export function chefCanvas() {
  return drawCanvas(256, 256, (x) => {
    x.fillStyle = "#fffaf0"; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.fill();
    x.strokeStyle = "#b0181e"; x.lineWidth = 14; x.stroke();
    x.fillStyle = "#fff"; x.strokeStyle = "#333"; x.lineWidth = 5;
    x.beginPath(); x.moveTo(80, 92); x.quadraticCurveTo(60, 40, 100, 50); x.quadraticCurveTo(128, 10, 156, 50); x.quadraticCurveTo(196, 40, 176, 92); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = "#f1c7a3"; x.beginPath(); x.arc(128, 128, 40, 0, 7); x.fill();
    x.strokeStyle = "#222"; x.lineWidth = 12; x.lineCap = "round"; x.beginPath(); x.moveTo(84, 154); x.quadraticCurveTo(106, 132, 128, 152); x.quadraticCurveTo(150, 132, 172, 154); x.stroke();
    x.fillStyle = "#b0181e"; x.font = "800 26px Inter"; x.textAlign = "center"; x.fillText("DAL 1987", 128, 222);
  });
}

// Petit polygone plan (convexe) à partir de points 3D.
function poly(points, mat) {
  const g = new THREE.BufferGeometry(), v = [];
  for (let i = 1; i < points.length - 1; i++) v.push(...points[0], ...points[i], ...points[i + 1]);
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  // UV planaires simples (boîte englobante sur les deux axes les plus étendus)
  g.computeVertexNormals();
  g.computeBoundingBox();
  const b = g.boundingBox, s = new THREE.Vector3().subVectors(b.max, b.min), ax = [0, 1, 2].sort((a, c) => s.getComponent(c) - s.getComponent(a)).slice(0, 2).sort();
  const uv = [];
  for (let i = 0; i < v.length; i += 3) uv.push((v[i + ax[0]] - b.min.getComponent(ax[0])) / (s.getComponent(ax[0]) || 1), (v[i + ax[1]] - b.min.getComponent(ax[1])) / (s.getComponent(ax[1]) || 1));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return new THREE.Mesh(g, mat);
}
// Barre entre deux points (montant, pied de pavillon), section w × d.
function bar(a, b, w, d, mat) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, L, d, 2, Math.min(w, d) * 0.35), mat);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return m;
}

// Peinture à bandes (masque dans le repère de la carrosserie) + boue facultative, par onBeforeCompile.
function stripedPaint({ base, stripe, stripes = true, side = true, mud = 0, sideY = [0.5, 0.58], halfW = 1.0, metallic = 0.25 }) {
  const m = M.paint(base, { metallic, rough: 0.32, clearcoat: 1, ccRough: 0.05 });
  const cS = new THREE.Color(stripe), cMud = new THREE.Color("#5a4630");
  m.onBeforeCompile = (sh) => {
    sh.uniforms.cS = { value: cS };
    sh.uniforms.cMud = { value: cMud };
    sh.uniforms.mud = { value: mud };
    sh.uniforms.stripes = { value: stripes ? 1 : 0 };
    sh.uniforms.sideOn = { value: side ? 1 : 0 };
    sh.uniforms.sideY = { value: new THREE.Vector2(...sideY) };
    sh.uniforms.halfW = { value: halfW };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLoc;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLoc = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec3 vLoc; uniform vec3 cS; uniform vec3 cMud; uniform float mud; uniform float stripes; uniform float sideOn; uniform vec2 sideY; uniform float halfW;
float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hsh(i), hsh(i+vec2(1,0)), f.x), mix(hsh(i+vec2(0,1)), hsh(i+vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ return 0.5*vn(p) + 0.25*vn(p*2.1) + 0.125*vn(p*4.3) + 0.0625*vn(p*8.7); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
float az = abs(vLoc.z);
float st = stripes * smoothstep(0.115, 0.125, az) * (1.0 - smoothstep(0.335, 0.345, az)) * (1.0 - smoothstep(halfW - 0.18, halfW - 0.12, az));
float sd = sideOn * smoothstep(halfW - 0.1, halfW - 0.05, az) * smoothstep(sideY.x - 0.005, sideY.x + 0.005, vLoc.y) * (1.0 - smoothstep(sideY.y - 0.005, sideY.y + 0.005, vLoc.y));
diffuseColor.rgb = mix(diffuseColor.rgb, cS, max(st, sd));
float md = mud * (1.0 - smoothstep(0.3, 0.85, vLoc.y + (fb(vLoc.xy * 6.0 + vLoc.z) - 0.5) * 0.5));
float spl = mud * step(0.82, fb(vLoc.xy * 22.0 + vLoc.z * 3.0)) * (1.0 - smoothstep(0.4, 1.2, vLoc.y));
diffuseColor.rgb = mix(diffuseColor.rgb, cMud * (0.6 + 0.6 * fb(vLoc.xy * 30.0)), clamp((md + spl) * 1.5, 0.0, 0.95));`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.95, clamp(mud * (1.0 - smoothstep(0.3, 0.85, vLoc.y + (fb(vLoc.xy * 6.0 + vLoc.z) - 0.5) * 0.5)), 0.0, 1.0));`)
      .replace("#include <clearcoat_normal_fragment_begin>", `#include <clearcoat_normal_fragment_begin>`);
  };
  return m;
}

// Roue : pneu (révolution d’une section arrondie) + jante à branches + disque et étrier.
function wheel({ r = 0.4, width = 0.3, rim = 0.27, spokes = 5, rimColor = "#1c1c1f", caliper = "#c8102e", rimMetal = 0.8 }) {
  const g = new THREE.Group();
  const prof = [];
  const rr = 0.06, inner = rim + 0.02;
  prof.push([inner, -width / 2 + 0.01]);
  for (const [cx, cy, a0, a1] of [[r - rr, -width / 2 + rr, -Math.PI / 2, 0], [r - rr, width / 2 - rr, 0, Math.PI / 2]]) for (let i = 0; i <= 6; i++) { const a = a0 + (a1 - a0) * (i / 6); prof.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  prof.push([inner, width / 2 - 0.01]);
  const tire = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), 64), M.rubber());
  tire.rotation.x = Math.PI / 2;
  g.add(tire);
  // Flanc avec un peu de relief : anneau sombre
  const rimMat = new THREE.MeshStandardMaterial({ color: rimColor, metalness: rimMetal, roughness: 0.35 });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(rim, rim, width * 0.8, 48, 1, true), new THREE.MeshStandardMaterial({ color: "#2a2a2e", metalness: 0.7, roughness: 0.5, side: THREE.DoubleSide }));
  barrel.rotation.x = Math.PI / 2;
  g.add(barrel);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(rim, 0.012, 8, 64), rimMat);
  lip.position.z = width / 2 - 0.02;
  g.add(lip);
  for (let i = 0; i < spokes; i++) {
    for (const off of [-0.09, 0.09]) {
      const s = new THREE.Mesh(new RoundedBoxGeometry(0.045, rim * 0.92, 0.03, 2, 0.01), rimMat);
      const a = (i / spokes) * Math.PI * 2 + off;
      s.position.set(Math.cos(a) * rim * 0.5, Math.sin(a) * rim * 0.5, width / 2 - 0.05);
      s.rotation.z = a - Math.PI / 2;
      g.add(s);
    }
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.05, 24), rimMat);
  hub.rotation.x = Math.PI / 2; hub.position.z = width / 2 - 0.04;
  g.add(hub);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(rim * 0.85, rim * 0.85, 0.03, 40), M.chrome(0.45, "#777"));
  disc.rotation.x = Math.PI / 2; disc.position.z = width / 2 - 0.13;
  g.add(disc);
  const cal = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.18, 0.08, 2, 0.02), M.paint(caliper, { metallic: 0, rough: 0.4 }));
  cal.position.set(-rim * 0.62, rim * 0.3, width / 2 - 0.12);
  g.add(cal);
  return g;
}

// ——— Construction générique d’une voiture à partir d’un « plan ».
function buildCar(S, o) {
  const car = new THREE.Group();
  car.name = S.name;
  const halfW = S.width / 2;
  const paint = o.paint ?? (S.stripes ? stripedPaint({ base: o.color ?? S.color, stripe: S.stripe, stripes: o.stripes ?? true, side: o.sideStripe ?? true, mud: o.mud ?? 0, halfW, sideY: S.sideY }) : M.paint(o.color ?? S.color, { metallic: S.metallic ?? 0.5, rough: 0.35 }));
  const black = M.plastic("#0d0d0f", 0.6), trim = M.plastic("#1a1a1c", 0.4);
  // Pièces rapportées (montants, rétroviseurs) : même teinte, sans masque de bandes ni de boue (repère local différent)
  const plain = o.paint ?? M.paint(o.color ?? S.color, { metallic: S.stripes ? 0.25 : S.metallic ?? 0.5, rough: S.stripes ? 0.32 : 0.35 });
  // Caisse basse
  // Carrosserie : capot et pavillon bombés, coins avant et arrière arrondis en plan, épaules qui rentrent.
  const xs = S.body.map(([x]) => x), xF = Math.max(...xs), xR = Math.min(...xs);
  const shape = (v) => {
    const u = v.z / halfW, u2 = u * u;
    if (v.y > S.beltY - 0.25) v.y += (S.crown ?? 0.04) * (1 - u2) * Math.min(1, (v.y - S.beltY + 0.25) / 0.25);
    const ef = (v.x - (xF - 0.9)) / 0.9, er = ((xR + 0.7) - v.x) / 0.7;
    if (ef > 0) v.x -= (S.taper ?? 0.14) * u2 * Math.min(1, ef);
    if (er > 0) v.x += (S.taper ?? 0.14) * 0.6 * u2 * Math.min(1, er);
    v.z *= 1 - (S.tumble ?? 0.035) * Math.max(0, Math.min(1, (v.y - S.beltY + 0.45) / 0.45));
  };
  const body = new THREE.Mesh(extrude(S.body, S.width, { bevel: S.bevel, segments: 5, steps: 12, deform: shape }), paint);
  car.add(body);
  // Pavillon
  const roof = new THREE.Mesh(extrude(S.roof, S.cabinTop * 2, { bevel: 0.05, segments: 4, steps: 8, deform: (v) => { v.y += 0.03 * (1 - (v.z / S.cabinTop) ** 2); } }), o.roofPaint ?? paint);
  car.add(roof);
  // Montants (A, B, C, D), des deux côtés, avec fruit (le haut rentre vers l’intérieur)
  const zb = S.cabinBase, zt = S.cabinTop;
  for (const sgn of [1, -1]) {
    for (const p of S.pillars) {
      const m = bar([p[0][0], p[0][1], sgn * zb], [p[1][0], p[1][1], sgn * (zt - 0.01)], p[2] ?? 0.08, 0.07, p[3] === "paint" ? plain : black);
      car.add(m);
    }
  }
  // Vitres
  const glassSide = o.glass ?? M.glass("#1b2226", { transmission: o.tint ?? 0.55, rough: 0.02 });
  const glassFront = o.windshield ?? M.glass("#2a3134", { transmission: o.wsTint ?? 0.8, rough: 0.015 });
  for (const sgn of [1, -1]) for (const w of S.sideWindows) car.add(poly(w.map(([x, y]) => { const t = (y - S.beltY) / (S.roofY - S.beltY); return [x, y, sgn * (zb + (zt - zb) * t + 0.005)]; }), glassSide));
  const [ws0, ws1] = S.windshield, [rw0, rw1] = S.rearWindow;
  const wsMesh = poly([[ws0[0], ws0[1], zb - 0.03], [ws0[0], ws0[1], -zb + 0.03], [ws1[0], ws1[1], -zt + 0.05], [ws1[0], ws1[1], zt - 0.05]], glassFront);
  wsMesh.name = "windshield";
  car.add(wsMesh);
  car.add(poly([[rw0[0], rw0[1], zb - 0.04], [rw1[0], rw1[1], zt - 0.06], [rw1[0], rw1[1], -zt + 0.06], [rw0[0], rw0[1], -zb + 0.04]], glassSide));
  // Habitacle : planche de bord, sièges, volant, appuie-têtes
  const inside = new THREE.Group();
  inside.name = "interior";
  const seatMat = M.matte(o.seatColor ?? "#1c1a1a", 0.9);
  const dash = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.22, S.width - 0.3, 3, 0.06), M.matte("#141414", 0.8));
  dash.position.set(S.dashX, S.beltY - 0.05, 0);
  inside.add(dash);
  for (const zs of [0.42, -0.42]) {
    for (const xs of [S.seatX, S.seatX - 0.95]) {
      const back = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.62, 0.52, 3, 0.07), seatMat);
      back.position.set(xs - 0.25, S.floorY + 0.62, zs * (xs === S.seatX ? 1 : 1.05));
      back.rotation.z = 0.22;
      inside.add(back);
      const cush = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.14, 0.5, 3, 0.06), seatMat);
      cush.position.set(xs, S.floorY + 0.3, zs);
      inside.add(cush);
      const hr = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.2, 0.26, 3, 0.05), seatMat);
      hr.position.set(xs - 0.34, S.floorY + 1.02, zs);
      hr.rotation.z = 0.15;
      inside.add(hr);
    }
  }
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 10, 40), M.plastic("#111", 0.5));
  sw.position.set(S.dashX - 0.38, S.beltY + 0.02, -0.42);
  sw.rotation.y = Math.PI / 2; sw.rotation.x = 0;
  sw.rotateX(0.45);
  inside.add(sw);
  car.add(inside);
  // Rétroviseurs
  for (const sgn of [1, -1]) {
    const mir = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.13, 0.22, 3, 0.04), plain);
    mir.position.set(S.windshield[0][0] - 0.12, S.beltY + 0.1, sgn * (halfW + 0.08));
    car.add(mir);
    const glassM = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1), M.chrome(0.05));
    glassM.position.set(S.windshield[0][0] - 0.185, S.beltY + 0.1, sgn * (halfW + 0.08));
    glassM.rotation.y = -Math.PI / 2;
    car.add(glassM);
  }
  // Poignées et joints de portes (lignes sombres très fines)
  for (const sgn of [1, -1]) {
    for (const xh of S.handles) {
      const hd = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.035, 0.03, 2, 0.012), trim);
      hd.position.set(xh, S.beltY - 0.12, sgn * (halfW + 0.005));
      car.add(hd);
    }
    for (const xs of S.seams) {
      const sm = new THREE.Mesh(new THREE.PlaneGeometry(0.006, S.beltY - S.sillY), black);
      sm.position.set(xs, (S.beltY + S.sillY) / 2, sgn * (halfW + 0.002));
      sm.rotation.y = sgn > 0 ? 0 : Math.PI;
      car.add(sm);
    }
  }
  // Roues
  const wheels = [];
  for (const xw of [S.axleF, S.axleR]) for (const sgn of [1, -1]) {
    const wl = wheel({ ...S.wheel, ...(o.wheel ?? {}) });
    wl.position.set(xw, S.wheel.r, sgn * (halfW - S.wheel.width / 2 - 0.02));
    if (sgn < 0) wl.rotation.y = Math.PI;
    if (xw === S.axleF && o.steer) wl.rotation.y += o.steer;
    car.add(wl);
    wheels.push(wl);
  }
  // Passages de roue (plastique noir à l’intérieur)
  for (const xw of [S.axleF, S.axleR]) {
    const wellG = new THREE.CylinderGeometry(S.wheel.r + 0.07, S.wheel.r + 0.07, S.width - 0.08, 32, 1, true, -Math.PI / 2 - 1.2, 2.4);
    const well = new THREE.Mesh(wellG, M.plastic("#050505", 0.95));
    well.material.side = THREE.BackSide;
    well.rotation.x = Math.PI / 2;
    well.position.set(xw, S.wheel.r + 0.02, 0);
    car.add(well);
  }
  car.userData = { S, paint, wheels, windshield: wsMesh, interior: inside };
  return car;
}

// ——— La Bestia (grand SUV : 4,95 × 2,0 × 1,82 m)
const BESTIA_PLAN = (() => {
  const wr = 0.42, aF = 1.52, aR = -1.52, ra = 0.52, sill = 0.36;
  const archF = arc(aF, wr, ra, Math.PI + 0.12, -0.12, 22), archR = arc(aR, wr, ra, Math.PI + 0.12, -0.12, 22);
  const body = [
    [2.4, sill], ...bez([2.4, sill], [2.5, 0.38], [2.55, 0.58], null, 5), ...bez([2.55, 0.58], [2.54, 0.8], [2.49, 0.98], null, 5),
    ...bez([2.49, 0.98], [2.46, 1.08], [2.28, 1.1], null, 5), ...bez([2.28, 1.1], [1.7, 1.16], [1.1, 1.2], null, 6),
    [0.0, 1.21], [-1.0, 1.23], [-1.95, 1.25], ...bez([-1.95, 1.25], [-2.34, 1.27], [-2.44, 1.13], null, 6), ...bez([-2.44, 1.13], [-2.52, 0.88], [-2.48, 0.45], null, 6), [-2.4, sill],
    ...archR.filter(([x]) => x > -2.38 && x < -0.6).map(([x, y]) => [x, Math.max(y, sill)]),
    ...archF.filter(([x]) => x > 0.6 && x < 2.38).map(([x, y]) => [x, Math.max(y, sill)]),
  ];
  return {
    name: "bestia", width: 2.0, bevel: 0.12, stripes: true, color: BESTIA.yellow, stripe: BESTIA.purple, sideY: [0.6, 0.68],
    body,
    roof: [[0.14, 1.79], ...bez([0.14, 1.79], [-0.8, 1.84], [-1.8, 1.79], null, 6), [-1.9, 1.73], [0.06, 1.74]],
    beltY: 1.21, roofY: 1.76, sillY: 0.4, floorY: 0.5, cabinBase: 0.9, cabinTop: 0.78,
    pillars: [[[1.12, 1.2], [0.1, 1.75], 0.09, "paint"], [[-0.38, 1.21], [-0.44, 1.75], 0.1], [[-1.26, 1.23], [-1.3, 1.75], 0.08], [[-2.16, 1.25], [-1.84, 1.75], 0.13, "paint"]],
    sideWindows: [[[1.03, 1.23], [0.08, 1.72], [-0.33, 1.72], [-0.33, 1.23]], [[-0.44, 1.23], [-0.48, 1.72], [-1.22, 1.72], [-1.22, 1.24]], [[-1.34, 1.24], [-1.34, 1.72], [-1.77, 1.72], [-2.05, 1.28]]],
    windshield: [[1.12, 1.21], [0.11, 1.75]], rearWindow: [[-2.2, 1.26], [-1.86, 1.75]],
    dashX: 0.9, seatX: 0.05, handles: [0.0, -1.0], seams: [0.95, -0.4, -1.29],
    axleF: aF, axleR: aR, wheel: { r: wr, width: 0.33, rim: 0.3, spokes: 5, rimColor: "#17171a", caliper: "#5b2a86" },
  };
})();

// o : { plate, plateMud, plateKeep, mud, lights: "off"|"drl"|"on", brake, interiorLight, stripes, chef, banner, steer }
export function bestia(o = {}) {
  const car = buildCar(BESTIA_PLAN, o);
  const S = BESTIA_PLAN, black = M.plastic("#0b0b0c", 0.5);
  const grille = drawCanvas(512, 256, (x, w, h) => {
    x.fillStyle = "#040404"; x.fillRect(0, 0, w, h);
    x.strokeStyle = "#34343a"; x.lineWidth = 3;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 32; i++) { const cx = i * 17 + (j % 2) * 8.5, cy = j * 17; x.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + Math.PI / 6; x.lineTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8); } x.closePath(); x.stroke(); }
  });
  // Face avant inclinée : repère local (x = normale, y = vers le haut le long de la face), origine au pare-chocs.
  const face = new THREE.Group();
  face.position.set(2.55, 0.58, 0); face.rotation.z = 0.15;
  car.add(face);
  const put = (mesh, y, z = 0, dx = 0.004) => { mesh.position.set(dx, y, z); face.add(mesh); return mesh; };
  const gMat = new THREE.MeshStandardMaterial({ map: tex(grille, { wrap: false }), roughness: 0.45, metalness: 0.4 });
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.19), gMat); gr.rotation.y = Math.PI / 2;
  put(gr, 0.22, 0, 0.016);
  put(new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.23, 0.88, 3, 0.03), M.chrome(0.08, "#9a9ca0")), 0.22, 0, -0.002);
  // Logo (écusson violet) au centre de la calandre
  put(new THREE.Mesh(new RoundedBoxGeometry(0.02, 0.07, 0.11, 2, 0.01), M.paint(BESTIA.purple, { metallic: 0.6 })), 0.22, 0, 0.022);
  const lightsOn = o.lights ?? "drl";
  for (const sgn of [1, -1]) {
    put(new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.16, 0.5, 3, 0.04), M.chrome(0.06, "#3a3c40")), 0.39, sgn * 0.68, -0.01);
    put(new THREE.Mesh(new RoundedBoxGeometry(0.02, 0.022, 0.44, 2, 0.01), lightsOn === "off" ? M.chrome(0.1, "#ddd") : M.glow("#eaf2ff", lightsOn === "on" ? 50 : 22)), 0.455, sgn * 0.7, 0.025);
    for (const dz of [0.1, -0.02, -0.14]) {
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 24), lightsOn === "on" ? M.glow("#fff6e0", 70) : new THREE.MeshPhysicalMaterial({ color: "#aeb6be", metalness: 0.9, roughness: 0.05, clearcoat: 1 }));
      lens.rotation.z = Math.PI / 2;
      put(lens, 0.385, sgn * (0.7 + dz * sgn), 0.024);
    }
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 20), new THREE.MeshPhysicalMaterial({ color: "#c8d0d8", metalness: 0.8, roughness: 0.08 })), -0.12, sgn * 0.78, 0.0).rotation.z = Math.PI / 2;
  }
  const intake = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.12, 1.3, 2, 0.02), new THREE.MeshStandardMaterial({ map: tex(grille, { wrap: false }), roughness: 0.6 }));
  put(intake, -0.13, 0, -0.01);
  // Feux arrière, feu stop central, catadioptres
  const brakeI = o.brake ? 26 : o.lights === "on" || o.lights === "drl" ? 7 : 0;
  for (const sgn of [1, -1]) {
    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.11, 0.52, 3, 0.03), brakeI ? M.glow("#ff1a10", brakeI) : new THREE.MeshPhysicalMaterial({ color: "#5a0606", roughness: 0.1, clearcoat: 1 }));
    tl.position.set(-2.475, 1.06, sgn * 0.66);
    car.add(tl);
    const refl = new THREE.Mesh(new RoundedBoxGeometry(0.02, 0.03, 0.16, 2, 0.01), new THREE.MeshPhysicalMaterial({ color: "#7a0a0a", roughness: 0.2, clearcoat: 1 }));
    refl.position.set(-2.49, 0.5, sgn * 0.75);
    car.add(refl);
  }
  const bar2 = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.025, 1.0, 2, 0.01), brakeI ? M.glow("#ff1a10", brakeI * 0.6) : M.plastic("#3a0505", 0.2));
  bar2.position.set(-2.49, 1.08, 0);
  car.add(bar2);
  for (const z of [-0.62, -0.47, 0.47, 0.62]) {
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 20, 1, true), M.chrome(0.25));
    ex.rotation.z = Math.PI / 2; ex.position.set(-2.46, 0.41, z);
    car.add(ex);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.04, 20), black);
    hole.rotation.y = -Math.PI / 2; hole.position.set(-2.525, 0.41, z);
    car.add(hole);
  }
  const sp = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.04, 1.5, 2, 0.015), black);
  sp.position.set(-1.88, 1.78, 0);
  car.add(sp);
  // Élargisseurs d’ailes et bas de caisse (plastique noir)
  for (const xw of [S.axleF, S.axleR]) for (const sgn of [1, -1]) {
    const fl = new THREE.Mesh(new THREE.TorusGeometry(S.wheel.r + 0.135, 0.05, 8, 32, Math.PI * 1.08), black);
    fl.position.set(xw, S.wheel.r, sgn * (S.width / 2 + 0.005)); fl.rotation.z = -0.04 * Math.PI;
    fl.scale.z = 0.6;
    car.add(fl);
  }
  for (const sgn of [1, -1]) {
    const sk = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.1, 0.08, 2, 0.03), black);
    sk.position.set(0, 0.4, sgn * (S.width / 2 - 0.01));
    car.add(sk);
  }
  // Plaques avant et arrière (même texte)
  if (o.plate !== false) {
    const pt = plateCanvas(o.plate ?? BESTIA.plate, { mud: o.plateMud ?? 0, keep: o.plateKeep ?? 99, seed: 5 });
    const pm = new THREE.MeshStandardMaterial({ map: tex(pt, { wrap: false }), roughness: 0.35, metalness: 0, emissive: new THREE.Color(o.plateGlow ?? 0x000000), emissiveMap: tex(pt, { wrap: false }) });
    const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.11), pm);
    pf.rotation.y = Math.PI / 2; pf.name = "plateF";
    put(pf, 0.0, 0, 0.012);
    const pb = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.11), pm);
    pb.position.set(-2.525, 0.68, 0); pb.rotation.y = -Math.PI / 2; pb.name = "plateR";
    car.add(pb);
    car.userData.plateMat = pm;
  }
  // Autocollant du chef sur les portières (flotte La Famiglia)
  if (o.chef) {
    const cm = new THREE.MeshStandardMaterial({ map: tex(chefCanvas(), { wrap: false }), transparent: true, roughness: 0.3, alphaTest: 0.1 });
    for (const sgn of [1, -1]) {
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.2, 40), cm);
      d.position.set(-0.4, 0.8, sgn * (S.width / 2 + 0.006)); d.rotation.y = sgn > 0 ? 0 : Math.PI;
      car.add(d);
    }
  }
  // Bandeau de pare-brise « LA BESTIA » (culture tuning)
  if (o.banner) {
    const bc = drawCanvas(1024, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "rgba(10,10,12,.92)"; x.fillRect(0, 0, w, h); x.fillStyle = "#f2b705"; x.font = "italic 900 92px Inter"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(o.banner, w / 2, h / 2 + 4); });
    const [a, b] = S.windshield, t0 = 0.72;
    const p0 = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], p1 = [b[0], b[1]];
    const ban = poly([[p0[0] + 0.012, p0[1], 0.72], [p0[0] + 0.012, p0[1], -0.72], [p1[0] + 0.012, p1[1], -0.68], [p1[0] + 0.012, p1[1], 0.68]], new THREE.MeshStandardMaterial({ map: tex(bc, { wrap: false }), roughness: 0.3, side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: tex(bc, { wrap: false }), emissiveIntensity: 0.6 }));
    // UV : texte lisible de face
    const uv = ban.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) { const z = ban.geometry.attributes.position.getZ(i), y = ban.geometry.attributes.position.getY(i); uv.setXY(i, (0.72 - z) / 1.44, (y - p0[1]) / (p1[1] - p0[1])); }
    car.add(ban);
  }
  // Plafonnier allumé (vu de l’extérieur à travers les vitres)
  if (o.interiorLight) {
    const l = new THREE.PointLight("#ffd9a0", o.interiorLight, 3, 2);
    l.position.set(-0.3, 1.5, 0);
    car.add(l);
  }
  return car;
}

// ——— La Clio grise de Max (citadine cinq portes)
const CLIO_PLAN = (() => {
  const wr = 0.31, aF = 1.29, aR = -1.29, ra = 0.38, sill = 0.24;
  const archF = arc(aF, wr, ra, Math.PI + 0.25, -0.25, 18), archR = arc(aR, wr, ra, Math.PI + 0.25, -0.25, 18);
  const body = [
    [1.98, sill], ...bez([1.98, sill], [2.06, 0.4], [2.04, 0.62], null, 6), ...bez([2.04, 0.62], [2.0, 0.78], [1.75, 0.82], null, 6),
    ...bez([1.75, 0.82], [1.3, 0.9], [0.82, 0.96], null, 5),
    [-0.5, 0.99], [-1.55, 1.02], ...bez([-1.55, 1.02], [-1.9, 1.04], [-1.98, 0.9], null, 6), ...bez([-1.98, 0.9], [-2.04, 0.6], [-1.98, 0.3], null, 5), [-1.95, sill],
    ...archR.map(([x, y]) => [x, Math.max(y, sill)]).filter(([x]) => x > -1.93 && x < -0.5),
    ...archF.map(([x, y]) => [x, Math.max(y, sill)]).filter(([x]) => x > 0.5 && x < 1.96),
  ];
  return {
    name: "clio", width: 1.73, bevel: 0.12, stripes: false, color: "#8e9296", metallic: 0.6,
    body,
    roof: [[0.0, 1.42], ...bez([0.0, 1.42], [-0.7, 1.47], [-1.45, 1.38], null, 6), [-1.52, 1.34], [-0.05, 1.37]],
    beltY: 0.98, roofY: 1.38, sillY: 0.28, floorY: 0.32, cabinBase: 0.77, cabinTop: 0.66,
    pillars: [[[0.85, 0.96], [-0.02, 1.38], 0.08, "paint"], [[-0.45, 0.99], [-0.5, 1.4], 0.09], [[-1.62, 1.02], [-1.46, 1.36], 0.24, "paint"]],
    sideWindows: [[[0.78, 0.99], [-0.02, 1.36], [-0.4, 1.36], [-0.4, 0.99]], [[-0.55, 1.0], [-0.58, 1.38], [-1.2, 1.36], [-1.5, 1.04]]],
    windshield: [[0.86, 0.97], [0.0, 1.38]], rearWindow: [[-1.72, 1.04], [-1.5, 1.36]],
    dashX: 0.62, seatX: -0.15, handles: [-0.1, -1.05], seams: [0.8, -0.47, -1.5],
    axleF: aF, axleR: aR, wheel: { r: wr, width: 0.2, rim: 0.2, spokes: 4, rimColor: "#8a8d90", caliper: "#333", rimMetal: 0.6 },
  };
})();

export function clio(o = {}) {
  const car = buildCar(CLIO_PLAN, o);
  const black = M.plastic("#0b0b0c", 0.5);
  const lightsOn = o.lights ?? "off";
  for (const sgn of [1, -1]) {
    const hl = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.1, 0.36, 3, 0.04), lightsOn === "on" ? M.glow("#fff3d6", 40) : new THREE.MeshPhysicalMaterial({ color: "#c9d0d6", roughness: 0.05, metalness: 0.3, clearcoat: 1 }));
    hl.position.set(1.92, 0.72, sgn * 0.58); hl.rotation.z = -0.5;
    car.add(hl);
    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.18, 0.28, 3, 0.04), o.brake ? M.glow("#ff2010", 24) : lightsOn === "on" ? M.glow("#ff2010", 6) : new THREE.MeshPhysicalMaterial({ color: "#6a0808", roughness: 0.1, clearcoat: 1 }));
    tl.position.set(-1.96, 0.86, sgn * 0.66);
    car.add(tl);
  }
  const gr = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.2, 0.9, 2, 0.02), black);
  gr.position.set(2.03, 0.45, 0);
  car.add(gr);
  for (const sgn of [1, -1]) {
    const bp = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.06, 0.06, 2, 0.02), black);
    bp.position.set(0, 0.36, sgn * 0.865);
    car.add(bp);
  }
  // Plaque volontairement illisible (sale, vue de biais) : rectangle blanc et bandes.
  if (o.plate !== false) {
    const pt = plateCanvas(o.plate ?? "··-···-··", { dirt: 0.6, seed: 9 });
    const pm = new THREE.MeshStandardMaterial({ map: tex(pt, { wrap: false }), roughness: 0.5 });
    const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.11), pm);
    pf.position.set(2.065, 0.5, 0); pf.rotation.y = Math.PI / 2;
    car.add(pf);
    const pb = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.11), pm);
    pb.position.set(-2.03, 0.55, 0); pb.rotation.y = -Math.PI / 2;
    car.add(pb);
  }
  return car;
}

// Nœud géant (cadeau) posé sur le capot/le toit : deux boucles et deux pans en satin.
export function bow({ color = "#c4121a", size = 1 } = {}) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, sheen: 1, sheenColor: new THREE.Color("#ff8080"), sheenRoughness: 0.4, clearcoat: 0.4 });
  for (const s of [1, -1]) {
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.25 * s, 0.32, 0.05), new THREE.Vector3(0.55 * s, 0.25, 0), new THREE.Vector3(0.5 * s, 0.02, -0.05), new THREE.Vector3(0, 0, 0)], true);
    const loop = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.09, 12, true), mat);
    loop.scale.set(1, 1, 2.2);
    g.add(loop);
    const tail = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.2 * s, -0.15, 0.1), new THREE.Vector3(0.35 * s, -0.4, 0.15)]);
    const t = new THREE.Mesh(new THREE.TubeGeometry(tail, 32, 0.07, 10, false), mat);
    t.scale.set(1, 1, 2);
    g.add(t);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), mat);
  knot.scale.set(1, 0.9, 1.4);
  g.add(knot);
  g.scale.setScalar(size);
  return g;
}
