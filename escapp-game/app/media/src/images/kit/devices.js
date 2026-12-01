// Profils d’appareil : chaque média a un auteur et un appareil (audit 05, §5.2 et §7.2).
// DEV.develop(im, profil, réglages) « développe » une image linéaire PH ({ w, h, d }) comme l’appareil le ferait
// et renvoie un <canvas> sRGB : profondeur de champ, flash, halo, bougé, objectif, bruit de capteur,
// débruitage, accentuation, courbe, puis compression JPEG réelle.
// Dépend de kit/photo.js. Ajoute quelques opérations à PH.op sans modifier les existantes.
(function () {
  const DEV = (window.DEV = {});

  // ——— Opérations supplémentaires (en place, lumière linéaire)
  // Profondeur de champ à partir d’une carte de profondeur (mètres) : flou variable par niveaux.
  PH.op.dof = (im, { depth, focus = 3, aperture = 6, max = 14, near = 1 }) => {
    if (!depth) return;
    const { w, h } = im, n = w * h, levels = [0, 1.2, 2.5, 4.5, 8, max];
    const blurred = levels.map((s) => (s ? PH.blur(PH.clone(im), s).d : im.d.slice()));
    const o = new Float32Array(im.d.length);
    for (let i = 0; i < n; i++) {
      const z = Math.max(0.05, depth[i]);
      let s = Math.min(max, aperture * Math.abs(1 / focus - 1 / z) * focus * (z < focus ? near : 1));
      let k = 0; while (k < levels.length - 2 && levels[k + 1] < s) k++;
      const t = Math.min(1, Math.max(0, (s - levels[k]) / (levels[k + 1] - levels[k])));
      const a = blurred[k], b = blurred[k + 1];
      for (let c = 0; c < 3; c++) o[i * 3 + c] = a[i * 3 + c] * (1 - t) + b[i * 3 + c] * t;
    }
    im.d = o;
  };
  // Courbe de contraste douce autour d’un gris moyen (en log), lift = noirs relevés.
  PH.op.curve = (im, { contrast = 1, pivot = 0.18, lift = 0 }) => {
    const d = im.d;
    for (let i = 0; i < d.length; i++) d[i] = Math.max(0, pivot * Math.pow(Math.max(d[i], 1e-6) / pivot, contrast) + lift);
  };
  // Grain argentique (luminance, taille d’amas cell) : plus fort dans les tons moyens.
  PH.op.grain = (im, { amount = 0.05, cell = 1.6, seed = 21, color = 0.2 }) => {
    const { w, h, d } = im, r = PH.rng(seed), cw = Math.ceil(w / cell) + 1, ch = Math.ceil(h / cell) + 1;
    const N = new Float32Array(cw * ch * 2);
    for (let i = 0; i < N.length; i++) N[i] = (r() + r() + r() - 1.5) * 1.15;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const j = ((((y / cell) | 0) * cw + ((x / cell) | 0)) * 2), i = (y * w + x) * 3;
      const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2], k = amount * Math.sqrt(Math.max(l, 0)) * (1.2 - Math.min(1, l));
      d[i] = Math.max(0, d[i] + (N[j] + N[j + 1] * color) * k); d[i + 1] = Math.max(0, d[i + 1] + N[j] * k); d[i + 2] = Math.max(0, d[i + 2] + (N[j] - N[j + 1] * color) * k);
    }
  };
  // Halation (pellicule) : halo rouge-orangé autour des hautes lumières.
  PH.op.halation = (im, { threshold = 0.7, strength = 0.25, radius = 10 }) => PH.op.bloom(im, { threshold, strength, radii: [radius, radius * 3], tint: [1.4, 0.55, 0.25] });
  // Fuite de lumière (appareil jetable, tirage ancien) : voile chaud sur un bord.
  PH.op.leak = (im, { x = 1, y = 0.2, r = 0.6, color = [1.0, 0.45, 0.15], amount = 0.35 }) => {
    const { w, h, d } = im, R = Math.hypot(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const t = Math.max(0, 1 - Math.hypot(i / R - x * w / R, j / R - y * h / R) / r), k = t * t * amount, p = (j * w + i) * 3;
      d[p] += color[0] * k; d[p + 1] += color[1] * k; d[p + 2] += color[2] * k;
    }
  };
  // Point chaud / balance de couleur non uniforme (dominante dans les ombres ou les lumières).
  PH.op.split = (im, { shadows = [1, 1, 1], highlights = [1, 1, 1], pivot = 0.2 }) => {
    const d = im.d;
    for (let i = 0; i < d.length; i += 3) {
      const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2], t = Math.min(1, l / pivot / 2);
      for (let c = 0; c < 3; c++) d[i + c] *= shadows[c] * (1 - t) + highlights[c] * t;
    }
  };
  // Réduction de définition par moyenne de blocs (capteur bas de gamme, zoom numérique), en linéaire.
  PH.op.soften = (im, { f = 2 }) => {
    const { w, h, d } = im, sw = Math.ceil(w / f), sh = Math.ceil(h / f), s = new Float32Array(sw * sh * 3), c = new Float32Array(sw * sh);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = ((y / f) | 0) * sw + ((x / f) | 0), i = (y * w + x) * 3; s[j * 3] += d[i]; s[j * 3 + 1] += d[i + 1]; s[j * 3 + 2] += d[i + 2]; c[j]++; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const fx = Math.min(sw - 1.001, Math.max(0, x / f - 0.5)), fy = Math.min(sh - 1.001, Math.max(0, y / f - 0.5)), x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0, i = (y * w + x) * 3;
      for (let k = 0; k < 3; k++) {
        const g = (xx, yy) => s[(yy * sw + xx) * 3 + k] / c[yy * sw + xx];
        d[i + k] = (g(x0, y0) * (1 - tx) + g(x0 + 1, y0) * tx) * (1 - ty) + (g(x0, y0 + 1) * (1 - tx) + g(x0 + 1, y0 + 1) * tx) * ty;
      }
    }
  };

  // ——— Opérations sur le canvas final (sRGB)
  DEV.fade = (cv, { lift = 18, tint = [1, 1, 1], contrast = 0.92 }) => {
    const x = cv.getContext("2d", { willReadFrequently: true }), o = x.getImageData(0, 0, cv.width, cv.height), p = o.data;
    for (let i = 0; i < p.length; i += 4) for (let c = 0; c < 3; c++) p[i + c] = Math.min(255, (lift + (p[i + c] - 128) * contrast + 128 - lift * 0.5) * tint[c]);
    x.putImageData(o, 0, 0);
    return cv;
  };
  // Poussières et cheveux de scanner.
  DEV.dust = (cv, { n = 40, seed = 5, color = "255,255,255", alpha = 0.6 }) => {
    const x = cv.getContext("2d"), r = PH.rng(seed);
    for (let i = 0; i < n; i++) {
      const px = r() * cv.width, py = r() * cv.height;
      x.fillStyle = x.strokeStyle = `rgba(${color},${alpha * (0.3 + r() * 0.7)})`;
      if (r() < 0.75) { x.beginPath(); x.arc(px, py, 0.5 + r() * 1.6, 0, 7); x.fill(); }
      else { x.lineWidth = 0.6 + r() * 0.6; x.beginPath(); x.moveTo(px, py); x.bezierCurveTo(px + (r() - 0.5) * 40, py + (r() - 0.5) * 40, px + (r() - 0.5) * 40, py + (r() - 0.5) * 40, px + (r() - 0.5) * 60, py + (r() - 0.5) * 60); x.stroke(); }
    }
    return cv;
  };

  // ——— Profils
  // iso, read, chroma : bruit ; nr : débruitage ; sharp : accentuation ; ca/k1 : objectif ; vig : vignettage ;
  // bloom : halo ; sat : saturation ; exposure : exposition de la courbe filmique ; jpeg : qualité de l’encodeur.
  const P = (DEV.profiles = {
    // jPhone de Max/Kelly, appareil principal, de jour ou intérieur éclairé.
    jphone: { iso: 160, read: 0.0025, chroma: 0.5, nr: { chroma: 1.6, luma: 0.45 }, sharp: { radius: 1.1, amount: 0.5 }, ca: 0.0007, k1: -0.012, vig: 0.28, bloom: { threshold: 1.4, strength: 0.12, radii: [3, 12, 36] }, sat: 1.04, exposure: 1, jpeg: 0.86 },
    // jPhone la nuit : ISO élevé, débruitage « aquarelle », accentuation à halos.
    "jphone-nuit": { iso: 2600, read: 0.006, chroma: 0.9, nr: { chroma: 3.4, luma: 1.05 }, sharp: { radius: 1.4, amount: 0.75 }, ca: 0.0013, k1: -0.015, vig: 0.42, bloom: { threshold: 0.7, strength: 0.34, radii: [3, 12, 42] }, sat: 0.96, exposure: 1, jpeg: 0.8 },
    // Caméra avant (selfie, visio) : capteur plus petit, plus de bruit et de lissage.
    "jphone-avant": { iso: 1200, read: 0.007, chroma: 0.9, nr: { chroma: 3.6, luma: 1.3 }, sharp: { radius: 1.6, amount: 0.8 }, ca: 0.0018, k1: -0.03, vig: 0.35, bloom: { threshold: 0.9, strength: 0.25, radii: [4, 16, 48] }, sat: 1.0, exposure: 1, jpeg: 0.8 },
    // Compact de police avec flash (photos de l’avocat) : net, plat, un peu froid.
    police: { iso: 200, read: 0.002, chroma: 0.4, nr: { chroma: 1.2, luma: 0.3 }, sharp: { radius: 1.0, amount: 0.45 }, ca: 0.0009, k1: -0.02, vig: 0.3, bloom: { threshold: 1.3, strength: 0.14, radii: [3, 10, 30] }, sat: 0.9, exposure: 1, jpeg: 0.88, wb: [0.97, 1, 1.05] },
    // Radar infrarouge : monochrome, très contrasté, bruité, compressé.
    radar: { iso: 3500, read: 0.008, chroma: 0, nr: { chroma: 0.5, luma: 0.6 }, sharp: { radius: 1.2, amount: 0.5 }, ca: 0, k1: 0, vig: 0.35, bloom: { threshold: 0.8, strength: 0.4, radii: [3, 10, 30] }, sat: 0, exposure: 1, jpeg: 0.6, mono: [1, 1, 1] },
    // Reflex de presse (La Voix de Valmont, Synergex) : propre, bonne dynamique.
    presse: { iso: 400, read: 0.0015, chroma: 0.3, nr: { chroma: 1.0, luma: 0.25 }, sharp: { radius: 1.0, amount: 0.35 }, ca: 0.0004, k1: -0.006, vig: 0.18, bloom: { threshold: 1.6, strength: 0.08, radii: [3, 10, 30] }, sat: 1.02, exposure: 1, jpeg: 0.9 },
    // Tirage couleur argentique numérisé (1989) : grain, halation, couleurs virées.
    film: { iso: 0, read: 0, chroma: 0, nr: null, sharp: { radius: 1.6, amount: 0.25 }, ca: 0.001, k1: -0.01, vig: 0.45, bloom: { threshold: 0.9, strength: 0.2, radii: [6, 20] }, sat: 0.82, exposure: 1, jpeg: 0.85, grain: { amount: 0.07, cell: 1.8 }, halation: { threshold: 0.6, strength: 0.18, radius: 8 }, fade: { lift: 22, tint: [1.04, 0.98, 0.86], contrast: 0.9 } },
  });

  // Développe une image linéaire avec un profil. o surcharge n’importe quel réglage du profil, plus :
  //   depth (Float32Array, mètres) + dof { focus, aperture } ; flash { cx, cy, power, falloff } ; shake { dx, dy, steps } ;
  //   wb [r,g,b] ; exposure ; seed ; before(im) / after(im) : opérations sur mesure ; noJpeg.
  DEV.develop = async (im, name = "jphone", o = {}) => {
    const p = { ...(P[name] ?? P.jphone), ...o };
    if (p.before) p.before(im);
    if (p.dof && p.depth) PH.op.dof(im, { depth: p.depth, ...p.dof });
    // Exposition appliquée d’abord : seuils de halo, bruit et courbe s’expriment ensuite en niveaux « affichés ».
    PH.op.wb(im, { gain: p.wb ?? [1, 1, 1], exposure: p.exposure ?? 1 });
    if (p.flash) PH.op.flash(im, { depth: p.depth ?? null, ...p.flash });
    if (p.bloom) PH.op.bloom(im, p.bloom);
    if (p.halation) PH.op.halation(im, p.halation);
    if (p.leak) PH.op.leak(im, p.leak);
    if (p.shake) PH.op.shake(im, p.shake);
    if (p.ca || p.k1) PH.op.lens(im, { k1: p.k1 ?? 0, k2: p.k2 ?? 0, ca: p.ca ?? 0, zoom: p.zoom ?? 1 });
    if (p.vig) PH.op.vignette(im, { amount: p.vig, cx: p.vigCx ?? 0.5, cy: p.vigCy ?? 0.5 });
    if (p.soften) PH.op.soften(im, { f: p.soften });
    if (p.mono) PH.op.mono(im, { tint: p.mono });
    if (p.iso) PH.op.sensor(im, { iso: p.iso, read: p.read, chroma: p.chroma, seed: p.seed ?? 3 });
    if (p.grain) PH.op.grain(im, { seed: p.seed ?? 21, ...p.grain });
    if (p.nr) PH.op.denoise(im, p.nr);
    if (p.sharp) PH.op.sharpen(im, p.sharp);
    if (p.sat !== undefined && p.sat !== 1 && !p.mono) PH.op.saturation(im, { s: p.sat });
    if (p.curve) PH.op.curve(im, p.curve);
    if (p.after) p.after(im);
    const cv = document.createElement("canvas");
    PH.toCanvas(im, cv, { tone: p.tone ?? "aces", exposure: p.toneExposure ?? 1 });
    if (p.fade) DEV.fade(cv, p.fade);
    if (p.dust) DEV.dust(cv, p.dust);
    if (p.post) await p.post(cv);
    if (!p.noJpeg && p.jpeg) await PH.jpeg(cv, p.jpeg);
    return cv;
  };

  // Recompression d’une messagerie ou d’un réseau (WhatsUp ≈ 0,7 ; Instagrim ≈ 0,75), éventuellement redimensionnée.
  DEV.recompress = async (cv, q = 0.72, scale = 1) => {
    if (scale !== 1) PH.lowres(cv, 1 / scale);
    return PH.jpeg(cv, q);
  };

  // Affiche le canvas final seul dans la page (taille exacte) et signale la fin du rendu.
  DEV.show = (cv, { developed = false } = {}) => {
    document.body.innerHTML = "";
    document.body.style.margin = "0";
    document.body.style.background = "#000";
    cv.style.display = "block";
    document.body.appendChild(cv);
    if (developed) window.__developed = true;
    else window.__ready = true;
  };
})();
