/* Squelettes simplifiés (16 articulations) pour les personnes des vidéos.
 * Une pose = des angles ; rig() renvoie les positions monde que les shaders habillent en capsules.
 * Ordre : 0 tête, 1 cou, 2 poitrine, 3 bassin, 4-6 épaule/coude/main gauches, 7-9 droits,
 *         10-12 hanche/genou/cheville gauches, 13-15 droits.
 * Repère local : x à droite du personnage, y en haut, z devant lui. */
(function () {
  const v = (x, y, z) => [x, y, z];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  // rotation autour de x (avant/arrière), puis z (côté) : membre de longueur L pendant vers le bas
  function limb(L, pitch, roll = 0) {
    // pitch > 0 : vers l’avant (z+) ; roll > 0 : vers l’extérieur (x+ pour la droite)
    const y = -L * Math.cos(pitch) * Math.cos(roll);
    const z = L * Math.sin(pitch) * Math.cos(roll);
    const x = L * Math.sin(roll);
    return [x, y, z];
  }
  function rotY(p, a) { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; }
  function rotX(p, a) { const c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; }
  function rotZ(p, a) { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; }

  /**
   * o : { h (taille), pelvisY (hauteur du bassin, défaut ≈ 0,53 h), lean (buste vers l’avant, rad), side (roulis du buste),
   *       twist (rotation du buste), head (inclinaison de la tête),
   *       legL/legR : [cuisse, genou] (rad, cuisse > 0 vers l’avant, genou ≥ 0 plie), legSpread,
   *       armL/armR : [épaule avant, épaule écart, coude], ou handL/handR : position locale imposée }
   */
  function pose(o) {
    const h = o.h || 1.78;
    const k = h / 1.78;
    const pel = [0, o.pelvisY ?? 0.95 * k, 0];
    const lean = o.lean || 0, side = o.side || 0, twist = o.twist || 0;
    const up = (p) => rotY(rotZ(rotX(p, lean), side), twist);
    const chest = add(pel, up([0, 0.43 * k, 0]));
    const neck = add(pel, up([0, 0.6 * k, 0.01]));
    const head = add(pel, up(add([0, 0.74 * k, 0.02], rotX([0, 0.0, 0.0], o.head || 0))));
    const headP = add(neck, rotX(up([0, 0.14 * k, 0.015]), (o.head || 0)));
    const sh = 0.2 * k;
    const shL = add(pel, up([-sh, 0.56 * k, 0])), shR = add(pel, up([sh, 0.56 * k, 0]));
    const arm = (s, a, hand) => {
      const shp = s < 0 ? shL : shR;
      if (hand) {
        // main imposée : coude placé par une petite IK (vers l’extérieur et l’arrière)
        const tgt = hand;
        const d = Math.hypot(tgt[0] - shp[0], tgt[1] - shp[1], tgt[2] - shp[2]);
        const L1 = 0.3 * k, L2 = 0.28 * k;
        const dd = Math.min(d, L1 + L2 - 1e-3);
        const a1 = Math.acos(clamp((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), -1, 1));
        const dir = mul([tgt[0] - shp[0], tgt[1] - shp[1], tgt[2] - shp[2]], 1 / Math.max(d, 1e-4));
        let pole = [s * 0.6, -0.5, -0.6];
        // composante de pole orthogonale à dir
        const dp = pole[0] * dir[0] + pole[1] * dir[1] + pole[2] * dir[2];
        pole = [pole[0] - dir[0] * dp, pole[1] - dir[1] * dp, pole[2] - dir[2] * dp];
        const pl = Math.hypot(...pole) || 1;
        pole = mul(pole, 1 / pl);
        const elb = add(shp, add(mul(dir, L1 * Math.cos(a1)), mul(pole, L1 * Math.sin(a1))));
        const hd = add(shp, mul(dir, dd));
        return [shp, elb, hd];
      }
      const [fw, out, el] = a || [0.1, 0.08, 0.2];
      const u = rotY(rotZ(rotX(limb(0.3 * k, fw, s * out), lean), side), twist);
      const elb = add(shp, u);
      const f = rotY(rotZ(rotX(limb(0.28 * k, fw + el, s * out * 0.6), lean), side), twist);
      return [shp, elb, add(elb, f)];
    };
    const [sL, eL, hL] = arm(-1, o.armL, o.handL);
    const [sR, eR, hR] = arm(1, o.armR, o.handR);
    const hipW = 0.1 * k;
    const leg = (s, a) => {
      const [th, kn] = a || [0, 0];
      const hip = add(pel, [s * hipW, -0.02 * k, 0]);
      const spread = (o.legSpread || 0.03) * s;
      const knee = add(hip, limb(0.45 * k, th, spread));
      const ank = add(knee, limb(0.44 * k, th - kn, spread * 0.5));
      return [hip, knee, ank];
    };
    const [hipL, kneeL, ankL] = leg(-1, o.legL);
    const [hipR, kneeR, ankR] = leg(1, o.legR);
    void head;
    return [headP, neck, chest, pel, sL, eL, hL, sR, eR, hR, hipL, kneeL, ankL, hipR, kneeR, ankR];
  }

  /** Marche : phase φ (rad), amplitude a (0..1), ivresse (balancement latéral). */
  function walk(phi, a = 1, drunk = 0, h = 1.78) {
    const s = Math.sin(phi), c = Math.cos(phi);
    const k = h / 1.78;
    return {
      h,
      pelvisY: (0.95 - 0.025 * a * Math.abs(c)) * k,
      lean: 0.05 * a + 0.04 * drunk * Math.sin(phi * 0.5),
      side: 0.05 * drunk * Math.sin(phi * 0.5 + 0.7),
      legL: [0.42 * a * s, 0.55 * a * Math.max(0, -c) + 0.08],
      legR: [-0.42 * a * s, 0.55 * a * Math.max(0, c) + 0.08],
      armL: [-0.35 * a * s, 0.1 + 0.05 * drunk, 0.25],
      armR: [0.35 * a * s, 0.1 + 0.05 * drunk, 0.25],
    };
  }

  /** Place une pose (repère local) dans le monde : position au sol, cap (yaw, rad), hauteur du sol. */
  function place(J, x, y, z, yaw) {
    return J.map((p) => { const r = rotY(p, yaw); return [r[0] + x, r[1] + y, r[2] + z]; });
  }
  /** Mélange deux poses articulation par articulation. */
  function blend(A, B, t) { return A.map((p, i) => lerp3(p, B[i], t)); }
  /** Couché sur le dos, tête vers `dir` (local), à plat. */
  function lying(h = 1.78, roll = 0) {
    const k = h / 1.78;
    const z = (d) => d * k;
    const y0 = 0.12 * k;
    const P = [
      [0, y0, z(0.82)], [0, y0, z(0.68)], [0, y0 + 0.02, z(0.45)], [0, y0, z(0.02)],
      [-0.2 * k, y0, z(0.6)], [-0.45 * k, y0, z(0.75)], [-0.62 * k, y0 - 0.03, z(0.88)],
      [0.2 * k, y0, z(0.6)], [0.38 * k, y0, z(0.35)], [0.42 * k, y0 - 0.03, z(0.1)],
      [-0.1 * k, y0, 0], [-0.2 * k, y0 + 0.06, z(-0.42)], [-0.18 * k, y0 - 0.02, z(-0.86)],
      [0.1 * k, y0, 0], [0.12 * k, y0, z(-0.45)], [0.22 * k, y0 - 0.02, z(-0.88)],
    ];
    return P.map((p) => rotZ(p, roll));
  }

  window.RIG = { pose, walk, place, blend, lying, rotY, rotX, rotZ, add, mul, lerp, lerp3, clamp, smooth };
})();
