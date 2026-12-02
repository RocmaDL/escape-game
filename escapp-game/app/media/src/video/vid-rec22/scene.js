/* vid-rec22 — 22:00, Jojo enregistre en cachette, accroupi derrière la fontaine à chocolat du buffet.
 * Le document dit « du son et quelques images » : c’est une vidéo de poche. La plupart du temps l’objectif
 * est contre la doublure de la chemise à paillettes de Jojo (rose, floue, quelques éclats) ; par moments le
 * téléphone dépasse : la fontaine (floue, au premier plan, le chocolat coule) et, derrière, le PDG (costume
 * bleu nuit, cheveux gris) et Enzo (survêtement violet) qui se disputent, à 4 m, flous et à contre-jour.
 * À 43 s un doigt passe sur l’objectif ; à 45 s il est plein de chocolat. Bande-son d’origine (mix.wav). */
(function () {
  const W = 720, H = 1280, FPS = 30, D = 51;
  const R = window.RIG;
  const { clamp, lerp, smooth } = R;
  let gl, cv, out, octx, party, phone, fabric;

  const CAM = [-8.45, 1.28, 5.25];
  const PDG = [-5.25, 8.75], ENZO = [-6.15, 9.4];

  // fenêtres où le téléphone dépasse de la poche (0 = caché, 1 = à découvert)
  const OPEN = [[4.6, 11.3], [13.4, 19.2], [21.2, 22.7], [23.4, 34.2], [41.6, 49.3]];
  function reveal(t) {
    let v = 0;
    for (const [a, b] of OPEN) v = Math.max(v, smooth(a, a + 0.5, t) * (1 - smooth(b - 0.4, b, t)));
    return v;
  }

  function pdgJ(t) {
    const angry = (t > 5.2 && t < 8.5) || (t > 13.8 && t < 17.8) || (t > 26.4 && t < 29.4);
    const g = Math.sin(t * 3.1);
    const P = { h: 1.76, pelvisY: 0.92, lean: angry ? 0.08 : 0.02, legL: [0.05, 0.05], legR: [-0.08, 0.05] };
    P.armR = angry ? [1.2 + 0.4 * g, 0.3, 0.5 + 0.3 * g] : [0.2, 0.15, 0.6];
    P.armL = angry ? [0.6, 0.5, 1.2] : [0.15, 0.12, 0.3];
    if (t > 26.4 && t < 29.4) P.armR = [1.5, 0.15, 0.05]; // le doigt pointé : « pas un centime »
    const yaw = Math.atan2(ENZO[0] - PDG[0], ENZO[1] - PDG[1]) + 0.1 * Math.sin(t * 0.7);
    return R.place(R.pose(P), PDG[0], 0, PDG[1], yaw);
  }
  function enzoJ(t) {
    // il part à grands pas après « Tu vas le regretter »
    const leave = smooth(32.6, 36.5, t);
    const x = lerp(ENZO[0], -3.0, leave), z = lerp(ENZO[1], 12.5, leave);
    const talking = (t > 10.6 && t < 12.3) || (t > 21.6 && t < 24.6) || (t > 30.8 && t < 32.6);
    let P = leave > 0 && leave < 1 ? R.walk(t * 8, 1, 0, 1.78) : { h: 1.78, pelvisY: 0.94, lean: 0.03, legL: [0.08, 0.05], legR: [-0.05, 0.05] };
    if (!(leave > 0 && leave < 1)) {
      P.armL = talking ? [1.0 + 0.5 * Math.sin(t * 4), 0.6, 0.8] : [0.2, 0.2, 0.5];
      P.armR = talking ? [1.1 + 0.4 * Math.sin(t * 3.3 + 1), 0.6, 0.9] : [0.2, 0.2, 0.5];
    }
    let yaw = Math.atan2(PDG[0] - x, PDG[1] - z);
    if (leave > 0) yaw = Math.atan2(-3.0 - ENZO[0], 12.5 - ENZO[1]);
    return R.place(R.pose(P), x, 0, z, yaw);
  }

  function camera(t) {
    const r = reveal(t);
    const S = PHONE.shake(t, 7, 1.6 + 1.5 * (1 - r));
    // caché : l’objectif regarde la doublure (vers le bas) ; dehors : vers la dispute, en évitant la fontaine
    const yaw = 0.78 + S.yaw + 0.1 * (1 - r) * Math.sin(t * 0.8);
    const pitch = 0.09 + S.pitch - 0.5 * (1 - r);
    const roll = -0.12 + S.roll + 0.3 * (1 - r) * Math.sin(t * 0.5);
    let focus = 1.1;
    if (r > 0.9) focus = lerp(1.1, 3.8, 0.5 + 0.5 * Math.sin(t * 0.9));
    return { pos: [CAM[0] + S.dx, CAM[1] + S.dy - 0.1 * (1 - r), CAM[2]], M: PARTY.camMat(yaw, pitch, roll), focus, r };
  }

  function uniforms(t, seed) {
    const cam = camera(t);
    const spots = new Float32Array(32), dirs = new Float32Array(32), cols = new Float32Array(24);
    const set = (i, p, target, c, I, cosA) => {
      const d = [target[0] - p[0], target[1] - p[1], target[2] - p[2]];
      const l = Math.hypot(...d);
      spots.set([...p, I], i * 4); dirs.set([d[0] / l, d[1] / l, d[2] / l, cosA], i * 4); cols.set(c, i * 3);
    };
    // spot chaud au-dessus du buffet et de la fontaine, un autre sur le coin où ils se disputent
    set(0, [-7.4, 5.5, 6.2], [-7.4, 0.9, 6.0], [1.0, 0.75, 0.45], 22, 0.975);
    set(1, [-4.0, 5.8, 6.5], [-5.0, 1.0, 8.6], [1.0, 0.8, 0.55], 45, 0.95);
    // la piste, au loin : faisceaux colorés
    set(2, [2.6, 3.4, 14.6], [-3.0 + 2.5 * Math.sin(t * 0.6), 0.5, 8.0], [1.0, 0.1, 0.6], 70, 0.993);
    set(3, [-2.4, 3.4, 14.8], [-5.0 + 2.0 * Math.cos(t * 0.5), 0.5, 7.0], [0.1, 0.5, 1.0], 70, 0.993);
    const arr = (j) => { const f = new Float32Array(48); f.set(j.flat()); return f; };
    return {
      uCam: cam.pos, uCamR: cam.M, uFovY: 1.2, uT: t, uSeed: seed,
      uSpotP: spots, uSpotD: dirs, uSpotC: cols,
      uHaze: 0.18, uAmb: 0.006, uBall: 0.4, uBallSpin: t * 0.3, uFloor: 0.5, uFloorBeat: Math.floor(t * 2), uChand: 0.12,
      uCrowd: 1, uCrowdZ0: 9.5, uCrowdZ1: 14.5, uCrowdX: 3.0, uCrowdPhones: 0.04, uStrobe: 0, uCrowdDance: 1,
      uJ0: arr(pdgJ(t)), uJ1: arr(enzoJ(t)), uJ2: new Float32Array(48).fill(-50), uJ3: new Float32Array(48).fill(-50), uFigOn: [1, 1, 0, 0],
      ...PARTY.castUniforms(["pdg", "enzo"]),
      uProp: new Float32Array(16), uFount: [-7.35, 0.9, 6.0, 0.9], uBucket: [0, 0, 0, 0], uDebug: window.__debug || 0,
      _cam: cam,
    };
  }

  // bruit du capteur dans le noir (le tissu est dessiné après phone.process, il faut donc le salir ici) :
  // grain de luminance et taches de chrominance, à mi-résolution puis agrandi, comme après le débruitage du téléphone
  let grainTiles = [];
  function makeGrain() {
    const w = W / 2, h = H / 2;
    let s = 1234567;
    const rnd = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
    const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2831853 * rnd());
    for (let k = 0; k < 6; k++) {
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const x = c.getContext("2d"), img = x.createImageData(w, h), d = img.data;
      // chrominance basse fréquence : une valeur pour 4 × 4 pixels
      const cw = Math.ceil(w / 4), ch = Math.ceil(h / 4), cr = new Float32Array(cw * ch), cb = new Float32Array(cw * ch);
      for (let i = 0; i < cw * ch; i++) { cr[i] = gauss(); cb[i] = gauss(); }
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const q = ((j >> 2) * cw + (i >> 2)), l = Math.abs(gauss()) * 9;
        const o = (j * w + i) * 4;
        d[o] = Math.max(0, l + cr[q] * 5); d[o + 1] = Math.max(0, l * 0.8); d[o + 2] = Math.max(0, l + cb[q] * 6); d[o + 3] = 255;
      }
      x.putImageData(img, 0, 0);
      grainTiles.push(c);
    }
  }
  function grain(ctx, seed, amount) {
    if (amount <= 0.01) return;
    const c = grainTiles[seed % grainTiles.length];
    const ox = ((seed * 37) % 7) * 2, oy = ((seed * 53) % 5) * 2; // décalage : pas deux images identiques
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = amount;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(c, -ox, -oy, W + 16, H + 16);
    ctx.restore();
  }

  // doublure de la chemise à paillettes, collée à l’objectif : rose sombre, très floue, éclats en disques
  function drawFabric(ctx, t, cover) {
    if (cover <= 0.01) return;
    ctx.save();
    fabric.globalCompositeOperation = "source-over";
    const f = fabric;
    f.clearRect(0, 0, W, H);
    const g = f.createRadialGradient(W * (0.5 + 0.2 * Math.sin(t * 0.7)), H * (0.4 + 0.15 * Math.cos(t * 0.5)), 50, W / 2, H / 2, H * 0.8);
    g.addColorStop(0, "rgba(58,13,33,1)"); g.addColorStop(0.6, "rgba(18,3,11,1)"); g.addColorStop(1, "rgba(3,1,2,1)");
    f.fillStyle = g; f.fillRect(0, 0, W, H);
    // plis du tissu contre la lentille : grandes ombres molles qui ondulent avec les mouvements de Jojo
    f.filter = "blur(38px)";
    for (let i = 0; i < 4; i++) {
      const x = W * (0.2 + 0.25 * i + 0.1 * Math.sin(t * 0.9 + i * 2.1)), y = H * (0.5 + 0.3 * Math.sin(t * 0.6 + i));
      f.fillStyle = `rgba(0,0,0,${0.35 + 0.15 * Math.sin(t * 1.4 + i)})`;
      f.beginPath(); f.ellipse(x, y, 90, 420, 0.3 + 0.2 * Math.sin(t * 0.7 + i), 0, Math.PI * 2); f.fill();
    }
    // paillettes qui accrochent la lumière du buffet : des disques flous, un peu ovales, qui bougent avec le tissu
    f.filter = "blur(9px)";
    for (let i = 0; i < 12; i++) {
      const a = PHONE.noise1(i * 3.3, 1) + 0.5, b = PHONE.noise1(i * 7.1, 2) + 0.5;
      const x = (a * 1.6 - 0.3 + 0.08 * Math.sin(t * 1.3 + i)) * W, y = (b * 1.6 - 0.3 + 0.06 * Math.cos(t * 1.1 + i * 2)) * H;
      const tw = 0.5 + 0.5 * Math.sin(t * 6 + i * 1.7);
      const r = 40 + (i % 5) * 14;
      f.fillStyle = `rgba(255,${150 + (i % 3) * 30},${200 + (i % 2) * 40},${0.02 + 0.1 * tw})`;
      f.beginPath(); f.ellipse(x, y, r, r * (0.82 + 0.1 * (i % 3)), (x / W - 0.5) * 1.2, 0, Math.PI * 2); f.fill();
    }
    f.filter = "none";
    ctx.globalAlpha = cover;
    // bord du tissu : il ne couvre qu’une partie quand le téléphone sort à moitié
    if (cover < 0.99) {
      const edge = ctx.createLinearGradient(0, H * (1.1 - cover * 1.3), 0, H * (1.4 - cover * 1.3));
      edge.addColorStop(0, "rgba(0,0,0,0)"); edge.addColorStop(1, "rgba(0,0,0,1)");
      f.globalCompositeOperation = "destination-in";
      f.fillStyle = edge; f.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    ctx.drawImage(fabric.canvas, 0, 0);
    ctx.restore();
  }

  window.SCENE = {
    w: W, h: H, fps: FPS, duration: D,
    async setup() {
      cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      gl = GLK.create(cv);
      party = PARTY.create(gl, W, H);
      phone = PHONE.create(gl, W, H);
      out = document.createElement("canvas"); out.width = W; out.height = H;
      octx = out.getContext("2d");
      const fc = document.createElement("canvas"); fc.width = W; fc.height = H;
      fabric = fc.getContext("2d");
      makeGrain();
      document.body.appendChild(out);
    },
    frame(t) {
      const seed = Math.round(t * FPS);
      const u0 = uniforms(t, seed);
      const r = u0._cam.r;
      const src = party.render((k) => uniforms(t - 1 / 60 + k / 60, seed), 3);
      // doigt sur l’objectif (43,2 s), puis trace de chocolat (45,2 s → fin)
      const finger = smooth(43.1, 43.4, t) * (1 - smooth(44.6, 45.0, t));
      const choc = smooth(45.0, 45.4, t);
      const smudge = finger > 0 ? [0.25, 0.3, 0.9, finger * 0.95] : choc > 0 ? [0.62, 0.42, 0.55, 0.85 * choc] : [0, 0, 0, 0];
      phone.process(src, {
        exp: 1.6, seed, focus: u0._cam.focus, aper: 0.004, maxR: 16, noise: 2.4, sat: 1.12, ghost: 0.06,
        sharp: 0.45, vig: 0.45, lift: 0.012, thr: 1.0, wb: [1.05, 0.98, 0.94], smudge,
        smudgeCol: finger > 0 ? [0.9, 0.35, 0.22] : [0.22, 0.11, 0.05],
      });
      octx.globalAlpha = 1;
      octx.drawImage(cv, 0, 0);
      drawFabric(octx, t, clamp(1 - r));
      // dernière seconde : retour dans la poche, noir
      const end = smooth(49.6, 50.6, t);
      if (end > 0) { octx.fillStyle = `rgba(0,0,0,${end})`; octx.fillRect(0, 0, W, H); }
      // le capteur ne rend jamais un noir pur : grain là où le tissu (ou la poche) bouche l’objectif
      grain(octx, seed, Math.max(clamp(1 - r), end) * 0.9);
      return out;
    },
  };
})();
