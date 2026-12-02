// Outils des visuels de réseaux sociaux (ex-« slides » à émojis d’extra/social.ts) :
// pages « numériques » (carrousels, mèmes, images Bonjour) capturées telles quelles puis recompressées,
// bandeaux de texte de mème, pluie sur une vitre. Dépend de photo.js, devices.js, fonts/fonts.js.
// Pas d’émoji dans les images : leur dessin change d’une machine à l’autre (police système).
(function () {
  const SOC = (window.SOC = {});

  // Page HTML « numérique » : la capture (une passe, 1×) est recompressée comme par le réseau.
  // generations : nombre de recompressions successives (repartages) ; soften : léger flou de redimensionnement.
  SOC.digital = async ({ w, h, fonts = [], q = 0.8, generations = 1, soften = 0, clues = null }) => {
    await FONTS.need(fonts);
    if (clues) window.__clues = clues;
    window.__size = { w, h, ss: 1, twoPass: true };
    window.__develop = async (src) => {
      const im = new Image();
      im.src = src;
      await im.decode();
      const cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      cv.getContext("2d").drawImage(im, 0, 0, w, h);
      if (soften) PH.lowres(cv, soften);
      for (let i = 0; i < generations; i++) await PH.jpeg(cv, q + i * 0.04);
      DEV.show(cv, { developed: true });
    };
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    window.__ready = true;
  };

  // Découpe un texte en lignes qui tiennent dans maxW (police déjà réglée sur ctx).
  SOC.wrap = (ctx, text, maxW) => {
    const words = text.split(" "), lines = [];
    let cur = "";
    for (const w of words) {
      const t = cur ? cur + " " + w : w;
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  };

  // Bandeau blanc de mème en haut d’un canvas, texte noir centré. Renvoie la hauteur du bandeau.
  SOC.memeBand = (ctx, text, { w, size = 54, font = "600 SIZEpx Inter", pad = 44, color = "#111", bg = "#fff", lh = 1.22, align = "left" } = {}) => {
    ctx.font = font.replace("SIZE", size);
    const lines = SOC.wrap(ctx, text, w - pad * 2);
    const hh = Math.round(pad * 1.5 + lines.length * size * lh);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, hh);
    ctx.fillStyle = color; ctx.textBaseline = "alphabetic"; ctx.textAlign = align;
    lines.forEach((l, i) => ctx.fillText(l, align === "center" ? w / 2 : pad, pad * 0.75 + size * 0.95 + i * size * lh));
    return hh;
  };

  // Texte de reel (outil texte de l’appli) : boîte blanche arrondie, texte noir, centré.
  SOC.reelText = (ctx, text, { cx, y, maxW, size = 56, font = "700 SIZEpx Inter" } = {}) => {
    ctx.font = font.replace("SIZE", size);
    const lines = SOC.wrap(ctx, text, maxW), lh = size * 1.28;
    lines.forEach((l, i) => {
      const tw = ctx.measureText(l).width, yy = y + i * lh;
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.roundRect(cx - tw / 2 - 22, yy - size * 0.98, tw + 44, lh + 4, 14); ctx.fill();
    });
    ctx.fillStyle = "#000"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    lines.forEach((l, i) => ctx.fillText(l, cx, y + i * lh));
    return lines.length * lh;
  };

  // Gouttes de pluie sur une vitre, posées sur une image (canvas sRGB) : chaque goutte est une petite lentille
  // qui montre l’arrière-plan renversé et net, avec un liseré sombre et un reflet. bg : canvas de même taille,
  // sharp : version nette de l’arrière-plan (pour la réfraction).
  SOC.rainOnGlass = (bg, sharp, { seed = 4, n = 900, big = 60, streaks = 26, scale = 1 } = {}) => {
    const w = bg.width, h = bg.height, r = PH.rng(seed), x = bg.getContext("2d");
    const drop = (px, py, rx, ry) => {
      x.save();
      x.beginPath(); x.ellipse(px, py, rx, ry, 0, 0, 7); x.clip();
      // réfraction : l’arrière-plan vu à travers la goutte, inversé et resserré
      // (grand angle : une zone 8× plus large que la goutte, ramenée à sa taille)
      x.translate(px, py); x.scale(-0.125, -0.125);
      x.drawImage(sharp, px - rx * 8, py - ry * 8, rx * 16, ry * 16, -rx * 8, -ry * 8, rx * 16, ry * 16);
      x.restore();
      x.save();
      x.beginPath(); x.ellipse(px, py, rx, ry, 0, 0, 7);
      const g = x.createRadialGradient(px - rx * 0.3, py - ry * 0.4, 0, px, py, Math.max(rx, ry) * 1.05);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.72, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.45)");
      x.fillStyle = g; x.fill();
      x.fillStyle = "rgba(255,255,255,.55)";
      x.beginPath(); x.ellipse(px - rx * 0.32, py - ry * 0.42, rx * 0.18, ry * 0.12, -0.5, 0, 7); x.fill();
      x.restore();
    };
    // fines gouttelettes
    for (let i = 0; i < n * 3; i++) { const s = (0.6 + r() * 1.8) * scale; x.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.08})`; x.beginPath(); x.arc(r() * w, r() * h, s, 0, 7); x.fill(); }
    for (let i = 0; i < n; i++) { const s = (2 + r() * r() * big * 0.35) * scale; drop(r() * w, r() * h, s, s * (0.85 + r() * 0.3)); }
    // coulures : traînée + goutte de tête
    for (let i = 0; i < streaks; i++) {
      let px = r() * w, py = r() * h * 0.6;
      const len = (120 + r() * 420) * scale, s = (5 + r() * 6) * scale;
      x.strokeStyle = "rgba(255,255,255,.07)"; x.lineWidth = s * 0.9; x.lineCap = "round";
      x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 12; k++) { px += (r() - 0.5) * 6; py += len / 12; x.lineTo(px, py); }
      x.stroke();
      drop(px, py, s, s * 1.25);
    }
    return bg;
  };

  // Disques de bokeh (lumières floues) sur un canvas.
  SOC.bokeh = (ctx, { n = 30, w, h, y0 = 0, y1 = h, colors = ["255,200,120"], rmin = 12, rmax = 46, seed = 2, alpha = 0.5 } = {}) => {
    const r = PH.rng(seed);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < n; i++) {
      const px = r() * w, py = y0 + r() * (y1 - y0), rad = rmin + r() * (rmax - rmin), c = colors[(r() * colors.length) | 0];
      const g = ctx.createRadialGradient(px, py, rad * 0.2, px, py, rad);
      g.addColorStop(0, `rgba(${c},${alpha})`); g.addColorStop(0.85, `rgba(${c},${alpha * 0.8})`); g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, rad, 0, 7); ctx.fill();
    }
    ctx.restore();
  };

  // Canvas → image linéaire PH (pour développer une scène dessinée en 2D comme une photo).
  SOC.toLinear = (cv) => PH.fromCanvas(cv);
})();
