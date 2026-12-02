// kit/mem.js : outillage des photos « souvenirs » (mem-*), avatars et médias système.
// S’appuie sur kit/photo.js (PH : bruit, flou, développement en lumière linéaire).
// Contenu :
//  - textures procédurales (bois, tissu, tricot, papier, carreaux, bruit à deux teintes…) ;
//  - un petit moteur 3D logiciel : plans texturés en perspective, éclairage (points, néons,
//    directionnel, spéculaire), sprites 2D posés en profondeur, tampon de profondeur ;
//  - profondeur de champ par couches (convolution normalisée, sans halo noir) ;
//  - écriture manuscrite au feutre (tracés, aucune police) ;
//  - « développement » d’un téléphone : profils (jour, intérieur, nuit, flash, vieux téléphone,
//    scan), HDR local, bruit, débruitage, accentuation, horizon penché, doigt dans le coin, JPEG.
// Tout est déterministe (graines). Une page appelle M.finish(canvas) à la fin.
(function () {
  const PH = window.PH;
  const M = (window.M = {});
  M.W = 1080; M.H = 1440;
  M.init = (w, h, seed = 1) => { M.W = w; M.H = h; M.R = PH.rng(seed); return M; };
  M.R = PH.rng(1);
  M.N = (seed) => PH.noise(seed);
  M.cv = (w = M.W, h = M.H) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return c; };
  M.cx = (c) => c.getContext("2d", { willReadFrequently: true });
  M.clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  M.lerp = (a, b, t) => a + (b - a) * t;
  M.smooth = (a, b, x) => { const t = M.clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  M.rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  M.mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  M.hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const LUT = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const c = i / 255; LUT[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  M.LUT = LUT;
  M.toLin = (v) => LUT[Math.max(0, Math.min(255, v | 0))];

  // ———————————————————————————————— Textures (canvas sRGB)
  // Remplit un canvas pixel par pixel : fn(x, y) → [r, g, b] ou [r, g, b, a] (0..255).
  M.pix = (w, h, fn) => {
    const c = M.cv(w, h), x = M.cx(c), d = x.createImageData(w, h), p = d.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const v = fn(i, j), k = (j * w + i) * 4;
      p[k] = v[0]; p[k + 1] = v[1]; p[k + 2] = v[2]; p[k + 3] = v.length > 3 ? v[3] : 255;
    }
    x.putImageData(d, 0, 0);
    return c;
  };
  M.T = {
    // Relief (roche, falaise, écorce, crépi) : hauteur fBm « en arêtes », ombrée par une lumière rasante.
    relief({ w = 512, h = 512, c1 = [120, 110, 96], c2 = [220, 212, 196], scale = 0.012, oct = 6, seed = 1, light = [-0.6, -0.5], k = 2.2, ridge = 0.6, ax = 1, ay = 1, cavity = 0.35 } = {}) {
      const n = M.N(seed), H = new Float32Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = PH.fbm(n, x * scale * ax, y * scale * ay, oct); H[y * w + x] = (1 - ridge) * v + ridge * (1 - Math.abs(v) * 2); }
      const L = [light[0], light[1]], ll = Math.hypot(L[0], L[1], 1);
      return M.pix(w, h, (x, y) => {
        const i = y * w + x, gx = (H[Math.min(w - 1, x + 1) + y * w] - H[Math.max(0, x - 1) + y * w]) * k * 20, gy = (H[x + Math.min(h - 1, y + 1) * w] - H[x + Math.max(0, y - 1) * w]) * k * 20;
        const sh = M.clamp(0.55 + (-(gx * L[0]) - gy * L[1] + 1) / ll * 0.45 - 0.35);
        const t = M.clamp(0.5 + H[i] * 0.9), c = M.mixc(c1, c2, t), cav = 1 - cavity * M.clamp(-H[i] * 1.5);
        return c.map((v) => M.clamp(v * (0.45 + sh * 0.85) * cav, 0, 255));
      });
    },
    // Feuillage dense (haie, garrigue, arbres lointains) : touffes ombrées, trous sombres.
    foliage({ w = 512, h = 512, c1 = [30, 50, 26], c2 = [120, 140, 70], scale = 0.03, seed = 2 } = {}) {
      const n = M.N(seed), n2 = M.N(seed + 7), r = PH.rng(seed);
      return M.pix(w, h, (x, y) => {
        const v = PH.fbm(n, x * scale, y * scale, 5), cl = Math.abs(PH.fbm(n2, x * scale * 4, y * scale * 4, 3));
        const lit = M.clamp(0.5 + v * 1.3 - cl * 1.2 + (r() - 0.5) * 0.25), c = M.mixc(c1, c2, lit);
        return c;
      });
    },
    // Bruit fBm entre deux teintes (béton, crépi, sable, asphalte, plâtre, ciel couvert…).
    noise({ w = 512, h = 512, c1 = [120, 120, 120], c2 = [160, 160, 160], scale = 0.01, oct = 5, seed = 1, contrast = 1, ax = 1, ay = 1, fine = 0 } = {}) {
      const n = M.N(seed), r = PH.rng(seed + 7);
      return M.pix(w, h, (x, y) => {
        let t = 0.5 + 0.5 * contrast * PH.fbm(n, x * scale * ax, y * scale * ay, oct);
        if (fine) t += (r() - 0.5) * fine;
        t = M.clamp(t);
        return [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t];
      });
    },
    // Bois : fil du bois déformé par fBm, cernes, lames (planks px, 0 = aucune).
    wood({ w = 1024, h = 1024, base = [150, 100, 60], dark = [95, 58, 32], seed = 2, grain = 0.06, planks = 0, plankLen = 0, warp = 7, gloss = 0, vertical = false } = {}) {
      const n = M.N(seed), n2 = M.N(seed + 11), r = PH.rng(seed + 3);
      const offs = []; for (let i = 0; i < 64; i++) offs.push([r() * 1000, r() * 0.25 - 0.12, r() * 100]);
      return M.pix(w, h, (X, Y) => {
        const x = vertical ? Y : X, y = vertical ? X : Y;
        let pi = 0, py = y, px = x;
        if (planks) { pi = Math.floor(y / planks); py = y - pi * planks; if (plankLen) { const o = offs[pi & 63][2] * 9; pi += 64 * Math.floor((x + o) / plankLen); } }
        const o = offs[((pi % 64) + 64) % 64];
        const wv = PH.fbm(n, (px + o[0]) * 0.0025, (y) * 0.02, 4) * warp;
        let t = 0.5 + 0.5 * Math.sin((y + o[0]) * grain + wv + PH.fbm(n2, px * 0.004, y * 0.05, 3) * 3);
        t = Math.pow(t, 2.2) * 0.7 + 0.15 * (0.5 + 0.5 * PH.fbm(n2, px * 0.03, y * 0.4, 2));
        let c = M.mixc(base, dark, M.clamp(t + o[1]));
        if (planks && (py < 1.5 || (plankLen && ((x + o[2] * 9) % plankLen) < 1.5))) c = c.map((v) => v * 0.45);
        const f = 1 + gloss * 0.0; return [c[0] * f, c[1] * f, c[2] * f];
      });
    },
    // Tissage (coton, toile, jean) : trame + bruit, couleur unie.
    fabric({ w = 512, h = 512, base = [180, 180, 180], seed = 3, weave = 3, fuzz = 0.12, depth = 0.12 } = {}) {
      const n = M.N(seed), r = PH.rng(seed);
      return M.pix(w, h, (x, y) => {
        const a = Math.sin((x / weave) * Math.PI) * Math.sin((y / weave) * Math.PI);
        const t = 1 + a * depth + PH.fbm(n, x * 0.02, y * 0.02, 3) * fuzz + (r() - 0.5) * 0.08;
        return base.map((v) => M.clamp(v * t, 0, 255));
      });
    },
    // Tricot : mailles en V (pulls).
    knit({ w = 512, h = 512, base = [60, 120, 70], seed = 4, cw = 10, ch = 12, fuzz = 0.15 } = {}) {
      const n = M.N(seed), r = PH.rng(seed);
      return M.pix(w, h, (x, y) => {
        const col = Math.floor(x / cw), fx = (x % cw) / cw, fy = ((y + (col % 2) * 0) % ch) / ch;
        const side = fx < 0.5 ? fx * 2 : (1 - fx) * 2; // 0 au bord, 1 au centre de la maille
        const v = fy - (fx < 0.5 ? 1 - side : 1 - side) * 0.5;
        const loop = Math.sin(M.clamp((v + 0.5)) * Math.PI);
        const groove = Math.min(1, Math.abs(fx - 0.5) * 8);
        const t = 0.62 + 0.38 * loop * groove + PH.fbm(n, x * 0.05, y * 0.05, 2) * fuzz + (r() - 0.5) * 0.1;
        return base.map((c) => M.clamp(c * t, 0, 255));
      });
    },
    // Papier : fibres + grain léger.
    paper({ w = 512, h = 512, base = [244, 241, 232], seed = 5, fiber = 0.04 } = {}) {
      const n = M.N(seed), r = PH.rng(seed);
      return M.pix(w, h, (x, y) => {
        const t = 1 + PH.fbm(n, x * 0.05, y * 0.012, 3) * fiber + (r() - 0.5) * 0.03;
        return base.map((v) => M.clamp(v * t, 0, 255));
      });
    },
    // Vichy, nappe à carreaux (2 couleurs, croisements plus foncés).
    checks({ w = 512, h = 512, c1 = [250, 248, 244], c2 = [200, 30, 40], size = 48, seed = 6, rot = 0 } = {}) {
      const n = M.N(seed), r = PH.rng(seed);
      return M.pix(w, h, (X, Y) => {
        const x = X * Math.cos(rot) + Y * Math.sin(rot), y = -X * Math.sin(rot) + Y * Math.cos(rot);
        const a = Math.floor(x / size) & 1, b = Math.floor(y / size) & 1, k = (a + b) / 2;
        const c = M.mixc(c1, c2, k === 1 ? 1 : k === 0.5 ? 0.55 : 0);
        const t = 1 + Math.sin(X * 1.9) * Math.sin(Y * 1.9) * 0.05 + PH.fbm(n, X * 0.02, Y * 0.02, 2) * 0.06 + (r() - 0.5) * 0.06;
        return c.map((v) => M.clamp(v * t, 0, 255));
      });
    },
    // Carrelage / dalles : tuiles + joints.
    tiles({ w = 512, h = 512, tile = 64, grout = 3, c1 = [220, 220, 215], c2 = [205, 205, 200], gc = [150, 150, 145], seed = 7, var: vr = 0.06 } = {}) {
      const n = M.N(seed), r = PH.rng(seed);
      const tv = []; for (let i = 0; i < 4096; i++) tv.push(r());
      return M.pix(w, h, (x, y) => {
        const ix = Math.floor(x / tile), iy = Math.floor(y / tile), fx = x - ix * tile, fy = y - iy * tile;
        if (fx < grout || fy < grout) return gc.map((v) => v * (0.9 + 0.2 * r()));
        const k = tv[((ix * 31 + iy * 17) & 4095)];
        const c = M.mixc(c1, c2, k);
        const t = 1 + (k - 0.5) * vr + PH.fbm(n, x * 0.01, y * 0.01, 3) * 0.05;
        return c.map((v) => M.clamp(v * t, 0, 255));
      });
    },
    // Briques.
    brick({ w = 512, h = 512, bw = 96, bh = 32, mortar = 4, c1 = [150, 70, 50], c2 = [110, 50, 40], mc = [170, 160, 145], seed = 8 } = {}) {
      const n = M.N(seed), r = PH.rng(seed); const tv = []; for (let i = 0; i < 4096; i++) tv.push(r());
      return M.pix(w, h, (x, y) => {
        const row = Math.floor(y / bh), xo = x + (row % 2) * bw / 2, col = Math.floor(xo / bw), fx = xo - col * bw, fy = y - row * bh;
        if (fx < mortar || fy < mortar) return mc.map((v) => v * (0.85 + 0.2 * r()));
        const k = tv[(row * 53 + col * 7) & 4095];
        const c = M.mixc(c1, c2, k);
        const t = 1 + PH.fbm(n, x * 0.03, y * 0.03, 4) * 0.18 + (r() - 0.5) * 0.08;
        return c.map((v) => M.clamp(v * t, 0, 255));
      });
    },
  };

  // ———————————————————————————————— Images flottantes linéaires (RVB + alpha)
  // { w, h, d: Float32Array(w*h*4) } ; d = linéaire, alpha en 4e composante.
  M.lin = (c) => {
    if (c.__lin) return c.__lin;
    const w = c.width, h = c.height, s = M.cx(c).getImageData(0, 0, w, h).data, d = new Float32Array(w * h * 4);
    for (let i = 0; i < s.length; i += 4) { d[i] = LUT[s[i]]; d[i + 1] = LUT[s[i + 1]]; d[i + 2] = LUT[s[i + 2]]; d[i + 3] = s[i + 3] / 255; }
    return (c.__lin = { w, h, d });
  };
  // Chaîne de mipmaps (réduction 2×2), pour échantillonner un sol lointain sans crénelage.
  M.mips = (L) => {
    if (L.mips) return L.mips;
    const out = [L]; let cur = L;
    while (cur.w > 4 && cur.h > 4) {
      const w = cur.w >> 1, h = cur.h >> 1, d = new Float32Array(w * h * 4);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) {
        const a = ((2 * y) * cur.w + 2 * x) * 4 + c, b = a + cur.w * 4;
        d[(y * w + x) * 4 + c] = (cur.d[a] + cur.d[a + 4] + cur.d[b] + cur.d[b + 4]) / 4;
      }
      cur = { w, h, d }; out.push(cur);
    }
    return (L.mips = out);
  };
  // Échantillonnage bilinéaire, en répétition (wrap) ou bord (clamp). Renvoie dans o[0..3].
  function sample(L, u, v, wrap, o) {
    const w = L.w, h = L.h;
    let x = u * w - 0.5, y = v * h - 0.5;
    let x0 = Math.floor(x), y0 = Math.floor(y); const fx = x - x0, fy = y - y0;
    let x1 = x0 + 1, y1 = y0 + 1;
    if (wrap) { x0 = ((x0 % w) + w) % w; x1 = ((x1 % w) + w) % w; y0 = ((y0 % h) + h) % h; y1 = ((y1 % h) + h) % h; }
    else { x0 = x0 < 0 ? 0 : x0 >= w ? w - 1 : x0; x1 = x1 < 0 ? 0 : x1 >= w ? w - 1 : x1; y0 = y0 < 0 ? 0 : y0 >= h ? h - 1 : y0; y1 = y1 < 0 ? 0 : y1 >= h ? h - 1 : y1; }
    const d = L.d, a = (y0 * w + x0) * 4, b = (y0 * w + x1) * 4, c = (y1 * w + x0) * 4, e = (y1 * w + x1) * 4;
    for (let k = 0; k < 4; k++) o[k] = (d[a + k] * (1 - fx) + d[b + k] * fx) * (1 - fy) + (d[c + k] * (1 - fx) + d[e + k] * fx) * fy;
  }
  M.sample = sample;

  // ———————————————————————————————— Petit moteur 3D
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  M.v3 = { sub, add, mul, dot, cross, norm };

  // Scène : caméra à trou d’épingle (y vers le haut, z vers l’avant), angles en degrés.
  // lights : [{ type: "point", pos, color, power, spread }, { type: "dir", dir, color }, { type: "amb", color }]
  M.scene = ({ w = M.W, h = M.H, fov = 68, cam = {}, lights = [], near = 0.02 } = {}) => {
    const C = cam.pos || [0, 1.5, 0], yaw = ((cam.yaw || 0) * Math.PI) / 180, pitch = ((cam.pitch || 0) * Math.PI) / 180, roll = ((cam.roll || 0) * Math.PI) / 180;
    let Rt = [Math.cos(yaw), 0, -Math.sin(yaw)];
    const F0 = [Math.sin(yaw), 0, Math.cos(yaw)];
    const F = norm(add(mul(F0, Math.cos(pitch)), [0, Math.sin(pitch), 0]));
    let Up = cross(F, Rt);
    const Rt2 = add(mul(Rt, Math.cos(roll)), mul(Up, Math.sin(roll))), Up2 = sub(mul(Up, Math.cos(roll)), mul(Rt, Math.sin(roll)));
    Rt = Rt2; Up = Up2;
    const f = h / 2 / Math.tan(((fov * Math.PI) / 180) / 2), cxs = w / 2, cys = h / 2;
    const toCam = (p) => { const q = sub(p, C); return [dot(q, Rt), dot(q, Up), dot(q, F)]; };
    const dirCam = (v) => [dot(v, Rt), dot(v, Up), dot(v, F)];
    const n = w * h, col = new Float32Array(n * 3), dep = new Float32Array(n).fill(1e9);
    const Ls = lights.map((l) => ({ ...l, pc: l.pos ? toCam(l.pos) : null, dc: l.dir ? norm(dirCam(l.dir)) : null, color: l.color || [1, 1, 1], power: l.power ?? 1 }));
    const S = { w, h, f, cx: cxs, cy: cys, col, dep, toCam, near, lights: Ls, campos: C };
    // élévation de la caméra vue depuis un point (pour l’aplatissement des ellipses d’un objet posé)
    S.elev = (p) => { const dx = C[0] - p[0], dy = C[1] - p[1], dz = C[2] - p[2]; return Math.atan2(dy, Math.hypot(dx, dz)); };
    S.project = (p) => { const c = toCam(p); return [cxs + (f * c[0]) / c[2], cys - (f * c[1]) / c[2], c[2]]; };
    // Éclairage en un point (coordonnées caméra) de normale nn (vers la caméra).
    function shade(Q, nn, o, spec, shin) {
      let r = 0, g = 0, b = 0, sr = 0, sg = 0, sb = 0;
      const vx = -Q[0], vy = -Q[1], vz = -Q[2], vl = Math.hypot(vx, vy, vz) || 1;
      for (const L of Ls) {
        if (L.type === "amb") { r += L.color[0] * L.power; g += L.color[1] * L.power; b += L.color[2] * L.power; continue; }
        let lx, ly, lz, att = L.power;
        if (L.type === "dir") { lx = -L.dc[0]; ly = -L.dc[1]; lz = -L.dc[2]; }
        else {
          lx = L.pc[0] - Q[0]; ly = L.pc[1] - Q[1]; lz = L.pc[2] - Q[2];
          const d2 = lx * lx + ly * ly + lz * lz + (L.soft || 0.01), dl = Math.sqrt(d2);
          lx /= dl; ly /= dl; lz /= dl; att = L.power / d2;
          if (L.aim) { const c = -(lx * L.aimc[0] + ly * L.aimc[1] + lz * L.aimc[2]); att *= M.smooth(L.cone, 1, c); }
        }
        const nd = nn[0] * lx + nn[1] * ly + nn[2] * lz;
        if (nd > 0) { const k = nd * att; r += L.color[0] * k; g += L.color[1] * k; b += L.color[2] * k; }
        if (spec > 0) {
          let hx = lx + vx / vl, hy = ly + vy / vl, hz = lz + vz / vl; const hl = Math.hypot(hx, hy, hz) || 1;
          const s = Math.pow(Math.max(0, (nn[0] * hx + nn[1] * hy + nn[2] * hz) / hl), shin) * spec * att;
          sr += L.color[0] * s; sg += L.color[1] * s; sb += L.color[2] * s;
        }
      }
      o[0] = r; o[1] = g; o[2] = b; o[3] = sr; o[4] = sg; o[5] = sb;
    }
    for (const L of Ls) if (L.aim) { L.aimc = norm(dirCam(L.aim)); L.cone = Math.cos(((L.angle || 60) * Math.PI) / 180 / 2); }
    // Quadrilatère (parallélogramme) : origine P0, coins P1 = P0 + U et P3 = P0 + V.
    // o : { tex (canvas), color [r,g,b] sRGB, rep [ru, rv], emissive (facteur), spec, shin, alphaTest, wrap,
    //       uv0/uv1 (sous-rectangle de texture), light (multiplicateur), clipFn(u, v) → bool }
    S.quad = (P0, P1, P3, o = {}) => {
      const p0 = toCam(P0), U = dirCam(sub(P1, P0)), V = dirCam(sub(P3, P0));
      let nrm = cross(U, V); const nl = Math.hypot(...nrm); if (!nl) return; nrm = mul(nrm, 1 / nl);
      const np0 = dot(nrm, p0);
      const nn = np0 > 0 ? mul(nrm, -1) : nrm; // vers la caméra
      const vxn = cross(V, nrm), nxu = cross(nrm, U);
      const Ud = mul(vxn, 1 / dot(U, vxn)), Vd = mul(nxu, 1 / dot(V, nxu));
      // boîte englobante à l’écran
      const corners = [p0, add(p0, U), add(add(p0, U), V), add(p0, V)];
      let x0 = 0, y0 = 0, x1 = w - 1, y1 = h - 1;
      if (corners.every((c) => c[2] > near)) {
        const ps = corners.map((c) => [cxs + (f * c[0]) / c[2], cys - (f * c[1]) / c[2]]);
        x0 = Math.max(0, Math.floor(Math.min(...ps.map((p) => p[0])))); x1 = Math.min(w - 1, Math.ceil(Math.max(...ps.map((p) => p[0]))));
        y0 = Math.max(0, Math.floor(Math.min(...ps.map((p) => p[1])))); y1 = Math.min(h - 1, Math.ceil(Math.max(...ps.map((p) => p[1]))));
      } else if (corners.every((c) => c[2] <= near)) return;
      const tex = o.tex ? M.lin(o.tex) : null, mips = tex ? M.mips(tex) : null;
      const base = o.color ? o.color.map((v) => LUT[v | 0]) : [1, 1, 1];
      const ru = (o.rep || [1, 1])[0], rv = (o.rep || [1, 1])[1], wrap = o.wrap ?? !!o.rep;
      const uv0 = o.uv0 || [0, 0], uv1 = o.uv1 || [1, 1];
      const em = o.emissive || 0, spec = o.spec || 0, shin = o.shin || 40, lm = o.light ?? 1, aT = o.alphaTest ?? 0.5, flat = !!o.flat;
      const s4 = [0, 0, 0, 0], L3 = [0, 0, 0, 0, 0, 0], d = [0, 0, 1];
      const texW = tex ? tex.w : 1, texH = tex ? tex.h : 1;
      for (let y = y0; y <= y1; y++) {
        d[1] = -(y + 0.5 - cys) / f;
        for (let x = x0; x <= x1; x++) {
          d[0] = (x + 0.5 - cxs) / f;
          const nd = nrm[0] * d[0] + nrm[1] * d[1] + nrm[2];
          if (Math.abs(nd) < 1e-9) continue;
          const t = np0 / nd;
          if (t <= near) continue;
          const i = y * w + x;
          if (t >= dep[i]) continue;
          const qx = t * d[0] - p0[0], qy = t * d[1] - p0[1], qz = t - p0[2];
          const u = qx * Ud[0] + qy * Ud[1] + qz * Ud[2], v = qx * Vd[0] + qy * Vd[1] + qz * Vd[2];
          if (u < 0 || u > 1 || v < 0 || v > 1) continue;
          if (o.clipFn && !o.clipFn(u, v)) continue;
          let r = base[0], g = base[1], b = base[2], a = 1;
          if (tex) {
            // empreinte du pixel en texels (dérivée par différence finie sur x)
            const d2x = d[0] + 1 / f, nd2 = nrm[0] * d2x + nrm[1] * d[1] + nrm[2], t2 = np0 / nd2;
            const q2x = t2 * d2x - p0[0], q2y = t2 * d[1] - p0[1], q2z = t2 - p0[2];
            const du = Math.abs(q2x * Ud[0] + q2y * Ud[1] + q2z * Ud[2] - u) * ru * texW * (uv1[0] - uv0[0]);
            const dv = Math.abs(q2x * Vd[0] + q2y * Vd[1] + q2z * Vd[2] - v) * rv * texH * (uv1[1] - uv0[1]);
            const lev = Math.max(0, Math.min(mips.length - 1, Math.log2(Math.max(du, dv, 1e-6)) - 0.2));
            const l0 = Math.floor(lev), fl = lev - l0;
            const tu = uv0[0] + (uv1[0] - uv0[0]) * (wrap ? (u * ru) % 1 : u), tv = uv0[1] + (uv1[1] - uv0[1]) * (wrap ? (v * rv) % 1 : v);
            sample(mips[l0], tu, tv, wrap, s4);
            if (fl > 0.01 && l0 + 1 < mips.length) { const s5 = [0, 0, 0, 0]; sample(mips[l0 + 1], tu, tv, wrap, s5); for (let k = 0; k < 4; k++) s4[k] += (s5[k] - s4[k]) * fl; }
            r *= s4[0]; g *= s4[1]; b *= s4[2]; a = s4[3];
            if (a < aT && aT < 1) { if (a < 0.02) continue; }
          }
          if (em) { r *= em; g *= em; b *= em; }
          else if (!flat) {
            shade([t * d[0], t * d[1], t], nn, L3, spec, shin);
            if (o.lightFn) { const e = o.lightFn(u, v); L3[0] *= e; L3[1] *= e; L3[2] *= e; }
            r = (r * L3[0] + L3[3]) * lm; g = (g * L3[1] + L3[4]) * lm; b = (b * L3[2] + L3[5]) * lm;
          } else { r *= lm; g *= lm; b *= lm; }
          if (a >= 0.999 || aT >= 1) { col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b; dep[i] = t; }
          else { col[i * 3] = col[i * 3] * (1 - a) + r * a; col[i * 3 + 1] = col[i * 3 + 1] * (1 - a) + g * a; col[i * 3 + 2] = col[i * 3 + 2] * (1 - a) + b * a; if (a > aT) dep[i] = t; }
        }
      }
    };
    // Boîte alignée (centre bas, dimensions, rotation autour de y en degrés). faces : { top, front, back, left, right } → options de quad.
    S.box = (c, size, faces = {}, rotY = 0) => {
      const [sx, sy, sz] = size, a = (rotY * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
      const P = (x, y, z) => [c[0] + x * ca + z * sa, c[1] + y, c[2] - x * sa + z * ca];
      const hx = sx / 2, hz = sz / 2, def = faces.all || {};
      const F = (k) => ({ ...def, ...(faces[k] || {}) });
      S.quad(P(-hx, sy, -hz), P(hx, sy, -hz), P(-hx, sy, hz), F("top"));
      S.quad(P(-hx, sy, -hz), P(hx, sy, -hz), P(-hx, 0, -hz), F("front")); // face vers -z (vers la caméra par défaut)
      S.quad(P(hx, sy, hz), P(-hx, sy, hz), P(hx, 0, hz), F("back"));
      S.quad(P(-hx, sy, hz), P(-hx, sy, -hz), P(-hx, 0, hz), F("left"));
      S.quad(P(hx, sy, -hz), P(hx, sy, hz), P(hx, 0, -hz), F("right"));
    };
    // Sprite 2D (canvas avec alpha) posé debout dans la scène, face à l’objectif.
    // pos = point d’ancrage dans le monde (par défaut le bas-centre), width = largeur dans le monde.
    S.sprite = (cv, pos, width, o = {}) => {
      const pc = toCam(pos); if (pc[2] <= near) return;
      const L = M.lin(cv), sw = (f * width) / pc[2], sh = (sw * L.h) / L.w;
      const ax = o.anchor ? o.anchor[0] : 0.5, ay = o.anchor ? o.anchor[1] : 1;
      const sx0 = cxs + (f * pc[0]) / pc[2] - sw * ax, sy0 = cys - (f * pc[1]) / pc[2] - sh * ay;
      const z = pc[2] + (o.dz ?? -width * 0.5), lm = o.light ?? 1, s4 = [0, 0, 0, 0]; // profondeur = face avant de l’objet
      const mips = M.mips(L), lev = Math.max(0, Math.min(mips.length - 1, Math.log2(L.w / sw))), l0 = Math.floor(lev);
      const X0 = Math.max(0, Math.floor(sx0)), X1 = Math.min(w - 1, Math.ceil(sx0 + sw)), Y0 = Math.max(0, Math.floor(sy0)), Y1 = Math.min(h - 1, Math.ceil(sy0 + sh));
      const tint = o.tint || [1, 1, 1];
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        const i = y * w + x; if (z >= dep[i]) continue;
        const u = (x + 0.5 - sx0) / sw, v = (y + 0.5 - sy0) / sh; if (u < 0 || u > 1 || v < 0 || v > 1) continue;
        sample(mips[l0], u, v, false, s4); const a = s4[3]; if (a < 0.003) continue;
        col[i * 3] = col[i * 3] * (1 - a) + s4[0] * lm * tint[0] * a; col[i * 3 + 1] = col[i * 3 + 1] * (1 - a) + s4[1] * lm * tint[1] * a; col[i * 3 + 2] = col[i * 3 + 2] * (1 - a) + s4[2] * lm * tint[2] * a;
        if (a > 0.5) dep[i] = z;
      }
      return { x: sx0, y: sy0, w: sw, h: sh, z };
    };
    // Peinture 2D en coordonnées écran à une profondeur donnée (avant-plan, lumières, objets dessinés à la main).
    S.paint = (fn, z = 1, o = {}) => {
      const c = M.cv(w, h), x = M.cx(c); fn(x, S); const L = M.lin(c), lm = o.light ?? 1, add = !!o.add;
      for (let i = 0; i < n; i++) {
        const a = L.d[i * 4 + 3]; if (a < 0.003 || z >= dep[i]) continue;
        if (add) { col[i * 3] += L.d[i * 4] * a * lm; col[i * 3 + 1] += L.d[i * 4 + 1] * a * lm; col[i * 3 + 2] += L.d[i * 4 + 2] * a * lm; continue; }
        col[i * 3] = col[i * 3] * (1 - a) + L.d[i * 4] * lm * a; col[i * 3 + 1] = col[i * 3 + 1] * (1 - a) + L.d[i * 4 + 1] * lm * a; col[i * 3 + 2] = col[i * 3 + 2] * (1 - a) + L.d[i * 4 + 2] * lm * a;
        if (a > 0.5 && !o.noDepth) dep[i] = z;
      }
    };
    // Fond (là où rien n’a été dessiné) : fn(x, y) → [r, g, b] linéaire.
    S.background = (fn) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (dep[i] >= 1e9) { const c = fn(x, y); col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; dep[i] = 1e8; } } };
    S.image = () => ({ w, h, d: col, depth: dep });
    return S;
  };

  // ———————————————————————————————— Profondeur de champ
  // img : { w, h, d (RVB linéaire), depth } ; focus = distance nette ; blur = flou (px) d’un objet à l’infini ;
  // nearBlur = multiplicateur pour l’avant-plan ; max = plafond.
  M.dof = (img, { focus = 2, blur = 12, nearK = 1, max = 56, levels } = {}) => {
    const { w, h, d, depth } = img, n = w * h;
    const coc = new Float32Array(n);
    for (let i = 0; i < n; i++) { const z = depth[i]; const c = z >= focus ? blur * (1 - focus / z) : Math.min(max, blur * nearK * (focus / z - 1)); coc[i] = Math.min(max, c) * (z < focus ? -1 : 1); }
    return M.dofCoc(img, coc, levels);
  };
  // Version générique : coc signé par pixel (négatif = avant-plan).
  M.dofCoc = (img, coc, levels = [0, 0.8, 1.2, 1.7, 2.4, 3.3, 4.6, 6.3, 8.7, 12, 16, 22, 30, 41, 56]) => {
    const { w, h, d } = img, n = w * h, r = PH.rng(77), L = levels.length;
    // chaque pixel va dans UNE bande (côté, niveau), tirée au hasard entre les deux niveaux voisins :
    // les transitions sont tramées (pas de marches) et la composition reste exacte.
    const bi = new Int16Array(n);
    for (let i = 0; i < n; i++) {
      const c = coc[i], a = Math.abs(c);
      let j = 0; while (j < L - 1 && levels[j + 1] < a) j++;
      const t = j < L - 1 ? (a - levels[j]) / (levels[j + 1] - levels[j]) : 0;
      const k = t > 0.5 ? j + 1 : j; // niveau le plus proche (pas de tramage : il laissait du bruit)
      bi[i] = k === 0 ? 0 : c < 0 ? -k : k;
    }
    const order = []; for (let k = L - 1; k >= 0; k--) order.push(k); for (let k = 1; k < L; k++) order.push(-k);
    const out = new Float32Array(n * 3); let first = true;
    for (const b of order) {
      const m = new Float32Array(n); let any = false;
      for (let i = 0; i < n; i++) if (bi[i] === b) { m[i] = 1; any = true; }
      if (!any) continue;
      const s = levels[Math.abs(b)], C = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
      for (let i = 0; i < n; i++) if (m[i]) { C[0][i] = d[i * 3]; C[1][i] = d[i * 3 + 1]; C[2][i] = d[i * 3 + 2]; }
      const mb = s > 0.4 ? PH.blurPlane(m, w, h, s) : m, Cb = C.map((p) => (s > 0.4 ? PH.blurPlane(p, w, h, s) : p));
      if (first) {
        const big = PH.blurPlane(m, w, h, 40), B = C.map((p) => PH.blurPlane(p, w, h, 40));
        for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const a = mb[i]; out[i * 3 + c] = a > 0.02 ? Cb[c][i] / a : big[i] > 1e-4 ? B[c][i] / big[i] : 0; }
        first = false; continue;
      }
      for (let i = 0; i < n; i++) { const a = Math.min(1, mb[i]); if (a < 1e-4) continue; const ia = 1 / Math.max(mb[i], 1e-4); for (let c = 0; c < 3; c++) out[i * 3 + c] = out[i * 3 + c] * (1 - a) + Cb[c][i] * ia * a; }
    }
    return { w, h, d: out };
  };
  // Empile des calques 2D (canvas avec alpha), chacun avec son flou : [{ cv, blur, light, shake }] du fond vers l’avant.
  M.stack = (layers, w = M.W, h = M.H) => {
    const n = w * h, out = new Float32Array(n * 3); let first = true;
    for (const Lr of layers) {
      if (Lr.cv.width !== w || Lr.cv.height !== h) { const t = M.cv(w, h); M.cx(t).drawImage(Lr.cv, 0, 0, w, h); Lr.cv = t; }
      const L = M.lin(Lr.cv), s = Lr.blur || 0, lm = Lr.light ?? 1;
      const C = [new Float32Array(n), new Float32Array(n), new Float32Array(n)], A = new Float32Array(n);
      for (let i = 0; i < n; i++) { const a = L.d[i * 4 + 3]; A[i] = a; C[0][i] = L.d[i * 4] * a * lm; C[1][i] = L.d[i * 4 + 1] * a * lm; C[2][i] = L.d[i * 4 + 2] * a * lm; }
      let Ab = s > 0.4 ? PH.blurPlane(A, w, h, s) : A, Cb = C.map((p) => (s > 0.4 ? PH.blurPlane(p, w, h, s) : p));
      if (Lr.shake) { const t = { w, h, d: new Float32Array(n * 3) }; for (let i = 0; i < n; i++) { t.d[i * 3] = Cb[0][i]; t.d[i * 3 + 1] = Cb[1][i]; t.d[i * 3 + 2] = Cb[2][i]; } PH.op.shake(t, Lr.shake); const ta = { w, h, d: new Float32Array(n * 3) }; for (let i = 0; i < n; i++) ta.d[i * 3] = Ab[i]; PH.op.shake(ta, Lr.shake); for (let i = 0; i < n; i++) { Cb[0][i] = t.d[i * 3]; Cb[1][i] = t.d[i * 3 + 1]; Cb[2][i] = t.d[i * 3 + 2]; Ab[i] = ta.d[i * 3]; } }
      for (let i = 0; i < n; i++) {
        const a = Math.min(1, Ab[i]);
        if (first) { for (let c = 0; c < 3; c++) out[i * 3 + c] = a > 1e-4 ? Cb[c][i] / Math.max(Ab[i], 1e-4) * Math.min(1, a * 1.0001) : 0; continue; }
        if (Lr.add) { for (let c = 0; c < 3; c++) out[i * 3 + c] += Cb[c][i]; continue; }
        if (a < 1e-4) continue;
        for (let c = 0; c < 3; c++) out[i * 3 + c] = out[i * 3 + c] * (1 - a) + (Cb[c][i] / Math.max(Ab[i], 1e-4)) * a;
      }
      first = false;
    }
    const res = { w, h, d: out };
    return M.matter(res, { amount: 0.09 });
  };
  // Conversion canvas → image linéaire opaque (RVB).
  M.img = (c) => { const L = M.lin(c), n = L.w * L.h, d = new Float32Array(n * 3); for (let i = 0; i < n; i++) { d[i * 3] = L.d[i * 4]; d[i * 3 + 1] = L.d[i * 4 + 1]; d[i * 3 + 2] = L.d[i * 4 + 2]; } return { w: L.w, h: L.h, d }; };

  // ———————————————————————————————— Écriture manuscrite (feutre), sans police
  // Glyphes en tracés sur une grille : x 0..1 (largeur variable), y 0 (haut) .. 1 (ligne de base).
  const G = {
    A: "0,1 .5,0 1,1|.2,.62 .8,.62", B: "0,1 0,0 .65,0 .85,.12 .85,.35 .6,.47 0,.47|.6,.47 .9,.6 .9,.86 .68,1 0,1", C: "1,.15 .75,0 .3,0 .05,.25 0,.55 .15,.88 .45,1 .8,.95 1,.82",
    D: "0,0 0,1 .55,1 .9,.75 1,.45 .85,.15 .5,0 0,0", E: "1,0 0,0 0,1 1,1|0,.48 .75,.48", F: "1,0 0,0 0,1|0,.48 .75,.48", G: "1,.15 .75,0 .3,0 .05,.25 0,.55 .15,.88 .45,1 .85,.95 1,.75 1,.55 .6,.55",
    H: "0,0 0,1|1,0 1,1|0,.5 1,.5", I: ".5,0 .5,1|.2,0 .8,0|.2,1 .8,1", J: ".9,0 .9,.75 .7,.97 .35,1 .1,.85", K: "0,0 0,1|.95,0 0,.6|.3,.4 1,1",
    L: "0,0 0,1 .9,1", M: "0,1 .05,0 .5,.6 .95,0 1,1", N: "0,1 0,0 1,1 1,0", O: ".5,0 .12,.15 0,.5 .12,.85 .5,1 .88,.85 1,.5 .88,.15 .5,0",
    P: "0,1 0,0 .7,0 .95,.15 .95,.38 .7,.52 0,.52", Q: ".5,0 .12,.15 0,.5 .12,.85 .5,1 .88,.85 1,.5 .88,.15 .5,0|.6,.7 1.05,1.08", R: "0,1 0,0 .7,0 .95,.15 .95,.38 .7,.5 0,.5|.45,.5 1,1",
    S: ".95,.12 .7,0 .3,0 .05,.15 .08,.38 .5,.5 .92,.62 .97,.85 .7,1 .3,1 0,.88", T: "0,0 1,0|.5,0 .5,1", U: "0,0 0,.72 .2,.96 .5,1 .8,.96 1,.72 1,0",
    V: "0,0 .5,1 1,0", W: "0,0 .22,1 .5,.35 .78,1 1,0", X: "0,0 1,1|1,0 0,1", Y: "0,0 .5,.5 1,0|.5,.5 .5,1", Z: "0,0 1,0 0,1 1,1",
    0: ".5,0 .1,.2 0,.5 .1,.82 .5,1 .9,.82 1,.5 .9,.18 .5,0", 1: ".2,.2 .6,0 .6,1|.25,1 .95,1", 2: ".05,.2 .3,0 .7,0 .95,.2 .9,.45 0,1 1,1", 3: ".05,.1 .35,0 .75,0 .95,.18 .85,.4 .45,.48|.45,.48 .9,.6 .98,.82 .7,1 .3,1 0,.88",
    4: ".75,1 .75,0 0,.7 1,.7", 5: ".95,0 .15,0 .1,.45 .5,.38 .9,.52 .95,.8 .65,1 .3,1 .02,.88", 6: ".85,.05 .5,0 .15,.2 0,.6 .1,.9 .45,1 .85,.9 .95,.65 .75,.47 .4,.45 .05,.62",
    7: "0,0 1,0 .4,1", 8: ".5,.47 .15,.35 .12,.12 .5,0 .88,.12 .85,.35 .5,.47 .1,.62 .05,.85 .5,1 .95,.85 .9,.62 .5,.47", 9: ".95,.4 .6,.55 .2,.5 .05,.28 .3,.02 .7,0 .95,.25 .92,.7 .6,1 .2,.97",
    ".": ".5,.95 .5,1", ",": ".55,.9 .4,1.15", "!": ".5,0 .5,.7|.5,.95 .5,1", "?": ".05,.2 .3,0 .7,0 .95,.2 .9,.4 .5,.55 .5,.72|.5,.95 .5,1", "'": ".5,0 .45,.25", "’": ".55,0 .4,.28",
    "-": ".1,.55 .9,.55", "—": "0,.55 1,.55", "(": ".8,-.05 .35,.25 .3,.75 .8,1.05", ")": ".2,-.05 .65,.25 .7,.75 .2,1.05", ":": ".5,.3 .5,.34|.5,.9 .5,.94", "/": "1,0 0,1",
    "€": ".95,.12 .7,0 .4,0 .15,.25 .1,.5 .15,.78 .4,1 .7,1 .95,.88|0,.4 .65,.4|0,.6 .6,.6", "°": ".3,0 .55,0 .6,.2 .4,.28 .22,.18 .3,0", "+": ".5,.25 .5,.85|.15,.55 .85,.55", "=": ".1,.42 .9,.42|.1,.68 .9,.68",
    "#": ".35,0 .25,1|.75,0 .65,1|0,.35 1,.35|0,.68 1,.68", "&": "1,1 .2,.3 .3,.05 .55,0 .7,.2 .1,.65 .2,.95 .55,1 .95,.6", "♥": ".5,1 .1,.6 0,.3 .15,.05 .35,0 .5,.2 .65,0 .85,.05 1,.3 .9,.6 .5,1",
  };
  const ACC = { "É": ["E", "aigu"], "È": ["E", "grave"], "Ê": ["E", "circ"], "À": ["A", "grave"], "Â": ["A", "circ"], "Ç": ["C", "ced"], "Ô": ["O", "circ"], "Î": ["I", "circ"], "Ù": ["U", "grave"], "Û": ["U", "circ"], "Ë": ["E", "trema"], "Ï": ["I", "trema"] };
  const ACS = { aigu: ".4,-.12 .7,-.3", grave: ".3,-.3 .6,-.12", circ: ".2,-.12 .5,-.32 .8,-.12", ced: ".5,1 .55,1.15 .35,1.25", trema: ".3,-.2 .3,-.16|.7,-.2 .7,-.16" };
  const parse = (s) => s.split("|").map((p) => p.trim().split(/\s+/).map((q) => q.split(",").map(Number)));
  const WID = { I: 0.45, 1: 0.6, ".": 0.3, ",": 0.3, "!": 0.3, "'": 0.3, "’": 0.3, ":": 0.3, "(": 0.4, ")": 0.4, M: 1.05, W: 1.15, " ": 0.55, "—": 1.0, "-": 0.6, "°": 0.5 };
  // M.hand(ctx, "6 ANS", x, y, taille, { color, width, seed, slant, jitter, spacing, ink }) ; renvoie la largeur.
  M.hand = (ctx, text, x, y, size, o = {}) => {
    const rr = PH.rng(o.seed ?? 9), jn = M.N((o.seed ?? 9) + 101), jit = o.jitter ?? 0.04, sl = o.slant ?? 0.08, sp = o.spacing ?? 0.22;
    const lw = (o.width ?? 0.11) * size, col = o.color || [20, 20, 30];
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
    let cx = x, base = y;
    for (const ch0 of text.toUpperCase()) {
      if (ch0 === "\n") { cx = x; base += size * 1.5; continue; }
      let ch = ch0, acc = null;
      if (ACC[ch]) { acc = ACC[ch][1]; ch = ACC[ch][0]; }
      const wid = (WID[ch] ?? 0.78) * (0.92 + rr() * 0.16), sc = size * (0.94 + rr() * 0.1), dy = (rr() - 0.5) * size * 0.08;
      const strokes = G[ch] ? parse(G[ch]) : [];
      if (acc) strokes.push(...parse(ACS[acc]));
      for (const st of strokes) {
        ctx.beginPath();
        const P = st.map(([px, py], k) => [
          cx + (px * wid + (1 - py) * sl) * sc * 0.75 + PH.fbm(jn, cx * 0.01 + k * 0.7, py * 2, 2) * jit * size * 3,
          base - sc + py * sc + dy + PH.fbm(jn, cx * 0.01 + 40 + k * 0.7, px * 2, 2) * jit * size * 3]);
        // spline de Catmull-Rom (tracé arrondi du feutre), droite pour deux points
        ctx.moveTo(...P[0]);
        if (P.length < 3) for (let k = 1; k < P.length; k++) ctx.lineTo(...P[k]);
        else for (let k = 0; k < P.length - 1; k++) {
          const p0 = P[Math.max(0, k - 1)], p1 = P[k], p2 = P[k + 1], p3 = P[Math.min(P.length - 1, k + 2)], tt = o.round ?? 0.5;
          ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * tt / 3, p1[1] + (p2[1] - p0[1]) * tt / 3, p2[0] - (p3[0] - p1[0]) * tt / 3, p2[1] - (p3[1] - p1[1]) * tt / 3, p2[0], p2[1]);
        }
        for (let pass = 0; pass < 2; pass++) {
          ctx.strokeStyle = M.rgba(col, pass ? 0.35 : (o.ink ?? 0.92)); ctx.lineWidth = lw * (pass ? 0.55 : 1) * (0.9 + rr() * 0.2);
          ctx.stroke();
        }
      }
      cx += (wid * 0.75 + sp) * sc;
    }
    ctx.restore();
    return cx - x;
  };

  // ———————————————————————————————— Aides de dessin 2D
  // Ombre douce d’une forme (fonction de tracé) : on dessine la forme en noir, flou, décalée.
  M.softShadow = (ctx, pathFn, { blur = 20, dx = 0, dy = 10, alpha = 0.45, color = [0, 0, 0] } = {}) => {
    const c = M.cv(ctx.canvas.width, ctx.canvas.height), x = M.cx(c);
    x.fillStyle = M.rgba(color, 1); x.translate(dx, dy); pathFn(x); x.fill();
    ctx.save(); ctx.globalAlpha = alpha; ctx.filter = `blur(${blur}px)`; ctx.drawImage(c, 0, 0); ctx.restore();
  };
  // Ombre de contact (ellipse floue).
  M.blob = (ctx, x, y, rx, ry, alpha = 0.5, blur = 12) => { ctx.save(); ctx.filter = `blur(${blur}px)`; ctx.fillStyle = `rgba(0,0,0,${alpha})`; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); ctx.restore(); };
  // Dégradé radial de lumière (mode additif possible).
  M.glow = (ctx, x, y, r, c, a = 1, op = "lighter") => { ctx.save(); ctx.globalCompositeOperation = op; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, M.rgba(c, a)); g.addColorStop(0.35, M.rgba(c, a * 0.35)); g.addColorStop(1, M.rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore(); };
  // Texte « imprimé » (police système, repli sûr).
  M.font = (px, weight = 400, fam = "Inter, 'Helvetica Neue', Arial, sans-serif") => `${weight} ${px}px ${fam}`;
  M.text = (ctx, s, x, y, { size = 24, weight = 400, fam, color = [20, 20, 20], align = "left", base = "alphabetic", rot = 0, alpha = 1, ls = 0 } = {}) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = M.font(size, weight, fam); ctx.fillStyle = M.rgba(color, alpha); ctx.textAlign = align; ctx.textBaseline = base;
    if (ls) ctx.letterSpacing = ls + "px";
    ctx.fillText(s, 0, 0); ctx.restore();
  };
  // Remplit un canvas avec un motif (canvas) répété, mis à l’échelle.
  M.fillPattern = (ctx, tex, scale = 1, rot = 0, path = null) => {
    const p = ctx.createPattern(tex, "repeat"); p.setTransform(new DOMMatrix().rotate((rot * 180) / Math.PI).scale(scale));
    ctx.save(); ctx.fillStyle = p;
    if (path) ctx.fill(path);
    else {
      // tout le canvas, même sous une transformation (translate, rotate) : on remplit l’antécédent de ses coins
      const inv = ctx.getTransform().inverse(), cw = ctx.canvas.width, ch = ctx.canvas.height;
      const q = [[0, 0], [cw, 0], [0, ch], [cw, ch]].map(([a, b]) => inv.transformPoint(new DOMPoint(a, b)));
      const xs = q.map((p) => p.x), ys = q.map((p) => p.y), x0 = Math.min(...xs), y0 = Math.min(...ys);
      ctx.fillRect(x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0);
    }
    ctx.restore();
  };
  // Déformation perspective d’un canvas source vers un quadrilatère (tl, tr, br, bl) du canvas cible.
  M.warp = (ctx, src, q, { alpha = 1, light = null } = {}) => {
    const W = ctx.canvas.width, H = ctx.canvas.height, L = M.lin(src), mips = M.mips(L);
    // homographie carré unité → quad
    const [p0, p1, p2, p3] = q;
    const dx1 = p1[0] - p2[0], dx2 = p3[0] - p2[0], dy1 = p1[1] - p2[1], dy2 = p3[1] - p2[1];
    const sx = p0[0] - p1[0] + p2[0] - p3[0], sy = p0[1] - p1[1] + p2[1] - p3[1];
    const den = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / den, hh = (dx1 * sy - sx * dy1) / den;
    const a = p1[0] - p0[0] + g * p1[0], b = p3[0] - p0[0] + hh * p3[0], c = p0[0], d = p1[1] - p0[1] + g * p1[1], e = p3[1] - p0[1] + hh * p3[1], f = p0[1];
    // inverse
    const A = [[a, b, c], [d, e, f], [g, hh, 1]];
    const det = A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
    const I = [
      [(A[1][1] * A[2][2] - A[1][2] * A[2][1]) / det, (A[0][2] * A[2][1] - A[0][1] * A[2][2]) / det, (A[0][1] * A[1][2] - A[0][2] * A[1][1]) / det],
      [(A[1][2] * A[2][0] - A[1][0] * A[2][2]) / det, (A[0][0] * A[2][2] - A[0][2] * A[2][0]) / det, (A[0][2] * A[1][0] - A[0][0] * A[1][2]) / det],
      [(A[1][0] * A[2][1] - A[1][1] * A[2][0]) / det, (A[0][1] * A[2][0] - A[0][0] * A[2][1]) / det, (A[0][0] * A[1][1] - A[0][1] * A[1][0]) / det],
    ];
    const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
    const X0 = Math.max(0, Math.floor(Math.min(...xs))), X1 = Math.min(W - 1, Math.ceil(Math.max(...xs))), Y0 = Math.max(0, Math.floor(Math.min(...ys))), Y1 = Math.min(H - 1, Math.ceil(Math.max(...ys)));
    const bw = X1 - X0 + 1, bh = Y1 - Y0 + 1; if (bw <= 0 || bh <= 0) return;
    const img = ctx.getImageData(X0, Y0, bw, bh), p = img.data, s4 = [0, 0, 0, 0], s5 = [0, 0, 0, 0];
    const uvAt = (X, Y) => { const z = I[2][0] * X + I[2][1] * Y + I[2][2]; return [(I[0][0] * X + I[0][1] * Y + I[0][2]) / z, (I[1][0] * X + I[1][1] * Y + I[1][2]) / z]; };
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      // suréchantillonnage 2×2 sur les bords pour l’anticrénelage
      let r = 0, gg = 0, bb = 0, aa = 0, cnt = 0;
      const [u0, v0] = uvAt(x + 0.5, y + 0.5), [u1, v1] = uvAt(x + 1.5, y + 0.5);
      const fp = Math.max(Math.abs(u1 - u0) * L.w, Math.abs(v1 - v0) * L.h), lev = Math.max(0, Math.min(mips.length - 1, Math.log2(Math.max(fp, 1e-6)))), l0 = Math.floor(lev), fl = lev - l0;
      for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
        const [u, v] = uvAt(x + ox, y + oy); cnt++;
        if (u < 0 || u > 1 || v < 0 || v > 1) continue;
        sample(mips[l0], u, v, false, s4);
        if (fl > 0.01 && l0 + 1 < mips.length) { sample(mips[l0 + 1], u, v, false, s5); for (let k = 0; k < 4; k++) s4[k] += (s5[k] - s4[k]) * fl; }
        let lm = 1; if (light) lm = light(u, v);
        r += s4[0] * s4[3] * lm; gg += s4[1] * s4[3] * lm; bb += s4[2] * s4[3] * lm; aa += s4[3];
      }
      if (aa <= 0) continue;
      const A2 = (aa / cnt) * alpha, k = ((y - Y0) * bw + (x - X0)) * 4;
      const toS = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) * 255;
      const cr = toS(Math.min(1, r / aa)), cg = toS(Math.min(1, gg / aa)), cb = toS(Math.min(1, bb / aa));
      p[k] = p[k] * (1 - A2) + cr * A2; p[k + 1] = p[k + 1] * (1 - A2) + cg * A2; p[k + 2] = p[k + 2] * (1 - A2) + cb * A2; p[k + 3] = Math.min(255, p[k + 3] + A2 * 255 * (1 - p[k + 3] / 255));
    }
    ctx.putImageData(img, X0, Y0);
  };

  // Cylindre ou cône vu légèrement de haut (gobelet, mug, canette, bougie, thermos), avec étiquette enroulée.
  // o : { cx, y0 (haut), y1 (bas), r0, r1, ell (aplatissement des ellipses, 0..1), color [sRGB], tex (canvas couvrant 360°),
  //       rot (rotation de l’étiquette, 0..1), light [lx, ly] (direction 2D), amb, kd, spec, shin, alpha, inner (couleur intérieure),
  //       fill (niveau du liquide 0..1 depuis le haut, ou null), liquid [sRGB], rim (épaisseur du bord en px), lip (bourrelet) }
  M.cylinder = (ctx, o) => {
    const { cx, y0, y1, r0, r1 } = o, ell = o.ell ?? 0.25, L = norm([...(o.light || [-0.5, -0.3]), 0.8]);
    const col = (o.color || [240, 240, 235]).map((v) => LUT[v | 0]), amb = o.amb ?? 0.35, kd = o.kd ?? 0.75, spec = o.spec ?? 0.1, shin = o.shin ?? 30;
    const T = o.tex ? M.lin(o.tex) : null, s4 = [0, 0, 0, 0];
    const W = ctx.canvas.width, H = ctx.canvas.height, rmax = Math.max(r0, r1);
    const X0 = Math.max(0, Math.floor(cx - rmax - 2)), X1 = Math.min(W - 1, Math.ceil(cx + rmax + 2));
    const Y0 = Math.max(0, Math.floor(y0 - ell * rmax - 2)), Y1 = Math.min(H - 1, Math.ceil(y1 + ell * rmax + 2));
    const img = ctx.getImageData(X0, Y0, X1 - X0 + 1, Y1 - Y0 + 1), p = img.data, bw = X1 - X0 + 1;
    const toS = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(0, v), 1 / 2.4) - 0.055) * 255;
    const Hh = y1 - y0, V = [0, 0, 1];
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      // on cherche t (hauteur) tel que le point (x, y) soit sur la face avant
      let t = (y - y0) / Hh, hit = false, s = 0, r = 0;
      for (let it = 0; it < 4; it++) { r = r0 + (r1 - r0) * M.clamp(t); s = (x + 0.5 - cx) / r; if (Math.abs(s) > 1) break; const cphi = Math.sqrt(1 - s * s); t = (y + 0.5 - ell * r * cphi - y0) / Hh; hit = true; }
      if (!hit || t < 0 || t > 1 || Math.abs(s) > 1) continue;
      // anticrénelage horizontal sur les bords
      const edge = M.clamp((1 - Math.abs(s)) * r * 1.2);
      const phi = Math.asin(s), nx = s, nz = Math.cos(phi), ny = -(r1 - r0) / Hh * 0.6;
      const nl = Math.hypot(nx, ny, nz), n0 = nx / nl, n1 = ny / nl, n2 = nz / nl;
      let c = col;
      if (T) { const u = (((phi / (2 * Math.PI) + 0.5 + (o.rot || 0)) % 1) + 1) % 1; sample(T, u, M.clamp(t), true, s4); const a = s4[3]; c = [col[0] * (1 - a) + s4[0] * a, col[1] * (1 - a) + s4[1] * a, col[2] * (1 - a) + s4[2] * a]; }
      const nd = Math.max(0, n0 * L[0] + n1 * L[1] + n2 * L[2]);
      const hx = L[0], hy = L[1], hz = L[2] + 1, hl = Math.hypot(hx, hy, hz), sp = Math.pow(Math.max(0, (n0 * hx + n1 * hy + n2 * hz) / hl), shin) * spec;
      const fres = Math.pow(1 - n2, 3) * (o.fresnel ?? 0.15);
      const lum = amb + kd * nd;
      const k = ((y - Y0) * bw + (x - X0)) * 4, a = edge * (o.alpha ?? 1);
      const rr = toS(c[0] * lum + sp + fres), gg = toS(c[1] * lum + sp + fres), bb = toS(c[2] * lum + sp + fres);
      p[k] = p[k] * (1 - a) + rr * a; p[k + 1] = p[k + 1] * (1 - a) + gg * a; p[k + 2] = p[k + 2] * (1 - a) + bb * a; p[k + 3] = Math.max(p[k + 3], a * 255);
    }
    ctx.putImageData(img, X0, Y0);
    // ouverture : intérieur, liquide, bord
    if (o.open !== false) {
      ctx.save();
      const ry = ell * r0;
      ctx.beginPath(); ctx.ellipse(cx, y0, r0, ry, 0, 0, 7); ctx.closePath();
      const inner = o.inner || [200, 195, 185];
      const g = ctx.createLinearGradient(cx - r0, y0, cx + r0, y0);
      g.addColorStop(0, M.rgba(inner.map((v) => v * 0.95))); g.addColorStop(0.6, M.rgba(inner.map((v) => v * 0.7))); g.addColorStop(1, M.rgba(inner.map((v) => v * 0.45)));
      ctx.fillStyle = g; ctx.fill();
      if (o.fill != null) {
        const ty = y0 + Hh * o.fill, tr = r0 + (r1 - r0) * o.fill;
        ctx.save(); ctx.clip(); ctx.beginPath(); ctx.ellipse(cx, ty, tr, ell * tr, 0, 0, 7); ctx.fillStyle = M.rgba(o.liquid || [40, 22, 12]); ctx.fill();
        if (o.liquidShine !== false) { ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(255,240,220,.10)"; ctx.beginPath(); ctx.ellipse(cx - tr * 0.3, ty - ell * tr * 0.2, tr * 0.4, ell * tr * 0.25, 0, 0, 7); ctx.fill(); }
        ctx.restore();
      }
      ctx.lineWidth = o.rim ?? Math.max(1.5, r0 * 0.04); ctx.strokeStyle = M.rgba((o.rimColor || o.color || [240, 240, 235]).map((v) => Math.min(255, v * 1.05)));
      ctx.beginPath(); ctx.ellipse(cx, y0, r0, ry, 0, 0, 7); ctx.stroke();
      if (o.lip) { ctx.lineWidth = o.lip; ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.ellipse(cx, y0 - 0.5, r0, ry, 0, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke(); }
      ctx.restore();
    }
  };

  // Photo d’objets posés à plat : on incline le plan (le haut s’éloigne), puis flou progressif
  // (net autour de « focus », 0 = haut, 1 = bas). Renvoie une image linéaire.
  M.flatlay = (src, { tilt = 0.14, blur = 8, focus = 0.6, nearK = 0.6, over = 0.04 } = {}) => {
    const W = M.W, H = M.H, c = M.cv(W, H), x = M.cx(c); // sortie au format de la page, quelle que soit la source
    x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
    M.warp(x, src, [[-over * W, -over * H], [(1 + over) * W, -over * H], [(1 + over + tilt) * W, (1 + over * 0.6) * H], [-(over + tilt) * W, (1 + over * 0.6) * H]]);
    const img = M.img(c), n = W * H, coc = new Float32Array(n);
    M.matter(img, { amount: 0.1 });
    for (let y = 0; y < H; y++) { const t = y / H, v = t < focus ? blur * Math.pow((focus - t) / focus, 1.3) : -blur * nearK * Math.pow((t - focus) / (1 - focus), 1.3); for (let i = 0; i < W; i++) coc[y * W + i] = v; }
    return M.dofSmooth(img, coc);
  };
  // Flou variable sans occultation (plans continus) : interpolation entre des versions floues de toute l’image.
  M.dofSmooth = (img, coc, levels = [0, 1, 2, 3.5, 5.5, 8, 12, 17, 24, 34, 48]) => {
    const { w, h, d } = img, n = w * h, planes = [0, 1, 2].map((c) => { const p = new Float32Array(n); for (let i = 0; i < n; i++) p[i] = d[i * 3 + c]; return p; });
    let maxc = 0; for (let i = 0; i < n; i++) maxc = Math.max(maxc, Math.abs(coc[i]));
    const L = levels.filter((l, k) => k === 0 || levels[k - 1] < maxc), B = L.map((s) => planes.map((p) => (s > 0.4 ? PH.blurPlane(p, w, h, s) : p)));
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = Math.abs(coc[i]); let j = 0; while (j < L.length - 1 && L[j + 1] < a) j++; const t = j < L.length - 1 ? M.clamp((a - L[j]) / (L[j + 1] - L[j])) : 0; for (let c = 0; c < 3; c++) out[i * 3 + c] = B[j][c][i] * (1 - t) + (j < L.length - 1 ? B[j + 1][c][i] * t : 0); }
    return { w, h, d: out };
  };
  // Variation de matière (anti « aplat vectoriel ») : modulation douce de la luminance à plusieurs échelles,
  // plus un léger désaccord de teinte. À appliquer sur l’image linéaire avant le développement.
  M.matter = (img, { amount = 0.06, seed = 9, scale = 1 } = {}) => {
    const { w, h, d } = img, n1 = M.N(seed), n2 = M.N(seed + 1), n3 = M.N(seed + 2);
    const small = M.pix(Math.ceil(w / 4), Math.ceil(h / 4), (x, y) => { const v = 0.6 * PH.fbm(n1, x * 0.04 / scale, y * 0.04 / scale, 4) + 0.4 * PH.fbm(n2, x * 0.3 / scale, y * 0.3 / scale, 2); const t = PH.fbm(n3, x * 0.02, y * 0.02, 2); return [128 + v * 127, 128 + t * 127, 0]; });
    const L = M.lin(small), r = PH.rng(seed);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = (((y / 4) | 0) * small.width + ((x / 4) | 0)) * 4, v = (L.d[k] ** (1 / 2.2) - 0.5) * 2, t = (L.d[k + 1] ** (1 / 2.2) - 0.5) * 2;
      const g = 1 + v * amount + (r() - 0.5) * amount * 0.5, i = (y * w + x) * 3;
      d[i] *= g * (1 + t * amount * 0.25); d[i + 1] *= g; d[i + 2] *= g * (1 - t * amount * 0.25);
    }
    return img;
  };
  // Déplacement par bruit (bords « organiques ») d’une image linéaire : casse les contours trop géométriques.
  M.displace = (img, { amp = 2.5, scale = 0.02, seed = 13 } = {}) => {
    const { w, h, d } = img, n1 = M.N(seed), n2 = M.N(seed + 1), o = new Float32Array(d.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = PH.fbm(n1, x * scale, y * scale, 3) * amp + PH.fbm(n2, x * scale * 6, y * scale * 6, 2) * amp * 0.4, dy = PH.fbm(n2, x * scale, y * scale, 3) * amp;
      const sx = Math.min(w - 1, Math.max(0, Math.round(x + dx))), sy = Math.min(h - 1, Math.max(0, Math.round(y + dy))), i = (y * w + x) * 3, j = (sy * w + sx) * 3;
      o[i] = d[j]; o[i + 1] = d[j + 1]; o[i + 2] = d[j + 2];
    }
    img.d = o; return img;
  };
  // Multiplie une image linéaire par un éclairage fn(x, y) → gain (ou [r, g, b]).
  M.light = (img, fn) => { const { w, h, d } = img; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const g = fn(x / w, y / h), i = (y * w + x) * 3; if (typeof g === "number") { d[i] *= g; d[i + 1] *= g; d[i + 2] *= g; } else { d[i] *= g[0]; d[i + 1] *= g[1]; d[i + 2] *= g[2]; } } return img; };
  // Ombre douce sous une forme (Path2D) : décalée, floue.
  M.dropShadow = (ctx, path, { dx = 14, dy = 18, blur = 18, alpha = 0.45 } = {}) => {
    const c = M.cv(ctx.canvas.width, ctx.canvas.height), x = M.cx(c); x.translate(dx, dy); x.fillStyle = "#000"; x.fill(path);
    ctx.save(); ctx.globalAlpha = alpha; ctx.filter = `blur(${blur}px)`; ctx.drawImage(c, 0, 0); ctx.restore();
  };
  // Assiette ronde vue de dessus (légère perspective ry/rx), porcelaine, liseré, ombre.
  M.plate = (ctx, cx, cy, rx, ry, { color = [246, 244, 238], rim = null, deco = null, shadow = 0.4 } = {}) => {
    const p = new Path2D(); p.ellipse(cx, cy, rx, ry, 0, 0, 7);
    M.dropShadow(ctx, p, { dx: rx * 0.05, dy: ry * 0.1, blur: rx * 0.08, alpha: shadow });
    const g = ctx.createRadialGradient(cx - rx * 0.3, cy - ry * 0.4, rx * 0.1, cx, cy, rx);
    g.addColorStop(0, M.rgba(color.map((v) => Math.min(255, v * 1.04)))); g.addColorStop(0.7, M.rgba(color)); g.addColorStop(1, M.rgba(color.map((v) => v * 0.82)));
    ctx.fillStyle = g; ctx.fill(p);
    ctx.strokeStyle = "rgba(0,0,0,.08)"; ctx.lineWidth = rx * 0.02; ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.72, ry * 0.72, 0, 0, 7); ctx.stroke();
    if (rim) { ctx.strokeStyle = M.rgba(rim); ctx.lineWidth = rx * 0.025; ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.93, ry * 0.93, 0, 0, 7); ctx.stroke(); }
    if (deco) deco(ctx);
    ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.ellipse(cx - rx * 0.45, cy - ry * 0.55, rx * 0.25, ry * 0.08, -0.4, 0, 7); ctx.fill();
  };

  // ———————————————————————————————— Développement « téléphone »
  // Profils de départ ; chaque page peut surcharger n’importe quelle clé.
  M.PROFILES = {
    day: { iso: 80, read: 0.0015, hdr: 0.35, exposure: 1.0, bloom: 0.08, vignette: 0.32, sharpen: 0.55, denoise: [1.5, 0.4], jpeg: 0.86, sat: 1.12 },
    overcast: { iso: 160, read: 0.002, hdr: 0.4, exposure: 1.05, bloom: 0.06, vignette: 0.3, sharpen: 0.55, denoise: [2, 0.5], jpeg: 0.86, sat: 1.05 },
    indoor: { iso: 640, read: 0.003, hdr: 0.45, exposure: 1.0, bloom: 0.14, vignette: 0.4, sharpen: 0.6, denoise: [3, 0.7], jpeg: 0.85, sat: 1.06 },
    night: { iso: 2500, read: 0.006, hdr: 0.5, exposure: 1.0, bloom: 0.3, vignette: 0.5, sharpen: 0.75, denoise: [4, 1.0], jpeg: 0.82, sat: 1.1 },
    flash: { iso: 400, read: 0.004, hdr: 0.15, exposure: 1.0, bloom: 0.18, vignette: 0.55, sharpen: 0.6, denoise: [3, 0.7], jpeg: 0.84, sat: 1.08 },
    old: { iso: 400, read: 0.006, hdr: 0.0, exposure: 1.0, bloom: 0.1, vignette: 0.45, sharpen: 0.9, denoise: [2, 0.5], jpeg: 0.72, sat: 1.0 },
    clean: { iso: 30, read: 0.0008, hdr: 0.2, exposure: 1.0, bloom: 0.04, vignette: 0.15, sharpen: 0.35, denoise: [1, 0.3], jpeg: 0.9, sat: 1.05 },
  };
  // img : { w, h, d } linéaire (RVB). Renvoie un canvas sRGB.
  M.develop = async (img, o = {}) => {
    const P = { ...M.PROFILES[o.profile || "day"], ...o };
    const im = { w: img.w, h: img.h, d: new Float32Array(img.d) };
    const { w, h } = im, n = w * h;
    if (P.wobble !== 0) M.displace(im, { amp: P.wobble ?? 2.2 });
    if (P.shake) PH.op.shake(im, P.shake);
    if (P.soft) PH.blur(im, P.soft);
    PH.op.wb(im, { gain: P.wb || [1, 1, 1], exposure: P.exposure });
    if (P.flash) PH.op.flash(im, P.flash);
    if (P.hdr) {
      // HDR local façon téléphone : on rapproche la luminance locale de la moyenne (ombres relevées, ciels tenus).
      const Y = new Float32Array(n); let mean = 0;
      for (let i = 0; i < n; i++) { Y[i] = Math.log(1e-4 + 0.2126 * im.d[i * 3] + 0.7152 * im.d[i * 3 + 1] + 0.0722 * im.d[i * 3 + 2]); mean += Y[i]; }
      mean /= n; const B = PH.blurPlane(Y, w, h, Math.max(w, h) / 24);
      for (let i = 0; i < n; i++) { const g = Math.exp((mean - B[i]) * P.hdr); im.d[i * 3] *= g; im.d[i * 3 + 1] *= g; im.d[i * 3 + 2] *= g; }
    }
    if (P.bloom) PH.op.bloom(im, { threshold: P.bloomT ?? 0.85, strength: P.bloom, radii: [3, 12, 40], tint: P.bloomTint || [1, 1, 1] });
    if (P.lens !== false) PH.op.lens(im, { k1: P.k1 ?? -0.015, ca: P.ca ?? 0.0012, zoom: 1.0 });
    if (P.vignette) PH.op.vignette(im, { amount: P.vignette, cx: 0.5, cy: 0.5, power: 2.4 });
    if (P.sat && P.sat !== 1) PH.op.saturation(im, { s: P.sat });
    PH.op.sensor(im, { iso: P.iso, read: P.read, chroma: P.chroma ?? 0.7, seed: P.seed ?? 5 });
    if (P.denoise) PH.op.denoise(im, { chroma: P.denoise[0], luma: P.denoise[1] });
    if (P.sharpen) PH.op.sharpen(im, { radius: P.sharpR ?? 1.1, amount: P.sharpen });
    let cv = M.cv(w, h);
    PH.toCanvas(im, cv, { tone: P.tone || "aces", exposure: P.toneExp ?? 1.45 });
    if (P.post) P.post(M.cx(cv), cv);
    // horizon penché + recadrage (le zoom cache les coins)
    if (P.tilt) {
      const t = M.cv(w, h), x = M.cx(t), a = (P.tilt * Math.PI) / 180, z = Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)) * Math.max(w / h, h / w);
      x.fillStyle = "#000"; x.fillRect(0, 0, w, h); x.translate(w / 2, h / 2); x.rotate(a); x.scale(z, z); x.drawImage(cv, -w / 2, -h / 2); cv = t;
    }
    if (P.finger) M.finger(cv, P.finger);
    if (P.jpeg) await PH.jpeg(cv, P.jpeg);
    if (P.whatsup) await PH.jpeg(cv, 0.68);
    return cv;
  };
  // Doigt devant l’objectif : masse rose-orangé très floue, translucide, dans un coin.
  M.finger = (cv, corner = "tl") => {
    const w = cv.width, h = cv.height, c = M.cv(w, h), x = M.cx(c);
    const pos = { tl: [-0.02, -0.02, 0.7], tr: [1.02, -0.02, 2.4], bl: [-0.02, 1.02, -0.8], br: [1.02, 1.02, 3.9] }[corner] || [0, 0, 0.7];
    x.translate(pos[0] * w, pos[1] * h); x.rotate(pos[2]);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, w * 0.34);
    g.addColorStop(0, "rgba(120,48,40,1)"); g.addColorStop(0.55, "rgba(196,92,70,.95)"); g.addColorStop(0.8, "rgba(240,150,120,.55)"); g.addColorStop(1, "rgba(255,190,160,0)");
    x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, w * 0.3, w * 0.17, 0, 0, 7); x.fill();
    const t = M.cx(cv); t.save(); t.filter = `blur(${Math.round(w * 0.03)}px)`; t.drawImage(c, 0, 0); t.restore();
  };

  // ———————————————————————————————— Fin de page
  // Affiche le canvas final à 1:1 (compatible avec render.mjs) et signale qu’il est prêt.
  M.finish = (cv, o = {}) => {
    document.body.style.margin = "0"; document.body.style.background = o.transparent ? "transparent" : "#000";
    cv.style.display = "block"; document.body.appendChild(cv);
    window.__size = { w: cv.width, h: cv.height, ...o };
    window.__export = (q = 0.86) => cv.toDataURL(o.png ? "image/png" : "image/webp", q);
    window.__ready = true;
  };
  // Exécute une page asynchrone et remonte les erreurs.
  M.run = (fn) => { (async () => { try { if (document.fonts) await document.fonts.ready; await fn(); } catch (e) { console.error(e && e.stack ? e.stack : String(e)); } })(); };
})();
