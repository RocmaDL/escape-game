/* vid-micro — 20 h 45, Steven filme le discours du PDG au téléphone. Max lui arrache le micro.
 * Caméra à la main, mise au point qui pompe, zooms « punch », sous-titres façon réseau social. */
(function () {
  const { clamp, lerp, seg, ease, noise1, person, crowdHead, talk, blink, activeCue, caption, grain, vignette, handheld, compose, rrect, dot, TAU } = Toon;
  const W = 720, H = 900, D = 42;
  const buf = document.createElement("canvas"); buf.width = W; buf.height = H;

  function kf(t, keys, e = ease.io) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
      if (t < t1) {
        const u = e((t - t0) / (t1 - t0));
        return Array.isArray(v0) ? v0.map((a, k) => lerp(a, v1[k], u)) : lerp(v0, v1, u);
      }
    }
    return keys[keys.length - 1][1];
  }

  // caméra : [t, [cx, cy, zoom]]
  const CAM = [
    [0, [380, 700, 1.0]], [1.2, [330, 640, 1.05]], [2.8, [360, 450, 1.0]], [4, [360, 440, 1.05]],
    [11.5, [370, 410, 1.32]], [13.4, [360, 420, 1.3]], [14.2, [280, 470, 1.05]], [16.4, [300, 440, 1.12]],
    [18.8, [300, 440, 1.14]], [19.1, [285, 400, 1.48]], [21.6, [300, 420, 1.3]], [22.9, [300, 420, 1.28]],
    [23.15, [290, 395, 1.55]], [25.2, [320, 440, 1.18]], [28.3, [330, 450, 1.15]], [28.7, [470, 420, 1.35]],
    [29.9, [470, 430, 1.3]], [30.5, [330, 450, 1.1]], [33.5, [150, 460, 1.05]], [35.5, [300, 460, 1.0]],
    [37.0, [360, 470, 1.0]], [40.5, [360, 640, 1.08]], [42, [380, 820, 1.25]],
  ];

  function camera(t) {
    const [cx, cy, z] = kf(t, CAM);
    let amp = 1;
    if (t > 25.2 && t < 31) amp = 2.1; // Steven rigole
    if (t > 40) amp = 2.6;
    const h = Toon.handheld(t, amp, 11);
    // « punch » : petit rebond de zoom au moment des cris
    let punch = 0;
    for (const p of [18.9, 23.0]) punch += Math.exp(-Math.pow((t - p - 0.12) / 0.09, 2)) * 0.06;
    return { cx: cx + h.x / z, cy: cy + h.y / z, z: z + punch, r: h.r };
  }

  function focusBlur(t) {
    let b = 0.3;
    b += seg(t, 0, 0.3) * (1 - seg(t, 2.2, 3.0)) * (3.5 + 3 * Math.abs(Math.sin(t * 3.1)));
    b += Math.exp(-Math.pow((t - 13.9) / 0.35, 2)) * 5;
    b += Math.exp(-Math.pow((t - 7.5) / 0.25, 2)) * 2.5; // l’autofocus hésite
    b += Math.exp(-Math.pow((t - 28.7) / 0.18, 2)) * 3;
    b += seg(t, 40.2, 42) * 8;
    return b;
  }

  // ———————————————————————————————— décor
  function stage(c, t) {
    // mur du fond
    const g = c.createLinearGradient(0, 0, 0, 640);
    g.addColorStop(0, "#2a0a4a"); g.addColorStop(1, "#6a1fa0");
    c.fillStyle = g; c.fillRect(-400, -300, W + 800, 940);
    // rideaux plissés
    for (let k = -6; k < 14; k++) {
      c.fillStyle = k % 2 ? "rgba(0,0,0,.12)" : "rgba(255,255,255,.04)";
      c.fillRect(k * 70 + Math.sin(t * 0.7 + k) * 3, -300, 35, 900);
    }
    // bandeau
    c.fillStyle = "#ffd60a"; c.fillRect(70, 80, 580, 72);
    c.fillStyle = "#3b0a5a"; c.font = "900 38px Inter, Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("SYNERGIE DISCO NIGHT", 360, 118);
    // boule à facettes
    const bx = 600, by = 210;
    c.strokeStyle = "#aaa"; c.lineWidth = 2; c.beginPath(); c.moveTo(bx, -300); c.lineTo(bx, by - 28); c.stroke();
    dot(c, bx, by, 28, "#d9d9e3");
    for (let i = 0; i < 18; i++) {
      const a = i * 0.9 + t * 1.6;
      const x = bx + Math.cos(a) * 20, y = by + ((i % 5) - 2) * 9;
      if (Math.cos(a) > 0) { c.fillStyle = i % 3 ? "#fff" : "#9be7ff"; c.fillRect(x - 3, y - 3, 6, 6); }
    }
    // reflets de la boule sur le mur
    for (let i = 0; i < 26; i++) {
      const x = ((i * 97 + t * 40 * (1 + (i % 3))) % (W + 400)) - 200;
      const y = 40 + ((i * 53) % 480);
      c.fillStyle = `rgba(255,255,255,${0.15 + 0.15 * Math.sin(t * 4 + i)})`;
      c.fillRect(x, y, 5, 5);
    }
    // plancher de scène
    c.fillStyle = "#3a1458"; c.fillRect(-400, 560, W + 800, 80);
    c.fillStyle = "#1c0a2c"; c.fillRect(-400, 636, W + 800, 14);
    // fond salle (sombre)
    c.fillStyle = "#170a22"; c.fillRect(-400, 650, W + 800, 700);
    // pied de micro abandonné + retours
    c.fillStyle = "#111"; rrect(c, 70, 596, 90, 40, 8); c.fill(); rrect(c, 560, 596, 90, 40, 8); c.fill();
  }

  function spot(c, x, alpha) {
    c.save();
    c.globalCompositeOperation = "lighter";
    const g = c.createLinearGradient(x, -40, x, 620);
    g.addColorStop(0, `rgba(255,200,255,${0.32 * alpha})`); g.addColorStop(1, `rgba(255,170,230,${0.12 * alpha})`);
    c.fillStyle = g;
    c.beginPath(); c.moveTo(x - 50, -40); c.lineTo(x + 50, -40); c.lineTo(x + 200, 620); c.lineTo(x - 200, 620); c.closePath(); c.fill();
    c.fillStyle = `rgba(255,220,255,${0.18 * alpha})`;
    c.beginPath(); c.ellipse(x, 605, 190, 26, 0, 0, TAU); c.fill();
    c.restore();
  }

  // ———————————————————————————————— personnages
  function pdg(c, t) {
    let x = 360;
    x = lerp(x, 410, ease.io(seg(t, 15.2, 16.0)));
    x = lerp(x, 520, ease.io(seg(t, 16.6, 18.2)));
    x = lerp(x, 575, ease.io(seg(t, 28.4, 29.2)));
    x = lerp(x, 420, ease.io(seg(t, 35.5, 37.5)));
    const o = talk(t, "pdg");
    const hasMic = t < 16.25;
    const shocked = t >= 16.2 && t < 35.5;
    const speak = Math.sin(t * 2.2);
    const p = {
      top: "#1d1d26", tie: "#a3262c", hair: "pdg", open: o, blink: blink(t, 2),
      mouth: shocked ? "o" : "smile", eyes: shocked ? "wide" : "dot",
      armR: hasMic ? [2.35 + 0.08 * speak * (o > 0 ? 1 : 0.2), 0.75] : [0.2, 0.1],
      armL: hasMic ? [0.25 + (o > 0.1 ? 0.5 + 0.3 * Math.sin(t * 5) : 0), 0.4] : [0.2, 0.2],
      prop: hasMic ? { hand: "R", kind: "mic", ang: -1.75 } : null,
      headTilt: 0.04 * Math.sin(t * 1.3),
      bob: o > 0.1 ? Math.abs(Math.sin(t * 6)) * 2 : 0,
    };
    if (t >= 16.25 && t < 16.9) { p.armR = [2.0, 0.6]; p.armL = [1.3, 0.8]; }
    if (shocked && t >= 16.9) { p.armL = [0.6, 1.4]; p.armR = [0.6, 1.4]; p.sweat = true; p.lean = -0.04; } // mains devant lui
    if (t >= 28.5 && t < 30) { p.armR = [1.6, 0.0]; p.eyes = "angry"; p.mouth = "flat"; } // « Sécurité ! » en pointant
    if (t >= 35.5) { p.armL = [0.7, 2.0]; p.armR = [0.25, 0.1]; p.eyes = "dot"; p.mouth = "flat"; p.sweat = true; } // réajuste sa cravate
    person(c, x, 604, 0.95, p);
  }

  function maxPos(t) {
    // entrée par la gauche, escalade, puis porté par la sécurité
    let x = lerp(-80, 120, seg(t, 13.4, 14.0));
    x = lerp(x, 250, ease.io(seg(t, 14.6, 15.9)));
    x = lerp(x, 300, ease.io(seg(t, 16.0, 16.4)));
    let y = 604;
    if (t < 14.6) y = lerp(760, 604, ease.out(seg(t, 13.8, 14.6)));
    if (t > 30.1) { x = lerp(300, -260, ease.in(seg(t, 31.0, 35.4)) * 0.4 + seg(t, 31.0, 35.4) * 0.6); y = 604 - 34 * seg(t, 30.1, 30.5); }
    return [x, y];
  }

  function max(c, t) {
    if (t < 13.3) return;
    const [x, y] = maxPos(t);
    const o = talk(t, "max");
    const climbing = t < 14.6;
    const hasMic = t >= 16.3;
    const shout = o > 0.05;
    const walk = t > 14.6 && t < 16.0 ? Math.sin(t * 14) : 0;
    const p = {
      top: "#f4f1ea", apron: true, hair: "max", open: o, blink: blink(t, 5),
      eyes: t > 16 ? "angry" : "dot", mouth: t > 16 ? "flat" : "smile",
      armR: hasMic ? [2.6 + (shout ? 0.15 * Math.sin(t * 9) : 0), 0.35] : [0.3, 0.2],
      armL: hasMic ? [1.45 + (shout ? 0.25 * Math.sin(t * 7) : 0), 0.0] : [0.3, 0.2],
      prop: hasMic ? { hand: "R", kind: "mic", ang: -1.9 } : null,
      legL: [0.08 + walk * 0.35, 0], legR: [0.08 - walk * 0.35, 0],
      bob: shout ? Math.abs(Math.sin(t * 10)) * 4 : 0,
      lean: shout ? 0.05 : 0,
    };
    if (climbing) { p.armL = [2.6, 0.4]; p.armR = [2.4, 0.5]; p.legL = [0.9, -1.2]; p.legR = [0.1 + 0.4 * Math.sin(t * 12), 0.3]; p.eyes = "dot"; p.mouth = "flat"; }
    if (t >= 16.0 && t < 16.3) { p.armR = [1.75, 0.2]; }
    if (t > 24.4 && t < 30.1) { p.eyes = "angry"; p.armL = [0.5, 1.6]; p.mouth = "grin"; } // fier de lui
    if (t > 30.1) { // porté : jambes qui gigotent
      p.legL = [0.5 + 0.5 * Math.sin(t * 13), 0.5]; p.legR = [0.4 - 0.5 * Math.sin(t * 13 + 1), 0.6];
      p.armL = [1.2, 0.3]; p.armR = [2.4, 0.3]; p.lean = -0.08 + 0.05 * Math.sin(t * 6);
    }
    person(c, x, y, 0.95, p);
  }

  function guards(c, t) {
    if (t < 28.7) return;
    for (const k of [0, 1]) {
      let x = lerp(860 + k * 140, 230 + k * 150, ease.out(seg(t, 28.8 + k * 0.2, 30.2)));
      if (t > 30.1) x = maxPos(t)[0] + (k ? 92 : -92);
      const walk = (t > 28.8 && t < 30.2) || t > 31 ? Math.sin(t * 12 + k) : 0;
      person(c, x, 606, 1.02, {
        top: "#101014", hair: "bald", mouth: "flat", eyes: "angry", blink: blink(t, 9 + k),
        armL: k ? [1.25, 0.4] : [0.3, 0.2], armR: k ? [0.3, 0.2] : [1.25, 0.4],
        legL: [0.06 + walk * 0.3, 0], legR: [0.06 - walk * 0.3, 0],
        flip: false,
      });
      // brassard
      c.fillStyle = "#ffd60a"; c.font = "800 13px Inter, Arial"; c.textAlign = "center";
      c.fillText("SÉCURITÉ", x, 604 * 1 - 165);
    }
  }

  function crowd(c, t) {
    const heads = [[40, 0.95, "#2a1838", "#4a3020"], [170, 1.15, "#33203f", "#6a4a2a"], [300, 1.0, "#251433", "#5a4030"], [430, 1.2, "#2e1a3c", "#1a1a1a"], [560, 1.0, "#28163a", "#7a5232"], [690, 1.1, "#301c40", "#c9a24a"], [-80, 1.05, "#2a1838", "#333"]];
    const clapping = seg(t, 10.6, 11) * (1 - seg(t, 13.3, 13.8)) + seg(t, 34.6, 35) * (1 - seg(t, 38.5, 39.5));
    const laughing = seg(t, 25.2, 25.5) * (1 - seg(t, 31, 32)) + seg(t, 34.2, 34.5) * (1 - seg(t, 38, 39));
    heads.forEach(([x, s, col, hair], i) => {
      const bob = Math.sin(t * 2.0 + i) * 4 + laughing * Math.abs(Math.sin(t * 11 + i)) * 10;
      const y = 830 + (i % 2) * 30 + bob;
      if (clapping > 0.1 && i % 2 === 0) {
        const a = Math.sin(t * 16 + i) * 12;
        c.fillStyle = col;
        for (const sg of [-1, 1]) { c.save(); c.translate(x + sg * 30 * s, y - 40); c.rotate(sg * (0.35 - clapping * 0.25)); c.fillRect(-10, -150 * clapping, 20, 150 * clapping); c.restore(); }
        dot(c, x - 14 - a * 0.5, y - 40 - 150 * clapping, 13, "#2a1530"); dot(c, x + 14 + a * 0.5, y - 40 - 150 * clapping, 13, "#2a1530");
      }
      crowdHead(c, x, y, s, col, hair);
      // liseré de lumière de la scène sur les têtes
      c.save(); c.strokeStyle = "rgba(255,150,240,.45)"; c.lineWidth = 3; c.beginPath(); c.arc(x, y - 40 * s, 38 * s, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); c.restore();
    });
    // un téléphone levé (un autre invité filme aussi)
    c.save(); c.translate(610, 700 + Math.sin(t) * 6); c.rotate(-0.12);
    c.fillStyle = "#000"; rrect(c, -26, -50, 52, 96, 8); c.fill();
    c.fillStyle = "#3b1d5a"; rrect(c, -22, -44, 44, 84, 5); c.fill();
    dot(c, 0, -2, 6, t % 1 < 0.5 ? "#ff3b30" : "#5a1010");
    c.restore();
  }

  function scene(c, t, cam) {
    c.save();
    c.translate(W / 2, H / 2);
    c.rotate(cam.r);
    c.scale(cam.z, cam.z);
    c.translate(-cam.cx, -cam.cy);
    stage(c, t);
    const sx = lerp(360, 300, seg(t, 15.8, 16.6));
    spot(c, t > 30.5 ? lerp(300, 420, seg(t, 33, 36)) : sx, 1);
    spot(c, 140 + Math.sin(t * 0.8) * 120, 0.35);
    pdg(c, t);
    guards(c, t);
    max(c, t);
    // parallaxe : le public est plus près de l’objectif
    c.restore();
    c.save();
    c.translate(W / 2, H / 2);
    c.rotate(cam.r * 1.3);
    const zp = 1 + (cam.z - 1) * 0.55;
    c.scale(zp, zp);
    c.translate(-W / 2 - (cam.cx - 360) * 0.6, -H / 2 - (cam.cy - 450) * 0.35);
    crowd(c, t);
    c.restore();
  }

  mountScene("vid-micro", D, (ctx, t) => {
    const cam = camera(t), prev = camera(Math.max(0, t - 1 / 30));
    const motion = [(cam.cx - prev.cx) * cam.z * 1.6, (cam.cy - prev.cy) * cam.z * 1.6];
    const exposure = 1 + 0.07 * noise1(t * 0.7, 4) + 0.12 * Math.exp(-Math.pow((t - 19.0) / 0.2, 2));
    compose(ctx, buf, W, H, (c) => scene(c, t, cam), { blur: focusBlur(t), motion, exposure });
    // capteur de téléphone : grain + vignette légère
    grain(ctx, W, H, t, 0.05, 2, 3);
    vignette(ctx, W, H, 0.45);
    // sous-titres incrustés façon réseau social
    caption(ctx, W, H, activeCue(t), "social", { y: H * 0.79, size: 36 });
    // fondu de fin (téléphone baissé)
    if (t > 41.2) { ctx.fillStyle = `rgba(0,0,0,${seg(t, 41.2, 42) * 0.9})`; ctx.fillRect(0, 0, W, H); }
  });
})();
