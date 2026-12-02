// kit/mem-vues.js : décors de fond réutilisables (dépend de kit/mem.js).
// VUES.toits : toits de Valmont sous la pluie (briques, ardoises, beffroi), pour les fenêtres.
// VUES.pluie : gouttes et coulures sur une vitre.
(function () {
  const M = window.M, PH = window.PH;
  const V = (window.VUES = {});

  // Toits du Nord sous un ciel gris : maisons de briques en rangées, ardoises, cheminées, beffroi au loin.
  V.toits = (w, h, { seed = 3, horizon = 0.42, beffroi = true, dusk = 0, lights = 0.15 } = {}) => {
    const c = M.cv(w, h), x = M.cx(c), r = PH.rng(seed);
    const sky = x.createLinearGradient(0, 0, 0, h * horizon);
    sky.addColorStop(0, M.rgba(M.mixc([150, 158, 168], [70, 76, 96], dusk))); sky.addColorStop(1, M.rgba(M.mixc([206, 210, 214], [150, 130, 130], dusk)));
    x.fillStyle = sky; x.fillRect(0, 0, w, h);
    // nuages bas
    const cl = M.T.noise({ w: 256, h: 128, c1: [140, 146, 156], c2: [215, 218, 222], scale: 0.02, oct: 5, seed: seed + 1, ax: 0.5 });
    x.globalAlpha = 0.6; x.drawImage(cl, 0, 0, w, h * horizon); x.globalAlpha = 1;
    // beffroi (tour carrée, toit pointu, horloge)
    if (beffroi) {
      const bx = w * 0.68, bw = w * 0.07, bt = h * horizon * 0.35;
      x.fillStyle = "#7d7a78"; x.fillRect(bx, bt, bw, h * horizon - bt + 20);
      x.fillStyle = "#5d6066"; x.beginPath(); x.moveTo(bx - bw * 0.1, bt); x.lineTo(bx + bw / 2, bt - bw * 1.6); x.lineTo(bx + bw * 1.1, bt); x.fill();
      x.fillStyle = "#d8d4c8"; x.beginPath(); x.arc(bx + bw / 2, bt + bw * 0.7, bw * 0.25, 0, 7); x.fill();
    }
    // rangées de maisons, de la plus lointaine à la plus proche
    for (let row = 0; row < 4; row++) {
      const y0 = h * (horizon - 0.04 + row * 0.12), sc = 0.6 + row * 0.55, fade = 1 - row * 0.12;
      let X = -r() * 80 * sc;
      while (X < w) {
        const hw = (90 + r() * 120) * sc, hh = (70 + r() * 60) * sc, roofH = (40 + r() * 50) * sc;
        const brick = M.mixc([150, 82, 60], [110, 60, 48], r()).map((v) => v * fade + 160 * (1 - fade) * 0.5);
        x.fillStyle = M.rgba(brick); x.fillRect(X, y0, hw, hh + h);
        // briques (stries) et fenêtres
        x.fillStyle = "rgba(0,0,0,.08)"; for (let yy = y0; yy < y0 + hh + h * 0.3; yy += 4 * sc) x.fillRect(X, yy, hw, 1);
        for (let k = 0; k < 2 + (r() * 3 | 0); k++) {
          const wx = X + hw * (0.15 + k * 0.28), wy = y0 + hh * 0.25;
          const lit = r() < lights;
          x.fillStyle = lit ? "rgba(255,206,140,.95)" : `rgba(${60 + r() * 30},${70 + r() * 30},${84 + r() * 30},1)`;
          x.fillRect(wx, wy, hw * 0.16, hh * 0.35); x.fillStyle = "rgba(240,240,236,.7)"; x.fillRect(wx - 2, wy + hh * 0.35, hw * 0.16 + 4, 3 * sc);
        }
        // toit en ardoise
        const slate = M.mixc([72, 76, 84], [96, 100, 108], r());
        x.fillStyle = M.rgba(slate.map((v) => v * fade + 170 * (1 - fade) * 0.4));
        x.beginPath(); x.moveTo(X - 4, y0); x.lineTo(X + hw * 0.5, y0 - roofH); x.lineTo(X + hw + 4, y0); x.fill();
        x.fillStyle = "rgba(255,255,255,.08)"; x.beginPath(); x.moveTo(X - 4, y0); x.lineTo(X + hw * 0.5, y0 - roofH); x.lineTo(X + hw * 0.5, y0); x.fill();
        if (r() < 0.6) { x.fillStyle = M.rgba(brick.map((v) => v * 0.85)); x.fillRect(X + hw * (0.2 + r() * 0.5), y0 - roofH * 0.9, 12 * sc, roofH * 0.6); }
        X += hw + r() * 6;
      }
    }
    // brume de pluie
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(200,205,212,.15)"); g.addColorStop(0.6, "rgba(200,205,212,.25)"); g.addColorStop(1, "rgba(200,205,212,0)");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    return c;
  };

  // Gouttes sur une vitre (canvas transparent) : petites lentilles claires en bas, sombres en haut, et coulures.
  V.pluie = (w, h, { seed = 5, n = 500, size = 1, streaks = 26, tint = [230, 236, 242] } = {}) => {
    const c = M.cv(w, h), x = M.cx(c), r = PH.rng(seed);
    for (let i = 0; i < streaks; i++) {
      const sx = r() * w, sy = r() * h * 0.6, len = h * (0.1 + r() * 0.4), wd = (2 + r() * 3) * size;
      x.strokeStyle = M.rgba(tint, 0.18); x.lineWidth = wd; x.lineCap = "round"; x.beginPath(); x.moveTo(sx, sy);
      let X = sx; for (let y = sy; y < sy + len; y += 20) { X += (r() - 0.5) * 6; x.lineTo(X, y); } x.stroke();
      x.strokeStyle = M.rgba([30, 34, 40], 0.12); x.lineWidth = wd * 0.4; x.stroke();
    }
    for (let i = 0; i < n; i++) {
      const X = r() * w, Y = r() * h, rad = (1.5 + r() * r() * 9) * size;
      const g = x.createRadialGradient(X, Y + rad * 0.35, 0, X, Y, rad);
      g.addColorStop(0, M.rgba(tint, 0.55)); g.addColorStop(0.55, M.rgba(tint, 0.18)); g.addColorStop(0.8, M.rgba([20, 24, 30], 0.35)); g.addColorStop(1, M.rgba([20, 24, 30], 0));
      x.fillStyle = g; x.beginPath(); x.ellipse(X, Y, rad, rad * (1 + r() * 0.3), 0, 0, 7); x.fill();
      x.fillStyle = "rgba(255,255,255,.7)"; x.beginPath(); x.arc(X - rad * 0.3, Y - rad * 0.35, rad * 0.18, 0, 7); x.fill();
    }
    return c;
  };
})();
