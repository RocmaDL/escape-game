import "server-only";

// Images de SECOURS dessinées en SVG côté serveur. Les vraies images sont les fichiers de
// media/out/<id>.webp, fabriqués par media/src/images/render.mjs (scènes HTML/CSS/three.js
// développées comme de vraies photos, sans IA) : la route des médias les sert en premier et
// ne tombe sur ce fichier que si un id n’a pas de fichier. Les dessins ci-dessous gardent les
// détails dont les énigmes ont besoin (plaque, heure, foulard, cravate…). Comme les fichiers,
// ils ne partent vers un appareil que si l’élément qui les contient a été livré (allowedMedia).

type Arms = "down" | "up" | "one" | "mic" | "bat" | "phone";
interface P {
  skin?: string;
  shirt?: string;
  pants?: string;
  hair?: string;
  hairStyle?: "short" | "long" | "bald" | "wig" | "bun" | "curly";
  arms?: Arms;
  mood?: "smile" | "angry" | "scared" | "neutral" | "shout";
  extra?: string;
  tie?: "neck" | "head" | "none";
  scarf?: boolean;
  beard?: boolean;
  apron?: boolean;
  glasses?: boolean;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function svg(w: number, h: number, body: string, defs = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="-apple-system,Helvetica,Arial,sans-serif"><defs>${DEFS}${defs}</defs>${body}</svg>`;
}

const DEFS = `
<filter id="blur2"><feGaussianBlur stdDeviation="2"/></filter>
<filter id="blur6"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="blur12"><feGaussianBlur stdDeviation="12"/></filter>
<filter id="noise"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .18 0"/></filter>
<filter id="gray"><feColorMatrix type="saturate" values="0.05"/></filter>
<filter id="sepia"><feColorMatrix values=".39 .77 .19 0 0 .35 .69 .17 0 0 .27 .53 .13 0 0 0 0 0 1 0"/></filter>
<radialGradient id="vig" cx="50%" cy="50%" r="70%"><stop offset="60%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".65"/></radialGradient>
<pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="2" fill="#000" opacity=".22"/></pattern>
<pattern id="leopard" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#e2b15a"/><g fill="#3a2414"><circle cx="4" cy="4" r=".7"/><circle cx="6.2" cy="3.4" r=".7"/><circle cx="5.2" cy="5.6" r=".7"/><circle cx="3.6" cy="5.2" r=".6"/><circle cx="5" cy="4.4" r="1.05"/><circle cx="12" cy="12" r=".65"/><circle cx="13.8" cy="11.4" r=".65"/><circle cx="12.8" cy="13.4" r=".65"/><circle cx="11.2" cy="12.6" r=".55"/><circle cx="12.6" cy="12.2" r="1"/></g></pattern>
<pattern id="sequins" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#e04fa3"/><circle cx="4" cy="4" r="2" fill="#ffd1ec"/></pattern>
<linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1026"/><stop offset="1" stop-color="#1d1638"/></linearGradient>
<linearGradient id="disco" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a0d5c"/><stop offset=".5" stop-color="#7a1fa2"/><stop offset="1" stop-color="#1b1464"/></linearGradient>
<linearGradient id="office" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9dde3"/><stop offset="1" stop-color="#aeb6c1"/></linearGradient>
`;

function person(x: number, y: number, s: number, o: P = {}) {
  const skin = o.skin ?? "#f1c7a3";
  const shirt = o.shirt ?? "#4a6fa5";
  const pants = o.pants ?? "#2b2f3a";
  const hair = o.hair ?? "#3b2a1e";
  const arms = o.arms ?? "down";
  const mood = o.mood ?? "neutral";
  let armsSvg = "";
  const arm = (ax: number, rot: number, extra = "") =>
    `<g transform="translate(${ax} -128) rotate(${rot})"><rect x="-7" y="0" width="14" height="62" rx="7" fill="${shirt}"/><circle cx="0" cy="64" r="8" fill="${skin}"/>${extra}</g>`;
  if (arms === "down") armsSvg = arm(-30, 12) + arm(30, -12);
  if (arms === "up") armsSvg = arm(-30, 150) + arm(30, -150);
  if (arms === "one") armsSvg = arm(-30, 12) + arm(30, -145);
  if (arms === "mic") armsSvg = arm(-30, 12) + arm(28, -160, `<rect x="-5" y="60" width="10" height="26" rx="4" fill="#222"/><circle cx="0" cy="88" r="8" fill="#555"/>`);
  if (arms === "bat") armsSvg = arm(-30, 160) + arm(30, -160, `<rect x="-6" y="40" width="12" height="90" rx="6" fill="#c8a06a" transform="rotate(10)"/>`);
  if (arms === "phone") armsSvg = arm(-30, 12) + arm(28, -120, `<rect x="-9" y="56" width="18" height="30" rx="4" fill="#111"/>`);
  const mouth =
    mood === "smile" ? `<path d="M-8 -152 q8 8 16 0" stroke="#5a2a1a" stroke-width="2.5" fill="none" stroke-linecap="round"/>` :
    mood === "angry" ? `<path d="M-8 -150 q8 -6 16 0" stroke="#5a2a1a" stroke-width="2.5" fill="none"/><path d="M-12 -170 l8 3 M12 -170 l-8 3" stroke="#3b2a1e" stroke-width="2.5"/>` :
    mood === "shout" ? `<ellipse cx="0" cy="-151" rx="7" ry="8" fill="#5a1a1a"/><path d="M-12 -171 l8 4 M12 -171 l-8 4" stroke="#3b2a1e" stroke-width="2.5"/>` :
    mood === "scared" ? `<ellipse cx="0" cy="-151" rx="5" ry="6" fill="#5a1a1a"/>` :
    `<path d="M-6 -152 h12" stroke="#5a2a1a" stroke-width="2.5" stroke-linecap="round"/>`;
  const eyes = mood === "scared"
    ? `<circle cx="-8" cy="-164" r="4.4" fill="#fff"/><circle cx="8" cy="-164" r="4.4" fill="#fff"/><circle cx="-8" cy="-164" r="2.1" fill="#111"/><circle cx="8" cy="-164" r="2.1" fill="#111"/>`
    : `<circle cx="-8" cy="-164" r="3.6" fill="#fff"/><circle cx="8" cy="-164" r="3.6" fill="#fff"/><circle cx="-7.2" cy="-164" r="1.8" fill="#1a1a1a"/><circle cx="8.8" cy="-164" r="1.8" fill="#1a1a1a"/><circle cx="-6.4" cy="-165.2" r=".6" fill="#fff"/><circle cx="9.6" cy="-165.2" r=".6" fill="#fff"/>`;
  let hairSvg = "";
  switch (o.hairStyle ?? "short") {
    case "short": hairSvg = `<path d="M-23 -166 q2 -26 23 -27 q22 1 23 27 q-10 -12 -23 -12 q-13 0 -23 12z" fill="${hair}"/>`; break;
    case "long": hairSvg = `<path d="M-25 -160 q0 -34 25 -34 q25 0 25 34 v40 h-8 v-36 q-17 -14 -34 0 v36 h-8z" fill="${hair}"/>`; break;
    case "wig": hairSvg = `<path d="M-30 -150 q-6 -48 30 -48 q36 0 30 48 q4 30 -6 46 q-6 -30 -4 -50 q-20 -16 -40 0 q2 20 -4 50 q-10 -16 -6 -46z" fill="#ffe066"/>`; break;
    case "bun": hairSvg = `<circle cx="0" cy="-194" r="11" fill="${hair}"/><path d="M-23 -166 q2 -26 23 -27 q22 1 23 27 q-10 -12 -23 -12 q-13 0 -23 12z" fill="${hair}"/>`; break;
    case "curly": hairSvg = `<g fill="${hair}"><circle cx="-16" cy="-180" r="10"/><circle cx="0" cy="-188" r="11"/><circle cx="16" cy="-180" r="10"/><circle cx="-21" cy="-166" r="7"/><circle cx="21" cy="-166" r="7"/></g>`; break;
    case "bald": hairSvg = `<path d="M-23 -160 q-2 -8 2 -10 M23 -160 q2 -8 -2 -10" stroke="${hair}" stroke-width="5"/>`; break;
  }
  const beard = o.beard ? `<path d="M-20 -160 q0 22 20 24 q20 -2 20 -24 q-4 10 -20 10 q-16 0 -20 -10z" fill="#3a2b20" opacity=".55"/>` : "";
  const glasses = o.glasses ? `<g stroke="#ff2fb3" stroke-width="3" fill="#000" fill-opacity=".55"><circle cx="-9" cy="-164" r="7"/><circle cx="9" cy="-164" r="7"/><path d="M-2 -164 h4"/></g>` : "";
  const tie = o.tie === "neck"
    ? `<path d="M-6 -140 h12 l-1 8 l7 42 l-12 12 l-12 -12 l7 -42z" fill="#9b2c1c"/><path d="M-2 -136 h4 l1 10 h-6z" fill="#6e1d12"/>`
    : o.tie === "head"
    ? `<path d="M-28 -176 h56 v14 h-56z" fill="#c0392b"/><path d="M-6 -166 h12 l2 8 l9 28 l-17 8 l-17 -8 l9 -28z" fill="#9b2c1c"/>`
    : "";
  const scarf = o.scarf ? `<path d="M-36 -150 q36 22 72 0 v16 q-36 18 -72 0z" fill="url(#leopard)"/><path d="M10 -136 l14 78 l-20 8 l-12 -70z" fill="url(#leopard)"/><path d="M-16 -136 l-10 64 l16 6z" fill="url(#leopard)"/>` : "";
  const apron = o.apron ? `<path d="M-22 -120 h44 v70 q-22 8 -44 0z" fill="#fbfbf5"/><text x="0" y="-88" font-size="8" text-anchor="middle" fill="#b0181e" font-weight="700">La Famiglia</text>` : "";
  return `<g transform="translate(${x} ${y}) scale(${s})">
<ellipse cx="0" cy="6" rx="36" ry="8" fill="#000" opacity=".28"/>
<rect x="-20" y="-72" width="15" height="72" rx="6" fill="${pants}"/><rect x="5" y="-72" width="15" height="72" rx="6" fill="${pants}"/>
${armsSvg}
<rect x="-28" y="-142" width="56" height="80" rx="16" fill="${shirt}"/>${apron}${tie === "" || o.tie === "head" ? "" : tie}${scarf}
<rect x="-7" y="-146" width="14" height="10" fill="${skin}"/>
<ellipse cx="-22" cy="-164" rx="5" ry="7" fill="${skin}"/><ellipse cx="22" cy="-164" rx="5" ry="7" fill="${skin}"/>
<circle cx="0" cy="-164" r="23" fill="${skin}"/>${beard}${eyes}${mouth}${hairSvg}${glasses}${o.tie === "head" ? tie : ""}${o.extra ?? ""}
</g>`;
}

function suv(x: number, y: number, s: number, o: { plate?: string; mud?: boolean; rear?: boolean; label?: string; flip?: boolean; logo?: boolean; door?: boolean } = {}) {
  const plate = o.plate ?? "";
  const plateSvg = plate
    ? `<g transform="translate(${o.rear ? 0 : 78} ${o.rear ? 22 : 48})"><rect x="-54" y="-13" width="108" height="26" rx="3" fill="#f7f7f2" stroke="#1c1c1c" stroke-width="1.4"/><rect x="-54" y="-13" width="16" height="26" fill="#1f4fbf"/><text x="10" y="5" font-size="13" font-weight="800" text-anchor="middle" fill="#141414" font-family="Menlo,monospace">${esc(plate)}</text>${o.mud ? `<path d="M8 -14 q14 8 12 16 q18 -2 28 10 v10 h-48z" fill="#5c3b22" opacity=".92"/>` : ""}</g>`
    : "";
  if (o.rear) {
    return `<g transform="translate(${x} ${y}) scale(${s})">
<rect x="-90" y="-70" width="180" height="110" rx="22" fill="#ffd60a"/>
<rect x="-70" y="-60" width="140" height="44" rx="10" fill="#1d2633"/>
${o.label ? `<text x="0" y="-32" font-size="17" font-weight="800" text-anchor="middle" fill="#fff" opacity=".95">${esc(o.label)}</text>` : ""}
<rect x="-90" y="-6" width="180" height="9" fill="#7b2fbf"/><rect x="-90" y="8" width="180" height="5" fill="#7b2fbf"/>
<rect x="-86" y="-2" width="18" height="10" rx="3" fill="#ff3b30"/><rect x="68" y="-2" width="18" height="10" rx="3" fill="#ff3b30"/>
${plateSvg}
<rect x="-80" y="38" width="34" height="18" rx="6" fill="#111"/><rect x="46" y="38" width="34" height="18" rx="6" fill="#111"/>
</g>`;
  }
  return `<g transform="translate(${x} ${y}) scale(${o.flip ? -s : s} ${s})">
<path d="M-110 30 v-40 q0 -14 14 -16 l36 -4 l30 -34 q8 -8 20 -8 h86 q12 0 18 10 l20 34 q24 4 26 20 v38z" fill="#ffd60a"/>
<path d="M-50 -30 l26 -30 h40 v30z" fill="#1d2633"/><path d="M24 -60 h40 q8 0 12 6 l16 24 h-68z" fill="#1d2633"/>
<rect x="-110" y="0" width="230" height="8" fill="#7b2fbf"/><rect x="-110" y="12" width="230" height="4" fill="#7b2fbf"/>
${o.logo ? `<g transform="translate(-6 -8)"><circle r="11" fill="#fff"/><path d="M-6 -2 q6 -6 12 0" stroke="#111" stroke-width="2.4" fill="none"/><circle cx="0" cy="4" r="3" fill="#3a7d2c"/></g>` : ""}
${o.door ? `<g transform="translate(-96 -6) rotate(-26)"><rect x="0" y="-34" width="58" height="72" rx="5" fill="#e6bc00"/></g>` : ""}
<circle cx="-70" cy="32" r="22" fill="#111"/><circle cx="-70" cy="32" r="9" fill="#888"/><circle cx="78" cy="32" r="22" fill="#111"/><circle cx="78" cy="32" r="9" fill="#888"/>
<rect x="112" y="-6" width="10" height="8" rx="2" fill="#fff6b0"/>
${plateSvg}
</g>`;
}

function clio(x: number, y: number, s: number, flip = false) {
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">
<path d="M-90 28 v-30 q0 -12 12 -14 l28 -4 l24 -26 q6 -6 16 -6 h56 q10 0 16 8 l18 24 q20 4 20 18 v30z" fill="#9aa1a8"/>
<path d="M-40 -16 l20 -22 h30 v22z" fill="#26313d"/><path d="M18 -38 h28 q6 0 10 5 l12 17 h-50z" fill="#26313d"/>
<circle cx="-56" cy="30" r="17" fill="#111"/><circle cx="-56" cy="30" r="7" fill="#777"/><circle cx="58" cy="30" r="17" fill="#111"/><circle cx="58" cy="30" r="7" fill="#777"/>
</g>`;
}

function car(x: number, y: number, s: number, color: string) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-80 24 v-26 q0 -10 10 -12 l24 -4 l20 -22 q6 -6 14 -6 h48 q9 0 14 7 l16 21 q18 4 18 16 v26z" fill="${color}"/><path d="M-34 -14 l17 -19 h26 v19z M16 -33 h24 l15 19 h-39z" fill="#26313d"/><circle cx="-48" cy="26" r="15" fill="#111"/><circle cx="50" cy="26" r="15" fill="#111"/></g>`;
}

function cat(x: number, y: number, s: number, color = "#e0a15a") {
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="30" rx="70" ry="44" fill="${color}"/><path d="M60 20 q60 -10 40 -60" stroke="${color}" stroke-width="16" fill="none" stroke-linecap="round"/><circle cx="-40" cy="-20" r="42" fill="${color}"/><path d="M-76 -40 l6 -46 l26 28z M-4 -40 l-6 -46 l-26 28z" fill="${color}"/><ellipse cx="-56" cy="-24" rx="6" ry="9" fill="#2d2"/><ellipse cx="-24" cy="-24" rx="6" ry="9" fill="#2d2"/><rect x="-57.5" y="-30" width="3" height="12" fill="#111"/><rect x="-25.5" y="-30" width="3" height="12" fill="#111"/><path d="M-44 -8 l4 4 l4 -4" stroke="#7a3" fill="#e88" /><path d="M-48 -2 h-30 M-48 2 h-28 M-32 -2 h30 M-32 2 h28" stroke="#fff" stroke-width="1.4"/></g>`;
}

function chefLogo(x: number, y: number, s: number) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><circle r="34" fill="#fffaf0" stroke="#b0181e" stroke-width="4"/><path d="M-18 -18 q-4 -18 10 -16 q6 -14 16 0 q14 -2 10 16z" fill="#fff" stroke="#333" stroke-width="2"/><circle cx="0" cy="2" r="12" fill="#f1c7a3"/><path d="M-14 10 q7 -8 14 0 q7 -8 14 0" stroke="#222" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="16" cy="18" r="5" fill="#3a7d2c"/><path d="M16 13 v-6" stroke="#333" stroke-width="2"/></g>`;
}

function sticker(x: number, y: number, text: string) {
  return `<g transform="translate(${x} ${y}) rotate(5)"><rect x="-56" y="-24" width="112" height="48" rx="16" fill="#fff"/><text x="0" y="12" font-size="30" font-weight="800" text-anchor="middle" fill="#000">${esc(text)}</text></g>`;
}

function cctv(w: number, h: number, inner: string, stamp: string, cam = "DINGDONG") {
  return svg(w, h, `${inner}<rect width="${w}" height="${h}" fill="url(#scan)"/><rect width="${w}" height="${h}" filter="url(#noise)"/><rect width="${w}" height="${h}" fill="url(#vig)"/>
<text x="14" y="26" font-size="15" fill="#9f9" font-family="Menlo,monospace">● REC  ${esc(cam)}</text><text x="${w - 14}" y="${h - 14}" font-size="15" fill="#9f9" text-anchor="end" font-family="Menlo,monospace">${esc(stamp)}</text>`);
}

function chocFountain() {
  return `<g transform="translate(200 430)">
<rect x="-118" y="18" width="236" height="46" rx="6" fill="#dedede"/>
<rect x="-96" y="-28" width="192" height="38" rx="6" fill="#c4844a"/>
<rect x="-64" y="-74" width="128" height="32" rx="6" fill="#b8733a"/>
<rect x="-36" y="-114" width="72" height="26" rx="6" fill="#a86530"/>
<rect x="-7" y="-140" width="14" height="168" rx="7" fill="#f0d2a4" opacity=".9"/>
</g>`;
}

function nightDrive(extra: string) {
  return `<rect width="400" height="500" fill="#0c1218"/>
<rect y="260" width="400" height="240" fill="#1c2820"/>
<path d="M155 260 l-95 240 h280 l-95 -240z" fill="#3a4038"/>
<rect x="34" y="80" width="6" height="190" fill="#3a3a3a"/>
<rect x="20" y="72" width="34" height="12" rx="2" fill="#ffe7a3"/>
<circle cx="37" cy="150" r="46" fill="#ffe7a3" opacity=".14"/>
<rect x="248" y="96" width="132" height="176" rx="3" fill="#3a3228" stroke="#2a241c" stroke-width="8"/>
<rect x="286" y="178" width="48" height="80" fill="#140e0a" stroke="#c9a227" stroke-width="4"/>
<rect x="286" y="118" width="48" height="28" fill="#f3e2a8"/>
${extra}`;
}

function driveway(extra: string) {
  return `<rect width="400" height="500" fill="#1b1f2a"/><path d="M0 230 h400 v270 h-400z" fill="#232a22"/>
<path d="M150 230 l-110 270 h320 l-110 -270z" fill="#4a4a4a"/>
<g fill="#c9a227"><rect x="120" y="190" width="10" height="60"/><rect x="270" y="190" width="10" height="60"/></g>
<path d="M130 196 q70 -30 140 0" stroke="#c9a227" stroke-width="6" fill="none"/>
<rect x="250" y="150" width="140" height="90" fill="#2d3340"/><rect x="290" y="190" width="30" height="50" fill="#e8d28a" opacity=".6"/>
<g fill="#ddd"><circle cx="70" cy="300" r="10"/><path d="M60 330 l10 -22 l10 22z" fill="#c33"/></g>${extra}`;
}

function photoFrame(w: number, h: number, body: string, filter = "") {
  return svg(w, h, `<g ${filter ? `filter="url(#${filter})"` : ""}>${body}</g>`);
}

function burgerStatue(x: number, y: number, s: number) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
<rect x="-6" y="8" width="12" height="78" fill="#2a2a2a"/>
<path d="M-48 -18 q48 -58 96 0z" fill="#e2a45c"/>
<rect x="-50" y="-18" width="100" height="9" fill="#3d8f3a"/>
<rect x="-48" y="-9" width="96" height="14" rx="3" fill="#6b3a1a"/>
<rect x="-50" y="5" width="100" height="7" fill="#f2c14e"/>
<path d="M-48 12 h96 q-4 16 -48 16 q-44 0 -48 -16z" fill="#c9842a"/>
<text y="102" font-size="13" font-weight="800" text-anchor="middle" fill="#ffd60a">TITAN</text>
</g>`;
}

function radar(blurred: boolean) {
  const driver = person(250, 292, 0.55, { shirt: "#f4f4f4", hairStyle: "short", hair: "#6b5132", tie: "head", mood: "shout" });
  const face = blurred ? `<g filter="url(#blur12)">${driver}</g>` : driver;
  const passenger = person(390, 272, 0.48, { shirt: "#bf5af2", hairStyle: "curly", hair: "#1e1e1e", mood: "scared", arms: "up" });
  const scene = `<rect width="480" height="400" fill="#070b14"/>
<circle cx="40" cy="36" r="1.4" fill="#fff"/><circle cx="120" cy="22" r="1" fill="#fff"/><circle cx="200" cy="48" r="1.2" fill="#fff"/>
<rect y="286" width="480" height="114" fill="#16181e"/>
${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${24 + i * 78}" y="332" width="34" height="5" fill="#eee" opacity=".45"/>`).join("")}
${burgerStatue(64, 118, 1.35)}
<rect x="168" y="92" width="7" height="200" fill="#2a2a2a"/>
<rect x="154" y="100" width="34" height="62" rx="4" fill="#141414"/>
<circle cx="171" cy="118" r="8" fill="#ff3b30"/><circle cx="171" cy="140" r="8" fill="#222"/>
<path d="M188 248 h270 q16 0 20 14 l16 36 v48 h-340 v-36z" fill="#ffd60a"/>
<rect x="188" y="292" width="322" height="9" fill="#7b2fbf"/>
<rect x="214" y="178" width="120" height="86" rx="8" fill="#101820"/>
<rect x="346" y="178" width="110" height="86" rx="8" fill="#101820"/>
<g clip-path="url(#winL)">${face}</g>
<g clip-path="url(#winR)">${passenger}</g>
<clipPath id="winL"><rect x="214" y="178" width="120" height="86" rx="8"/></clipPath>
<clipPath id="winR"><rect x="346" y="178" width="110" height="86" rx="8"/></clipPath>
<rect x="214" y="178" width="120" height="86" rx="8" fill="#fff" opacity=".07"/>
<rect x="346" y="178" width="110" height="86" rx="8" fill="#fff" opacity=".07"/>
<circle cx="230" cy="318" r="14" fill="#fff6c2"/><circle cx="470" cy="318" r="14" fill="#fff6c2" opacity=".7"/>
<rect x="0" y="0" width="480" height="34" fill="#000" opacity=".72"/>
<text x="12" y="23" font-size="14" fill="#fff" font-family="Menlo,monospace">RADAR · FEU ROUGE</text>
<text x="468" y="23" font-size="14" fill="#ff5a4a" text-anchor="end" font-family="Menlo,monospace">FLASH</text>
<rect x="0" y="366" width="480" height="34" fill="#000" opacity=".78"/>
<text x="12" y="388" font-size="14" fill="#ffd60a" font-family="Menlo,monospace">00:52:17 · 87 km/h · zone 50</text>`;
  return svg(480, 400, `${scene}<rect width="480" height="400" fill="url(#vig)" pointer-events="none"/>${blurred ? `<rect width="480" height="400" filter="url(#noise)"/>` : ""}`);
}

function discoFloor() {
  const beams = [40, 120, 200, 280, 360].map((x, i) => {
    const c = ["#ff4fb3", "#ffd60a", "#5ac8fa", "#bf5af2", "#30d158"][i];
    return `<polygon points="${x},96 ${x - 36},500 ${x + 36},500" fill="${c}" opacity=".16"/>`;
  }).join("");
  const facets = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
    const a = (i / 8) * Math.PI * 2;
    return `<rect x="${Math.cos(a) * 22 - 6}" y="${Math.sin(a) * 22 - 6}" width="12" height="12" fill="${i % 2 ? "#fff" : "#d0d4dc"}" transform="rotate(${i * 22})"/>`;
  }).join("");
  const tiles = Array.from({ length: 48 }, (_, i) => {
    const c = i % 8;
    const r = Math.floor(i / 8);
    const on = (c + r) % 2 === 0;
    return `<rect x="${c * 50}" y="${332 + r * 28}" width="50" height="28" fill="${on ? "#3a1860" : "#120814"}"/>`;
  }).join("");
  const crowd = [18, 58, 98, 302, 342, 378].map((x) => `<g transform="translate(${x} 430) scale(.55)" opacity=".55"><rect x="-14" y="-70" width="28" height="70" rx="10" fill="#0a0610"/><circle cy="-86" r="14" fill="#0a0610"/></g>`).join("");
  return `<rect width="400" height="500" fill="#140818"/>${beams}${tiles}${crowd}
<g transform="translate(200 78)">${facets}<circle r="16" fill="#e8e8ee"/></g>
<ellipse cx="200" cy="500" rx="190" ry="18" fill="#000" opacity=".35"/>`;
}

const W = 400, H = 500, SW = 360, SH = 640;

const MEDIA: Record<string, () => string> = {
  "selfie-tablier": () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="url(#disco)"/>
${[...Array(14)].map((_, i) => `<circle cx="${(i * 73) % 400}" cy="${(i * 41) % 200}" r="${4 + (i % 3) * 3}" fill="#fff" opacity=".35"/>`).join("")}
${person(100, 470, 1.3, { shirt: "#1f2b3d", apron: true, mood: "smile", hairStyle: "short", hair: "#3b2a1e", tie: "neck" })}
${person(210, 480, 1.35, { shirt: "#ff4fb3", apron: true, mood: "smile", hairStyle: "curly", hair: "#a0522d", glasses: true })}
${person(315, 470, 1.25, { shirt: "#7d9b76", apron: true, mood: "smile", hairStyle: "short", hair: "#6b5132", extra: `<g transform="translate(34 -90)"><rect x="-10" y="0" width="20" height="24" rx="4" fill="#fff"/><path d="M10 6 q8 0 8 8 q0 6 -8 6" stroke="#fff" stroke-width="3" fill="none"/><path d="M-4 -4 q2 -6 0 -10 M4 -4 q2 -6 0 -10" stroke="#fff" opacity=".6"/></g>` })}
<text x="20" y="40" font-size="20" font-weight="800" fill="#fff">20:05 🕺 Team tablier</text>`),
  "bruno-flou": () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="url(#disco)"/>${person(200, 520, 1.9, { shirt: "url(#sequins)", hairStyle: "wig", beard: true, skin: "#e8b48f", mood: "smile", pants: "url(#sequins)" })}`, "blur6"),
  "jm-bruno": () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="url(#disco)"/>${person(140, 480, 1.3, { shirt: "#ff4fb3", hairStyle: "curly", hair: "#a0522d", glasses: true, mood: "smile", arms: "one" })}${person(270, 500, 1.75, { shirt: "url(#sequins)", hairStyle: "wig", beard: true, mood: "smile", pants: "url(#sequins)" })}<text x="20" y="40" font-size="18" font-weight="700" fill="#fff">23:10 · moi et ELLE 😍</text>`, "blur2"),
  "biscotte-1": () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="#e9dccb"/><rect y="330" width="${W}" height="170" fill="#b98b5e"/>${cat(220, 300, 1.6)}`),
  "biscotte-2": () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="#cfd8e3"/><rect x="60" y="200" width="280" height="200" rx="20" fill="#8a6a4a"/><text x="200" y="430" font-size="18" text-anchor="middle" fill="#333">(dans le carton de la lampe-chat)</text>${cat(200, 270, 1.2, "#e0a15a")}`),
  flyer: () => svg(W, 560, `<rect width="${W}" height="560" fill="#1a0b2e"/><rect x="16" y="16" width="368" height="528" rx="10" fill="url(#disco)"/>
<circle cx="200" cy="110" r="56" fill="#ddd"/>${[...Array(10)].map((_, i) => `<rect x="${150 + (i % 5) * 20}" y="${70 + Math.floor(i / 5) * 40}" width="16" height="16" fill="#fff" opacity=".7"/>`).join("")}
<text x="200" y="210" font-size="34" font-weight="900" text-anchor="middle" fill="#ffd60a">SYNERGIE</text><text x="200" y="248" font-size="34" font-weight="900" text-anchor="middle" fill="#ff4fb3">DISCO NIGHT</text>
<text x="200" y="278" font-size="15" text-anchor="middle" fill="#fff">Domaine de la Colombière · Dress code : disco obligatoire</text>
<g font-size="16" fill="#fff"><text x="44" y="324">20 h · Accueil</text><text x="44" y="352">20 h 45 · Discours du Président</text><text x="44" y="380">21 h · Atelier lâcher-prise avec Julie M.</text><text x="44" y="408">22 h · Buffet par La Famiglia Corleoni</text></g>
${chefLogo(320, 480, 1)}<text x="44" y="486" font-size="13" fill="#ddd">Traiteur : La Famiglia</text><text x="44" y="506" font-size="13" fill="#ddd">Corleoni, depuis 1987</text>`),
  "main-adresse": () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="#3a3f47"/><path d="M60 500 q-10 -200 40 -330 q20 -40 50 -20 l10 -80 q6 -30 30 -24 q20 6 16 34 l-4 70 l10 -90 q6 -30 30 -26 q24 4 18 34 l-10 92 l16 -70 q8 -24 30 -16 q20 8 12 32 l-22 110 q30 -40 50 -26 q20 14 -6 50 q-60 90 -90 150 z" fill="#f1c7a3"/>
<text transform="translate(150 360) rotate(-12)" font-size="24" fill="#1d3a8a" font-family="Bradley Hand,Comic Sans MS,cursive">15 allée des</text><text transform="translate(160 392) rotate(-12)" font-size="24" fill="#1d3a8a" font-family="Bradley Hand,Comic Sans MS,cursive">Magnolias !!</text>
<text x="20" y="40" font-size="14" fill="#ddd" font-family="Menlo,monospace">PIÈCE N° 4 · Main gauche du suspect</text>`),
  mamie: () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="#f6e7d0"/>${person(140, 470, 1.3, { shirt: "#8e6cc2", hairStyle: "curly", hair: "#ddd", mood: "smile", glasses: false })}${person(270, 470, 1.3, { shirt: "#4a6fa5", mood: "smile" })}<rect x="150" y="380" width="100" height="50" rx="6" fill="#fff"/><rect x="150" y="372" width="100" height="12" fill="#ff8fb1"/>${[0, 1, 2, 3].map((i) => `<rect x="${165 + i * 22}" y="352" width="4" height="20" fill="#5ac8fa"/><circle cx="${167 + i * 22}" cy="348" r="4" fill="#ffd60a"/>`).join("")}<text x="20" y="40" font-size="18" fill="#333">Mamie Josette, 91 ans 🎂</text>`, "sepia"),
  buffet: () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="#2a120c"/>
<rect y="248" width="${W}" height="252" fill="#1c100c"/>
<rect x="18" y="262" width="364" height="156" rx="10" fill="#6a3b22"/>
<rect x="30" y="274" width="200" height="128" rx="6" fill="#c9843a"/>
<rect x="38" y="284" width="184" height="108" rx="4" fill="#e07a2f"/>
<path d="M48 304 q18 10 36 0 t36 0 t36 0 t36 0" stroke="#f6e2a8" stroke-width="8" fill="none" stroke-linecap="round"/>
<path d="M48 328 q18 10 36 0 t36 0 t36 0 t36 0" stroke="#f3d7a2" stroke-width="7" fill="none"/>
<path d="M52 352 q16 8 32 0 t32 0 t32 0 t28 0" stroke="#b0181e" stroke-width="5" fill="none" opacity=".7"/>
<ellipse cx="92" cy="338" rx="26" ry="9" fill="#f6e7c1" opacity=".8"/><ellipse cx="150" cy="362" rx="34" ry="11" fill="#f8edd4" opacity=".75"/>
<ellipse cx="312" cy="340" rx="68" ry="40" fill="#f4efe6" stroke="#d9d0c4"/>
<circle cx="286" cy="332" r="16" fill="#8c2f1b"/><circle cx="318" cy="344" r="17" fill="#a33b22"/><circle cx="300" cy="318" r="14" fill="#922f18"/>
<ellipse cx="290" cy="324" rx="7" ry="3" fill="#3a7d2c"/><ellipse cx="322" cy="338" rx="8" ry="3.2" fill="#2f6b24"/>
${chefLogo(200, 150, 1.45)}<text x="200" y="228" font-size="20" font-weight="800" text-anchor="middle" fill="#fff">La Famiglia Corleoni</text>
<text x="200" y="462" font-size="15" text-anchor="middle" fill="#e6d3bc">Lasagnes « à la façon de Nonna »</text>`),
  "kelly-bureau-1": () => svg(SW, SH, `<rect width="${SW}" height="${SH}" fill="url(#office)"/><rect x="0" y="420" width="${SW}" height="220" fill="#8f98a6"/><rect x="40" y="380" width="280" height="40" fill="#6b4f3a"/><rect x="60" y="420" width="20" height="120" fill="#4d3828"/><rect x="280" y="420" width="20" height="120" fill="#4d3828"/>
${person(180, 380, 1.35, { shirt: "#f2f2f2", tie: "neck", mood: "shout", arms: "up", extra: `<rect x="40" y="-210" width="30" height="20" rx="3" fill="#fff" stroke="#0a6cff" stroke-width="3"/>` })}
<rect x="250" y="320" width="50" height="40" fill="#fff"/><text x="275" y="345" font-size="10" text-anchor="middle">☕×47</text>`),
  "kelly-bureau-2": () => svg(SW, SH, `<rect width="${SW}" height="${SH}" fill="url(#office)"/><rect x="0" y="420" width="${SW}" height="220" fill="#8f98a6"/><rect x="40" y="380" width="280" height="40" fill="#6b4f3a"/>
${person(180, 380, 1.35, { shirt: "#f2f2f2", tie: "neck", mood: "shout", arms: "one" })}<text x="180" y="110" font-size="22" font-weight="900" text-anchor="middle" fill="#b0181e">VANDERBECK,</text><text x="180" y="140" font-size="22" font-weight="900" text-anchor="middle" fill="#b0181e">TU VAS ME LE PAYER !</text>`),
  parking: () => svg(SW, SH, `<rect width="${SW}" height="${SH}" fill="#070b16"/>
<rect width="${SW}" height="280" fill="url(#night)"/>
${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<circle cx="${(i * 67) % 340 + 12}" cy="${18 + (i * 29) % 140}" r="${i % 3 === 0 ? 1.6 : 1}" fill="#fff" opacity=".8"/>`).join("")}
<rect y="300" width="${SW}" height="340" fill="#1a1d24"/>
${[0, 1, 2, 3, 4].map((i) => `<path d="M${40 + i * 70} 640 L${120 + i * 28} 320" stroke="#cfcfcf" stroke-width="2" opacity=".35"/>`).join("")}
<rect x="248" y="150" width="6" height="170" fill="#3a3a3a"/>
<circle cx="251" cy="146" r="18" fill="#ffe7a3"/>
<circle cx="251" cy="146" r="40" fill="#ffe7a3" opacity=".18"/>
<path d="M160 320 L251 150 L340 320 Z" fill="#ffe7a3" opacity=".08"/>
${car(40, 390, 0.42, "#6e2430")}${car(300, 400, 0.4, "#d5d8dc")}${car(-20, 500, 0.48, "#4d565e")}
<ellipse cx="190" cy="520" rx="120" ry="16" fill="#000" opacity=".35"/>
${suv(190, 470, 1.15, { plate: "GZ-777-LB", logo: true })}
<ellipse cx="190" cy="530" rx="90" ry="10" fill="#ffe7a3" opacity=".12"/>
${car(70, 600, 0.62, "#1d4e89")}
<rect width="${SW}" height="${SH}" filter="url(#noise)" opacity=".35"/>`),
  depart: () => svg(SW, SH, `<rect width="${SW}" height="${SH}" fill="url(#night)"/><rect x="0" y="330" width="${SW}" height="310" fill="#2c2f36"/>
<rect x="30" y="120" width="8" height="220" fill="#555"/><circle cx="34" cy="120" r="16" fill="#ffefa8" opacity=".8"/>
${clio(170, 470, 1.1)}<path d="M270 470 l90 -30 v60z" fill="#fff6b0" opacity=".25"/>
<g transform="translate(140 440)"><circle cx="0" cy="-30" r="14" fill="#f1c7a3"/><path d="M-14 -34 q14 -16 28 0" fill="#3b2a1e"/></g>
<text x="180" y="580" font-size="18" text-anchor="middle" fill="#fff" opacity=".8">« J’Y VAIS ! » 🚗💨</text>`),
  couloir: () => svg(SW, SH, `<rect width="${SW}" height="${SH}" fill="#5a3a2a"/><rect x="0" y="520" width="${SW}" height="120" fill="#7a1f2b"/>
<rect x="190" y="150" width="140" height="370" fill="#6d1b24"/>${[0, 1, 2, 3, 4, 5].map((r) => [0, 1, 2].map((c) => `<circle cx="${212 + c * 46}" cy="${180 + r * 58}" r="5" fill="#3b0d12"/>`).join("")).join("")}
<rect x="200" y="200" width="120" height="30" fill="#fff"/><text x="260" y="213" font-size="9" text-anchor="middle" fill="#333">NE PAS DÉRANGER</text><text x="260" y="225" font-size="8" text-anchor="middle" fill="#333">réflexion stratégique</text>
${person(95, 560, 1.4, { shirt: "#2e3b4e", hairStyle: "bun", hair: "#c4c4c4", mood: "shout", arms: "up", extra: "" })}
<g transform="translate(248 575) rotate(-16)">
<path d="M-78 -18 h170 q18 10 8 24 h-176 q-18 -8 -2 -24z" fill="url(#leopard)"/>
<path d="M70 -6 l34 52 l-24 10 l-30 -50z" fill="url(#leopard)"/>
<path d="M36 -4 l12 46 l-20 8z" fill="url(#leopard)"/>
</g>
<text x="80" y="120" font-size="30" font-weight="900" fill="#fff" transform="rotate(-6 80 120)">« TU ME TROMPES ! »</text>`),
  "suv-police": () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="#9aa5ae"/><rect y="300" width="${W}" height="200" fill="#5f6b55"/>
${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${40 + i * 60}" cy="${380 + (i % 2) * 20}" r="40" fill="${i % 2 ? "#7a8fd0" : "#c48ad8"}"/>`).join("")}
${suv(200, 360, 1.25, { plate: "GZ-7", mud: true, flip: true })}
<rect x="0" y="0" width="${W}" height="34" fill="#000" opacity=".6"/><text x="12" y="23" font-size="14" fill="#fff" font-family="Menlo,monospace">PHOTO POLICE N° 12 · 15 allée des Magnolias</text>`),
  portail: () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="#a9b3bb"/><rect y="320" width="${W}" height="180" fill="#6c6c6c"/>
<g stroke="#c9a227" stroke-width="8" fill="none"><path d="M40 330 v-200 q40 -30 80 10 l40 60 q20 40 -10 70 v60"/><path d="M360 330 v-200 q-40 -30 -70 20 l-30 40 q-10 30 20 80 v60"/>${[0, 1, 2, 3].map((i) => `<path d="M${70 + i * 14} 330 q${10 - i * 6} -80 ${30 + i * 10} -150"/>`).join("")}</g>
<path d="M150 220 l20 10 l-14 16z M180 240 l26 6 l-20 14z M230 250 l18 -4 l-6 18z" fill="#ffd60a"/><path d="M160 260 l30 4 l-18 12z M210 270 l24 0 l-14 14z" fill="#7b2fbf"/>
<g transform="translate(310 420)"><path d="M-22 40 l22 -50 l22 50z" fill="#c33"/><rect x="-14" y="-10" width="28" height="6" fill="#ddd"/><circle cx="40" cy="36" r="14" fill="#f1c7a3"/><path d="M28 30 l12 -26 l12 26z" fill="#c33"/></g>
<rect x="0" y="0" width="${W}" height="34" fill="#000" opacity=".6"/><text x="12" y="23" font-size="14" fill="#fff" font-family="Menlo,monospace">PHOTO POLICE N° 7 · Portail</text>`),
  "radar-flou": () => radar(true),
  "radar-net": () => radar(false),
  mariage: () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="#f3efe6"/><path d="M0 0 h${W} v120 q-200 60 -400 0z" fill="#e8dcc6"/>
${person(140, 470, 1.4, { shirt: "#2b2f3a", hairStyle: "short", hair: "#6b5132", mood: "smile", tie: "neck", extra: `<rect x="-6" y="-134" width="12" height="6" fill="#fff"/>` })}
${person(260, 470, 1.4, { shirt: "#ffffff", pants: "#ffffff", hairStyle: "long", hair: "#c9893b", mood: "smile", scarf: true })}
<text x="${W / 2}" y="60" font-size="22" text-anchor="middle" fill="#7a6a4a" font-family="Georgia,serif">Gaëtan &amp; Julie · 12 juin</text>`, "sepia"),
  "micro-1": () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="url(#disco)"/><polygon points="120,0 280,0 400,300 0,300" fill="#ffd60a" opacity=".18"/><rect y="360" width="${W}" height="140" fill="#2a1240"/><rect x="24" y="36" width="352" height="52" fill="#ffd60a"/><text x="200" y="70" font-size="22" font-weight="900" text-anchor="middle" fill="#3a0d5c">SYNERGIE DISCO NIGHT</text>
${person(200, 430, 1.15, { shirt: "#1d1d1d", tie: "neck", hairStyle: "bald", hair: "#aaa", mood: "smile", arms: "mic" })}`),
  "micro-2": () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="url(#disco)"/><polygon points="120,0 280,0 400,300 0,300" fill="#ffd60a" opacity=".18"/><rect y="360" width="${W}" height="140" fill="#2a1240"/><rect x="24" y="36" width="352" height="52" fill="#ffd60a"/><text x="200" y="70" font-size="22" font-weight="900" text-anchor="middle" fill="#3a0d5c">SYNERGIE DISCO NIGHT</text>
${person(250, 440, 1.1, { shirt: "#1d1d1d", tie: "neck", hairStyle: "bald", hair: "#aaa", mood: "scared" })}${person(120, 470, 1.05, { shirt: "#fbfbf5", apron: true, mood: "angry", arms: "one" })}`),
  "micro-3": () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="url(#disco)"/><polygon points="120,0 280,0 400,300 0,300" fill="#ffd60a" opacity=".18"/><rect y="360" width="${W}" height="140" fill="#2a1240"/><rect x="24" y="36" width="352" height="52" fill="#ffd60a"/><text x="200" y="70" font-size="22" font-weight="900" text-anchor="middle" fill="#3a0d5c">SYNERGIE DISCO NIGHT</text>
${person(200, 430, 1.2, { shirt: "#fbfbf5", apron: true, mood: "shout", arms: "mic" })}`),
  "micro-4": () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="url(#disco)"/><polygon points="120,0 280,0 400,300 0,300" fill="#ffd60a" opacity=".18"/><rect y="360" width="${W}" height="140" fill="#2a1240"/><rect x="24" y="36" width="352" height="52" fill="#ffd60a"/><text x="200" y="70" font-size="22" font-weight="900" text-anchor="middle" fill="#3a0d5c">SYNERGIE DISCO NIGHT</text>
${person(200, 430, 1.15, { shirt: "#fbfbf5", apron: true, mood: "shout", arms: "up" })}${person(80, 450, 1.2, { shirt: "#111", hairStyle: "bald", mood: "neutral" })}${person(320, 450, 1.2, { shirt: "#111", hairStyle: "bald", mood: "neutral" })}`),
  "dance-1": () => photoFrame(W, H, `${discoFloor()}${person(130, 470, 1.3, { shirt: "#f2f2f2", tie: "neck", mood: "smile", arms: "up" })}${person(280, 470, 1.3, { shirt: "#7d9b76", hairStyle: "short", hair: "#6b5132", mood: "neutral" })}`),
  "dance-2": () => photoFrame(W, H, `${discoFloor()}${person(130, 470, 1.3, { shirt: "#f2f2f2", tie: "neck", mood: "shout", arms: "one" })}${person(280, 470, 1.3, { shirt: "#7d9b76", hairStyle: "short", hair: "#6b5132", mood: "smile", arms: "one" })}`),
  "dance-3": () => photoFrame(W, H, `${discoFloor()}${person(130, 470, 1.3, { shirt: "#f2f2f2", mood: "smile", arms: "up" })}${person(280, 470, 1.3, { shirt: "#7d9b76", hairStyle: "short", hair: "#6b5132", mood: "shout", arms: "up", tie: "head" })}`),
  "cam-1": () => cctv(W, H, nightDrive(suv(150, 360, 0.7, { door: true })), "01:29:51"),
  "cam-2": () => cctv(W, H, nightDrive(suv(210, 390, 0.74, {})), "01:30:04"),
  "cam-glitch": () => svg(W, H, `<rect width="${W}" height="${H}" fill="#111"/>${[...Array(18)].map((_, i) => `<rect x="0" y="${i * 28}" width="${W}" height="${6 + (i % 4) * 4}" fill="${["#0f0", "#f0f", "#0ff", "#fff"][i % 4]}" opacity=".25" transform="translate(${(i * 37) % 60 - 30} 0)"/>`).join("")}<rect width="${W}" height="${H}" filter="url(#noise)"/><text x="200" y="260" font-size="22" fill="#fff" text-anchor="middle" font-family="Menlo,monospace">SIGNAL PERDU</text>`),
  "cam-3": () => cctv(W, H, nightDrive(person(175, 430, 0.85, { shirt: "#d8c4e8", hairStyle: "bun", hair: "#d0d0d0", mood: "neutral" })), "01:36:12"),
  "cam-4": () => cctv(W, H, nightDrive(`${suv(250, 300, 0.48, {})}${person(145, 455, 0.9, { shirt: "#d8c4e8", hairStyle: "bun", hair: "#d0d0d0", mood: "angry", arms: "bat" })}`), "01:36:30"),
  "cam-5": () => cctv(W, H, nightDrive(`${suv(260, 290, 0.46, {})}<g transform="translate(95 430) rotate(-68)">${person(0, 0, 0.5, { shirt: "#fbfbf5", mood: "scared" })}</g>${person(155, 450, 0.86, { shirt: "#d8c4e8", hairStyle: "bun", hair: "#d0d0d0", mood: "angry", arms: "bat" })}`), "01:36:41"),
  "rec-1": () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="#2b1a10"/>${person(110, 340, 0.7, { shirt: "#1d1d1d", hairStyle: "bald", hair: "#aaa", mood: "neutral" })}${person(290, 340, 0.7, { shirt: "#bf5af2", hairStyle: "curly", hair: "#1e1e1e", mood: "neutral" })}${chocFountain()}<text x="20" y="36" font-size="16" fill="#fff" font-family="Menlo,monospace">● ENREGISTREMENT</text>`, "blur2"),
  "rec-2": () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="#2b1a10"/>${person(200, 330, 0.85, { shirt: "#1d1d1d", hairStyle: "bald", hair: "#aaa", mood: "angry" })}${chocFountain()}<text x="20" y="36" font-size="16" fill="#fff" font-family="Menlo,monospace">● ENREGISTREMENT</text>`, "blur2"),
  "rec-3": () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="#2b1a10"/>${person(200, 320, 0.85, { shirt: "#bf5af2", hairStyle: "curly", hair: "#1e1e1e", mood: "shout" })}${chocFountain()}<text x="20" y="36" font-size="16" fill="#fff" font-family="Menlo,monospace">● ENREGISTREMENT</text>`, "blur2"),
  "rec-4": () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="#2b1a10"/>${person(160, 330, 0.75, { shirt: "#bf5af2", hairStyle: "curly", hair: "#1e1e1e", mood: "shout" })}${chocFountain()}<ellipse cx="360" cy="300" rx="70" ry="110" fill="#e7c4a8"/><text x="20" y="36" font-size="16" fill="#fff" font-family="Menlo,monospace">● ENREGISTREMENT</text>`, "blur2"),
  golf: () => photoFrame(W, H, `<rect width="${W}" height="${H}" fill="#9fd3f5"/><path d="M0 300 q200 -60 400 0 v200 h-400z" fill="#4caf50"/><rect x="330" y="200" width="4" height="110" fill="#fff"/><path d="M334 200 l40 14 l-40 14z" fill="#ff3b30"/>
${person(140, 460, 1.3, { shirt: "#ffffff", pants: "#c8a06a", hairStyle: "bald", hair: "#aaa", mood: "smile", arms: "one" })}${person(250, 460, 1.3, { shirt: "#1f4fbf", pants: "#2b2f3a", hairStyle: "short", hair: "#555", mood: "smile", arms: "one" })}<text x="20" y="40" font-size="18" fill="#123">⛳ Golf caritatif Synergex</text>`),
  rodeo: () => photoFrame(W, 300, `<rect width="${W}" height="300" fill="url(#night)"/><rect y="200" width="${W}" height="100" fill="#2c2f36"/>${suv(110, 220, 0.75, { logo: true })}${suv(300, 250, 0.6, { logo: true, flip: true })}<path d="M0 270 q100 -20 200 10 t200 0" stroke="#fff" opacity=".3" stroke-width="3" fill="none"/>`),
  softball: () => photoFrame(W, 300, `<rect width="${W}" height="300" fill="#e7d9b8"/>${person(200, 300, 1.2, { shirt: "#b0181e", hairStyle: "long", hair: "#3b2a1e", mood: "angry", arms: "bat" })}<circle cx="330" cy="70" r="14" fill="#fff" stroke="#c33" stroke-width="2"/>`, "sepia"),
  "burger-titan": () => photoFrame(W, 320, `<rect width="${W}" height="320" fill="#9bb7cf"/><rect x="60" y="150" width="280" height="120" fill="#d9d2c3"/><rect x="60" y="140" width="280" height="22" fill="#b0181e"/><text x="200" y="157" font-size="18" font-weight="900" fill="#ffd60a" text-anchor="middle">BURGER TITAN</text>
<g transform="translate(200 90)"><path d="M-80 30 q80 -110 160 0z" fill="#d9952b"/><rect x="-84" y="30" width="168" height="12" fill="#4a8f2a"/><rect x="-82" y="42" width="164" height="18" rx="6" fill="#6b3a1a"/><rect x="-84" y="60" width="168" height="10" fill="#ffd60a"/><path d="M-80 70 h160 q-6 24 -80 24 q-74 0 -80 -24z" fill="#d9952b"/></g>
<rect y="270" width="${W}" height="50" fill="#555"/>${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${20 + i * 64}" y="290" width="40" height="8" fill="#fff"/>`).join("")}<rect x="360" y="190" width="10" height="90" fill="#333"/><rect x="352" y="160" width="26" height="40" rx="4" fill="#222"/><circle cx="365" cy="170" r="6" fill="#ff3b30"/><rect x="330" y="230" width="22" height="16" fill="#444"/><text x="341" y="242" font-size="8" fill="#fff" text-anchor="middle">📷</text>`),
  "bestia-1": () => photoFrame(W, W, `<rect width="${W}" height="${W}" fill="#222"/><rect y="250" width="${W}" height="150" fill="#3b3b3b"/>${suv(200, 280, 1.3, {})}`),
  "bestia-2": () => photoFrame(W, W, `<rect width="${W}" height="${W}" fill="#ffd60a"/><rect y="250" width="${W}" height="150" fill="#7b2fbf"/>${suv(200, 270, 1.3, { flip: true })}`),
  "bestia-3": () => photoFrame(W, W, `<rect width="${W}" height="${W}" fill="url(#night)"/>${suv(200, 250, 1.4, { rear: false })}<text x="200" y="370" font-size="22" text-anchor="middle" fill="#ffd60a" font-weight="800">🟡🟣 LA BESTIA 🟡🟣</text>`),
  "enzo-anniv": () => photoFrame(W, W, `<rect width="${W}" height="${W}" fill="#cfe8ff"/><rect y="260" width="${W}" height="140" fill="#8a8a8a"/>${suv(260, 300, 0.85, {})}<path d="M220 200 l40 -30 l40 30" stroke="#ff3b30" stroke-width="10" fill="none"/>${person(80, 390, 1.0, { shirt: "#1d1d1d", tie: "neck", hairStyle: "bald", hair: "#aaa", mood: "smile", arms: "one" })}${person(160, 390, 1.0, { shirt: "#bf5af2", hairStyle: "curly", hair: "#1e1e1e", mood: "smile", arms: "up", glasses: true })}`),
  "enzo-famiglia": () => photoFrame(W, W, `<rect width="${W}" height="${W}" fill="#3b1b12"/>${chefLogo(340, 60, 0.9)}${person(90, 400, 1.15, { shirt: "#111", hairStyle: "bald", hair: "#ddd", mood: "neutral", extra: `<path d="M-14 -150 q7 -8 14 0 q7 -8 14 0" stroke="#ddd" stroke-width="4" fill="none"/>` })}${person(200, 400, 1.15, { shirt: "#bf5af2", hairStyle: "curly", hair: "#1e1e1e", mood: "smile", arms: "one", glasses: true })}${person(310, 400, 1.15, { shirt: "#fbfbf5", apron: true, hairStyle: "short", hair: "#111", mood: "smile" })}`),
  "enzo-nft": () => photoFrame(W, W, `<rect width="${W}" height="${W}" fill="#14f195"/>${cat(200, 220, 1.4, "#ff4fb3")}<text x="200" y="370" font-size="22" text-anchor="middle" font-weight="800" fill="#000">CHAT #4471 · 0,003 €</text>`),
  "enzo-chicha": () => photoFrame(W, W, `<rect width="${W}" height="${W}" fill="#1a0b2e"/><text x="200" y="80" font-size="30" text-anchor="middle" fill="#ffd60a" font-weight="900">CHICHA ROYALE 👑</text><path d="M180 340 h40 l-6 -120 h-28z" fill="#bf5af2"/><ellipse cx="200" cy="210" rx="30" ry="14" fill="#ffd60a"/><path d="M220 260 q60 20 80 80" stroke="#888" stroke-width="5" fill="none"/>${[0, 1, 2].map((i) => `<circle cx="${180 + i * 25}" cy="${150 - i * 30}" r="${18 + i * 8}" fill="#fff" opacity=".25"/>`).join("")}`),
  "enzo-jetski": () => photoFrame(W, W, `<rect width="${W}" height="${W}" fill="#a8c3d6"/><rect y="230" width="${W}" height="170" fill="#7a6a4a"/><path d="M90 260 h200 q20 0 20 20 h-240z" fill="#ffd60a"/><text x="200" y="340" font-size="18" text-anchor="middle" fill="#fff">Jet-ski sur un parking. Visionnaire.</text>`),
  "enzo-story": () => svg(SW, SH, `<rect width="${SW}" height="${SH}" fill="#1d2633"/>${person(180, 600, 1.8, { shirt: "#bf5af2", hairStyle: "curly", hair: "#1e1e1e", mood: "neutral", glasses: true, extra: `<path d="M-14 -168 h10 M4 -168 h10" stroke="#111" stroke-width="3"/>` })}<rect x="0" y="0" width="${SW}" height="${SH}" fill="#ffd60a" opacity=".06"/>`),
};

export function hasMedia(id: string) {
  return id in MEDIA;
}

const cache = new Map<string, string>();
export function renderMedia(id: string): string | null {
  const fn = MEDIA[id];
  if (!fn) return null;
  let s = cache.get(id);
  if (!s) {
    s = fn();
    cache.set(id, s);
  }
  return s;
}

export const MEDIA_IDS = Object.keys(MEDIA);
