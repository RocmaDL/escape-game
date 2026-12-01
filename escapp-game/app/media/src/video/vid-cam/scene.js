/* vid-cam — caméra de sonnette de Gérard (n° 14), qui filme l’allée d’en face.
 * N&B infrarouge, fish-eye, 10 images/s, bruit, horodatage, coupures « signal corrompu ».
 * Le SUV (« @labestia » sur la vitre arrière) dévale l’allée tout seul ; personne au volant.
 * 01:36 : la femme en robe de chambre ouvre le coffre, prend la batte… BONK. */
(function () {
  const { clamp, lerp, seg, ease, person, talk, blink, activeCue, caption, rrect, dot, TAU, mulberry32, hash } = Toon;
  const W = 720, H = 900, D = 72;
  const buf = document.createElement("canvas"); buf.width = W; buf.height = H;
  const LW = 400, LH = 500;
  const low = document.createElement("canvas"); low.width = LW; low.height = LH;
  const lctx = low.getContext("2d");
  const out = lctx.createImageData(LW, LH);

  // ———————————————————————————————— horodatage par segment
  const SEGS = [
    { a: 0, b: 24, base: 1 * 3600 + 29 * 60 + 51 },
    { a: 29, b: 37, base: 1 * 3600 + 35 * 60 + 38 },
    { a: 37.5, b: 47, base: 1 * 3600 + 36 * 60 + 5.5 },
    { a: 47.5, b: 69, base: 1 * 3600 + 36 * 60 + 27 },
  ];
  const GLITCH = [[24, 29, "▒▒ SIGNAL CORROMPU ▒▒"], [37, 37.5, ""], [47, 47.5, ""], [69, 72.01, "▒▒ FIN DU FICHIER RÉCUPÉRÉ ▒▒"]];
  const segAt = (t) => SEGS.find((s) => t >= s.a && t < s.b);
  const glitchAt = (t) => GLITCH.find(([a, b]) => t >= a && t < b);
  const fmt = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.floor(s % 60); return [h, m, x].map((v) => String(v).padStart(2, "0")).join(":"); };

  // ———————————————————————————————— décor : l’allée du n° 15 vue d’en face
  function setting(c, t) {
    c.fillStyle = "#0b0d12"; c.fillRect(0, 0, W, H);
    // arbres / haies au fond
    c.fillStyle = "#1a2019";
    for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(i * 95 - 20, 300 + (i % 3) * 12, 70, 0, TAU); c.fill(); }
    // maison du n° 15
    c.fillStyle = "#3b3a3f"; c.fillRect(360, 150, 300, 190);
    c.fillStyle = "#2a292e"; c.beginPath(); c.moveTo(340, 155); c.lineTo(510, 70); c.lineTo(680, 155); c.closePath(); c.fill();
    const doorOpen = seg(t, 43.4, 43.9) * (1 - seg(t, 66, 67));
    c.fillStyle = "#1a1a1d"; c.fillRect(480, 240, 56, 100);
    c.fillStyle = `rgba(255,236,180,${0.15 + 0.85 * doorOpen})`; c.fillRect(480, 240, 56 * doorOpen, 100);
    c.fillStyle = "#c8c0a0"; c.fillRect(390, 190, 60, 40); c.fillRect(580, 190, 60, 40); // fenêtres allumées
    c.fillStyle = "#111"; c.fillRect(418, 190, 4, 40); c.fillRect(608, 190, 4, 40);
    // applique
    const g = c.createRadialGradient(552, 232, 2, 552, 232, 90);
    g.addColorStop(0, "rgba(255,240,200,.75)"); g.addColorStop(1, "rgba(255,240,200,0)");
    c.fillStyle = g; c.fillRect(440, 140, 230, 200);
    // pelouse
    c.fillStyle = "#1c241c"; c.fillRect(0, 340, W, 430);
    // allée en pente (vers nous)
    c.fillStyle = "#4a4a4c";
    c.beginPath(); c.moveTo(470, 340); c.lineTo(560, 340); c.lineTo(690, 770); c.lineTo(250, 770); c.closePath(); c.fill();
    c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 2;
    for (let k = 1; k < 8; k++) { const y = 340 + k * k * 7; const u = (y - 340) / 430; c.beginPath(); c.moveTo(lerp(470, 250, u), y); c.lineTo(lerp(560, 690, u), y); c.stroke(); }
    // portail défoncé
    c.fillStyle = "#6c6c70";
    c.save(); c.translate(250, 690); c.rotate(-0.55); c.fillRect(-10, -8, 130, 10); for (let k = 0; k < 7; k++) c.fillRect(k * 18, -60, 5, 60); c.restore();
    c.save(); c.translate(700, 700); c.rotate(0.3); c.fillRect(-120, -8, 120, 10); for (let k = 0; k < 6; k++) c.fillRect(-k * 18 - 10, -55, 5, 55); c.restore();
    c.fillStyle = "#58585c"; c.fillRect(235, 610, 18, 100); c.fillRect(690, 610, 18, 100); // piliers
    // nain de jardin décapité (la tête est par terre, à côté)
    c.fillStyle = "#7a7a7a"; rrect(c, 180, 600, 26, 34, 6); c.fill();
    c.fillStyle = "#9a9a9a"; dot(c, 216, 636, 9, "#9a9a9a"); c.beginPath(); c.moveTo(208, 632); c.lineTo(230, 640); c.lineTo(214, 622); c.fill();
    // hortensias (gauche)
    for (let k = 0; k < 9; k++) dot(c, 80 + k * 32 + (k % 2) * 8, 560 + (k % 3) * 20, 38, k % 2 ? "#5d5f68" : "#6c6e78");
    // trottoir + rue
    c.fillStyle = "#5a5a5e"; c.fillRect(0, 770, W, 30);
    c.fillStyle = "#26272b"; c.fillRect(0, 800, W, 100);
    c.fillStyle = "#555"; for (let k = 0; k < 6; k++) c.fillRect(k * 150 + 20, 860, 70, 6);
    // lampadaire
    c.fillStyle = "#333"; c.fillRect(40, 380, 8, 400);
    const lg = c.createRadialGradient(44, 385, 4, 44, 385, 160);
    lg.addColorStop(0, "rgba(255,255,230,.6)"); lg.addColorStop(1, "rgba(255,255,230,0)");
    c.fillStyle = lg; c.fillRect(-120, 220, 330, 330);
    // boîte aux lettres « 15 »
    c.fillStyle = "#777"; c.fillRect(640, 600, 40, 30); c.fillStyle = "#111"; c.font = "bold 20px Arial"; c.textAlign = "center"; c.fillText("15", 660, 622);
  }

  // ———————————————————————————————— le SUV, vu de l’arrière
  function suv(c, x, y, s, rot, o) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
    // portière conducteur ouverte (côté gauche), plafonnier allumé
    if (o.door) {
      c.fillStyle = "#cfc7a0"; c.beginPath(); c.moveTo(-110, -150); c.lineTo(-160, -160); c.lineTo(-165, -40); c.lineTo(-110, -38); c.closePath(); c.fill();
      c.fillStyle = "rgba(255,250,220,.35)"; c.beginPath(); c.arc(-100, -120, 60, 0, TAU); c.fill();
    }
    // carrosserie (jaune à bandes violettes → gris clair / gris sombre en N&B)
    c.fillStyle = "#e6c629"; rrect(c, -110, -175, 220, 150, 18); c.fill();
    c.fillStyle = "#6a2a9a"; c.fillRect(-110, -78, 220, 10); c.fillRect(-110, -62, 220, 6);
    // hayon (coffre) qui se soulève
    const hp = o.hatch || 0;
    if (hp > 0) {
      c.fillStyle = "#111"; c.fillRect(-92, -165, 184, 110); // coffre ouvert, sombre
      c.fillStyle = "#3a3a3a"; c.fillRect(-80, -80, 160, 20);
      if (!o.batTaken) { c.save(); c.translate(-60, -95); c.rotate(-0.1); c.fillStyle = "#d8d8dc"; c.fillRect(0, -6, 120, 12); dot(c, 120, 0, 9, "#d8d8dc"); c.restore(); }
    }
    c.save();
    c.translate(0, -175);
    c.scale(1, Math.cos(hp * 1.35));
    c.translate(0, hp * -40);
    // vitre arrière + autocollant
    c.fillStyle = "#e6c629"; rrect(c, -100, 0, 200, 112, 14); c.fill();
    c.fillStyle = "#1c1e24"; rrect(c, -86, 10, 172, 62, 8); c.fill();
    c.fillStyle = "#f4f4f4"; c.font = "900 30px Inter, Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("@labestia", 0, 43);
    c.restore();
    // feux, plaque boueuse illisible, pare-chocs
    c.fillStyle = o.lights ? "#ff4a4a" : "#7a1d1d"; c.fillRect(-108, -140, 14, 40); c.fillRect(94, -140, 14, 40);
    c.fillStyle = "#cfcfcf"; c.fillRect(-40, -52, 80, 20);
    c.fillStyle = "rgba(60,45,30,.85)"; c.beginPath(); c.ellipse(-8, -42, 36, 10, 0.2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(22, -46, 22, 8, -0.3, 0, TAU); c.fill();
    c.fillStyle = "#222"; c.fillRect(-114, -30, 228, 14);
    // roues
    c.fillStyle = "#0c0c0c"; c.fillRect(-104, -18, 40, 22); c.fillRect(64, -18, 40, 22);
    c.restore();
  }

  function suvState(t) {
    // haut de l’allée → dévale (13–23,6 s) → finit dans les hortensias
    const u = ease.in(seg(t, 13.0, 23.6));
    const x = lerp(510, 230, u * u) + (u > 0 ? Math.sin(u * 9) * 4 : 0);
    const y = lerp(420, 650, u);
    const s = lerp(0.62, 1.15, u);
    const rot = lerp(0, -0.12, u) + (t > 23.6 && t < 24 ? Math.sin(t * 80) * 0.02 : 0);
    return { x, y, s, rot };
  }

  const persp = (y) => lerp(0.35, 0.78, (y - 330) / 430);

  function figures(c, t) {
    const st = suvState(t);
    const hatch = ease.out(seg(t, 50.0, 51.0));
    const batTaken = t > 52.0;
    // Max (silhouette sombre) : arrive à 33,8 s, monte l’allée, s’accroupit à droite du SUV
    let max = null;
    if (t >= 33.8) {
      let mx = lerp(700, 430, ease.io(seg(t, 33.8, 36.4)));
      let my = lerp(880, 662, ease.io(seg(t, 33.8, 36.4)));
      const crouch = seg(t, 36.4, 36.9) * (1 - seg(t, 56.6, 57.4));
      const walking = t < 36.4 ? Math.sin(t * 9) : 0;
      const fall = ease.in(seg(t, 61.55, 62.3));
      max = {
        x: mx, y: my, s: persp(my),
        p: {
          top: "#2b2b2b", pants: "#1c1c1c", hair: "max", eyes: t > 61.55 ? "closed" : "dot", mouth: t > 57 ? "o" : "flat", blink: blink(t, 3),
          legL: [0.1 + walking * 0.35 + crouch * 1.3, -crouch * 2.4], legR: [0.1 - walking * 0.35 + crouch * 1.2, -crouch * 2.3],
          armL: [0.3 + crouch * 0.6, 0.3], armR: [0.3 + crouch * 0.8, 0.4],
          lean: crouch * 0.25 + fall * 1.45, bob: -crouch * 70,
          flip: t > 57.4 && t < 61.6,
        },
      };
      if (t > 57.4 && t < 61.55) { max.p.armL = [1.2, 0.8]; max.p.armR = [1.3, 0.7]; } // « attendez, je peux expliquer »
    }
    // Marie-Christine : robe de chambre, bigoudis
    let mc = null;
    if (t >= 44.0 && t < 47) {
      const u = seg(t, 44.0, 46.6);
      const my = lerp(345, 470, u), mx = lerp(508, 460, u);
      const walking = Math.sin(t * 7);
      mc = { x: mx, y: my, s: persp(my), p: { robe: true, top: "#c9c3dc", hair: "mc", eyes: t > 45.6 ? "angry" : "wide", mouth: "o", open: talk(t, "mc"), legL: [0.08 + walking * 0.25, 0], legR: [0.08 - walking * 0.25, 0], armR: t > 45.9 ? [1.6, 0] : [0.3, 0.3], armL: [0.3, 0.3] } };
    } else if (t >= 47.5) {
      // D2 : au coffre, prend la batte, s’approche, frappe
      let mx = lerp(250, 300, seg(t, 47.5, 49.8)), my = lerp(700, 700, 0);
      if (t > 56) { mx = lerp(300, 350, ease.io(seg(t, 56, 60.6))); my = lerp(700, 690, seg(t, 56, 60.6)); }
      const wind = seg(t, 60.6, 61.35), swing = ease.in(seg(t, 61.35, 61.55));
      const walking = (t > 47.5 && t < 49.8) || (t > 56 && t < 60.6) ? Math.sin(t * 7) : 0;
      const holding = batTaken;
      const p = { robe: true, top: "#c9c3dc", hair: "mc", eyes: "angry", mouth: "flat", open: talk(t, "mc"), blink: blink(t, 6),
        legL: [0.08 + walking * 0.25, 0], legR: [0.08 - walking * 0.25, 0],
        armR: [0.3, 0.3], armL: [0.3, 0.3], flip: false };
      if (t > 49.8 && t < 52.2) { p.armR = [2.4, 0.4]; p.armL = [2.3, 0.5]; } // ouvre le hayon, attrape la batte
      if (holding) {
        p.prop = { hand: "R", kind: "bat", ang: -1.2 }; p.armR = [1.0, 1.2]; p.armL = [1.0, 1.1];
        if (t > 53.4 && t < 56.2) { p.prop.ang = -2.4; p.armR = [2.3, 0.6]; } // la batte sur l’épaule
        if (wind > 0) { p.armR = [lerp(1.0, 2.9, wind), 0.4]; p.prop.ang = lerp(-1.2, -2.9, wind); p.lean = -0.1 * wind; }
        if (swing > 0) { p.armR = [lerp(2.9, 1.3, swing), 0.1]; p.prop.ang = lerp(-2.9, 0.2, swing); p.lean = 0.12 * swing; }
        if (t > 61.55 && t < 64) { p.armR = [1.3, 0.1]; p.prop.ang = 0.2; p.lean = 0.1; }
        if (t >= 64) { p.prop.ang = -2.4; p.armR = [2.3, 0.6]; p.armL = [2.6, 2.4]; p.prop2 = true; p.mouth = "smile"; }
      }
      mc = { x: mx, y: my, s: persp(my), p };
    }
    // ordre de profondeur
    const items = [];
    items.push({ y: st.y, draw: () => suv(c, st.x, st.y, st.s, st.rot, { door: true, hatch, batTaken, lights: t > 13.0 && t < 13.6 }) });
    if (max) items.push({ y: max.y, draw: () => { c.save(); c.filter = "brightness(0.42) contrast(0.9)"; person(c, max.x, max.y, max.s, max.p); c.restore(); } }); // contre-jour : une silhouette
    if (mc) items.push({ y: mc.y + 1, draw: () => {
      person(c, mc.x, mc.y, mc.s, mc.p);
      if (mc.p.prop2) { c.fillStyle = "#ddd"; c.fillRect(mc.x - 24 * mc.s, mc.y - 270 * mc.s, 10 * mc.s, 22 * mc.s); } // téléphone à l’oreille
    } });
    items.sort((a, b) => a.y - b.y).forEach((i) => i.draw());
  }

  function headlights(c, t) {
    if (t < 29 || t > 34) return;
    const u = seg(t, 29.2, 33.0);
    const x = lerp(900, 520, ease.out(u));
    const a = 0.8 * (1 - seg(t, 32.8, 33.3));
    const g = c.createRadialGradient(x, 820, 10, x, 820, 420);
    g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g; c.fillRect(0, 380, W, 520);
  }

  // ———————————————————————————————— rendu « caméra de surveillance »
  function camRender(ctx, tq, t) {
    const b = buf.getContext("2d", { willReadFrequently: true });
    b.setTransform(1, 0, 0, 1, 0, 0);
    setting(b, tq);
    figures(b, tq);
    headlights(b, tq);
    const src = b.getImageData(0, 0, W, H).data;
    const d = out.data;
    const rnd = mulberry32(Math.floor(t * 24) * 131 + 7);
    const k = 0.22;
    const gain = 1.25 + 0.15 * Math.sin(tq * 0.5);
    for (let y = 0; y < LH; y++) {
      const v = (y / (LH - 1)) * 2 - 1;
      const rowJit = rnd() < 0.004 ? (rnd() - 0.5) * 30 : 0;
      for (let x = 0; x < LW; x++) {
        const u = (x / (LW - 1)) * 2 - 1;
        const f = (1 + k * (u * u + v * v)) / (1 + k * 2) * 1.12;
        const sx = clamp(Math.round(((u * f + 1) / 2) * (W - 1) + rowJit), 0, W - 1);
        const sy = clamp(Math.round(((v * f + 1) / 2) * (H - 1)), 0, H - 1);
        const i = (sy * W + sx) * 4;
        let L = (src[i] * 0.3 + src[i + 1] * 0.59 + src[i + 2] * 0.11) * gain;
        L += (rnd() - 0.5) * 46;
        L = clamp(L, 6, 250);
        const o = (y * LW + x) * 4;
        d[o] = L; d[o + 1] = L; d[o + 2] = L * 1.02; d[o + 3] = 255;
      }
    }
    lctx.putImageData(out, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(low, 0, 0, W, H);
    // lignes de balayage + vignette ronde
    ctx.fillStyle = "rgba(0,0,0,.18)";
    for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
    const vg = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 560);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.85)");
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  function glitch(ctx, t, label) {
    const r = mulberry32(Math.floor(t * 24) * 977 + 3);
    ctx.fillStyle = "#0a0a0a"; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) {
      const y = r() * H, h = 4 + r() * 40;
      const g = Math.floor(30 + r() * 200);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.globalAlpha = 0.25 + r() * 0.6;
      ctx.fillRect(r() * -100, y, W * (0.4 + r() * 0.8), h);
    }
    ctx.globalAlpha = 1;
    // blocs de macroblocs
    for (let i = 0; i < 60; i++) { const g = Math.floor(r() * 255); ctx.fillStyle = `rgb(${g},${g},${g})`; ctx.fillRect(Math.floor(r() * 45) * 16, Math.floor(r() * 56) * 16, 16, 16); }
    if (label) {
      ctx.fillStyle = "rgba(0,0,0,.75)"; ctx.fillRect(60, H / 2 - 40, W - 120, 80);
      ctx.fillStyle = r() > 0.15 ? "#fff" : "#888"; ctx.font = 'bold 30px "IBM Plex Mono", "Space Mono", monospace'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(label, W / 2 + (r() - 0.5) * 6, H / 2);
    }
  }

  function osd(ctx, t, s) {
    ctx.save();
    ctx.font = 'bold 22px "IBM Plex Mono", "Space Mono", monospace';
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(18, 18, 250, 34);
    ctx.fillStyle = "#fff"; ctx.textAlign = "left";
    if (Math.floor(t * 2) % 2 === 0) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(34, 35, 7, 0, TAU); ctx.fill(); }
    ctx.fillText("REC  DINGDONG", 48, 24);
    const now = s.base + (t - s.a);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(W - 268, H - 56, 250, 36);
    ctx.fillStyle = "#fff"; ctx.fillText(fmt(now), W - 30, H - 50);
    ctx.font = 'bold 16px "IBM Plex Mono", monospace'; ctx.textAlign = "left";
    ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.fillText("IR  NUIT   1/10 s", 22, H - 46);
    // « MOUVEMENT DÉTECTÉ » au début de chaque segment
    if (t - s.a < 2.2 && Math.floor(t * 3) % 2 === 0) {
      ctx.font = 'bold 20px "IBM Plex Mono", monospace'; ctx.textAlign = "right"; ctx.fillStyle = "#fff";
      ctx.fillText("▶ MOUVEMENT DÉTECTÉ", W - 24, 26);
    }
    ctx.restore();
  }

  mountScene("vid-cam", D, (ctx, t) => {
    const gl = glitchAt(t);
    if (gl) { glitch(ctx, t, gl[2]); return; }
    const s = segAt(t) || SEGS[0];
    const tq = Math.floor(t * 10) / 10; // la caméra n’enregistre que 10 images/s
    camRender(ctx, tq, t);
    osd(ctx, tq, s);
    caption(ctx, W, H, activeCue(t), "cam", { y: H * 0.8, size: 24 });
  });
})();
