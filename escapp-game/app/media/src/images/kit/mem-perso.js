// kit/mem-perso.js : accessoires posés sur les figures de kit/figure.js (dépend de kit/mem.js, kit/figure.js ;
// kit/kit.js et kit/props.js pour le logo de La Famiglia). Jamais de traits de visage : seulement ce qui se voit
// sur une photo au flash où la peau est brûlée (lunettes, barbe, perruque, tablier, autocollant émoji).
(function () {
  const M = window.M, PH = window.PH;
  const P = (window.PERSO = {});

  // Repère d’un sprite FIG.person de hauteur h : unité, origine (pieds), centre et rayons de la tête.
  P.repere = (h) => { const u = h / 8.2, w = Math.round(u * 4.2), ox = w / 2, oy = h - u * 0.15; return { u, ox, oy, at: (lx, ly) => [ox + lx * u, oy - ly * u], head: [ox, oy - 6.95 * u], hr: [0.37 * u, 0.5 * u] }; };

  // SVG → canvas (asynchrone).
  P.svg = (inner, w, h, vb) => new Promise((res, rej) => {
    const img = new Image(); img.onload = () => { const c = M.cv(w, h); M.cx(c).drawImage(img, 0, 0, w, h); res(c); }; img.onerror = rej;
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${inner}</svg>`);
  });
  // Médaillon du chef de La Famiglia (le même que sur l’enseigne, kit/props.js).
  P.logo = (size = 256) => P.svg(window.K.chefLogo(0, 0, 1), size, size, "-62 -62 124 124");

  // Écusson brodé sur le tablier : médaillon + « La Famiglia » en rouge, à la poitrine (coordonnées du sprite).
  P.tablier = (ctx, R, logo, { tilt = 0 } = {}) => {
    const [cx, cy] = R.at(0, 4.75), s = R.u;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt);
    ctx.drawImage(logo, -s * 0.26, -s * 0.3, s * 0.52, s * 0.52);
    ctx.font = `italic 800 ${Math.round(s * 0.19)}px Georgia, 'DejaVu Serif', serif`; ctx.textAlign = "center"; ctx.fillStyle = "#b0181e";
    ctx.fillText("La Famiglia", 0, s * 0.42);
    ctx.strokeStyle = "#2a7d3a"; ctx.lineWidth = s * 0.03; ctx.beginPath(); ctx.moveTo(-s * 0.32, s * 0.49); ctx.lineTo(s * 0.32, s * 0.49); ctx.stroke();
    ctx.restore();
  };
  // Lunettes rondes (monture fine sombre) sur la tête du repère R.
  P.lunettesRondes = (ctx, R, { color = "#2a2420", dx = 0 } = {}) => {
    const [hx, hy] = R.head, u = R.u, y = hy - u * 0.04;
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = u * 0.035;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + dx + s * u * 0.16, y, u * 0.12, 0, 7); ctx.stroke(); ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.beginPath(); ctx.arc(hx + dx + s * u * 0.16 - u * 0.04, y - u * 0.04, u * 0.04, 0, 7); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(hx + dx - u * 0.04, y); ctx.quadraticCurveTo(hx + dx, y - u * 0.04, hx + dx + u * 0.04, y); ctx.stroke(); ctx.restore();
  };
  // Lunettes en cœur roses (plastique brillant).
  P.lunettesCoeur = (ctx, R, { dx = 0 } = {}) => {
    const [hx, hy] = R.head, u = R.u, y = hy - u * 0.05;
    ctx.save();
    for (const s of [-1, 1]) { const cx = hx + dx + s * u * 0.17, k = u * 0.15;
      ctx.beginPath(); ctx.moveTo(cx, y + k * 0.9); ctx.bezierCurveTo(cx - k * 1.4, y - k * 0.1, cx - k * 0.7, y - k * 1.1, cx, y - k * 0.45); ctx.bezierCurveTo(cx + k * 0.7, y - k * 1.1, cx + k * 1.4, y - k * 0.1, cx, y + k * 0.9); ctx.closePath();
      ctx.fillStyle = "rgba(255,90,170,.55)"; ctx.fill(); ctx.strokeStyle = "#ff3aa0"; ctx.lineWidth = u * 0.05; ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.ellipse(cx - k * 0.4, y - k * 0.4, k * 0.2, k * 0.1, -0.6, 0, 7); ctx.fill(); }
    ctx.strokeStyle = "#ff3aa0"; ctx.lineWidth = u * 0.045; ctx.beginPath(); ctx.moveTo(hx + dx - u * 0.06, y - u * 0.04); ctx.lineTo(hx + dx + u * 0.06, y - u * 0.04); ctx.stroke();
    ctx.restore();
  };
  // Barbe de trois jours (poils sombres sur la mâchoire et le menton), assez dense pour survivre au flash.
  P.barbe = (ctx, R, { seed = 3, dense = 1, color = [70, 56, 44] } = {}) => {
    const [hx, hy] = R.head, [rx, ry] = R.hr, r = PH.rng(seed);
    ctx.save(); ctx.beginPath(); ctx.ellipse(hx, hy, rx * 1.02, ry * 1.02, 0, 0, 7); ctx.clip();
    for (let k = 0; k < 2600 * dense; k++) { const a = Math.PI * (0.08 + r() * 0.84), d = 0.55 + r() * 0.47, px = hx + Math.cos(a) * rx * d, py = hy + Math.sin(a) * ry * d;
      if (py < hy + ry * 0.12) continue; if (Math.abs(px - hx) < rx * 0.3 && py < hy + ry * 0.45 && py > hy + ry * 0.25) continue; // la bouche reste nue
      ctx.fillStyle = M.rgba(color.map((v) => v * (0.7 + r() * 0.5)), 0.35 + r() * 0.45); ctx.fillRect(px, py, 1.2 + r() * 1.6, 1.2 + r() * 1.6); }
    ctx.restore();
  };
  // Autocollant émoji « mort de rire » (dessiné, pas de police), légèrement de travers, avec contour blanc.
  P.emoji = (ctx, x, y, R, rot = 0) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(0, 0, R * 1.08, 0, 7); ctx.fill();
    const g = ctx.createRadialGradient(-R * 0.3, -R * 0.4, R * 0.1, 0, 0, R); g.addColorStop(0, "#ffe66a"); g.addColorStop(1, "#f6a81c"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
    ctx.strokeStyle = "#6a3a0a"; ctx.lineWidth = R * 0.1; ctx.lineCap = "round";
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * R * 0.5, -R * 0.32); ctx.lineTo(s * R * 0.22, -R * 0.2); ctx.lineTo(s * R * 0.5, -R * 0.08); ctx.stroke(); }
    ctx.fillStyle = "#6a2a0a"; ctx.beginPath(); ctx.moveTo(-R * 0.55, R * 0.12); ctx.quadraticCurveTo(0, R * 0.95, R * 0.55, R * 0.12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.fillRect(-R * 0.42, R * 0.12, R * 0.84, R * 0.14);
    ctx.fillStyle = "#4ab0f0"; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * R * 0.75, -R * 0.05, R * 0.16, R * 0.3, s * -0.4, 0, 7); ctx.fill(); }
    ctx.restore();
  };
})();
