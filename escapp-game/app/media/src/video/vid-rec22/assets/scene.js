/* vid-rec22 — 22 h 00, Max et Jojo enregistrent en cachette, derrière la fontaine à chocolat,
 * la dispute du PDG et d’Enzo. « Son + 4 images fixes » : plan large, PDG, Enzo, doigt de Jojo,
 * animés (mise au point, parallaxe de la fontaine, tremblements de fou rire). */
(function () {
  const { clamp, lerp, seg, ease, noise1, person, talk, blink, activeCue, caption, grain, vignette, handheld, compose, rrect, dot, TAU } = Toon;
  const W = 720, H = 900, D = 51;
  const bg = document.createElement("canvas"); bg.width = W; bg.height = H;
  const fg = document.createElement("canvas"); fg.width = W; fg.height = H;

  // plans : [début, fin, nom]
  const SHOTS = [
    [0, 5.2, "large"], [5.2, 10.6, "pdg"], [10.6, 13.8, "enzo"], [13.8, 19.4, "pdg"], [19.4, 21.6, "large"],
    [21.6, 26.4, "enzo"], [26.4, 30.8, "pdg"], [30.8, 34.4, "enzo"], [34.4, 43.2, "large"], [43.2, 51.01, "doigt"],
  ];
  const shotAt = (t) => SHOTS.find(([a, b]) => t >= a && t < b) || SHOTS[0];
  const FRAMING = { large: [360, 470, 1.0], pdg: [230, 330, 1.9], enzo: [500, 330, 1.9], doigt: [360, 470, 1.05] };

  function camera(t) {
    const [a, b, name] = shotAt(t);
    const [cx, cy, z] = FRAMING[name];
    const local = t - a;
    // le téléphone est repositionné à chaque coupe : petit glissement qui se pose
    const settle = Math.exp(-local * 5);
    let amp = 0.6;
    if ((t > 19.4 && t < 21.6) || (t > 36.5 && t < 43.2)) amp = 2.6; // fou rire
    const h = handheld(t, amp, 31);
    return { cx: cx + h.x + settle * 40 * (Toon.hash(a) - 0.5), cy: cy + h.y + settle * 30, z: z * (1 + 0.025 * local / (b - a)), r: h.r, cut: local };
  }

  function corridor(c, t) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#2a1a10"); g.addColorStop(1, "#3c2614");
    c.fillStyle = g; c.fillRect(-400, -400, W + 800, H + 800);
    // lambris + appliques
    c.fillStyle = "#4a3220"; c.fillRect(-400, 420, W + 800, 200);
    for (let k = -3; k < 10; k++) { c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(k * 120, 430, 4, 190); }
    for (const x of [80, 640]) {
      const lg = c.createRadialGradient(x, 180, 4, x, 180, 160);
      lg.addColorStop(0, "rgba(255,200,120,.55)"); lg.addColorStop(1, "rgba(255,200,120,0)");
      c.fillStyle = lg; c.fillRect(x - 170, 10, 340, 340);
      c.fillStyle = "#e8c070"; rrect(c, x - 14, 160, 28, 36, 6); c.fill();
    }
    // porte du bureau (« DIRECTION »)
    c.fillStyle = "#1c120b"; c.fillRect(310, 150, 110, 300);
    c.fillStyle = "#c9a24a"; c.font = "700 13px Inter, Arial"; c.textAlign = "center"; c.fillText("DIRECTION", 365, 140);
    c.fillStyle = "#2a1a10"; c.fillRect(-400, 610, W + 800, 400);
  }

  function pdg(c, t) {
    const o = talk(t, "pdg");
    const angry = o > 0.05 || (t > 26 && t < 31);
    person(c, 230, 600, 1.0, {
      top: "#1a1a20", tie: "#a3262c", hair: "pdg", open: o, blink: blink(t, 12),
      eyes: angry ? "angry" : "dot", mouth: angry ? "flat" : "sad",
      armR: o > 0.05 ? [1.45 + 0.2 * Math.sin(t * 6), 0.1] : [0.25, 0.2], // doigt pointé vers Enzo
      armL: o > 0.05 ? [0.4, 1.6 + 0.2 * Math.sin(t * 4)] : [0.25, 0.2],
      lean: o > 0.05 ? 0.06 : 0, headTilt: o > 0.05 ? 0.06 * Math.sin(t * 3) : 0, sweat: t > 26,
    });
  }

  function enzo(c, t) {
    const o = talk(t, "enzo");
    const shrug = o > 0.05 && t < 26;
    person(c, 500, 600, 0.97, {
      top: "#9a3fd0", sleeve: "#9a3fd0", hair: "enzo", shades: true, open: o, blink: 0,
      mouth: o > 0.05 ? "flat" : t > 30 ? "flat" : "smile", eyes: t > 30 ? "angry" : "dot",
      armL: shrug ? [1.2, 1.4] : t > 30.8 && t < 33 ? [1.5, 0] : [0.3, 0.3],
      armR: shrug ? [1.2, 1.4] : [0.3, 0.3],
      flip: true, lean: o > 0.05 ? -0.04 : 0,
    });
    // chaîne en or (« entrepreneur influenceur »)
    c.strokeStyle = "#e8c050"; c.lineWidth = 3; c.beginPath(); c.arc(500, 600 - 0.97 * 205, 18, 0.3, Math.PI - 0.3); c.stroke();
  }

  function fountain(c, t, cam) {
    // premier plan, très proche : parallaxe forte, légèrement floue
    const ox = -(cam.cx - 360) * 0.25, oy = -(cam.cy - 470) * 0.15;
    c.save(); c.translate(ox, oy);
    const choc = "#5a2e14", chocL = "#7a4220";
    // plateaux
    const tiers = [[360, 860, 340, 70], [360, 700, 250, 55], [360, 560, 170, 42], [360, 450, 100, 30]];
    // flux de chocolat qui coule entre les plateaux (bandes animées)
    for (let i = 0; i < tiers.length - 1; i++) {
      const [x, y, w] = tiers[i + 1];
      const y2 = tiers[i][1];
      const g = c.createLinearGradient(0, y, 0, y2);
      const ph = (t * 1.6) % 1;
      for (let k = 0; k <= 6; k++) { const u = (k / 6 + ph) % 1; g.addColorStop(k / 6, u < 0.5 ? choc : chocL); }
      c.fillStyle = g;
      c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w - 18, (y + y2) / 2, x - w - 6, y2); c.lineTo(x + w + 6, y2); c.quadraticCurveTo(x + w + 18, (y + y2) / 2, x + w, y); c.closePath(); c.fill();
    }
    for (const [x, y, w, h] of tiers) {
      c.fillStyle = "#cfc6bc"; c.beginPath(); c.ellipse(x, y, w, h * 0.5, 0, 0, TAU); c.fill();
      c.fillStyle = choc; c.beginPath(); c.ellipse(x, y - 4, w * 0.92, h * 0.4, 0, 0, TAU); c.fill();
    }
    // colonne centrale + vis
    c.fillStyle = "#e0d6c8"; rrect(c, 348, 330, 24, 540, 10); c.fill();
    // brochettes de chamallows et de fraises
    for (let k = 0; k < 4; k++) {
      const x = 70 + k * 50, y = 820 - k * 6;
      c.strokeStyle = "#d8c49a"; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y + 80); c.lineTo(x + 30, y - 60); c.stroke();
      dot(c, x + 22, y - 20, 16, k % 2 ? "#f2eee8" : "#d83a4a"); dot(c, x + 14, y + 16, 15, k % 2 ? "#d83a4a" : "#f2eee8");
    }
    c.restore();
  }

  function finger(c, t) {
    if (t < 43.2) return;
    const u = ease.out(seg(t, 43.2, 43.8));
    const y = lerp(1400, 330, u) + Math.sin(t * 3) * 10;
    c.save(); c.translate(390 + Math.sin(t * 1.7) * 14, y); c.rotate(-0.2); c.scale(1.35, 1.35);
    c.fillStyle = "#e7b98f"; rrect(c, -160, -40, 320, 900, 160); c.fill();
    c.fillStyle = "#f0c9a4"; c.beginPath(); c.ellipse(0, 30, 120, 90, 0, 0, TAU); c.fill(); // ongle flou
    // chocolat sur le bout du doigt (à partir de 45 s)
    const ch = seg(t, 45.0, 46.0);
    if (ch > 0) { c.globalAlpha = ch; c.fillStyle = "#4a2410"; c.beginPath(); c.ellipse(-20, -10, 140, 80, 0.2, 0, TAU); c.fill(); c.globalAlpha = 1; }
    c.restore();
  }

  mountScene("vid-rec22", D, (ctx, t) => {
    const cam = camera(t);
    const name = shotAt(t)[2];
    // mise au point : on « cherche » au début de chaque plan, l’arrière-plan reste un peu flou
    const hunt = Math.exp(-cam.cut * 2.2) * 6;
    const bgBlur = (name === "large" ? 3.2 : 1.6) + hunt + (name === "doigt" ? 4 : 0);
    const prev = camera(Math.max(0, t - 1 / 24));
    const motion = cam.cut < 0.05 ? [0, 0] : [(cam.cx - prev.cx) * cam.z * 2, (cam.cy - prev.cy) * cam.z * 2];
    compose(ctx, bg, W, H, (c) => {
      c.translate(W / 2, H / 2); c.rotate(cam.r); c.scale(cam.z, cam.z); c.translate(-cam.cx, -cam.cy);
      corridor(c, t); pdg(c, t); enzo(c, t);
    }, { blur: bgBlur, motion, exposure: 0.85 + 0.05 * noise1(t, 9) });
    // fontaine au premier plan (seulement dans les plans larges et en amorce dans les gros plans)
    compose(ctx, fg, W, H, (c) => {
      if (name !== "large" && name !== "doigt") { c.translate(-220, 260); c.scale(1.3, 1.3); }
      fountain(c, t, cam);
      finger(c, t);
    }, { blur: name === "doigt" ? 14 : 9, exposure: 0.9 });
    // étalonnage chaud, bruit de capteur en basse lumière
    ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = "#ffcf9a"; ctx.fillRect(0, 0, W, H); ctx.restore();
    grain(ctx, W, H, t, 0.12, 2, 9);
    vignette(ctx, W, H, 0.7);
    // flash blanc de coupe
    if (cam.cut < 0.08 && t > 1) { ctx.fillStyle = `rgba(0,0,0,${0.6 * (1 - cam.cut / 0.08)})`; ctx.fillRect(0, 0, W, H); }
    // interface de l’enregistreur
    ctx.save();
    ctx.font = "800 22px Inter, Arial, sans-serif"; ctx.textBaseline = "middle"; ctx.textAlign = "left";
    if (Math.floor(t * 1.5) % 2 === 0) dot(ctx, 34, 36, 8, "#ff3b30");
    ctx.fillStyle = "#fff"; ctx.fillText("ENREGISTREMENT", 52, 37);
    const s = Math.floor(t);
    ctx.textAlign = "right"; ctx.fillText(`00:${String(s).padStart(2, "0")}`, W - 26, 37);
    // forme d’onde (niveau sonore des répliques)
    ctx.translate(0, H - 70);
    ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(0, -30, W, 60);
    for (let i = 0; i < 60; i++) {
      const tt = t - (59 - i) * 0.05;
      let v = 0.08 + 0.06 * Math.abs(noise1(tt * 9, 2));
      for (const who of ["pdg", "enzo", "jojo", "max"]) v = Math.max(v, talk(tt, who) * (who === "jojo" || who === "max" ? 1 : 0.6));
      if (tt > 37 && tt < 40.6) v = Math.max(v, 0.35 + 0.3 * Math.abs(Math.sin(tt * 13)));
      const h = v * 46;
      ctx.fillStyle = i > 56 ? "#ff6b5e" : "rgba(255,255,255,.8)";
      ctx.fillRect(24 + i * 11.3, -h / 2, 6, h);
    }
    ctx.restore();
    caption(ctx, W, H, activeCue(t), "sdh", { y: H * 0.74, size: 27 });
    if (t > 49.8) { ctx.fillStyle = `rgba(0,0,0,${seg(t, 49.8, 51)})`; ctx.fillRect(0, 0, W, H); }
  });
})();
