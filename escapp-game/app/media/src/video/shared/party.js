/* La salle de la soirée Synergex (Domaine de la Colombière), commune aux trois vidéos filmées au téléphone :
 * grande salle de château (pierre, poutres, lustres), petite scène et pupitre, bannière, régie du DJ,
 * piste de danse à dalles LED, buffet avec fontaine à chocolat, boule à facettes, brume de machine à fumée.
 * Foule de dos par répétition de cellules ; jusqu’à 4 personnages animés (squelettes de rig.js).
 * Sortie : rgb = radiance linéaire, a = profondeur (pour la mise au point du téléphone). */
(function () {
  const FS = `#version 300 es
precision highp float;
${GLSL.common}
out vec4 O;
uniform vec2 uRes; uniform vec3 uCam; uniform mat3 uCamR; uniform float uFovY; uniform float uT, uSeed;
uniform vec4 uSpotP[8]; uniform vec4 uSpotD[8]; uniform vec3 uSpotC[8]; // p.w = intensité, d.w = cos(demi-angle)
uniform float uHaze, uAmb, uBall, uBallSpin, uFloor, uFloorBeat, uChand, uCrowd, uCrowdZ0, uCrowdZ1, uCrowdX, uCrowdPhones, uStrobe, uCrowdDance;
uniform vec3 uJ0[16]; uniform vec3 uJ1[16]; uniform vec3 uJ2[16]; uniform vec3 uJ3[16];
uniform vec4 uFigOn; uniform vec4 uFigStyle[4];
uniform vec3 uFigCol[24];
uniform vec4 uProp[4];      // accessoires : micro, verre, téléphone (position, type)
uniform vec4 uFount;        // fontaine à chocolat : position (x, y, z), échelle
uniform vec4 uBucket;       // seau à glace au premier plan (repère caméra) : position, rayon
uniform sampler2D uBanner;  // texte de la bannière et de la plaque du pupitre
uniform float uDebug;

const vec3 BALL = vec3(0.0, 5.6, 10.0);
float gFP = 0.001;
float fn3(vec3 p, float f) { return mix(0.5, vnoise(p * f), clamp(1.6 - gFP * f * 3.2, 0.0, 1.0)); }
float fn2(vec2 p, float f) { return mix(0.5, vnoise2(p * f), clamp(1.6 - gFP * f * 3.2, 0.0, 1.0)); }

// ——————————————————————————————————— personnages principaux
// matériaux : 100 + 10*k + partie (0 haut, 1 bas, 2 peau, 3 cheveux, 4 cravate, 5 extra : tablier, lunettes, chaîne)
vec2 figure(vec3 p, vec3 J[16], int k, vec4 st) {
  float base = 100.0 + 10.0 * float(k);
  vec3 fw = normalize(cross(J[13] - J[10], vec3(0.0, 1.0, 0.0))) * -1.0; // avant du personnage
  vec3 rt = normalize(J[13] - J[10]);
  vec3 up = normalize(J[1] - J[3]);
  float hd = sdEll(p - J[0], vec3(0.085, 0.11, 0.1));
  // cheveux : 0 courts, 1 bouclés volumineux (perruque), 2 carré, 3 plaqués, 4 raie sur le côté
  float hair;
  if (st.x < 0.5) hair = sdEll(p - J[0] - up * 0.04 + fw * 0.012, vec3(0.092, 0.08, 0.1));
  else if (st.x < 1.5) hair = sdSph(p - J[0] - up * 0.03 + fw * 0.02, 0.15) + 0.03 * (vnoise(p * 60.0) - 0.5);
  else if (st.x < 2.5) hair = sdEll(p - J[0] - up * 0.01 + fw * 0.015, vec3(0.115, 0.11, 0.115));
  else hair = sdEll(p - J[0] - up * 0.035 + fw * 0.02, vec3(0.088, 0.07, 0.098));
  hair = max(hair, -sdEll(p - J[0] + fw * 0.06 - up * 0.02, vec3(0.08, 0.09, 0.06))); // dégage le visage
  float neck = sdCap(p, J[1], J[0], 0.048);
  float torso = sdCone2(p, J[2], J[3], 0.17, 0.155);
  float sh = sdCap(p, J[4], J[7], 0.075);
  float upa = min(sdCone2(p, J[4], J[5], 0.06, 0.048), sdCone2(p, J[7], J[8], 0.06, 0.048));
  float loa = min(sdCone2(p, J[5], J[6], 0.047, 0.038), sdCone2(p, J[8], J[9], 0.047, 0.038));
  float hands = min(sdSph(p - J[6], 0.045), sdSph(p - J[9], 0.045));
  float legs = min(min(sdCone2(p, J[10], J[11], 0.085, 0.062), sdCone2(p, J[13], J[14], 0.085, 0.062)), min(sdCone2(p, J[11], J[12], 0.06, 0.045), sdCone2(p, J[14], J[15], 0.06, 0.045)));
  legs = smin(legs, sdCone2(p, J[3], (J[10] + J[13]) * 0.5, 0.16, 0.13), 0.05);
  float feet = min(sdCap(p, J[12] - vec3(0.0, 0.04, 0.0), J[12] - vec3(0.0, 0.05, 0.0) + fw * 0.16, 0.045), sdCap(p, J[15] - vec3(0.0, 0.04, 0.0), J[15] - vec3(0.0, 0.05, 0.0) + fw * 0.16, 0.045));
  float top = smin(smin(torso, sh, 0.06), upa, 0.03);
  vec2 r = vec2(hd, base + 2.0);
  r = U(r, vec2(hair, base + 3.0));
  r = U(r, vec2(neck, base + 2.0));
  r = U(r, vec2(top, base + 0.0));
  r = U(r, vec2(loa, st.w > 1.5 ? base + 0.0 : base + 2.0)); // manches longues (costume) ou avant-bras nus
  r = U(r, vec2(hands, base + 2.0));
  r = U(r, vec2(legs, base + 1.0));
  r = U(r, vec2(feet, 24.0));
  // cravate : 1 au cou, 2 nouée sur le front, 3 desserrée
  if (st.z > 0.5 && st.z < 1.5) r = U(r, vec2(sdCone2(p, J[1] + fw * 0.07 - up * 0.02, mix(J[2], J[3], 0.55) + fw * 0.16, 0.022, 0.034) , base + 4.0));
  if (st.z > 2.5) r = U(r, vec2(sdCone2(p, J[1] + fw * 0.1 - up * 0.05, mix(J[2], J[3], 0.35) + fw * 0.17 + rt * 0.04, 0.02, 0.03), base + 4.0));
  if (st.z > 1.5 && st.z < 2.5) {
    vec3 q = p - J[0] - up * 0.045;
    float band = max(abs(length(q - up * dot(q, up)) - 0.1), abs(dot(q, up)) - 0.03) - 0.008;
    float tails = sdCone2(p, J[0] + up * 0.04 - fw * 0.1, J[0] - up * 0.12 - fw * 0.2 + rt * 0.05, 0.02, 0.028);
    r = U(r, vec2(min(band, tails), base + 4.0));
  }
  // tablier (Max à 20:45) : plaque devant le buste et les cuisses
  if (st.w > 0.5 && st.w < 1.5) {
    vec3 a0 = mix(J[2], J[3], 0.2) + fw * 0.15, a1 = mix(J[11], J[14], 0.5) + fw * 0.12;
    float ap = sdCone2(p, a0, a1, 0.06, 0.2);
    ap = max(ap, -dot(p - mix(J[2], J[3], 0.5), fw) + 0.1);
    r = U(r, vec2(ap, base + 5.0));
  }
  // lunettes rondes ou en cœur
  if (st.y > 0.5) {
    vec3 c0 = J[0] + fw * 0.088 + up * 0.012;
    float g = min(abs(length(p - c0 - rt * 0.035) - 0.024), abs(length(p - c0 + rt * 0.035) - 0.024)) - 0.004;
    if (st.y > 1.5) { c0 += up * 0.11 - fw * 0.03; g = min(length(p - c0 - rt * 0.04) - 0.03, length(p - c0 + rt * 0.04) - 0.03); }
    r = U(r, vec2(g, base + 5.0));
  }
  return r;
}

// ——————————————————————————————————— foule de dos (répétition de cellules)
vec2 crowd(vec3 p) {
  if (uCrowd < 0.5) return vec2(1e9, 0.0);
  float cs = 0.78;
  vec2 cid = floor(p.xz / cs);
  vec2 r = vec2(1e9, 0.0);
  for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) {
    vec2 c = cid + vec2(float(i), float(j)) - vec2(step(fract(p.x / cs), 0.5), step(fract(p.z / cs), 0.5));
    vec2 cen = (c + 0.5) * cs;
    if (cen.y < uCrowdZ0 || cen.y > uCrowdZ1 || abs(cen.x) > uCrowdX) continue;
    float h = h21(c);
    if (h < 0.22) continue;  // places vides
    vec2 off = (h22(c + 3.1) - 0.5) * 0.22;
    float H = 1.55 + 0.38 * h21(c + 7.7);
    vec3 b = vec3(cen.x + off.x, 0.0, cen.y + off.y);
    vec3 q = p - b;
    float yaw = (h21(c + 1.3) - 0.5) * 1.2 + 0.18 * sin(uT * (0.6 + h) + h * 30.0);
    q.xz = rot(yaw) * q.xz;
    float k = H / 1.75;
    float sway = 0.025 * sin(uT * (1.5 + h) + h * 9.0);
    q.x -= sway * q.y;
    q.y += uCrowdDance * 0.05 * abs(sin(uT * 6.2832 + h * 3.0));
    q.xz = rot(uCrowdDance * 0.5 * sin(uT * 3.1416 + h * 20.0)) * q.xz;
    float hd = sdEll(q - vec3(0.0, 1.62 * k, 0.0), vec3(0.085, 0.105, 0.095) * k);
    float hairT = h21(c + 5.5);
    float hair = hairT < 0.45 ? sdEll(q - vec3(0.0, 1.66 * k, -0.01), vec3(0.092, 0.085, 0.1) * k)
               : hairT < 0.75 ? sdEll(q - vec3(0.0, 1.55 * k, -0.04), vec3(0.11, 0.2, 0.09) * k)
               : sdSph(q - vec3(0.0, 1.7 * k, -0.06), 0.08 * k);
    float body = sdCone2(q, vec3(0.0, 1.38 * k, 0.0), vec3(0.0, 0.85 * k, 0.0), 0.2 * k, 0.16 * k);
    body = smin(body, sdCap(q, vec3(-0.19 * k, 1.38 * k, 0.0), vec3(0.19 * k, 1.38 * k, 0.0), 0.07 * k), 0.06);
    body = smin(body, sdCap(q, vec3(0.0, 1.45 * k, 0.0), vec3(0.0, 1.58 * k, 0.0), 0.05 * k), 0.03);
    float arms = min(sdCap(q, vec3(-0.22 * k, 1.36 * k, 0.0), vec3(-0.25 * k, 0.9 * k, 0.06), 0.05 * k), sdCap(q, vec3(0.22 * k, 1.36 * k, 0.0), vec3(0.24 * k, 0.92 * k, 0.08), 0.05 * k));
    // quelques bras levés avec un téléphone (écran allumé)
    float ph = h21(c + 9.9);
    float phone = 1e9;
    if (ph < uCrowdPhones) {
      vec3 hand = vec3(0.12 * k, 1.85 * k, 0.12);
      arms = min(arms, sdCap(q, vec3(0.22 * k, 1.36 * k, 0.0), hand, 0.048 * k));
      phone = sdBox(q - hand - vec3(0.0, 0.09, 0.03), vec3(0.036, 0.075, 0.005));
    }
    float legs = sdCone2(q, vec3(0.0, 0.85 * k, 0.0), vec3(0.0, 0.05, 0.0), 0.16 * k, 0.12 * k);
    float id = 50.0 + floor(h21(c + 2.2) * 6.0);
    vec2 rr = vec2(min(min(body, arms), legs), id);
    rr = U(rr, vec2(hd, 48.0));
    rr = U(rr, vec2(hair, 49.0 + step(0.6, h21(c + 4.4)) * 0.5));
    rr = U(rr, vec2(phone, 47.0));
    r = U(r, rr);
  }
  return r;
}

// ——————————————————————————————————— la salle
vec2 room(vec3 p) {
  // sol (parquet), murs de pierre, plafond à poutres
  vec2 r = vec2(p.y, 1.0);
  r = U(r, vec2(9.0 - abs(p.x), 2.0));
  r = U(r, vec2(18.6 - p.z, 2.0));
  r = U(r, vec2(p.z + 5.0, 2.0));
  r = U(r, vec2(6.6 - p.y, 3.0));
  vec3 bq = p; bq.z = mod(p.z, 3.0) - 1.5;
  r = U(r, vec2(sdBox(bq - vec3(0.0, 6.35, 0.0), vec3(9.0, 0.22, 0.16)), 4.0));
  // piste LED (dalles)
  r = U(r, vec2(sdBox(p - vec3(0.0, 0.03, 10.5), vec3(3.0, 0.03, 2.5)), 5.0));
  // scène, pupitre, bannière
  r = U(r, vec2(sdBox(p - vec3(0.0, 0.3, 16.3), vec3(5.2, 0.3, 2.3)), 6.0));
  r = U(r, vec2(sdBox(p - vec3(-5.6, 0.15, 14.6), vec3(0.4, 0.15, 0.5)), 6.0));  // marche
  r = U(r, vec2(sdRBox(p - vec3(1.3, 1.17, 14.9), vec3(0.32, 0.55, 0.22), 0.02), 7.0));
  r = U(r, vec2(sdBox(p - vec3(0.0, 3.4, 18.45), vec3(4.6, 1.3, 0.05)), 8.0));
  // régie du DJ, enceintes
  r = U(r, vec2(sdRBox(p - vec3(6.6, 0.55, 12.8), vec3(1.2, 0.55, 0.45), 0.03), 9.0));
  r = U(r, vec2(sdRBox(vec3(abs(p.x) - 4.3, p.y - 1.6, p.z - 15.6), vec3(0.3, 1.0, 0.3), 0.03), 10.0));
  // buffet le long du mur gauche, fontaine à chocolat
  r = U(r, vec2(sdBox(p - vec3(-7.6, 0.45, 6.0), vec3(0.55, 0.45, 4.0)), 11.0));
  if (uFount.w > 0.0) {
    vec3 f = (p - uFount.xyz) / uFount.w;
    float fo = sdCylY(f - vec3(0.0, 0.08, 0.0), 0.16, 0.08);
    fo = min(fo, sdCylY(f - vec3(0.0, 0.45, 0.0), 0.03, 0.35));
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float y = 0.25 + fi * 0.22, rr = 0.22 - fi * 0.055;
      fo = min(fo, sdCone2(f, vec3(0.0, y, 0.0), vec3(0.0, y + 0.06, 0.0), rr * 0.4, rr));
      // rideau de chocolat qui coule sous chaque étage
      float cur = abs(length(f.xz) - rr) - 0.006 - 0.004 * sin(f.y * 40.0 - uT * 8.0 + atan(f.x, f.z) * 7.0);
      cur = max(cur, max(f.y - y, y - 0.22 - f.y));
      fo = min(fo, cur);
    }
    r = U(r, vec2(fo * uFount.w, 12.0));
  }
  // lustres
  vec3 cq = p - vec3(0.0, 5.3, 0.0); cq.x = abs(cq.x) - 4.0; cq.z = mod(p.z + 2.0, 8.0) - 4.0;
  r = U(r, vec2(sdEll(cq, vec3(0.55, 0.32, 0.55)), 13.0));
  // boule à facettes
  r = U(r, vec2(sdSph(p - BALL, 0.3), 14.0));
  // fenêtres hautes (rideaux) sur le mur droit
  return r;
}

vec2 map(vec3 p) {
  vec2 r = room(p);
  vec2 cr = crowd(p);
  r = U(r, cr);
  if (uFigOn.x > 0.5 && length(p - uJ0[3]) < 1.4) r = U(r, figure(p, uJ0, 0, uFigStyle[0]));
  if (uFigOn.y > 0.5 && length(p - uJ1[3]) < 1.4) r = U(r, figure(p, uJ1, 1, uFigStyle[1]));
  if (uFigOn.z > 0.5 && length(p - uJ2[3]) < 1.4) r = U(r, figure(p, uJ2, 2, uFigStyle[2]));
  if (uFigOn.w > 0.5 && length(p - uJ3[3]) < 1.4) r = U(r, figure(p, uJ3, 3, uFigStyle[3]));
  for (int i = 0; i < 4; i++) {
    vec4 pr = uProp[i];
    if (pr.w < 0.5) continue;
    if (pr.w < 1.5) r = U(r, vec2(min(sdCap(p, pr.xyz, pr.xyz - vec3(0.0, 0.16, 0.03), 0.018), sdSph(p - pr.xyz, 0.03)), 15.0)); // micro
    else if (pr.w < 2.5) r = U(r, vec2(sdCylY(p - pr.xyz, 0.035, 0.07), 16.0));                                            // verre
  }
  // seau à glace et goulot de bouteille juste devant l’objectif (repère caméra)
  if (uBucket.w > 0.0) {
    vec3 q = transpose(uCamR) * (p - uCam);
    float bu = max(sdCylY(vec3(q.x - uBucket.x, q.y - uBucket.y, q.z - uBucket.z), uBucket.w, 0.25), -sdCylY(vec3(q.x - uBucket.x, q.y - uBucket.y - 0.05, q.z - uBucket.z), uBucket.w - 0.01, 0.25));
    r = U(r, vec2(bu, 17.0));
    r = U(r, vec2(sdCone2(q, vec3(uBucket.x - 0.02, uBucket.y + 0.1, uBucket.z + 0.03), vec3(uBucket.x - 0.04, uBucket.y + 0.4, uBucket.z + 0.02), 0.04, 0.014), 18.0));
  }
  return r;
}

vec3 nrm(vec3 p, float e) {
  vec2 k = vec2(1.0, -1.0);
  return normalize(k.xyy * map(p + k.xyy * e).x + k.yyx * map(p + k.yyx * e).x + k.yxy * map(p + k.yxy * e).x + k.xxx * map(p + k.xxx * e).x);
}

// motif de la boule à facettes projeté dans la salle : petites taches qui tournent
float ballDots(vec3 p) {
  vec3 d = normalize(p - BALL);
  d.xz = rot(uBallSpin) * d.xz;
  float th = acos(clamp(d.y, -1.0, 1.0)), ph = atan(d.z, d.x);
  vec2 g = vec2(ph * 9.0, th * 18.0);
  vec2 f = fract(g) - 0.5;
  float on = step(0.78, h21(floor(g)));
  return on * smoothstep(0.22, 0.08, length(f));
}

vec3 dalle(vec3 p) {
  vec2 g = floor((p.xz - vec2(-3.0, 8.0)) / 0.5);
  float h = h21(g + floor(uT * 2.0 + uFloorBeat));
  vec3 c = h < 0.25 ? vec3(1.0, 0.15, 0.6) : h < 0.5 ? vec3(0.2, 0.4, 1.0) : h < 0.75 ? vec3(1.0, 0.7, 0.1) : vec3(0.6, 0.15, 1.0);
  vec2 f = abs(fract((p.xz - vec2(-3.0, 8.0)) / 0.5) - 0.5);
  return c * smoothstep(0.5, 0.42, max(f.x, f.y)) * (0.4 + 0.6 * step(0.35, fract(h * 7.0)));
}

vec3 material(float m, vec3 p, vec3 n, out float spec, out vec3 emit) {
  spec = 0.0; emit = vec3(0.0);
  if (m < 1.5) { // parquet
    vec2 g = vec2(p.x * 1.4 + floor(p.z * 5.0) * 0.37, p.z * 5.0);
    float k = clamp(1.6 - gFP * 5.0 * 3.2, 0.0, 1.0);
    vec3 c = vec3(0.32, 0.19, 0.1) * (0.7 + 0.5 * mix(0.5, h21(floor(g)), k)) * (0.85 + 0.3 * fn2(p.xz * vec2(8.0, 1.0), 4.0));
    spec = 0.4;
    return c;
  }
  if (m < 2.5) { // pierre
    vec2 g = vec2((p.x + p.z) * 2.2, p.y * 3.6); g.x += floor(g.y) * 0.5;
    vec2 f = abs(fract(g) - 0.5);
    float k = clamp(1.6 - gFP * 3.6 * 3.2, 0.0, 1.0);
    float j = mix(0.1, smoothstep(0.44, 0.49, max(f.x, f.y)), k);
    return vec3(0.55, 0.47, 0.37) * (0.75 + 0.35 * fn3(p, 3.0)) * (1.0 - 0.4 * j);
  }
  if (m < 3.5) return vec3(0.4, 0.37, 0.33);
  if (m < 4.5) return vec3(0.16, 0.1, 0.06);
  if (m < 5.5) { spec = 0.8; emit = dalle(p) * uFloor; return vec3(0.03); }
  if (m < 6.5) return vec3(0.03);
  if (m < 7.5) { // pupitre en bois, plaque du logo
    vec3 c = vec3(0.3, 0.17, 0.08) * (0.8 + 0.4 * fn3(p * vec3(1.0, 6.0, 1.0), 8.0));
    if (p.z < 14.69 && abs(p.x - 1.3) < 0.22 && abs(p.y - 1.35) < 0.12) { vec4 t = texture(uBanner, vec2(0.5 + (p.x - 1.3) / 0.44, 0.08 + (p.y - 1.23) / 0.24 * 0.12)); c = mix(vec3(0.85), vec3(0.15, 0.1, 0.4), t.g); spec = 0.5; }
    return c;
  }
  if (m < 8.5) { // bannière
    vec4 t = texture(uBanner, vec2(0.5 + p.x / 9.2, 0.25 + (p.y - 2.1) / 2.6 * 0.75));
    return mix(vec3(0.05, 0.02, 0.09), vec3(0.95, 0.8, 0.2), t.r) + vec3(0.6, 0.2, 0.8) * t.b;
  }
  if (m < 9.5) { emit = vec3(0.2, 0.4, 1.0) * 0.6 * step(0.9, fract(p.x * 6.0 + uT)) * step(1.0, p.y); return vec3(0.04); }
  if (m < 10.5) return vec3(0.02);
  if (m < 11.5) return vec3(0.6, 0.57, 0.52) * (0.9 + 0.2 * fn3(p, 12.0)); // nappe ivoire
  if (m < 12.5) { spec = 1.2; vec3 c = vec3(0.16, 0.07, 0.03); if (length(p.xz - uFount.xz) > 0.2 * uFount.w) c = vec3(0.55); return c; }
  if (m < 13.5) { emit = vec3(1.0, 0.72, 0.4) * uChand * (0.6 + 0.4 * step(0.7, h31(floor(p * 30.0)))); return vec3(0.6); }
  if (m < 14.5) { spec = 2.0; emit = vec3(0.6) * step(0.8, h31(floor(p * 40.0 + uBallSpin))) * uBall; return vec3(0.4); }
  if (m < 15.5) return vec3(0.04);
  if (m < 16.5) { spec = 1.5; return vec3(0.25, 0.22, 0.12); }
  if (m < 17.5) { spec = 1.8; return vec3(0.55) * (0.8 + 0.3 * fn3(p, 50.0)); }   // seau inox, buée
  if (m < 18.5) { spec = 1.0; return vec3(0.05, 0.12, 0.06); }                     // goulot vert
  if (m < 24.5) return vec3(0.03);
  if (m < 47.5) { emit = vec3(0.7, 0.8, 1.0) * 0.7; return vec3(0.1); }        // écran de téléphone
  if (m < 48.5) return vec3(0.55, 0.36, 0.26);                                  // peau (foule)
  if (m < 49.25) return vec3(0.05, 0.035, 0.03);                                // cheveux bruns
  if (m < 49.75) return vec3(0.25, 0.17, 0.08);                                 // cheveux clairs
  if (m < 56.5) { // vêtements de la foule : sombres, quelques couleurs
    float i = m - 50.0;
    vec3 c = i < 1.0 ? vec3(0.04) : i < 2.0 ? vec3(0.08, 0.08, 0.12) : i < 3.0 ? vec3(0.25, 0.05, 0.07) : i < 4.0 ? vec3(0.6, 0.6, 0.62) : i < 5.0 ? vec3(0.1, 0.15, 0.1) : vec3(0.5, 0.35, 0.1);
    if (i > 4.5) spec = 1.2; // paillettes
    return c * 0.55 * (0.85 + 0.3 * fn3(p, 25.0));
  }
  if (m >= 100.0) {
    int k = int(floor((m - 100.0) / 10.0));
    int part = int(m - 100.0 - float(k) * 10.0 + 0.5);
    vec3 c = uFigCol[k * 6 + min(part, 5)];
    if (part == 5) spec = 0.8;
    if (part == 0 || part == 1) c *= 0.85 + 0.3 * fn3(p, 22.0);
    if (part == 3) c *= 0.8 + 0.4 * fn3(p, 70.0);
    return c;
  }
  return vec3(0.2);
}

vec3 shade(vec3 p, vec3 n, vec3 rd, float m, float t) {
  float spec; vec3 emit;
  vec3 a = material(m, p, n, spec, emit);
  vec3 v = -rd;
  vec3 L = vec3(uAmb) * a * (0.6 + 0.4 * n.y);
  for (int i = 0; i < 8; i++) {
    vec4 sp = uSpotP[i];
    if (sp.w <= 0.0) continue;
    vec3 l = sp.xyz - p; float d = length(l); l /= d;
    float cone = smoothstep(uSpotD[i].w, mix(uSpotD[i].w, 1.0, 0.35), dot(-l, uSpotD[i].xyz));
    float nl = max(dot(n, l), 0.0);
    vec3 hv = normalize(l + v);
    L += uSpotC[i] * sp.w * cone * (a * nl + spec * 0.25 * pow(max(dot(n, hv), 0.0), 40.0)) / (d * d);
  }
  // lustres (lumière chaude douce)
  vec3 lc = vec3(sign(p.x) * 4.0, 5.1, (floor((p.z + 2.0) / 8.0) + 0.5) * 8.0 - 2.0);
  vec3 ll = lc - p; float dl = length(ll); ll /= dl;
  L += vec3(1.0, 0.7, 0.4) * uChand * 3.0 * a * max(dot(n, ll), 0.0) / (dl * dl + 1.0);
  // taches de la boule à facettes
  L += vec3(1.0, 0.95, 0.9) * uBall * 1.6 * ballDots(p) * a * max(dot(n, normalize(BALL - p)), 0.0);
  // lumière de la piste LED, par en dessous
  if (uFloor > 0.0 && p.y > 0.08) {
    vec3 fl = vec3(clamp(p.x, -3.0, 3.0), 0.05, clamp(p.z, 8.0, 13.0));
    float df = length(p - fl);
    L += vec3(0.7, 0.3, 0.9) * uFloor * 0.9 * a * max(-n.y * 0.5 + 0.5, 0.0) / (df * df + 0.6);
  }
  // flash stroboscopique (le DJ)
  L += vec3(1.0) * uStrobe * 4.0 * a * max(dot(n, normalize(vec3(6.0, 3.0, 13.0) - p)), 0.0) / (pow(length(vec3(6.0, 3.0, 13.0) - p), 2.0) + 1.0);
  return L + emit;
}

// brume : lumière des projecteurs diffusée le long du rayon (sans ombres)
vec3 haze(vec3 ro, vec3 rd, float tmax) {
  vec3 acc = vec3(0.0);
  float tm = min(tmax, 24.0);
  float dt = tm / 22.0;
  float j = h21(gl_FragCoord.xy + uSeed);
  for (int s = 0; s < 22; s++) {
    float t = (float(s) + j) * dt;
    vec3 p = ro + rd * t;
    float dens = uHaze * (0.7 + 0.6 * vnoise(p * 0.7 + vec3(uT * 0.15, 0.0, uT * 0.1)));
    for (int i = 0; i < 8; i++) {
      vec4 sp = uSpotP[i];
      if (sp.w <= 0.0) continue;
      vec3 l = sp.xyz - p; float d = length(l); l /= d;
      float cone = smoothstep(uSpotD[i].w, mix(uSpotD[i].w, 1.0, 0.2), dot(-l, uSpotD[i].xyz));
      acc += uSpotC[i] * sp.w * cone * dens / (d * d + 0.5) * dt * (i == 0 ? 0.04 : 1.0);
    }
  }
  return acc * 0.05;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / (0.5 * uRes.y);
  vec3 rd = normalize(uCamR * normalize(vec3(uv * tan(uFovY * 0.5), 1.0)));
  vec3 ro = uCam;
  float t = 0.02; vec2 h; bool hit = false;
  for (int i = 0; i < 160; i++) {
    h = map(ro + rd * t);
    if (h.x < 0.0006 * t) { hit = true; break; }
    t += h.x * 0.9;
    if (t > 40.0) break;
  }
  vec3 col = vec3(0.0);
  if (hit) {
    for (int k = 0; k < 3; k++) t += map(ro + rd * t).x * 0.9;
    vec3 p = ro + rd * t;
    gFP = t * tan(uFovY * 0.5) / (0.5 * uRes.y);
    vec3 n = nrm(p, 0.0008 * t + 0.0005);
    col = shade(p, n, rd, h.y, t);
    if (uDebug > 0.5) col = vec3(fract(h.y * 0.137), fract(h.y * 0.071), fract(h.y * 0.31));
  }
  col += haze(ro, rd, hit ? t : 40.0);
  O = vec4(col, hit ? t : 40.0);
}`;

  // Texture : bannière « SYNERGIE DISCO NIGHT » (r), plaque du pupitre (g), éclats (b)
  function bannerTex() {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
    const x = c.getContext("2d");
    x.fillStyle = "#000"; x.fillRect(0, 0, 1024, 512);
    x.fillStyle = "#f00";
    x.font = "900 92px 'DejaVu Sans', 'Inter', sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText("SYNERGIE", 512, 170);
    x.font = "900 78px 'DejaVu Sans', 'Inter', sans-serif";
    x.fillText("DISCO NIGHT", 512, 262);
    x.font = "600 30px 'DejaVu Sans', sans-serif";
    x.fillText("Synergex · Être mieux, ensemble", 512, 336);
    // étoiles et boules à facettes stylisées (bleu)
    x.fillStyle = "#00f";
    for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(40 + Math.random() * 944, 110 + Math.random() * 260, 2 + Math.random() * 5, 0, 7); x.fill(); }
    // plaque du pupitre (vert) en bas
    x.fillStyle = "#0f0";
    x.font = "800 40px 'DejaVu Sans', sans-serif";
    x.fillText("SYNERGEX", 512, 470);
    return c;
  }

  function create(gl, w, h) {
    const prog = GLK.program(gl, FS);
    const target = GLK.target(gl, w, h);
    const acc = [GLK.target(gl, w, h), GLK.target(gl, w, h)];
    const banner = GLK.image(gl, bannerTex(), { mipmap: true });
    const ACC = GLK.program(gl, `#version 300 es
precision highp float;
out vec4 O; uniform sampler2D uA, uB; uniform float uW; uniform vec2 uRes;
void main() { vec2 uv = gl_FragCoord.xy / uRes; vec4 b = texture(uB, uv); vec4 a = texture(uA, uv); O = vec4(a.rgb + b.rgb * uW, max(a.a, b.a * uW)); }`);
    /** Rend la scène ; `uf(k)` fournit les uniformes de la sous-image k (flou de bougé). */
    function render(uf, n = 1) {
      if (n <= 1) { GLK.draw(gl, prog, target, { ...uf(0), uRes: [w, h], uBanner: banner }); return target; }
      let a = acc[0], b = acc[1];
      gl.bindFramebuffer(gl.FRAMEBUFFER, a.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      for (let k = 0; k < n; k++) {
        GLK.draw(gl, prog, target, { ...uf(k), uRes: [w, h], uBanner: banner });
        GLK.draw(gl, ACC, b, { uA: a, uB: target, uW: 1 / n, uRes: [w, h] });
        [a, b] = [b, a];
      }
      return a;
    }
    return { render };
  }

  /** Matrice caméra (colonnes = axes x, y, z) à partir du cap, du tangage et du roulis. */
  function camMat(yaw, pitch, roll = 0) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    const fz = [sy * cp, sp, cy * cp];
    const fx = [cy, 0, -sy];
    const fy = [fz[1] * fx[2] - fz[2] * fx[1], fz[2] * fx[0] - fz[0] * fx[2], fz[0] * fx[1] - fz[1] * fx[0]];
    const fx2 = fx.map((v, i) => v * cr + fy[i] * sr);
    const fy2 = fy.map((v, i) => -fx[i] * sr + v * cr);
    return new Float32Array([...fx2, ...fy2, ...fz]);
  }
  /** Couleurs des personnages : haut, bas, peau, cheveux, cravate, extra (linéaire). */
  const lin = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.pow(v / 255, 2.2)); };
  const CAST = {
    max: { col: ["#f2f2ee", "#22283a", "#d9a07a", "#2a1a10", "#b0141c", "#f4f4f0"], style: [0, 0, 1, 1] },
    maxTee: { col: ["#f2f2ee", "#22283a", "#d9a07a", "#2a1a10", "#b0141c", "#f4f4f0"], style: [0, 0, 3, 0] },
    pdg: { col: ["#1d2a4a", "#1d2a4a", "#e0a07c", "#b9b6b0", "#6d2c91", "#ffffff"], style: [0, 0, 1, 2] },
    secu: { col: ["#0d0d10", "#101014", "#a8744e", "#0a0806", "#000000", "#000000"], style: [3, 0, 0, 2] },
    gaetan: { col: ["#9cb59a", "#a68a64", "#efc4a0", "#b0602e", "#b0141c", "#5a3a20"], style: [4, 1, 0, 2] },
    enzo: { col: ["#8e3fd6", "#8e3fd6", "#d79a70", "#121014", "#000000", "#e8c060"], style: [3, 0, 0, 2] },
    jojo: { col: ["#ff3fa4", "#3b3f8f", "#f2c6a6", "#c4562a", "#000000", "#ff7ac0"], style: [1, 2, 0, 0] },
  };
  function castUniforms(list) {
    const col = new Float32Array(72), style = new Float32Array(16);
    list.forEach((name, k) => {
      if (!name) return;
      const c = CAST[name];
      c.col.forEach((hx, i) => col.set(lin(hx), (k * 6 + i) * 3));
      style.set(c.style, k * 4);
    });
    return { uFigCol: col, uFigStyle: style };
  }
  window.PARTY = { create, camMat, castUniforms, CAST, lin };
})();
