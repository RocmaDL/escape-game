// kit/mem-paysages.js : ciels, mer, sable, galets, eau, végétation lointaine (dépend de kit/mem.js).
(function () {
  const M = window.M, PH = window.PH;
  const P = (window.PAYS = {});
  // Ciel : dégradé + nuages fBm (couvert = 1 : gris uniforme et bas).
  P.ciel = (x, w, h, { top = [120, 130, 142], bottom = [200, 204, 208], couvert = 0.7, seed = 1, sun = null } = {}) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, M.rgba(top)); g.addColorStop(1, M.rgba(bottom)); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const n = M.N(seed), n2 = M.N(seed + 3), cw = 320, ch = Math.round((320 * h) / w);
    const cl = M.pix(cw, ch, (i, j) => { const v = 0.5 + 0.5 * PH.fbm(n, i * 0.012, j * 0.03, 6) + 0.15 * PH.fbm(n2, i * 0.05, j * 0.1, 3); const a = M.clamp((v - (1 - couvert) * 0.8) * 1.6); const s = 0.75 + 0.35 * (1 - j / ch) - 0.25 * M.clamp(v - 0.6); return [255 * s, 255 * s, 255 * s * 1.01, 255 * a * 0.85]; });
    x.drawImage(cl, 0, 0, w, h);
    if (sun) M.glow(x, sun[0], sun[1], sun[2] || 300, [255, 246, 220], 0.9);
  };
  // Mer : bandes de houle qui se resserrent vers l’horizon, écume.
  P.mer = (x, w, y0, y1, { c1 = [62, 76, 84], c2 = [120, 132, 138], ecume = 0.5, seed = 2 } = {}) => {
    const n = M.N(seed), r = PH.rng(seed), hh = y1 - y0;
    const m = M.pix(400, Math.max(40, Math.round(hh / 3)), (i, j) => { const t = j / Math.max(40, Math.round(hh / 3)), f = 1 / (0.05 + t); const v = 0.5 + 0.5 * PH.fbm(n, i * 0.02 * (0.3 + t), j * 0.25 / (0.2 + t * 2), 5); const c = M.mixc(c1, c2, M.clamp(v * 0.8 + (1 - t) * 0.3)); return c; });
    x.drawImage(m, 0, y0, w, hh);
    for (let i = 0; i < 400 * ecume; i++) { const t = Math.pow(r(), 1.5), y = y0 + t * hh, wd = 6 + t * t * 160 * r(); x.fillStyle = `rgba(235,238,240,${0.15 + r() * 0.35 * (0.4 + t)})`; x.fillRect(r() * w, y, wd, 1 + t * 5); }
  };
  // Galets / sable : texture de petites pierres (ou grains) en perspective (taille croissante vers le bas).
  P.galets = (x, w, y0, y1, { seed = 3, wet = 0, palette = [[150, 140, 128], [176, 166, 150], [120, 112, 102], [196, 188, 172], [104, 100, 96]] } = {}) => {
    const r = PH.rng(seed); x.fillStyle = "#8a8070"; x.fillRect(0, y0, w, y1 - y0);
    const N = 9000;
    for (let i = 0; i < N; i++) {
      const t = Math.pow(i / N, 0.6), y = y0 + t * (y1 - y0) + (r() - 0.5) * 20, s = 2 + t * t * 46 * (0.5 + r()), X = r() * w;
      const c = palette[(r() * palette.length) | 0], g = x.createRadialGradient(X - s * 0.3, y - s * 0.3, s * 0.1, X, y, s);
      g.addColorStop(0, M.rgba(c.map((v) => Math.min(255, v * (1.15 + wet * 0.2))))); g.addColorStop(1, M.rgba(c.map((v) => v * 0.6)));
      x.fillStyle = g; x.beginPath(); x.ellipse(X, y, s, s * (0.55 + r() * 0.3), r() * 3, 0, 7); x.fill();
      if (wet && r() < 0.3) { x.fillStyle = "rgba(255,255,255,.5)"; x.beginPath(); x.ellipse(X - s * 0.3, y - s * 0.25, s * 0.2, s * 0.08, -0.4, 0, 7); x.fill(); }
    }
  };
  P.sable = (x, w, y0, y1, { c1 = [196, 178, 146], c2 = [222, 206, 176], wet = 0, seed = 4 } = {}) => {
    const n = M.N(seed);
    const s = M.pix(360, Math.max(40, Math.round((y1 - y0) / 3)), (i, j) => { const t = j / ((y1 - y0) / 3); const v = 0.5 + 0.5 * PH.fbm(n, i * 0.03, j * 0.06 / (0.2 + t), 4); const c = M.mixc(c1, c2, v); return c.map((q) => q * (1 - wet * 0.35)); });
    x.drawImage(s, 0, y0, w, y1 - y0);
  };
  // Masse d’arbres lointaine (forêt, garrigue) : silhouette bosselée + feuillage fBm.
  P.arbres = (x, w, yBase, haut, { c1 = [30, 50, 26], c2 = [110, 130, 66], seed = 5, bas = 400 } = {}) => {
    const n = M.N(seed), r = PH.rng(seed);
    x.save(); x.beginPath(); x.moveTo(0, yBase + bas);
    for (let X = 0; X <= w; X += 3) x.lineTo(X, yBase - haut * (0.55 + 0.45 * (0.5 + 0.5 * PH.fbm(n, X * 0.005, 0, 5))) - haut * 0.25 * Math.abs(PH.fbm(n, X * 0.04, 3, 3)));
    x.lineTo(w, yBase + bas); x.closePath(); x.clip();
    x.drawImage(M.T.foliage({ w: 512, h: 256, c1, c2, scale: 0.035, seed }), 0, yBase - haut * 1.3, w, haut * 1.3 + bas); x.restore();
  };
  // Falaise ou rocher : relief ombré sous une crête irrégulière.
  P.falaise = (x, w, yTop, yBot, { c1 = [130, 118, 96], c2 = [234, 224, 204], seed = 7, amp = 0.08 } = {}) => {
    const n = M.N(seed);
    x.save(); x.beginPath(); x.moveTo(0, yBot);
    for (let X = 0; X <= w; X += 3) x.lineTo(X, yTop + (yBot - yTop) * (amp * 4 * (0.5 + 0.5 * PH.fbm(n, X * 0.004, 1, 5)) + amp * Math.abs(PH.fbm(n, X * 0.03, 2, 3))));
    x.lineTo(w, yBot); x.closePath(); x.clip();
    x.drawImage(M.T.relief({ w: 512, h: 512, c1, c2, scale: 0.012, seed, ay: 0.35, ax: 1.3, ridge: 0.7 }), 0, yTop, w, yBot - yTop + 4);
    x.restore();
  };
  // Gouttes de pluie qui tombent (traits flous), à mettre en calque additif.
  P.averse = (w, h, { n = 700, alpha = 0.12, angle = 0.12, len = 50, seed = 6 } = {}) => {
    const c = M.cv(w, h), x = M.cx(c), r = PH.rng(seed); x.strokeStyle = `rgba(235,240,245,${alpha})`; x.lineWidth = 2;
    for (let i = 0; i < n; i++) { const X = r() * w, Y = r() * h, l = len * (0.5 + r()); x.beginPath(); x.moveTo(X, Y); x.lineTo(X - l * angle, Y + l); x.stroke(); }
    return c;
  };
})();
