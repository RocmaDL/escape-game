// kit/mem-maison.js : objets de la maison et de Noël (dépend de kit/mem.js et kit/figure.js).
// MAISON.grille / MAISON.tricot : jacquard maille par maille (un pixel de la grille = une maille en V) ;
// MAISON.pull : pull plié vu de dessus (côtes, encolure, plis, duvet du bord) ;
// MAISON.carton : carton de déménagement (kraft, cannelures, scotch, étiquette au feutre) ;
// MAISON.patte : patte de chat roux qui entre dans le cadre (poils orientés, rayures).
(function () {
  const M = window.M, PH = window.PH;
  const H = (window.MAISON = {});

  // Grille de couleurs (cols × rows) dessinée au canvas puis ramenée à la palette (pas de demi-teintes :
  // un jacquard n’a que des fils de couleur franche).
  H.grille = (cols, rows, draw, palette) => {
    const g = M.cv(cols, rows), x = M.cx(g);
    x.fillStyle = M.rgba(palette[0]); x.fillRect(0, 0, cols, rows); draw(x, cols, rows);
    const id = x.getImageData(0, 0, cols, rows), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      let best = 0, bd = 1e9;
      for (let k = 0; k < palette.length; k++) { const p = palette[k], e = (d[i] - p[0]) ** 2 + (d[i + 1] - p[1]) ** 2 + (d[i + 2] - p[2]) ** 2; if (e < bd) { bd = e; best = k; } }
      const p = palette[best]; d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255;
    }
    x.putImageData(id, 0, 0);
    return g;
  };

  // Rend la grille en mailles : chaque maille = deux jambes inclinées (V), creux entre les colonnes,
  // rang précédent qui passe dessous (ombre en haut), duvet de laine (fBm) et irrégularité par maille.
  // rib > 0 : côtes (une colonne sur « rib » en retrait, plus sombre).
  H.tricot = (grid, { cw = 12, ch = 14, seed = 4, fuzz = 0.12, rib = 0 } = {}) => {
    const cols = grid.width, rows = grid.height, G = M.cx(grid).getImageData(0, 0, cols, rows).data, n = M.N(seed);
    const jit = new Float32Array(cols * rows); const r = PH.rng(seed); for (let i = 0; i < jit.length; i++) jit[i] = (r() - 0.5) * 0.14;
    return M.pix(cols * cw, rows * ch, (x, y) => {
      const c = Math.min(cols - 1, (x / cw) | 0), ro = Math.min(rows - 1, (y / ch) | 0), fx = (x % cw) / cw, fy = (y % ch) / ch;
      const right = fx >= 0.5, lx = right ? (fx - 0.5) * 2 : fx * 2;
      const lc = right ? 0.82 - 0.62 * fy : 0.18 + 0.62 * fy; // axe de la jambe
      const d = Math.abs(lx - lc) / 0.5;
      let t = Math.cos(Math.min(1, d) * Math.PI * 0.5) ** 0.7;
      t *= 0.72 + 0.28 * Math.sin(Math.PI * Math.min(1, fy * 1.15 + 0.05));
      t *= Math.min(1, Math.abs(fx - 0.5) * 9 + 0.35); // creux central
      if (rib && c % rib === rib - 1) t *= 0.62;
      const k = 0.38 + 0.62 * t + PH.fbm(n, x * 0.07, y * 0.07, 3) * fuzz + jit[ro * cols + c];
      const i = (ro * cols + c) * 4;
      return [M.clamp(G[i] * k, 0, 255), M.clamp(G[i + 1] * k, 0, 255), M.clamp(G[i + 2] * k, 0, 255)];
    });
  };

  // Bandes jacquard classiques (losanges, flocons, sapins) sur une grille : rangée y0, hauteur 7 mailles.
  H.bande = (x, cols, y0, fond, motif, kind = "losange") => {
    x.fillStyle = M.rgba(fond); x.fillRect(0, y0, cols, 9);
    x.fillStyle = M.rgba(motif);
    for (let c = 0; c < cols; c++) { x.fillRect(c, y0, 1, 1); if (c % 2 === 0) x.fillRect(c, y0 + 8, 1, 1); }
    for (let c0 = 0; c0 < cols + 8; c0 += 8) {
      for (let j = 0; j < 7; j++) {
        const yy = y0 + 1 + j, a = 3 - Math.abs(3 - j);
        if (kind === "losange") { x.fillRect(c0 - a, yy, 1, 1); x.fillRect(c0 + a, yy, 1, 1); }
        else if (kind === "flocon") { if (j === 3) x.fillRect(c0 - 3, yy, 7, 1); x.fillRect(c0, yy, 1, 1); if (j === 1 || j === 5) { x.fillRect(c0 - 2, yy, 1, 1); x.fillRect(c0 + 2, yy, 1, 1); } }
        else if (kind === "sapin") { const ww = j < 6 ? j : 0; x.fillRect(c0 - (ww >> 1), yy, ww || 1, 1); }
      }
    }
  };

  // Pull plié vu de dessus. tex = tricot du devant (canvas), dessiné à la taille w × h du pli.
  // o : { rot, ribTex (côtes du bas, canvas), base (couleur du fil, pour le duvet et l’intérieur), neck, shadow, seed, light }
  H.pull = (ctx, tex, cx, cy, w, h, o = {}) => {
    const r = PH.rng(o.seed || 3), base = o.base || [40, 110, 60];
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(o.rot || 0);
    // contour : rectangle aux coins arrondis, côtés légèrement bombés et irréguliers
    const pts = [], N = 90;
    for (let i = 0; i < N; i++) {
      const t = i / N, side = Math.floor(t * 4), f = t * 4 - side;
      let px, py;
      if (side === 0) { px = -w / 2 + f * w; py = -h / 2 + Math.sin(f * Math.PI) * 4; }
      else if (side === 1) { px = w / 2 + Math.sin(f * Math.PI) * 10; py = -h / 2 + f * h; }
      else if (side === 2) { px = w / 2 - f * w; py = h / 2 + Math.sin(f * Math.PI) * 8; }
      else { px = -w / 2 - Math.sin(f * Math.PI) * 10; py = h / 2 - f * h; }
      pts.push([px + (r() - 0.5) * 3, py + (r() - 0.5) * 3]);
    }
    const body = new Path2D(); const rc = Math.min(w, h) * 0.07;
    body.roundRect(-w / 2, -h / 2, w, h, rc);
    if (o.shadow !== 0) M.dropShadow(ctx, body, { dx: w * 0.012, dy: h * 0.025, blur: w * 0.03, alpha: o.shadow ?? 0.5 });
    ctx.save(); ctx.clip(body);
    ctx.drawImage(tex, -w / 2, -h / 2, w, h);
    // côtes du bas
    if (o.ribTex) ctx.drawImage(o.ribTex, -w / 2, h / 2 - h * 0.1, w, h * 0.1);
    // plis : bords arrondis (manches repliées dessous), pli horizontal, creux au centre
    const g1 = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    g1.addColorStop(0, "rgba(0,0,0,.42)"); g1.addColorStop(0.06, "rgba(0,0,0,.1)"); g1.addColorStop(0.14, "rgba(255,255,255,.06)"); g1.addColorStop(0.86, "rgba(255,255,255,.03)"); g1.addColorStop(0.94, "rgba(0,0,0,.14)"); g1.addColorStop(1, "rgba(0,0,0,.5)");
    ctx.fillStyle = g1; ctx.fillRect(-w / 2, -h / 2, w, h);
    const fy = o.foldY ?? 0.08;
    const g2 = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    g2.addColorStop(0, "rgba(0,0,0,.3)"); g2.addColorStop(0.05, "rgba(0,0,0,0)"); g2.addColorStop(0.5 + fy - 0.04, "rgba(255,255,255,.05)"); g2.addColorStop(0.5 + fy, "rgba(0,0,0,.2)"); g2.addColorStop(0.5 + fy + 0.03, "rgba(0,0,0,0)"); g2.addColorStop(0.95, "rgba(0,0,0,0)"); g2.addColorStop(1, "rgba(0,0,0,.35)");
    ctx.fillStyle = g2; ctx.fillRect(-w / 2, -h / 2, w, h);
    // bosses de laine (le pull n’est pas plat)
    for (let k = 0; k < 7; k++) { const bx = (r() - 0.5) * w * 0.8, by = (r() - 0.5) * h * 0.8, R = w * (0.15 + r() * 0.2); const gg = ctx.createRadialGradient(bx - R * 0.3, by - R * 0.3, 0, bx, by, R); gg.addColorStop(0, "rgba(255,255,255,.07)"); gg.addColorStop(0.6, "rgba(0,0,0,0)"); gg.addColorStop(1, "rgba(0,0,0,.06)"); ctx.fillStyle = gg; ctx.fillRect(bx - R, by - R, R * 2, R * 2); }
    // encolure : intérieur (dos du pull, plus sombre) et bord côtelé
    if (o.neck !== false) {
      const nw = w * 0.3, nh = h * 0.1, ny = -h / 2 + nh * 0.35;
      ctx.fillStyle = M.rgba(base.map((v) => v * 0.45)); ctx.beginPath(); ctx.ellipse(0, ny, nw / 2, nh, 0, 0, Math.PI); ctx.fill();
      ctx.lineWidth = h * 0.035; ctx.strokeStyle = M.rgba(base.map((v) => v * 0.85)); ctx.beginPath(); ctx.ellipse(0, ny, nw / 2 + h * 0.015, nh + h * 0.015, 0, 0.05, Math.PI - 0.05); ctx.stroke();
      ctx.lineWidth = 2; for (let a = 0.1; a < Math.PI - 0.1; a += 0.07) { const ca = Math.cos(a), sa = Math.sin(a); ctx.strokeStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.moveTo(ca * (nw / 2 - 2), ny + sa * (nh - 2)); ctx.lineTo(ca * (nw / 2 + h * 0.032), ny + sa * (nh + h * 0.032)); ctx.stroke(); }
    }
    ctx.restore();
    // duvet le long du bord
    ctx.lineCap = "round";
    for (let k = 0; k < 1400; k++) {
      const t = r(), side = Math.floor(t * 4), f = t * 4 - side;
      let px, py, nx, ny;
      if (side === 0) { px = -w / 2 + f * w; py = -h / 2; nx = 0; ny = -1; } else if (side === 1) { px = w / 2; py = -h / 2 + f * h; nx = 1; ny = 0; }
      else if (side === 2) { px = w / 2 - f * w; py = h / 2; nx = 0; ny = 1; } else { px = -w / 2; py = h / 2 - f * h; nx = -1; ny = 0; }
      const L = 2 + r() * 6, a = (r() - 0.5) * 1.4, cs = Math.cos(a), sn = Math.sin(a), dx = nx * cs - ny * sn, dy = nx * sn + ny * cs;
      ctx.strokeStyle = M.rgba(base.map((v) => v * (0.5 + r() * 0.6)), 0.5); ctx.lineWidth = 0.8 + r();
      ctx.beginPath(); ctx.moveTo(px - dx * 2, py - dy * 2); ctx.lineTo(px + dx * L, py + dy * L); ctx.stroke();
    }
    ctx.restore();
    return body;
  };

  // Côtes du bas d’un pull : bande tricotée en côtes 1/1.
  H.cotes = (cols, color, { cw = 12, ch = 14, rows = 6, seed = 8 } = {}) => H.tricot(H.grille(cols, rows, () => {}, [color]), { cw, ch, seed, rib: 2 });

  // Carton de déménagement : kraft, cannelures, bords plus sombres, scotch marron, étiquette au feutre.
  // o : { w, h, seed, label: [lignes], labelSize, tape (bande verticale au milieu), tilt (inclinaison de l’écriture), color }
  H.carton = (o = {}) => {
    const w = o.w || 1024, h = o.h || 768, seed = o.seed || 3, r = PH.rng(seed);
    const c = M.cv(w, h), x = M.cx(c);
    x.drawImage(M.T.noise({ w: w >> 1, h: h >> 1, c1: o.c1 || [176, 136, 88], c2: o.c2 || [206, 168, 118], scale: 0.02, seed, fine: 0.08 }), 0, 0, w, h);
    // cannelures : fines bandes horizontales à peine visibles
    for (let yy = 0; yy < h; yy += 9) { x.fillStyle = `rgba(90,60,30,${0.03 + r() * 0.03})`; x.fillRect(0, yy, w, 3); }
    // taches, frottements, bords écrasés
    for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(80,50,20,${0.03 + r() * 0.05})`; x.beginPath(); x.ellipse(r() * w, r() * h, 20 + r() * 80, 10 + r() * 40, r() * 3, 0, 7); x.fill(); }
    const eg = x.createLinearGradient(0, 0, w, 0); eg.addColorStop(0, "rgba(70,40,15,.25)"); eg.addColorStop(0.04, "rgba(0,0,0,0)"); eg.addColorStop(0.96, "rgba(0,0,0,0)"); eg.addColorStop(1, "rgba(70,40,15,.25)"); x.fillStyle = eg; x.fillRect(0, 0, w, h);
    if (o.tape) { x.fillStyle = "rgba(150,100,50,.55)"; x.fillRect(w / 2 - w * 0.06, 0, w * 0.12, h * (o.tape === true ? 0.35 : o.tape)); x.fillStyle = "rgba(255,240,200,.18)"; x.fillRect(w / 2 - w * 0.06, 0, w * 0.02, h * (o.tape === true ? 0.35 : o.tape)); }
    if (o.label) {
      const sz = o.labelSize || h * 0.12; x.save(); x.translate(w * (o.lx ?? 0.08), h * (o.ly ?? 0.42)); x.rotate(o.tilt ?? -0.03);
      o.label.forEach((line, i) => M.hand(x, line, 0, i * sz * 1.35, sz, { color: o.ink || [20, 20, 24], width: 0.12, seed: seed * 7 + i, jitter: 0.04 }));
      x.restore();
    }
    return c;
  };

  // Patte (avant-bras) de chat roux qui entre dans le cadre : tube de poils le long d’une courbe de Bézier,
  // terminé par un pied arrondi. pts : 4 points (départ hors cadre → pied).
  H.patte = (ctx, pts, width, { seed = 6, color = [206, 124, 60], dark = [130, 66, 28], cream = [236, 206, 166], light = 1 } = {}) => {
    const r = PH.rng(seed), bez = (t) => { const [a, b, c, d] = pts, u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
    const P = []; for (let i = 0; i <= 200; i++) P.push(bez(i / 200));
    const end = P[200], pre = P[190], ang = Math.atan2(end[1] - pre[1], end[0] - pre[0]);
    // volume de base (ombre + masse) pour qu’il n’y ait pas de trous entre les poils
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.strokeStyle = M.rgba(color.map((v) => v * 0.55 * light)); ctx.lineWidth = width * 0.8; ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke();
    ctx.fillStyle = M.rgba(cream.map((v) => v * 0.7 * light)); ctx.beginPath(); ctx.ellipse(end[0] + Math.cos(ang) * width * 0.15, end[1] + Math.sin(ang) * width * 0.15, width * 0.55, width * 0.48, ang, 0, 7); ctx.fill();
    for (let k = 0; k < 14000; k++) {
      const t = Math.pow(r(), 0.8), i = Math.min(199, (t * 200) | 0), [x0, y0] = P[i], [x1, y1] = P[i + 1], tx = x1 - x0, ty = y1 - y0, tl = Math.hypot(tx, ty) || 1;
      const isPaw = t > 0.88, wd = width * (isPaw ? 0.62 : 0.5 - t * 0.06), off = (r() - 0.5) * 2 * wd, nx = -ty / tl, ny = tx / tl;
      const stripe = !isPaw && Math.sin(t * 26 + off * 0.02) > 0.45 ? 1 : 0, side = off / wd;
      let c = M.mixc(color, dark, stripe * 0.75 + (r() - 0.5) * 0.2);
      if (isPaw || side > 0.55) c = M.mixc(c, cream, isPaw ? 0.75 : 0.5);
      const shade = (0.62 + 0.45 * (1 - Math.abs(side + 0.2))) * light;
      const L = width * (0.12 + r() * 0.22), a = Math.atan2(ty, tx) + side * 0.9 + (r() - 0.5) * 0.4;
      const X = x0 + nx * off, Y = y0 + ny * off;
      ctx.strokeStyle = M.rgba(c.map((v) => v * shade), 0.6 + r() * 0.4); ctx.lineWidth = 1 + r() * 1.6;
      ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + Math.cos(a) * L, Y + Math.sin(a) * L); ctx.stroke();
    }
    ctx.restore();
  };
  // Assiette de coquillettes au beurre (vue en perspective, ry/rx = aplatissement) : petits coudes dorés, brillants,
  // un morceau de beurre qui fond, la fourchette en option.
  H.pates = (ctx, cx, cy, rx, ry, { seed = 5, fork = true, light = 1 } = {}) => {
    const r = PH.rng(seed);
    M.plate(ctx, cx, cy, rx, ry, { color: [244, 242, 236], shadow: 0.45 });
    const pile = [];
    for (let k = 0; k < Math.round(rx * 2.2); k++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.62; pile.push([cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry - (1 - d) * ry * 0.35, r()]); }
    pile.sort((a, b) => a[1] - b[1]);
    const s = rx / 18;
    ctx.save(); ctx.lineCap = "round";
    for (const [px, py, q] of pile) {
      const a0 = q * 6.283, sh = (0.75 + 0.3 * r()) * light;
      ctx.strokeStyle = M.rgba([150 * sh, 112 * sh, 44 * sh]); ctx.lineWidth = s * 1.15; ctx.beginPath(); ctx.arc(px, py, s * 0.9, a0, a0 + 2.2); ctx.stroke();
      ctx.strokeStyle = M.rgba([236 * sh, 200 * sh, 110 * sh]); ctx.lineWidth = s * 0.8; ctx.beginPath(); ctx.arc(px, py, s * 0.9, a0 + 0.05, a0 + 2.15); ctx.stroke();
      if (r() < 0.5) { ctx.strokeStyle = "rgba(255,250,220,.8)"; ctx.lineWidth = s * 0.2; ctx.beginPath(); ctx.arc(px, py, s * 0.75, a0 + 0.5, a0 + 1.3); ctx.stroke(); }
    }
    // noisette de beurre qui fond
    const bx = cx + rx * 0.08, by = cy - ry * 0.25; ctx.fillStyle = "rgba(255,236,150,.55)"; ctx.beginPath(); ctx.ellipse(bx, by + s, s * 3.2, s * 1.6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#f6e08a"; ctx.beginPath(); ctx.roundRect(bx - s * 1.6, by - s * 1.4, s * 3.2, s * 2.2, s * 0.6); ctx.fill(); ctx.fillStyle = "rgba(255,255,240,.8)"; ctx.fillRect(bx - s * 1.2, by - s * 1.2, s * 1.4, s * 0.4);
    if (fork) {
      ctx.save(); ctx.translate(cx + rx * 0.55, cy + ry * 0.2); ctx.rotate(-0.5);
      const fg = ctx.createLinearGradient(0, -s, 0, s); fg.addColorStop(0, "#f0f0f4"); fg.addColorStop(0.5, "#8a8c94"); fg.addColorStop(1, "#d0d2d8"); ctx.fillStyle = fg;
      ctx.beginPath(); ctx.roundRect(0, -s * 0.55, rx * 0.9, s * 1.1, s * 0.5); ctx.fill(); ctx.beginPath(); ctx.roundRect(-s * 5, -s * 1.3, s * 5.2, s * 2.6, s * 0.6); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };
})();
