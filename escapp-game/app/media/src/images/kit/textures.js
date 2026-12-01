// Matières procédurales (canvas) pour les scènes : bois, papier, bitume, gravier, pelouse, haie, crépi,
// léopard, paillettes, peau, tissu, moquette, béton, carton… Chaque fonction rend un <canvas> sRGB,
// utilisable en fond CSS (toDataURL), en dessin 2D ou en texture three.js (kit/gl3d.js).
// Dépend de kit/photo.js (PH.noise, PH.fbm, PH.rng). Tout est déterministe (graines).
(function () {
  const TX = (window.TX = {});
  const clamp = (v, a = 0, b = 255) => (v < a ? a : v > b ? b : v);
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  TX.mix = mix; TX.smooth = smooth; TX.clamp = clamp;

  // Remplit un canvas : fn(x, y) → [r, g, b] ou [r, g, b, a] (0..255).
  TX.canvas = (w, h, fn) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const x = c.getContext("2d"), d = x.createImageData(w, h), p = d.data;
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) {
      const v = fn(i, j);
      p[k] = clamp(v[0]); p[k + 1] = clamp(v[1]); p[k + 2] = clamp(v[2]); p[k + 3] = v.length > 3 ? clamp(v[3]) : 255;
    }
    x.putImageData(d, 0, 0);
    return c;
  };
  // Bruit tuilable : on échantillonne le bruit sur un tore (4D simulé par deux bruits 2D) — suffisant pour des motifs répétés.
  TX.tile = (n, w, h, x, y, s) => {
    const u = x / w, v = y / h;
    const a = n(x * s, y * s), b = n((x - w) * s, y * s), c = n(x * s, (y - h) * s), d = n((x - w) * s, (y - h) * s);
    return mix(mix(d, c, u), mix(b, a, u), v);
  };

  // Voronoï (Worley) : renvoie { f1, f2, id, cx, cy } pour le point (x, y), cellules de taille 1.
  TX.worley = (seed = 1) => {
    const hash = (i, j) => { let h = (i * 374761393 + j * 668265263 + seed * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y);
      let f1 = 9, f2 = 9, id = 0, cx = 0, cy = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const a = xi + i, b = yi + j, px = a + hash(a, b), py = b + hash(b * 7 + 3, a * 13 + 1), dd = Math.hypot(px - x, py - y);
        if (dd < f1) { f2 = f1; f1 = dd; id = hash(a * 31 + 5, b * 17 + 9); cx = px; cy = py; } else if (dd < f2) f2 = dd;
      }
      return { f1, f2, id, cx, cy };
    };
  };

  // ——— Bois (plateau de bureau, parquet). dir : veines horizontales ; planks : largeur des lames en px.
  TX.wood = ({ w = 1024, h = 1024, seed = 11, planks = 180, base = [150, 108, 70], dark = [92, 60, 36], scale = 1 } = {}) => {
    const n = PH.noise(seed), m = PH.noise(seed + 17);
    return TX.canvas(w, h, (x, y) => {
      const plank = Math.floor(y / planks), py = y / scale + plank * 37.3, px = x / scale + plank * 211;
      const warp = PH.fbm(m, px * 0.003, py * 0.012 + plank, 3) * 10;
      const ring = Math.pow(Math.abs(Math.sin(py * 0.075 + warp)), 3);
      const streak = PH.fbm(n, px * 0.004 + plank * 3, py * 0.35, 3);
      const pores = Math.max(0, PH.fbm(n, px * 0.09, py * 1.4, 2));
      let k = 0.5 + 0.22 * ring + 0.2 * streak - 0.12 * pores + ((plank * 0.37) % 1 - 0.5) * 0.12;
      if (y % planks < 2) k -= 0.45;
      k = Math.min(1, Math.max(0, k));
      return [mix(dark[0], base[0], k), mix(dark[1], base[1], k), mix(dark[2], base[2], k)];
    });
  };

  // ——— Papier : fibres, grain, légère teinte.
  TX.paper = ({ w = 1024, h = 1024, seed = 5, color = [244, 240, 230], fibre = 1, grain = 1 } = {}) => {
    const n = PH.noise(seed), m = PH.noise(seed + 3), r = PH.rng(seed);
    const c = TX.canvas(w, h, (x, y) => {
      const f = PH.fbm(n, x * 0.02, y * 0.02, 4) * 6 * grain + PH.fbm(m, x * 0.25, y * 0.25, 2) * 4 * grain;
      return [color[0] + f, color[1] + f, color[2] + f * 1.1];
    });
    const g = c.getContext("2d");
    g.lineCap = "round";
    for (let i = 0; i < 700 * fibre * (w * h) / 1e6; i++) {
      const x = r() * w, y = r() * h, a = r() * Math.PI * 2, l = 4 + r() * 14;
      g.strokeStyle = `rgba(${r() < 0.5 ? "120,110,95" : "255,255,255"},${0.05 + r() * 0.08})`;
      g.lineWidth = 0.4 + r() * 0.6;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.5) * l * 0.5, y + Math.sin(a + 0.5) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    return c;
  };

  // ——— Bitume : granulats clairs, liant sombre, taches, fissures colmatées. wet : plus sombre et lisse.
  TX.asphalt = ({ w = 1024, h = 1024, seed = 7, tone = 1, wet = 0 } = {}) => {
    const n = PH.noise(seed), m = PH.noise(seed + 9), r = PH.rng(seed);
    const c = TX.canvas(w, h, (x, y) => {
      const big = PH.fbm(m, x * 0.004, y * 0.004, 4);
      const agg = PH.fbm(n, x * 0.55, y * 0.55, 2);
      const stone = agg > 0.28 ? (agg - 0.28) * 260 : 0;
      let v = (58 + big * 22 + agg * 12 + stone) * tone * (1 - wet * 0.4);
      return [v, v * 0.99, v * 0.97];
    });
    const g = c.getContext("2d");
    for (let i = 0; i < 6; i++) { // taches d’huile et réparations
      const x = r() * w, y = r() * h, s = 30 + r() * 120;
      const gr = g.createRadialGradient(x, y, 0, x, y, s);
      gr.addColorStop(0, `rgba(10,10,12,${0.15 + r() * 0.2})`); gr.addColorStop(1, "rgba(10,10,12,0)");
      g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2);
    }
    g.strokeStyle = "rgba(12,12,14,.55)"; g.lineWidth = 2.2;
    for (let i = 0; i < 3; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) { x += (r() - 0.5) * 60; y += 10 + r() * 30; g.lineTo(x, y); } g.stroke(); }
    return c;
  };

  // ——— Gravier (allée, parking de château).
  TX.gravel = ({ w = 1024, h = 1024, seed = 3, size = 9, base = [168, 158, 140] } = {}) => {
    const wv = TX.worley(seed), n = PH.noise(seed + 1);
    return TX.canvas(w, h, (x, y) => {
      const c = wv(x / size, y / size), edge = smooth(0.0, 0.18, c.f2 - c.f1);
      const shade = 0.55 + 0.45 * (1 - c.f1) * edge, tint = 0.8 + c.id * 0.4, d = PH.fbm(n, x * 0.01, y * 0.01, 3) * 0.15;
      return [base[0] * shade * tint * (1 + d), base[1] * shade * tint * (1 + d), base[2] * shade * (0.85 + c.id * 0.35) * (1 + d)];
    });
  };

  // ——— Pelouse vue de près (brins) ; ir : rendu infrarouge (la chlorophylle est très claire en IR).
  TX.grass = ({ w = 1024, h = 1024, seed = 4, ir = false, dry = 0 } = {}) => {
    const r = PH.rng(seed), n = PH.noise(seed);
    const c = TX.canvas(w, h, (x, y) => { const v = PH.fbm(n, x * 0.01, y * 0.01, 3); return ir ? [150 + v * 40, 150 + v * 40, 150 + v * 40] : [mix(48, 110, dry) + v * 20, mix(78, 100, dry) + v * 24, 34 + v * 10]; });
    const g = c.getContext("2d");
    for (let i = 0; i < w * h * 0.012; i++) {
      const x = r() * w, y = r() * h, l = 6 + r() * 16, a = -Math.PI / 2 + (r() - 0.5) * 1.2, k = r();
      g.strokeStyle = ir ? `rgba(${200 + k * 55},${200 + k * 55},${200 + k * 55},.5)` : `rgba(${mix(60, 150, k * (0.4 + dry))},${mix(100, 150, k)},${40 + k * 30},.55)`;
      g.lineWidth = 1 + r();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    return c;
  };

  // ——— Feuillage dense (haie, hortensias, arbustes) : feuilles en écailles + ombres.
  TX.leaves = ({ w = 1024, h = 1024, seed = 6, size = 14, base = [52, 84, 40], ir = false } = {}) => {
    const wv = TX.worley(seed), n = PH.noise(seed + 2);
    return TX.canvas(w, h, (x, y) => {
      const c = wv(x / size, y / size), leaf = 1 - smooth(0.25, 0.75, c.f1), vein = Math.abs((x - c.cx * size) * 0.7 + (y - c.cy * size) * 0.7) < 0.8 ? 0.85 : 1;
      const lit = 0.25 + 0.75 * leaf * (0.6 + c.id * 0.6), d = 1 + PH.fbm(n, x * 0.006, y * 0.006, 3) * 0.5;
      if (ir) { const v = 90 + 150 * lit * d; return [v, v, v]; }
      return [base[0] * lit * d * vein * (0.8 + c.id * 0.4), base[1] * lit * d * vein, base[2] * lit * d * vein];
    });
  };

  // ——— Crépi (façade), enduit gratté.
  TX.stucco = ({ w = 1024, h = 1024, seed = 8, color = [226, 218, 200] } = {}) => {
    const n = PH.noise(seed), m = PH.noise(seed + 5);
    return TX.canvas(w, h, (x, y) => {
      const f = PH.fbm(n, x * 0.18, y * 0.18, 3), dirt = Math.max(0, PH.fbm(m, x * 0.004, y * 0.008, 4)) * 40;
      const k = 1 + f * 0.12 - dirt / 255;
      return [color[0] * k, color[1] * k, color[2] * k * 0.99];
    });
  };

  // ——— Béton / dalle
  TX.concrete = ({ w = 1024, h = 1024, seed = 12, tone = 150 } = {}) => {
    const n = PH.noise(seed), m = PH.noise(seed + 2);
    return TX.canvas(w, h, (x, y) => { const v = tone + PH.fbm(n, x * 0.01, y * 0.01, 5) * 25 + PH.fbm(m, x * 0.4, y * 0.4, 2) * 10; return [v, v * 0.99, v * 0.96]; });
  };

  // ——— Léopard : rosettes (anneaux brisés) sur fond fauve, Voronoï déformé.
  TX.leopard = ({ w = 1024, h = 1024, seed = 2, size = 46, base = [205, 150, 80] } = {}) => {
    const wv = TX.worley(seed), n = PH.noise(seed + 4), m = PH.noise(seed + 8);
    return TX.canvas(w, h, (x, y) => {
      const wx = x + PH.fbm(n, x * 0.02, y * 0.02, 3) * 14, wy = y + PH.fbm(m, x * 0.02, y * 0.02, 3) * 14;
      const c = wv(wx / size, wy / size), ring = smooth(0.32, 0.4, c.f1) * (1 - smooth(0.52, 0.62, c.f1));
      const broken = PH.fbm(n, wx * 0.08, wy * 0.08, 2) > -0.15 ? 1 : 0.2;
      const center = 1 - smooth(0.0, 0.3, c.f1), fur = 1 + PH.fbm(m, x * 0.5, y * 0.12, 2) * 0.12;
      let col = [base[0] * fur, base[1] * fur, base[2] * fur];
      col = col.map((v, i) => mix(v, [176, 112, 52][i], center * 0.7));
      const k = ring * broken;
      return col.map((v) => mix(v, 28, k));
    });
  };

  // ——— Paillettes / sequins : milliers de petites facettes, dont quelques-unes renvoient la lumière.
  TX.sequins = ({ w = 1024, h = 1024, seed = 9, size = 6, color = [230, 70, 160], sparkle = 0.04 } = {}) => {
    const wv = TX.worley(seed);
    return TX.canvas(w, h, (x, y) => {
      const c = wv(x / size, y / size), e = smooth(0.0, 0.12, c.f2 - c.f1), s = c.id < sparkle ? 2.6 : 0.5 + c.id * 0.9;
      return color.map((v) => v * s * (0.5 + 0.5 * e));
    });
  };

  // ——— Tissu tissé (chemise, nappe) : armure toile + chiné.
  TX.fabric = ({ w = 512, h = 512, seed = 13, color = [240, 240, 236], weave = 3 } = {}) => {
    const n = PH.noise(seed);
    return TX.canvas(w, h, (x, y) => {
      const a = Math.sin(x * Math.PI / weave) * Math.sin(y * Math.PI / weave), k = 0.9 + 0.08 * a + PH.fbm(n, x * 0.05, y * 0.05, 2) * 0.06;
      return color.map((v) => v * k);
    });
  };

  // ——— Moquette d’hôtel ou de bureau (boucles + motif)
  TX.carpet = ({ w = 1024, h = 1024, seed = 14, color = [110, 28, 40], pattern = true } = {}) => {
    const n = PH.noise(seed), m = PH.noise(seed + 1);
    return TX.canvas(w, h, (x, y) => {
      const loop = PH.fbm(n, x * 0.6, y * 0.6, 2) * 0.25 + PH.fbm(m, x * 0.02, y * 0.02, 3) * 0.12;
      const pat = pattern ? (Math.abs(Math.sin(x * 0.045) * Math.sin(y * 0.045)) > 0.82 ? 0.75 : 1) : 1;
      return color.map((v) => v * (0.85 + loop) * pat);
    });
  };

  // ——— Carton ondulé (caisse, colis)
  TX.cardboard = ({ w = 1024, h = 1024, seed = 15, color = [190, 150, 102] } = {}) => {
    const n = PH.noise(seed), m = PH.noise(seed + 3);
    return TX.canvas(w, h, (x, y) => {
      const flute = 0.97 + 0.03 * Math.sin(y * 0.9), k = flute + PH.fbm(n, x * 0.015, y * 0.015, 4) * 0.08 + PH.fbm(m, x * 0.3, y * 0.3, 2) * 0.03;
      return color.map((v) => v * k);
    });
  };

  // ——— Peau (mains) : pores, rides fines, rougeurs.
  TX.skin = ({ w = 1024, h = 1024, seed = 16, base = [226, 172, 140] } = {}) => {
    const n = PH.noise(seed), m = PH.noise(seed + 6), wv = TX.worley(seed + 2);
    return TX.canvas(w, h, (x, y) => {
      const red = Math.max(0, PH.fbm(m, x * 0.006, y * 0.006, 4)) * 0.18;
      const pore = wv(x / 5, y / 5).f1 < 0.12 ? 0.93 : 1, fine = 1 + PH.fbm(n, x * 0.15, y * 0.04, 2) * 0.04;
      return [base[0] * pore * fine * (1 + red * 0.3), base[1] * pore * fine * (1 - red * 0.6), base[2] * pore * fine * (1 - red * 0.4)];
    });
  };

  // ——— Métal brossé / alu
  TX.brushed = ({ w = 512, h = 512, seed = 17, tone = 180 } = {}) => {
    const n = PH.noise(seed);
    return TX.canvas(w, h, (x, y) => { const v = tone + PH.fbm(n, x * 0.002, y * 0.8, 3) * 30; return [v, v, v * 1.02]; });
  };

  // Carte de hauteur (canvas, luminance) → carte de normales (canvas) pour three.js. strength en pixels.
  TX.normalMap = (src, strength = 2) => {
    const w = src.width, h = src.height, s = src.getContext("2d").getImageData(0, 0, w, h).data;
    const L = (x, y) => s[((((y + h) % h) * w + ((x + w) % w)) << 2)] / 255;
    return TX.canvas(w, h, (x, y) => {
      const dx = (L(x - 1, y) - L(x + 1, y)) * strength, dy = (L(x, y - 1) - L(x, y + 1)) * strength, l = Math.hypot(dx, dy, 1);
      return [(dx / l * 0.5 + 0.5) * 255, (dy / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255];
    });
  };
  // Canvas → copie modifiée pixel par pixel : fn([r,g,b,a], x, y) → [r,g,b,a]
  TX.map = (src, fn) => {
    const w = src.width, h = src.height, d = src.getContext("2d").getImageData(0, 0, w, h).data;
    return TX.canvas(w, h, (x, y) => { const k = (y * w + x) * 4; return fn([d[k], d[k + 1], d[k + 2], d[k + 3]], x, y); });
  };
})();
