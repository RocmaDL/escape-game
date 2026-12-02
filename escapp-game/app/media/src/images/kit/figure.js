// kit/figure.js : personnes et chat procéduraux pour les photos (dépend de kit/photo.js et kit/mem.js).
// Règle du projet : JAMAIS de visage net. Les figures sont pensées pour être vues de dos, de profil lointain,
// en contre-jour, floues, bougées ou coupées par le cadre ; elles se reconnaissent à leurs vêtements.
// Principe : chaque membre est une capsule (segment + rayon) ; on fusionne les capsules d’un même matériau
// (union douce), on tire un relief du champ de distance, puis on éclaire : lumière principale, liseré de
// contre-jour, flash frontal. Le résultat est un canvas avec alpha (sprite) à poser dans une scène.
(function () {
  const PH = window.PH, M = window.M;
  const F = (window.FIG = {});
  const lin = (c) => c.map((v) => M.LUT[Math.max(0, Math.min(255, v | 0))]);
  const toS = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(0, v), 1 / 2.4) - 0.055) * 255;

  // ——— Garde-robe des personnages (bible §2.8)
  F.CAST = {
    max: { skin: [226, 180, 148], hair: [52, 36, 26], hairKind: "messy", top: [240, 240, 236], topKind: "shirt", tie: [176, 22, 30], bottom: [34, 40, 58] },
    maxTshirt: { skin: [226, 180, 148], hair: [52, 36, 26], hairKind: "messy", top: [236, 236, 232], topKind: "tshirt", bottom: [34, 40, 58] },
    maxHoodie: { skin: [226, 180, 148], hair: [52, 36, 26], hairKind: "messy", top: [70, 74, 82], topKind: "hoodie", bottom: [50, 60, 90] },
    jojo: { skin: [240, 200, 170], hair: [196, 86, 42], hairKind: "curly", top: [255, 70, 160], topKind: "shirt", sequins: true, bottom: [58, 62, 140], hearts: true },
    jojoCasual: { skin: [240, 200, 170], hair: [196, 86, 42], hairKind: "curly", top: [255, 120, 170], topKind: "shirt", bottom: [58, 62, 110] },
    gaetan: { skin: [238, 200, 172], hair: [176, 96, 46], hairKind: "short", top: [156, 186, 160], topKind: "shirt", vest: [200, 180, 140], bottom: [166, 138, 100], glasses: "round" },
    camille: { skin: [232, 190, 155], hair: [47, 29, 20], hairKind: "bun", top: [79, 163, 168], topKind: "scrubs", bottom: [79, 163, 168] },
    camilleCoat: { skin: [232, 190, 155], hair: [47, 29, 20], hairKind: "bun", top: [230, 190, 40], topKind: "coat", bottom: [40, 44, 60] },
    brigitte: { skin: [240, 198, 166], hair: [184, 69, 47], hairKind: "curlyShort", top: [122, 92, 194], topKind: "blouse", bottom: [43, 47, 58] },
    bruno: { skin: [231, 177, 140], hair: [240, 210, 110], hairKind: "wig", top: [176, 22, 112], topKind: "dress", sequins: true, bottom: [176, 22, 112], heavy: 1.25 },
    guest: { skin: [220, 180, 150], hair: [40, 30, 25], hairKind: "short", top: [40, 40, 48], topKind: "shirt", bottom: [30, 30, 36] },
  };

  // ——— Poses : angles des bras (degrés, 0 = le long du corps, 90 = à l’horizontale vers l’extérieur, 180 = en l’air)
  // et des avant-bras (relatifs). Jambes : écart et flexion.
  const POSES = {
    stand: { la: [8, 6], ra: [8, 6], legs: [0.18, 0] },
    armsUp: { la: [160, 10], ra: [165, -12], legs: [0.3, 0] },
    oneUp: { la: [10, 20], ra: [160, -10], legs: [0.22, 0] },
    carry: { la: [28, -55], ra: [26, -50], legs: [0.3, 0.1] },
    walk: { la: [-14, 10], ra: [16, 18], legs: [0.35, 0.1] },
    dj: { la: [32, -28], ra: [38, -40], legs: [0.25, 0] },
    hold: { la: [10, 5], ra: [30, -80], legs: [0.2, 0] },
    wave: { la: [8, 6], ra: [130, -30], legs: [0.2, 0] },
  };
  F.POSES = POSES;

  // Distance à un segment.
  const segd = (px, py, ax, ay, bx, by, ra, rb = ra) => {
    const vx = bx - ax, vy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1)));
    return Math.hypot(px - ax - vx * t, py - ay - vy * t) - (ra + (rb - ra) * t);
  };
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

  // Squelette en « têtes » (1 = hauteur de tête ≈ 23 cm), origine aux pieds, y vers le haut.
  function skeleton(pose, heavy = 1) {
    const P = typeof pose === "string" ? POSES[pose] || POSES.stand : pose;
    const sh = 0.86 * heavy, arm = (side, [a, f]) => {
      const s = side, A = (a * Math.PI) / 180, Fa = ((a + f) * Math.PI) / 180;
      const x0 = s * sh, y0 = 5.7, l1 = 1.4, l2 = 1.3;
      const x1 = x0 + s * Math.sin(A) * l1, y1 = y0 - Math.cos(A) * l1;
      const x2 = x1 + s * Math.sin(Fa) * l2, y2 = y1 - Math.cos(Fa) * l2;
      return [[x0, y0], [x1, y1], [x2, y2]];
    };
    const [sp, bend] = P.legs;
    return { L: arm(-1, P.la), R: arm(1, P.ra), hipL: [-0.3 * heavy, 3.9], hipR: [0.3 * heavy, 3.9], kneeL: [-0.3 - sp * 0.5, 2.05 + bend], kneeR: [0.3 + sp * 0.5, 2.05], footL: [-0.32 - sp, 0.15], footR: [0.32 + sp, 0.15], heavy };
  }

  // Construit la liste des primitives : [type, params, matériau, couche]
  // matériaux : skin, hair, top, bottom, shoe, vest, apron, tie
  const hk0 = (L) => L.hairKind;
  function parts(o) {
    const k = skeleton(o.pose || "stand", o.heavy || o.look.heavy || 1), L = o.look, back = o.view !== "front";
    const P = [], cap = (a, b, ra, rb, mat, layer = 1) => P.push({ a, b, ra, rb: rb ?? ra, mat, layer });
    const longSleeve = !["tshirt", "dress", "scrubs"].includes(L.topKind) || o.sleeves === "long";
    // jambes
    const legMat = L.topKind === "dress" ? "top" : "bottom";
    for (const [h, kn, f] of [[k.hipL, k.kneeL, k.footL], [k.hipR, k.kneeR, k.footR]]) {
      cap(h, kn, 0.31 * k.heavy, 0.22, legMat, 1); cap(kn, f, 0.21, 0.15, legMat, 1);
      cap([f[0], 0.12], [f[0] + (back ? 0 : 0), 0.1], 0.17, 0.17, "shoe", 1);
    }
    // bassin, torse, épaules, cou, tête
    cap([-0.26 * k.heavy, 3.92], [0.26 * k.heavy, 3.92], 0.43 * k.heavy, null, legMat, 1);
    cap([0, 4.25], [0, 5.2], 0.56 * k.heavy, 0.66 * k.heavy, "top", 1);
    cap([-0.5 * k.heavy, 5.4], [0.5 * k.heavy, 5.4], 0.42 * k.heavy, null, "top", 1);
    cap([-0.78 * k.heavy, 5.66], [0.78 * k.heavy, 5.66], 0.27, null, "top", 1);
    // trapèzes : les épaules descendent vers le cou (sans eux, le torse se lit comme un tube de mannequin)
    for (const sg of [-1, 1]) cap([sg * 0.82 * k.heavy, 5.55], [sg * 0.2, 5.98], 0.3, 0.2, "top", 1);
    if (L.topKind === "dress") cap([0, 1.2], [0, 3.6], 0.95 * k.heavy, 0.62 * k.heavy, "top", 1);
    if (L.topKind === "coat") cap([0, 2.6], [0, 4.6], 0.85, 0.7, "top", 1);
    if (L.vest) { cap([0, 4.3], [0, 5.2], 0.6, 0.68, "vest", 1.5); cap([-0.5, 5.42], [0.5, 5.42], 0.44, null, "vest", 1.5); }
    cap([0, 6.05], [0, 6.45], 0.2, 0.2, "skin", 1);
    if (hk0(L) !== "wig") for (const sgn of [-1, 1]) P.push({ ell: [sgn * 0.37, 6.93, 0.08, 0.14], mat: "skin", layer: 2.05 });
    P.push({ ell: [0, 6.95, 0.37, 0.5], mat: back ? "hair" : "skin", layer: 2 });
    P.push({ ell: [0, 6.62, 0.28, 0.3], mat: back ? "hair" : "skin", layer: 2 });   // mâchoire : le menton se resserre (pas un œuf)
    // cheveux
    const hk = L.hairKind;
    if (hk === "bun") { P.push({ ell: [0, 7.05, 0.39, 0.5], mat: "hair", layer: 2.1, cut: back ? null : 7.15 }); P.push({ ell: [0, 7.55, 0.23, 0.2], mat: "hair", layer: 2.2 }); }
    else if (hk === "long") P.push({ ell: [0, 6.6, 0.46, 0.95], mat: "hair", layer: back ? 2.1 : 0.5 });
    else if (hk === "wig") P.push({ ell: [0, 6.55, 0.62, 1.05], mat: "hair", layer: back ? 2.1 : 0.5, fuzz: 0.1 });
    else if (hk === "curly" || hk === "curlyShort") P.push({ ell: [0, hk === "curly" ? 7.08 : 7.05, hk === "curly" ? 0.8 : 0.47, hk === "curly" ? 0.78 : 0.52], mat: "hair", layer: 2.1, fuzz: hk === "curly" ? 0.24 : 0.08, curly: true, cut: back ? null : 7.0 });
    else if (hk !== "bald") P.push({ ell: [0, 7.08, 0.4, 0.47], mat: "hair", layer: 2.1, fuzz: hk === "messy" ? 0.05 : 0.02, cut: back ? null : 7.02 });
    // bras (couche 0 = derrière le torse si le bras est baissé et vu de dos ? on garde devant, plus lisible)
    for (const side of [k.L, k.R]) {
      const [s, e, w] = side;
      cap(s, e, 0.25, 0.21, "top", 1.2);
      cap(e, w, 0.21, 0.16, longSleeve ? "top" : "skin", 1.2);
      const hx = w[0] + (w[0] - e[0]) * 0.22, hy = w[1] + (w[1] - e[1]) * 0.22;
      cap(w, [hx, hy], 0.15, 0.13, "skin", 1.25);
    }
    if (L.tie && !back) cap([0, 5.95], [0.02, 4.7], 0.09, 0.13, "tie", 1.6);
    if (o.apron && !back) cap([0, 3.0], [0, 5.0], 0.62, 0.66, "apron", 1.7);
    return { P, k };
  }

  // Rendu d’une personne. o : { look (fiche ou nom), pose, view: "back"|"front", h (px du canvas), light : { key: [x, y, z], keyColor, amb, ambColor,
  //   rim: [r, g, b], rimSide: -1|1|0 (0 = les deux), rimPow, flash (intensité), flashColor }, seed, motion, apron, sleeves }
  F.person = (o = {}) => {
    const look = typeof o.look === "string" ? F.CAST[o.look] : o.look || F.CAST.guest;
    o = { ...o, look };
    const Hpx = o.h || 900, unit = Hpx / 8.2, Wpx = Math.round(unit * 4.2);
    const c = M.cv(Wpx, Hpx), x = M.cx(c), img = x.createImageData(Wpx, Hpx), D = img.data;
    const { P } = parts(o);
    const ox = Wpx / 2, oy = Hpx - unit * 0.15;
    const Lt = o.light || {}, key = M.v3.norm(Lt.key || [-0.4, 0.5, 0.8]), keyC = lin(Lt.keyColor || [255, 245, 230]), amb = Lt.amb ?? 0.25, ambC = lin(Lt.ambColor || [200, 210, 230]);
    const rimC = Lt.rim ? lin(Lt.rim) : null, rimSide = Lt.rimSide ?? 0, rimPow = Lt.rimPow ?? 2.5, flash = Lt.flash || 0, flashC = lin(Lt.flashColor || [255, 248, 240]);
    const mats = {
      skin: lin(look.skin), hair: lin(look.hair), top: lin(look.top), bottom: lin(look.bottom || [40, 40, 50]), shoe: lin(look.shoe || [30, 28, 28]),
      vest: lin(look.vest || look.top), apron: lin([238, 236, 228]), tie: lin(look.tie || [170, 20, 30]),
    };
    const n1 = M.N((o.seed || 1) + 3), n2 = M.N((o.seed || 1) + 9), rr = PH.rng((o.seed || 1) + 5);
    const sdfAll = (lx, ly) => {
      // renvoie [distance, matériau, rayon local] de la couche la plus en avant qui contient le point
      let best = null;
      const groups = {};
      for (const p of P) {
        let d, r;
        if (p.ell) { const [cx, cy, rx, ry] = p.ell; d = (Math.hypot((lx - cx) / rx, (ly - cy) / ry) - 1) * Math.min(rx, ry); r = Math.min(rx, ry); if (p.fuzz) d += p.fuzz * PH.fbm(n2, lx * 6, ly * 6, 3); if (p.cut != null && ly < p.cut) d = Math.max(d, (p.cut - ly) * 2 - 0.0); }
        else { d = segd(lx, ly, p.a[0], p.a[1], p.b[0], p.b[1], p.ra, p.rb); r = Math.max(p.ra, p.rb); }
        const key = p.layer + ":" + p.mat;
        const g = groups[key];
        if (!g) groups[key] = { d, r, mat: p.mat, layer: p.layer };
        else { g.d = smin(g.d, d, 0.18); g.r = Math.max(g.r, r); }
      }
      // union de tout (silhouette) + couche visible la plus haute
      let dmin = 1e9;
      for (const k in groups) { const g = groups[k]; if (g.d < dmin) dmin = g.d; if (g.d < 0.0 && (!best || g.layer > best.layer)) best = g; }
      return [dmin, best ? best.mat : null, best ? best.r : 0.3, best ? best.d : dmin];
    };
    const e = 0.02;
    for (let y = 0; y < Hpx; y++) for (let X = 0; X < Wpx; X++) {
      const ly = (oy - (y + 0.5)) / unit;
      // posture : buste penché (lean) et tête inclinée (tilt), en cisaillement doux du repère
      const lx = (X + 0.5 - ox) / unit - (o.lean || 0) * Math.pow(Math.max(0, ly - 2) / 5, 1.5) - (o.tilt || 0) * Math.max(0, ly - 6.1);
      if (Math.abs(lx) > 2.1 || ly < -0.1 || ly > 8.1) continue;
      const [d, mat, rad, dl] = sdfAll(lx, ly);
      const cov = M.clamp(0.5 - (d * unit) / 1.2);
      if (cov <= 0) continue;
      // normale : gradient du champ de la couche visible
      const dx = sdfAll(lx + e, ly)[3] - sdfAll(lx - e, ly)[3], dy = sdfAll(lx, ly + e)[3] - sdfAll(lx, ly - e)[3];
      const depth = M.clamp(-dl / (rad * 0.9)), nz = Math.sqrt(Math.max(0.02, 1 - (1 - depth) ** 2));
      // plis du tissu / mèches : perturbation de la normale
      const m = mat || "top";
      const fold = m === "hair" ? 0.25 : m === "skin" ? 0.04 : 0.14;
      let nx = (dx / (2 * e)) * (1 - nz) + fold * PH.fbm(n1, lx * 3, ly * (m === "hair" ? 0.8 : 2.5), 3);
      let ny = (dy / (2 * e)) * (1 - nz) + fold * PH.fbm(n1, lx * 3 + 50, ly * 2.5, 3);
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; const nzz = nz / nl;
      let alb = mats[m] || mats.top;
      // motifs : paillettes, cheveux (mèches), tablier (logo)
      let spec = 0, shade = 1;
      // ——— détails (lavis flous, jamais de trait net) : visage dans l’ombre, cou, col, boutons, ceinture, étoffe
      {
        const front = o.view === "front", hx = lx / 0.37, hy = (ly - 6.95) / 0.5;
        if (m === "skin" && ly > 6.35) {
          shade *= 1 - 0.46 * M.clamp((hy - 0.05) / 0.8);                     // l’ombre des cheveux au front
          shade *= 1 - 0.3 * M.clamp((-0.4 - hy) / 0.6);                      // sous le menton
          const blob = (cx, cy, sx, sy, k) => k * Math.exp(-(((hx - cx) / sx) ** 2 + ((hy - cy) / sy) ** 2));
          if (front) { shade *= 1 - blob(-0.42, 0.1, 0.3, 0.2, 0.3) - blob(0.42, 0.1, 0.3, 0.2, 0.3) - blob(0, -0.38, 0.3, 0.14, 0.2); alb = [alb[0] * (1 + 0.1 * Math.exp(-(hx * hx + hy * hy) * 1.6)), alb[1], alb[2] * 0.96]; }
          shade *= 1 - 0.18 * M.clamp((Math.abs(hx) - 0.7) / 0.3);             // joues qui tournent dans l’ombre
        }
        if (m === "skin" && ly > 5.95 && ly <= 6.35) shade *= 0.62 + 0.3 * M.clamp((ly - 5.95) / 0.4);   // cou sous la mâchoire
        if (front && m === "top" && !look.sequins) {
          // col de chemise : deux rabats clairs de part et d’autre du cou, ou encolure ronde sombre (tee-shirt, blouse)
          if (look.topKind === "shirt" && ly > 5.72 && ly < 6.12 && Math.abs(lx) > 0.05 + (6.12 - ly) * 0.35 && Math.abs(lx) < 0.5) alb = alb.map((v, i) => Math.min(1, v * 0.5 + [0.45, 0.45, 0.43][i]));
          if (look.topKind !== "shirt" && ly > 5.8 && ly < 6.1 && Math.abs(lx) < 0.3) shade *= 0.7;
          if (look.topKind === "shirt" && Math.abs(lx) < 0.014 && ly > 3.95 && ly < 5.8) shade *= 0.72;   // patte de boutonnage
          if (look.topKind === "shirt") for (const by of [5.5, 5.1, 4.7, 4.3]) if (Math.hypot(lx, ly - by) < 0.04) { alb = alb.map((v) => Math.min(1, v * 1.25 + 0.05)); shade *= 0.9; }
        }
        if ((m === "bottom" || m === "top") && ly > 3.88 && ly < 4.08 && Math.abs(lx) < 0.6 * (look.heavy || 1) && front && look.topKind !== "dress") { alb = lin([46, 34, 26]); if (Math.abs(lx) < 0.07) { alb = lin([190, 170, 120]); spec = 1; } }   // ceinture
        if (m === "top" || m === "bottom") shade *= 0.93 + 0.14 * PH.fbm(n1, lx * 26 + 9, ly * 26, 2);    // trame de l’étoffe
        if (m === "bottom" && Math.abs(Math.abs(lx) - 0.3) < 0.012 && ly < 3.7) shade *= 0.85;             // pli du pantalon
      }
      if (m === "hair") {
        const curly = look.hairKind === "curly" || look.hairKind === "curlyShort" || look.hairKind === "wig";
        const st = curly ? 0.6 + 0.5 * Math.abs(Math.sin(lx * 22 + 3 * PH.fbm(n2, lx * 3, ly * 3, 2)) * Math.sin(ly * 22 + 3 * PH.fbm(n2, ly * 3, lx * 3, 2))) : 0.75 + 0.3 * Math.sin(lx * 40 + 4 * PH.fbm(n2, lx * 2, ly * 0.6, 2));
        alb = alb.map((v) => v * st); spec = 0.15;
      }
      if ((m === "top" || (m === "bottom" && look.topKind === "dress")) && look.sequins && rr() > 0.93) spec = 2 + rr() * 6;
      if (m === "skin") spec = 0.08;
      if (m === "apron" && o.apronLogo) { const ax = lx / 0.6, ay = (ly - 4.25) / 0.3; if (Math.hypot(ax, ay) < 1) alb = Math.hypot(ax, ay) > 0.82 ? lin([180, 20, 30]) : alb; }
      const kd = Math.max(0, nx * key[0] + ny * key[1] + nzz * key[2]);
      let r = shade * alb[0] * (amb * ambC[0] + kd * keyC[0]), g = shade * alb[1] * (amb * ambC[1] + kd * keyC[1]), b = shade * alb[2] * (amb * ambC[2] + kd * keyC[2]);
      if (rimC) {
        // liseré de contre-jour : seulement le long de la silhouette extérieure (pas aux recouvrements internes)
        const edge = M.clamp(1 + (d * unit) / (Lt.rimWidth ?? Math.max(4, unit * 0.12)));
        const gx = sdfAll(lx + e, ly)[0] - sdfAll(lx - e, ly)[0], gl = Math.abs(gx) + 1e-6;
        const side = rimSide === 0 ? 1 : M.clamp((gx / gl) * rimSide * 0.5 + 0.5);
        const rim = Math.pow(edge, rimPow * 0.6) * side;
        r += rimC[0] * rim; g += rimC[1] * rim; b += rimC[2] * rim;
      }
      if (flash) { const f = flash * Math.pow(nzz, 1.2); r += shade * alb[0] * flashC[0] * f; g += shade * alb[1] * flashC[1] * f; b += shade * alb[2] * flashC[2] * f; const sp = spec * Math.pow(nzz, 20) * flash; r += sp; g += sp; b += sp; }
      else if (spec > 1) { const sp = spec * 0.15 * kd; r += sp; g += sp; b += sp; }
      const i = (y * Wpx + X) * 4;
      D[i] = toS(r); D[i + 1] = toS(g); D[i + 2] = toS(b); D[i + 3] = 255 * cov;
    }
    x.putImageData(img, 0, 0);
    c.unit = unit; c.ox = ox; c.oy = oy;
    c.at = (lx, ly) => [ox + lx * unit, oy - ly * unit]; // repère local → pixels du canvas
    return c;
  };

  // Silhouette noire pure (contre-jour total), avec liseré optionnel : plus rapide.
  F.silhouette = (o = {}) => F.person({ ...o, light: { key: [0, 0, 1], keyColor: [0, 0, 0], amb: o.amb ?? 0.02, ambColor: [255, 255, 255], rim: o.rim, rimSide: o.rimSide ?? 0, rimPow: o.rimPow ?? 3 } });

  // ——— Buste en contre-jour (tête et épaules), tracé à la main plutôt qu’en capsules : silhouettes de foule
  // au premier plan, DJ devant un projecteur, personne devant une fenêtre. Le visage n’est jamais éclairé.
  // o : { w (px), hair: "curly"|"short"|"bun"|"long"|"wig", hairColor, fill (couleur du corps dans l’ombre), rim (couleur du liseré),
  //       rimWidth, rimSide (-1 gauche, 1 droite, 0 partout), headphones, turn (-1..1), shoulders (largeur relative), seed, arms ("down"|"up"|"desk") }
  F.bust = (o = {}) => {
    const w = o.w || 800, h = Math.round(w * (o.arms === "up" ? 1.7 : 1.15)), c = M.cv(w, h), x = M.cx(c), r = PH.rng(o.seed || 3), n = M.N((o.seed || 3) + 1);
    const cx = w / 2 + (o.turn || 0) * w * 0.04, hy = h - w * 0.78, hr = w * 0.13, sw = w * 0.46 * (o.shoulders || 1);
    // silhouette (corps + tête + cheveux) dans un Path2D
    const body = new Path2D();
    body.moveTo(cx - sw - w * 0.04, h + 5);
    body.bezierCurveTo(cx - sw, h - w * 0.32, cx - sw * 0.92, h - w * 0.5, cx - sw * 0.55, h - w * 0.53);
    body.bezierCurveTo(cx - w * 0.16, h - w * 0.56, cx - w * 0.085, h - w * 0.6, cx - w * 0.075, hy + hr * 0.9);
    body.lineTo(cx + w * 0.075, hy + hr * 0.9);
    body.bezierCurveTo(cx + w * 0.085, h - w * 0.6, cx + w * 0.16, h - w * 0.56, cx + sw * 0.55, h - w * 0.53);
    body.bezierCurveTo(cx + sw * 0.92, h - w * 0.5, cx + sw, h - w * 0.32, cx + sw + w * 0.04, h + 5);
    body.closePath();
    body.moveTo(cx + hr * 0.92, hy); body.ellipse(cx, hy, hr * 0.92, hr * 1.18, 0, 0, 7);
    if (o.arms === "up") { for (const sgn of [-1, 1]) { const ex = cx + sgn * sw * 1.0, ey = h - w * 0.95, hx = cx + sgn * sw * 0.78, hyy = h - w * 1.42;
      body.moveTo(cx + sgn * sw * 0.95, h - w * 0.48); body.quadraticCurveTo(cx + sgn * sw * 1.25, h - w * 0.75, ex + sgn * w * 0.07, ey); body.quadraticCurveTo(hx + sgn * w * 0.12, h - w * 1.15, hx + sgn * w * 0.06, hyy);
      body.lineTo(hx - sgn * w * 0.06, hyy); body.quadraticCurveTo(hx - sgn * w * 0.02, h - w * 1.15, ex - sgn * w * 0.07, ey); body.quadraticCurveTo(cx + sgn * sw * 0.8, h - w * 0.7, cx + sgn * sw * 0.45, h - w * 0.5); body.closePath();
      body.moveTo(hx + w * 0.075, hyy - w * 0.02); body.ellipse(hx, hyy - w * 0.03, w * 0.075, w * 0.09, 0, 0, 7); } }
    // cheveux : contour bosselé (boucles) ou lisse
    const hair = new Path2D(), kind = o.hair || "short";
    const HR = kind === "curly" || kind === "wig" ? hr * 1.55 : kind === "long" ? hr * 1.25 : hr * 1.08;
    const bump = kind === "curly" || kind === "wig" ? 0.16 : kind === "messy" ? 0.08 : 0.03;
    const top = hy - (kind === "bun" ? hr * 0.05 : hr * 0.12);
    for (let k = 0; k <= 120; k++) {
      const a = Math.PI + (k / 120) * Math.PI * (kind === "long" || kind === "wig" ? 2 : 1.02) - (kind === "long" || kind === "wig" ? 0 : 0.01);
      const rr = HR * (1 + bump * (0.6 * Math.sin(a * 9 + r() * 0.5) + PH.fbm(n, Math.cos(a) * 2, Math.sin(a) * 2, 3)));
      const X = cx + Math.cos(a) * rr * 0.95, Y = top + Math.sin(a) * rr * (kind === "long" || kind === "wig" ? 1.6 : 1.05) + (a > Math.PI * 2 ? 0 : 0);
      k ? hair.lineTo(X, Y) : hair.moveTo(X, Y);
    }
    hair.closePath();
    if (kind === "bun") { hair.moveTo(cx + hr * 0.58, top - hr * 1.25); hair.ellipse(cx + hr * 0.1, top - hr * 1.25, hr * 0.48, hr * 0.42, 0, 0, 7); }
    // masque des cheveux : boucles (nuage de petits cercles) ou forme lisse
    const hm = M.cv(w, h), hmx = M.cx(hm); hmx.fillStyle = "#fff";
    if (kind === "curly" || kind === "wig") {
      const R2 = hr * (kind === "wig" ? 1.75 : 1.6);
      for (let k = 0; k < 260; k++) { const a = Math.PI * (0.85 + r() * 1.3), d = Math.sqrt(r()) * R2 * 0.9, cr = hr * (0.18 + r() * 0.2); hmx.beginPath(); hmx.arc(cx + Math.cos(a) * d, hy - hr * 0.25 + Math.sin(a) * d * 0.92, cr, 0, 7); hmx.fill(); }
      if (kind === "wig") for (let k = 0; k < 120; k++) { const sgn = r() < 0.5 ? -1 : 1, yy = hy + r() * hr * 2.2, xx = cx + sgn * (hr * 0.8 + r() * hr * 0.7); hmx.beginPath(); hmx.arc(xx, yy, hr * (0.15 + r() * 0.15), 0, 7); hmx.fill(); }
    } else hmx.fill(hair);
    const bm = M.cv(w, h), bmx = M.cx(bm); bmx.fillStyle = "#fff"; bmx.fill(body); bmx.drawImage(hm, 0, 0);
    // remplissage sombre (corps + cheveux)
    const fill = o.fill || [16, 12, 18];
    x.drawImage(bm, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = M.rgba(fill); x.fillRect(0, 0, w, h); x.globalCompositeOperation = "source-over";
    if (o.hairColor) { const t = M.cv(w, h), tx = M.cx(t); tx.drawImage(hm, 0, 0); tx.globalCompositeOperation = "source-in"; tx.fillStyle = M.rgba(o.hairColor, o.hairShow ?? 0.35); tx.fillRect(0, 0, w, h); x.drawImage(t, 0, 0); }
    if (o.shirt) { x.save(); x.clip(body); const g = x.createLinearGradient(0, h - w * 0.55, 0, h); g.addColorStop(0, M.rgba(o.shirt, 0.0)); g.addColorStop(1, M.rgba(o.shirt, o.shirtShow ?? 0.25)); x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore(); }
    // liseré : lueur intérieure le long du contour extérieur (masque × (1 − masque flouté)), plus forte sur les cheveux
    if (o.rim) {
      const rimW = o.rimWidth || w * 0.018, side = o.rimSide || 0;
      const g = M.cv(w, h), gx = M.cx(g);
      gx.drawImage(bm, 0, 0);
      const bl = M.cv(w, h), bx = M.cx(bl); bx.filter = `blur(${rimW}px)`; bx.drawImage(bm, 0, 0);
      gx.globalCompositeOperation = "destination-out"; gx.drawImage(bl, 0, 0); gx.drawImage(bl, 0, 0);
      gx.globalCompositeOperation = "source-in"; gx.fillStyle = M.rgba(o.rim, 1); gx.fillRect(0, 0, w, h);
      gx.globalCompositeOperation = "source-over";
      // cheveux : la lumière traverse les boucles du bord
      const hb = M.cv(w, h), hbx = M.cx(hb); hbx.drawImage(hm, 0, 0); const hb2 = M.cv(w, h), hb2x = M.cx(hb2); hb2x.filter = `blur(${rimW * 2.5}px)`; hb2x.drawImage(hm, 0, 0);
      hbx.globalCompositeOperation = "destination-out"; hbx.drawImage(hb2, 0, 0); hbx.globalCompositeOperation = "source-in"; hbx.fillStyle = M.rgba(o.rim, 0.8); hbx.fillRect(0, 0, w, h);
      gx.drawImage(hb, 0, 0);
      if (side) { gx.globalCompositeOperation = "destination-in"; const sg = gx.createLinearGradient(0, 0, w, 0); sg.addColorStop(side < 0 ? 0 : 1, "rgba(0,0,0,1)"); sg.addColorStop(0.5, "rgba(0,0,0,.25)"); sg.addColorStop(side < 0 ? 1 : 0, "rgba(0,0,0,0)"); gx.fillStyle = sg; gx.fillRect(0, 0, w, h); gx.globalCompositeOperation = "source-over"; }
      x.save(); x.globalCompositeOperation = "source-atop"; x.filter = `blur(${rimW * 0.6}px)`; x.drawImage(g, 0, 0); x.filter = "none"; x.globalAlpha = 0.7; x.drawImage(g, 0, 0); x.restore();
      // halo extérieur léger autour des cheveux
      x.save(); x.globalCompositeOperation = "destination-over"; x.globalAlpha = 0.45; x.filter = `blur(${rimW * 1.6}px)`; const hg = M.cv(w, h), hx = M.cx(hg); hx.drawImage(hm, 0, 0); hx.globalCompositeOperation = "source-in"; hx.fillStyle = M.rgba(o.rim, 0.7); hx.fillRect(0, 0, w, h); x.drawImage(hg, 0, 0); x.restore();
    }
    if (o.headphones) {
      x.save(); x.strokeStyle = "#08080a"; x.lineWidth = hr * 0.22; x.beginPath(); x.arc(cx, hy - hr * 0.05, HR * 1.0, Math.PI * 1.1, Math.PI * 1.9); x.stroke();
      for (const sgn of [-1, 1]) { x.fillStyle = "#0a0a0c"; x.beginPath(); x.ellipse(cx + sgn * HR * 0.92, hy + hr * 0.15, hr * 0.32, hr * 0.42, 0, 0, 7); x.fill(); if (o.rim) { x.strokeStyle = M.rgba(o.rim, 0.6); x.lineWidth = 2; x.beginPath(); x.ellipse(cx + sgn * HR * 0.92, hy + hr * 0.15, hr * 0.32, hr * 0.42, 0, sgn > 0 ? -1.2 : 2.0, sgn > 0 ? 1.0 : 4.2); x.stroke(); } }
      x.restore();
    }
    c.head = [cx, hy, hr];
    return c;
  };

  // Queue de chat seule (qui entre dans le cadre) : poils le long d’une courbe, bandes tigrées.
  F.tail = (ctx, pts, width = 60, { seed = 5, color = [200, 122, 64], dark = [128, 64, 30], light = 1 } = {}) => {
    const r = PH.rng(seed), n = 400, P = [];
    const bez = (t) => { const [a, b, c, d] = pts, u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
    for (let i = 0; i <= n; i++) P.push(bez(i / n));
    ctx.save(); ctx.lineCap = "round";
    for (let k = 0; k < 9000; k++) {
      const t = r(), i = Math.min(n - 1, (t * n) | 0), [x0, y0] = P[i], [x1, y1] = P[i + 1], tx = x1 - x0, ty = y1 - y0, tl = Math.hypot(tx, ty) || 1;
      const wdt = width * (1 - t * 0.45), off = (r() - 0.5) * wdt, nx = -ty / tl, ny = tx / tl;
      const band = Math.sin(t * 34 + 1.5) > 0.35 ? 1 : 0, c = M.mixc(color, dark, band * 0.7 + (r() - 0.5) * 0.15).map((v) => v * light * (0.75 + 0.35 * (0.5 - Math.abs(off) / wdt) * 2));
      const L = width * (0.25 + r() * 0.3), ang = Math.atan2(ty, tx) + (off / wdt) * 1.2 + (r() - 0.5) * 0.3;
      const X = x0 + nx * off, Y = y0 + ny * off;
      ctx.strokeStyle = M.rgba(c, 0.55 + r() * 0.4); ctx.lineWidth = 1.2 + r() * 1.8; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + Math.cos(ang) * L, Y + Math.sin(ang) * L); ctx.stroke();
    }
    ctx.restore();
  };

  // ——— Biscotte : chatte rousse tigrée, yeux verts, paupières mi-closes de mépris (bible §2.8, §4.4)
  // Poses : "sitBack" (assise de dos), "curl" (roulée en boule, dort), "loaf" (couchée, de face, yeux mi-clos),
  // "walk" (de profil, s’enfuit). Rendu : volume SDF + pelage en traits orientés + rayures tigrées.
  F.cat = (o = {}) => {
    const pose = o.pose || "sitBack", Hpx = o.h || 800, Wpx = Math.round(Hpx * (o.aspect || (pose === "curl" ? 1.3 : pose === "walk" ? 1.6 : 0.95)));
    const c = M.cv(Wpx, Hpx), x = M.cx(c), img = x.createImageData(Wpx, Hpx), D = img.data;
    const u = Hpx / 10; // unités : 10 = hauteur du canvas
    const ox = Wpx / 2, oy = Hpx * 0.98;
    const seed = o.seed || 7, n1 = M.N(seed), n2 = M.N(seed + 5), rr = PH.rng(seed + 2);
    const orange = lin(o.color || [200, 122, 64]), dark = lin(o.dark || [128, 64, 30]), cream = lin(o.cream || [232, 204, 166]);
    const Lt = o.light || {}, key = M.v3.norm(Lt.key || [-0.5, 0.6, 0.7]), keyC = lin(Lt.keyColor || [255, 240, 220]), amb = Lt.amb ?? 0.3, ambC = lin(Lt.ambColor || [190, 200, 220]);
    const rimC = Lt.rim ? lin(Lt.rim) : null, rimPow = Lt.rimPow ?? 2.2, flash = Lt.flash || 0;
    // primitives [type, …] en unités, origine au sol au centre
    const S = [];
    const E = (cx, cy, rx, ry, part, rot = 0) => S.push({ e: [cx, cy, rx, ry, rot], part });
    const C = (a, b, ra, rb, part) => S.push({ c: [a, b, ra, rb], part });
    const Tri = (p1, p2, p3, part) => S.push({ t: [p1, p2, p3], part });
    if (pose === "sitBack") {
      E(0, 2.05, 2.1, 2.05, "body"); E(0.05, 4.25, 1.45, 1.9, "body"); E(0.06, 5.55, 1.12, 0.85, "body");
      E(0.12, 7.1, 0.98, 0.86, "head", 0.06);
      Tri([-0.8, 7.45], [-0.64, 8.42], [-0.08, 7.92], "ear"); Tri([1.04, 7.45], [0.9, 8.38], [0.34, 7.92], "ear");
      C([1.2, 0.45], [2.3, 0.3], 0.42, 0.36, "tail"); C([2.3, 0.3], [3.05, 0.55], 0.36, 0.3, "tail"); C([3.05, 0.55], [3.35, 1.0], 0.3, 0.22, "tail");
    } else if (pose === "curl") {
      E(0.2, 2.2, 4.2, 2.2, "body"); E(-2.6, 2.6, 1.55, 1.35, "head", 0.25);
      Tri([-3.9, 3.3], [-4.3, 4.9], [-3.0, 3.8], "ear"); Tri([-2.4, 3.8], [-1.9, 5.1], [-1.5, 3.5], "ear");
      C([3.6, 1.2], [1.5, 0.45], 0.55, 0.5, "tail"); C([1.5, 0.45], [-1.6, 0.9], 0.5, 0.42, "tail");
      E(-1.2, 1.0, 1.0, 0.45, "paw");
    } else if (pose === "loaf") {
      E(0, 2.6, 3.2, 2.5, "body"); E(0, 5.6, 1.9, 1.7, "head");
      Tri([-1.85, 5.9], [-1.45, 8.3], [-0.35, 7.0], "ear"); Tri([1.85, 5.9], [1.45, 8.3], [0.35, 7.0], "ear");
      E(-1.0, 0.6, 0.75, 0.45, "paw"); E(1.0, 0.6, 0.75, 0.45, "paw");
    } else if (pose === "walk") {
      E(0, 4.2, 4.0, 1.9, "body"); E(-4.2, 5.4, 1.45, 1.3, "head"); C([-4.4, 4.6], [-5.6, 4.9], 0.6, 0.4, "head");
      Tri([-4.6, 6.2], [-4.9, 7.9], [-3.7, 6.7], "ear"); Tri([-3.5, 6.2], [-3.0, 7.7], [-2.9, 6.0], "ear");
      C([-2.8, 3.2], [-3.3, 0.3], 0.55, 0.38, "leg"); C([-1.8, 3.0], [-1.0, 0.3], 0.55, 0.38, "leg");
      C([2.4, 3.2], [3.4, 0.3], 0.7, 0.4, "leg"); C([3.0, 3.4], [2.0, 0.3], 0.65, 0.4, "leg");
      C([3.8, 4.8], [5.6, 6.6], 0.45, 0.36, "tail"); C([5.6, 6.6], [6.6, 8.2], 0.36, 0.28, "tail");
    }
    const prim = (p, lx, ly) => {
      if (p.e) { const [cx, cy, rx, ry, rot] = p.e, cs = Math.cos(rot), sn = Math.sin(rot), dx = lx - cx, dy = ly - cy, X = dx * cs + dy * sn, Y = -dx * sn + dy * cs; return [(Math.hypot(X / rx, Y / ry) - 1) * Math.min(rx, ry), Math.min(rx, ry)]; }
      if (p.c) { const [a, b, ra, rb] = p.c; return [segd(lx, ly, a[0], a[1], b[0], b[1], ra, rb), Math.max(ra, rb)]; }
      const [a, b, q] = p.t; // triangle (distance approchée, arrondie)
      const d1 = segd(lx, ly, a[0], a[1], b[0], b[1], 0), d2 = segd(lx, ly, b[0], b[1], q[0], q[1], 0), d3 = segd(lx, ly, q[0], q[1], a[0], a[1], 0);
      const s = (pp, p1, p2) => (pp[0] - p2[0]) * (p1[1] - p2[1]) - (p1[0] - p2[0]) * (pp[1] - p2[1]);
      const P0 = [lx, ly], b1 = s(P0, a, b) < 0, b2 = s(P0, b, q) < 0, b3 = s(P0, q, a) < 0, inside = b1 === b2 && b2 === b3;
      const dd = Math.min(d1, d2, d3); return [(inside ? -dd : dd) - 0.1, 0.5];
    };
    const sdf = (lx, ly) => { let d = 1e9, part = null, rad = 1, dp = 1e9, head = 1e9, hr = 1; for (const p of S) { const [di, ri] = prim(p, lx, ly); d = smin(d, di, o.blend ?? 0.32); if (p.part === "head" && di < head) { head = di; hr = ri; } if (di < dp) { dp = di; part = p.part; rad = ri; } } if (head < -0.05 && part === "ear") { part = "head"; rad = hr; } return [d, part, rad, dp]; };
    const e = 0.03;
    // passe 1 : volume éclairé + motif tigré
    const base = new Float32Array(Wpx * Hpx * 4);
    for (let y = 0; y < Hpx; y++) for (let X = 0; X < Wpx; X++) {
      const lx = (X + 0.5 - ox) / u, ly = (oy - y - 0.5) / u;
      const [d, part, rad] = sdf(lx, ly);
      if (d > 0.35) continue;
      const dx = sdf(lx + e, ly)[0] - sdf(lx - e, ly)[0], dy = sdf(lx, ly + e)[0] - sdf(lx, ly - e)[0];
      const depth = M.clamp(-d / (rad * 0.85)), nz = Math.sqrt(Math.max(0.03, 1 - (1 - depth) ** 2));
      let nx = (dx / (2 * e)) * (1 - nz), ny = (dy / (2 * e)) * (1 - nz); const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; const nzz = nz / nl;
      // tigré : bandes perpendiculaires à l’échine, déformées
      let alb = orange;
      // tigré « maquereau » : rayures en chevrons de part et d’autre de l’échine, raie dorsale plus foncée
      const along = part === "tail" ? Math.hypot(lx - 2, ly) * 2.2 : part === "head" ? ly * 2.4 + Math.abs(lx) * 0.6 : (pose === "walk" || pose === "curl" ? lx * 1.4 + Math.abs(ly - 2.5) * 0.5 : ly * 1.25 - Math.abs(lx) * 0.75);
      const stripe = Math.sin(along * 2.6 + 2.6 * PH.fbm(n1, lx * 0.6, ly * 0.6, 4));
      let sk = M.smooth(0.2, 0.95, stripe) * 0.68 * (0.6 + 0.4 * M.smooth(-0.2, 0.4, PH.fbm(n2, lx * 1.3, ly * 1.3, 3)));
      if (pose === "sitBack" && part !== "tail") sk = Math.max(sk, M.smooth(0.3, 0.02, Math.abs(lx - 0.05 + 0.18 * PH.fbm(n1, ly * 0.7, 0, 2))) * 0.6);
      alb = M.mixc(orange, dark, sk * 0.85);
      alb = alb.map((v) => v * (0.9 + 0.2 * PH.fbm(n2, lx * 3, ly * 3, 2)));
      // ventre, poitrail, museau, pattes : crème
      // ventre, poitrail, museau, pattes : crème (zones douces, bord bruité)
      const ez = (cx, cy, rx, ry) => M.clamp(1.4 - Math.hypot((lx - cx) / rx, (ly - cy) / ry) + 0.35 * PH.fbm(n2, lx * 1.5, ly * 1.5, 3));
      let cw = part === "paw" ? 1 : 0;
      if (pose === "loaf") cw = Math.max(cw, part === "head" ? ez(0, 4.85, 0.75, 0.5) : ez(0, 3.7, 1.0, 1.3));
      if (pose === "walk" && part === "body") cw = Math.max(cw, M.clamp((3.4 - ly) * 1.2 + 0.4 * PH.fbm(n2, lx, ly, 2)));
      if (pose === "curl" && part === "body") cw = Math.max(cw, ez(-0.8, 0.9, 1.6, 0.6));
      if (pose === "sitBack") cw = Math.max(cw, part === "body" ? ez(0, 0.3, 1.6, 0.4) * 0.6 : 0);
      if (cw > 0) alb = M.mixc(alb, cream, 0.85 * cw);
      if (part === "ear" && o.view !== "back") alb = M.mixc(alb, lin([230, 150, 140]), M.clamp(-d * 2));
      if (part === "ear") alb = alb.map((v) => v * 0.8);
      const kd = Math.max(0, nx * key[0] + ny * key[1] + nzz * key[2]);
      let r = shade * alb[0] * (amb * ambC[0] + kd * keyC[0]), g = shade * alb[1] * (amb * ambC[1] + kd * keyC[1]), b = shade * alb[2] * (amb * ambC[2] + kd * keyC[2]);
      if (rimC) { const rim = Math.pow(1 - nzz, rimPow) * (Lt.rimK ?? 1); r += rimC[0] * rim * alb[0] * 2.2; g += rimC[1] * rim * alb[1] * 2.2; b += rimC[2] * rim * alb[2] * 2.2; r += rimC[0] * rim * 0.25; g += rimC[1] * rim * 0.25; b += rimC[2] * rim * 0.25; }
      if (flash) { const f = flash * Math.pow(nzz, 1.3); r += alb[0] * f; g += alb[1] * f; b += alb[2] * f; }
      // oreilles en contre-jour : la lumière traverse (rose orangé)
      if (part === "ear" && rimC && o.view === "back") { const tr = 0.55 * M.clamp(1 - (-d) * 5) * M.clamp((ly - 7.75) * 2); r += rimC[0] * tr * 0.9; g += rimC[1] * tr * 0.42; b += rimC[2] * tr * 0.25; }
      const i = (y * Wpx + X) * 4;
      base[i] = r; base[i + 1] = g; base[i + 2] = b; base[i + 3] = M.clamp(0.5 - (d * u) / 1.5);
    }
    for (let i = 0; i < Wpx * Hpx; i++) { D[i * 4] = toS(base[i * 4]); D[i * 4 + 1] = toS(base[i * 4 + 1]); D[i * 4 + 2] = toS(base[i * 4 + 2]); D[i * 4 + 3] = base[i * 4 + 3] * 255; }
    x.putImageData(img, 0, 0);
    // passe 2 : pelage. Traits courts orientés (vers le bas et l’arrière), couleur prise sur le volume,
    // qui débordent de la silhouette pour un contour duveteux.
    const nStroke = Math.round((Wpx * Hpx) / (o.furDensity || 6));
    x.lineCap = "round";
    for (let s = 0; s < nStroke; s++) {
      const X = rr() * Wpx, Y = rr() * Hpx, i = ((Y | 0) * Wpx + (X | 0)) * 4;
      const a = base[i + 3]; if (a < 0.4) continue;
      const lx = (X - ox) / u, ly = (oy - Y) / u;
      // direction du poil : s’éloigne de la tête, descend
      let fx, fy;
      if (pose === "walk") { fx = 1; fy = 0.35; } else if (pose === "curl") { fx = lx > -1.5 ? 0.9 : -0.3; fy = 0.4; } else { fx = lx * 0.18; fy = 1; }
      fx += 0.5 * PH.fbm(n2, lx * 0.8, ly * 0.8, 2); fy += 0.5 * PH.fbm(n2, lx * 0.8 + 30, ly * 0.8, 2);
      // près du contour, les poils sortent vers l’extérieur (duvet en contre-jour)
      let ewk = 0;
      { const [d0] = sdf(lx, ly), ew = M.clamp(1 + d0 / 0.3); ewk = ew;
        if (ew > 0) { const gx = sdf(lx + 0.04, ly)[0] - sdf(lx - 0.04, ly)[0], gy = sdf(lx, ly + 0.04)[0] - sdf(lx, ly - 0.04)[0], gl = Math.hypot(gx, gy) || 1;
          const f0 = Math.hypot(fx, fy) || 1; fx = fx / f0 * (1 - ew * 0.85) + (gx / gl) * ew * 0.85; fy = fy / f0 * (1 - ew * 0.85) - (gy / gl) * ew * 0.85; } }
      const fl = Math.hypot(fx, fy) || 1, len = u * (o.furLen || 1) * (0.07 + rr() * 0.11) * (1 - 0.45 * ewk);
      const k2 = (rr() - 0.5) * 0.35;
      const col = [toS(base[i] * (1 + k2)), toS(base[i + 1] * (1 + k2)), toS(base[i + 2] * (1 + k2))];
      x.strokeStyle = `rgba(${col[0] | 0},${col[1] | 0},${col[2] | 0},${(0.45 + rr() * 0.45) * (1 - 0.5 * ewk)})`; x.lineWidth = u * (0.012 + rr() * 0.018) * (1 - 0.4 * ewk);
      x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + (fx / fl) * len * 0.5 + k2 * len, Y + (fy / fl) * len * 0.5, X + (fx / fl) * len, Y + (fy / fl) * len); x.stroke();
    }
    // détails du visage (jamais pour un humain ; ici une chatte) : yeux verts mi-clos, nez, moustaches
    c.u = u; c.ox = ox; c.oy = oy; c.at = (lx, ly) => [ox + lx * u, oy - ly * u];
    if (pose === "loaf" && o.face !== false) {
      const eye = (cx, cy, s) => {
        const [X, Y] = c.at(cx, cy), w = u * 0.55 * s, h = u * 0.2 * s;
        x.save(); x.fillStyle = "#1a120a"; x.beginPath(); x.ellipse(X, Y, w * 1.08, h * 1.5, 0, 0, 7); x.fill();
        const g = x.createRadialGradient(X, Y, 0, X, Y, w); g.addColorStop(0, "#c8d86a"); g.addColorStop(0.7, "#7fa040"); g.addColorStop(1, "#4a6a2a");
        x.fillStyle = g; x.beginPath(); x.ellipse(X, Y, w, h, 0, 0, 7); x.fill();
        x.fillStyle = "#0a0806"; x.beginPath(); x.ellipse(X, Y, w * 0.12, h * 0.95, 0, 0, 7); x.fill();
        // paupière supérieure lourde (mépris)
        x.fillStyle = M.rgba(o.lid || [190, 104, 44]); x.beginPath(); x.moveTo(X - w * 1.25, Y - h * 0.1); x.quadraticCurveTo(X, Y - h * 0.9, X + w * 1.25, Y + h * 0.05); x.lineTo(X + w * 1.25, Y - h * 3); x.lineTo(X - w * 1.25, Y - h * 3); x.fill();
        x.fillStyle = "rgba(255,255,255,.55)"; x.beginPath(); x.ellipse(X + w * 0.3, Y + h * 0.1, w * 0.12, h * 0.25, 0, 0, 7); x.fill();
        x.restore();
      };
      eye(-0.72, 5.75, 1); eye(0.72, 5.75, 1);
      const [nx0, ny0] = c.at(0, 5.05); x.fillStyle = "#c87070"; x.beginPath(); x.moveTo(nx0 - u * 0.22, ny0 - u * 0.12); x.lineTo(nx0 + u * 0.22, ny0 - u * 0.12); x.lineTo(nx0, ny0 + u * 0.12); x.fill();
      x.strokeStyle = "rgba(60,30,20,.6)"; x.lineWidth = u * 0.04; x.beginPath(); x.moveTo(nx0, ny0 + u * 0.12); x.lineTo(nx0, ny0 + u * 0.32); x.moveTo(nx0 - u * 0.3, ny0 + u * 0.42); x.quadraticCurveTo(nx0 - u * 0.12, ny0 + u * 0.46, nx0, ny0 + u * 0.32); x.quadraticCurveTo(nx0 + u * 0.12, ny0 + u * 0.46, nx0 + u * 0.3, ny0 + u * 0.42); x.stroke();
      x.strokeStyle = "rgba(255,250,240,.55)"; x.lineWidth = u * 0.022;
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(nx0 + s * u * 0.45, ny0 + u * 0.25 + k * u * 0.08); x.quadraticCurveTo(nx0 + s * u * 1.6, ny0 + u * (0.1 + k * 0.12), nx0 + s * u * 2.6, ny0 + u * (0.05 + k * 0.25)); x.stroke(); }
    }
    if (pose === "curl" && o.face !== false) {
      // yeux fermés : deux traits sombres
      x.strokeStyle = "rgba(60,25,10,.8)"; x.lineWidth = u * 0.07;
      for (const [cx, cy] of [[-3.15, 2.75], [-2.2, 2.95]]) { const [X, Y] = c.at(cx, cy); x.beginPath(); x.arc(X, Y - u * 0.12, u * 0.28, 0.5, 2.6); x.stroke(); }
      const [nx0, ny0] = c.at(-2.9, 2.15); x.fillStyle = "#b86a60"; x.beginPath(); x.ellipse(nx0, ny0, u * 0.14, u * 0.09, 0.3, 0, 7); x.fill();
    }
    return c;
  };
})();
