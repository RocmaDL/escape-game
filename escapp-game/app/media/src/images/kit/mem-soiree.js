// kit/mem-soiree.js : ambiances de nuit et de fête (dépend de kit/mem.js et kit/figure.js).
(function () {
  const M = window.M, PH = window.PH, FIG = window.FIG;
  const S = (window.SOIREE = {});
  // Guirlande d’ampoules entre deux points (chaînette affaissée) ; couleurs chaudes ou multicolores.
  S.guirlande = (x, a, b, { sag = 60, n = 16, colors = [[255, 196, 110]], size = 1, seed = 1 } = {}) => {
    const r = PH.rng(seed);
    x.strokeStyle = "rgba(20,20,20,.8)"; x.lineWidth = 2 * size; x.beginPath(); x.moveTo(...a); x.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag * 2, ...b); x.stroke();
    for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, X = u * u * a[0] + 2 * u * t * (a[0] + b[0]) / 2 + t * t * b[0], Y = u * u * a[1] + 2 * u * t * ((a[1] + b[1]) / 2 + sag * 2) + t * t * b[1]; const c = colors[(r() * colors.length) | 0];
      M.glow(x, X, Y + 8 * size, 46 * size, c, 0.8); x.fillStyle = M.rgba(c.map((v) => Math.min(255, v + 60))); x.beginPath(); x.arc(X, Y + 8 * size, 6 * size, 0, 7); x.fill(); }
  };
  // Foule de dos en contre-jour (bustes), du fond vers l’avant. o : { n, y0, y1, rim, fill, armsUp (proportion), seed, hairs }
  S.foule = (x, W, { n = 12, y0 = 900, y1 = 1500, rim = [255, 80, 200], fill = [14, 10, 18], armsUp = 0.3, seed = 3, scale = 1, hairs = ["short", "long", "curly", "bun", "short", "messy"] } = {}) => {
    const r = PH.rng(seed), items = [];
    for (let i = 0; i < n; i++) items.push({ x: r() * W, t: r() });
    items.sort((a, b) => a.t - b.t);
    for (const it of items) {
      const w = (260 + it.t * 520) * scale, b = FIG.bust({ w, hair: hairs[(r() * hairs.length) | 0], fill, rim: r() < 0.8 ? rim : [90, 140, 255], rimWidth: 4 + it.t * 8, seed: (r() * 1000) | 0, arms: r() < armsUp ? "up" : "down", turn: (r() - 0.5) * 2 });
      x.drawImage(b, it.x - w / 2, y0 + it.t * (y1 - y0) - b.height + w * 0.4);
    }
  };
  // Boule à facettes (sphère de petits miroirs), éclats.
  S.boule = (x, cx, cy, R, { seed = 4, tint = [255, 140, 220] } = {}) => {
    const r = PH.rng(seed), s = Math.max(4, R / 7);
    for (let j = -R; j <= R; j += s) for (let i = -R; i <= R; i += s) { const d = Math.hypot(i, j) / R; if (d > 1) continue; const v = r(), k = 1 - d * 0.6;
      x.fillStyle = v > 0.9 ? "#ffffff" : v > 0.7 ? M.rgba(tint.map((q) => q * k)) : M.rgba([60 * k + v * 80, 60 * k + v * 80, 70 * k + v * 90]); x.fillRect(cx + i - s / 2 + 0.5, cy + j - s / 2 + 0.5, s - 1, s - 1); }
    for (let k = 0; k < 5; k++) M.glow(x, cx + (r() - 0.5) * R, cy + (r() - 0.5) * R, R * 0.6, [255, 255, 255], 0.6);
  };
  // Faisceaux de projecteurs dans la fumée (mode additif).
  S.faisceaux = (x, sx, sy, list, len = 1800) => {
    x.save(); x.globalCompositeOperation = "lighter";
    for (const [a, c, w = 0.1, al = 0.45] of list) { const g = x.createLinearGradient(sx, sy, sx + Math.cos(a) * len, sy + Math.sin(a) * len); g.addColorStop(0, M.rgba(c, al)); g.addColorStop(1, M.rgba(c, 0)); x.fillStyle = g; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a - w) * len, sy + Math.sin(a - w) * len); x.lineTo(sx + Math.cos(a + w) * len, sy + Math.sin(a + w) * len); x.fill(); }
    x.restore();
  };
  // Brume colorée (fBm) en calque additif.
  S.brume = (W, H, c = [80, 40, 90], seed = 9, k = 0.5) => { const t = M.T.noise({ w: 256, h: 340, c1: [0, 0, 0], c2: c, scale: 0.014, seed }); const cv = M.cv(W, H), x = M.cx(cv); x.globalAlpha = k; x.drawImage(t, 0, 0, W, H); return cv; };
})();
