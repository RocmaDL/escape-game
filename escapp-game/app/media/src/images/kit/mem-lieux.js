// kit/mem-lieux.js : lieux récurrents de la pellicule (dépend de kit/mem.js).
// OFFICE : le bureau de Max, open space du 4e étage de la Tour Synergie (néons, cloisons, fenêtres grises).
(function () {
  const M = window.M, PH = window.PH;
  const O = (window.OFFICE = {});
  const PXM = 2800; // pixels de texture par mètre sur le bureau

  // Bureau : plateau de 1 m × 0,85 m (x −0,5..0,5 ; z −0,3..0,55), objets à plat peints dans la texture.
  O.desk = ({ seed = 3, c1 = [192, 191, 186], c2 = [206, 205, 200] } = {}) => {
    const tex = M.T.noise({ w: 2800, h: 2380, c1, c2, scale: 0.006, oct: 5, seed, contrast: 0.5, fine: 0.3 });
    const ctx = M.cx(tex);
    // grain du stratifié : mouchetis fin
    const r0 = PH.rng(seed + 41);
    for (let i = 0; i < 90000; i++) { const v = r0(); ctx.fillStyle = v > 0.5 ? `rgba(255,255,255,${0.05 + r0() * 0.06})` : `rgba(60,55,50,${0.05 + r0() * 0.07})`; ctx.fillRect(r0() * 2800, r0() * 2380, 2, 2); }
    // micro-rayures et poussière
    const r = PH.rng(seed + 40);
    ctx.save(); ctx.lineWidth = 1;
    for (let i = 0; i < 260; i++) { const x = r() * 2800, y = r() * 2380, a = r() * 6.28, l = 10 + r() * 80; ctx.strokeStyle = `rgba(255,255,255,${0.05 + r() * 0.08})`; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); }
    for (let i = 0; i < 400; i++) { ctx.fillStyle = `rgba(90,80,70,${0.1 + r() * 0.25})`; ctx.fillRect(r() * 2800, r() * 2380, 1 + r() * 2, 1 + r() * 2); }
    ctx.restore();
    const T = (x, z) => [(x + 0.5) * PXM, (z + 0.3) * PXM];
    return { tex, ctx, T, s: PXM / 1000 }; // s : pixels par millimètre
  };
  const shadowRect = (d, w, h, blur = 8, a = 0.22) => { d.save(); d.filter = `blur(${blur}px)`; d.fillStyle = `rgba(0,0,0,${a})`; d.fillRect(-w / 2 + 4, -h / 2 + 6, w, h); d.restore(); };

  // Badge Synergex (85 × 54 mm), posé à plat.
  O.badge = (d, x, y, rot = 0, name = "Maxime DUROC") => {
    const s = PXM / 1000; d.save(); d.translate(x, y); d.rotate(rot); d.scale(s, s);
    shadowRect(d, 86, 55, 3, 0.25);
    d.fillStyle = "#f7f8f8"; d.beginPath(); d.roundRect(-42.5, -27, 85, 54, 3.5); d.fill();
    d.fillStyle = "#0a5fd8"; d.beginPath(); d.roundRect(-42.5, -27, 85, 14, [3.5, 3.5, 0, 0]); d.fill();
    d.fillStyle = "#ffffff"; d.beginPath(); d.arc(-36, -20, 3.2, 0, 7); d.fill();
    M.text(d, "SYNERGEX", -31, -17, { size: 7, weight: 800, color: [255, 255, 255], ls: 0.6 });
    M.text(d, "Au-delà du possible", 38, -17, { size: 3.6, color: [210, 225, 255], align: "right" });
    d.fillStyle = "#cfc3b6"; d.fillRect(-38, -9, 21, 27); d.fillStyle = "#5e4434"; d.beginPath(); d.ellipse(-27.5, -1, 6, 7.5, 0, 0, 7); d.fill();
    d.fillStyle = "#eef0f2"; d.beginPath(); d.ellipse(-27.5, 15, 9, 6, 0, Math.PI, 0); d.fill();
    M.text(d, name, -13, -1, { size: 6.2, weight: 700, color: [30, 30, 40] });
    M.text(d, "Chargé de synergie transverse junior", -13, 6, { size: 3.6, color: [90, 90, 100] });
    for (let i = 0; i < 24; i++) { d.fillStyle = "#222"; d.fillRect(-13 + i * 1.9, 12, (i * 7) % 3 ? 0.8 : 1.4, 9); }
    d.fillStyle = "#9a9a9e"; d.beginPath(); d.roundRect(-5, -32, 10, 6, 2); d.fill();
    d.restore();
  };
  // Cordon (lanyard) : polyligne lissée.
  O.lanyard = (d, pts, color = "#1d3f8f") => {
    d.save(); d.lineCap = "round"; d.lineJoin = "round";
    const path = () => { d.beginPath(); d.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) { const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; d.quadraticCurveTo(...pts[i], ...m); } d.lineTo(...pts[pts.length - 1]); };
    d.filter = "blur(5px)"; d.strokeStyle = "rgba(0,0,0,.3)"; d.lineWidth = 46; d.translate(6, 10); path(); d.stroke(); d.setTransform(1, 0, 0, 1, 0, 0); d.filter = "none";
    d.strokeStyle = color; d.lineWidth = 42; path(); d.stroke();
    d.strokeStyle = "rgba(255,255,255,.22)"; d.lineWidth = 5; path(); d.stroke();
    d.setLineDash([3, 9]); d.strokeStyle = "rgba(255,255,255,.35)"; d.lineWidth = 2; path(); d.stroke(); d.setLineDash([]);
    d.restore();
  };
  // Bloc de post-it jaune avec écriture.
  O.postit = (d, x, y, rot, lines = [], seed = 12) => {
    const s = PXM / 1000; d.save(); d.translate(x, y); d.rotate(rot); d.scale(s, s);
    shadowRect(d, 76, 76, 3, 0.2);
    d.fillStyle = "#f2e15c"; d.fillRect(-38, -38, 76, 76); d.fillStyle = "rgba(0,0,0,.07)"; d.fillRect(-38, -38, 76, 9);
    lines.forEach((l, i) => M.hand(d, l, -32, -14 + i * 18, 11, { color: [30, 40, 120], width: 0.1, seed: seed + i }));
    d.restore();
  };
  // Stylo bille.
  O.pen = (d, x, y, rot) => {
    const s = PXM / 1000; d.save(); d.translate(x, y); d.rotate(rot); d.scale(s, s);
    d.save(); d.filter = "blur(2px)"; d.fillStyle = "rgba(0,0,0,.3)"; d.fillRect(-70, 2, 140, 6); d.restore();
    const g = d.createLinearGradient(0, -4, 0, 4); g.addColorStop(0, "#3b4d9a"); g.addColorStop(0.4, "#22307a"); g.addColorStop(1, "#0f1640");
    d.fillStyle = g; d.beginPath(); d.roundRect(-70, -4, 128, 8, 4); d.fill();
    d.fillStyle = "#d8d8dc"; d.beginPath(); d.moveTo(58, -3.5); d.lineTo(74, 0); d.lineTo(58, 3.5); d.fill();
    d.fillStyle = "rgba(255,255,255,.4)"; d.fillRect(-66, -3, 118, 1.3);
    d.restore();
  };
  // Pile de feuilles A4 imprimées.
  O.papers = (d, x, y, rot) => {
    const s = PXM / 1000; d.save(); d.translate(x, y); d.rotate(rot); d.scale(s, s);
    shadowRect(d, 212, 299, 4, 0.18);
    for (let i = 0; i < 4; i++) { d.fillStyle = i % 2 ? "#f1f1ee" : "#fafaf7"; d.fillRect(-105 + i * 1.2, -148.5 - i * 0.8, 210, 297); }
    d.fillStyle = "rgba(10,95,216,.75)"; d.fillRect(-85, -128, 70, 7);
    for (let r = 0; r < 30; r++) { d.fillStyle = "rgba(50,50,60,.4)"; d.fillRect(-85, -110 + r * 8, 110 + ((r * 37) % 60), 2); }
    d.restore();
  };
  // Trace de gobelet (rond de café).
  O.ring = (d, x, y) => { const s = PXM / 1000; d.save(); d.translate(x, y); d.scale(s, s); d.strokeStyle = "rgba(110,72,40,.22)"; d.lineWidth = 2.2; d.beginPath(); d.ellipse(0, 0, 33, 32, 0, 0.4, 5.7); d.stroke(); d.strokeStyle = "rgba(110,72,40,.1)"; d.lineWidth = 6; d.beginPath(); d.ellipse(0, 0, 31, 30, 0, 2, 4); d.stroke(); d.restore(); };

  // Salle : open space (sol moquette, plafond à dalles et néons, fenêtres à gauche, cloisons, autres bureaux).
  O.room = ({ W = 1080, H = 1440, cam, desk, fov = 64, evening = false, lights = null } = {}) => {
    const neon = evening ? [1, 0.98, 0.94] : [1, 1, 0.98];
    const L = lights || [
      { type: "amb", color: [0.95, 1, 1.05], power: 0.1 },
      ...[[-0.4, 0.6], [0.9, 1.6], [-0.4, 3.2], [1.2, 4.6], [-0.6, -1.2]].map(([x, z]) => ({ type: "point", pos: [x, 2.7, z], color: neon, power: 1.0 })),
      { type: "dir", dir: [0.8, -0.35, 0.2], color: evening ? [0.35, 0.4, 0.55] : [0.75, 0.82, 0.95], power: 0.22 },
    ];
    const S = M.scene({ w: W, h: H, fov, cam, lights: L });
    if (desk) {
      S.quad([-0.5, 0.75, -0.3], [0.5, 0.75, -0.3], [-0.5, 0.75, 0.55], { tex: desk.tex, spec: 0.035, shin: 10 });
      S.quad([-0.5, 0.75, 0.55], [0.5, 0.75, 0.55], [-0.5, 0.72, 0.55], { color: [150, 152, 154] });
      const side = M.T.noise({ w: 512, h: 512, c1: [192, 191, 186], c2: [206, 205, 200], scale: 0.02, oct: 4, seed: 9, contrast: 0.5, fine: 0.1 });
      S.quad([-1.6, 0.75, -0.3], [-0.5, 0.75, -0.3], [-1.6, 0.75, 0.55], { tex: side, rep: [2, 2], spec: 0.035, shin: 10 });
      S.quad([0.5, 0.75, -0.3], [1.6, 0.75, -0.3], [0.5, 0.75, 0.55], { tex: side, rep: [2, 2], spec: 0.035, shin: 10 });
    }
    const carpet = M.T.noise({ w: 512, h: 512, c1: [62, 66, 74], c2: [92, 96, 104], scale: 0.05, oct: 3, seed: 8, fine: 0.3 });
    S.quad([-8, 0, -3], [8, 0, -3], [-8, 0, 14], { tex: carpet, rep: [16, 17] });
    const ceil = M.T.tiles({ w: 512, h: 512, tile: 128, grout: 3, c1: [232, 232, 228], c2: [222, 222, 218], gc: [170, 170, 168] });
    S.quad([-8, 2.7, -3], [8, 2.7, -3], [-8, 2.7, 14], { tex: ceil, rep: [27, 28] });
    for (let x = -3; x <= 3; x += 1.5) for (let z = -1.2; z < 13; z += 1.6) S.quad([x - 0.28, 2.69, z - 0.28], [x + 0.28, 2.69, z - 0.28], [x - 0.28, 2.69, z + 0.28], { color: [255, 255, 248], emissive: 5 });
    const wall = M.T.noise({ w: 256, h: 256, c1: [198, 200, 199], c2: [214, 215, 213], scale: 0.03, oct: 3, seed: 5 });
    S.quad([-8, 0, 14], [8, 0, 14], [-8, 2.7, 14], { tex: wall, rep: [8, 2] });
    S.quad([-3.6, 0, -3], [-3.6, 0, 14], [-3.6, 2.7, -3], { tex: wall, rep: [8, 2] });
    // fenêtres : ciel gris de Valmont, immeubles flous
    const view = M.T.noise({ w: 256, h: 256, c1: evening ? [40, 50, 80] : [178, 186, 196], c2: evening ? [70, 80, 110] : [214, 218, 224], scale: 0.02, oct: 3, seed: 21 });
    const vx = M.cx(view); vx.fillStyle = evening ? "rgba(20,24,40,.9)" : "rgba(120,126,134,.85)"; for (let i = 0; i < 8; i++) { const h = 60 + ((i * 53) % 90); vx.fillRect(i * 32, 256 - h, 28, h); }
    if (evening) { vx.fillStyle = "rgba(255,210,140,.9)"; for (let i = 0; i < 60; i++) vx.fillRect((i * 37) % 256, 140 + ((i * 71) % 110), 3, 3); }
    for (let z = -2; z < 14; z += 1.6) S.quad([-3.59, 0.9, z], [-3.59, 0.9, z + 1.4], [-3.59, 2.5, z], { tex: view, emissive: evening ? 0.4 : 1.5 });
    // cloisons et rangées de bureaux
    const part = M.T.fabric({ w: 256, h: 256, base: [138, 142, 146], weave: 2, fuzz: 0.1 });
    for (const z of [1.25, 2.9, 4.6, 6.3]) {
      S.box([0.1, 0, z], [3.4, 1.22, 0.04], { all: { tex: part, rep: [4, 2] } });
      S.box([0.1, 0.72, z + 0.45], [3.4, 0.03, 0.8], { all: { color: [205, 205, 200], spec: 0.2 } });
      for (const x of [-1.1, 0.1, 1.3]) { S.box([x, 0.75, z + 0.7], [0.55, 0.36, 0.03], { all: { color: [28, 28, 32] } }); S.quad([x - 0.26, 1.1, z + 0.685], [x + 0.26, 1.1, z + 0.685], [x - 0.26, 0.77, z + 0.685], { color: [140, 170, 210], emissive: 0.5 }); }
    }
    return S;
  };
  // Écran de bureau (éteint : noir brillant, ou allumé).
  O.monitor = (S, p, { on = false, w = 0.6, h = 0.36 } = {}) => {
    const [x, y, z] = p;
    S.box([x, y, z + 0.04], [0.22, 0.015, 0.17], { all: { color: [38, 38, 42], spec: 0.3 } });
    S.box([x, y, z + 0.07], [0.05, 0.22, 0.03], { all: { color: [42, 42, 46] } });
    S.box([x, y + 0.14, z + 0.02], [w + 0.02, h + 0.02, 0.025], { all: { color: [24, 24, 28], spec: 0.2 } });
    S.quad([x - w / 2, y + 0.15 + h, z + 0.0065], [x + w / 2, y + 0.15 + h, z + 0.0065], [x - w / 2, y + 0.15, z + 0.0065], on ? { tex: O.screenTex(), emissive: 0.85 } : { color: [12, 13, 16], spec: 0.9, shin: 140 });
  };
  // Contenu d’écran (tableur de synergie) pour un écran allumé.
  O.screenTex = () => {
    const c = M.cv(640, 384), x = M.cx(c);
    x.fillStyle = "#eef1f5"; x.fillRect(0, 0, 640, 384); x.fillStyle = "#1f6f43"; x.fillRect(0, 0, 640, 26); x.fillStyle = "#dfe5ec"; x.fillRect(0, 26, 640, 30);
    for (let r = 0; r < 18; r++) for (let k = 0; k < 9; k++) { x.strokeStyle = "#c9d1da"; x.strokeRect(30 + k * 66, 64 + r * 17, 66, 17); if ((r * 7 + k * 3) % 5 < 3) { x.fillStyle = "#555"; x.fillRect(36 + k * 66, 71 + r * 17, 20 + ((r + k) * 13) % 36, 4); } }
    x.fillStyle = "#2b5797"; x.fillRect(0, 362, 640, 22);
    return c;
  };
  // Clavier noir au premier plan.
  O.keyboard = (S, p, rot = 0) => {
    const kb = M.cv(880, 300), k = M.cx(kb); k.fillStyle = "#26272a"; k.fillRect(0, 0, 880, 300);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) { k.fillStyle = "#34353a"; k.beginPath(); k.roundRect(10 + c * 57, 14 + r * 56, 49, 47, 6); k.fill(); k.fillStyle = "rgba(255,255,255,.07)"; k.fillRect(13 + c * 57, 17 + r * 56, 43, 6); k.fillStyle = "rgba(255,255,255,.45)"; k.fillRect(22 + c * 57, 30 + r * 56, 8, 8); }
    S.box(p, [0.44, 0.025, 0.15], { all: { color: [36, 37, 40] }, top: { tex: kb, spec: 0.15 } }, rot);
  };
  // Gobelet du distributeur en carton blanc, inscription au feutre. Renvoie un canvas (sprite).
  O.cup = ({ text = "", seed = 4, coffee = 0.4, doodle = true, size = 1, color = [246, 244, 238], band = [120, 72, 40], textX = 1024, textY = 320, empty = false, ell = 0.33 } = {}) => {
    const cup = M.cv(520, 760 + 150 * ell), c = M.cx(cup);
    const label = M.cv(2048, 512), l = M.cx(label);
    // inscription centrée sur l’avant (u = 0,5 → x = 1024)
    const probe = M.cv(10, 10), pw = M.hand(M.cx(probe), text, 0, 0, 120 * size, { seed });
    const total = pw + (doodle ? 150 : 0), x0 = textX - total / 2;
    M.hand(l, text, x0, textY, 120 * size, { color: [18, 18, 26], width: 0.13, seed, slant: 0.1, jitter: 0.05 });
    if (doodle) {
      l.save(); l.translate(x0 + pw + 40 * size, textY - 95 * size); l.scale(0.85 * size, 0.85 * size); l.strokeStyle = "rgba(18,18,26,.92)"; l.lineWidth = 15; l.lineCap = "round"; l.lineJoin = "round";
      l.beginPath(); l.moveTo(0, 20); l.lineTo(12, 110); l.quadraticCurveTo(52, 128, 92, 110); l.lineTo(104, 20); l.closePath(); l.stroke();
      l.beginPath(); l.arc(110, 60, 26, -1.2, 1.4); l.stroke();
      for (const sx of [25, 55, 85]) { l.beginPath(); l.moveTo(sx, 0); l.bezierCurveTo(sx - 16, -22, sx + 16, -40, sx, -66); l.stroke(); }
      l.restore();
    }
    l.fillStyle = M.rgba(band, 0.85); l.fillRect(0, 440, 2048, 24); l.fillStyle = M.rgba(band, 0.45); l.fillRect(0, 470, 2048, 6);
    // coulure de café et pli du carton
    l.fillStyle = "rgba(120,70,30,.25)"; l.beginPath(); l.moveTo(1300, 0); l.quadraticCurveTo(1310, 70, 1296, 120); l.quadraticCurveTo(1290, 60, 1290, 0); l.fill();
    l.fillStyle = "rgba(0,0,0,.06)"; l.fillRect(700, 0, 3, 512);
    M.cylinder(c, { cx: 260, y0: 60 + 205 * ell, y1: 690, r0: 205, r1: 150, ell, color, tex: label, rot: 0, light: [-0.6, -0.5], amb: 0.42, kd: 0.7, spec: 0.05, inner: [235, 230, 220], fill: empty ? null : coffee, liquid: [52, 30, 16], rim: 10 });
    return cup;
  };
  // Pose un sprite de gobelet sur le bureau avec son ombre de contact.
  // Pile de gobelets emboîtés (le plus ancien en bas). specs : [{ text, seed, … }, …] du bas vers le haut.
  // Chaque gobelet dépasse de « step » (fraction de hauteur) au-dessus du précédent.
  O.cupStack = (specs, ell, step = 0.2) => {
    const cups = specs.map((sp) => O.cup({ ...sp, ell, empty: sp.empty ?? true, coffee: sp.coffee ?? null }));
    const h0 = cups[0].height, dy = (690 - (60 + 205 * ell)) * step, H = h0 + dy * (cups.length - 1);
    const c = M.cv(520, H), x = M.cx(c);
    for (let i = 0; i < cups.length; i++) {
      const y = H - h0 - i * dy;
      if (i === 0) { x.drawImage(cups[0], 0, y); continue; }
      // le gobelet du dessus n’est visible qu’au-dessus du bord avant du précédent
      const rimY = y + dy + 60 + 205 * ell; // bord du gobelet précédent
      x.save(); x.beginPath(); x.rect(0, 0, 520, rimY); x.ellipse(260, rimY, 205, 205 * ell, 0, 0, Math.PI); x.clip();
      // ombre dans l’ouverture du gobelet du dessous
      x.drawImage(cups[i], 0, y);
      x.restore();
      x.save(); x.strokeStyle = "rgba(250,248,242,.95)"; x.lineWidth = 9; x.beginPath(); x.ellipse(260, rimY, 205, 205 * ell, 0, 0.02, Math.PI - 0.02); x.stroke(); x.restore();
    }
    c.baseY = H - h0 + 690;
    return c;
  };
  O.placeStack = (S, specs, pos, width = 0.105, step = 0.2) => {
    const ell = Math.sin(S.elev(pos)), c = O.cupStack(specs, ell, step);
    const pp = S.project(pos), cw = (S.f * width) / pp[2], rb = cw * 150 / 520;
    S.paint((x) => {
      x.filter = `blur(${cw * 0.1}px)`; x.fillStyle = "rgba(0,0,0,.32)"; x.beginPath(); x.ellipse(pp[0] + 0.3 * cw, pp[1] - 0.05 * cw, rb * 1.8, rb * ell * 2, 0.08, 0, 7); x.fill();
      x.filter = `blur(${cw * 0.025}px)`; x.fillStyle = "rgba(0,0,0,.75)"; x.beginPath(); x.ellipse(pp[0] + cw * 0.01, pp[1] + rb * ell * 0.12, rb * 1.1, rb * ell * 1.3, 0, 0, 7); x.fill();
    }, 0.0001, { noDepth: true });
    return S.sprite(c, pos, width, { anchor: [0.5, c.baseY / c.height] });
  };
  // Plante verte en pot (pothos), pour l’arrière-plan ; jaunit avec « yellow ».
  O.plant = (yellow = 0.3, seed = 5) => {
    const c = M.cv(600, 800), x = M.cx(c), r = PH.rng(seed);
    // pot
    const g = x.createLinearGradient(170, 0, 430, 0); g.addColorStop(0, "#d9d6cf"); g.addColorStop(0.4, "#f2efe8"); g.addColorStop(1, "#a9a59c");
    x.fillStyle = g; x.beginPath(); x.moveTo(170, 520); x.lineTo(430, 520); x.lineTo(405, 790); x.lineTo(195, 790); x.closePath(); x.fill();
    x.fillStyle = "#3a2a1c"; x.beginPath(); x.ellipse(300, 522, 128, 20, 0, 0, 7); x.fill();
    // tiges et feuilles en cœur
    for (let i = 0; i < 90; i++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 2.6, len = 120 + r() * 330, bx = 300 + Math.cos(a) * len * 0.9, by = 520 + Math.sin(a) * len * 0.75 + (r() > 0.7 ? 180 : 0);
      x.strokeStyle = "rgba(70,100,40,.8)"; x.lineWidth = 3; x.beginPath(); x.moveTo(300 + (r() - 0.5) * 60, 520); x.quadraticCurveTo(300 + Math.cos(a) * len * 0.4, 500 + Math.sin(a) * len * 0.5, bx, by); x.stroke();
      const yl = r() < yellow, base = yl ? [170 + r() * 30, 165 + r() * 25, 80 + r() * 20] : [40 + r() * 30, 78 + r() * 40, 30 + r() * 18];
      x.save(); x.translate(bx, by); x.rotate(a + Math.PI / 2 + (r() - 0.5)); const s = 0.7 + r() * 0.6; x.scale(s, s);
      const lg = x.createLinearGradient(-30, 0, 30, 0); lg.addColorStop(0, M.rgba(base.map((v) => v * 0.7))); lg.addColorStop(0.5, M.rgba(base)); lg.addColorStop(1, M.rgba(base.map((v) => v * 0.8)));
      x.fillStyle = lg; x.beginPath(); x.moveTo(0, 30); x.bezierCurveTo(-40, 0, -34, -40, 0, -26); x.bezierCurveTo(34, -40, 40, 0, 0, 30); x.fill();
      x.strokeStyle = "rgba(255,255,255,.18)"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, 28); x.lineTo(0, -22); x.stroke();
      x.restore();
    }
    return c;
  };

  // Gobelet posé : l’aplatissement des ellipses suit l’angle de vue ; ombre de contact et ombre douce.
  O.placeCup = (S, opts, pos, width = 0.105, shadow = 1, dir = [0.25, -0.05]) => {
    const ell = Math.sin(S.elev(pos)), cup = O.cup({ ...opts, ell });
    const pp = S.project(pos), cw = (S.f * width) / pp[2], rb = cw * 150 / 520, H = cup.height, by = 690 / H;
    S.paint((x) => {
      x.filter = `blur(${cw * 0.1}px)`; x.fillStyle = `rgba(0,0,0,${0.32 * shadow})`; x.beginPath(); x.ellipse(pp[0] + dir[0] * cw, pp[1] + dir[1] * cw, rb * 1.7, rb * ell * 1.9, 0.08, 0, 7); x.fill();
      x.filter = `blur(${cw * 0.025}px)`; x.fillStyle = `rgba(0,0,0,${0.75 * shadow})`; x.beginPath(); x.ellipse(pp[0] + cw * 0.01, pp[1] + rb * ell * 0.12, rb * 1.1, rb * ell * 1.3, 0, 0, 7); x.fill();
    }, 0.0001, { noDepth: true });
    return S.sprite(cup, pos, width, { anchor: [0.5, by] });
  };

  // ——— CLIO : intérieur de la Clio grise de 2011 (tableau de bord, sièges en tissu gris, pare-brise).
  const CL = (window.CLIO = {});
  CL.plastique = (w = 512, h = 512, seed = 3) => M.T.noise({ w, h, c1: [38, 39, 42], c2: [58, 59, 63], scale: 0.2, oct: 2, seed, fine: 0.35 });
  CL.tissu = (w = 512, h = 512, seed = 4) => {
    const c = M.T.fabric({ w, h, base: [92, 94, 100], weave: 2.2, fuzz: 0.2, depth: 0.2, seed });
    const x = M.cx(c); for (let y = 0; y < h; y += 26) { x.fillStyle = "rgba(20,20,26,.18)"; x.fillRect(0, y, w, 10); } // rayures du tissu de siège
    for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${150 + (i % 3) * 30},${120 + (i % 5) * 20},140,.25)`; x.fillRect((i * 97) % w, (i * 57) % h, 2, 2); }
    return c;
  };
  // Document A4 (canvas) : en-tête, lignes, champs ; renvoie le canvas pour M.warp.
  O.doc = ({ w = 840, h = 1188, titre = "", entete = "", lignes = [], seed = 5, surligne = -1, total = "" } = {}) => {
    const c = M.cv(w, h), d = M.cx(c);
    d.drawImage(M.T.paper({ w, h, base: [246, 245, 240], seed }), 0, 0);
    if (entete) M.text(d, entete, 60, 90, { size: 30, weight: 800, color: [30, 40, 90] });
    if (titre) M.text(d, titre, 60, 150, { size: 26, weight: 700, color: [30, 30, 36] });
    lignes.forEach((l, i) => {
      const y = 230 + i * 44;
      if (i === surligne) { d.fillStyle = "rgba(255,236,40,.6)"; d.fillRect(52, y - 30, w - 104, 40); }
      M.text(d, l, 60, y, { size: 21, color: [40, 40, 46], fam: "Liberation Mono, monospace" });
    });
    if (total) M.text(d, total, w - 60, 230 + lignes.length * 44 + 60, { size: 28, weight: 700, color: [20, 20, 26], align: "right" });
    return c;
  };
})();
