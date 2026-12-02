/* vid-micro — le discours du Président (20:45), filmé par Steven depuis la foule, téléphone tenu à bout de bras.
 * Ce que la vidéo doit montrer : le PDG au pupitre, Max qui monte sur scène, lui arrache le micro
 * (« Ta synergie, tu peux te la garder ! J’irai te le dire chez toi ! »), puis la sécurité qui l’emmène.
 * Plan large depuis la foule : têtes de dos en silhouette, scène lointaine, zoom numérique, mise au point
 * qui pompe, exposition qui s’adapte aux projecteurs, bougé. Les visages sur scène sont à 12 m, brûlés
 * par la poursuite : jamais nets. Bande-son d’origine (assets/mix.wav, voix existantes). */
(function () {
  const W = 540, H = 960, FPS = 30, D = 42;
  const R = window.RIG;
  const { clamp, lerp, smooth } = R;
  const PH = () => window.PHONE;
  let gl, cv, out, octx, party, phone;

  const STAGE = 0.6;
  const fwdYaw = Math.PI; // face au public (vers -z)

  // ——— le PDG au pupitre
  function pdg(t) {
    const x = lerp(1.3, 1.75, smooth(28.0, 29.2, t)), z = 15.3;
    const talking = t > 3.6 && t < 17.6;
    const P = { h: 1.76, pelvisY: 0.92, lean: 0.03, legL: [0.02, 0.05], legR: [-0.02, 0.05], twist: 0 };
    // micro dans la main droite, près de la bouche ; la gauche fait des gestes de keynote
    const base = R.pose(P);
    const head = base[0];
    if (talking) {
      P.handR = [head[0] + 0.05, head[1] - 0.1, head[2] + 0.12];
      const g = 0.5 + 0.5 * Math.sin(t * 2.3);
      P.armL = [0.6 + 0.7 * g, 0.35 + 0.2 * Math.sin(t * 1.7), 0.5];
      if (t > 12.2 && t < 14.4) P.armL = [2.3, 0.5, 0.2]; // « la synergie… c’est vous ! »
    } else if (t >= 17.6 && t < 28.4) {
      P.armL = [0.4, 0.15, 0.6]; P.armR = [0.3, 0.12, 0.5]; P.twist = -0.5 * smooth(16.8, 17.6, t);
    } else if (t >= 28.4 && t < 31) {
      P.armR = [1.5, 0.6, 0.0]; P.twist = 0.4; // « Sécurité ! » : il montre Max
    } else { P.armL = [0.1, 0.12, 0.2]; P.armR = [0.1, 0.12, 0.2]; }
    if (t > 17.0 && t < 28.4) P.twist = -0.55;
    return R.place(R.pose(P), x, STAGE, z, fwdYaw);
  }
  // ——— Max : surgit par l’escalier de gauche, traverse la scène, prend le micro, crie ; la sécurité l’emmène
  function maxJ(t) {
    if (t < 14.0) return null;
    const pts = [[-6.0, 14.6, 14.0], [-4.9, 15.0, 14.9], [0.25, 15.15, 17.9]];
    let x, z, walking = 0, yaw = fwdYaw;
    if (t < 17.9) {
      let i = t < 14.9 ? 0 : 1;
      const a = pts[i], b = pts[i + 1];
      const u = clamp((t - a[2]) / (b[2] - a[2]));
      x = lerp(a[0], b[0], u); z = lerp(a[1], b[1], u); walking = 1; yaw = Math.PI / 2 + 0.2;
    } else { x = 0.25; z = 15.15; }
    // traîné vers la gauche par la sécurité
    const drag = smooth(31.0, 35.8, t);
    x = lerp(x, -5.0, drag);
    const y = x < -5.2 ? 0.3 : STAGE;
    let P = R.walk(t * 9.0, walking ? 1 : 0, 0.3, 1.8);
    if (!walking) P = { h: 1.8, pelvisY: 0.96, lean: 0.06, legL: [0.12, 0.1], legR: [-0.1, 0.08], armL: [0.2, 0.15, 0.3], armR: [0.2, 0.15, 0.3] };
    const base = R.pose(P);
    const head = base[0];
    if (t > 18.3 && t < 30.6) {
      // micro à la bouche, l’autre bras pointe vers le PDG
      P.handR = [head[0] + 0.03, head[1] - 0.1, head[2] + 0.12];
      const shout = (t > 18.9 && t < 21.2) || (t > 23.0 && t < 24.6);
      P.armL = shout ? [1.45, 0.9 + 0.1 * Math.sin(t * 12), 0.1] : [0.5, 0.3, 0.6];
      P.lean = shout ? 0.14 : 0.06;
      yaw = fwdYaw - (shout ? 0.5 : 0.1);
    }
    if (t >= 30.6) {
      // les deux bras tenus par les agents, il se débat
      P.armL = [0.4, 1.0 + 0.3 * Math.sin(t * 7), 0.2]; P.armR = [0.6, 1.1 + 0.3 * Math.sin(t * 6 + 1), 0.3];
      P.lean = -0.1 + 0.08 * Math.sin(t * 5);
      if (drag > 0 && drag < 1) { const w = R.walk(t * 7, 0.6, 0.5, 1.8); P.legL = w.legL; P.legR = w.legR; }
      yaw = fwdYaw + 0.6;
    }
    return R.place(R.pose(P), x, y, z, yaw);
  }
  function secu(t, k) {
    if (t < 28.8) return null;
    const side = k === 0 ? 0.42 : -0.42;
    const tx = 0.25 + side, tz = 15.15 + (k === 0 ? 0.05 : -0.3);
    const arrive = smooth(28.8, 30.4, t);
    let x = lerp(5.6 + k * 0.6, tx, arrive), z = lerp(16.4, tz, arrive);
    const drag = smooth(31.0, 35.8, t);
    x = lerp(x, -5.0 + side, drag);
    const walking = (t < 30.4) || (drag > 0 && drag < 1);
    const P = R.walk(t * 7.5 + k, walking ? 1 : 0, 0, 1.92);
    P.armL = [0.9, 0.5, 0.6]; P.armR = [0.9, 0.5, 0.6];
    const yaw = t < 30.4 ? -Math.PI / 2 : drag > 0 ? -Math.PI / 2 - 0.3 : fwdYaw;
    return R.place(R.pose(P), x, STAGE, z, yaw);
  }

  // ——— le téléphone de Steven : cadrage, zoom numérique, mise au point, exposition
  const lens = (z) => 2 * Math.atan(Math.tan((69 * Math.PI) / 180 / 2) / z);
  function camera(t) {
    const S = PH().shake(t, 3, t < 1.2 || (t > 25.4 && t < 26.4) ? 2.2 : 1.0);
    // visée : le pupitre, puis Max à gauche, puis la sortie de la sécurité
    let aimX = 1.1, aimY = 1.55;
    if (t > 14.2) aimX = lerp(1.1, -3.4, smooth(14.2, 15.0, t));
    if (t > 15.0) aimX = lerp(-3.4, 0.7, smooth(15.0, 17.6, t));
    if (t > 29.0) aimX = lerp(0.7, 1.6, smooth(28.9, 29.6, t));
    if (t > 30.6) aimX = lerp(1.6, -3.0, smooth(31.0, 36.0, t));
    if (t > 36.2) aimX = lerp(-3.0, 0.2, smooth(36.2, 37.6, t));
    const pos = [0.75 + S.dx, (t > 15 && t < 37 ? 2.12 : 2.0) + S.dy, 3.1];
    let yaw = Math.atan2(aimX - pos[0], 15.2 - pos[2]);
    let pitch = Math.atan2(aimY - pos[1], 15.2 - pos[2]);
    // on lève le téléphone au début, on le baisse à la fin (le sol, des pieds)
    pitch -= 0.9 * (1 - smooth(0.0, 1.0, t)) + 0.75 * smooth(40.4, 41.6, t) + 0.12 * smooth(37.0, 38.0, t) * (1 - smooth(40.4, 41.0, t));
    yaw += 0.25 * smooth(40.4, 41.6, t);
    let zoom = 2.0;
    if (t > 14.3) zoom = lerp(2.0, 1.5, smooth(14.3, 14.9, t));
    if (t > 16.8) zoom = lerp(1.5, 2.9, smooth(16.8, 17.6, t));
    if (t > 36.3) zoom = lerp(2.9, 1.4, smooth(36.3, 37.2, t));
    // mise au point : d’abord sur une tête proche, puis la scène ; elle pompe quand on zoome ou qu’on bouge
    let focus = lerp(1.4, 12.0, smooth(1.0, 2.0, t));
    const hunt = (a, b) => (t > a && t < b ? Math.sin(((t - a) / (b - a)) * Math.PI) : 0);
    focus = focus / (1 + 2.5 * hunt(14.3, 15.3) + 1.8 * hunt(25.5, 26.3) + 3.0 * hunt(36.4, 37.3));
    if (t > 40.4) focus = 1.2;
    const aper = 0.0035 * zoom;
    // exposition automatique : surexposée au départ, s’adapte ; brûle un peu dans la poursuite
    const exp = 1.0 * (1 + 1.6 * (1 - smooth(0.4, 2.2, t))) * (1 + 0.15 * Math.sin(t * 0.7)) * (1 + 0.8 * smooth(40.6, 41.6, t));
    return { pos, M: PARTY.camMat(yaw + S.yaw, pitch + S.pitch, S.roll), fov: lens(zoom), focus, aper, exp, zoom };
  }

  function uniforms(t, seed) {
    const cam = camera(t);
    const spots = new Float32Array(32), dirs = new Float32Array(32), cols = new Float32Array(24);
    const set = (i, p, target, c, I, cosA) => {
      const d = [target[0] - p[0], target[1] - p[1], target[2] - p[2]];
      const l = Math.hypot(...d);
      spots.set([...p, I], i * 4); dirs.set([d[0] / l, d[1] / l, d[2] / l, cosA], i * 4); cols.set(c, i * 3);
    };
    // poursuite chaude sur le pupitre (elle suit Max quand il arrive)
    const fx = t < 17.5 ? 1.3 : lerp(1.3, 0.4, smooth(17.5, 18.5, t));
    set(0, [0.3, 6.0, -4.2], [fx, 1.6, 15.2], [1.0, 0.86, 0.7], 1500, 0.9975);
    // PAR LED de la face (violet, rose, bleu, ambre)
    set(1, [-3.2, 4.6, 13.0], [-1.5, 0.8, 17.0], [0.55, 0.12, 1.0], 22, 0.93);
    set(2, [3.2, 4.6, 13.0], [1.8, 0.8, 17.0], [1.0, 0.15, 0.55], 22, 0.93);
    set(3, [-1.2, 4.6, 13.2], [0.5, 2.5, 18.4], [0.2, 0.35, 1.0], 18, 0.94);
    set(4, [1.2, 4.6, 13.2], [-0.5, 2.5, 18.4], [1.0, 0.55, 0.15], 14, 0.94);
    // lyres qui balaient la salle (faisceaux dans la brume)
    const sw = t * 0.45;
    set(5, [-4.3, 2.9, 15.6], [-1.0 + 4.0 * Math.sin(sw), 0.0, 6.0 + 2.0 * Math.cos(sw * 1.3)], [0.45, 0.2, 1.0], 60, 0.992);
    set(6, [4.3, 2.9, 15.6], [1.0 - 4.0 * Math.sin(sw + 1.0), 0.0, 6.0 + 2.0 * Math.cos(sw * 1.1)], [0.2, 0.4, 1.0], 60, 0.992);
    // contre-jour ambré derrière le pupitre
    set(7, [0.8, 1.2, 18.3], [0.8, 2.0, 12.0], [1.0, 0.6, 0.25], 5, 0.9);
    const J = [pdg(t), maxJ(t), secu(t, 0), secu(t, 1)];
    const on = J.map((j) => (j ? 1 : 0));
    const arr = (j) => { const f = new Float32Array(48); if (j) f.set(j.flat()); else f.fill(-50); return f; };
    const props = new Float32Array(16);
    // le micro : dans la main du PDG, puis dans celle de Max
    const micHolder = t > 18.3 && t < 30.6 ? J[1] : t <= 18.3 && t > 3.6 ? J[0] : null;
    if (micHolder) props.set([...micHolder[9], 1], 0);
    return {
      uCam: cam.pos, uCamR: cam.M, uFovY: cam.fov, uT: t, uSeed: seed,
      uSpotP: spots, uSpotD: dirs, uSpotC: cols,
      uHaze: 0.32, uAmb: 0.025, uBall: 0.35, uBallSpin: t * 0.25, uFloor: 0.35, uFloorBeat: 0, uChand: 0.18,
      uCrowd: 1, uCrowdZ0: 3.9, uCrowdZ1: 13.4, uCrowdX: 4.6, uCrowdPhones: 0.12, uStrobe: 0,
      uJ0: arr(J[0]), uJ1: arr(J[1]), uJ2: arr(J[2]), uJ3: arr(J[3]), uFigOn: on,
      ...PARTY.castUniforms(["pdg", "max", "secu", "secu"]),
      uProp: props, uFount: [-7.4, 0.9, 6.0, 0.0], uBucket: [0, 0, 0, 0], uDebug: window.__debug || 0,
      _cam: cam,
    };
  }

  // ——— sous-titres « façon LinkedIn » incrustés dans l’image : gros texte blanc sur fond, mot par mot
  // (le texte vient de assets/cues.js ; la piste WebVTT reste produite à part par build.mjs)
  function captions(t) {
    const cues = window.CUES || [];
    const c = cues.find((q) => q.text && t >= q.t0 && t <= Math.max(q.t1, q.t0 + 1.2) + 0.25);
    if (!c) return;
    const clean = c.text.replace(/…/g, "…");
    const words = clean.split(/\s+/);
    const span = Math.max(c.t1, c.t0 + 1.2) - c.t0;
    const n = Math.min(words.length, Math.floor(((t - c.t0) / (span * 0.9)) * words.length) + 1);
    const shown = words.slice(0, n);
    octx.save();
    const fs = 46;
    octx.font = `800 ${fs}px Inter, "Helvetica Neue", Arial, sans-serif`;
    octx.textBaseline = "middle";
    const maxW = W - 56;
    const lines = [[]];
    let cur = 0;
    for (let i = 0; i < words.length; i++) {
      // la mise en page est calculée sur la phrase entière : les mots ne sautent pas de ligne en apparaissant
      const w = octx.measureText(words[i] + " ").width;
      if (cur + w > maxW && lines[lines.length - 1].length) { lines.push([]); cur = 0; }
      lines[lines.length - 1].push(i); cur += w;
    }
    const lh = fs + 18, y0 = 640 - ((lines.length - 1) * lh) / 2;
    lines.forEach((idxs, li) => {
      const vis = idxs.filter((i) => i < n);
      if (!vis.length) return;
      const lw = octx.measureText(idxs.map((i) => words[i]).join(" ")).width;
      let x = (W - lw) / 2;
      const y = y0 + li * lh;
      octx.fillStyle = "rgba(10,10,12,0.78)";
      const vw = octx.measureText(vis.map((i) => words[i]).join(" ")).width;
      octx.beginPath(); octx.roundRect((W - lw) / 2 - 14, y - lh / 2 + 2, vw + 28, lh - 4, 10); octx.fill();
      for (const i of idxs) {
        const ww = octx.measureText(words[i]).width;
        if (i < n) {
          if (i === n - 1) { octx.fillStyle = "#0a66c2"; octx.beginPath(); octx.roundRect(x - 6, y - fs / 2 - 3, ww + 12, fs + 6, 8); octx.fill(); }
          octx.fillStyle = "#ffffff"; octx.textAlign = "left"; octx.fillText(words[i], x, y + 1);
        }
        x += ww + octx.measureText(" ").width;
      }
    });
    octx.restore();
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
      const N = 3, shutter = 1 / 50;
      const src = party.render((k) => uniforms(t - shutter / 2 + (k * shutter) / (N - 1), seed), N);
      const cam = uniforms(t, seed)._cam;
      phone.process(src, {
        exp: cam.exp * 0.85, seed, focus: cam.focus, aper: cam.aper, maxR: 12, noise: 1.6, sat: 1.18, ghost: 0.35,
        sharp: 0.55, vig: 0.3, lift: 0.015, thr: 1.2, wb: [1.0, 0.96, 1.04], flareTilt: 0.01 * Math.sin(t),
      });
      octx.drawImage(cv, 0, 0);
      captions(t);
      return out;
    },
  };
})();
