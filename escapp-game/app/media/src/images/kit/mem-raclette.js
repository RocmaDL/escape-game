// kit/mem-raclette.js : la table du réveillon chez Martine (appareil à raclette à 8 poêlons, nappe à carreaux).
(function () {
  const M = window.M, PH = window.PH;
  // Dessine la table vue de dessus dans un canvas plein cadre. o : { seed, pulled (poêlons sortis), extra(ctx) }
  window.RACLETTE = (W, H, o = {}) => {
    const c = M.cv(W, H), x = M.cx(c), r = PH.rng(o.seed || 31);
    x.drawImage(M.T.checks({ w: W, h: H, c1: [246, 242, 236], c2: [196, 30, 40], size: 58, rot: 0.08, seed: 3 }), 0, 0);
    const cx = W * 0.5, cy = H * 0.46, R = W * 0.3;
    // poêlons rayonnants (manches noirs), certains sortis avec fromage fondu
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.2, out = (o.pulled || [1, 4, 6]).includes(k);
      const dr = out ? R * 0.55 : 0;
      x.save(); x.translate(cx + Math.cos(a) * (R * 0.75 + dr), cy + Math.sin(a) * (R * 0.75 + dr)); x.rotate(a);
      const pan = new Path2D(); pan.moveTo(-R * 0.28, -R * 0.2); pan.lineTo(R * 0.25, -R * 0.15); pan.lineTo(R * 0.25, R * 0.15); pan.lineTo(-R * 0.28, R * 0.2); pan.closePath();
      M.dropShadow(x, pan, { dx: 6, dy: 10, blur: 8, alpha: 0.45 });
      x.fillStyle = "#2a2a2c"; x.fill(pan);
      if (out) {
        const ch = x.createRadialGradient(0, 0, 4, 0, 0, R * 0.25); ch.addColorStop(0, "#ffe7a0"); ch.addColorStop(0.6, "#f2c25a"); ch.addColorStop(1, "#b8782a");
        x.fillStyle = ch; x.beginPath(); x.ellipse(-R * 0.02, 0, R * 0.22, R * 0.14, 0, 0, 7); x.fill();
        for (let b = 0; b < 8; b++) { x.fillStyle = `rgba(150,80,20,${0.3 + r() * 0.4})`; x.beginPath(); x.arc((r() - 0.5) * R * 0.3, (r() - 0.5) * R * 0.2, 3 + r() * 6, 0, 7); x.fill(); }
        x.fillStyle = "rgba(255,255,240,.6)"; x.beginPath(); x.ellipse(-R * 0.08, -R * 0.05, R * 0.06, R * 0.02, 0.3, 0, 7); x.fill();
      }
      x.fillStyle = "#111"; x.beginPath(); x.roundRect(R * 0.25, -R * 0.035, R * 0.55, R * 0.07, R * 0.03); x.fill();
      x.fillStyle = "rgba(255,255,255,.18)"; x.fillRect(R * 0.27, -R * 0.03, R * 0.5, R * 0.015);
      x.restore();
    }
    // plateau supérieur (pierre/grill sombre), pommes de terre dessus
    const top = new Path2D(); top.arc(cx, cy, R * 0.82, 0, 7); M.dropShadow(x, top, { dx: 10, dy: 18, blur: 18, alpha: 0.5 });
    const tg = x.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R * 0.85); tg.addColorStop(0, "#4a4a4e"); tg.addColorStop(1, "#1c1c1e"); x.fillStyle = tg; x.fill(top);
    x.strokeStyle = "#0e0e10"; x.lineWidth = 10; x.stroke(top);
    for (let k = 0; k < 9; k++) { const a = r() * 6.28, d = r() * R * 0.55, px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d; const pg = x.createRadialGradient(px - 10, py - 10, 4, px, py, 46); pg.addColorStop(0, "#f2dca0"); pg.addColorStop(0.7, "#c8a060"); pg.addColorStop(1, "#8a6030"); x.fillStyle = pg; x.beginPath(); x.ellipse(px, py, 44, 34, r() * 3, 0, 7); x.fill(); }
    // assiettes de charcuterie aux coins
    const char = (px, py, rr) => {
      M.plate(x, px, py, rr, rr * 0.92, { color: [244, 242, 236] });
      for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.28, d = rr * (0.35 + 0.25 * (k % 2)); x.save(); x.translate(px + Math.cos(a) * d, py + Math.sin(a) * d); x.rotate(a); const col = k % 3 === 0 ? [180, 50, 60] : k % 3 === 1 ? [200, 100, 110] : [150, 40, 40]; x.fillStyle = M.rgba(col); x.beginPath(); x.ellipse(0, 0, rr * 0.22, rr * 0.16, 0, 0, 7); x.fill(); x.fillStyle = "rgba(255,240,240,.35)"; for (let q = 0; q < 5; q++) { x.beginPath(); x.arc((r() - 0.5) * rr * 0.3, (r() - 0.5) * rr * 0.2, 2 + r() * 3, 0, 7); x.fill(); } x.restore(); }
    };
    char(W * 0.12, H * 0.12, W * 0.2); char(W * 0.9, H * 0.86, W * 0.22);
    // planche de fromage à raclette, cornichons
    x.save(); x.translate(W * 0.82, H * 0.13); x.rotate(-0.3);
    const bd = new Path2D(); bd.roundRect(-180, -110, 360, 220, 18); M.dropShadow(x, bd, { dx: 8, dy: 12, blur: 10, alpha: 0.4 }); x.fillStyle = "#b8864e"; x.fill(bd);
    for (let k = 0; k < 6; k++) { x.fillStyle = "#f4dc96"; x.fillRect(-150 + k * 50, -80, 44, 160); x.fillStyle = "rgba(160,110,40,.6)"; x.fillRect(-150 + k * 50, -80, 44, 10); }
    x.restore();
    if (o.extra) o.extra(x, { cx, cy, R });
    return c;
  };
})();
