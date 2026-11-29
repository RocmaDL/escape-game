// Décors récurrents : la salle disco de la Colombière, la cuisine du traiteur, l’open space de Synergex,
// l’allée des Magnolias vue par la DingDong Cam. Chaque fonction renvoie du SVG plein cadre.
(function () {
  const K = window.K;

  // Salle de la « Synergie Disco Night » : violet profond, boule à facettes, faisceaux, piste lumineuse.
  K.discoRoom = (w, h, o = {}) => {
    const seed = o.seed ?? 1, floorY = o.floorY ?? h * 0.72;
    let s = `<linearGradient id="dr${seed}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12051f"/><stop offset=".6" stop-color="#3a0d5c"/><stop offset="1" stop-color="#1b0b33"/></linearGradient><rect width="${w}" height="${h}" fill="url(#dr${seed})"/>`;
    // Rideaux à paillettes au fond
    for (let i = 0; i < w / 18; i++) s += `<rect x="${i * 18}" y="${h * 0.05}" width="9" height="${floorY - h * 0.05}" fill="${i % 3 ? "#5a2a8a" : "#c48af0"}" opacity="${0.12 + (i % 5) * 0.04}"/>`;
    // Banderole
    if (o.banner !== false) s += `<g transform="translate(${w / 2} ${h * 0.16}) rotate(-2)"><rect x="${-w * 0.36}" y="-34" width="${w * 0.72}" height="68" rx="6" fill="#ffd60a"/><text y="16" font-size="${Math.round(w * 0.045)}" font-weight="900" text-anchor="middle" fill="#3a0d5c" letter-spacing="3">SYNERGIE DISCO NIGHT</text></g>`;
    s += K.beams(w / 2, h * 0.08, 9, { len: h * 1.4, seed: seed + 2, spread: 140, start: 20, opacity: 0.14 });
    s += K.bokeh(o.bokeh ?? 40, { w, h, y0: 0, y1: floorY, seed: seed + 5, rmin: w * 0.01, rmax: w * 0.045, opacity: 0.5 });
    // Piste de danse en damier lumineux, en perspective
    const cols = ["#ff4fb3", "#7b5cff", "#30d5ff", "#ffd60a", "#ff7a2a"];
    s += `<rect y="${floorY}" width="${w}" height="${h - floorY}" fill="#120818"/>`;
    const rows = 6, vx = w / 2;
    for (let r = 0; r < rows; r++) {
      const y0 = floorY + ((h - floorY) * Math.pow(r / rows, 1.6)), y1 = floorY + ((h - floorY) * Math.pow((r + 1) / rows, 1.6));
      for (let c = -8; c < 8; c++) {
        const k0 = 0.6 + (r / rows) * 1.6, k1 = 0.6 + ((r + 1) / rows) * 1.6, cw = w / 8;
        const x00 = vx + c * cw * k0 * 0.5, x01 = vx + (c + 1) * cw * k0 * 0.5, x10 = vx + c * cw * k1 * 0.5, x11 = vx + (c + 1) * cw * k1 * 0.5;
        const col = cols[Math.abs(c * 3 + r * 7 + seed) % cols.length], lit = Math.abs(c + r + seed) % 3 === 0;
        s += `<path d="M${x00} ${y0} L${x01} ${y0} L${x11} ${y1} L${x10} ${y1}Z" fill="${col}" opacity="${lit ? 0.75 : 0.16}" stroke="#000" stroke-opacity=".5" stroke-width="2"/>`;
      }
    }
    if (o.ball !== false) s += K.discoBall(o.ballX ?? w * 0.78, o.ballY ?? h * 0.1, w * 0.06);
    return s;
  };

  // Couloir de service / cuisine du traiteur (inox, caisses de tomates, panneau « Personnel »).
  K.kitchen = (w, h) => {
    let s = `<linearGradient id="kt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2a2e"/><stop offset="1" stop-color="#4a4640"/></linearGradient><rect width="${w}" height="${h}" fill="url(#kt)"/>`;
    s += `<rect y="${h * 0.66}" width="${w}" height="${h * 0.34}" fill="url(#tiles)" opacity=".5"/>`;
    for (let i = 0; i < 3; i++) s += `<rect x="${w * 0.05}" y="${h * (0.18 + i * 0.15)}" width="${w * 0.4}" height="10" fill="#b8bcc2"/>${[...Array(5)].map((_, k) => `<rect x="${w * 0.07 + k * w * 0.075}" y="${h * (0.18 + i * 0.15) - 70}" width="${w * 0.06}" height="70" rx="6" fill="${["#c0392b", "#e0dcd0", "#2a7d3a", "#d4a04a", "#9a9aa0"][(k + i) % 5]}"/>`).join("")}`;
    s += `<rect x="${w * 0.6}" y="${h * 0.12}" width="${w * 0.3}" height="${h * 0.6}" fill="#55585e" stroke="#777" stroke-width="6"/><rect x="${w * 0.64}" y="${h * 0.2}" width="${w * 0.22}" height="${h * 0.08}" fill="#fff"/><text x="${w * 0.75}" y="${h * 0.255}" font-size="${w * 0.03}" font-weight="800" text-anchor="middle" fill="#b0181e">PERSONNEL</text>`;
    s += `<rect x="${w * 0.55}" y="0" width="${w * 0.12}" height="${h * 0.04}" fill="#fff8e0"/><ellipse cx="${w * 0.61}" cy="${h * 0.05}" rx="${w * 0.3}" ry="${h * 0.12}" fill="#fff6d8" opacity=".18" filter="url(#bigglow)"/>`;
    return s;
  };

  // Open space Synergex, fin de journée (néons blancs, écrans, plantes en plastique).
  K.office = (w, h) => {
    let s = `<linearGradient id="of" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd6de"/><stop offset="1" stop-color="#9aa4b0"/></linearGradient><rect width="${w}" height="${h}" fill="url(#of)"/>`;
    for (let i = 0; i < 4; i++) s += `<rect x="${i * w * 0.27 + 20}" y="${h * 0.04}" width="${w * 0.2}" height="16" rx="6" fill="#fbfdff"/><rect x="${i * w * 0.27 + 20}" y="${h * 0.04}" width="${w * 0.2}" height="16" fill="#fff" filter="url(#glow)"/>`;
    s += `<rect x="0" y="${h * 0.12}" width="${w}" height="${h * 0.28}" fill="#4a6a8a"/><g fill="#2a3a50">${[...Array(9)].map((_, i) => `<rect x="${i * w / 9}" y="${h * (0.2 + (i % 3) * 0.03)}" width="${w / 12}" height="${h * 0.3}"/>`).join("")}</g><g fill="#ffd98a" opacity=".7">${[...Array(30)].map((_, i) => `<rect x="${(i * 53) % w}" y="${h * 0.24 + ((i * 37) % (h * 0.12))}" width="8" height="10"/>`).join("")}</g>`;
    s += `<path d="M0 ${h * 0.12} H${w} M0 ${h * 0.4} H${w}" stroke="#e8ecf0" stroke-width="10"/>${[1, 2, 3].map((i) => `<rect x="${(i * w) / 4 - 5}" y="${h * 0.12}" width="10" height="${h * 0.28}" fill="#e8ecf0"/>`).join("")}`;
    s += `<rect x="0" y="${h * 0.4}" width="${w}" height="${h * 0.6}" fill="#b4bcc6"/><path d="M0 ${h * 0.62} H${w}" stroke="#8a929c" stroke-width="3"/>`;
    s += `<g transform="translate(${w * 0.1} ${h * 0.58})"><rect x="-40" y="-120" width="140" height="90" rx="6" fill="#1a1a1e"/><rect x="-34" y="-114" width="128" height="78" fill="#3a6ad0"/><rect x="20" y="-30" width="20" height="30" fill="#333"/></g>`;
    s += `<g transform="translate(${w * 0.88} ${h * 0.6})"><path d="M-30 0 h60 l-8 60 h-44z" fill="#8a6a4a"/><path d="M0 0 q-40 -60 -20 -120 M0 0 q30 -70 10 -130 M0 0 q50 -40 50 -90" stroke="#3a8a4a" stroke-width="14" fill="none" stroke-linecap="round"/></g>`;
    return s;
  };

  // L’allée des Magnolias vue de la sonnette de Gérard (n° 14) : en face, le portail et la maison du n° 15.
  K.magnolias = (w, h, o = {}) => {
    const gy = h * 0.42;
    let s = `<rect width="${w}" height="${h}" fill="#0c0f14"/><rect y="0" width="${w}" height="${gy}" fill="#141a22"/>`;
    // Maison du PDG au fond
    s += `<path d="M${w * 0.42} ${gy} V${h * 0.2} L${w * 0.62} ${h * 0.08} L${w * 0.86} ${h * 0.2} V${gy}Z" fill="#2a2e36"/><rect x="${w * 0.48}" y="${h * 0.24}" width="${w * 0.06}" height="${h * 0.08}" fill="${o.lights ? "#d8c690" : "#1a1e24"}"/><rect x="${w * 0.72}" y="${h * 0.24}" width="${w * 0.06}" height="${h * 0.08}" fill="${o.lights ? "#d8c690" : "#1a1e24"}"/><rect x="${w * 0.6}" y="${h * 0.28}" width="${w * 0.05}" height="${h * 0.14}" fill="${o.door ? "#e8dcb0" : "#1a1e24"}"/>`;
    // Allée (descente) et trottoir
    s += `<rect y="${gy}" width="${w}" height="${h - gy}" fill="#22262c"/><path d="M${w * 0.55} ${gy} L${w * 0.68} ${gy} L${w * 1.05} ${h} L${w * 0.2} ${h}Z" fill="#33373e"/>`;
    s += `<path d="M0 ${h * 0.62} H${w}" stroke="#4a4e56" stroke-width="10"/>`;
    // Piliers du portail (doré, défoncé si o.broken)
    s += `<rect x="${w * 0.5}" y="${h * 0.3}" width="${w * 0.03}" height="${h * 0.14}" fill="#55585e"/><rect x="${w * 0.7}" y="${h * 0.3}" width="${w * 0.03}" height="${h * 0.14}" fill="#55585e"/>`;
    s += o.broken
      ? `<path d="M${w * 0.53} ${h * 0.33} l${w * 0.05} ${h * 0.1} M${w * 0.7} ${h * 0.32} l-${w * 0.06} ${h * 0.12}" stroke="#a08a50" stroke-width="5"/>`
      : `<path d="M${w * 0.53} ${h * 0.32} H${w * 0.7} M${w * 0.53} ${h * 0.36} H${w * 0.7}" stroke="#a08a50" stroke-width="4"/>${[...Array(8)].map((_, i) => `<path d="M${w * (0.535 + i * 0.021)} ${h * 0.31} V${h * 0.43}" stroke="#a08a50" stroke-width="3"/>`).join("")}`;
    // Hortensias de chaque côté
    s += `<g transform="scale(${w / 1080})">${K.hydrangeas(0, gy * (1080 / w) + 120, 380, 160, 4)}${K.hydrangeas(780, gy * (1080 / w) + 110, 300, 140, 6)}</g>`;
    // Lampadaire de rue
    s += `<rect x="${w * 0.92}" y="${h * 0.05}" width="8" height="${h * 0.4}" fill="#3a3a40"/><circle cx="${w * 0.92}" cy="${h * 0.05}" r="${w * 0.12}" fill="#cfcfcf" opacity=".25" filter="url(#bigglow)"/>`;
    return s;
  };

  // Rendu « caméra de sonnette » : grand-angle, N&B infrarouge, bruit, horodatage.
  K.doorbellFx = [
    ["fisheye", { k: 0.4 }],
    ["bw", { tint: [0.95, 1, 0.97] }],
    ["tone", { contrast: 1.25, exposure: 1.15, lift: 0.05 }],
    ["pixel", { factor: 2.4 }],
    ["vignette", { amount: 0.8, inner: 0.25 }],
    ["grain", { amount: 0.09, chroma: 0, shadows: 1.6 }],
    ["scan", { amount: 0.08, step: 4 }],
  ];
  K.doorbellOsd = (stamp, w) => `<div class="osd" style="left:${w * 0.03}px;top:${w * 0.03}px;font-size:${w * 0.032}px"><span style="color:#ff3b30">●</span> REC&nbsp;&nbsp;DINGDONG&nbsp;CAM-14</div><div class="osd" style="right:${w * 0.03}px;bottom:${w * 0.03}px;font-size:${w * 0.034}px">${stamp}</div><div class="osd" style="left:${w * 0.03}px;bottom:${w * 0.03}px;font-size:${w * 0.026}px;opacity:.8">IR ON · 1080p→480p</div>`;
})();

// Photo du radar feu rouge (0 h 52, carrefour du Burger Titan) : vue d’ensemble + agrandissement du pare-brise.
// sharp=false : version floue (police) ; sharp=true : version « défloutée » par Jojo, en couleur.
(function () {
  const K = window.K;
  K.radarScene = (sharp) => {
    const W = 1440, H = 960, L = 440;
    let s = `<rect width="${W}" height="${H}" fill="#0b0b0d"/>`;
    // Vue d’ensemble à gauche
    s += `<g><rect width="${L}" height="${H}" fill="#121316"/><rect y="560" width="${L}" height="400" fill="#202226"/>
<path d="M0 640 H${L}" stroke="#ddd" stroke-width="8" stroke-dasharray="40 30" opacity=".5"/><path d="M0 760 H${L}" stroke="#fff" stroke-width="22" opacity=".55"/>
${K.at(220, 900, 0.82, K.suvFront({ lights: true, plate: "GZ-777-LB" }))}
${K.trafficLight(400, 120, 0.7, "red")}
<circle cx="220" cy="420" r="260" fill="#fff" opacity=".12" filter="url(#bigglow)"/></g>`;
    // Agrandissement : intérieur à travers le pare-brise
    const X = L + 10, Wz = W - X;
    const id = "ws";
    s += `<clipPath id="${id}"><path d="M${X + 60} 120 L${W - 60} 120 L${W - 10} ${H - 40} L${X + 10} ${H - 40}Z"/></clipPath>`;
    s += `<rect x="${X}" y="0" width="${Wz}" height="${H}" fill="${K.BESTIA.YEL}"/><rect x="${X}" y="0" width="${Wz}" height="${H}" fill="#000" opacity=".25"/>`;
    let inside = `<rect x="${X}" y="0" width="${Wz}" height="${H}" fill="#1a1c22"/>`;
    inside += `<path d="M${X} 160 H${W}" stroke="#2a2c34" stroke-width="80"/><rect x="${X + 380}" y="300" width="120" height="320" fill="#121318"/>`;
    // Enzo, terrorisé, sur la banquette arrière (derrière le siège passager)
    const enzo = K.at(X + 300, 410, 1.05, K.person("enzo", { mood: "scared", left: "face", right: "face", turn: 0.3, bust: true, glasses: { kind: "shades", on: "head" } }));
    inside += sharp ? enzo : `<g filter="url(#rb4)">${enzo}</g>`;
    inside += `<path d="M${X + 170} 980 L${X + 180} 640 Q${X + 260} 580 ${X + 340} 640 L${X + 350} 980Z" fill="#2c2a30"/><rect x="${X + 200}" y="570" width="120" height="90" rx="30" fill="#34323a"/>`;
    // Le conducteur (côté droit de l’image : conduite à gauche vue de face)
    const driver = K.at(X + 690, 400, 1.75, K.person("gaetan", { mood: "drunk", left: "wheel", right: "wheel", rambo: true, tilt: -6, turn: -0.15, bust: true }));
    inside += sharp ? driver : `<g filter="url(#rb16)">${driver}</g><g filter="url(#rb5)" opacity=".9">${K.at(X + 690, 400, 1.75, `<g transform="rotate(-6)">${K.rambo("#5a1010", 43)}</g>`)}</g>`;
    // Volant
    inside += `<g transform="translate(${X + 690} 900)"><ellipse rx="230" ry="70" fill="none" stroke="#0e0e10" stroke-width="34"/><path d="M-60 -10 h120 v40 h-120z" fill="#0e0e10"/></g>`;
    // Rétroviseur, pendentif « sapin » et chapelet de dés en peluche
    inside += `<rect x="${X + 420}" y="150" width="170" height="50" rx="14" fill="#0e0e10"/><path d="M${X + 505} 200 v70" stroke="#888" stroke-width="2"/><path d="M${X + 505} 270 l-18 40 h36z" fill="#3a8a3a"/>`;
    inside += `<g transform="translate(${X + 560} 230)"><path d="M0 0 v40" stroke="#aaa"/><rect x="-16" y="40" width="32" height="32" rx="6" fill="#ffcf1a" stroke="#6c2bb3" stroke-width="4"/><rect x="16" y="56" width="32" height="32" rx="6" fill="#6c2bb3" stroke="#ffcf1a" stroke-width="4"/></g>`;
    // Reflets sur le pare-brise
    inside += `<path d="M${X + 80} 130 L${X + 260} 130 L${X + 120} ${H} L${X - 60} ${H}Z" fill="#fff" opacity=".07"/><path d="M${W - 260} 130 L${W - 200} 130 L${W - 360} ${H} L${W - 420} ${H}Z" fill="#fff" opacity=".06"/>`;
    s += `<g clip-path="url(#${id})">${inside}</g>`;
    s += `<path d="M${X + 60} 120 L${W - 60} 120 L${W - 10} ${H - 40} L${X + 10} ${H - 40}Z" fill="none" stroke="#111" stroke-width="10"/>`;
    s += `<rect x="${X - 2}" y="0" width="12" height="${H}" fill="#000"/>`;
    s += `<filter id="rb16" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16 9"/></filter><filter id="rb5" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6 4"/></filter><filter id="rb4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>`;
    return s;
  };
})();
