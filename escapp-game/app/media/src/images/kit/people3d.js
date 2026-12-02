// Silhouettes humaines en volume (three.js) pour les plans où une personne est loin, de dos, floue,
// en contre-jour ou coupée par le cadre (décision de l’audit : jamais de visage net).
// Mannequin articulé en capsules, vêtements par couleur et matière, cheveux simplifiés.
// Les tenues reprennent les fiches de kit/cast.js (mêmes couleurs dans tous les médias).
import { THREE, M } from "./gl3d.js";

// Tenues de référence (bible §2.8 et kit/cast.js).
export const LOOKS = {
  max: { skin: "#e0b08c", hair: "#3a2618", hairStyle: "messy", top: "#f4f4f2", pants: "#22283a", shoes: "#1a1412", height: 1.8 },
  maxTshirt: { skin: "#e0b08c", hair: "#3a2618", hairStyle: "messy", top: "#efefec", short: true, pants: "#22283a", shoes: "#1a1412", height: 1.8 },
  gaetan: { skin: "#ecc3a3", hair: "#b0602e", hairStyle: "short", top: "#9cb59a", vest: "#c9b48d", pants: "#a68a64", shoes: "#5a3a22", glasses: "#6b4423", height: 1.76 },
  pdg: { skin: "#dca080", hair: "#b9b6b0", hairStyle: "short", top: "#1d2a4a", shirt: "#ffffff", pants: "#1d2a4a", shoes: "#111", height: 1.78, belly: 1.12 },
  mc: { skin: "#ecc4a8", hair: "#d8d2c4", hairStyle: "bob", top: "#1a1a22", dress: "#1a1a22", shoes: "#111", pearls: true, female: true, height: 1.66 },
  enzo: { skin: "#d49c72", hair: "#121014", hairStyle: "slick", top: "#8e3fd6", stripe: "#ffd21f", pants: "#8e3fd6", shoes: "#f4f4f4", height: 1.77 },
  dede: { skin: "#dcae8c", hair: "#8d8a86", hairStyle: "cap", cap: "#2e2a26", top: "#4e4032", pants: "#34343a", shoes: "#1a1a1a", height: 1.72, belly: 1.1 },
  luca: { skin: "#d9a47e", hair: "#151215", hairStyle: "short", top: "#fbfbf5", apron: "#1d1d1f", pants: "#1a1a1a", shoes: "#111", height: 1.78 },
  morel: { skin: "#e0ac88", hair: "#8e8e8e", hairStyle: "buzz", top: "#2b5fb8", pants: "#2b2f3a", shoes: "#222", height: 1.8, belly: 1.06 },
  mamie: { skin: "#efcab2", hair: "#efefef", hairStyle: "curly", top: "#8e6cc2", pants: "#4a3a5a", shoes: "#3a2a2a", female: true, height: 1.55, glasses: "#9a7a5a" },
  julie: { skin: "#eec3a2", hair: "#b98545", hairStyle: "long", top: "#f6f2ea", dress: "#f6f2ea", shoes: "#e8e0d0", female: true, height: 1.66 },
  invite: { skin: "#d8a888", hair: "#2a2020", hairStyle: "short", top: "#30343c", pants: "#2a2c33", shoes: "#111", height: 1.76 },
  invitee: { skin: "#e8bfa0", hair: "#5a3a26", hairStyle: "long", top: "#8a2a4a", dress: "#8a2a4a", shoes: "#111", female: true, height: 1.65 },
};

const cache = new Map();
const mat = (color, rough = 0.85, o = {}) => {
  const k = color + rough + JSON.stringify(o);
  if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...o }));
  return cache.get(k);
};
const cap = (r, len, m, seg = 12) => { const g = new THREE.CapsuleGeometry(r, Math.max(0.001, len), 6, seg); g.translate(0, -len / 2 - r * 0.2, 0); return new THREE.Mesh(g, m); };

// Pose : angles en radians. Bras : [lever vers l’avant, écarter, plier le coude] ; jambes : [avant, écart, genou].
// pose = { armL, armR, legL, legR, head: [tourner, pencher], lean, twist }
export function figure(look = "invite", pose = {}) {
  const L = typeof look === "string" ? LOOKS[look] : look;
  const s = L.height / 1.8, g = new THREE.Group(), root = new THREE.Group();
  g.add(root);
  const skin = mat(L.skin, 0.6, { sheen: 0 });
  const top = mat(L.top, 0.9), pants = mat(L.pants ?? L.top, 0.85), shoes = mat(L.shoes ?? "#111", 0.5);
  const fem = !!L.female, belly = L.belly ?? 1;
  // Bassin et tronc
  const hips = new THREE.Group();
  hips.position.y = 0.98 * s;
  hips.rotation.x = pose.lean ?? 0;
  hips.rotation.y = pose.twist ?? 0;
  root.add(hips);
  const torsoProf = [[0.0, 0], [0.17, 0.0], [0.19 * (fem ? 1.08 : 1), 0.08], [0.16 * belly, 0.25], [0.18 * belly, 0.38], [0.21 * (fem ? 0.92 : 1), 0.52], [0.2, 0.58], [0.08, 0.64], [0.0, 0.645]].map(([r, y]) => new THREE.Vector2(r * s, y * s));
  const torsoG = new THREE.LatheGeometry(torsoProf, 28);
  torsoG.scale(1, 1, 0.62);
  const torso = new THREE.Mesh(torsoG, L.vest ? mat(L.vest, 0.9) : top);
  torso.position.y = -0.04 * s;
  hips.add(torso);
  if (L.vest) { const sh = new THREE.Mesh(new THREE.LatheGeometry(torsoProf.map((v) => new THREE.Vector2(v.x * 0.98, v.y)), 28), top); sh.geometry.scale(1, 1, 0.64); sh.position.y = -0.045 * s; hips.add(sh); }
  if (L.stripe) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.02 * s, 0.6 * s, 0.01), mat(L.stripe, 0.7)); st.position.set(0.0, 0.27 * s, 0.13 * s); hips.add(st); }
  if (L.apron) { const ap = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.24 * s, 0.75 * s, 24, 1, true, -1.2, 2.4), mat(L.apron, 0.8, { side: THREE.DoubleSide })); ap.scale.z = 0.7; ap.position.set(0, -0.12 * s, 0.03); hips.add(ap); }
  // Jupe ou robe
  if (L.dress) { const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.19 * s, 0.27 * s, 0.62 * s, 28, 1, true), mat(L.dress, 0.8, { side: THREE.DoubleSide })); sk.scale.z = 0.75; sk.position.y = -0.3 * s; hips.add(sk); }
  // Vêtements : épaules arrondies, col, cravate, ceinture, boutons (pour que le corps ne se lise pas comme un mannequin lisse)
  if (!L.dress) {
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.178 * s, 0.178 * s, 0.035 * s, 28), mat(L.belt ?? "#2a1d14", 0.5)); belt.scale.z = 0.66; belt.position.y = 0.0; hips.add(belt);
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.035 * s, 0.03 * s, 0.01 * s), mat("#b9a56a", 0.3, { metalness: 0.6 })); bk.position.set(0, 0.0, 0.118 * s); hips.add(bk);
  }
  const collarC = L.shirt ?? (L.top && L.top.toLowerCase() !== "#000000" && !L.short && !L.dress && !L.apron && L.hairStyle !== "cap" ? L.top : null);
  if (collarC && !L.dress) {
    const col = new THREE.Mesh(new THREE.TorusGeometry(0.075 * s, 0.017 * s, 8, 24), mat(L.shirt ?? L.top, 0.8)); col.rotation.x = Math.PI / 2 - 0.22; col.scale.set(1, 0.8, 1); col.position.set(0, 0.58 * s, 0.012 * s); hips.add(col);
    if (L.shirt) { const v = new THREE.Mesh(new THREE.ConeGeometry(0.055 * s, 0.2 * s, 3), mat(L.shirt, 0.8)); v.rotation.set(Math.PI, 0, 0); v.scale.set(1, 1, 0.25); v.position.set(0, 0.5 * s, 0.123 * s); hips.add(v); }
    const hex = (c) => new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 }).l;
    if (L.tie !== false && !L.female && !L.apron && !L.vest && !L.stripe) { const tc = L.tie ?? (hex(L.top) > 0.8 ? "#a81622" : null); if (tc) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.035 * s, 0.3 * s, 0.01 * s), mat(tc, 0.5)); t.position.set(0, 0.4 * s, 0.128 * s); hips.add(t); const kn = new THREE.Mesh(new THREE.SphereGeometry(0.02 * s, 10, 8), mat(tc, 0.5)); kn.position.set(0, 0.55 * s, 0.123 * s); hips.add(kn); } }
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.006 * s, 6, 4), mat("#d9d6cc", 0.4)); b.position.set(0, (0.34 - i * 0.07) * s, 0.136 * s); hips.add(b); }
  }
  // Cou et tête
  const neck = new THREE.Group();
  neck.position.y = 0.55 * s;
  hips.add(neck);
  { const nk = cap(0.055 * s, 0.06 * s, skin); nk.position.y = 0.09 * s; neck.add(nk); }
  const head = new THREE.Group();
  head.position.y = 0.03 * s;
  head.rotation.y = pose.head?.[0] ?? 0;
  head.rotation.x = pose.head?.[1] ?? 0;
  neck.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.105 * s, 32, 24), skin);
  skull.scale.set(0.9, 1.15, 1.0);
  skull.position.y = 0.12 * s;
  head.add(skull);
  for (const sx of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.025 * s, 12, 8), skin); ear.scale.set(0.5, 1, 0.8); ear.position.set(sx * 0.095 * s, 0.12 * s, 0); head.add(ear); }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022 * s, 12, 8), skin); nose.position.set(0, 0.1 * s, 0.1 * s); head.add(nose);
  hair(head, L, s);
  if (L.glasses) { for (const sx of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.026 * s, 0.004 * s, 6, 20), mat(L.glasses, 0.4)); r.position.set(sx * 0.04 * s, 0.135 * s, 0.098 * s); head.add(r); } }
  if (L.pearls) { const pr = new THREE.Mesh(new THREE.TorusGeometry(0.07 * s, 0.009 * s, 8, 40), mat("#f4efe6", 0.25)); pr.rotation.x = Math.PI / 2 + 0.3; pr.position.y = 0.0; neck.add(pr); }
  // Bras
  const arm = (side, a = [0.05, 0.08, 0.1]) => {
    const sh = new THREE.Group();
    sh.position.set(side * 0.2 * s * (fem ? 0.9 : 1), 0.53 * s, 0);
    sh.rotation.order = "ZXY";
    sh.rotation.x = -(a[0] ?? 0);
    sh.rotation.z = side * (a[1] ?? 0.08);
    hips.add(sh);
    { const dl = new THREE.Mesh(new THREE.SphereGeometry(0.066 * s, 14, 10), top); dl.position.y = 0.01 * s; sh.add(dl); }
    sh.add(cap(0.058 * s, 0.24 * s, top));
    const el = new THREE.Group();
    el.position.y = -0.3 * s;
    el.rotation.x = -(a[2] ?? 0.1);
    sh.add(el);
    el.add(cap(0.044 * s, 0.22 * s, L.short ? skin : top));
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045 * s, 14, 10), skin);
    hand.scale.set(0.7, 1.3, 0.9);
    hand.position.y = -0.3 * s;
    el.add(hand);
    const th = new THREE.Mesh(new THREE.SphereGeometry(0.02 * s, 8, 6), skin); th.scale.set(0.6, 1.4, 0.8); th.position.set(side * -0.03 * s, -0.27 * s, 0.025 * s); el.add(th);
    if (!L.short) { const cf = new THREE.Mesh(new THREE.TorusGeometry(0.043 * s, 0.008 * s, 6, 16), mat(L.shirt ?? L.top, 0.7)); cf.rotation.x = Math.PI / 2; cf.position.y = -0.24 * s; el.add(cf); }
    return { sh, el, hand };
  };
  const leg = (side, a = [0, 0.04, 0]) => {
    const hp = new THREE.Group();
    hp.position.set(side * 0.095 * s, 0, 0);
    hp.rotation.x = -(a[0] ?? 0);
    hp.rotation.z = side * (a[1] ?? 0.03);
    hips.add(hp);
    hp.add(cap(0.088 * s, 0.36 * s, L.dress ? skin : pants));
    const kn = new THREE.Group();
    kn.position.y = -0.45 * s;
    kn.rotation.x = a[2] ?? 0;
    hp.add(kn);
    kn.add(cap(0.068 * s, 0.38 * s, L.dress ? skin : pants));
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.1 * s, 16, 10), shoes); shoe.scale.set(0.55, 0.42, 1.35);
    shoe.position.set(0, -0.485 * s, 0.07 * s);
    kn.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.1 * s, 0.014 * s, 0.26 * s), mat("#0c0c0c", 0.9)); sole.position.set(0, -0.525 * s, 0.07 * s); kn.add(sole);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.073 * s, 0.077 * s, 0.03 * s, 14), L.dress ? skin : pants); cuff.position.y = -0.4 * s; kn.add(cuff);
    return { hp, kn };
  };
  const parts = { root, hips, head, neck, armL: arm(1, pose.armL), armR: arm(-1, pose.armR), legL: leg(1, pose.legL), legR: leg(-1, pose.legR) };
  g.userData.parts = parts;
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

function hair(head, L, s) {
  const hm = mat(L.hair, 0.75, { sheen: 0 });
  const add = (geo, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, hm); m.position.set(x * s, y * s, z * s); m.scale.set(sx, sy, sz); head.add(m); return m; };
  const st = L.hairStyle;
  if (st === "cap") {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(L.cap ?? "#333", 0.9));
    c.position.y = 0.15 * s; c.scale.set(0.95, 0.75, 1.05); head.add(c);
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * s, 0.09 * s, 0.01 * s, 20, 1, false, -Math.PI / 2, Math.PI), mat(L.cap ?? "#333", 0.9));
    v.position.set(0, 0.155 * s, 0.07 * s); head.add(v);
    add(new THREE.SphereGeometry(0.1, 16, 10), 0, 0.12, -0.02, 0.95, 0.9, 0.95);
    return;
  }
  if (st === "bob") {
    // Carré : cloche de cheveux (révolution), ouverte sur le visage, pointes légèrement rentrées
    const prof = [[0.0, 0.245], [0.07, 0.24], [0.11, 0.205], [0.128, 0.15], [0.133, 0.09], [0.13, 0.03], [0.118, -0.005], [0.105, 0.0]].map(([r, y]) => new THREE.Vector2(r, y));
    const g = new THREE.LatheGeometry(prof, 40, Math.PI * 0.62, Math.PI * 1.76);
    const m = add(g, 0, 0, -0.008, 1.0, 1.0, 1.05);
    m.material = new THREE.MeshStandardMaterial({ color: L.hair, roughness: 0.6, side: THREE.DoubleSide });
    return;
  }
  if (st === "long") { add(new THREE.SphereGeometry(0.118, 24, 16), 0, 0.14, -0.01); add(new THREE.CapsuleGeometry(0.1, 0.22, 6, 16), 0, -0.04, -0.05, 1.05, 1, 0.6); return; }
  if (st === "curly") { const r = (i) => Math.sin(i * 12.9898) * 0.5 + 0.5; for (let i = 0; i < 26; i++) { const a = r(i) * Math.PI * 2, b = r(i + 40) * 1.2; add(new THREE.SphereGeometry(0.04, 10, 8), Math.cos(a) * Math.sin(b + 0.3) * 0.095, 0.16 + Math.cos(b + 0.3) * 0.08, Math.sin(a) * Math.sin(b + 0.3) * 0.095 - 0.01); } return; }
  if (st === "slick") { add(new THREE.SphereGeometry(0.112, 24, 16), 0, 0.14, -0.012, 0.95, 1.05, 1.02); return; }
  if (st === "buzz") { add(new THREE.SphereGeometry(0.108, 24, 16), 0, 0.135, -0.008, 0.92, 1.1, 1.0); return; }
  if (st === "short" || st === "messy" || st === "slick") add(new THREE.SphereGeometry(0.108, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.32), 0, 0.17, 0.03, 0.96, 0.95, 1.0);   // frange
  // court, en bataille
  const h = add(new THREE.SphereGeometry(0.113, 24, 16), 0, 0.15, -0.012, 0.95, 1.08, 1.04);
  if (st === "messy") for (let i = 0; i < 9; i++) add(new THREE.SphereGeometry(0.03, 8, 6), Math.sin(i * 2.4) * 0.06, 0.25 + Math.cos(i * 1.7) * 0.01, Math.cos(i * 2.4) * 0.06 - 0.01);
  return h;
}
