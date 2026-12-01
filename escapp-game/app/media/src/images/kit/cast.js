// Personnages de « L’Afterwork » : un seul dessin paramétrable + une fiche par personnage.
// Repère local : centre du visage en (0,0), une tête ≈ 125 unités, pieds vers y = 760.
// K.person("max", { pose, mood, outfit… }) renvoie un <g> SVG ; placez-le avec K.at(x, y, échelle, svg).
(function () {
  const K = window.K;
  const INK = "#1b1320";
  const line = `stroke="${INK}" stroke-opacity=".5" stroke-width="2.2" stroke-linejoin="round"`;

  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
    return `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`;
  }
  K.shade = shade;
  K.at = (x, y, s, inner, extra = "") => `<g transform="translate(${x} ${y}) scale(${s})" ${extra}>${inner}</g>`;

  // ——— Fiches de référence (voir README.md : elles ne changent pas d’une image à l’autre)
  const CAST = {
    max: { skin: "#f0c29c", hair: "#3a2618", hairStyle: "messy", eyes: "#5a3b22", stubble: true, jaw: 0.72, fw: 43,
      outfit: { type: "shirt", color: "#f4f4f2", tie: "neck", pants: "#22283a", sleeves: "rolled" } },
    jojo: { skin: "#f6cfb0", hair: "#c4562a", hairStyle: "curly", eyes: "#3d6a3a", jaw: 0.86, fw: 48, freckles: true, cheeks: true,
      glasses: { kind: "heart", on: "forehead" }, outfit: { type: "shirt", color: "#ff3fa4", print: "palms", collar: "wide", pants: "#3b3f8f" } },
    gaetan: { skin: "#f3cbab", hair: "#b0602e", hairStyle: "side", eyes: "#4b6a8a", jaw: 0.62, fw: 41,
      glasses: { kind: "round", color: "#6b4423" }, outfit: { type: "shirt", color: "#9cb59a", collar: "button", pants: "#a68a64", vest: "#c9b48d" } },
    camille: { skin: "#eec09b", hair: "#2f1d14", hairStyle: "bun", eyes: "#3f2a1a", female: true, jaw: 0.6, fw: 40, lips: "#b65a5a",
      outfit: { type: "scrubs", color: "#4fa3a8", pants: "#4fa3a8" } },
    julie: { skin: "#f1c6a4", hair: "#b98545", hairStyle: "long", eyes: "#4a7a5a", female: true, jaw: 0.58, fw: 40, lips: "#c0475a", earrings: "#e8c35a",
      scarf: true, outfit: { type: "blouse", color: "#1c1a24", pants: "#1c1a24" } },
    pdg: { skin: "#e3a882", hair: "#b9b6b0", hairStyle: "fringe", eyes: "#3a4a5a", jaw: 0.8, fw: 45, wrinkles: true, smileTeeth: true,
      outfit: { type: "suit", color: "#1d2a4a", shirt: "#ffffff", tie: "neck", tieColor: "#6d2c91", pocket: "#b78be0", pants: "#1d2a4a" } },
    mc: { skin: "#f0c8ad", hair: "#d8d2c4", hairStyle: "bob", eyes: "#4a5a6a", female: true, jaw: 0.62, fw: 41, lips: "#a8455a", wrinkles: true, pearls: true,
      outfit: { type: "robe", color: "#f2a7c3", pants: "#f2a7c3" } },
    enzo: { skin: "#dfa47a", hair: "#121014", hairStyle: "slick", eyes: "#2a1a10", jaw: 0.7, fw: 42, moustache: "thin", chain: true,
      glasses: { kind: "shades", on: "head" }, outfit: { type: "track", color: "#8e3fd6", stripe: "#ffd21f", pants: "#8e3fd6" } },
    bruno: { skin: "#e7b18c", hair: "#ffe07a", hairStyle: "wig", eyes: "#3a2a1a", jaw: 0.95, fw: 52, stubble: true, heavy: true, brows: 6, lips: "#d0457a", earrings: "#ffe07a",
      outfit: { type: "dress", color: "url(#sequins)", pants: "url(#sequins)" } },
    toto: { skin: "#e9b892", hair: "#f2f0ea", hairStyle: "swept", eyes: "#2a1a10", jaw: 0.82, fw: 46, wrinkles: true, moustache: "huge",
      outfit: { type: "suit", color: "#151417", shirt: "#2a2a2e", tie: "none", pocket: "#ffd21f", pants: "#151417" } },
    luca: { skin: "#e0aa82", hair: "#151215", hairStyle: "spiky", eyes: "#2a1a10", jaw: 0.74, fw: 42, stubble: true,
      outfit: { type: "shirt", color: "#fbfbf5", apron: true, collar: "button", pants: "#1a1a1a" } },
    dede: { skin: "#e8b896", hair: "#8d8a86", hairStyle: "cap", eyes: "#3a3a3a", jaw: 0.78, fw: 44, wrinkles: true, moustache: "gray",
      outfit: { type: "jacket", color: "#5a4a3a", shirt: "#c8c0b0", pants: "#3a3a40" } },
    morel: { skin: "#e8b48f", hair: "#8e8e8e", hairStyle: "buzz", eyes: "#3a4a3a", jaw: 0.85, fw: 46, wrinkles: true,
      outfit: { type: "polo", color: "#2b5fb8", pants: "#2b2f3a" } },
    brigitte: { skin: "#f0c6a6", hair: "#b8452f", hairStyle: "curlyShort", eyes: "#4a3a2a", female: true, jaw: 0.62, fw: 41, lips: "#c04a5a", wrinkles: true,
      glasses: { kind: "cat", color: "#c2185b" }, outfit: { type: "blouse", color: "#7a5cc2", pants: "#2b2f3a" } },
    gerard: { skin: "#efc2a2", hair: "#d8d8d8", hairStyle: "fringe", eyes: "#3a4a5a", jaw: 0.75, fw: 44, wrinkles: true,
      glasses: { kind: "square", color: "#333" }, outfit: { type: "cardigan", color: "#7a6a4a", shirt: "#dcd6c4", pants: "#4a4a4a" } },
    kelly: { skin: "#e7b58f", hair: "#2a1810", hairStyle: "ponytail", eyes: "#3a2210", female: true, jaw: 0.58, fw: 40, lips: "#d04a7a", earrings: "#ffd21f", lashes: true,
      outfit: { type: "blouse", color: "#ff9f0a", pants: "#1d1d24" } },
    steven: { skin: "#f2c8a8", hair: "#8a6a40", hairStyle: "manbun", eyes: "#3a5a7a", jaw: 0.66, fw: 41,
      outfit: { type: "zip", color: "#2e3a4e", shirt: "#ffffff", pants: "#c8b89a" } },
    mamie: { skin: "#f2cdb4", hair: "#efefef", hairStyle: "curlyShort", eyes: "#4a5a6a", female: true, jaw: 0.6, fw: 40, lips: "#b0606a", wrinkles: true,
      glasses: { kind: "round", color: "#9a7a5a" }, outfit: { type: "cardigan", color: "#8e6cc2", shirt: "#f4e9ff", pants: "#4a3a5a" } },
  };
  K.CAST = CAST;

  // ——— Bras : angles en degrés (0 = pendant, positif = vers l’extérieur), avant-bras relatif.
  const POSES = {
    down: [8, 4], hip: [38, -105], up: [168, 8], wave: [125, 35], out: [92, 0], fist: [150, 30],
    mic: [22, -148], cup: [16, -118], phone: [28, -158], chin: [20, -160], point: [80, 15], selfie: [70, 10],
    shrug: [40, -80], cross: [20, -128], behind: [-6, 0], bat: [145, 40], wheel: [32, -84], hold: [18, -70], face: [24, -150],
  };

  function arm(side, cfg, sh, sw, color, skin, pose, hold, behind) {
    const [a1, a2] = Array.isArray(pose) ? pose : POSES[pose] ?? POSES.down;
    const sx = side * (sw - 14), sy = 112;
    const L1 = cfg.heavy ? 150 : 132, L2 = cfg.heavy ? 136 : 122;
    const t1 = (a1 * Math.PI) / 180, t2 = ((a1 + a2) * Math.PI) / 180;
    const ex = sx + side * Math.sin(t1) * L1, ey = sy + Math.cos(t1) * L1;
    const hx = ex + side * Math.sin(t2) * L2, hy = ey + Math.cos(t2) * L2;
    const wU = cfg.heavy ? 50 : cfg.female ? 30 : 38, wL = wU - 5;
    const sleeve = color;
    const bare = cfg.outfit.type === "dress";
    const rolled = cfg.outfit.sleeves === "rolled" || cfg.outfit.type === "polo" || cfg.outfit.type === "scrubs";
    const upper = bare ? skin : sleeve, lower = bare || rolled ? skin : sleeve;
    const st = `stroke-linecap="round" fill="none"`;
    let s = "";
    s += `<path d="M${sx} ${sy} L${ex} ${ey} L${hx} ${hy}" stroke="${INK}" stroke-opacity=".45" stroke-width="${wU + 4}" ${st} stroke-linejoin="round"/>`;
    s += `<path d="M${sx} ${sy} L${ex} ${ey}" stroke="${upper}" stroke-width="${wU}" ${st}/>`;
    s += `<path d="M${ex} ${ey} L${hx} ${hy}" stroke="${lower}" stroke-width="${wL}" ${st}/>`;
    if (rolled && !bare) s += `<path d="M${(sx + ex * 2) / 3 + ((ex - sx) / 3) * 0.7} ${(sy + ey * 2) / 3 + ((ey - sy) / 3) * 0.7} L${ex + (ex - sx) * 0.08} ${ey + (ey - sy) * 0.08}" stroke="${shade(sleeve, -0.12)}" stroke-width="${wU + 2}" ${st}/>`;
    // Ombre propre le long du bras
    s += `<path d="M${sx + side * 6} ${sy + 4} L${ex + side * 6} ${ey} L${hx + side * 4} ${hy}" stroke="#000" stroke-opacity=".12" stroke-width="${wL * 0.4}" ${st} stroke-linejoin="round"/>`;
    // Main
    const hr = cfg.heavy ? 20 : 15;
    s += `<circle cx="${hx}" cy="${hy}" r="${hr}" fill="${skin}" ${line}/>`;
    s += `<path d="M${hx - hr * 0.6} ${hy - hr * 0.2} q${hr * 0.6} ${hr * 0.5} ${hr * 1.2} 0" stroke="${shade(skin, -0.3)}" stroke-width="2" fill="none"/>`;
    if (hold) s += K.held(hold, hx, hy, (a1 + a2) * side, side, cfg);
    return { svg: s, hand: [hx, hy], elbow: [ex, ey] };
  }

  // Objets tenus en main
  K.held = function (what, x, y, ang, side, cfg) {
    const g = (inner, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})">${inner}</g>`;
    switch (what) {
      case "mic": return g(`<rect x="-7" y="-6" width="14" height="52" rx="6" fill="#1a1a1e"/><circle cx="0" cy="-14" r="14" fill="#55565c"/><path d="M-10 -18 h20 M-12 -12 h24 M-10 -6 h20" stroke="#2a2a2e" stroke-width="2"/><circle cx="-5" cy="-19" r="3" fill="#fff" opacity=".6"/>`, side * -12);
      case "cup": return g(`<path d="M-14 -26 h28 l-3 34 h-22z" fill="#fff" ${line}/><path d="M-12 -22 h24" stroke="#c9a27a" stroke-width="3"/><path d="M14 -18 q10 0 9 9 q-1 7 -10 7" stroke="#fff" stroke-width="5" fill="none"/>`);
      case "flute": return g(`<path d="M-8 -60 h16 l-3 36 q-5 6 -10 0z" fill="#f6e7a6" opacity=".85" ${line}/><path d="M0 -24 v26 M-9 4 h18" stroke="#ddd" stroke-width="3"/>`);
      case "phone": return g(`<rect x="-14" y="-30" width="28" height="54" rx="6" fill="#16161a" ${line}/><rect x="-11" y="-26" width="22" height="44" rx="3" fill="#2e3a5a"/>`, side * 15);
      case "phoneBack": return g(`<rect x="-16" y="-32" width="32" height="60" rx="7" fill="#e9e6e0" ${line}/><circle cx="-6" cy="-22" r="5" fill="#222"/><circle cx="6" cy="-22" r="5" fill="#222"/><circle cx="-6" cy="-10" r="3" fill="#fff8c0"/>`, 0);
      case "cig": return g(`<rect x="0" y="-3" width="34" height="6" rx="2" fill="#f2efe6" transform="rotate(-20)"/><circle cx="33" cy="-12" r="4" fill="#ff7a2a" filter="url(#glow)"/><path d="M34 -16 q-8 -30 10 -50 q14 -16 0 -40" stroke="#ddd" stroke-width="3" fill="none" opacity=".45"/>`);
      case "bat": return g(`<path d="M-6 0 L-14 -230 q0 -16 14 -16 q14 0 12 16 L6 0z" fill="#c9965a" ${line}/><path d="M-4 -40 L-9 -200" stroke="#e8c08a" stroke-width="3"/><rect x="-8" y="-6" width="16" height="22" rx="4" fill="#2a2a2a"/>`, side * 18);
      case "keys": return g(`<circle r="8" fill="none" stroke="#ccc" stroke-width="3"/><rect x="4" y="2" width="22" height="7" rx="2" fill="#bbb"/><rect x="-6" y="6" width="14" height="22" rx="4" fill="#222"/>`);
      case "fork": return g(`<path d="M0 0 v-60 M-6 -60 v-18 M0 -60 v-18 M6 -60 v-18 M-6 -60 h12" stroke="#ccc" stroke-width="4" fill="none"/>`);
      case "lasagna": return g(`<rect x="-34" y="-18" width="68" height="36" rx="5" fill="#fff" ${line}/><rect x="-28" y="-14" width="56" height="26" fill="#d4572a"/><path d="M-28 -6 h56 M-28 2 h56" stroke="#f3d27a" stroke-width="4"/>`);
      case "club": return g(`<path d="M0 0 L40 -260" stroke="#888" stroke-width="5"/><path d="M36 -262 q14 -10 22 2 l-8 8z" fill="#444"/>`);
      case "papers": return g(`<rect x="-30" y="-40" width="60" height="78" fill="#fff" transform="rotate(-12)" ${line}/><path d="M-20 -26 h36 M-20 -16 h30 M-20 -6 h34" stroke="#999" stroke-width="2" transform="rotate(-12)"/>`);
      default: return "";
    }
  };

  // ——— Coiffures (arrière, avant)
  function hair(style, c, fw) {
    const hi = shade(c, 0.25), lo = shade(c, -0.3);
    const strands = (n, y0, y1, x0, x1) => { let s = ""; for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * i) / (n - 1); s += `M${x.toFixed(1)} ${y0} q${(i % 2 ? 4 : -4)} ${(y1 - y0) / 2} ${(i % 2 ? -2 : 2)} ${y1 - y0}`; } return `<path d="${s}" stroke="${lo}" stroke-width="2" fill="none" opacity=".5"/>`; };
    const W = fw;
    switch (style) {
      case "messy": return { front: `<path d="M${-W - 3} -10 C${-W - 8} -60 ${-W * 0.5} -84 4 -80 C${W * 0.7} -84 ${W + 10} -62 ${W + 3} -10 C${W - 2} -30 ${W - 6} -44 ${W * 0.5} -50 L${W * 0.62} -62 L${W * 0.2} -54 L${W * 0.1} -66 L${-W * 0.2} -54 L${-W * 0.45} -64 L${-W * 0.6} -48 C${-W + 4} -42 ${-W} -30 ${-W - 3} -10Z" fill="${c}" ${line}/><path d="M${-W * 0.4} -76 q10 -14 22 -2 M${W * 0.1} -80 q12 -10 20 4" stroke="${hi}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".55"/>` };
      case "side": return { front: `<path d="M${-W - 2} -6 C${-W - 6} -58 ${-W * 0.4} -78 6 -76 C${W * 0.8} -76 ${W + 8} -56 ${W + 2} -6 C${W} -28 ${W - 4} -46 ${W * 0.6} -52 C${W * 0.1} -46 ${-W * 0.3} -60 ${-W * 0.42} -66 C${-W * 0.6} -52 ${-W + 2} -34 ${-W - 2} -6Z" fill="${c}" ${line}/><path d="M${-W * 0.42} -66 C${-W * 0.1} -74 ${W * 0.5} -70 ${W * 0.7} -54" stroke="${hi}" stroke-width="4" fill="none" opacity=".6"/>${strands(5, -70, -54, -W * 0.2, W * 0.6)}` };
      case "curly": { let s = "", b = ""; const r = K.rng(11); const pts = [[-W - 6, -14], [-W - 2, -40], [-W * 0.7, -64], [-W * 0.3, -80], [W * 0.1, -84], [W * 0.5, -76], [W * 0.85, -60], [W + 6, -36], [W + 8, -12], [-W * 0.1, -66], [W * 0.35, -62], [-W * 0.5, -58]]; for (const [x, y] of pts) { const rr = 16 + r() * 7; s += `<circle cx="${x}" cy="${y}" r="${rr.toFixed(1)}" fill="${c}" ${line}/>`; b += `<circle cx="${x - 4}" cy="${y - 5}" r="${(rr * 0.4).toFixed(1)}" fill="${hi}" opacity=".45"/>`; } return { back: `<ellipse cx="0" cy="-34" rx="${W + 18}" ry="58" fill="${lo}"/>`, front: s + b }; }
      case "fringe": return { front: `<path d="M${-W - 2} -4 C${-W - 4} -26 ${-W + 2} -40 ${-W + 8} -46 L${-W + 14} -20 Z M${W + 2} -4 C${W + 4} -26 ${W - 2} -40 ${W - 8} -46 L${W - 14} -20Z" fill="${c}" ${line}/><path d="M${-W * 0.5} -56 q${W * 0.5} -12 ${W} 0" stroke="#fff" stroke-opacity=".35" stroke-width="6" fill="none" stroke-linecap="round"/>` };
      case "slick": return { front: `<path d="M${-W - 1} -14 C${-W - 2} -64 ${-W * 0.3} -80 8 -78 C${W * 0.8} -76 ${W + 6} -56 ${W + 1} -14 L${W - 4} -24 C${W - 6} -44 ${W * 0.4} -56 0 -56 C${-W * 0.4} -56 ${-W + 6} -44 ${-W + 4} -24Z" fill="${c}" ${line}/><path d="M${-W * 0.5} -66 C${-W * 0.1} -78 ${W * 0.5} -74 ${W * 0.8} -50 M${-W * 0.6} -58 C${-W * 0.1} -70 ${W * 0.4} -66 ${W * 0.7} -42" stroke="#6a6a80" stroke-width="3" fill="none" opacity=".7"/><path d="M${-W} -20 v-14 M${W} -20 v-14" stroke="${INK}" stroke-opacity=".25" stroke-width="10"/>` };
      case "wig": { const back = `<path d="M${-W - 40} 70 C${-W - 70} 10 ${-W - 50} -110 0 -118 C${W + 50} -110 ${W + 70} 10 ${W + 40} 70 C${W + 30} 100 ${W + 10} 96 ${W} 70 L${-W} 70 C${-W - 10} 96 ${-W - 30} 100 ${-W - 40} 70Z" fill="${c}" ${line}/><path d="M${-W - 30} 40 q-20 -60 0 -120 M${W + 30} 40 q20 -60 0 -120" stroke="${lo}" stroke-width="4" fill="none" opacity=".5"/>`;
        const front = `<path d="M${-W - 6} -10 C${-W - 10} -80 ${-W * 0.3} -100 0 -98 C${W * 0.3} -100 ${W + 10} -80 ${W + 6} -10 C${W} -40 ${W * 0.6} -60 ${W * 0.2} -50 C${W * 0.1} -66 ${-W * 0.3} -64 ${-W * 0.5} -48 C${-W * 0.8} -52 ${-W} -30 ${-W - 6} -10Z" fill="${c}" ${line}/><path d="M${-W * 0.6} -86 q20 -14 40 -4 M${W * 0.1} -92 q20 -6 34 10 M${-W - 2} -40 q8 -26 26 -36" stroke="${hi}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>`; return { back, front }; }
      case "long": return { back: `<path d="M${-W - 14} 120 C${-W - 30} 40 ${-W - 22} -70 0 -76 C${W + 22} -70 ${W + 30} 40 ${W + 14} 120 C${W} 130 ${-W} 130 ${-W - 14} 120Z" fill="${lo}" ${line}/>`, front: `<path d="M${-W - 6} 60 C${-W - 14} -20 ${-W - 10} -74 4 -78 C${W + 14} -76 ${W + 12} -20 ${W + 6} 60 C${W} 20 ${W - 2} -20 ${W - 8} -36 C${W * 0.2} -40 ${-W * 0.2} -56 ${-W * 0.32} -62 C${-W * 0.5} -40 ${-W + 2} -20 ${-W - 6} 60Z" fill="${c}" ${line}/><path d="M${-W * 0.3} -66 C${W * 0.1} -70 ${W * 0.6} -56 ${W * 0.8} -30 M${-W - 2} 0 q-4 30 0 56 M${W + 2} 0 q4 30 0 56" stroke="${hi}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".55"/>` };
      case "bob": return { back: `<path d="M${-W - 18} 34 C${-W - 30} -40 ${-W - 10} -86 0 -86 C${W + 10} -86 ${W + 30} -40 ${W + 18} 34 Q0 44 ${-W - 18} 34Z" fill="${lo}"/>`, front: `<path d="M${-W - 16} 34 C${-W - 26} -50 ${-W * 0.5} -92 4 -90 C${W * 0.6} -92 ${W + 28} -50 ${W + 16} 34 C${W + 2} 30 ${W - 2} 0 ${W - 6} -30 C${W * 0.3} -50 ${-W * 0.3} -50 ${-W + 6} -30 C${-W + 2} 0 ${-W - 2} 30 ${-W - 16} 34Z" fill="${c}" ${line}/><path d="M${-W * 0.6} -76 q${W * 0.6} -20 ${W * 1.2} 0" stroke="#fff" stroke-width="7" fill="none" opacity=".5" stroke-linecap="round"/>` };
      case "bun": return { back: `<circle cx="${W * 0.2}" cy="-86" r="24" fill="${c}" ${line}/><path d="M${W * 0.2 - 14} -96 q14 -10 26 4" stroke="${hi}" stroke-width="4" fill="none" opacity=".5"/>`, front: `<path d="M${-W - 2} -8 C${-W - 6} -60 ${-W * 0.4} -76 4 -76 C${W * 0.7} -76 ${W + 6} -60 ${W + 2} -8 C${W - 2} -34 ${W * 0.5} -54 0 -54 C${-W * 0.5} -54 ${-W + 2} -34 ${-W - 2} -8Z" fill="${c}" ${line}/><path d="M${-W - 2} -10 q-8 26 2 40" stroke="${c}" stroke-width="3" fill="none"/>${strands(6, -72, -56, -W * 0.6, W * 0.6)}` };
      case "ponytail": return { back: `<path d="M${W * 0.5} -60 C${W + 40} -60 ${W + 40} 40 ${W + 20} 110 C${W + 6} 60 ${W + 4} 0 ${W * 0.5} -40Z" fill="${c}" ${line}/>`, front: `<path d="M${-W - 2} -6 C${-W - 6} -60 ${-W * 0.4} -78 4 -78 C${W * 0.7} -78 ${W + 6} -60 ${W + 2} -6 C${W - 2} -34 ${W * 0.4} -56 ${-W * 0.1} -56 C${-W * 0.5} -50 ${-W + 2} -34 ${-W - 2} -6Z" fill="${c}" ${line}/><path d="M${-W * 0.4} -70 q${W * 0.5} -12 ${W * 1.1} 2" stroke="${hi}" stroke-width="5" opacity=".55" fill="none" stroke-linecap="round"/>` };
      case "manbun": return { back: `<ellipse cx="0" cy="-88" rx="22" ry="17" fill="${c}" ${line}/>`, front: `<path d="M${-W - 1} -14 C${-W - 3} -62 ${-W * 0.4} -76 2 -76 C${W * 0.6} -76 ${W + 3} -62 ${W + 1} -14 C${W - 4} -40 ${W * 0.4} -58 0 -58 C${-W * 0.4} -58 ${-W + 4} -40 ${-W - 1} -14Z" fill="${c}" ${line}/>${strands(6, -74, -58, -W * 0.6, W * 0.6)}` };
      case "swept": return { front: `<path d="M${-W - 4} -6 C${-W - 8} -64 ${-W * 0.5} -88 4 -86 C${W * 0.7} -88 ${W + 8} -64 ${W + 4} -6 C${W} -30 ${W - 4} -50 ${W * 0.6} -56 C${W * 0.2} -50 ${-W * 0.2} -50 ${-W * 0.6} -56 C${-W + 4} -50 ${-W} -30 ${-W - 4} -6Z" fill="${c}" ${line}/><path d="M${-W * 0.5} -70 q${W * 0.5} -16 ${W} 0 M${-W * 0.6} -60 q${W * 0.6} -14 ${W * 1.2} 0" stroke="#b9b6ad" stroke-width="3" fill="none"/>` };
      case "spiky": { let p = `M${-W - 2} -14 `; const n = 7; for (let i = 0; i <= n; i++) { const x = -W + (2 * W * i) / n; p += `L${x - 6} ${-58 - (i % 2) * 6} L${x} ${-86 - (i % 3) * 6} `; } p += `L${W + 2} -14 C${W - 4} -40 ${W * 0.4} -56 0 -56 C${-W * 0.4} -56 ${-W + 4} -40 ${-W - 2} -14Z`; return { front: `<path d="${p}" fill="${c}" ${line}/>` }; }
      case "cap": return { front: `<path d="M${-W - 8} -30 C${-W - 6} -76 ${W + 6} -80 ${W + 10} -36 Q${W + 40} -26 ${W + 30} -20 L${-W - 6} -22Z" fill="#6b5a46" ${line}/><path d="M${-W - 6} -26 L${W + 30} -22" stroke="${INK}" stroke-opacity=".4" stroke-width="3"/><path d="M${-W - 2} -18 q-4 10 0 16 M${W + 2} -18 q4 10 0 16" stroke="${c}" stroke-width="7"/><g opacity=".25" stroke="#3a2f22" stroke-width="2"><path d="M${-W} -50 h${W * 2} M${-W + 4} -60 h${W * 2 - 8}"/></g>` };
      case "buzz": return { front: `<path d="M${-W - 1} -12 C${-W - 3} -60 ${-W * 0.4} -72 0 -72 C${W * 0.4} -72 ${W + 3} -60 ${W + 1} -12 C${W - 4} -36 ${W * 0.3} -54 0 -54 C${-W * 0.3} -54 ${-W + 4} -36 ${-W - 1} -12Z" fill="${c}" opacity=".9" ${line}/>` };
      case "curlyShort": { let s = ""; const pts = [[-W, -26], [-W * 0.6, -58], [-W * 0.15, -70], [W * 0.3, -68], [W * 0.75, -52], [W + 2, -24], [-W * 0.3, -54], [W * 0.15, -56]]; for (const [x, y] of pts) s += `<circle cx="${x}" cy="${y}" r="17" fill="${c}" ${line}/><circle cx="${x - 4}" cy="${y - 4}" r="6" fill="${hi}" opacity=".4"/>`; return { front: s }; }
      default: return { front: "" };
    }
  }

  function glasses(g, fw, t) {
    if (!g) return "";
    const ex = fw * 0.4, dx = t * 7;
    const y = g.on === "forehead" ? -52 : g.on === "head" ? -60 : -6;
    const col = g.color ?? "#222";
    switch (g.kind) {
      case "round": return `<g fill="#fff" fill-opacity=".12" stroke="${col}" stroke-width="3.2"><circle cx="${-ex + dx}" cy="${y}" r="13"/><circle cx="${ex + dx}" cy="${y}" r="13"/><path d="M${-ex + dx + 13} ${y - 2} q${ex - 13} -6 ${2 * ex - 26} 0" fill="none"/><path d="M${-ex + dx - 13} ${y - 2} L${-fw} ${y - 4} M${ex + dx + 13} ${y - 2} L${fw} ${y - 4}" fill="none"/></g><path d="M${-ex + dx - 6} ${y - 6} l5 -3 M${ex + dx - 6} ${y - 6} l5 -3" stroke="#fff" stroke-width="2.5" opacity=".8"/>`;
      case "square": return `<g fill="#fff" fill-opacity=".1" stroke="${col}" stroke-width="3"><rect x="${-ex + dx - 14}" y="${y - 10}" width="28" height="20" rx="4"/><rect x="${ex + dx - 14}" y="${y - 10}" width="28" height="20" rx="4"/><path d="M${-ex + dx + 14} ${y - 2} H${ex + dx - 14}" fill="none"/></g>`;
      case "cat": return `<g fill="#fff" fill-opacity=".1" stroke="${col}" stroke-width="3.5"><path d="M${-ex + dx - 16} ${y - 10} q16 -4 28 2 q0 14 -14 16 q-14 0 -14 -18z"/><path d="M${ex + dx + 16} ${y - 10} q-16 -4 -28 2 q0 14 14 16 q14 0 14 -18z"/></g>`;
      case "heart": { const hrt = (x) => `<path d="M${x} ${y + 9} C${x - 20} ${y - 2} ${x - 14} ${y - 18} ${x} ${y - 8} C${x + 14} ${y - 18} ${x + 20} ${y - 2} ${x} ${y + 9}Z" fill="#ff2f92" fill-opacity=".85" stroke="#ff8fd0" stroke-width="2.5"/>`; return `<g>${hrt(-ex + dx)}${hrt(ex + dx)}<path d="M${-ex + dx + 12} ${y - 6} H${ex + dx - 12}" stroke="#ff8fd0" stroke-width="3"/></g>`; }
      case "shades": return `<g><rect x="${-ex + dx - 17}" y="${y - 9}" width="34" height="18" rx="7" fill="#111" stroke="#d4af37" stroke-width="2"/><rect x="${ex + dx - 17}" y="${y - 9}" width="34" height="18" rx="7" fill="#111" stroke="#d4af37" stroke-width="2"/><path d="M${-ex + dx + 17} ${y - 3} H${ex + dx - 17}" stroke="#d4af37" stroke-width="3"/><path d="M${-ex + dx - 10} ${y - 4} l8 -2" stroke="#fff" stroke-width="2" opacity=".6"/></g>`;
      default: return "";
    }
  }

  function face(cfg, o) {
    const fw = cfg.fw ?? 43, jaw = cfg.jaw ?? 0.7, t = o.turn ?? 0, skin = cfg.skin, dark = shade(skin, -0.22);
    const id = K.id("f");
    const mood = o.mood ?? "neutral";
    const ex = fw * 0.4, dx = t * 8, ey = -4;
    let s = `<radialGradient id="${id}" cx="${0.42 + t * 0.1}" cy=".38" r=".75"><stop offset="0" stop-color="${shade(skin, 0.12)}"/><stop offset=".65" stop-color="${skin}"/><stop offset="1" stop-color="${dark}"/></radialGradient>`;
    // Oreilles
    s += `<ellipse cx="${-fw + 1 + t * 3}" cy="2" rx="8" ry="15" fill="${dark}" ${line}/><ellipse cx="${fw - 1 + t * 3}" cy="2" rx="8" ry="15" fill="${dark}" ${line}/>`;
    if (cfg.earrings) s += `<circle cx="${-fw + 2}" cy="20" r="6" fill="${cfg.earrings}" stroke="${INK}" stroke-opacity=".4"/><circle cx="${fw - 2}" cy="20" r="6" fill="${cfg.earrings}" stroke="${INK}" stroke-opacity=".4"/>`;
    // Visage
    const cy = 58, jx = fw * jaw;
    s += `<path d="M${-fw} -8 C${-fw} -50 ${-fw * 0.6} -66 0 -66 C${fw * 0.6} -66 ${fw} -50 ${fw} -8 C${fw} 22 ${jx} 46 ${t * 4} ${cy} C${-jx} 46 ${-fw} 22 ${-fw} -8Z" fill="url(#${id})" ${line}/>`;
    if (cfg.stubble || o.stubble) s += `<path d="M${-fw + 4} 10 C${-fw + 6} 34 ${-jx * 0.8} 48 ${t * 4} ${cy - 1} C${jx * 0.8} 48 ${fw - 6} 34 ${fw - 4} 10 C${fw * 0.5} 26 ${fw * 0.3} 22 0 24 C${-fw * 0.3} 22 ${-fw * 0.5} 26 ${-fw + 4} 10Z" fill="url(#stubble)"/>`;
    if (cfg.cheeks || cfg.female || mood === "drunk") s += `<ellipse cx="${-ex - 6 + dx}" cy="18" rx="11" ry="6" fill="#ff6a6a" opacity="${mood === "drunk" ? 0.35 : 0.18}"/><ellipse cx="${ex + 6 + dx}" cy="18" rx="11" ry="6" fill="#ff6a6a" opacity="${mood === "drunk" ? 0.35 : 0.18}"/>`;
    if (cfg.freckles) { let f = ""; const r = K.rng(5); for (let i = 0; i < 14; i++) f += `<circle cx="${(dx + (r() - 0.5) * fw * 1.2).toFixed(1)}" cy="${(8 + r() * 14).toFixed(1)}" r="1.4" fill="#b5602a" opacity=".5"/>`; s += f; }
    if (cfg.wrinkles) s += `<path d="M${-ex - 18 + dx} -2 l-6 -3 M${ex + 18 + dx} -2 l6 -3 M${-fw * 0.45 + dx} 26 q-4 10 0 16 M${fw * 0.45 + dx} 26 q4 10 0 16 M${-14 + dx} -40 h28" stroke="${shade(skin, -0.35)}" stroke-width="1.8" fill="none" opacity=".55"/>`;
    // Yeux
    const eye = (x, side) => {
      if (mood === "sleep" || mood === "laugh") return `<path d="M${x - 9} ${ey} q9 ${mood === "laugh" ? -8 : 6} 18 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      const big = mood === "scared" || mood === "shock" ? 1.35 : mood === "drunk" ? 0.8 : 1;
      const lid = mood === "drunk" ? `<path d="M${x - 10} ${ey - 2} q10 -4 20 0 v-6 h-20z" fill="${dark}"/>` : "";
      const look = (o.look ?? 0) * 3;
      const lash = cfg.lashes || cfg.female ? `<path d="M${x - 9 * side} ${ey - 3} l${-5 * side} -4" stroke="${INK}" stroke-width="2.4"/>` : "";
      return `<ellipse cx="${x}" cy="${ey}" rx="${9 * big}" ry="${5.6 * big}" fill="#fbf8f2" stroke="${INK}" stroke-opacity=".6" stroke-width="1.6"/>
<circle cx="${x + look}" cy="${ey}" r="${4.6 * Math.min(big, 1.1)}" fill="${cfg.eyes}"/><circle cx="${x + look}" cy="${ey}" r="2.3" fill="#0a0a0a"/><circle cx="${x + look - 1.6}" cy="${ey - 1.8}" r="1.3" fill="#fff"/>
<path d="M${x - 9.5 * big} ${ey - 1} q${9.5 * big} ${-7 * big} ${19 * big} 0" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>${lid}${lash}`;
    };
    s += eye(-ex + dx, -1) + eye(ex + dx, 1);
    // Sourcils
    const bw = cfg.brows ?? 4, bc = cfg.hairStyle === "wig" ? "#4a3220" : shade(cfg.hair, -0.25);
    const by = -20;
    const browShape = { neutral: [0, 0], smile: [-2, 0], laugh: [-3, 0], angry: [6, -6], shout: [7, -6], scared: [-6, 5], shock: [-8, 0], sad: [-3, 6], drunk: [-4, 2], sleep: [0, 0], smirk: [-4, -2], worried: [-3, 6] }[mood] ?? [0, 0];
    const [inner, outer] = browShape;
    s += `<path d="M${-ex - 12 + dx} ${by - outer} Q${-ex + dx} ${by - 6 - outer / 2} ${-ex + 11 + dx} ${by + inner}" stroke="${bc}" stroke-width="${bw}" fill="none" stroke-linecap="round"/>`;
    s += `<path d="M${ex + 12 + dx} ${by - (mood === "smirk" ? 6 : outer)} Q${ex + dx} ${by - 6 - outer / 2} ${ex - 11 + dx} ${by + inner}" stroke="${bc}" stroke-width="${bw}" fill="none" stroke-linecap="round"/>`;
    // Nez
    const nx = t * 11;
    s += `<path d="M${nx + 1} -2 C${nx - 2} 8 ${nx - 9} 14 ${nx - 7} 19 C${nx - 3} 23 ${nx + 3} 23 ${nx + 8} 19" stroke="${shade(skin, -0.38)}" stroke-width="2.4" fill="none" stroke-linecap="round"/><ellipse cx="${nx - 1}" cy="12" rx="5" ry="8" fill="#fff" opacity=".18"/>`;
    // Bouche
    const mx = t * 9, my = 35, lips = cfg.lips ?? shade(skin, -0.35);
    const M = {
      neutral: `<path d="M${mx - 11} ${my} q11 3 22 0" stroke="${shade(skin, -0.45)}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      smile: `<path d="M${mx - 15} ${my - 3} q15 14 30 0 q-15 5 -30 0z" fill="#7a2a22" stroke="${lips}" stroke-width="2.5"/><path d="M${mx - 12} ${my - 1} q12 3 24 0" stroke="#fff" stroke-width="3"/>`,
      laugh: `<path d="M${mx - 17} ${my - 4} q17 26 34 0z" fill="#6a1f1a" stroke="${lips}" stroke-width="2.5"/><path d="M${mx - 15} ${my - 2} h30" stroke="#fff" stroke-width="4"/><ellipse cx="${mx}" cy="${my + 9}" rx="7" ry="4" fill="#e0646a"/>`,
      shout: `<ellipse cx="${mx}" cy="${my + 3}" rx="13" ry="14" fill="#5a1515" stroke="${lips}" stroke-width="2.5"/><path d="M${mx - 9} ${my - 7} h18" stroke="#fff" stroke-width="3"/><ellipse cx="${mx}" cy="${my + 11}" rx="7" ry="4" fill="#d05a60"/>`,
      angry: `<path d="M${mx - 13} ${my + 3} q13 -9 26 0" stroke="${shade(skin, -0.45)}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`,
      scared: `<ellipse cx="${mx}" cy="${my + 2}" rx="8" ry="10" fill="#4a1212" stroke="${lips}" stroke-width="2"/>`,
      shock: `<ellipse cx="${mx}" cy="${my + 3}" rx="10" ry="13" fill="#4a1212" stroke="${lips}" stroke-width="2"/>`,
      sad: `<path d="M${mx - 11} ${my + 4} q11 -7 22 0" stroke="${shade(skin, -0.45)}" stroke-width="3" fill="none"/>`,
      drunk: `<path d="M${mx - 16} ${my - 3} q16 18 32 -2 q-14 6 -32 2z" fill="#7a2a22" stroke="${lips}" stroke-width="2.5"/><path d="M${mx - 13} ${my - 1} q13 3 26 -1" stroke="#fff" stroke-width="3"/><path d="M${mx + 10} ${my + 6} q2 8 -2 12" stroke="#cfe" stroke-width="3" opacity=".6"/>`,
      sleep: `<ellipse cx="${mx}" cy="${my + 1}" rx="5" ry="4" fill="#5a1a1a"/>`,
      smirk: `<path d="M${mx - 12} ${my + 1} q14 4 24 -6" stroke="${shade(skin, -0.45)}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      worried: `<path d="M${mx - 11} ${my + 2} q6 -4 11 0 q6 4 11 0" stroke="${shade(skin, -0.45)}" stroke-width="3" fill="none"/>`,
    };
    if (cfg.moustache === "huge") s += `<path d="M${mx} ${my - 8} C${mx - 10} ${my - 16} ${mx - 30} ${my - 14} ${mx - 40} ${my - 2} C${mx - 46} ${my + 6} ${mx - 54} ${my - 4} ${mx - 50} ${my - 12} C${mx - 52} ${my + 8} ${mx - 30} ${my + 8} ${mx} ${my - 2} C${mx + 30} ${my + 8} ${mx + 52} ${my + 8} ${mx + 50} ${my - 12} C${mx + 54} ${my - 4} ${mx + 46} ${my + 6} ${mx + 40} ${my - 2} C${mx + 30} ${my - 14} ${mx + 10} ${my - 16} ${mx} ${my - 8}Z" fill="${cfg.hair}" ${line}/>`;
    s += M[mood] ?? M.neutral;
    if (cfg.moustache === "thin") s += `<path d="M${mx - 13} ${my - 7} q13 -5 26 0" stroke="#1a1214" stroke-width="3" fill="none" opacity=".75"/>`;
    if (cfg.moustache === "gray") s += `<path d="M${mx - 16} ${my - 4} q16 -10 32 0 q-16 -2 -32 0z" fill="${cfg.hair}" stroke="#6a6866" stroke-width="3"/>`;
    if (mood === "sweat" || o.sweat) s += `<path d="M${fw - 8} -30 q6 10 0 16 q-6 -6 0 -16z" fill="#bfe6ff" stroke="#6aa6d0"/>`;
    return s;
  }

  function torso(cfg, o) {
    const of = cfg.outfit, sw = cfg.heavy ? 108 : cfg.female ? 68 : 80, col = of.color;
    const hipW = cfg.female ? sw + 4 : sw - 12;
    const id = K.id("t");
    let s = `<linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".45" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>`;
    const body = `M-22 74 C${-sw * 0.6} 82 ${-sw} 90 ${-sw} 128 L${-sw + 6} 250 C${-sw + 10} 300 ${-hipW} 340 ${-hipW} 400 L${hipW} 400 C${hipW} 340 ${sw - 10} 300 ${sw - 6} 250 L${sw} 128 C${sw} 90 ${sw * 0.6} 82 22 74Z`;
    const neck = `<path d="M-17 36 L-19 86 L19 86 L17 36Z" fill="${shade(cfg.skin, -0.2)}"/>`;
    if (of.type === "dress") {
      s += neck + `<path d="M${-sw} 112 C${-sw} 92 -40 80 0 80 C40 80 ${sw} 92 ${sw} 112 L${sw - 4} 140 Z" fill="${cfg.skin}"/><path d="M${-sw + 8} 140 C-30 122 30 122 ${sw - 8} 140 L${sw - 4} 250 C${sw} 300 ${hipW + 10} 350 ${hipW + 20} 420 L${-hipW - 20} 420 C${-hipW - 10} 350 ${-sw} 300 ${-sw + 4} 250Z" fill="${col}" ${line}/><path d="M${-sw + 20} 140 L${-sw + 26} 100 M${sw - 20} 140 L${sw - 26} 100" stroke="#ffd0ec" stroke-width="4"/>`;
      s += `<path d="M${-sw + 8} 140 C-30 122 30 122 ${sw - 8} 140 L${sw - 4} 250 C${sw} 300 ${hipW + 10} 350 ${hipW + 20} 420 L${-hipW - 20} 420 C${-hipW - 10} 350 ${-sw} 300 ${-sw + 4} 250Z" fill="url(#${id})"/>`;
      const r = K.rng(9); for (let i = 0; i < 10; i++) s += K.sparkle(-sw + 20 + r() * (sw * 2 - 40), 160 + r() * 220, 3 + r() * 4);
      return s;
    }
    s += neck + `<path d="${body}" fill="${of.type === "robe" ? "url(#quilt)" : col}" ${line}/>`;
    const shirt = of.shirt ?? "#fff";
    if (of.type === "suit" || of.type === "jacket" || of.type === "cardigan" || of.type === "zip") {
      s += `<path d="M-24 76 L0 ${of.type === "zip" ? 120 : 190} L24 76Z" fill="${shirt}" ${line}/>`;
      if (of.tie === "neck" || (of.type === "suit" && of.tie !== "none")) s += tie(of.tieColor ?? "#c0262d", "neck");
      if (of.type === "suit" || of.type === "jacket") s += `<path d="M-24 76 L-6 200 L-44 140 L-30 120 L-40 100Z M24 76 L6 200 L44 140 L30 120 L40 100Z" fill="${shade(col, -0.15)}" ${line}/>`;
      if (of.type === "zip") s += `<path d="M0 120 V400" stroke="#aaa" stroke-width="3"/><path d="M-22 76 L-12 112 L0 120 L12 112 L22 76" fill="${shade(col, 0.15)}" ${line}/>`;
      if (of.type === "cardigan") s += `<g fill="#d8cfb4">${[0, 1, 2, 3].map((i) => `<circle cx="-6" cy="${220 + i * 44}" r="5"/>`).join("")}</g>`;
      if (of.pocket) s += `<path d="M${sw * 0.35} 178 l14 -12 l10 12 l8 -10 v14 h-32z" fill="${of.pocket}"/>`;
    } else if (of.type === "shirt" || of.type === "blouse" || of.type === "polo") {
      if (of.print === "palms") { const r = K.rng(4); let p = ""; for (let i = 0; i < 16; i++) { const x = -sw + 10 + r() * (sw * 2 - 20), y = 110 + r() * 270; p += `<path d="M${x} ${y} q-14 -10 -24 -4 M${x} ${y} q10 -16 24 -10 M${x} ${y} q2 -18 -4 -24 M${x} ${y} l6 22" stroke="#ffe14a" stroke-width="4" fill="none" stroke-linecap="round"/>`; } s += `<g clip-path="url(#${id}c)">${p}</g><clipPath id="${id}c"><path d="${body}"/></clipPath>`; }
      const open = !of.tie || of.tie === "none" || of.tie === "head";
      if (of.collar === "wide") s += `<path d="M-22 74 L-50 108 L-6 128 L0 112 L6 128 L50 108 L22 74 L0 104Z" fill="${shade(col, 0.15)}" ${line}/><path d="M-10 90 L0 140 L10 90" fill="${cfg.skin}"/>`;
      else if (of.type === "polo") s += `<path d="M-22 74 L-36 100 L-4 108 L0 96 L4 108 L36 100 L22 74 L0 94Z" fill="${shade(col, 0.12)}" ${line}/><path d="M0 96 V150" stroke="${shade(col, -0.2)}" stroke-width="3"/>`;
      else s += `<path d="M-23 74 L-34 108 L-2 118 ${open ? "L0 104 L2 118" : ""} L34 108 L23 74 ${open ? "L0 100" : "L0 92"}Z" fill="${shade(col, 0.1)}" ${line}/>${open ? `<path d="M-8 88 L0 116 L8 88Z" fill="${shade(cfg.skin, -0.1)}"/>` : ""}<g fill="${shade(col, -0.25)}">${[0, 1, 2, 3, 4].map((i) => `<circle cx="1" cy="${140 + i * 52}" r="3.4"/>`).join("")}</g><path d="M0 118 V400" stroke="${shade(col, -0.12)}" stroke-width="2"/>`;
      if (of.tie === "neck") s += tie(of.tieColor ?? "#c0262d", "neck");
      if (of.tie === "loose") s += tie(of.tieColor ?? "#c0262d", "loose");
      if (of.vest) s += `<path d="M-36 100 L-6 210 L-${sw - 14} 360 L${-sw + 4} 150Z M36 100 L6 210 L${sw - 14} 360 L${sw - 4} 150Z" fill="${of.vest}" ${line}/>`;
    } else if (of.type === "track") {
      s += `<path d="M-22 74 L0 110 L22 74" fill="none" stroke="${of.stripe}" stroke-width="6"/><path d="M0 110 V400" stroke="#ddd" stroke-width="3"/><path d="M${-sw + 4} 130 L${-sw + 10} 400 M${sw - 4} 130 L${sw - 10} 400" stroke="${of.stripe}" stroke-width="8"/>`;
    } else if (of.type === "scrubs") {
      s += `<path d="M-24 74 L0 124 L24 74" fill="${shade(cfg.skin, -0.1)}" stroke="${shade(col, -0.2)}" stroke-width="4"/><rect x="${sw * 0.3}" y="150" width="34" height="30" rx="3" fill="${shade(col, -0.1)}"/><path d="M${sw * 0.3 + 8} 146 v12" stroke="#1a6aff" stroke-width="4"/>`;
    } else if (of.type === "robe") {
      s += `<path d="M-26 76 L20 260 L-6 400" stroke="#d37fa0" stroke-width="16" fill="none"/><path d="M-24 76 L0 140 L24 76" fill="#fff4f8" ${line}/><path d="M${-sw + 10} 270 Q0 286 ${sw - 10} 262" stroke="#e58fb0" stroke-width="12" fill="none"/>`;
    }
    if (of.apron || o.apron) s += apron(sw);
    if (cfg.chain) s += `<path d="M-24 80 Q0 134 24 80" stroke="#e7c040" stroke-width="5" fill="none" stroke-dasharray="5 2"/><circle cx="0" cy="128" r="9" fill="#e7c040" stroke="#a07a10"/>`;
    if (cfg.pearls) { let p = ""; for (let i = 0; i <= 12; i++) { const a = Math.PI * (0.15 + (0.7 * i) / 12); p += `<circle cx="${(Math.cos(a) * -30).toFixed(1)}" cy="${(70 + Math.sin(a) * 40).toFixed(1)}" r="4.5" fill="#fbf6ee" stroke="#c9bfae"/>`; } s += p; }
    s += `<path d="${body}" fill="url(#${id})"/>`;
    return s;
  }
  K.torsoWidth = (cfg) => (cfg.heavy ? 108 : cfg.female ? 68 : 80);

  function apron(sw) {
    return `<g><path d="M-26 76 L-34 130 M26 76 L34 130" stroke="#f4f2ea" stroke-width="7"/><path d="M${-sw + 18} 160 H${sw - 18} L${sw - 10} 400 H${-sw + 10}Z" fill="#fbfaf4" ${line}/><path d="M${-sw + 4} 240 H${sw - 4}" stroke="#f4f2ea" stroke-width="8"/>
<path d="M${-sw + 20} 160 H${sw - 20}" stroke="#d6d2c6" stroke-width="3"/>${K.chefLogo(0, 214, 0.62)}<text x="0" y="290" font-size="22" font-weight="800" text-anchor="middle" fill="#b0181e" font-family="Georgia,serif" font-style="italic">La Famiglia</text><path d="M-46 300 h92" stroke="#2a7d3a" stroke-width="3"/></g>`;
  }

  function tie(c, mode) {
    if (mode === "neck") return `<path d="M-9 84 h18 l-4 14 l10 140 l-15 22 l-15 -22 l10 -140z" fill="${c}" ${line}/><path d="M-4 120 l12 -10 M-6 160 l14 -12 M-6 200 l14 -12" stroke="${shade(c, -0.25)}" stroke-width="3"/>`;
    if (mode === "loose") return `<path d="M-14 112 h20 l-3 14 l16 120 l-16 22 l-16 -24 l12 -118z" fill="${c}" transform="rotate(-8)" ${line}/>`;
    return "";
  }
  // Cravate nouée façon « Rambo » sur le front (le détail clé de la photo du radar).
  K.rambo = (c = "#c0262d", fw = 42) => `<g><path d="M${-fw - 4} -40 C${-fw * 0.4} -50 ${fw * 0.4} -50 ${fw + 4} -40 L${fw + 4} -24 C${fw * 0.4} -34 ${-fw * 0.4} -34 ${-fw - 4} -24Z" fill="${c}" ${line}/><path d="M${-fw * 0.6} -42 l8 12 M${-fw * 0.1} -45 l8 12 M${fw * 0.4} -44 l8 12" stroke="${shade(c, -0.25)}" stroke-width="3"/>
<path d="M${fw + 2} -34 q14 -6 18 6 q-12 8 -18 -6z" fill="${shade(c, -0.1)}" ${line}/><path d="M${fw + 14} -30 C${fw + 44} -40 ${fw + 70} -10 ${fw + 76} 26 L${fw + 58} 30 C${fw + 52} 6 ${fw + 36} -14 ${fw + 16} -22Z" fill="${c}" ${line}/><path d="M${fw + 14} -26 C${fw + 30} -8 ${fw + 40} 30 ${fw + 34} 66 L${fw + 18} 62 C${fw + 22} 30 ${fw + 16} 4 ${fw + 8} -20Z" fill="${shade(c, 0.08)}" ${line}/></g>`;

  // Foulard léopard de Julie : tour de cou + pan qui tombe.
  K.scarf = (sw = 68) => `<g><path d="M-36 66 C-20 92 20 92 36 66 L44 92 C20 120 -20 120 -44 92Z" fill="url(#leopard)" ${line}/><path d="M18 100 C34 140 30 190 40 236 L14 240 C10 196 6 150 0 112Z" fill="url(#leopard)" ${line}/><path d="M18 100 C40 120 52 150 66 186 L46 196 C36 164 24 140 8 118Z" fill="url(#leopard)" ${line}/><path d="M-36 66 C-20 92 20 92 36 66" stroke="#000" stroke-opacity=".15" stroke-width="8" fill="none"/></g>`;

  function legs(cfg, o) {
    const pants = cfg.outfit.pants ?? "#2b2f3a", w = cfg.heavy ? 50 : 40, gap = cfg.heavy ? 34 : 26;
    const stance = o.stance ?? 0;
    if (cfg.outfit.type === "dress") return `<path d="M-30 420 L${-34 - stance} 730 M30 420 L${34 + stance} 730" stroke="${cfg.skin}" stroke-width="30" stroke-linecap="round"/><path d="M${-50 - stance} 742 h36 l4 -22 h-30z M${18 + stance} 742 h36 l-4 -22 h-30z" fill="#ffe07a" ${line}/>`;
    if (cfg.outfit.type === "robe") return `<path d="M${-cfg.fw - 30} 400 L${-cfg.fw - 40} 640 H${cfg.fw + 40} L${cfg.fw + 30} 400Z" fill="url(#quilt)" ${line}/><path d="M-30 640 v80 M30 640 v80" stroke="${cfg.skin}" stroke-width="24"/><path d="M-56 744 h44 v-18 h-40z M12 744 h44 l-4 -18 h-40z" fill="#ffd0e0" ${line}/>`;
    const lx = -gap / 2 - w / 2, rx = gap / 2 + w / 2;
    return `<path d="M${lx} 390 L${lx - stance} 726 M${rx} 390 L${rx + stance} 726" stroke="${INK}" stroke-opacity=".45" stroke-width="${w + 4}" stroke-linecap="round"/><path d="M${lx} 390 L${lx - stance} 726 M${rx} 390 L${rx + stance} 726" stroke="${pants}" stroke-width="${w}" stroke-linecap="round"/><path d="M${-gap / 2 - w} 400 H${gap / 2 + w}" stroke="${pants}" stroke-width="40"/>
<path d="M${lx - stance - 30} 752 q0 -26 26 -28 h20 v28z M${rx + stance + 30} 752 q0 -26 -26 -28 h-20 v28z" fill="#1a1a1e" ${line}/>`;
  }

  // ——— Le personnage complet
  K.person = function (who, o = {}) {
    const base = typeof who === "string" ? CAST[who] : who;
    const cfg = { ...base, ...(o.cfg ?? {}), outfit: { ...base.outfit, ...(o.outfit ?? {}) } };
    if (o.glasses !== undefined) cfg.glasses = o.glasses;
    const sw = K.torsoWidth(cfg);
    const hs = hair(o.hairStyle ?? cfg.hairStyle, cfg.hair, cfg.fw ?? 43);
    const sleeve = cfg.outfit.type === "suit" || cfg.outfit.type === "jacket" || cfg.outfit.type === "cardigan" || cfg.outfit.type === "zip" ? cfg.outfit.color : cfg.outfit.type === "robe" ? "#f2a7c3" : cfg.outfit.color === "url(#sequins)" ? cfg.skin : cfg.outfit.color;
    const L = arm(-1, cfg, 0, sw, sleeve, cfg.skin, o.left ?? "down", o.holdL, false);
    const R = arm(1, cfg, 0, sw, sleeve, cfg.skin, o.right ?? "down", o.holdR, false);
    const frontArms = (p) => { const a = Array.isArray(p) ? p : POSES[p] ?? POSES.down; return a[1] < -40 || a[0] > 60; };
    let s = "";
    if (!o.bust) s += legs(cfg, o);
    if (hs.back) s += `<g transform="rotate(${o.tilt ?? 0})">${hs.back}</g>`;
    if (!frontArms(o.left ?? "down")) s += L.svg;
    if (!frontArms(o.right ?? "down")) s += R.svg;
    s += torso(cfg, o);
    if (cfg.scarf && !o.noScarf) s += K.scarf(sw);
    if (frontArms(o.left ?? "down")) s += L.svg;
    if (frontArms(o.right ?? "down")) s += R.svg;
    s += `<g transform="rotate(${o.tilt ?? 0})">${face(cfg, o)}${hs.front}${glasses(cfg.glasses, cfg.fw ?? 43, o.turn ?? 0)}${o.rambo ? K.rambo(o.rambo === true ? "#c0262d" : o.rambo, (cfg.fw ?? 43)) : ""}${o.headExtra ?? ""}</g>`;
    if (o.extra) s += o.extra;
    return `<g>${s}</g>`;
  };
  // Ombre portée (flash sur un mur) : la même silhouette, décalée et floue.
  K.withShadow = (inner, dx = 26, dy = 18, filter = "shadow") => `<g transform="translate(${dx} ${dy})" filter="url(#${filter})">${inner}</g>${inner}`;
  // Silhouette pleine (contre-jour, flou de caméra).
  K.silhouette = (inner, color = "#0a0a10") => `<g filter="url(#sil_${color.slice(1)})">${inner}</g><filter id="sil_${color.slice(1)}"><feFlood flood-color="${color}"/><feComposite in2="SourceAlpha" operator="in"/></filter>`;
})();
