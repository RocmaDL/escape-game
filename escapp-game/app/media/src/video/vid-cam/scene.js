/* vid-cam — DingDong Cam de Gérard, sur le pilier de son portillon (14 allée des Magnolias),
 * qui filme l’allée en pente du n° 15, de l’autre côté d’une ruelle de 3,4 m.
 *
 * Vraie scène 3D (champs de distance, lancer de rayons dans un shader) vue par un objectif fish-eye,
 * éclairée comme la nuit vue par une sonnette : projecteur infrarouge de la caméra (fort de près,
 * chute en 1/r²), lampadaire au sodium (très lumineux en IR), applique de la porte, plafonnier du SUV.
 * Végétation et pelouse claires (la chlorophylle renvoie l’infrarouge), ciel noir, plaque rétroréfléchissante brûlée.
 * Puis la chaîne d’une caméra bon marché : optique molle, halo, exposition automatique, bruit de capteur,
 * accentuation à halos, incrustation date/heure. La compression et la corruption du fichier sont faites
 * par ffmpeg (build.mjs) : vrais macroblocs, vraie corruption H.264.
 *
 * Montage (meta.json) : 01:15 le SUV défonce le portail · 01:29:51 → 01:30:09 il est en haut de l’allée,
 * portière ouverte, personne au volant, puis il dévale l’allée · SIGNAL PERDU · 01:36:04 Max entre,
 * Marie-Christine sort en robe de chambre, prend la batte dans le coffre, BONK · 01:37:02 elle appelle la police.
 * Aucune image entre 1:30:10 et 1:36:04 (rien qui date l’arrivée de Max, bible §10.1). Aucun visage. */
(function () {
  const W = 960, H = 960;
  const R = window.RIG;
  const { clamp, lerp, smooth } = R;
  let TL = null;

  // ——————————————————————————————————————————————————————————— géométrie partagée JS/GLSL
  const rise = (z) => { const s = clamp((z - 5.5) / 11.5); return 0.12 + 1.75 * (0.65 * s + 0.35 * s * s * (3 - 2 * s)); };
  const groundAt = (x, z) => (z > 4.9 ? rise(z) : z > 3.7 && z < 4.6 ? 0.12 : 0.0);
  const CAM = [0.0, 1.3, -0.05];

  // ——————————————————————————————————————————————————————————— shader de scène
  const FS_SCENE = `#version 300 es
precision highp float;
${GLSL.common}
out vec4 O;
uniform vec2 uRes;
uniform vec3 uCam; uniform mat3 uCamR; uniform float uF;
uniform float uSeed, uT, uDebug;
uniform float uIR, uLamp, uPorch, uWin, uHall, uDoor;
uniform vec3 uSuvP; uniform mat3 uSuvM; uniform float uSuvDoor, uSuvHatch, uSuvDome, uSuvTail, uSuvHead, uSuvBrake, uSuvTrunk;
uniform vec4 uGateL, uGateR; uniform float uGnome;
uniform vec3 uMx[16]; uniform float uMxOn;
uniform vec3 uMc[16]; uniform float uMcOn; uniform vec3 uBatA, uBatB; uniform float uBatOn; uniform float uPhone;
uniform vec3 uCat[7]; uniform float uCatOn, uCatEye;
uniform sampler2D uTex;   // autocollant (moitié haute) + plaque (moitié basse)

const vec3 LAMP = vec3(-4.35, 5.05, 4.05);
const vec3 PORCH = vec3(-1.05, 4.25, 19.78);

float gFP = 0.001; // empreinte d’un pixel au point touché (m)
float fn2(vec2 p, float f) { return mix(0.5, vnoise2(p * f), clamp(1.6 - gFP * f * 3.2, 0.0, 1.0)); }
float fn3(vec3 p, float f) { return mix(0.5, vnoise(p * f), clamp(1.6 - gFP * f * 3.2, 0.0, 1.0)); }
float ff2(vec2 p, float f, int o) { float s = 0.0, a = 0.5, w = 0.0; for (int i = 0; i < 5; i++) { if (i >= o) break; s += a * fn2(p + float(i) * 7.3, f); w += a; f *= 2.03; a *= 0.5; } return s / w; }
float ff3(vec3 p, float f, int o) { float s = 0.0, a = 0.5, w = 0.0; for (int i = 0; i < 5; i++) { if (i >= o) break; s += a * fn3(p + float(i) * 7.3, f); w += a; f *= 2.03; a *= 0.5; } return s / w; }
float lineAA(float x, float w, float f) { float k = clamp(1.6 - gFP * f * 3.2, 0.0, 1.0); return mix(w * 2.0, smoothstep(w, 0.0, abs(fract(x) - 0.5) - (0.5 - w)), k); }
float rise(float z) { float s = clamp((z - 5.5) / 11.5, 0.0, 1.0); return 0.12 + 1.75 * (0.65 * s + 0.35 * s * s * (3.0 - 2.0 * s)); }

// —— matériaux (albédo infrarouge) : 1 asphalte, 2 béton, 3 pavés, 4 pelouse, 5 paillage, 6 mur blanc, 7 pilier,
// 8 grille dorée, 9 haie, 10 hortensias, 11 crépi, 12 vitre, 13 menuiserie, 14 porte, 15 tuiles, 16 arbres,
// 17 marbre, 18 métal sombre, 19 peinture SUV, 20 bande violette, 21 vitre SUV, 22 pneu, 23 jante, 24 plastique noir,
// 25 feux arrière, 26 plaque, 27 phares, 28 coffre (intérieur), 29 peau, 30 t-shirt blanc, 31 jean, 32 cheveux bruns,
// 33 robe de chambre, 34 cheveux gris, 35 batte, 36 pelage, 37 yeux de chat, 38 tête de lampadaire, 39 applique,
// 40 intérieur éclairé, 41 téléphone, 42 garage, 43 chaussons

// ——————————————————————————————————————— portail : un vantail (repère local : charnière à l’origine, s’étend sur x)
float leaf(vec3 q, float side) {
  q.x *= side;
  float d = sdBox(q - vec3(0.9, 0.86, 0.0), vec3(0.9, 0.02, 0.025));          // traverse haute
  d = min(d, sdBox(q - vec3(0.9, 0.3, 0.0), vec3(0.9, 0.025, 0.025)));        // traverse basse
  d = min(d, sdBox(q - vec3(0.9, 0.62, 0.0), vec3(0.9, 0.012, 0.02)));
  vec3 r = q; r.x = mod(q.x, 0.13) - 0.065;
  float bars = max(sdCylY(r - vec3(0.0, 0.66, 0.0), 0.014, 0.42), abs(q.x - 0.9) - 0.9);
  float tips = max(sdCone2(r, vec3(0.0, 1.08, 0.0), vec3(0.0, 1.19, 0.0), 0.028, 0.004), abs(q.x - 0.9) - 0.9);
  d = min(d, min(bars, tips));
  d = min(d, sdCylY(q - vec3(0.02, 0.66, 0.0), 0.03, 0.5));                    // montant côté charnière
  return d;
}
float gateLeaf(vec3 p, vec3 hinge, vec4 g, float side) {
  // g.x : rotation autour de la charnière (ouverture vers l’intérieur), g.y : basculement (chute), g.zw : glissement
  vec3 q = p - hinge - vec3(g.z, 0.0, g.w);
  q.xz = rot(-g.x * side) * q.xz;
  q.yz = rot(g.y) * q.yz;
  q.y -= 0.0;
  return leaf(q - vec3(0.0, 0.0, 0.0), side);
}

// ——————————————————————————————————————— nain de jardin en marbre
float gnome(vec3 q) {
  float d = sdCone2(q, vec3(0.0, 0.0, 0.0), vec3(0.0, 0.26, 0.0), 0.12, 0.07);
  d = smin(d, sdSph(q - vec3(0.0, 0.33, 0.02), 0.075), 0.03);
  d = min(d, sdCone2(q, vec3(0.0, 0.37, 0.0), vec3(0.0, 0.52, -0.03), 0.07, 0.005));
  d = smin(d, sdEll(q - vec3(0.0, 0.25, 0.06), vec3(0.06, 0.08, 0.05)), 0.02); // barbe
  return d;
}

// ——————————————————————————————————————— le SUV (repère local : sol au centre, z vers l’avant)
const vec3 HINGE = vec3(0.0, 1.66, -1.98);
const vec3 NREAR = vec3(0.0, 0.44, -0.898);  // normale de la face arrière (lunette + hayon), ~64° sur l’horizontale
vec2 suv(vec3 q) {
  // caisse basse
  float body = sdRBox(q - vec3(0.0, 0.70, 0.02), vec3(0.99, 0.35, 2.44), 0.17);
  vec3 wq = vec3(abs(q.x) - 0.9, q.y - 0.42, abs(q.z) - 1.47);
  float arch = sdCylX(wq, 0.47, 0.22);
  body = max(body, -arch);
  // pavillon : effilé vers le haut
  float wy = 0.86 - 0.14 * clamp((q.y - 1.05) / 0.6, 0.0, 1.0);
  vec3 c = vec3(q.x * 0.86 / wy, q.y - 1.33, q.z + 0.28);
  float cab = sdRBox(c, vec3(0.86, 0.3, 1.62), 0.1) * 0.9;
  cab = max(cab, dot(q - vec3(0.0, 1.08, 1.25), normalize(vec3(0.0, 0.62, 0.78))));  // pare-brise
  float car = smin(body, cab, 0.07);
  // face arrière plane (lunette + hayon)
  car = max(car, dot(q - HINGE, NREAR));
  // ouverture du coffre
  if (uSuvHatch > 0.02) {
    vec3 tq = q - vec3(0.0, 1.12, -2.05);
    float cav = sdBox(tq, vec3(0.78, 0.34, 0.42));
    car = max(car, -cav);
  }
  // portière conducteur ouverte : ouverture dans la caisse
  if (uSuvDoor > 0.02) car = max(car, -sdBox(q - vec3(-1.0, 0.95, -0.05), vec3(0.12, 0.52, 0.56)));
  vec2 r = vec2(car, 19.0);
  // hayon (pivote autour de la charnière du pavillon)
  vec3 hq = q - HINGE;
  hq.yz = rot(-uSuvHatch) * hq.yz;
  // repère du hayon : u le long de la pente, w la normale
  vec3 U_ = normalize(vec3(0.0, -0.898, -0.44));
  float hu = dot(hq, U_), hw = dot(hq, NREAR);
  float wHatch = 0.84 - 0.1 * clamp(1.0 - hu / 1.0, 0.0, 1.0);
  float hatch = max(max(abs(hq.x) - wHatch, abs(hu - 0.5) - 0.5), abs(hw + 0.025) - 0.03);
  r = U(r, vec2(hatch, 19.5));
  // roues
  vec3 wp = vec3(abs(q.x) - 0.88, q.y - 0.4, abs(q.z) - 1.47);
  float tire = sdCylX(wp, 0.37, 0.13) - 0.03;
  r = U(r, vec2(tire, 22.0));
  // rétroviseurs, becquet
  r = U(r, vec2(sdRBox(vec3(abs(q.x) - 1.07, q.y - 1.12, q.z - 0.9), vec3(0.09, 0.06, 0.04), 0.02), 24.0));
  // portière ouverte
  if (uSuvDoor > 0.02) {
    vec3 dq = q - vec3(-0.99, 0.0, 0.55);
    dq.xz = rot(uSuvDoor) * dq.xz;
    float door = sdRBox(dq - vec3(-0.03, 0.72, -0.58), vec3(0.03, 0.34, 0.56), 0.02);
    float frame = sdBox(dq - vec3(-0.0, 1.3, -0.62), vec3(0.02, 0.24, 0.5));
    frame = max(frame, -sdBox(dq - vec3(-0.0, 1.3, -0.62), vec3(0.04, 0.2, 0.44)));
    r = U(r, vec2(min(door, frame), 19.0));
  }
  // banquette et appuie-têtes (visibles par la lunette quand le plafonnier est allumé)
  float seat = sdRBox(q - vec3(0.0, 0.95, -1.0), vec3(0.75, 0.32, 0.2), 0.08);
  seat = min(seat, sdRBox(vec3(abs(q.x) - 0.42, q.y - 1.38, q.z + 0.95), vec3(0.13, 0.12, 0.06), 0.05));
  seat = min(seat, sdRBox(vec3(abs(q.x) - 0.42, q.y - 1.38, q.z - 0.15), vec3(0.13, 0.13, 0.06), 0.05));
  r = U(r, vec2(seat, 24.5));
  return r;
}

// ——————————————————————————————————————— personnes (capsules sur 16 articulations)
vec2 person(vec3 p, vec3 J[16], float kind) {
  // kind 0 : Max (t-shirt blanc, jean) ; 1 : Marie-Christine (robe de chambre, chignon gris)
  float d = 1e9; float m = 29.0;
  float hd = sdSph(p - J[0], 0.105);
  float hair = kind < 0.5 ? sdSph(p - J[0] - vec3(0.0, 0.035, -0.01), 0.1) : sdSph(p - J[0] - vec3(0.0, 0.05, -0.08), 0.075);
  float neck = sdCap(p, J[1], J[0], 0.05);
  float torso = sdCone2(p, J[2], J[3], 0.165, 0.15);
  float shoulders = sdCap(p, J[4], J[7], 0.075);
  float upL = sdCone2(p, J[4], J[5], 0.058, 0.047), upR = sdCone2(p, J[7], J[8], 0.058, 0.047);
  float loL = sdCone2(p, J[5], J[6], 0.046, 0.038), loR = sdCone2(p, J[8], J[9], 0.046, 0.038);
  float hands = min(sdSph(p - J[6], 0.048), sdSph(p - J[9], 0.048));
  float thL = sdCone2(p, J[10], J[11], 0.085, 0.062), thR = sdCone2(p, J[13], J[14], 0.085, 0.062);
  float shL = sdCone2(p, J[11], J[12], 0.06, 0.045), shR = sdCone2(p, J[14], J[15], 0.06, 0.045);
  float feet = min(sdCap(p, J[12], J[12] + vec3(0.0, -0.04, 0.0) + normalize(cross(J[13] - J[10], vec3(0.0, 1.0, 0.0))) * -0.17, 0.045),
                   sdCap(p, J[15], J[15] + vec3(0.0, -0.04, 0.0) + normalize(cross(J[13] - J[10], vec3(0.0, 1.0, 0.0))) * -0.17, 0.045));
  float top = smin(smin(torso, shoulders, 0.06), min(upL, upR), 0.03);
  float legs = min(min(thL, thR), min(shL, shR));
  vec2 r = vec2(hd, 29.0);
  r = U(r, vec2(hair, kind < 0.5 ? 32.0 : 34.0));
  r = U(r, vec2(neck, 29.0));
  r = U(r, vec2(min(loL, loR), kind < 0.5 ? 29.0 : 33.0));
  r = U(r, vec2(hands, 29.0));
  if (kind < 0.5) {
    r = U(r, vec2(top, 30.0));
    r = U(r, vec2(smin(legs, sdCone2(p, J[3], (J[10] + J[13]) * 0.5, 0.15, 0.13), 0.05), 31.0));
    r = U(r, vec2(feet, 24.0));
  } else {
    // robe de chambre : un cône évasé du buste aux mollets
    vec3 knees = (J[11] + J[14]) * 0.5;
    vec3 hem = mix(knees, (J[12] + J[15]) * 0.5, 0.55);
    float robe = sdCone2(p, J[2] + vec3(0.0, 0.05, 0.0), hem, 0.17, 0.27);
    robe += 0.018 * sin(atan(p.x - J[3].x, p.z - J[3].z) * 9.0 + p.y * 3.0) * smoothstep(J[3].y + 0.2, hem.y, p.y);
    robe = smin(robe, top, 0.05);
    r = U(r, vec2(robe, 33.0));
    r = U(r, vec2(min(legs, feet), 43.0));
  }
  return r;
}

vec2 cat(vec3 p) {
  // uCat : 0 hanches, 1 épaules, 2 tête, 3 bout de la queue, 4-5 pattes avant (pieds), 6 pattes arrière (pieds, moyenne)
  float b = sdCone2(p, uCat[0], uCat[1], 0.105, 0.09);
  b = smin(b, sdSph(p - uCat[2], 0.075), 0.035);
  vec3 fw = normalize(uCat[2] - uCat[1]);
  vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0)));
  b = min(b, sdCone2(p, uCat[2] + vec3(0.0, 0.05, 0.0) + rt * 0.035, uCat[2] + vec3(0.0, 0.1, 0.0) + rt * 0.04, 0.022, 0.003));
  b = min(b, sdCone2(p, uCat[2] + vec3(0.0, 0.05, 0.0) - rt * 0.035, uCat[2] + vec3(0.0, 0.1, 0.0) - rt * 0.04, 0.022, 0.003));
  vec3 tm = mix(uCat[0], uCat[3], 0.5) + vec3(0.0, 0.1, 0.0);
  b = min(b, min(sdCone2(p, uCat[0], tm, 0.032, 0.026), sdCone2(p, tm, uCat[3], 0.026, 0.018)));
  b = smin(b, sdCap(p, uCat[1] + rt * 0.04, uCat[4], 0.03), 0.03);
  b = smin(b, sdCap(p, uCat[1] - rt * 0.04, uCat[5], 0.03), 0.03);
  b = smin(b, sdCap(p, uCat[0] + rt * 0.045, uCat[6] + rt * 0.03, 0.034), 0.03);
  b = smin(b, sdCap(p, uCat[0] - rt * 0.045, uCat[6] - rt * 0.03 + fw * 0.08, 0.034), 0.03);
  vec2 r = vec2(b, 36.0);
  float eyes = min(sdSph(p - (uCat[2] + fw * 0.055 + rt * 0.025 + vec3(0.0, 0.012, 0.0)), 0.012), sdSph(p - (uCat[2] + fw * 0.055 - rt * 0.025 + vec3(0.0, 0.012, 0.0)), 0.012));
  return U(r, vec2(eyes, 37.0));
}

// ——————————————————————————————————————— la scène
vec2 mapS(vec3 p, bool full, bool ground) {
  vec2 r = vec2(1e9, 0.0);
  if (ground) {
    // sol : ruelle (y = 0), trottoirs, terrain du n° 15 qui monte
    r = vec2(p.y, 1.0);
    r = U(r, vec2(sdBox(p - vec3(0.0, 0.06, -0.6), vec3(30.0, 0.06, 0.9)), 2.0));
    r = U(r, vec2(sdBox(p - vec3(0.0, 0.06, 4.15), vec3(30.0, 0.06, 0.45)), 2.0));
    float terr = max((p.y - rise(p.z)) * 0.88, 4.9 - p.z);
    r = U(r, vec2(terr, p.x > -1.55 && p.x < 1.95 ? 3.0 : (p.x < -1.55 ? 5.0 : 4.0)));
  }
  // mur bas, piliers, boules
  float wall = min(sdBox(p - vec3(-7.05, 0.42, 4.75), vec3(4.95, 0.3, 0.15)), sdBox(p - vec3(7.4, 0.42, 4.75), vec3(4.9, 0.3, 0.15)));
  wall = min(wall, min(sdBox(p - vec3(-7.05, 0.74, 4.75), vec3(5.0, 0.03, 0.19)), sdBox(p - vec3(7.4, 0.74, 4.75), vec3(4.95, 0.03, 0.19))));
  r = U(r, vec2(wall, 6.0));
  vec3 pq = vec3(abs(p.x - 0.2) - 2.05, p.y, p.z - 4.75);
  float pil = sdBox(pq - vec3(0.0, 0.95, 0.0), vec3(0.24, 0.83, 0.24));
  pil = min(pil, sdBox(pq - vec3(0.0, 1.83, 0.0), vec3(0.3, 0.05, 0.3)));
  r = U(r, vec2(pil, 7.0));
  r = U(r, vec2(sdSph(pq - vec3(0.0, 2.04, 0.0), 0.15), 17.0));
  // portail doré
  if (sdBox(p - vec3(0.2, 1.0, 6.0), vec3(3.2, 1.6, 2.6)) < r.x) {
    float g = min(gateLeaf(p, vec3(-1.6, 0.12, 4.75), uGateL, 1.0), gateLeaf(p, vec3(2.0, 0.12, 4.75), uGateR, -1.0));
    r = U(r, vec2(g, 8.0));
  }
  // haie à droite, derrière le mur
  float hedge = sdRBox(p - vec3(7.6, 0.9, 5.6), vec3(5.2, 0.8, 0.55), 0.25);
  // haie de thuyas en limite gauche et droite du terrain
  hedge = min(hedge, sdRBox(p - vec3(-7.6, 2.0 + 0.1 * p.z, 12.0), vec3(0.6, 1.8, 7.0), 0.4));
  hedge = min(hedge, sdRBox(p - vec3(8.4, 2.0 + 0.1 * p.z, 12.0), vec3(0.6, 1.8, 7.0), 0.4));
  if (hedge < r.x + 0.3) r = U(r, vec2((hedge + 0.14 * (fbm(p * 1.7, 2) - 0.5)) * 0.85, 9.0));
  // massif d’hortensias à gauche de l’allée
  float hb = sdBox(p - vec3(-3.9, 1.2, 8.5), vec3(2.6, 1.5, 3.8));
  if (hb < r.x) {
    float h = 1e9;
    for (int i = 0; i < 9; i++) {
      float fi = float(i);
      vec2 c = vec2(-2.05 - mod(fi, 3.0) * 1.2 - 0.25 * sin(fi * 2.1), 5.75 + floor(fi / 3.0) * 1.75 + 0.25 * cos(fi * 1.7));
      float rr = 0.62 + 0.12 * sin(fi * 3.3);
      h = smin(h, sdEll(p - vec3(c.x, rise(c.y) + rr * 0.55, c.y), vec3(rr, rr * 0.8, rr)), 0.25);
    }
    h += 0.2 * (fbm(p * 2.2, 2) - 0.5);
    r = U(r, vec2(h * 0.8, 10.0));
  }
  // maison du n° 15
  vec3 hq = p - vec3(0.0, 1.87, 20.0);
  if (sdBox(hq - vec3(0.0, 4.5, 5.0), vec3(7.6, 5.0, 5.6)) < r.x) {
    float fac = sdBox(hq - vec3(0.0, 3.15, 5.0), vec3(7.0, 3.15, 5.0));
    // fenêtres, porte et garage en retrait
    vec3 wq = hq; wq.x = abs(wq.x - 0.0);
    float holes = sdBox(vec3(abs(hq.x) - 2.7, hq.y - 1.75, hq.z), vec3(0.62, 0.75, 0.16));
    holes = min(holes, sdBox(vec3(abs(hq.x) - 5.0, hq.y - 4.55, hq.z), vec3(0.55, 0.7, 0.16)));
    holes = min(holes, sdBox(vec3(abs(hq.x) - 2.7, hq.y - 4.55, hq.z), vec3(0.62, 0.7, 0.16)));
    holes = min(holes, sdBox(vec3(hq.x, hq.y - 4.55, hq.z), vec3(0.5, 0.7, 0.16)));
    holes = min(holes, sdBox(vec3(hq.x + 5.0, hq.y - 1.75, hq.z), vec3(0.55, 0.75, 0.16)));
    float doorH = sdBox(vec3(hq.x, hq.y - 1.15, hq.z), vec3(0.6, 1.15, 0.2));
    float gar = sdBox(vec3(hq.x - 4.9, hq.y - 1.2, hq.z), vec3(1.4, 1.2, 0.12));
    fac = max(fac, -min(min(holes, doorH), gar));
    vec2 hr = vec2(fac, 11.0);
    hr = U(hr, vec2(sdBox(vec3(abs(hq.x) - 2.7, hq.y - 1.75, hq.z - 0.13), vec3(0.62, 0.75, 0.02)), 12.0));
    hr = U(hr, vec2(sdBox(vec3(abs(hq.x) - 5.0, hq.y - 4.55, hq.z - 0.13), vec3(0.55, 0.7, 0.02)), 12.0));
    hr = U(hr, vec2(sdBox(vec3(abs(hq.x) - 2.7, hq.y - 4.55, hq.z - 0.13), vec3(0.62, 0.7, 0.02)), 12.0));
    hr = U(hr, vec2(sdBox(vec3(hq.x, hq.y - 4.55, hq.z - 0.13), vec3(0.5, 0.7, 0.02)), 12.0));
    hr = U(hr, vec2(sdBox(vec3(hq.x + 5.0, hq.y - 1.75, hq.z - 0.13), vec3(0.55, 0.75, 0.02)), 12.0));
    hr = U(hr, vec2(sdBox(vec3(hq.x - 4.9, hq.y - 1.2, hq.z - 0.1), vec3(1.4, 1.2, 0.02)), 42.0));
    // porte d’entrée : pivote vers l’intérieur ; derrière, le hall
    vec3 dq = hq - vec3(-0.58, 0.0, 0.16);
    dq.xz = rot(-uDoor * 1.4) * dq.xz;
    hr = U(hr, vec2(sdBox(dq - vec3(0.58, 1.15, 0.0), vec3(0.57, 1.14, 0.03)), 14.0));
    hr = U(hr, vec2(sdBox(hq - vec3(0.0, 1.15, 0.9), vec3(0.7, 1.2, 0.02)), 40.0));
    // auvent, marches, toit à quatre pans
    hr = U(hr, vec2(sdBox(hq - vec3(0.0, 2.55, -0.45), vec3(1.1, 0.05, 0.5)), 13.0));
    hr = U(hr, vec2(sdBox(hq - vec3(0.0, -0.05, -0.55), vec3(1.0, 0.1, 0.5)), 2.0));
    vec3 rq = hq - vec3(0.0, 6.3, 5.0);
    float roof = max(dot(vec3(0.0, rq.y, abs(rq.z)), normalize(vec3(0.0, 1.0, 0.85))) - 3.3 * 0.76, dot(vec3(abs(rq.x), rq.y, 0.0), normalize(vec3(0.85, 1.0, 0.0))) - 5.0 * 0.76);
    roof = max(roof, -rq.y);
    hr = U(hr, vec2(roof, 15.0));
    // applique
    hr = U(hr, vec2(sdSph(p - PORCH, 0.1), 39.0));
    r = U(r, hr);
  }
  // arbres derrière la maison
  if (p.z > 26.0) {
    float tr = sdEll(p - vec3(-6.0, 9.0, 34.0), vec3(6.0, 6.0, 4.0));
    tr = min(tr, sdEll(p - vec3(5.5, 10.5, 36.0), vec3(6.5, 7.0, 4.0)));
    tr = min(tr, sdEll(p - vec3(0.0, 12.0, 40.0), vec3(9.0, 5.0, 4.0)));
    r = U(r, vec2(tr + 0.8 * (fbm(p * 0.6, 3) - 0.5), 16.0));
  }
  // lampadaire (la tête et la crosse ne font pas d’ombre à leur propre lumière)
  r = U(r, vec2(sdCylY(p - vec3(-4.9, 2.6, 4.3), 0.07, 2.55), 18.0));
  if (ground) {
    r = U(r, vec2(sdCap(p, vec3(-4.9, 5.1, 4.3), LAMP + vec3(0.0, 0.1, 0.0), 0.04), 18.0));
    r = U(r, vec2(sdEll(p - LAMP - vec3(0.0, 0.06, 0.0), vec3(0.28, 0.07, 0.16)), 38.0));
  }
  // nains en marbre
  r = U(r, vec2(gnome(p - vec3(2.25, rise(12.6), 12.6)), 17.0));
  r = U(r, vec2(gnome(p - vec3(-1.75, rise(14.5), 14.5)), 17.0));
  {
    vec3 gq = p - vec3(-1.25, rise(6.7) + 0.08, 6.7);
    if (uGnome > 0.5) { gq.xy = rot(1.45) * gq.xy; gq.xz = rot(0.6) * gq.xz; }
    else gq.y += 0.08;
    r = U(r, vec2(gnome(gq), 17.0));
  }
  if (!full) return r;
  // le SUV
  vec3 sq = transpose(uSuvM) * (p - uSuvP);
  if (length(sq - vec3(0.0, 0.9, 0.0)) - 3.0 < r.x) r = U(r, suv(sq));
  // batte
  if (uBatOn > 0.5) r = U(r, vec2(sdCone2(p, uBatA, uBatB, 0.022, 0.036), 35.0));
  // personnes
  if (uMxOn > 0.5 && length(p - uMx[3]) - 1.3 < r.x) r = U(r, person(p, uMx, 0.0));
  if (uMcOn > 0.5 && length(p - uMc[3]) - 1.3 < r.x) {
    r = U(r, person(p, uMc, 1.0));
    if (uPhone > 0.5) r = U(r, vec2(sdRBox(p - uMc[9] - vec3(0.0, 0.05, 0.0), vec3(0.02, 0.07, 0.035), 0.01), 41.0));
  }
  if (uCatOn > 0.5 && length(p - uCat[1]) - 0.8 < r.x) r = U(r, cat(p));
  return r;
}
vec2 map(vec3 p) { return mapS(p, true, true); }
float occ(vec3 p) { return mapS(p, true, false).x; }

vec3 nrm(vec3 p, float e) {
  vec2 k = vec2(1.0, -1.0);
  return normalize(k.xyy * map(p + k.xyy * e).x + k.yyx * map(p + k.yyx * e).x + k.yxy * map(p + k.yxy * e).x + k.xxx * map(p + k.xxx * e).x);
}

float shadow(vec3 ro, vec3 rd, float tmax) {
  // ombre douce (sans le sol : il ne s’ombre pas lui-même), pas améliorés d’Aaltonen
  float res = 1.0, t = 0.08, ph = 1e10;
  for (int i = 0; i < 56; i++) {
    float h = occ(ro + rd * t);
    float y = h * h / (2.0 * ph);
    float d = sqrt(max(h * h - y * y, 0.0));
    res = min(res, 8.0 * d / max(0.0001, t - y));
    ph = h;
    t += clamp(h, 0.02, 0.45);
    if (res < 0.01 || t > tmax) break;
  }
  res = clamp(res, 0.0, 1.0);
  return res * res * (3.0 - 2.0 * res);
}

// lumière diffusée par l’air humide le long du rayon, pour une source ponctuelle (forme close)
float scatter(vec3 ro, vec3 rd, float tmax, vec3 L) {
  vec3 q = ro - L;
  float b = dot(rd, q), c = dot(q, q);
  float h = sqrt(max(c - b * b, 1e-4));
  return (atan((tmax + b) / h) - atan(b / h)) / h;
}

// feuillage : feuilles claires en IR, trous sombres ; perturbe aussi la normale (relief)
float foliage(vec3 p, inout vec3 n, float f, float bright) {
  float k = clamp(1.6 - gFP * f * 3.2, 0.0, 1.0);
  vec3 q = p * f;
  float v = vnoise(q) * 0.6 + vnoise(q * 2.1 + 3.0) * 0.4;
  float leaf = smoothstep(0.22, 0.72, v);
  float e = 0.35;
  vec3 g = vec3(vnoise(q + vec3(e, 0, 0)) - vnoise(q - vec3(e, 0, 0)), vnoise(q + vec3(0, e, 0)) - vnoise(q - vec3(0, e, 0)), vnoise(q + vec3(0, 0, e)) - vnoise(q - vec3(0, 0, e)));
  n = normalize(n - g * 1.6 * k);
  float gap = mix(0.75, 0.38 + 0.62 * leaf, k);
  return bright * gap * (0.75 + 0.5 * fn3(p, f * 0.25));
}
float albedo(float m, vec3 p, inout vec3 n, out float spec, out float emit) {
  spec = 0.0; emit = 0.0;
  float a = 0.3;
  if (m < 1.5) {
    // asphalte : grain, rapiéçages, feuilles mortes poussées contre les bordures (claires en IR)
    a = 0.06 + 0.05 * ff2(p.xz, 1.3, 3) + 0.04 * (fn2(p.xz, 45.0) - 0.5);
    float rep = smoothstep(0.62, 0.66, ff2(p.xz + 3.0, 0.45, 2));
    a = mix(a, 0.11, rep);
    float edge = smoothstep(0.9, 0.0, p.z - 0.3) + smoothstep(0.8, 0.0, 3.7 - p.z);
    float lv = smoothstep(0.6, 0.75, ff2(p.xz * vec2(1.0, 1.6), 3.0, 3)) * (0.35 + edge);
    a = mix(a, 0.5, clamp(lv, 0.0, 0.8));
    // joints de goudron sur les fissures
    float kc = clamp(1.6 - gFP * 3.0 * 3.2, 0.0, 1.0);
    a *= 1.0 - 0.45 * kc * smoothstep(0.018, 0.0, abs(ff2(p.xz + 9.0, 0.8, 3) - 0.5));
    spec = 0.3 * (1.0 - lv);
  }
  else if (m < 2.5) { a = 0.3 + 0.1 * ff2(p.xz, 3.0, 3) - 0.1 * lineAA(p.x * 1.0, 0.02, 1.0); float lv = smoothstep(0.62, 0.78, ff2(p.xz, 3.4, 3)); a = mix(a, 0.55, lv * 0.6); }
  else if (m < 3.5) { // pavés de l’allée
    vec2 g = vec2(p.x * 4.5, p.z * 2.4);
    g.x += floor(g.y) * 0.5;
    vec2 f = abs(fract(g) - 0.5);
    float k = clamp(1.6 - gFP * 4.5 * 3.2, 0.0, 1.0);
    float j = mix(0.12, smoothstep(0.43, 0.49, max(f.x, f.y)), k);
    a = (0.34 + 0.1 * mix(0.5, h21(floor(g)), k) + 0.08 * ff2(p.xz, 2.0, 3)) * (1.0 - 0.55 * j);
    // traces de pneus du SUV (01:15), terre arrachée
    a *= 1.0 - 0.25 * smoothstep(0.12, 0.0, abs(abs(p.x - 0.2) - 0.88)) * step(p.z, 15.0) * step(5.0, p.z);
  }
  else if (m < 4.5) { a = 0.5 + 0.3 * ff2(p.xz, 2.5, 4) + 0.15 * (fn2(p.xz, 40.0) - 0.5); }
  else if (m < 5.5) { a = 0.12 + 0.12 * ff2(p.xz, 4.0, 3); }
  else if (m < 6.5) { a = 0.6 + 0.12 * ff3(p, 3.0, 3) - 0.14 * max(lineAA(p.x * 1.6, 0.015, 1.6), lineAA(p.y * 3.3, 0.02, 3.3)) - 0.12 * smoothstep(0.55, 0.8, ff3(p, 1.5, 2)); }
  else if (m < 7.5) { a = 0.55 + 0.14 * ff3(p, 4.0, 3) - 0.1 * smoothstep(0.55, 0.8, ff3(p, 2.0, 2)); }
  else if (m < 8.5) { a = 0.72; spec = 0.6; }
  else if (m < 9.5) { a = foliage(p, n, 19.0, 0.85); }
  else if (m < 10.5) {
    // hortensias : feuillage serré (très clair en IR) et têtes de fleurs sèches plus sombres
    float heads = smoothstep(0.55, 0.7, ff3(p + 11.0, 3.2, 2)) * step(0.3, n.y);
    a = foliage(p, n, 13.0, 0.95);
    a = mix(a, 0.32 + 0.2 * fn3(p, 20.0), heads);
  }
  else if (m < 11.5) { a = 0.46 + 0.1 * ff3(p, 2.0, 3) - (p.y > 7.9 ? 0.15 : 0.0); }
  else if (m < 12.5) { a = 0.04; spec = 0.9; float lit = uWin * step(5.6, p.y) * step(p.x, -1.9) * step(-3.4, p.x); lit += uHall * step(p.y, 4.4) * step(abs(p.x), 3.5) * 0.0; emit = lit * (0.7 + 0.3 * fbm(p * 2.0, 2)); }
  else if (m < 13.5) { a = 0.75; }
  else if (m < 14.5) { a = 0.3 + 0.05 * fbm(p * 8.0, 2); }
  else if (m < 15.5) { a = 0.18 + 0.06 * fbm(p * 4.0, 2) - (fract(p.y * 5.0) < 0.1 ? 0.05 : 0.0); }
  else if (m < 16.5) { a = foliage(p, n, 1.6, 0.55); }
  else if (m < 17.5) { a = 0.85; spec = 0.25; }
  else if (m < 18.5) { a = 0.2; }
  else if (m < 20.5) { // carrosserie (et hayon)
    vec3 q = transpose(uSuvM) * (p - uSuvP);
    a = 0.68; spec = 0.8;
    // bandes violettes : un peu plus sombres en IR
    if (abs(abs(q.x) - 0.2) < 0.085 && q.y > 0.95) a = 0.5;
    if (m > 19.25 && uSuvHatch > 0.3 && dot(n, uSuvM * vec3(0.0, 0.0, -1.0)) < 0.2) { a = 0.09; spec = 0.1; }
    else if (m > 19.25) { // hayon : lunette + autocollant
      vec3 hq = q - HINGE; hq.yz = rot(-uSuvHatch) * hq.yz;
      vec3 U_ = normalize(vec3(0.0, -0.898, -0.44));
      float hu = dot(hq, U_);
      if (hu > 0.05 && hu < 0.56 && abs(hq.x) < 0.7 - 0.08 * (0.56 - hu) && dot(hq, NREAR) > -0.03) {
        a = 0.03; spec = 1.0;
        // intérieur éclairé par le plafonnier, avec les appuie-têtes (silhouettes)
        vec2 uv = vec2(0.5 + hq.x / 1.4, 1.0 - (hu - 0.05) / 0.51);
        float rest = smoothstep(0.08, 0.05, length((vec2(abs(hq.x) - 0.42, hu - 0.42)) * vec2(1.0, 1.4)));
        emit = uSuvDome * (0.06 + 0.04 * fbm(hq * 9.0, 2)) * (1.0 - 0.8 * rest) * (1.0 - uSuvHatch);
        vec4 st = texture(uTex, vec2(uv.x, 0.5 + uv.y * 0.5));
        // vinyle blanc rétroréfléchissant : en infrarouge, il renvoie la lumière de la caméra (lisible de loin)
        a = mix(a, 1.0, st.r);
        spec = mix(spec, 0.2, st.r);
        emit = emit * (1.0 - st.r) + st.r * 0.22;
      } else if (hu > 0.64 && hu < 0.69 && abs(hq.x) < 0.8) { a = 0.25; emit = uSuvTail * 1.4 + uSuvBrake * 4.0; }
    }
    // feux arrière d’angle, phares
    if (q.z < -2.2 && q.y > 0.78 && q.y < 0.98 && abs(q.x) > 0.62) { a = 0.25; emit = uSuvTail * 1.6 + uSuvBrake * 4.0; }
    if (q.z > 2.25 && q.y > 0.68 && q.y < 0.86 && abs(q.x) > 0.5) { a = 0.5; emit = uSuvHead * 40.0; }
    // vitres latérales et pare-brise
    if (q.y > 1.12 && q.y < 1.55 && m < 19.25 && abs(n.y) < 0.85) { a = 0.04; spec = 0.9; emit = uSuvDome * 0.05; }
    // plaque rétroréfléchissante
    if (q.z < -2.38 && abs(q.x) < 0.27 && abs(q.y - 0.6) < 0.06) {
      vec4 st = texture(uTex, vec2(0.5 + q.x / 0.54 * 0.42, (q.y - 0.54) / 0.12 * 0.16 + 0.002));
      a = 0.9 * (1.0 - 0.85 * st.g); spec = 3.0;
    }
    // jupes et diffuseur noirs
    if (q.y < 0.5) a = 0.08;
  }
  else if (m < 22.5) { a = 0.05; vec3 q = transpose(uSuvM) * (p - uSuvP); if (length(vec2(q.y - 0.4, abs(q.z) - 1.47)) < 0.24 && abs(abs(q.x) - 0.88) > 0.1) { a = 0.6; spec = 0.6; } }
  else if (m < 24.25) { a = 0.08; }
  else if (m < 24.75) { a = 0.06; emit = uSuvDome * 0.02; }
  else if (m < 28.5) { a = 0.1; }
  else if (m < 29.5) { a = 0.45; }
  else if (m < 30.5) { a = 0.92; }
  else if (m < 31.5) { a = 0.22 + 0.05 * fbm(p * 20.0, 2); }
  else if (m < 32.5) { a = 0.08; }
  else if (m < 33.5) { a = 0.55 + 0.2 * ff3(p, 9.0, 3); }
  else if (m < 34.5) { a = 0.8; }
  else if (m < 35.5) { a = 0.75; spec = 1.2; }
  else if (m < 36.5) { a = 0.42 + 0.3 * ff3(p * vec3(1.0, 1.0, 0.4), 18.0, 3); }
  else if (m < 37.5) { a = 0.2; emit = uCatEye * 60.0; }
  else if (m < 38.5) { a = 0.3; emit = (n.y < -0.3 ? 220.0 : 6.0) * uLamp / 10.0; }
  else if (m < 39.5) { a = 0.5; emit = 90.0 * uPorch; }
  else if (m < 40.5) { a = 0.2; emit = 2.2 * uHall; }
  else if (m < 41.5) { a = 0.1; emit = 0.5; }
  else if (m < 42.5) { a = 0.55 - (fract(p.y * 2.4) < 0.06 ? 0.2 : 0.0); }
  else { a = 0.3; }
  return a;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / (0.5 * uRes.x);
  // fish-eye équidistant (léger supplément de compression sur les bords)
  float rr = length(uv);
  float th = rr * uF * (1.0 + 0.06 * rr * rr);
  vec2 dir2 = rr > 1e-5 ? uv / rr : vec2(0.0);
  vec3 rdc = vec3(sin(th) * dir2.x, sin(th) * dir2.y, cos(th));
  vec3 rd = normalize(uCamR * rdc);
  vec3 ro = uCam;
  float t = 0.05; vec2 h = vec2(0.0); bool hit = false;
  for (int i = 0; i < 170; i++) {
    vec3 p = ro + rd * t;
    h = map(p);
    if (h.x < 0.0008 * t) { hit = true; break; }
    t += h.x * 0.92;
    if (t > 70.0) break;
  }
  float L = 0.0;
  if (hit) {
    // affinage : quelques pas signés pour se poser exactement sur la surface (évite les paliers)
    for (int k = 0; k < 4; k++) t += map(ro + rd * t).x * 0.9;
    vec3 p = ro + rd * t;
    gFP = t * 0.0017;
    vec3 n = nrm(p, 0.0015 * t + 0.0008);
    float spec, emit;
    float a = albedo(h.y, p, n, spec, emit);
    vec3 v = -rd;
    // projecteur infrarouge de la caméra (cône, 1/r²)
    vec3 fwd = uCamR * vec3(0.0, 0.0, 1.0);
    float cone = pow(max(dot(rd, fwd), 0.0), 2.2);
    float nv = max(dot(n, v), 0.0);
    L += uIR * cone * (a * nv + spec * 0.35 * pow(nv, 40.0)) / (t * t + 0.25);
    // lampadaire au sodium
    vec3 l = LAMP - p; float dl = length(l); l /= dl;
    float nl = max(dot(n, l), 0.0);
    if (nl > 0.0) {
      float sh = shadow(p + n * 0.04, l, dl - 0.5);
      vec3 hv = normalize(l + v);
      L += uLamp * sh * (a * nl + spec * 0.5 * pow(max(dot(n, hv), 0.0), 60.0)) / (dl * dl);
    }
    // applique de la porte d’entrée
    vec3 lp = PORCH - p; float dp = length(lp); lp /= dp;
    L += uPorch * 1.6 * a * max(dot(n, lp), 0.0) / (dp * dp + 0.2);
    // hall éclairé quand la porte s’ouvre
    vec3 hp = vec3(0.0, 3.0, 20.6) - p; float dh = length(hp); hp /= dh;
    L += uHall * uDoor * 6.0 * a * max(dot(n, hp), 0.0) * max(-hp.z, 0.0) / (dh * dh + 0.5);
    // plafonnier du SUV (déborde par la portière ouverte) et lumière du coffre
    vec3 dome = uSuvP + uSuvM * vec3(-1.25, 1.1, 0.0);
    vec3 ld = dome - p; float dd = length(ld); ld /= dd;
    L += uSuvDome * uSuvDoor * 0.5 * a * max(dot(n, ld), 0.0) / (dd * dd + 0.3);
    vec3 trunk = uSuvP + uSuvM * vec3(0.0, 1.2, -2.6);
    vec3 lt = trunk - p; float dt = length(lt); lt /= dt;
    L += uSuvTrunk * 0.9 * a * max(dot(n, lt), 0.0) / (dt * dt + 0.2);
    // feux arrière (rouge : peu d’IR) et phares
    vec3 tl = uSuvP + uSuvM * vec3(0.0, 0.85, -2.9);
    vec3 lr = tl - p; float dr = length(lr); lr /= dr;
    L += (uSuvTail * 0.05 + uSuvBrake * 0.3) * a * max(dot(n, lr), 0.0) / (dr * dr + 0.3);
    if (uSuvHead > 0.0) {
      for (int k = 0; k < 2; k++) {
        vec3 hpos = uSuvP + uSuvM * vec3(k == 0 ? -0.72 : 0.72, 0.78, 2.6);
        vec3 hdir = uSuvM * normalize(vec3(0.0, -0.12, 1.0));
        vec3 lh = hpos - p; float dhh = length(lh); lh /= dhh;
        float spot = smoothstep(0.82, 0.97, dot(-lh, hdir));
        L += uSuvHead * 110.0 * spot * a * max(dot(n, lh), 0.0) / (dhh * dhh + 0.5);
      }
    }
    L += emit;
    if (uDebug > 0.5) L = a * 0.4;
    if (uDebug > 1.5) L = fract(h.y * 0.37) * 0.8;
    // lointain : absorbé par la nuit
    L *= exp(-t * 0.012);
  } else {
    L = 0.0015 + 0.001 * fbm2(rd.xy * 6.0, 2);
  }
  // halo du lampadaire et de l’applique dans l’air humide
  float tmax = hit ? t : 70.0;
  L += 0.006 * uLamp / 10.0 * scatter(ro, rd, tmax, LAMP);
  L += 0.0025 * uPorch * scatter(ro, rd, tmax, PORCH);
  if (uSuvHead > 0.0) {
    vec3 hpos = uSuvP + uSuvM * vec3(0.0, 0.78, 2.7);
    L += 0.06 * uSuvHead * scatter(ro, rd, tmax, hpos);
  }
  O = vec4(L, t, 0.0, 1.0);
}`;

  // ——————————————————————————————————————————————————————————— post : capteur et optique de sonnette
  const FS_DOWN = `#version 300 es
precision highp float;
out vec4 O; uniform sampler2D uSrc; uniform vec2 uRes; uniform float uThr;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes; vec2 px = 1.0 / uRes;
  float s = 0.0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture(uSrc, uv + vec2(i, j) * px * 0.75).r;
  s /= 9.0;
  O = vec4(max(s - uThr, 0.0), 0.0, 0.0, 1.0);
}`;
  const FS_BLUR = `#version 300 es
precision highp float;
out vec4 O; uniform sampler2D uSrc; uniform vec2 uRes; uniform vec2 uDir;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float w[5] = float[](0.227, 0.194, 0.121, 0.054, 0.016);
  float s = texture(uSrc, uv).r * w[0];
  for (int i = 1; i < 5; i++) { s += (texture(uSrc, uv + uDir * float(i) / uRes).r + texture(uSrc, uv - uDir * float(i) / uRes).r) * w[i]; }
  O = vec4(s, 0.0, 0.0, 1.0);
}`;
  const FS_ACC = `#version 300 es
precision highp float;
out vec4 O; uniform sampler2D uA, uB; uniform float uW; uniform vec2 uRes;
void main() { vec2 uv = gl_FragCoord.xy / uRes; vec4 b = texture(uB, uv); O = vec4(texture(uA, uv).r + b.r * uW, b.g, 0.0, 1.0); }`;
  const FS_POST = `#version 300 es
precision highp float;
${GLSL.common}
out vec4 O;
uniform sampler2D uScene, uB1, uB2, uWeb;
uniform vec2 uRes; uniform float uExp, uSeed, uNoise, uWebI;
uniform vec4 uMoth;
float sceneAt(vec2 uv) { return texture(uScene, uv).r; }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes; vec2 px = 1.0 / uRes;
  // optique molle + accentuation de la caméra (halos)
  float c = sceneAt(uv);
  float b = 0.0;
  for (int i = 0; i < 8; i++) { float a = float(i) * 0.785398; b += sceneAt(uv + vec2(cos(a), sin(a)) * px * 1.6); }
  b /= 8.0;
  float soft = mix(c, b, 0.55);
  float wide = 0.0;
  for (int i = 0; i < 8; i++) { float a = float(i) * 0.785398 + 0.39; wide += sceneAt(uv + vec2(cos(a), sin(a)) * px * 3.6); }
  wide /= 8.0;
  float x = soft + 0.9 * (soft - wide);
  x = max(x, 0.0);
  // halo (diffusion dans l’objectif, plastique bon marché)
  x += 0.55 * texture(uB1, uv).r + 0.35 * texture(uB2, uv).r;
  // toile d’araignée accrochée devant l’objectif, éclairée par l’IR
  x += uWebI * texture(uWeb, uv).r;
  // papillon de nuit qui passe devant l’objectif
  if (uMoth.z > 0.0) { float d = length((uv - uMoth.xy) * vec2(1.0, 1.0)); x += uMoth.w * exp(-d * d / (uMoth.z * uMoth.z)); }
  // exposition, vignetage
  vec2 cc = uv - 0.5;
  float vig = 1.0 - 0.9 * pow(length(cc) * 1.32, 3.2);
  x *= uExp * max(vig, 0.0);
  // bruit du capteur (photons + lecture), un peu corrélé (2 px)
  // bruit débruité par la caméra : taches molles de 2-3 px + un reste de grain fin
  float blot = (vnoise2(gl_FragCoord.xy / 2.6 + uSeed * 37.17) - 0.5) * 4.2;
  float n = blot * 0.72 + gauss(gl_FragCoord.xy + uSeed * 3.7) * 0.3;
  x += n * uNoise * (0.012 + 0.09 * sqrt(max(x, 0.0)));
  // courbe de la caméra : noirs écrasés, épaule douce, sortie gamma
  float y = 1.0 - exp(-x * 1.25);
  y = pow(max(y, 0.0), 0.62);
  y = clamp((y - 0.045) / 0.955, 0.0, 1.0);
  // très légère dominante (capteur nu + filtre IR coupé)
  vec3 col = vec3(y) * vec3(0.985, 1.0, 0.99);
  O = vec4(col, 1.0);
}`;

  // ——————————————————————————————————————————————————————————— état et rendu
  let gl, cvGL, out, octx, P = {}, RT = {}, TEX = {};
  const S2 = 1 / Math.SQRT2;

  function mat3FromYawPitch(yaw, pitch, roll = 0) {
    // colonnes = axes locaux x, y, z exprimés dans le monde
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    // z avant : (sin yaw cos pitch, sin pitch… ) — tangage positif = nez vers le haut
    const fz = [sy * cp, sp, cy * cp];
    let fx = [cy, 0, -sy];
    let fy = [fz[1] * fx[2] - fz[2] * fx[1], fz[2] * fx[0] - fz[0] * fx[2], fz[0] * fx[1] - fz[1] * fx[0]];
    // roulis autour de z
    const fx2 = fx.map((v, i) => v * cr + fy[i] * sr);
    const fy2 = fy.map((v, i) => -fx[i] * sr + v * cr);
    return new Float32Array([...fx2, ...fy2, ...fz]);
  }

  // ——— le SUV : pose au sol sur la pente
  function suvPose(x, z, yaw) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const zf = z + fz * 1.47, zr = z - fz * 1.47;
    const xf = x + fx * 1.47, xr = x - fx * 1.47;
    const yf = groundAt(xf, zf), yr = groundAt(xr, zr);
    const pitch = Math.atan2(yf - yr, 2.94);
    return { P: [x, (yf + yr) / 2, z], M: mat3FromYawPitch(yaw, pitch), pitch };
  }
  const toWorld = (S, q) => {
    const M = S.M;
    return [S.P[0] + M[0] * q[0] + M[3] * q[1] + M[6] * q[2], S.P[1] + M[1] * q[0] + M[4] * q[1] + M[7] * q[2], S.P[2] + M[2] * q[0] + M[5] * q[1] + M[8] * q[2]];
  };

  // ——— trajectoires
  const TOP = { x: 0.25, z: 15.0, yaw: 0.02 };
  const BOTTOM = { x: -1.15, z: 8.45, yaw: -0.24 };

  // A : arrive vite par la droite, braque, le nez emboutit le portail (s ≈ 3,3), monte l’allée, s’arrête en haut
  const KEY_A = [
    [0.0, 24.0, 1.75, -1.571], [0.5, 17.0, 1.75, -1.571], [1.6, 8.5, 1.75, -1.571], [2.6, 3.4, 1.8, -1.52],
    [3.1, 1.6, 2.35, -1.0], [3.5, 0.6, 3.3, -0.45], [3.8, 0.25, 4.3, -0.2], [5.0, 0.2, 8.0, 0.0],
    [6.5, 0.25, 12.6, 0.02], [7.8, 0.25, 15.0, 0.02], [99, 0.25, 15.0, 0.02],
  ];
  function keyAt(K, s) {
    let i = 0; while (i < K.length - 2 && s > K[i + 1][0]) i++;
    const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)];
    const u = clamp((s - b[0]) / (c[0] - b[0]));
    // Catmull-Rom (positions et cap)
    const cr = (p0, p1, p2, p3) => 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
    return [cr(a[1], b[1], c[1], d[1]), cr(a[2], b[2], c[2], d[2]), cr(a[3], b[3], c[3], d[3])];
  }
  function clipA(s) {
    const st = { gate: 0, suv: null, brake: 0 };
    const [x, z, yaw] = keyAt(KEY_A, s);
    st.suv = suvPose(x, z, yaw);
    if (s > 6.9 && s < 7.9) st.brake = 1;
    // choc : la caisse tressaute
    if (s > 3.3 && s < 3.8) { const k = Math.sin((s - 3.3) * 45) * (1 - (s - 3.3) / 0.5) * 0.035; st.suv.M = mat3FromYawPitch(yaw, st.suv.pitch + k, k * 0.7); }
    st.gate = smooth(3.25, 3.7, s);
    return st;
  }
  // position à un instant donné (pour le flou de bougé : plusieurs sous-images par image)
  const MB = (T) => { const st = stateAt(T); return st.clip === "A" && st.s > 0.3 && st.s < 7.9; };

  function rollPos(s) {
    // B : immobile en haut, puis dévale en marche arrière à partir de s = 11 (01:30:02)
    if (s < 11.0) return { x: TOP.x, z: TOP.z, yaw: TOP.yaw, v: 0 };
    const a = 0.26;
    const d = 0.5 * a * (s - 11.0) * (s - 11.0);
    const len = 7.4;
    const u = clamp(d / len);
    // courbe de Bézier : droit dans l’allée, puis dérive vers les hortensias
    const C = { x: 0.15, z: 10.6 };
    const bx = (1 - u) * (1 - u) * TOP.x + 2 * (1 - u) * u * C.x + u * u * BOTTOM.x;
    const bz = (1 - u) * (1 - u) * TOP.z + 2 * (1 - u) * u * C.z + u * u * BOTTOM.z;
    const yaw = lerp(TOP.yaw, BOTTOM.yaw, smooth(0.45, 1.0, u));
    return { x: bx, z: bz, yaw, v: a * (s - 11.0), u };
  }

  function catPose(s) {
    // le chat traverse la ruelle de gauche à droite, s’arrête, regarde la caméra (yeux qui brillent), repart
    const path = (q) => (q < 1.6 ? lerp(-4.2, -0.6, q / 1.6) : q < 2.6 ? -0.6 : lerp(-0.6, 4.6, (q - 2.6) / 2.2));
    const x = path(s), z = 3.15;
    const moving = s < 1.6 || s > 2.6;
    const ph = s * 11;
    const y0 = 0.0;
    const hip = [x - 0.17, y0 + 0.22, z], sho = [x + 0.15, y0 + 0.24, z];
    let head = [x + 0.27, y0 + 0.31, z];
    let look = 0;
    if (!moving) { look = smooth(1.6, 1.9, s) * (1 - smooth(2.4, 2.6, s)); head = [x + 0.24, y0 + 0.32, z - 0.06 * look]; }
    const tail = [x - 0.48, y0 + 0.34 + 0.04 * Math.sin(s * 3), z + 0.05];
    const k = moving ? 1 : 0;
    const f1 = [x + 0.15 + 0.07 * Math.sin(ph) * k, 0.02, z - 0.04], f2 = [x + 0.15 - 0.07 * Math.sin(ph) * k, 0.02, z + 0.04];
    const f3 = [x - 0.17 - 0.07 * Math.sin(ph) * k, 0.02, z];
    // tête tournée vers la caméra : l’axe tête-épaules pointe vers -z
    const C = [hip, sho, head, tail, f1, f2, f3];
    return { C, on: s > -0.5 && s < 5.5 ? 1 : 0, eye: look };
  }

  // ——— personnes du clip C/D
  // chemin par points [x, z, instant] : position et cap au temps s
  function along(pts, s) {
    if (s <= pts[0][2]) return { x: pts[0][0], z: pts[0][1], yaw: Math.atan2(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), moving: 0 };
    const last = pts[pts.length - 1];
    if (s >= last[2]) { const q = pts[pts.length - 2]; return { x: last[0], z: last[1], yaw: Math.atan2(last[0] - q[0], last[1] - q[1]), moving: 0 }; }
    let i = 0; while (i < pts.length - 2 && s > pts[i + 1][2]) i++;
    const A = pts[i], B = pts[i + 1];
    const u = clamp((s - A[2]) / (B[2] - A[2]));
    return { x: lerp(A[0], B[0], u), z: lerp(A[1], B[1], u), yaw: Math.atan2(B[0] - A[0], B[1] - A[1]), moving: 1 };
  }
  const MAX_KNEEL = [0.1, 10.0], MAX_STAND = [0.6, 9.9], MAX_LIE = [0.5, 10.95];
  const MC_SWING = [1.0, 8.6];

  function maxJoints(s, clip) {
    const g = (x, z) => groundAt(x, z);
    const lie = () => R.place(R.lying(1.78, 0.12), MAX_LIE[0], g(MAX_LIE[0], MAX_LIE[1]), MAX_LIE[1], 0.35);
    if (clip === "D") return lie();
    // ruelle (depuis la droite) → portail → long du flanc droit du SUV → s’accroupit devant l’aile avant
    const w = along([[5.8, 2.4, 0.0], [1.1, 5.2, 4.4], [0.55, 7.7, 6.6], [MAX_KNEEL[0] + 0.15, MAX_KNEEL[1], 8.1]], s);
    let { x, z, yaw } = w;
    if (w.moving) x += 0.1 * Math.sin(s * 2.1); // il titube
    let P = R.walk(s * 6.3, w.moving ? 0.8 : 0, 1);
    if (!w.moving) P = { h: 1.78, pelvisY: 0.95, armL: [0.05, 0.1, 0.2], armR: [0.05, 0.1, 0.2], legL: [0, 0.05], legR: [0, 0.05], lean: 0.05 };
    // accroupi, penché vers l’avant du SUV (ce qu’il regarde est caché par la voiture)
    const cr = smooth(8.1, 8.9, s) * (1 - smooth(13.5, 14.1, s));
    if (s > 8.0) yaw = lerp(yaw, -1.75, smooth(8.0, 8.6, s));
    if (cr > 0) {
      P.pelvisY = lerp(0.95, 0.5, cr); P.lean = lerp(0.05, 0.6, cr);
      P.legL = [lerp(0, 1.35, cr), lerp(0.05, 2.35, cr)]; P.legR = [lerp(0, 1.0, cr), lerp(0.05, 2.1, cr)];
      P.armL = [lerp(0.05, 1.0, cr), 0.15, 0.4]; P.armR = [lerp(0.05, 0.8, cr), 0.12, 0.6];
    }
    // debout, mains levées (« attendez ! »), tourné vers elle, il recule d’un pas
    const up = smooth(13.6, 14.4, s);
    if (up > 0) {
      const sway = Math.sin(s * 1.7) * 0.05;
      P.armL = [lerp(P.armL[0], 2.3, up), 0.4, lerp(0.2, 1.0, up)];
      P.armR = [lerp(P.armR[0], 2.2, up), 0.4, lerp(0.2, 1.1, up)];
      P.side = sway;
      const mc = s < 16.5 ? [1.0, 11.7] : s < 21.5 ? [-0.5, 5.6] : MC_SWING;
      const tgt = Math.atan2(mc[0] - x, mc[1] - z);
      yaw = lerp(yaw, tgt, smooth(13.8, 14.8, s));
      const back = smooth(14.4, 15.4, s);
      x = lerp(x, MAX_STAND[0], back); z = lerp(z, MAX_STAND[1], back);
      if (s > 21.5) yaw = lerp(yaw, Math.atan2(MC_SWING[0] - x, MC_SWING[1] - z), smooth(21.5, 22.5, s));
    }
    let J = R.place(R.pose(P), x, g(x, z), z, yaw);
    // BONK : il tombe en arrière
    if (s >= 25.75) {
      const f = clamp((s - 25.75) / 0.7);
      J = R.blend(J, lie(), f * f);
    }
    return J;
  }

  function mcJoints(s, clip, S) {
    const g = (x, z) => groundAt(x, z);
    const fromTrunk = (q) => toWorld(S, q);
    if (clip === "D") {
      // debout au-dessus de Max, téléphone à l’oreille, la batte pendante dans la main gauche
      const x = 1.25, z = 9.85, yaw = Math.atan2(MAX_LIE[0] - 1.25, MAX_LIE[1] - 9.85) + 0.5 + 0.12 * Math.sin(s * 0.8);
      const P = { h: 1.64, pelvisY: 0.87, lean: 0.03, armL: [0.12, 0.2, 0.15], legL: [0.05, 0.05], legR: [-0.05, 0.05] };
      const base = R.pose(P);
      P.handR = [base[0][0] + 0.11, base[0][1] - 0.03, base[0][2] + 0.03];
      const J = R.place(R.pose(P), x, g(x, z), z, yaw);
      return { J, bat: [J[6], R.add(J[6], [0.08, -0.74, 0.12])], phone: 1 };
    }
    if (s < 8.0) return null;
    // porte (s = 8) → descend l’allée vite → s’arrête net (« TOI ! ») → contourne le SUV jusqu’au coffre
    const w = along([[0.0, 19.75, 8.0], [0.05, 19.3, 9.3], [0.9, 14.0, 12.0], [1.0, 11.7, 13.7], [1.0, 11.7, 14.9], [1.3, 8.4, 15.9], [0.55, 6.1, 16.5], [-0.5, 5.55, 16.95]], s);
    let { x, z, yaw } = w;
    let walking = w.moving ? (s < 9.3 ? 0.45 : 1) : 0;
    let P = R.walk(s * 7.8, walking, 0, 1.64);
    if (!walking) P = { h: 1.64, pelvisY: 0.87, lean: 0.03, armL: [0.1, 0.12, 0.2], armR: [0.1, 0.12, 0.2], legL: [0, 0.05], legR: [0, 0.05] };
    // « TOI ! » : bras tendu vers Max
    if (s > 13.7 && s < 14.9) { const k = smooth(13.75, 14.0, s) * (1 - smooth(14.6, 14.9, s)); P.armR = [lerp(0.1, 1.55, k), 0.25, 0.0]; yaw = Math.atan2(MAX_KNEEL[0] - x, MAX_KNEEL[1] - z); }
    if (s >= 16.95 && s < 18.3) {
      yaw = Math.atan2(S.P[0] - x, S.P[2] - z);
      const reach = smooth(16.95, 17.4, s) * (1 - smooth(18.0, 18.3, s));
      P.armL = [lerp(0.1, 2.1, reach), 0.2, 0.3]; P.armR = [lerp(0.1, 2.0, reach), 0.2, 0.3];
      P.lean = 0.12 * reach;
    }
    if (s < 18.3) return { J: R.place(R.pose(P), x, g(x, z), z, yaw), bat: null, phone: 0 };
    // avec la batte : se retourne, s’avance vers Max (en évitant l’aile du SUV), arme, frappe
    const w2 = along([[-0.5, 5.55, 21.8], [0.75, 6.2, 22.8], [MC_SWING[0], MC_SWING[1], 24.4]], s);
    const bx = w2.x, bz = w2.z;
    const face = Math.atan2(MAX_STAND[0] - bx, MAX_STAND[1] - bz);
    let yy = s < 21.8 ? lerp(Math.atan2(S.P[0] - bx, S.P[2] - bz), face, smooth(18.5, 19.6, s)) : w2.moving ? w2.yaw : face;
    if (s > 24.2) yy = lerp(w2.yaw, face, smooth(24.2, 24.5, s));
    P = R.walk(s * 6.5, w2.moving ? 0.85 : 0, 0, 1.64);
    const base = R.pose(P);
    const wind = smooth(24.45, 25.35, s), swing = smooth(25.45, 25.75, s), after = smooth(26.3, 27.6, s);
    const sh = base[7];
    let grip = [sh[0] + 0.05, sh[1] + 0.03, sh[2] + 0.1];
    let tip = [sh[0] + 0.18, sh[1] + 0.52, sh[2] - 0.58];
    if (wind > 0) { grip = R.lerp3(grip, [sh[0] - 0.06, sh[1] + 0.4, sh[2] - 0.02], wind); tip = R.lerp3(tip, [sh[0] + 0.12, sh[1] + 1.12, sh[2] - 0.42], wind); }
    if (swing > 0) { grip = R.lerp3(grip, [sh[0] - 0.18, sh[1] - 0.06, sh[2] + 0.45], swing); tip = R.lerp3(tip, [sh[0] - 0.3, sh[1] - 0.3, sh[2] + 1.28], swing); }
    if (after > 0) { grip = R.lerp3(grip, [sh[0] + 0.05, sh[1] + 0.03, sh[2] + 0.1], after); tip = R.lerp3(tip, [sh[0] + 0.18, sh[1] + 0.52, sh[2] - 0.58], after); }
    P.handR = grip; P.handL = R.add(grip, [-0.1, -0.03, 0.05]);
    P.lean = 0.04 + 0.14 * swing * (1 - after);
    const J = R.place(R.pose(P), bx, g(bx, bz), bz, yy);
    const w2w = (q) => { const r = R.rotY(q, yy); return [r[0] + bx, r[1] + g(bx, bz), r[2] + bz]; };
    let bat = [w2w(grip), w2w(tip)];
    const take = smooth(18.3, 18.9, s);
    if (take < 1) bat = [R.lerp3(fromTrunk([-0.45, 0.95, -2.2]), bat[0], take), R.lerp3(fromTrunk([0.35, 0.95, -2.05]), bat[1], take)];
    return { J, bat, phone: 0 };
  }

  // ——— état complet de la scène pour un instant du montage
  function stateAt(T) {
    const segs = TL.segments;
    const seg = segs.find((g) => T >= g.t0 && T < g.t1) || segs[segs.length - 1];
    const clipSeg = (id) => segs.find((g) => g.kind === "clip" && g.id === id);
    const hms = (a) => a[0] * 3600 + a[1] * 60 + a[2];
    if (seg.kind === "card") return { card: true, osd: hms(seg.osd), seg };
    const cs = clipSeg(seg.id);
    const s = T - cs.t0;
    return { clip: seg.id, s, osd: hms(cs.osd) + s, seg };
  }

  function uniformsFor(T) {
    const st = stateAt(T);
    const u = {
      uIR: 11.0, uLamp: 6.0, uPorch: 1.0, uWin: 0.0, uHall: 0.0, uDoor: 0.0,
      uSuvDoor: 0, uSuvHatch: 0, uSuvDome: 0, uSuvTail: 0, uSuvHead: 0, uSuvBrake: 0, uSuvTrunk: 0,
      uGateL: [0, 0, 0, 0], uGateR: [0, 0, 0, 0], uGnome: 0,
      uMxOn: 0, uMcOn: 0, uBatOn: 0, uPhone: 0, uCatOn: 0, uCatEye: 0,
      uMx: new Float32Array(48), uMc: new Float32Array(48), uCat: new Float32Array(21),
      uBatA: [0, -5, 0], uBatB: [0, -5, 0.1],
    };
    let exp = 1.0, moth = [0, 0, 0, 0], web = 1.0;
    const broken = (k) => {
      // vantail gauche arraché et couché vers l’intérieur ; vantail droit plié, pendant
      u.uGateL = [lerp(0, 1.25, k), lerp(0, 1.32, k), lerp(0, -0.25, k), lerp(0, 1.1, k)];
      u.uGateR = [lerp(0, 0.95, k), lerp(0, 0.18, k), 0, lerp(0, 0.1, k)];
    };
    let S;
    if (st.clip === "A") {
      const a = clipA(st.s);
      S = a.suv;
      broken(a.gate);
      u.uSuvHead = 1; u.uSuvTail = 1; u.uSuvBrake = a.brake;
      // les phares éblouissent : l’exposition automatique baisse
      const glare = smooth(0.3, 1.3, st.s) * (1 - smooth(3.0, 4.4, st.s));
      exp = 1.0 - 0.5 * glare;
      u.uWin = 0.25;
    } else {
      broken(1);
      u.uWin = 0.25; u.uGnome = st.clip === "B" ? 0 : 1;
      if (st.clip === "B") {
        const r = rollPos(st.s);
        S = suvPose(r.x, r.z, r.yaw);
        if (st.s > 11.0 && st.s < 11.5) S.M = mat3FromYawPitch(r.yaw, S.pitch + 0.012 * Math.sin((st.s - 11.0) * 50) * (1 - (st.s - 11) / 0.5));
        u.uGnome = r.u > 0.82 ? 1 : 0;
        const c = catPose(st.s);
        if (c.on) { u.uCatOn = 1; u.uCatEye = c.eye; u.uCat.set(c.C.flat()); }
      } else {
        S = suvPose(BOTTOM.x, BOTTOM.z, BOTTOM.yaw);
      }
      u.uSuvDoor = 1.0; u.uSuvDome = 1.0;
    }
    u.uSuvP = S.P; u.uSuvM = S.M;
    if (st.clip === "C" || st.clip === "D") {
      const s = st.s;
      u.uMxOn = 1; u.uMx.set(maxJoints(s, st.clip).flat());
      if (st.clip === "C") {
        u.uHall = smooth(6.8, 7.2, s); u.uDoor = smooth(7.4, 8.1, s);
        u.uSuvHatch = smooth(17.0, 17.9, s) * 1.25; u.uSuvTrunk = smooth(17.0, 17.3, s);
      } else { u.uHall = 1; u.uDoor = 1; u.uSuvHatch = 1.25; u.uSuvTrunk = 1; }
      const m = mcJoints(s, st.clip, S);
      if (m) {
        u.uMcOn = 1; u.uMc.set(m.J.flat());
        if (m.bat) { u.uBatOn = 1; u.uBatA = m.bat[0]; u.uBatB = m.bat[1]; }
        u.uPhone = m.phone;
      }
      if (!m || !m.bat) {
        // batte au fond du coffre
        u.uBatOn = 1; u.uBatA = toWorld(S, [-0.45, 0.95, -2.2]); u.uBatB = toWorld(S, [0.35, 0.95, -2.05]);
      }
      // un papillon de nuit attiré par la LED IR
      if (st.clip === "C" && s > 2.0 && s < 3.4) { const k = (s - 2.0) / 1.4; moth = [lerp(0.15, 0.85, k) + 0.04 * Math.sin(s * 40), lerp(0.75, 0.6, k) + 0.05 * Math.sin(s * 23), 0.035, 0.9]; }
      if (st.clip === "C" && s > 19.0 && s < 19.9) { const k = (s - 19.0) / 0.9; moth = [lerp(0.9, 0.55, k) + 0.03 * Math.sin(s * 37), lerp(0.2, 0.42, k), 0.03, 0.8]; }
    }
    if (st.clip === "B" && st.s > 5.2 && st.s < 6.0) { const k = (st.s - 5.2) / 0.8; moth = [lerp(0.2, 0.62, k), lerp(0.35, 0.78, k) + 0.04 * Math.sin(st.s * 31), 0.04, 0.7]; }
    // la toile bouge un peu avec le vent
    web = 0.3 + 0.06 * Math.sin(T * 0.7);
    return { u, st, exp, moth, web };
  }

  // ——— incrustations : date, heure, logo
  const JOURS = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
  function osdText(sec) {
    const s = Math.floor(sec);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    const p2 = (v) => String(v).padStart(2, "0");
    return `28-11-2026 ${JOURS[6]} ${p2(h)}:${p2(m)}:${p2(x)}`;
  }
  function drawOSD(ctx, st) {
    ctx.save();
    ctx.font = "bold 30px 'DejaVu Sans Mono', 'Noto Sans Mono', monospace";
    ctx.textBaseline = "top";
    ctx.lineJoin = "round";
    const txt = (t, x, y, a = "left") => {
      ctx.textAlign = a;
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(0,0,0,0.85)"; ctx.strokeText(t, x, y);
      ctx.fillStyle = "#f4f4f4"; ctx.fillText(t, x, y);
    };
    txt(osdText(st.osd), 26, 22);
    ctx.font = "26px 'DejaVu Sans Mono', 'Noto Sans Mono', monospace";
    txt("Caméra 1", 26, H - 52);
    // logo du fabricant
    ctx.globalAlpha = 0.6;
    ctx.font = "bold 29px 'DejaVu Sans', 'Inter', sans-serif";
    ctx.textAlign = "right";
    ctx.fillStyle = "#fff";
    ctx.fillText("dingdong", W - 26, 22);
    ctx.lineWidth = 4; ctx.strokeStyle = "#fff";
    ctx.beginPath(); ctx.arc(W - 26 - ctx.measureText("dingdong").width - 20, 37, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  function drawCard(ctx, st) {
    ctx.fillStyle = "#161616"; ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.font = "bold 44px 'DejaVu Sans Mono', monospace";
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#e8e8e8";
    ctx.fillText("SIGNAL PERDU", W / 2, H / 2 - 12);
    ctx.font = "24px 'DejaVu Sans Mono', monospace"; ctx.fillStyle = "#9a9a9a";
    ctx.fillText("Reconnexion…", W / 2, H / 2 + 40);
    ctx.restore();
    drawOSD(ctx, st);
  }

  // ——— textures : autocollant « @labestia », plaque, toile d’araignée
  function makeTex() {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
    const x = c.getContext("2d");
    x.fillStyle = "#000"; x.fillRect(0, 0, 1024, 512);
    // moitié haute (v ∈ [0,5 ; 1]) : l’autocollant, en vinyle blanc, en haut de la lunette
    x.fillStyle = "#f00";
    x.save();
    x.translate(512, 118);
    x.font = "italic 900 178px 'DejaVu Sans', 'Inter', sans-serif";
    x.textAlign = "center"; x.textBaseline = "middle";
    const w = x.measureText("@labestia").width;
    x.scale(Math.min(1, 940 / w), 1);
    x.strokeStyle = "#f00"; x.lineWidth = 14; x.lineJoin = "round";
    x.strokeText("@labestia", 0, 0);
    x.fillText("@labestia", 0, 0);
    x.restore();
    // moitié basse : la plaque (fond blanc, caractères noirs dans le canal vert)
    x.fillStyle = "#000";
    x.save();
    x.translate(512, 470);
    x.font = "bold 66px 'DejaVu Sans Mono', monospace";
    x.textAlign = "center"; x.textBaseline = "middle";
    x.fillStyle = "#0f0";
    x.fillText("GZ-777-LB", 0, 0);
    x.restore();
    return c;
  }
  function makeWeb() {
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
    x.filter = "blur(11px)";
    x.strokeStyle = "rgba(255,0,0,0.75)"; x.lineWidth = 4;
    const lines = [[W, 70, W - 120, 120, W - 300, 0], [W, 170, W - 150, 190, W - 360, 40], [W - 30, 0, W - 80, 160, W - 40, 330], [W, 260, W - 110, 240, W - 230, 90], [W - 190, 0, W - 160, 90, W - 120, 200]];
    for (const [x0, y0, cx, cy, x1, y1] of lines) { x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(cx, cy, x1, y1); x.stroke(); }
    x.filter = "blur(14px)";
    x.fillStyle = "rgba(255,0,0,0.5)"; x.beginPath(); x.arc(W - 110, 130, 26, 0, Math.PI * 2); x.fill();
    return c;
  }

  function loadTimeline() {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", new URL("meta.json", SCRIPT_URL).href, false);
    xhr.send();
    return JSON.parse(xhr.responseText);
  }
  const SCRIPT_URL = document.currentScript.src;

  window.SCENE = {
    w: W, h: H, fps: 15, duration: 72,
    async setup() {
      TL = loadTimeline();
      this.fps = TL.fps; this.duration = TL.duration;
      cvGL = document.createElement("canvas"); cvGL.width = W; cvGL.height = H;
      gl = GLK.create(cvGL);
      P.scene = GLK.program(gl, FS_SCENE);
      P.down = GLK.program(gl, FS_DOWN);
      P.blur = GLK.program(gl, FS_BLUR);
      P.post = GLK.program(gl, FS_POST);
      P.acc = GLK.program(gl, FS_ACC);
      RT.scene = GLK.target(gl, W, H);
      RT.accA = GLK.target(gl, W, H); RT.accB = GLK.target(gl, W, H);
      RT.b1a = GLK.target(gl, W / 4, H / 4); RT.b1b = GLK.target(gl, W / 4, H / 4);
      RT.b2a = GLK.target(gl, W / 16, H / 16); RT.b2b = GLK.target(gl, W / 16, H / 16);
      TEX.tex = GLK.image(gl, makeTex(), { mipmap: true });
      TEX.web = GLK.image(gl, makeWeb());
      out = document.createElement("canvas"); out.width = W; out.height = H;
      octx = out.getContext("2d");
      document.body.appendChild(out);
    },
    frame(T) {
      const { u, st, exp, moth, web } = uniformsFor(T);
      if (st.card) { drawCard(octx, st); return out; }
      const camR = mat3FromYawPitch(-0.03, 0.07, 0.012);
      const seed = Math.round(T * 15);
      const common = { uDebug: window.__debug || 0, uRes: [W, H], uCam: CAM, uCamR: camR, uF: 0.80, uSeed: seed, uT: T, uTex: TEX.tex };
      let src = RT.scene;
      if (MB(T)) {
        // pose longue de nuit (≈ 1/15 s) : on moyenne 9 sous-images
        const N = stateAt(T).s < 3.7 ? 16 : 8, sh = 0.9 / 15;
        let a = RT.accA, b = RT.accB;
        gl.bindFramebuffer(gl.FRAMEBUFFER, a.fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        for (let k = 0; k < N; k++) {
          const tk = T - sh / 2 + (k * sh) / (N - 1);
          GLK.draw(gl, P.scene, RT.scene, { ...uniformsFor(tk).u, ...common });
          GLK.draw(gl, P.acc, b, { uA: a, uB: RT.scene, uW: 1 / N, uRes: [W, H] });
          [a, b] = [b, a];
        }
        src = a;
      } else {
        GLK.draw(gl, P.scene, RT.scene, { ...u, ...common });
      }
      GLK.draw(gl, P.down, RT.b1a, { uSrc: src, uRes: [W / 4, H / 4], uThr: 0.9 });
      GLK.draw(gl, P.blur, RT.b1b, { uSrc: RT.b1a, uRes: [W / 4, H / 4], uDir: [1.6, 0] });
      GLK.draw(gl, P.blur, RT.b1a, { uSrc: RT.b1b, uRes: [W / 4, H / 4], uDir: [0, 1.6] });
      GLK.draw(gl, P.down, RT.b2a, { uSrc: RT.b1a, uRes: [W / 16, H / 16], uThr: 0.0 });
      GLK.draw(gl, P.blur, RT.b2b, { uSrc: RT.b2a, uRes: [W / 16, H / 16], uDir: [1.5, 0] });
      GLK.draw(gl, P.blur, RT.b2a, { uSrc: RT.b2b, uRes: [W / 16, H / 16], uDir: [0, 1.5] });
      GLK.draw(gl, P.post, null, { uScene: src, uB1: RT.b1a, uB2: RT.b2a, uWeb: TEX.web, uRes: [W, H], uExp: exp * 2.3, uSeed: seed, uNoise: 1.15, uWebI: web, uMoth: moth });
      octx.drawImage(cvGL, 0, 0);
      drawOSD(octx, st);
      return out;
    },
  };
  void S2;
})();
