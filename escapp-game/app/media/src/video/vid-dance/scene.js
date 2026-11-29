/* vid-dance — 23 h 40, piste de danse. Max et Gaëtan dansent sur un disco ORIGINAL ;
 * à la fin, Max noue sa cravate sur le front de Gaëtan : « RAMBO ! ». Gaëtan : joyeux, inoffensif. */
(function () {
  const { clamp, lerp, seg, ease, noise1, person, crowdHead, talk, blink, activeCue, caption, grain, vignette, handheld, compose, rrect, dot, TAU } = Toon;
  const W = 720, H = 900, D = 18;
  const BPM = (window.META && window.META.bpm) || 120;
  const buf = document.createElement("canvas"); buf.width = W; buf.height = H;
  const beatOf = (t) => (t * BPM) / 60;
  const pulse = (t) => { const b = beatOf(t); return Math.exp(-(b - Math.floor(b)) * 5); };

  function kf(t, keys, e = ease.io) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
      if (t < t1) { const u = e((t - t0) / (t1 - t0)); return v0.map((a, k) => lerp(a, v1[k], u)); }
    }
    return keys[keys.length - 1][1];
  }
  const CAM = [
    [0, [360, 520, 1.0]], [3.8, [350, 500, 1.08]], [4.4, [300, 470, 1.25]], [5.8, [330, 480, 1.18]], [6.3, [460, 470, 1.25]],
    [8.0, [380, 500, 1.05]], [11.8, [380, 490, 1.1]], [12.6, [400, 470, 1.2]], [14.7, [440, 440, 1.3]], [15.05, [470, 390, 1.65]],
    [16.0, [460, 420, 1.45]], [18, [440, 440, 1.3]],
  ];
  function camera(t) {
    const [cx, cy, z] = kf(t, CAM);
    const h = handheld(t, 1.5, 21);
    const zb = pulse(t) * 0.012 + Math.exp(-Math.pow((t - 15.0) / 0.08, 2)) * 0.07;
    return { cx: cx + h.x / z, cy: cy + h.y / z + Math.sin(beatOf(t) * Math.PI) * 2, z: z + zb, r: h.r * 1.4 };
  }

  const BEAMS = ["#ff2d95", "#29d3ff", "#ffd60a", "#8a5cff", "#36f59a"];
  function room(c, t) {
    c.fillStyle = "#13061f"; c.fillRect(-500, -400, W + 1000, 1500);
    // faisceaux qui balaient
    c.save(); c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 5; i++) {
      const a = Math.sin(t * (0.6 + i * 0.13) + i * 1.7) * 0.6;
      const x0 = 60 + i * 150;
      c.save(); c.translate(x0, -60); c.rotate(a);
      const g = c.createLinearGradient(0, 0, 0, 900);
      g.addColorStop(0, BEAMS[i] + "88"); g.addColorStop(1, BEAMS[i] + "00");
      c.fillStyle = g; c.beginPath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.lineTo(110, 900); c.lineTo(-110, 900); c.closePath(); c.fill();
      c.restore();
    }
    c.restore();
    // public au fond (silhouettes qui dansent)
    for (let i = 0; i < 9; i++) {
      const x = -120 + i * 120 + Math.sin(i * 3.3) * 30;
      const y = 560 + Math.sin(beatOf(t) * Math.PI + i) * 6;
      crowdHead(c, x, y, 0.75, i % 2 ? "#2a1440" : "#1f0f33", null);
      if (i % 3 === 0) { c.fillStyle = "#2a1440"; c.save(); c.translate(x + 30, y - 40); c.rotate(-0.5 + Math.sin(beatOf(t) * Math.PI) * 0.4); c.fillRect(-7, -90, 14, 90); c.restore(); }
    }
    // piste lumineuse : dalles qui s’allument au rythme
    const b = Math.floor(beatOf(t));
    for (let r = 0; r < 5; r++) {
      const y0 = 600 + r * r * 9 + r * 34, y1 = 600 + (r + 1) * (r + 1) * 9 + (r + 1) * 34;
      const n = 7;
      for (let k = -3; k < n + 3; k++) {
        const w0 = (W + r * 260) / n;
        const xa = (k * w0) - r * 130, xb = xa + w0;
        const on = Toon.hash(k * 13 + r * 7 + b * 31) > 0.55;
        const col = BEAMS[(k + r + b) % 5];
        c.fillStyle = on ? col : "#24113a";
        c.globalAlpha = on ? 0.55 + 0.35 * pulse(t) : 1;
        c.beginPath(); c.moveTo(xa + 3, y0 + 2); c.lineTo(xb - 3, y0 + 2); c.lineTo(xb - 3 + r * 4, y1 - 2); c.lineTo(xa + 3 - r * 4, y1 - 2); c.closePath(); c.fill();
        c.globalAlpha = 1;
      }
    }
    // boule à facettes
    const bx = 360, by = 70;
    c.strokeStyle = "#888"; c.lineWidth = 2; c.beginPath(); c.moveTo(bx, -400); c.lineTo(bx, by - 40); c.stroke();
    dot(c, bx, by, 40, "#cfd0dc");
    for (let row = -3; row <= 3; row++) for (let col = 0; col < 12; col++) {
      const a = col / 12 * TAU + t * 1.4;
      if (Math.cos(a) < 0) continue;
      const rr = Math.sqrt(1 - (row / 3.6) ** 2) * 36;
      const x = bx + Math.sin(a) * rr, y = by + row * 10;
      c.fillStyle = Toon.hash(col * 7 + row + Math.floor(t * 6)) > 0.8 ? "#fff" : (col + row) % 2 ? "#e9e9f2" : "#9aa0b8";
      c.fillRect(x - 3.5, y - 3.5, 7, 7);
    }
    // éclats
    for (let i = 0; i < 24; i++) {
      const x = (i * 173 + t * 70 * (1 + (i % 4))) % (W + 600) - 300;
      const y = (i * 97) % 600;
      const s = 2 + 3 * Math.max(0, Math.sin(t * 5 + i));
      c.fillStyle = "rgba(255,255,255,.7)"; c.fillRect(x - s / 2, y - s / 2, s, s);
    }
  }

  // ———————————————————————————————— chorégraphie
  function dancePose(t, phase, style) {
    const b = beatOf(t) + phase;
    const s1 = Math.sin(b * Math.PI); // un aller-retour par temps
    const on = Math.floor(b) % 2 === 0;
    if (style === "point") { // pose disco : bras tendu en diagonale, alterné
      return { armR: on ? [2.6, 0] : [0.6, 0], armL: on ? [0.4, 0.6] : [2.3, 0.4], legL: [0.12 + 0.12 * s1, -0.1], legR: [0.12 - 0.12 * s1, 0.1], bob: Math.abs(s1) * 8, lean: s1 * 0.06 };
    }
    if (style === "fan") { // le ventilateur : bras qui tournent
      const a = t * 9;
      return { armR: [1.6 + Math.sin(a) * 1.1, 0.3], armL: [1.6 + Math.sin(a + Math.PI) * 1.1, 0.3], legL: [0.1, 0], legR: [0.1, 0], bob: Math.abs(s1) * 5, lean: Math.sin(a) * 0.05 };
    }
    if (style === "robot") {
      const step = Math.floor(b) % 4;
      const poses = [[[1.57, -1.57], [0.2, 0]], [[0.2, 0], [1.57, 1.57]], [[1.57, 1.57], [1.57, -1.57]], [[2.8, 0], [2.8, 0]]];
      const [ar, al] = poses[step];
      return { armR: ar, armL: al, legL: [0.15, 0], legR: [0.15, 0], bob: on ? 4 : 0, lean: 0, headTilt: [0.15, -0.15, 0.1, 0][step] };
    }
    if (style === "shy") {
      return { armR: [0.45, 1.6 + 0.3 * s1], armL: [0.45, 1.6 - 0.3 * s1], legL: [0.06, 0], legR: [0.06, 0], bob: Math.abs(s1) * 3, lean: s1 * 0.03 };
    }
    if (style === "flex") return { armR: [1.55, 1.9], armL: [1.55, 1.9], legL: [0.25, 0], legR: [0.25, 0], bob: 0, lean: 0 };
    if (style === "salute") return { armR: [2.2, 2.3], armL: [0.2, 0.1], legL: [0.06, 0], legR: [0.06, 0], bob: 0, lean: 0 };
    return {};
  }

  function maxGuy(c, t) {
    let x = 250;
    x = lerp(x, 390, ease.io(seg(t, 12.3, 13.3)));
    x = lerp(x, 300, ease.io(seg(t, 15.0, 15.6)));
    const o = talk(t, "max");
    let style = t < 12 ? (t > 8 ? "robot" : "point") : null;
    let p = Object.assign({ top: "#f4f1ea", tie: t < 12.6 ? "#b3262c" : null, hair: "max", eyes: "happy", mouth: "grin", open: o, blink: blink(t, 4) }, style ? dancePose(t, 0, style) : {});
    if (t >= 4.2 && t < 5.6) { p.armR = [1.5, -0.1]; p.eyes = "dot"; } // pointe Gaëtan
    if (t >= 6 && t < 8) { p.eyes = "happy"; p.mouth = "grin"; p.armL = [0.6, 2.0]; } // se tient le ventre de rire
    if (t >= 12 && t < 12.6) { p.armR = [0.6, 2.4]; p.armL = [0.5, 2.3]; p.eyes = "dot"; } // dénoue sa cravate
    if (t >= 12.6 && t < 14.8) { // noue la cravate sur la tête de Gaëtan
      const k = Math.sin(t * 10);
      p.armR = [2.55 + 0.1 * k, 0.5]; p.armL = [1.2, 0.9]; p.eyes = "dot"; p.mouth = "smile";
    }
    if (t >= 14.8) Object.assign(p, { armR: [2.9, 0], armL: [2.9, 0], eyes: "happy", mouth: "grin", bob: Math.abs(Math.sin(t * 8)) * 6 });
    person(c, x, 690, 1.0, p);
  }

  function gaetan(c, t) {
    const x = 480 + Math.sin(beatOf(t) * Math.PI * 0.5) * 6;
    const o = talk(t, "gaetan");
    let style = t < 4.2 ? "shy" : t < 6 ? "shy" : t < 8 ? "fan" : t < 12 ? "robot" : null;
    let p = Object.assign({ top: "#7c9a72", hair: "gaetan", eyes: t < 4.2 ? "dot" : "happy", mouth: t < 4.2 ? "smile" : "grin", open: o, blink: blink(t, 8), blush: t > 6 }, style ? dancePose(t, 0.5, style) : {});
    const knotted = t >= 14.3;
    if (t >= 12 && t < 14.8) { p.armR = [0.3, 0.2]; p.armL = [0.3, 0.2]; p.eyes = "happy"; p.mouth = "smile"; p.headTilt = -0.08; }
    if (knotted) { p.bandana = "#b3262c"; p.bandanaFlap = Math.sin(t * 7) * 5; }
    if (t >= 14.8 && t < 16.0) Object.assign(p, dancePose(t, 0, "flex"), { eyes: "happy", mouth: "grin" });
    if (t >= 16.0) Object.assign(p, dancePose(t, 0, "salute"), { eyes: "happy", mouth: "grin" });
    person(c, x, 700, 1.04, p);
  }

  function scene(c, t, cam) {
    c.save();
    c.translate(W / 2, H / 2); c.rotate(cam.r); c.scale(cam.z, cam.z); c.translate(-cam.cx, -cam.cy);
    room(c, t);
    gaetan(c, t);
    maxGuy(c, t);
    // flash « RAMBO »
    c.restore();
  }

  mountScene("vid-dance", D, (ctx, t) => {
    const cam = camera(t), prev = camera(Math.max(0, t - 1 / 30));
    const motion = [(cam.cx - prev.cx) * cam.z * 1.5, (cam.cy - prev.cy) * cam.z * 1.5];
    const strobe = 1 + 0.18 * pulse(t);
    compose(ctx, buf, W, H, (c) => scene(c, t, cam), { blur: 0.4 + Math.exp(-Math.pow((t - 15.0) / 0.12, 2)) * 2.5, motion, exposure: strobe });
    // stroboscope blanc sur le « RAMBO ! »
    const fl = Math.exp(-Math.pow((t - 14.95) / 0.06, 2));
    if (fl > 0.01) { ctx.fillStyle = `rgba(255,255,255,${fl * 0.7})`; ctx.fillRect(0, 0, W, H); }
    grain(ctx, W, H, t, 0.06, 2, 5);
    vignette(ctx, W, H, 0.5);
    caption(ctx, W, H, activeCue(t), "social", { y: H * 0.83, size: 34 });
  });
})();
