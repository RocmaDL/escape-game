/* vid-dance — 23:40, Boney M. pour la quatrième fois. Le téléphone de Max est calé contre le seau à glace,
 * sur une mange-debout au bord de la piste : plan fixe, de travers, un peu en contre-plongée.
 * Max (t-shirt blanc, la cravate rouge desserrée au cou) et Gaëtan (roux, lunettes rondes, chemise vert d’eau,
 * gilet beige) dansent sur la piste LED. 12 s : Max dénoue sa cravate et la noue sur le front de Gaëtan.
 * 14,9 s : « RAMBO ! », coup de stroboscope, puis une douche blanche : la cravate sur le front reste lisible
 * plus de deux secondes (indice du radar). Visages à contre-jour, flous de bougé et de mise au point :
 * l’autofocus accroche d’abord le seau. Bande-son d’origine (assets/mix.wav). */
(function () {
  const W = 720, H = 1280, FPS = 30, D = 18;
  const R = window.RIG;
  const { clamp, lerp, smooth } = R;
  let gl, cv, out, octx, party, phone;

  const CAM = [-4.5, 1.02, 7.7];
  const MAXP = [-0.3, 11.0], GAEP = [-1.25, 10.25];
  const towardCam = (x, z) => Math.atan2(CAM[0] - x, CAM[2] - z);
  const beat = (t) => t * 2.0; // 120 bpm

  function gaetanJ(t) {
    const ph = beat(t) * Math.PI;
    let [x, z] = GAEP;
    x += 0.06 * Math.sin(ph * 0.5);
    let yaw = towardCam(x, z) + 0.25 * Math.sin(ph * 0.25);
    const P = { h: 1.76, pelvisY: 0.93 - 0.035 * Math.abs(Math.sin(ph)), lean: 0.04, legL: [0.1 * Math.sin(ph * 0.5), 0.15 + 0.15 * Math.max(0, Math.sin(ph))], legR: [-0.1 * Math.sin(ph * 0.5), 0.15 + 0.15 * Math.max(0, -Math.sin(ph))] };
    // danse un peu raide : coudes pliés, petits rebonds
    P.armL = [0.5, 0.25, 1.5 + 0.2 * Math.sin(ph)]; P.armR = [0.5, 0.25, 1.5 - 0.2 * Math.sin(ph)];
    // « je fais le ventilateur » : les bras tournent
    if (t > 6.0 && t < 8.6) {
      const a = (t - 6.0) * 7.5;
      P.armR = [1.6 + 1.5 * Math.sin(a), 0.5 + 0.4 * Math.cos(a), 0.1];
      P.armL = [1.6 + 1.5 * Math.sin(a + Math.PI), 0.5 + 0.4 * Math.cos(a + Math.PI), 0.1];
    }
    // on lui noue la cravate : tête un peu baissée, immobile
    if (t > 12.3 && t < 14.8) { P.lean = 0.12; P.armL = [0.2, 0.15, 0.3]; P.armR = [0.2, 0.15, 0.3]; P.pelvisY = 0.94; yaw = towardCam(x, z); }
    // « Rambo la Tisane, au rapport ! » : salut militaire
    if (t > 15.9) {
      const base = R.pose({ ...P, armR: [0, 0, 0] });
      const head = base[0];
      const k = smooth(15.9, 16.3, t);
      P.handR = R.lerp3(base[9], [head[0] + 0.09, head[1] + 0.06, head[2] + 0.09], k);
      P.armL = [0.05, 0.1, 0.1];
      P.legL = [0, 0.05]; P.legR = [0, 0.05]; P.pelvisY = 0.95;
      yaw = towardCam(x, z);
    }
    return { J: R.place(R.pose(P), x, 0.06, z, yaw), head: null };
  }

  function maxJ(t, gHead) {
    const ph = beat(t) * Math.PI + 0.6;
    let [x, z] = MAXP;
    // il passe derrière Gaëtan pour lui nouer la cravate, puis revient à côté de lui
    const go = smooth(12.0, 12.8, t) * (1 - smooth(14.6, 15.2, t));
    x = lerp(x, GAEP[0] + 0.12, go); z = lerp(z, GAEP[1] + 0.42, go);
    let yaw = towardCam(x, z) + 0.35 * Math.sin(ph * 0.5);
    const P = { h: 1.8, pelvisY: 0.96 - 0.04 * Math.abs(Math.sin(ph)), lean: 0.05, side: 0.08 * Math.sin(ph * 0.5),
      legL: [0.25 * Math.sin(ph * 0.5), 0.25 + 0.2 * Math.max(0, Math.sin(ph))], legR: [-0.25 * Math.sin(ph * 0.5), 0.2 + 0.2 * Math.max(0, -Math.sin(ph))] };
    // le doigt disco : en haut à droite, en bas à gauche ; l’autre main sur la hanche
    const up = 0.5 + 0.5 * Math.sin(ph * 0.5);
    P.armR = [lerp(0.7, 2.7, up), lerp(0.2, 0.7, up), 0.1];
    P.armL = [0.3, 0.75, 1.5];
    if (t > 4.1 && t < 5.6) { P.armR = [1.3, 0.7, 0.2]; yaw = towardCam(x, z) - 0.5; } // « Gaëtan, lâche-toi ! »
    if (go > 0.01 && t < 14.8) {
      yaw = towardCam(x, z);
      P.legL = [0, 0.05]; P.legR = [0, 0.05]; P.side = 0; P.pelvisY = 0.96;
      // mains de part et d’autre de la tête de Gaëtan (coordonnées locales de Max)
      if (gHead && t > 12.6) {
        const toLocal = (w) => { const d = [w[0] - x, w[1] - 0.06, w[2] - z]; return R.rotY(d, -yaw); };
        const wob = 0.03 * Math.sin(t * 14);
        P.handL = toLocal([gHead[0] - 0.13, gHead[1] + 0.03 + wob, gHead[2] - 0.04]);
        P.handR = toLocal([gHead[0] + 0.13, gHead[1] + 0.03 - wob, gHead[2] - 0.04]);
      } else { P.armL = [0.9, 0.3, 0.9]; P.armR = [0.9, 0.3, 0.9]; }
    }
    // « RAMBO ! » : les deux poings levés
    if (t > 14.85) {
      const k = smooth(14.85, 15.05, t) * (1 - smooth(17.2, 17.8, t));
      P.armL = [lerp(0.3, 2.9, k), 0.5, 0.6]; P.armR = [lerp(0.7, 2.9, k), 0.5, 0.6];
      yaw = towardCam(x, z) - 0.2;
    }
    return R.place(R.pose(P), x, 0.06, z, yaw);
  }

  function camera(t) {
    // calé contre le seau : vibrations des basses, un choc sur la table à 9,2 s qui le fait pencher davantage
    const bump = smooth(9.15, 9.35, t);
    const kick = t > 9.15 && t < 9.9 ? Math.sin((t - 9.15) * 40) * Math.exp(-(t - 9.15) * 7) * 0.02 : 0;
    const bass = 0.0015 * Math.sin(t * Math.PI * 4) + 0.0008 * PHONE.noise1(t * 20, 5);
    const yaw = 0.84 + 0.04 * bump + kick * 0.5;
    const pitch = 0.07 + bass + kick + 0.02 * bump;
    const roll = -0.075 - 0.05 * bump + kick;
    // mise au point : le seau (0,3 m), puis la piste ; elle pompe quand le téléphone bouge ou que le strobo frappe
    let focus = 0.3;
    if (t > 4.2) focus = lerp(0.3, 2.0, smooth(4.2, 5.1, t));
    const hunt = (a, b, k) => (t > a && t < b ? Math.sin(((t - a) / (b - a)) * Math.PI) * k : 0);
    focus = focus / (1 + hunt(9.2, 10.4, 4.0) + hunt(14.9, 15.4, 0.8));
    if (t > 15.4) focus = lerp(focus, 3.3, smooth(15.4, 16.0, t));
    return { pos: [CAM[0] + kick * 0.02, CAM[1], CAM[2]], M: PARTY.camMat(yaw, pitch, roll), focus };
  }

  function strobeAt(t) {
    const hits = [3.0, 3.25, 3.5, 10.0, 10.25, 11.0, 11.5, 14.9, 15.0];
    let s = 0;
    for (const h of hits) if (t >= h && t < h + 1 / 30) s = 1;
    return s;
  }

  function uniforms(t, seed) {
    const cam = camera(t);
    const spots = new Float32Array(32), dirs = new Float32Array(32), cols = new Float32Array(24);
    const set = (i, p, target, c, I, cosA) => {
      const d = [target[0] - p[0], target[1] - p[1], target[2] - p[2]];
      const l = Math.hypot(...d);
      spots.set([...p, I], i * 4); dirs.set([d[0] / l, d[1] / l, d[2] / l, cosA], i * 4); cols.set(c, i * 3);
    };
    const b = beat(t);
    // douche blanche sur eux pour « RAMBO ! »
    const rambo = smooth(14.95, 15.2, t);
    set(0, [-1.4, 6.2, 9.6], [-1.2, 0.0, 10.4], [1.0, 0.95, 0.88], 70 * rambo, 0.982);
    // lyres derrière les danseurs, braquées vers la salle (contre-jour) : elles balaient
    set(1, [2.6, 3.4, 14.6], [-4.0 + 2.0 * Math.sin(t * 0.9), 0.8, 8.0 + 1.5 * Math.cos(t * 0.7)], [1.0, 0.1, 0.6], 120, 0.993);
    set(2, [-2.4, 3.4, 14.8], [-3.5 + 2.5 * Math.cos(t * 0.8), 1.0, 7.5 + 1.0 * Math.sin(t * 1.1)], [0.1, 0.6, 1.0], 120, 0.993);
    // PAR sur la piste, couleur qui change à chaque mesure
    const bar = ((Math.floor(b / 4) % 4) + 4) % 4;
    const parC = [[1.0, 0.35, 0.05], [0.5, 0.1, 1.0], [1.0, 0.1, 0.4], [0.1, 0.4, 1.0]][bar];
    set(3, [-3.0, 4.8, 12.5], [-0.6, 0.0, 10.6], parC, 24, 0.95);
    set(4, [2.5, 4.8, 9.0], [-0.6, 0.0, 10.8], [0.2, 0.3, 1.0], 14, 0.95);
    set(5, [5.0, 4.0, 15.0], [-6.0 + 3.0 * Math.sin(t * 0.5), 0.0, 5.0], [0.1, 1.0, 0.3], 70, 0.996);
    const G = gaetanJ(t);
    const gHead = G.J[0];
    const M = maxJ(t, gHead);
    const arr = (j) => { const f = new Float32Array(48); if (j) f.set(j.flat()); else f.fill(-50); return f; };
    const cast = PARTY.castUniforms(["maxTee", "gaetan"]);
    // la cravate : au cou de Max (desserrée), dans ses mains, puis nouée sur le front de Gaëtan
    if (t > 12.6) cast.uFigStyle[2] = 0;
    if (t > 14.3) cast.uFigStyle[6] = 2;
    return {
      uCam: cam.pos, uCamR: cam.M, uFovY: 1.2, uT: t, uSeed: seed,
      uSpotP: spots, uSpotD: dirs, uSpotC: cols,
      uHaze: 0.36, uAmb: 0.003, uBall: 0.55, uBallSpin: t * 0.7, uFloor: 0.4, uFloorBeat: Math.floor(b), uChand: 0.0,
      uCrowd: 1, uCrowdZ0: 11.6, uCrowdZ1: 15.0, uCrowdX: 4.0, uCrowdPhones: 0.05, uStrobe: strobeAt(t), uCrowdDance: 1,
      uJ0: arr(M), uJ1: arr(G.J), uJ2: arr(null), uJ3: arr(null), uFigOn: [1, 1, 0, 0], ...cast,
      uProp: new Float32Array(16), uFount: [-7.4, 0.9, 6.0, 0.0], uBucket: [-0.17, -0.36, 0.27, 0.1], uDebug: window.__debug || 0,
      _cam: cam,
    };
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
      document.body.appendChild(out);
    },
    frame(t) {
      const seed = Math.round(t * FPS);
      const N = 5, shutter = 1 / 25;
      const src = party.render((k) => uniforms(t - shutter / 2 + (k * shutter) / (N - 1), seed), N);
      const u = uniforms(t, seed);
      const st = u.uStrobe;
      // exposition automatique : elle se ferme d’un coup au flash du strobo, se rouvre lentement
      const exp = 1.25 / (1 + 2.5 * st) * (1 - 0.25 * smooth(15.0, 15.6, t));
      phone.process(src, {
        exp, seed, focus: u._cam.focus, aper: 0.0045, maxR: 18, noise: 2.0, sat: 1.25, ghost: 0.45,
        sharp: 0.5, vig: 0.4, lift: 0.01, thr: 1.0, wb: [1.02, 0.97, 1.03], flareTilt: 0.02,
      });
      octx.drawImage(cv, 0, 0);
      return out;
    },
  };
})();
