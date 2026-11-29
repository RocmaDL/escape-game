// Kit commun des images de « L’Afterwork » (agent B1).
// Une page = une scène SVG (dessinée avec cast.js / props.js), rastérisée dans un <canvas>,
// puis « développée » comme une photo de téléphone : flash, tonalité, flou, aberration,
// bruit de capteur, vignettage, compression. Les textes d’interface (OSD, horodatage)
// passent par K.overlay() en HTML net par-dessus.
(function () {
  const K = (window.K = {});
  let uid = 0;
  K.id = (p = "k") => `${p}${++uid}`;
  K.esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  // Générateur pseudo-aléatoire reproductible (même rendu à chaque fois).
  K.rng = function (seed = 1) {
    let s = seed >>> 0 || 1;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  };

  // ——— Définitions partagées (motifs, filtres)
  K.defs = () => `
<pattern id="leopard" width="46" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">
  <rect width="46" height="46" fill="#d9a03f"/>
  <g fill="none" stroke="#3a210c" stroke-width="4.5" stroke-linecap="round">
    <path d="M6 8 q5 -5 10 0 M10 17 q-6 0 -6 -6"/><path d="M30 6 q6 2 4 9 M26 12 q-3 -5 2 -8"/>
    <path d="M22 30 q6 -4 11 1 M24 38 q-6 -2 -4 -8"/><path d="M40 28 q4 4 0 10"/><path d="M4 34 q6 2 4 9"/>
  </g>
  <g fill="#5a3412"><circle cx="11" cy="12" r="2.6"/><circle cx="30" cy="11" r="2.4"/><circle cx="27" cy="34" r="2.6"/><circle cx="8" cy="39" r="2"/></g>
</pattern>
<pattern id="sequins" width="14" height="12" patternUnits="userSpaceOnUse">
  <rect width="14" height="12" fill="#d4278a"/>
  <circle cx="3.5" cy="3" r="3.2" fill="#ff5fb8"/><circle cx="10.5" cy="9" r="3.2" fill="#f0409f"/>
  <circle cx="2.6" cy="2.2" r="1.1" fill="#ffe3f4"/><circle cx="9.6" cy="8.2" r=".9" fill="#ffd0ec"/>
</pattern>
<pattern id="sequinsGold" width="14" height="12" patternUnits="userSpaceOnUse">
  <rect width="14" height="12" fill="#b8862b"/><circle cx="3.5" cy="3" r="3.2" fill="#f1c75b"/><circle cx="10.5" cy="9" r="3.2" fill="#d9a63c"/><circle cx="2.6" cy="2.2" r="1.1" fill="#fff6d0"/>
</pattern>
<pattern id="stubble" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1.4" cy="1.6" r=".75" fill="#2a1a10" opacity=".55"/><circle cx="3.8" cy="3.9" r=".65" fill="#2a1a10" opacity=".45"/></pattern>
<pattern id="quilt" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="26" height="26" fill="#f2a7c3"/><path d="M0 0 h26 M0 0 v26" stroke="#d37fa0" stroke-width="2"/></pattern>
<pattern id="asphalt" width="64" height="64" patternUnits="userSpaceOnUse"><rect width="64" height="64" fill="#2a2c31"/><g fill="#3a3c42"><circle cx="7" cy="9" r="1.5"/><circle cx="40" cy="22" r="1.2"/><circle cx="22" cy="50" r="1.6"/><circle cx="55" cy="47" r="1"/></g><g fill="#1d1e22"><circle cx="30" cy="8" r="1.4"/><circle cx="12" cy="33" r="1.2"/><circle cx="50" cy="60" r="1.5"/></g></pattern>
<pattern id="tiles" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="80" height="80" fill="#cfc7b8"/><path d="M0 0 h80 M0 0 v80" stroke="#a89f8e" stroke-width="2"/></pattern>
<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="14" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="bigglow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="40"/></filter>
<filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0"/><feGaussianBlur stdDeviation="10"/></filter>
<filter id="hardshadow" x="-30%" y="-30%" width="160%" height="160%"><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .7 0"/><feGaussianBlur stdDeviation="3"/></filter>
<filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .45  0 0 0 0 .4  0 0 0 .25 0"/><feComposite in2="SourceGraphic" operator="in"/><feBlend in="SourceGraphic" mode="multiply"/></filter>
<filter id="foliage"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="7"/><feDisplacementMap in="SourceGraphic" scale="30"/></filter>
`;

  // ——— Développement (opérations sur les pixels du canvas)
  const FX = {
    // Ajustements de base : exposition, contraste, saturation, teinte (multiplicateur RVB), relevé des noirs.
    tone(ctx, w, h, o) {
      const d = ctx.getImageData(0, 0, w, h), p = d.data;
      const ex = o.exposure ?? 1, ct = o.contrast ?? 1, sat = o.saturation ?? 1;
      const tint = o.tint ?? [1, 1, 1], lift = o.lift ?? 0, gamma = o.gamma ?? 1;
      for (let i = 0; i < p.length; i += 4) {
        let r = p[i] / 255, g = p[i + 1] / 255, b = p[i + 2] / 255;
        r *= ex * tint[0]; g *= ex * tint[1]; b *= ex * tint[2];
        const l = 0.299 * r + 0.587 * g + 0.114 * b;
        r = l + (r - l) * sat; g = l + (g - l) * sat; b = l + (b - l) * sat;
        r = (r - 0.5) * ct + 0.5; g = (g - 0.5) * ct + 0.5; b = (b - 0.5) * ct + 0.5;
        if (gamma !== 1) { r = Math.pow(Math.max(r, 0), gamma); g = Math.pow(Math.max(g, 0), gamma); b = Math.pow(Math.max(b, 0), gamma); }
        p[i] = (lift + r * (1 - lift)) * 255; p[i + 1] = (lift + g * (1 - lift)) * 255; p[i + 2] = (lift + b * (1 - lift)) * 255;
      }
      ctx.putImageData(d, 0, 0);
    },
    // Noir et blanc (caméra infrarouge, radar). `tint` colore les gris.
    bw(ctx, w, h, o) {
      const d = ctx.getImageData(0, 0, w, h), p = d.data, t = o.tint ?? [1, 1, 1];
      for (let i = 0; i < p.length; i += 4) {
        const l = 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2];
        p[i] = l * t[0]; p[i + 1] = l * t[1]; p[i + 2] = l * t[2];
      }
      ctx.putImageData(d, 0, 0);
    },
    blur(ctx, w, h, o) {
      const c = copy(ctx, w, h);
      ctx.clearRect(0, 0, w, h);
      ctx.filter = `blur(${o.px}px)`;
      ctx.drawImage(c, 0, 0);
      ctx.filter = "none";
    },
    // Flou de bougé : superposition décalée.
    motion(ctx, w, h, o) {
      const c = copy(ctx, w, h), n = o.steps ?? 12, dx = o.dx ?? 20, dy = o.dy ?? 0;
      ctx.clearRect(0, 0, w, h);
      for (let k = 0; k < n; k++) {
        ctx.globalAlpha = 1 / (k + 1);
        ctx.drawImage(c, (k / (n - 1) - 0.5) * dx, (k / (n - 1) - 0.5) * dy);
      }
      ctx.globalAlpha = 1;
    },
    // Aberration chromatique : rouge et bleu décalés vers les bords.
    ca(ctx, w, h, o) {
      const src = ctx.getImageData(0, 0, w, h), s = src.data, out = ctx.createImageData(w, h), q = out.data;
      const amt = o.px ?? 2, cx = w / 2, cy = h / 2, R = Math.hypot(cx, cy);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4, dx = (x - cx) / R, dy = (y - cy) / R;
        const rx = Math.min(w - 1, Math.max(0, Math.round(x + dx * amt))), ry = Math.min(h - 1, Math.max(0, Math.round(y + dy * amt)));
        const bx = Math.min(w - 1, Math.max(0, Math.round(x - dx * amt))), by = Math.min(h - 1, Math.max(0, Math.round(y - dy * amt)));
        q[i] = s[(ry * w + rx) * 4]; q[i + 1] = s[i + 1]; q[i + 2] = s[(by * w + bx) * 4 + 2]; q[i + 3] = 255;
      }
      ctx.putImageData(out, 0, 0);
    },
    // Halo autour des zones claires (néons, phares, lampadaires).
    bloom(ctx, w, h, o) {
      const thr = o.threshold ?? 200, c = document.createElement("canvas");
      c.width = w; c.height = h;
      const x = c.getContext("2d"), d = ctx.getImageData(0, 0, w, h), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const l = 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2];
        if (l < thr) { p[i] = p[i + 1] = p[i + 2] = 0; }
      }
      x.putImageData(d, 0, 0);
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = o.strength ?? 0.8;
      ctx.filter = `blur(${o.radius ?? 18}px)`;
      ctx.drawImage(c, 0, 0);
      ctx.restore();
    },
    vignette(ctx, w, h, o) {
      const g = ctx.createRadialGradient(w * (o.cx ?? 0.5), h * (o.cy ?? 0.5), Math.min(w, h) * (o.inner ?? 0.35), w / 2, h / 2, Math.hypot(w, h) * 0.55);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, `rgba(0,0,0,${o.amount ?? 0.5})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    // Coup de flash : surexposition au centre, chute rapide vers le fond.
    flash(ctx, w, h, o) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const g = ctx.createRadialGradient(w * (o.cx ?? 0.5), h * (o.cy ?? 0.45), 0, w * (o.cx ?? 0.5), h * (o.cy ?? 0.45), Math.max(w, h) * (o.r ?? 0.5));
      g.addColorStop(0, `rgba(255,250,240,${o.amount ?? 0.35})`);
      g.addColorStop(1, "rgba(255,250,240,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
    // Bruit de capteur : luminance + un peu de chrominance, plus fort dans les ombres.
    grain(ctx, w, h, o) {
      // Bruit par cellules de `size` px (2 par défaut) : plus crédible à l’œil et bien mieux compressé en WebP.
      const d = ctx.getImageData(0, 0, w, h), p = d.data, rnd = K.rng(o.seed ?? 7);
      const a = (o.amount ?? 0.06) * 255, chroma = o.chroma ?? 0.35, shadows = o.shadows ?? 1.2, z = o.size ?? 2;
      const cw = Math.ceil(w / z), ch = Math.ceil(h / z), N = new Float32Array(cw * ch * 3);
      for (let i = 0; i < N.length; i += 3) { const n = rnd() + rnd() - 1; N[i] = n + (rnd() - 0.5) * chroma; N[i + 1] = n + (rnd() - 0.5) * chroma * 0.6; N[i + 2] = n + (rnd() - 0.5) * chroma; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4, j = (((y / z) | 0) * cw + ((x / z) | 0)) * 3;
        const l = (p[i] + p[i + 1] + p[i + 2]) / 765, k = a * (1 + shadows * (1 - l));
        p[i] += N[j] * k; p[i + 1] += N[j + 1] * k; p[i + 2] += N[j + 2] * k;
      }
      ctx.putImageData(d, 0, 0);
    },
    // Basse définition (caméra de sonnette, zoom numérique).
    pixel(ctx, w, h, o) {
      const f = o.factor ?? 3, c = copy(ctx, w, h), s = document.createElement("canvas");
      s.width = Math.round(w / f); s.height = Math.round(h / f);
      const sx = s.getContext("2d");
      sx.imageSmoothingEnabled = true;
      sx.drawImage(c, 0, 0, s.width, s.height);
      ctx.imageSmoothingEnabled = o.smooth ?? true;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(s, 0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
    },
    // Grand-angle « œil de poisson » (sonnette, caméra de surveillance).
    fisheye(ctx, w, h, o) {
      const src = ctx.getImageData(0, 0, w, h), S = src.data, out = ctx.createImageData(w, h), D = out.data, k = o.k ?? 0.35;
      const cx = w / 2, cy = h / 2, R = Math.hypot(cx, cy);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const dx = (x - cx) / R, dy = (y - cy) / R, r2 = dx * dx + dy * dy, f = (1 - k * 0.5) + k * r2 * 0.5;
        const sx = Math.round(cx + dx * f * R), sy = Math.round(cy + dy * f * R), i = (y * w + x) * 4;
        if (sx < 0 || sy < 0 || sx >= w || sy >= h) { D[i + 3] = 255; continue; }
        const j = (sy * w + sx) * 4; D[i] = S[j]; D[i + 1] = S[j + 1]; D[i + 2] = S[j + 2]; D[i + 3] = 255;
      }
      ctx.putImageData(out, 0, 0);
    },
    // Lignes de balayage.
    scan(ctx, w, h, o) {
      ctx.fillStyle = `rgba(0,0,0,${o.amount ?? 0.18})`;
      const step = o.step ?? 4;
      for (let y = 0; y < h; y += step) ctx.fillRect(0, y, w, step / 2);
    },
    // Petite netteté (masque flou), pour le côté « traitement de smartphone ».
    sharpen(ctx, w, h, o) {
      const orig = ctx.getImageData(0, 0, w, h);
      const c = copy(ctx, w, h), b = document.createElement("canvas");
      b.width = w; b.height = h;
      const bx = b.getContext("2d");
      bx.filter = `blur(${o.radius ?? 1.5}px)`;
      bx.drawImage(c, 0, 0);
      const bl = bx.getImageData(0, 0, w, h).data, p = orig.data, a = o.amount ?? 0.6;
      for (let i = 0; i < p.length; i += 4) for (let k = 0; k < 3; k++) p[i + k] = p[i + k] + (p[i + k] - bl[i + k]) * a;
      ctx.putImageData(orig, 0, 0);
    },
    // Fuite de lumière colorée (photo argentique / vieux téléphone).
    leak(ctx, w, h, o) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const g = ctx.createRadialGradient(w * (o.x ?? 1), h * (o.y ?? 0), 0, w * (o.x ?? 1), h * (o.y ?? 0), Math.max(w, h) * (o.r ?? 0.6));
      g.addColorStop(0, o.color ?? "rgba(255,120,60,.45)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  };
  function copy(ctx, w, h) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    c.getContext("2d").drawImage(ctx.canvas, 0, 0);
    return c;
  }
  K.FX = FX;

  // ——— Point d’entrée d’une page
  // K.photo({ w, h, bg, scene: "<svg body>", defs: "...", fx: [["tone", {...}], ["grain", {...}]], overlay: "<html>" })
  K.photo = async function (o) {
    const { w, h } = o;
    if (!document.body) await new Promise((r) => addEventListener("DOMContentLoaded", r));
    document.documentElement.style.cssText = `width:${w}px;height:${h}px`;
    window.__size = { w, h };
    const stage = document.createElement("div");
    stage.id = "stage";
    stage.style.cssText = `position:relative;width:${w}px;height:${h}px;overflow:hidden;background:${o.bg ?? "#000"}`;
    document.body.appendChild(stage);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Helvetica Neue,Helvetica,Arial,sans-serif"><defs>${K.defs()}${o.defs ?? ""}</defs>${o.scene}</svg>`;
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    stage.appendChild(canvas);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (o.debugSvg) { stage.innerHTML = svg; }
    else {
      const img = new Image();
      img.src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      await img.decode();
      ctx.drawImage(img, 0, 0);
      for (const [name, opt] of o.fx ?? []) FX[name](ctx, w, h, opt ?? {});
    }
    if (o.overlay) {
      const ov = document.createElement("div");
      ov.className = "ov";
      ov.innerHTML = o.overlay;
      stage.appendChild(ov);
      if (o.overlayFx) for (const [name, opt] of o.overlayFx) FX[name](ctx, w, h, opt ?? {});
    }
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    window.__ready = true;
  };

  // ——— Utilitaires de dessin
  K.bokeh = function (n, { w, h, y0 = 0, y1, colors = ["#ff4fb3", "#ffd60a", "#7b5cff", "#30d5ff"], rmin = 10, rmax = 50, seed = 3, opacity = 0.55 }) {
    const r = K.rng(seed);
    let s = "";
    for (let i = 0; i < n; i++) {
      const c = colors[Math.floor(r() * colors.length)];
      const rad = rmin + r() * (rmax - rmin);
      s += `<circle cx="${(r() * w).toFixed(1)}" cy="${(y0 + r() * ((y1 ?? h) - y0)).toFixed(1)}" r="${rad.toFixed(1)}" fill="${c}" opacity="${(opacity * (0.4 + r() * 0.6)).toFixed(2)}"/>`;
    }
    return `<g filter="url(#soft)">${s}</g>`;
  };
  // Rayons de lumière disco (faisceaux).
  K.beams = function (x, y, n, { len = 1400, colors = ["#ff4fb3", "#7b5cff", "#30d5ff", "#ffd60a"], seed = 5, spread = 160, start = 20, opacity = 0.16 } = {}) {
    const r = K.rng(seed);
    let s = "";
    for (let i = 0; i < n; i++) {
      const a = ((start + (i / Math.max(1, n - 1)) * spread) * Math.PI) / 180, wdt = 0.05 + r() * 0.05;
      const x1 = x + Math.cos(a - wdt) * len, y1 = y + Math.sin(a - wdt) * len, x2 = x + Math.cos(a + wdt) * len, y2 = y + Math.sin(a + wdt) * len;
      s += `<path d="M${x} ${y} L${x1.toFixed(0)} ${y1.toFixed(0)} L${x2.toFixed(0)} ${y2.toFixed(0)}Z" fill="${colors[i % colors.length]}" opacity="${opacity}"/>`;
    }
    return `<g style="mix-blend-mode:screen" filter="url(#soft)">${s}</g>`;
  };
  // Boule à facettes.
  K.discoBall = function (x, y, r) {
    const id = K.id("db");
    let tiles = "";
    for (let yy = -r; yy < r; yy += r / 6) for (let xx = -r; xx < r; xx += r / 6) {
      const l = 120 + ((xx * 7 + yy * 13) % 120 + 120) % 120;
      tiles += `<rect x="${xx + 1}" y="${yy + 1}" width="${r / 6 - 2}" height="${r / 6 - 2}" fill="rgb(${l},${l},${l + 20})"/>`;
    }
    return `<g transform="translate(${x} ${y})"><path d="M0 ${-r - 400} V${-r}" stroke="#777" stroke-width="3"/><clipPath id="${id}"><circle r="${r}"/></clipPath><g clip-path="url(#${id})"><circle r="${r}" fill="#999"/>${tiles}<circle r="${r}" fill="url(#${id}g)"/></g><radialGradient id="${id}g" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient><circle cx="${-r * 0.35}" cy="${-r * 0.35}" r="${r * 0.12}" fill="#fff" filter="url(#glow)"/></g>`;
  };
  // Étoile de reflet (éclat sur paillette, chrome).
  K.sparkle = (x, y, s = 10, c = "#fff") => `<g transform="translate(${x} ${y})" fill="${c}"><path d="M0 ${-s * 2} L${s * 0.25} ${-s * 0.25} L${s * 2} 0 L${s * 0.25} ${s * 0.25} L0 ${s * 2} L${-s * 0.25} ${s * 0.25} L${-s * 2} 0 L${-s * 0.25} ${-s * 0.25}Z"/><circle r="${s * 0.5}" filter="url(#glow)"/></g>`;
})();
