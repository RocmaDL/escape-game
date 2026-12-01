/* Kit de personnages et d’outils pour les vidéos de « L’Afterwork » (Canvas 2D).
 * Même style « flat cartoon » que les images de B1 (media/out/*.webp) : têtes rondes,
 * corps arrondis, couleurs pleines. Tout est fonction du temps t : rendu déterministe
 * (HyperFrames cherche chaque image indépendamment). */
(function () {
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const ease = {
    io: (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2),
    out: (u) => 1 - Math.pow(1 - u, 3),
    in: (u) => u * u * u,
    back: (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); },
  };
  function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  /** Bruit de valeur 1D lissé, dans [-1, 1]. */
  function noise1(x, seed = 0) {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return (hash(i + seed * 101.3) * (1 - u) + hash(i + 1 + seed * 101.3) * u) * 2 - 1;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const SKIN = "#f2c9a0", SKIN_D = "#e0b088", INK = "#2a1e2e";
  const HAIR = { max: "#5a3a22", gaetan: "#8a6236", pdg: "#b9b9bd", mc: "#c9c4cc", enzo: "#1d1820", jojo: "#2b2230", kelly: "#e8c060" };

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function limb(ctx, x0, y0, x1, y1, w, color) {
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  function dot(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  // direction d’un membre : angle depuis la verticale basse, positif = vers l’extérieur du côté sgn
  const dir = (sgn, a) => [sgn * Math.sin(a), Math.cos(a)];

  /**
   * Dessine un personnage, pieds en (x, y), échelle s (1 ≈ 290 px de haut).
   * p : { top, pants, tie, apron, robe, hair, eyes, mouth, open (0–1), blink (0–1), browAngry,
   *       armL:[a,b], armR:[a,b], legL:[a,b], legR:[a,b], lean, headTilt, bob, prop:{hand:'R'|'L', kind:'mic'|'bat'|'phone', ang},
   *       bandana (cravate nouée sur le front), sweat, blush, flip }
   */
  function person(ctx, x, y, s, p) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s * (p.flip ? -1 : 1), s);
    ctx.rotate(p.lean || 0);
    ctx.translate(0, -(p.bob || 0));
    const top = p.top || "#333";
    const pants = p.pants || "#2a2d3a";
    // ombre au sol
    ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = "#000";
    ctx.beginPath(); ctx.ellipse(0, (p.bob || 0), 52, 9, 0, 0, TAU); ctx.fill(); ctx.restore();
    // jambes
    const hipY = -100;
    const legs = [[-1, p.legL || [0.05, 0]], [1, p.legR || [0.05, 0]]];
    for (const [sg, [a, b]] of legs) {
      const hx = sg * 17;
      const [dx, dy] = dir(sg, a);
      const kx = hx + dx * 52, ky = hipY + dy * 52;
      const [ex, ey] = dir(sg, a + b);
      const fx = kx + ex * 50, fy = ky + ey * 50;
      limb(ctx, hx, hipY, kx, ky, 24, pants);
      limb(ctx, kx, ky, fx, fy, 22, pants);
      ctx.fillStyle = p.shoes || "#1b1b22";
      ctx.beginPath(); ctx.ellipse(fx + sg * 8, fy + 2, 16, 8, 0, 0, TAU); ctx.fill();
    }
    // robe de chambre (longue)
    if (p.robe) {
      ctx.fillStyle = top;
      ctx.beginPath();
      ctx.moveTo(-40, -205); ctx.lineTo(40, -205); ctx.lineTo(52, -30); ctx.lineTo(-52, -30); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.18)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -200); ctx.lineTo(6, -32); ctx.stroke();
      ctx.fillStyle = p.robeBelt || "#8a7aa8"; ctx.fillRect(-44, -120, 88, 9);
    }
    // buste
    ctx.fillStyle = top;
    rrect(ctx, -40, -212, 80, 120, 22); ctx.fill();
    if (p.apron) {
      ctx.fillStyle = "#f7f5ef"; rrect(ctx, -32, -168, 64, 80, 8); ctx.fill();
      ctx.fillStyle = "#b5242a"; ctx.font = "bold 13px Inter, Arial, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("La Famiglia", 0, -140);
    }
    if (p.tie) {
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(-14, -212); ctx.lineTo(14, -212); ctx.lineTo(0, -196); ctx.fill();
      ctx.fillStyle = p.tie;
      ctx.beginPath(); ctx.moveTo(-6, -206); ctx.lineTo(6, -206); ctx.lineTo(11, -150); ctx.lineTo(0, -136); ctx.lineTo(-11, -150); ctx.closePath(); ctx.fill();
    }
    // bras
    const arms = [[-1, p.armL || [0.18, 0.05], "L"], [1, p.armR || [0.18, 0.05], "R"]];
    for (const [sg, [a, b], side] of arms) {
      const sx = sg * 33, sy = -198;
      const [dx, dy] = dir(sg, a);
      const ex = sx + dx * 50, ey = sy + dy * 50;
      const [fx2, fy2] = dir(sg, a + b);
      const hx = ex + fx2 * 46, hy = ey + fy2 * 46;
      limb(ctx, sx, sy, ex, ey, 19, p.sleeve || top);
      limb(ctx, ex, ey, hx, hy, 17, p.sleeve || top);
      if (p.prop && p.prop.hand === side) prop(ctx, hx, hy, p.prop, Math.atan2(fy2, fx2));
      dot(ctx, hx, hy, 11, SKIN);
    }
    // cou + tête
    ctx.fillStyle = SKIN_D; ctx.fillRect(-9, -222, 18, 16);
    ctx.save();
    ctx.translate(0, -250);
    ctx.rotate(p.headTilt || 0);
    head(ctx, p);
    ctx.restore();
    ctx.restore();
  }

  function prop(ctx, hx, hy, pr, ang) {
    ctx.save();
    ctx.translate(hx, hy);
    if (pr.kind === "mic") {
      ctx.rotate(pr.ang != null ? pr.ang : -Math.PI / 2);
      ctx.fillStyle = "#222"; rrect(ctx, -5, -4, 40, 10, 4); ctx.fill();
      dot(ctx, 42, 1, 10, "#555"); dot(ctx, 40, -2, 4, "#888");
    } else if (pr.kind === "bat") {
      ctx.rotate(pr.ang != null ? pr.ang : ang);
      ctx.fillStyle = pr.color || "#cfcfd4";
      ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(120, -11); ctx.arc(120, 0, 11, -Math.PI / 2, Math.PI / 2); ctx.lineTo(-6, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#333"; ctx.fillRect(-12, -5, 14, 10);
    } else if (pr.kind === "phone") {
      ctx.rotate(pr.ang || 0);
      ctx.fillStyle = "#111"; rrect(ctx, -8, -30, 16, 30, 3); ctx.fill();
      ctx.fillStyle = pr.lit ? "#bfe3ff" : "#333"; ctx.fillRect(-6, -27, 12, 22);
    } else if (pr.kind === "glass") {
      ctx.fillStyle = "rgba(255,240,180,.85)"; ctx.fillRect(-7, -26, 14, 22);
    }
    ctx.restore();
  }

  function head(ctx, p) {
    const hair = p.hair || "max";
    const hc = HAIR[hair] || "#333";
    // cheveux arrière
    if (hair === "kelly") { ctx.fillStyle = hc; rrect(ctx, -42, -30, 84, 80, 30); ctx.fill(); }
    if (hair === "mc") { dot(ctx, 0, -44, 18, hc); }
    // oreilles
    dot(ctx, -37, 4, 8, SKIN_D); dot(ctx, 37, 4, 8, SKIN_D);
    dot(ctx, 0, 0, 37, SKIN);
    // cheveux
    ctx.fillStyle = hc;
    if (hair === "pdg") {
      ctx.beginPath(); ctx.ellipse(-34, -2, 7, 13, 0.2, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(34, -2, 7, 13, -0.2, 0, TAU); ctx.fill();
    } else if (hair === "bald") {
      // rien
    } else if (hair === "mc") {
      ctx.beginPath(); ctx.arc(0, -2, 38, Math.PI + 0.15, -0.15); ctx.closePath(); ctx.fill();
      // bigoudis roses
      for (const [cx, cy] of [[-22, -26], [0, -34], [22, -26]]) { ctx.fillStyle = "#f29bc0"; rrect(ctx, cx - 9, cy - 6, 18, 12, 5); ctx.fill(); }
    } else if (hair === "enzo") {
      ctx.beginPath(); ctx.arc(0, -4, 38, Math.PI + 0.2, -0.2); ctx.closePath(); ctx.fill();
      for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(k * 10 - 7, -30); ctx.lineTo(k * 10 + 3, -52 + Math.abs(k) * 3); ctx.lineTo(k * 10 + 9, -30); ctx.fill(); }
    } else if (hair === "jojo") {
      ctx.beginPath(); ctx.arc(0, -4, 39, Math.PI + 0.1, -0.1); ctx.closePath(); ctx.fill();
      for (let k = -2; k <= 2; k++) dot(ctx, k * 14, -34, 11, hc);
    } else if (hair === "kelly") {
      ctx.beginPath(); ctx.arc(0, -4, 39, Math.PI + 0.05, -0.05); ctx.closePath(); ctx.fill();
    } else {
      // max / gaetan : calotte + mèche
      ctx.beginPath(); ctx.arc(0, -3, 38, Math.PI + 0.12, -0.12); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-30, -18); ctx.quadraticCurveTo(-4, -2, hair === "gaetan" ? 26 : 10, -22); ctx.lineTo(10, -34); ctx.fill();
    }
    if (p.bandana) {
      ctx.fillStyle = p.bandana;
      ctx.fillRect(-40, -24, 80, 13);
      ctx.beginPath(); ctx.moveTo(36, -22); ctx.lineTo(58, -6 + (p.bandanaFlap || 0)); ctx.lineTo(54, 4 + (p.bandanaFlap || 0)); ctx.lineTo(34, -12); ctx.fill();
      ctx.beginPath(); ctx.moveTo(36, -18); ctx.lineTo(52, 12 + (p.bandanaFlap || 0) * 0.6); ctx.lineTo(44, 14); ctx.lineTo(33, -10); ctx.fill();
    }
    face(ctx, p);
  }

  function face(ctx, p) {
    const eyes = p.eyes || "dot";
    const bl = p.blink || 0;
    ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineCap = "round";
    for (const sg of [-1, 1]) {
      const ex = sg * 13, ey = 0;
      if (eyes === "happy") {
        ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(ex, ey + 3, 6, Math.PI + 0.3, -0.3); ctx.stroke();
      } else if (eyes === "closed" || bl > 0.6) {
        ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ex - 6, ey); ctx.lineTo(ex + 6, ey); ctx.stroke();
      } else if (eyes === "wide") {
        dot(ctx, ex, ey, 8, "#fff"); dot(ctx, ex, ey, 4, INK);
      } else {
        ctx.beginPath(); ctx.ellipse(ex, ey, 4.2, 5.2 * (1 - bl), 0, 0, TAU); ctx.fill();
      }
      if (eyes === "angry" || p.browAngry) {
        ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ex - sg * 9, ey - 14); ctx.lineTo(ex + sg * 7, ey - 7); ctx.stroke();
      } else if (eyes === "wide" || p.browUp) {
        ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ex - 7, ey - 16); ctx.lineTo(ex + 7, ey - 17); ctx.stroke();
      } else if (eyes === "sad") {
        ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ex - sg * 8, ey - 9); ctx.lineTo(ex + sg * 6, ey - 13); ctx.stroke();
      }
    }
    if (p.shades) { ctx.fillStyle = "#0b0b0f"; rrect(ctx, -26, -8, 22, 14, 5); ctx.fill(); rrect(ctx, 4, -8, 22, 14, 5); ctx.fill(); ctx.fillRect(-6, -4, 12, 3); }
    if (p.blush) { ctx.save(); ctx.globalAlpha = 0.35; dot(ctx, -22, 12, 7, "#e5606a"); dot(ctx, 22, 12, 7, "#e5606a"); ctx.restore(); }
    const o = clamp(p.open || 0, 0, 1);
    const m = p.mouth || "smile";
    ctx.fillStyle = "#7a2230";
    if (o > 0.05) {
      ctx.beginPath(); ctx.ellipse(0, 18, 7 + o * 5, 3 + o * 10, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = "#e98a95"; ctx.beginPath(); ctx.ellipse(0, 22 + o * 4, 5 + o * 2, 2 + o * 3, 0, 0, Math.PI); ctx.fill();
    } else if (m === "smile" || m === "grin") {
      ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(0, 10, m === "grin" ? 13 : 10, 0.35, Math.PI - 0.35); ctx.stroke();
      if (m === "grin") { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, 10, 12, 0.4, Math.PI - 0.4); ctx.closePath(); ctx.fill(); }
    } else if (m === "o") {
      ctx.beginPath(); ctx.ellipse(0, 19, 6, 8, 0, 0, TAU); ctx.fill();
    } else if (m === "sad") {
      ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(0, 28, 9, Math.PI + 0.5, -0.5); ctx.stroke();
    } else {
      ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(-8, 18); ctx.lineTo(8, 18); ctx.stroke();
    }
    if (p.sweat) { ctx.fillStyle = "#9fd8ff"; ctx.beginPath(); ctx.ellipse(32, -16, 4, 7, 0, 0, TAU); ctx.fill(); }
  }

  /** Silhouette de tête/épaules (public au premier plan). */
  function crowdHead(ctx, x, y, s, color, hairColor) {
    ctx.fillStyle = color;
    rrect(ctx, x - 60 * s, y - 10 * s, 120 * s, 140 * s, 50 * s); ctx.fill();
    dot(ctx, x, y - 40 * s, 38 * s, color);
    if (hairColor) { ctx.fillStyle = hairColor; ctx.beginPath(); ctx.arc(x, y - 44 * s, 39 * s, Math.PI, 0); ctx.fill(); }
  }

  /** Une réplique est-elle en train d’être dite ? Retourne l’ouverture de bouche (0–1). */
  function talk(t, who) {
    const C = window.CUES || [];
    for (const c of C) {
      if (c.who !== who || t < c.t0 || t > c.t1) continue;
      const i = Math.floor((t - c.t0) * 30);
      const v = c.env[i] || 0;
      return clamp(v * 1.3, 0, 1) * (0.6 + 0.4 * Math.abs(Math.sin(t * 23)));
    }
    return 0;
  }
  function blink(t, seed) {
    const period = 3.1 + hash(seed) * 2.2;
    const ph = ((t + hash(seed + 7) * period) % period);
    return ph < 0.12 ? 1 - Math.abs(ph - 0.06) / 0.06 : 0;
  }

  /** Sous-titre actif à t (affichage prolongé pour la lisibilité). */
  function activeCue(t, filter) {
    const C = (window.CUES || []).filter(filter || (() => true));
    for (let k = 0; k < C.length; k++) {
      const c = C[k];
      const next = C[k + 1] ? C[k + 1].t0 : 1e9;
      const end = Math.min(next - 0.05, Math.max(c.t1 + 0.7, c.t0 + 1.8));
      if (t >= c.t0 && t < end) return { cue: c, age: t - c.t0, left: end - t };
    }
    return null;
  }

  function wrap(ctx, text, maxW) {
    const words = text.split(" ");
    const lines = [];
    let cur = "";
    for (const w of words) {
      const tryL = cur ? cur + " " + w : w;
      if (ctx.measureText(tryL).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tryL;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  /**
   * Sous-titres incrustés. style : "social" (gros, blanc sur pastille noire, mot actif en jaune, pop),
   * "sdh" (sobre, fond noir translucide), "cam" (monospace).
   */
  function caption(ctx, W, H, a, style = "social", opts = {}) {
    if (!a) return;
    const { cue, age, left } = a;
    const size = opts.size || (style === "social" ? 34 : 26);
    const font = style === "cam" ? `bold ${size}px "IBM Plex Mono", "Space Mono", monospace` : `900 ${size}px Inter, Arial, sans-serif`;
    ctx.save();
    ctx.font = font;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const maxW = W - 90;
    const lines = wrap(ctx, cue.text, maxW);
    const lh = size * 1.28;
    const y0 = (opts.y || H * 0.78) - ((lines.length - 1) * lh) / 2;
    const fadeIn = clamp(age / 0.12, 0, 1), fadeOut = clamp(left / 0.15, 0, 1);
    ctx.globalAlpha = Math.min(fadeIn, fadeOut);
    const pop = style === "social" ? 0.85 + 0.15 * ease.back(clamp(age / 0.22, 0, 1)) : 1;
    ctx.translate(W / 2, y0);
    ctx.scale(pop, pop);
    // progression mot à mot (karaoké)
    const words = cue.text.split(" ");
    const dur = Math.max(0.3, cue.t1 - cue.t0);
    const said = style === "social" && cue.env && cue.env.length ? Math.floor(clamp(age / dur, 0, 1) * words.length + 0.5) : words.length;
    let wi = 0;
    lines.forEach((ln, i) => {
      const y = i * lh;
      const w = ctx.measureText(ln).width;
      ctx.fillStyle = style === "social" ? "rgba(0,0,0,.82)" : "rgba(0,0,0,.62)";
      rrect(ctx, -w / 2 - 14, y - lh / 2 + 2, w + 28, lh - 2, style === "social" ? 12 : 6); ctx.fill();
      // mot par mot
      let x = -w / 2;
      ctx.textAlign = "left";
      for (const word of ln.split(" ")) {
        const ww = ctx.measureText(word + " ").width;
        ctx.fillStyle = style === "social" && wi < said && wi === said - 1 ? "#ffd60a" : "#fff";
        if (style === "social") { ctx.lineWidth = 5; ctx.strokeStyle = "#000"; ctx.strokeText(word, x, y + 1); }
        ctx.fillText(word, x, y + 1);
        x += ww; wi++;
      }
      ctx.textAlign = "center";
    });
    ctx.restore();
  }

  /** Grain + vignette (léger) par-dessus l’image. */
  function grain(ctx, W, H, t, amount = 0.06, cell = 3, seed = 1) {
    const r = mulberry32(Math.floor(t * 30) * 7919 + seed);
    ctx.save();
    for (let y = 0; y < H; y += cell * 6) {
      for (let x = 0; x < W; x += cell * 6) {
        const v = r();
        ctx.fillStyle = v > 0.5 ? `rgba(255,255,255,${amount * (v - 0.5) * 2})` : `rgba(0,0,0,${amount * (0.5 - v) * 2})`;
        ctx.fillRect(x + r() * cell * 5, y + r() * cell * 5, cell * 2, cell * 2);
      }
    }
    ctx.restore();
  }
  function vignette(ctx, W, H, strength = 0.55) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, `rgba(0,0,0,${strength})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  /** Caméra « téléphone à la main » : tremblement composé (bruit lissé), en px et radians. */
  function handheld(t, amp = 1, seed = 3) {
    return {
      x: (noise1(t * 1.3, seed) * 10 + noise1(t * 7.1, seed + 1) * 2.5) * amp,
      y: (noise1(t * 1.1, seed + 2) * 8 + noise1(t * 6.3, seed + 3) * 2.2) * amp,
      r: (noise1(t * 0.9, seed + 4) * 0.012 + noise1(t * 5.2, seed + 5) * 0.004) * amp,
    };
  }

  /** Dessine `draw(ctx)` dans un tampon puis le colle avec flou (mise au point) et flou de bougé directionnel. */
  function compose(ctx, buf, W, H, draw, { blur = 0, motion = [0, 0], exposure = 1 } = {}) {
    const b = buf.getContext("2d");
    b.save(); b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, W, H); draw(b); b.restore();
    ctx.save();
    ctx.filter = `${blur > 0.2 ? `blur(${blur.toFixed(2)}px) ` : ""}brightness(${exposure.toFixed(3)})`;
    const [mx, my] = motion;
    const mag = Math.hypot(mx, my);
    if (mag > 1.5) {
      const n = 5;
      for (let k = 0; k < n; k++) {
        ctx.globalAlpha = k === 0 ? 1 : 1 / (k + 1);
        const u = k / (n - 1) - 0.5;
        ctx.drawImage(buf, u * mx, u * my);
      }
    } else ctx.drawImage(buf, 0, 0);
    ctx.restore();
  }

  window.Toon = { TAU, clamp, lerp, seg, ease, hash, noise1, mulberry32, rrect, dot, limb, person, prop, crowdHead, talk, blink, activeCue, caption, grain, vignette, handheld, compose, wrap, SKIN };

  /** Branchement HyperFrames : un canvas plein cadre redessiné à chaque `hf-seek`, + timeline GSAP vide de la bonne durée. */
  window.mountScene = function (id, duration, render) {
    const cv = document.getElementById("cv");
    const ctx = cv.getContext("2d");
    const draw = (t) => { ctx.setTransform(1, 0, 0, 1, 0, 0); render(ctx, Math.max(0, Math.min(duration - 1e-3, t))); };
    window.addEventListener("hf-seek", (e) => draw(e.detail.time));
    window.__renderAt = draw;
    const tl = gsap.timeline({ paused: true, onUpdate: () => draw(tl.time()) });
    tl.set({}, {}, duration);
    window.__timelines = window.__timelines || {};
    window.__timelines[id] = tl;
    draw(0);
  };
})();
