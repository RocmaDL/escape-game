// Prototype de kit/photo.js : « développement » photographique en lumière linéaire.
// Une image flottante { w, h, d: Float32Array(w*h*3) } en RVB LINÉAIRE (pas en sRGB) :
// exposition, flash à décroissance, bloom, bruit de capteur, débruitage de téléphone,
// accentuation, objectif (distorsion, aberration, vignettage), puis courbe filmique + sRGB.
// Tout est déterministe (graines).
(function () {
  const PH = (window.PH = {});

  // ——— Aléatoire et bruit
  PH.rng = (seed = 1) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  // Bruit de gradient 2D (Perlin simplifié) + fBm.
  PH.noise = (seed = 1) => {
    const r = PH.rng(seed), p = new Uint8Array(512), g = new Float32Array(512);
    const perm = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [perm[i], perm[j]] = [perm[j], perm[i]]; }
    for (let i = 0; i < 512; i++) { p[i] = perm[i & 255]; g[i] = r() * Math.PI * 2; }
    const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    const grad = (h, x, y) => Math.cos(g[h]) * x + Math.sin(g[h]) * y;
    return (x, y) => {
      const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, xf = x - Math.floor(x), yf = y - Math.floor(y);
      const u = fade(xf), v = fade(yf);
      const aa = p[p[X] + Y], ab = p[p[X] + Y + 1], ba = p[p[X + 1] + Y], bb = p[p[X + 1] + Y + 1];
      const x1 = grad(aa, xf, yf) + u * (grad(ba, xf - 1, yf) - grad(aa, xf, yf));
      const x2 = grad(ab, xf, yf - 1) + u * (grad(bb, xf - 1, yf - 1) - grad(ab, xf, yf - 1));
      return (x1 + v * (x2 - x1)) * 1.4;
    };
  };
  PH.fbm = (n, x, y, oct = 5, lac = 2, gain = 0.5) => {
    let s = 0, a = 1, f = 1, norm = 0;
    for (let i = 0; i < oct; i++) { s += a * n(x * f, y * f); norm += a; a *= gain; f *= lac; }
    return s / norm;
  };
  // Texture procédurale → canvas (fn(x, y) → [r, g, b] en 0..255).
  PH.texture = (w, h, fn) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const x = c.getContext("2d"), d = x.createImageData(w, h), p = d.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const [r, g, b] = fn(i, j), k = (j * w + i) * 4;
      p[k] = r; p[k + 1] = g; p[k + 2] = b; p[k + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    return c;
  };

  // ——— Conversions sRGB ⇄ linéaire
  const LUT = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const c = i / 255; LUT[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  const toS = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  PH.fromCanvas = (cv, w = cv.width, h = cv.height) => {
    const c = cv.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data, d = new Float32Array(w * h * 3);
    for (let i = 0, j = 0; i < c.length; i += 4, j += 3) { d[j] = LUT[c[i]]; d[j + 1] = LUT[c[i + 1]]; d[j + 2] = LUT[c[i + 2]]; }
    return { w, h, d };
  };
  PH.fromImage = async (src, w, h) => {
    const im = new Image();
    im.src = src;
    await im.decode();
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.imageSmoothingQuality = "high";
    x.drawImage(im, 0, 0, w, h);
    return PH.fromCanvas(c);
  };
  PH.clone = (im) => ({ w: im.w, h: im.h, d: new Float32Array(im.d) });

  // Courbe filmique (ACES, approximation de Narkowicz) puis sRGB, dans un canvas.
  PH.toCanvas = (im, cv, { tone = "aces", exposure = 1 } = {}) => {
    const { w, h, d } = im;
    cv.width = w; cv.height = h;
    const x = cv.getContext("2d", { willReadFrequently: true }), o = x.createImageData(w, h), p = o.data;
    const aces = (v) => { v *= exposure; return Math.min(1, Math.max(0, (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14))); };
    const lin = (v) => Math.min(1, Math.max(0, v * exposure));
    const f = tone === "aces" ? aces : lin;
    for (let i = 0, j = 0; j < d.length; i += 4, j += 3) {
      p[i] = toS(f(d[j])) * 255; p[i + 1] = toS(f(d[j + 1])) * 255; p[i + 2] = toS(f(d[j + 2])) * 255; p[i + 3] = 255;
    }
    x.putImageData(o, 0, 0);
    return cv;
  };

  // ——— Flou rapide (3 boîtes ≈ gaussienne) sur un plan flottant
  function boxH(src, dst, w, h, r) {
    const iarr = 1 / (r + r + 1);
    for (let y = 0; y < h; y++) {
      let ti = y * w, li = ti, ri = ti + r;
      const fv = src[ti], lv = src[ti + w - 1];
      let val = (r + 1) * fv;
      for (let j = 0; j < r; j++) val += src[ti + Math.min(j, w - 1)];
      for (let j = 0; j <= r; j++) { val += src[Math.min(ri++, y * w + w - 1)] - fv; dst[ti++] = val * iarr; }
      for (let j = r + 1; j < w - r; j++) { val += src[ri++] - src[li++]; dst[ti++] = val * iarr; }
      for (let j = w - r; j < w; j++) { val += lv - src[li++]; dst[ti++] = val * iarr; }
    }
  }
  function transpose(src, dst, w, h) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) dst[x * h + y] = src[y * w + x]; }
  PH.blurPlane = (pl, w, h, sigma) => {
    if (sigma < 0.5) return pl;
    const n = 3, wIdeal = Math.sqrt((12 * sigma * sigma) / n + 1);
    let wl = Math.floor(wIdeal); if (wl % 2 === 0) wl--;
    const m = Math.round((12 * sigma * sigma - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4));
    const sizes = [0, 1, 2].map((i) => (i < m ? wl : wl + 2));
    let a = pl, b = new Float32Array(pl.length), t = new Float32Array(pl.length);
    for (const s of sizes) { const r = (s - 1) >> 1; boxH(a, b, w, h, r); transpose(b, t, w, h); boxH(t, b, h, w, r); transpose(b, a === pl ? (a = new Float32Array(pl.length)) : a, h, w); }
    return a;
  };
  const split = (im) => { const n = im.w * im.h, c = [new Float32Array(n), new Float32Array(n), new Float32Array(n)]; for (let i = 0; i < n; i++) { c[0][i] = im.d[i * 3]; c[1][i] = im.d[i * 3 + 1]; c[2][i] = im.d[i * 3 + 2]; } return c; };
  const join = (im, c) => { const n = im.w * im.h; for (let i = 0; i < n; i++) { im.d[i * 3] = c[0][i]; im.d[i * 3 + 1] = c[1][i]; im.d[i * 3 + 2] = c[2][i]; } return im; };
  PH.blur = (im, sigma) => join(im, split(im).map((p) => PH.blurPlane(p, im.w, im.h, sigma)));

  // ——— Opérations de développement (toutes en place, en linéaire)
  PH.op = {
    // Balance des blancs / teinte + exposition.
    wb(im, { gain = [1, 1, 1], exposure = 1 }) { const d = im.d; for (let i = 0; i < d.length; i += 3) { d[i] *= gain[0] * exposure; d[i + 1] *= gain[1] * exposure; d[i + 2] *= gain[2] * exposure; } },
    // Flash du téléphone : éclairement en 1/r² depuis un point, sur une carte de profondeur facultative.
    flash(im, { cx = 0.5, cy = 0.45, power = 1.2, falloff = 1.6, color = [1, 0.97, 0.92], depth = null }) {
      const { w, h, d } = im, R = Math.hypot(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, r = Math.hypot(x / R - cx * w / R, y / R - cy * h / R);
        const z = depth ? depth[i] : 1, e = power / (z * z) / (1 + falloff * r * r * 8);
        d[i * 3] *= 1 + e * color[0]; d[i * 3 + 1] *= 1 + e * color[1]; d[i * 3 + 2] *= 1 + e * color[2];
      }
    },
    // Halo autour des hautes lumières (plusieurs rayons, comme une vraie diffusion d’objectif).
    bloom(im, { threshold = 0.9, strength = 0.25, radii = [4, 16, 48], tint = [1, 1, 1] }) {
      const { w, h, d } = im, n = w * h, c = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
      for (let i = 0; i < n; i++) { const l = 0.2126 * d[i * 3] + 0.7152 * d[i * 3 + 1] + 0.0722 * d[i * 3 + 2], k = Math.max(0, l - threshold) / Math.max(l, 1e-4); c[0][i] = d[i * 3] * k; c[1][i] = d[i * 3 + 1] * k; c[2][i] = d[i * 3 + 2] * k; }
      for (const r of radii) for (let ch = 0; ch < 3; ch++) { const b = PH.blurPlane(c[ch], w, h, r); for (let i = 0; i < n; i++) d[i * 3 + ch] += b[i] * strength * tint[ch] / radii.length; }
    },
    // Vignettage optique (cos⁴) décentrable.
    vignette(im, { amount = 0.5, cx = 0.5, cy = 0.5, power = 2.2 }) {
      const { w, h, d } = im, R = Math.hypot(w, h) / 2;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = Math.hypot(x - cx * w, y - cy * h) / R, k = 1 - amount * Math.pow(Math.min(1, r), power), i = (y * w + x) * 3; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; }
    },
    // Distorsion en barillet (grand-angle, sonnette) + aberration chromatique latérale.
    lens(im, { k1 = 0, k2 = 0, ca = 0, zoom = 1 }) {
      const { w, h, d } = im, o = new Float32Array(d.length), cx = w / 2, cy = h / 2, R = Math.hypot(cx, cy);
      const sample = (x, y, ch) => {
        if (x < 0 || y < 0 || x > w - 1 || y > h - 1) return 0;
        const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1);
        const a = d[(y0 * w + x0) * 3 + ch], b = d[(y0 * w + x1) * 3 + ch], c = d[(y1 * w + x0) * 3 + ch], e = d[(y1 * w + x1) * 3 + ch];
        return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + e * fx) * fy;
      };
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const nx = (x - cx) / R, ny = (y - cy) / R, r2 = nx * nx + ny * ny, f = (1 + k1 * r2 + k2 * r2 * r2) / zoom, i = (y * w + x) * 3;
        for (let ch = 0; ch < 3; ch++) { const s = f * (1 + (ch - 1) * ca); o[i + ch] = sample(cx + nx * s * R, cy + ny * s * R, ch); }
      }
      im.d = o;
    },
    // Bruit de capteur : bruit de photons (∝ √signal) + bruit de lecture + chrominance dans les ombres.
    sensor(im, { iso = 800, read = 0.004, chroma = 0.6, seed = 3, cell = 1 }) {
      const { w, h, d } = im, r = PH.rng(seed), k = iso / 100000;
      const gauss = () => { let u = 0, v = 0; while (!u) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
      const cw = Math.ceil(w / cell), chh = Math.ceil(h / cell), N = new Float32Array(cw * chh * 4);
      for (let i = 0; i < N.length; i++) N[i] = gauss();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 3, j = (((y / cell) | 0) * cw + ((x / cell) | 0)) * 4;
        const l = Math.max(0, 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
        const s = Math.sqrt(l * k) + read, cs = s * chroma * (1.4 - Math.min(1, l * 4));
        d[i] = Math.max(0, d[i] + N[j] * s + N[j + 1] * cs); d[i + 1] = Math.max(0, d[i + 1] + N[j] * s); d[i + 2] = Math.max(0, d[i + 2] + N[j] * s + N[j + 2] * cs);
      }
    },
    // Débruitage « téléphone » : chrominance très lissée, luminance un peu (effet aquarelle en basse lumière).
    denoise(im, { chroma = 3, luma = 0.8 }) {
      const { w, h, d } = im, n = w * h, Y = new Float32Array(n), U = new Float32Array(n), V = new Float32Array(n);
      for (let i = 0; i < n; i++) { const r = d[i * 3], g = d[i * 3 + 1], b = d[i * 3 + 2], y = 0.2126 * r + 0.7152 * g + 0.0722 * b; Y[i] = y; U[i] = b - y; V[i] = r - y; }
      const Yb = PH.blurPlane(Y, w, h, luma), Ub = PH.blurPlane(U, w, h, chroma), Vb = PH.blurPlane(V, w, h, chroma);
      for (let i = 0; i < n; i++) { const y = Yb[i], r = Vb[i] + y, b = Ub[i] + y, g = (y - 0.2126 * r - 0.0722 * b) / 0.7152; d[i * 3] = Math.max(0, r); d[i * 3 + 1] = Math.max(0, g); d[i * 3 + 2] = Math.max(0, b); }
    },
    // Accentuation (masque flou) sur la luminance : halos typiques des téléphones.
    sharpen(im, { radius = 1.2, amount = 0.6 }) {
      const { w, h, d } = im, n = w * h, Y = new Float32Array(n);
      for (let i = 0; i < n; i++) Y[i] = 0.2126 * d[i * 3] + 0.7152 * d[i * 3 + 1] + 0.0722 * d[i * 3 + 2];
      const B = PH.blurPlane(Y, w, h, radius);
      for (let i = 0; i < n; i++) { const k = Y[i] > 1e-5 ? Math.max(0, Y[i] + (Y[i] - B[i]) * amount) / Y[i] : 1; d[i * 3] *= k; d[i * 3 + 1] *= k; d[i * 3 + 2] *= k; }
    },
    // Flou de bougé directionnel (main qui tremble), avec rotation légère.
    shake(im, { dx = 8, dy = 2, steps = 9, curve = 0 }) {
      const { w, h, d } = im, o = new Float32Array(d.length);
      for (let s = 0; s < steps; s++) {
        const t = s / (steps - 1) - 0.5, ox = Math.round(dx * t + curve * t * t * 4), oy = Math.round(dy * t);
        for (let y = 0; y < h; y++) { const sy = Math.min(h - 1, Math.max(0, y + oy)); for (let x = 0; x < w; x++) { const sx = Math.min(w - 1, Math.max(0, x + ox)), i = (y * w + x) * 3, j = (sy * w + sx) * 3; o[i] += d[j]; o[i + 1] += d[j + 1]; o[i + 2] += d[j + 2]; } }
      }
      for (let i = 0; i < o.length; i++) o[i] /= steps;
      im.d = o;
    },
    saturation(im, { s = 1 }) { const d = im.d; for (let i = 0; i < d.length; i += 3) { const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; d[i] = Math.max(0, l + (d[i] - l) * s); d[i + 1] = Math.max(0, l + (d[i + 1] - l) * s); d[i + 2] = Math.max(0, l + (d[i + 2] - l) * s); } },
    mono(im, { tint = [1, 1, 1] }) { const d = im.d; for (let i = 0; i < d.length; i += 3) { const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; d[i] = l * tint[0]; d[i + 1] = l * tint[1]; d[i + 2] = l * tint[2]; } },
  };
  PH.run = (im, steps) => { for (const [name, o] of steps) PH.op[name](im, o ?? {}); return im; };

  // Compression JPEG réelle (passe par l’encodeur du navigateur), puis relecture.
  PH.jpeg = async (cv, q = 0.8) => {
    const url = cv.toDataURL("image/jpeg", q), im = new Image();
    im.src = url;
    await im.decode();
    const cx = cv.getContext("2d");
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.drawImage(im, 0, 0);
    return cv;
  };
  // Sous-échantillonnage puis remise à l’échelle (capteur basse définition, zoom numérique).
  PH.lowres = (cv, f = 2, smooth = true) => {
    const s = document.createElement("canvas");
    s.width = Math.round(cv.width / f); s.height = Math.round(cv.height / f);
    const sx = s.getContext("2d");
    sx.imageSmoothingQuality = "high";
    sx.drawImage(cv, 0, 0, s.width, s.height);
    const x = cv.getContext("2d");
    x.imageSmoothingEnabled = smooth;
    x.drawImage(s, 0, 0, cv.width, cv.height);
    return cv;
  };
})();
