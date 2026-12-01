// kit/mem-plats.js : plats, nappes et objets de table vus de dessus (dépend de kit/mem.js).
(function () {
  const M = window.M, PH = window.PH;
  const P = (window.PLATS = {});

  // Nappe (toile cirée) : motif répété + reflets, sur un canvas plein cadre.
  P.toileCiree = (w, h, kind = "fleurs", seed = 3) => {
    const c = M.cv(w, h), x = M.cx(c), r = PH.rng(seed);
    if (kind === "fleurs") {
      x.fillStyle = "#f3ead0"; x.fillRect(0, 0, w, h);
      for (let i = 0; i < (w * h) / 9000; i++) { const X = r() * w, Y = r() * h, s = 10 + r() * 16, col = [[214, 70, 60], [240, 170, 40], [90, 140, 200], [230, 120, 150]][(r() * 4) | 0];
        for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.28; x.fillStyle = M.rgba(col); x.beginPath(); x.ellipse(X + Math.cos(a) * s * 0.7, Y + Math.sin(a) * s * 0.7, s * 0.55, s * 0.35, a, 0, 7); x.fill(); }
        x.fillStyle = "#f6d040"; x.beginPath(); x.arc(X, Y, s * 0.3, 0, 7); x.fill();
        x.fillStyle = "#5c8a4a"; x.beginPath(); x.ellipse(X + s * 1.2, Y + s * 0.6, s * 0.6, s * 0.25, 0.6, 0, 7); x.fill(); }
    } else if (kind === "fruits") {
      x.fillStyle = "#f6f1e2"; x.fillRect(0, 0, w, h);
      for (let i = 0; i < (w * h) / 12000; i++) { const X = r() * w, Y = r() * h, s = 18 + r() * 14, t = (r() * 4) | 0;
        if (t === 0) { x.fillStyle = "#d8322a"; x.beginPath(); x.arc(X, Y, s, 0, 7); x.fill(); x.fillStyle = "#5a7a2a"; x.fillRect(X - 2, Y - s - 8, 4, 10); } // pomme / cerise
        else if (t === 1) { x.fillStyle = "#f2c230"; x.beginPath(); x.ellipse(X, Y, s * 1.3, s * 0.6, 0.6, 0, 7); x.fill(); } // banane / citron
        else if (t === 2) { x.fillStyle = "#7a3a8a"; for (let k = 0; k < 7; k++) { x.beginPath(); x.arc(X + (k % 3) * 9 - 9, Y + Math.floor(k / 3) * 9, 6, 0, 7); x.fill(); } } // raisin
        else { x.fillStyle = "#f08a2a"; x.beginPath(); x.arc(X, Y, s * 0.9, 0, 7); x.fill(); x.fillStyle = "#4a8a3a"; x.beginPath(); x.ellipse(X + 6, Y - s, 8, 4, 0.5, 0, 7); x.fill(); } }
    } else if (kind === "jaune") {
      x.fillStyle = "#f2d24a"; x.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 46) for (let X = ((y / 46) % 2) * 23; X < w; X += 46) { x.fillStyle = "rgba(255,255,255,.55)"; x.beginPath(); x.arc(X, y, 7, 0, 7); x.fill(); }
    } else if (kind === "houx") {
      x.fillStyle = "#b8161e"; x.fillRect(0, 0, w, h);
      for (let i = 0; i < (w * h) / 14000; i++) { const X = r() * w, Y = r() * h, a = r() * 6.28;
        for (const s of [-1, 1]) { x.save(); x.translate(X, Y); x.rotate(a + s * 0.5); x.fillStyle = "#1f6a32"; x.beginPath(); x.moveTo(0, 0); for (let k = 0; k <= 6; k++) x.lineTo(k * 6, (k % 2 ? -8 : -3) - Math.sin(k / 6 * 3.14) * 8); for (let k = 6; k >= 0; k--) x.lineTo(k * 6, (k % 2 ? 6 : 2)); x.fill(); x.restore(); }
        x.fillStyle = "#e8e0c8"; for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(X + k * 7 - 7, Y + 4, 4.5, 0, 7); x.fill(); } }
    }
    // grain plastique de la toile cirée et léger gaufrage
    const id = x.getImageData(0, 0, w, h), p = id.data, n = M.N(seed + 9);
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const k = (j * w + i) * 4, v = 1 + 0.05 * PH.fbm(n, i * 0.02, j * 0.02, 2) + (r() - 0.5) * 0.05; p[k] *= v; p[k + 1] *= v; p[k + 2] *= v; }
    x.putImageData(id, 0, 0);
    return c;
  };

  // Croûte dorée (gratin, quiche) : brunissement en taches, bulles, bords plus cuits. Renvoie un canvas carré.
  P.croute = (size, { seed = 5, base = [236, 208, 140], brown = [168, 96, 36], dark = [96, 52, 22], k = 1 } = {}) => {
    const n = M.N(seed), n2 = M.N(seed + 1), r = PH.rng(seed);
    return M.pix(size, size, (X, Y) => {
      const u = X / size - 0.5, v = Y / size - 0.5, rad = Math.hypot(u, v) * 2;
      let t = 0.5 + 0.5 * PH.fbm(n, X * 0.012, Y * 0.012, 5) + rad * 0.35 * k;
      const bub = Math.abs(PH.fbm(n2, X * 0.04, Y * 0.04, 3));
      let c = M.mixc(base, brown, M.smooth(0.45, 0.85, t));
      c = M.mixc(c, dark, M.smooth(0.82, 1.05, t + bub * 0.3) * 0.8);
      if (bub < 0.03) c = c.map((q) => q * 1.15);
      const s = 1 + (r() - 0.5) * 0.08;
      return c.map((q) => M.clamp(q * s, 0, 255));
    });
  };
})();
