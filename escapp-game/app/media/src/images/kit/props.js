// Objets et véhicules récurrents : La Bestia (SUV jaune à bandes violettes), la Clio grise de Max,
// voitures génériques, plaque d’immatriculation, logo du chef moustachu, Biscotte, décors.
(function () {
  const K = window.K;
  const INK = "#14101a";
  const line = `stroke="${INK}" stroke-opacity=".55" stroke-width="2.4" stroke-linejoin="round"`;
  const YEL = "#ffcf1a", YEL_D = "#d9a300", VIO = "#6c2bb3", VIO_L = "#8f4fe0";
  K.BESTIA = { YEL, YEL_D, VIO };

  // Logo de La Famiglia Corleoni : chef moustachu à toque dans un médaillon.
  K.chefLogo = (x, y, s = 1, ring = "#b0181e") => `<g transform="translate(${x} ${y}) scale(${s})">
<circle r="58" fill="#fffaf0" stroke="${ring}" stroke-width="6"/><circle r="49" fill="none" stroke="#2a7d3a" stroke-width="2.5"/>
<path d="M-30 -20 C-46 -24 -44 -50 -24 -46 C-22 -66 4 -70 8 -52 C24 -64 44 -48 32 -28 C34 -22 30 -18 26 -18 L-26 -18 C-32 -18 -34 -20 -30 -20Z" fill="#fff" stroke="#333" stroke-width="2.4"/>
<rect x="-26" y="-20" width="52" height="10" fill="#fff" stroke="#333" stroke-width="2.4"/>
<path d="M-22 -10 C-24 22 24 22 22 -10Z" fill="#f2c39c" stroke="#333" stroke-width="2.2"/>
<circle cx="-8" cy="-2" r="2.6" fill="#222"/><circle cx="8" cy="-2" r="2.6" fill="#222"/>
<path d="M0 6 C-6 2 -20 2 -30 12 C-36 18 -40 10 -38 4 C-38 20 -20 20 0 12 C20 20 38 20 38 4 C40 10 36 18 30 12 C20 2 6 2 0 6Z" fill="#2a1c14"/>
<path d="M-30 30 Q0 44 30 30" stroke="#b0181e" stroke-width="3" fill="none"/>
<text y="44" font-size="9" font-weight="800" text-anchor="middle" fill="#b0181e" font-family="Georgia,serif">DAL 1987</text></g>`;

  // Plaque française (bande bleue F à gauche). `mud` : 0..1 couvre la partie droite.
  K.plate = (x, y, s, text, o = {}) => {
    const w = 260, h = 56, id = K.id("pl");
    const mud = o.mud ? `<clipPath id="${id}"><rect x="0" y="0" width="${w}" height="${h}" rx="6"/></clipPath><g clip-path="url(#${id})"><path d="M${w * (1 - o.mud)} -6 C${w * (1 - o.mud) + 30} 10 ${w * (1 - o.mud) - 10} 30 ${w * (1 - o.mud) + 14} ${h + 6} L${w + 10} ${h + 6} L${w + 10} -6Z" fill="#5a3d22"/><g fill="#6e4c2a">${[...Array(14)].map((_, i) => `<circle cx="${w * (1 - o.mud) - 10 + (i * 37) % 90}" cy="${(i * 23) % h}" r="${4 + (i % 4) * 3}"/>`).join("")}</g><path d="M${w * (1 - o.mud) + 20} 6 q20 10 50 0 M${w * (1 - o.mud) + 10} 40 q30 -6 60 4" stroke="#3e2914" stroke-width="5" fill="none"/></g>` : "";
    return `<g transform="translate(${x} ${y}) scale(${s}) translate(${-w / 2} ${-h / 2})">
<rect x="-4" y="-4" width="${w + 8}" height="${h + 8}" rx="8" fill="#111"/>
<rect width="${w}" height="${h}" rx="6" fill="#fbfbf7"/>
<rect width="30" height="${h}" rx="5" fill="#1d47c9"/><rect x="${w - 30}" width="30" height="${h}" rx="5" fill="#1d47c9"/>
<g fill="#ffd21f">${[...Array(8)].map((_, i) => `<circle cx="${15 + Math.cos(i * 0.785) * 7}" cy="${14 + Math.sin(i * 0.785) * 7}" r="1.4"/>`).join("")}</g>
<text x="15" y="${h - 10}" font-size="17" font-weight="800" fill="#fff" text-anchor="middle" font-family="Helvetica Neue,Arial">F</text>
<text x="${w - 15}" y="${h - 10}" font-size="15" font-weight="800" fill="#fff" text-anchor="middle" font-family="Helvetica Neue,Arial">59</text>
<text x="${w / 2}" y="${h / 2 + 15}" font-size="43" font-weight="700" letter-spacing="1" text-anchor="middle" fill="#121212" font-family="DIN Condensed,Arial Narrow,Helvetica Neue,Arial" textLength="${w - 78}" lengthAdjust="spacingAndGlyphs">${K.esc(text)}</text>
${mud}<rect width="${w}" height="${h}" rx="6" fill="none" stroke="#666" stroke-width="2"/></g>`;
  };

  // ——— La Bestia, de profil (orientée vers la droite ; flip pour la gauche). Origine : sol au milieu.
  K.suvSide = (o = {}) => {
    const g = K.id("sv"), flip = o.flip ? -1 : 1, body = o.color ?? YEL;
    const wheel = (x) => `<g transform="translate(${x} -62)"><circle r="66" fill="#0d0d10"/><circle r="64" fill="#18181c" stroke="#000" stroke-width="2"/><circle r="40" fill="#2a2a30"/>${[...Array(5)].map((_, i) => `<path d="M0 0 L${Math.cos(i * 1.2566) * 38} ${Math.sin(i * 1.2566) * 38}" stroke="#55555e" stroke-width="12" stroke-linecap="round"/>`).join("")}<circle r="12" fill="#77777f"/><circle r="40" fill="none" stroke="#9a9aa4" stroke-width="3"/></g>`;
    return `<g transform="scale(${flip} 1)">
<linearGradient id="${g}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${K.shade(body, 0.35)}"/><stop offset=".35" stop-color="${body}"/><stop offset="1" stop-color="${K.shade(body, -0.3)}"/></linearGradient>
<linearGradient id="${g}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b4a60"/><stop offset=".5" stop-color="#121822"/><stop offset="1" stop-color="#26303f"/></linearGradient>
<ellipse cx="0" cy="0" rx="330" ry="22" fill="#000" opacity=".5" filter="url(#soft)"/>
<path d="M-330 -70 L-334 -170 C-334 -196 -320 -206 -296 -208 L-250 -212 L-180 -300 C-170 -312 -156 -318 -140 -318 L150 -318 C170 -318 182 -312 194 -298 L250 -228 L318 -212 C340 -206 352 -190 352 -168 L352 -80 C352 -66 342 -60 330 -60 L-318 -60 C-326 -60 -330 -64 -330 -70Z" fill="url(#${g}b)" ${line}/>
<path d="M-236 -214 L-170 -296 L-40 -296 L-40 -214Z M-20 -214 L-20 -296 L140 -296 C156 -296 166 -290 176 -278 L226 -214Z" fill="url(#${g}w)" ${line}/>
<path d="M-200 -250 L-170 -286 L-110 -286 Z M10 -250 L20 -286 L80 -286 Z" fill="#fff" opacity=".18"/>
${o.sticker ? `<text x="70" y="-228" font-size="26" font-weight="800" fill="#fff" opacity=".9" text-anchor="middle" transform="scale(${flip} 1)" ${flip < 0 ? `style="transform-box:fill-box"` : ""}>${K.esc(o.sticker)}</text>` : ""}
<path d="M-330 -150 H352 V-128 H-332Z" fill="${VIO}"/><path d="M-332 -118 H352 V-108 H-332Z" fill="${VIO}"/>
<path d="M-330 -150 H352" stroke="${VIO_L}" stroke-width="3"/>
<path d="M-40 -214 V-70 M-20 -214 V-70" stroke="${INK}" stroke-opacity=".35" stroke-width="2.5"/>
<rect x="-110" y="-190" width="34" height="8" rx="3" fill="#bbb"/><rect x="80" y="-190" width="34" height="8" rx="3" fill="#bbb"/>
<path d="M-300 -60 C-300 -150 -170 -150 -170 -60Z M150 -60 C150 -150 280 -150 280 -60Z" fill="#141418"/>
${wheel(-235)}${wheel(215)}
<path d="M330 -196 h20 v30 h-24z" fill="#fff6c8" ${line}/><path d="M-334 -190 h14 v34 h-14z" fill="#e62a2a" ${line}/>
<path d="M-300 -205 C-100 -214 100 -214 300 -205" stroke="#fff" stroke-width="5" opacity=".35" fill="none"/>
${o.logo ? `<g transform="translate(120 -170)"><circle r="18" fill="#111"/><text y="7" font-size="20" font-weight="900" fill="${YEL}" text-anchor="middle">B</text></g>` : ""}
${o.mud ? `<path d="M-330 -70 C-250 -100 -150 -80 -60 -96 C40 -110 140 -84 352 -100 L352 -64 L-330 -64Z" fill="#5a3d22" opacity=".75"/>` : ""}
</g>`;
  };

  // De face (léger 3/4 : flanc droit visible). Origine : sol au milieu de la calandre.
  K.suvFront = (o = {}) => {
    const g = K.id("sf");
    return `<g>
<linearGradient id="${g}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${K.shade(YEL, 0.4)}"/><stop offset=".4" stop-color="${YEL}"/><stop offset="1" stop-color="${YEL_D}"/></linearGradient>
<linearGradient id="${g}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${K.shade(YEL, -0.15)}"/><stop offset="1" stop-color="${K.shade(YEL, -0.45)}"/></linearGradient>
<linearGradient id="${g}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a5a74"/><stop offset=".6" stop-color="#0f141c"/></linearGradient>
<ellipse cx="60" cy="4" rx="330" ry="26" fill="#000" opacity=".6" filter="url(#soft)"/>
<!-- flanc droit en fuite (vers le point de fuite, plus petit au loin) -->
<path d="M206 -62 L214 -252 L400 -238 L404 -112Z" fill="url(#${g}s)" ${line}/>
<path d="M150 -334 L330 -312 L374 -246 L196 -258Z" fill="${YEL_D}" ${line}/>
<path d="M166 -322 L322 -304 L360 -252 L204 -262Z" fill="url(#${g}w)" ${line}/>
<path d="M262 -310 L270 -256" stroke="${YEL_D}" stroke-width="7"/>
<path d="M212 -170 L402 -166 L402 -152 L212 -150Z M212 -142 L402 -142 L402 -136 L212 -132Z" fill="${VIO}"/>
<g transform="translate(262 -62)"><ellipse rx="30" ry="62" fill="#0d0d10"/><ellipse rx="16" ry="38" fill="#3a3a42"/></g>
<g transform="translate(372 -108)"><ellipse rx="24" ry="50" fill="#0d0d10"/><ellipse rx="13" ry="30" fill="#3a3a42"/></g>
<!-- face avant -->
<path d="M-210 -60 L-214 -236 C-214 -250 -206 -256 -194 -258 L-150 -334 C-144 -344 -134 -348 -122 -348 L122 -348 C134 -348 144 -344 150 -334 L194 -258 C206 -256 214 -250 214 -236 L210 -60Z" fill="url(#${g}b)" ${line}/>
<path d="M-140 -334 L140 -334 L182 -262 L-182 -262Z" fill="url(#${g}w)" ${line}/>
<path d="M-120 -326 L-40 -326 L-90 -270 L-160 -270Z" fill="#fff" opacity=".14"/>
${o.inside ?? ""}
<!-- bandes violettes sur le capot -->
<path d="M-46 -262 L-30 -262 L-34 -60 L-54 -60Z M30 -262 L46 -262 L54 -60 L34 -60Z" fill="${VIO}" opacity=".95"/>
<path d="M-24 -262 L-14 -262 L-16 -60 L-28 -60Z M14 -262 L24 -262 L28 -60 L16 -60Z" fill="${VIO}" opacity=".95"/>
<!-- calandre et phares -->
<path d="M-120 -200 H120 L110 -140 H-110Z" fill="#141418" ${line}/>
${[...Array(5)].map((_, i) => `<path d="M-112 ${-190 + i * 11} H112" stroke="#3a3a44" stroke-width="3"/>`).join("")}
<g transform="translate(0 -170)"><circle r="20" fill="#111" stroke="#d4af37" stroke-width="3"/><text y="8" font-size="22" font-weight="900" text-anchor="middle" fill="${YEL}">B</text></g>
<path d="M-200 -226 L-128 -214 L-132 -186 L-202 -196Z M200 -226 L128 -214 L132 -186 L202 -196Z" fill="#fff9da" ${line}/>
${o.lights ? `<circle cx="-166" cy="-206" r="30" fill="#fff6c0" filter="url(#glow)" opacity=".9"/><circle cx="166" cy="-206" r="30" fill="#fff6c0" filter="url(#glow)" opacity=".9"/>` : ""}
<path d="M-206 -120 H206 V-70 C206 -62 200 -58 192 -58 H-192 C-200 -58 -206 -62 -206 -70Z" fill="#1c1c22" ${line}/>
${K.plate(0, -96, 0.92, o.plate ?? "GZ-777-LB", { mud: o.mud })}
<path d="M-200 -58 V-10 H-150 V-58Z M200 -58 V-10 H150 V-58Z" fill="#0d0d10"/>
<path d="M-190 -252 C-60 -262 60 -262 190 -252" stroke="#fff" stroke-width="4" opacity=".4" fill="none"/>
<path d="M-214 -250 l-34 -6 l2 22 l32 4z M214 -250 l34 -6 l-2 22 l-32 4z" fill="${YEL_D}" ${line}/>
</g>`;
  };

  // De dos (caméra de sonnette) : vitre arrière avec l’autocollant « @labestia ».
  K.suvRear = (o = {}) => {
    const g = K.id("sr");
    return `<g>
<linearGradient id="${g}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${K.shade(YEL, 0.35)}"/><stop offset=".4" stop-color="${YEL}"/><stop offset="1" stop-color="${YEL_D}"/></linearGradient>
<linearGradient id="${g}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4658"/><stop offset="1" stop-color="#0c1016"/></linearGradient>
<ellipse cx="0" cy="4" rx="260" ry="24" fill="#000" opacity=".6" filter="url(#soft)"/>
<path d="M-220 -60 L-224 -240 C-224 -254 -214 -262 -200 -264 L-160 -344 C-154 -354 -142 -358 -130 -358 L130 -358 C142 -358 154 -354 160 -344 L200 -264 C214 -262 224 -254 224 -240 L220 -60Z" fill="url(#${g}b)" ${line}/>
<path d="M-146 -342 L146 -342 L176 -270 L-176 -270Z" fill="url(#${g}w)" ${line}/>
${o.sticker === false ? "" : `<text x="0" y="-292" font-size="${o.stickerSize ?? 40}" font-weight="800" fill="#fff" text-anchor="middle" font-family="Helvetica Neue,Arial" letter-spacing="1">@labestia</text>`}
<path d="M-120 -336 L-60 -336 L-110 -276 L-160 -276Z" fill="#fff" opacity=".1"/>
<path d="M-48 -268 L-30 -268 L-34 -60 L-54 -60Z M30 -268 L48 -268 L54 -60 L34 -60Z" fill="${VIO}"/>
<path d="M-216 -234 L-150 -230 L-150 -180 L-218 -184Z M216 -234 L150 -230 L150 -180 L218 -184Z" fill="#c4161c" ${line}/>
${o.brake ? `<circle cx="-184" cy="-206" r="34" fill="#ff2a2a" filter="url(#glow)" opacity=".8"/><circle cx="184" cy="-206" r="34" fill="#ff2a2a" filter="url(#glow)" opacity=".8"/>` : ""}
${o.open ? `<path d="M220 -250 L300 -270 L300 -90 L220 -70Z" fill="${YEL_D}" ${line}/>` : ""}
<path d="M-216 -126 H216 V-70 C216 -62 210 -58 202 -58 H-202 C-210 -58 -216 -62 -216 -70Z" fill="#1c1c22" ${line}/>
${o.plate ? K.plate(0, -100, 0.85, o.plate, { mud: o.mud }) : `<rect x="-110" y="-124" width="220" height="48" rx="6" fill="#ddd"/>`}
<path d="M-210 -58 V-8 H-158 V-58Z M210 -58 V-8 H158 V-58Z" fill="#0d0d10"/>
</g>`;
  };

  // Clio grise de Max (2011), de profil, vers la droite.
  K.clioSide = (o = {}) => {
    const g = K.id("cl"), body = o.color ?? "#9aa0a6";
    const wheel = (x) => `<g transform="translate(${x} -46)"><circle r="48" fill="#0e0e10"/><circle r="30" fill="#8a8e94"/><circle r="30" fill="none" stroke="#c0c4c8" stroke-width="3"/><circle r="8" fill="#555"/></g>`;
    return `<g transform="scale(${o.flip ? -1 : 1} 1)">
<linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${K.shade(body, 0.35)}"/><stop offset=".4" stop-color="${body}"/><stop offset="1" stop-color="${K.shade(body, -0.35)}"/></linearGradient>
<ellipse rx="250" ry="18" fill="#000" opacity=".5" filter="url(#soft)"/>
<path d="M-250 -56 L-254 -140 C-252 -170 -236 -200 -196 -232 C-186 -238 -176 -240 -160 -240 L60 -240 C80 -240 92 -232 104 -218 L150 -164 L226 -150 C246 -146 258 -134 258 -112 L258 -64 C258 -54 250 -48 240 -48 L-238 -48 C-246 -48 -250 -50 -250 -56Z" fill="url(#${g})" ${line}/>
<path d="M-228 -164 L-190 -222 L-92 -222 L-92 -164Z M-74 -164 L-74 -222 L56 -222 C70 -222 80 -216 90 -204 L130 -164Z" fill="#1a2230" ${line}/>
${o.inside ?? ""}
<path d="M-60 -200 L-40 -216 L0 -216Z" fill="#fff" opacity=".2"/>
<path d="M-252 -110 H258" stroke="${K.shade(body, -0.3)}" stroke-width="3"/>
<path d="M-216 -48 C-216 -120 -110 -120 -110 -48Z M120 -48 C120 -120 226 -120 226 -48Z" fill="#141418"/>
${wheel(-163)}${wheel(173)}
<path d="M240 -140 h18 v24 h-22z" fill="#fff6c8" ${line}/>${o.lights ? `<path d="M258 -128 L900 -220 L900 -20Z" fill="#fff6c0" opacity=".16"/><circle cx="252" cy="-128" r="22" fill="#fff6c0" filter="url(#glow)"/>` : ""}
<path d="M-252 -140 h12 v26 h-12z" fill="#d42222"/>${o.brake ? `<circle cx="-250" cy="-128" r="22" fill="#ff3030" filter="url(#glow)"/>` : ""}
<rect x="-30" y="-140" width="26" height="6" rx="2" fill="#666"/>
${o.dent ? `<path d="M200 -130 q16 20 4 50" stroke="#555" stroke-width="3" fill="none"/>` : ""}
</g>`;
  };

  // Voiture générique (berline) de profil.
  K.car = (color = "#c0392b", o = {}) => {
    const g = K.id("cr");
    return `<g transform="scale(${o.flip ? -1 : 1} 1)"><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${K.shade(color, 0.3)}"/><stop offset=".45" stop-color="${color}"/><stop offset="1" stop-color="${K.shade(color, -0.4)}"/></linearGradient>
<ellipse rx="260" ry="16" fill="#000" opacity=".5" filter="url(#soft)"/>
<path d="M-260 -50 L-262 -100 C-262 -118 -250 -126 -232 -128 L-140 -136 L-80 -200 C-70 -210 -56 -214 -42 -214 L70 -214 C90 -214 102 -206 114 -192 L160 -138 L238 -128 C256 -124 266 -112 266 -94 L266 -58 C266 -48 258 -44 248 -44 L-248 -44 C-256 -44 -260 -46 -260 -50Z" fill="url(#${g})" ${line}/>
<path d="M-128 -138 L-76 -196 L0 -196 L0 -138Z M18 -138 L18 -196 L66 -196 C80 -196 90 -190 100 -178 L136 -138Z" fill="#1a2230" ${line}/>
<g transform="translate(-170 -44)"><circle r="44" fill="#0e0e10"/><circle r="26" fill="#777"/></g><g transform="translate(178 -44)"><circle r="44" fill="#0e0e10"/><circle r="26" fill="#777"/></g></g>`;
  };

  // Biscotte, chat roux tigré, l’air méprisant. Origine : sous le chat.
  K.cat = (o = {}) => {
    const c = o.color ?? "#e39a4c", d = K.shade(c, -0.25), l = K.shade(c, 0.3);
    return `<g>
<ellipse cx="0" cy="6" rx="190" ry="20" fill="#000" opacity=".25" filter="url(#soft)"/>
<path d="M150 -30 C240 -40 250 -150 200 -200" stroke="${INK}" stroke-opacity=".5" stroke-width="40" fill="none" stroke-linecap="round"/><path d="M150 -30 C240 -40 250 -150 200 -200" stroke="${c}" stroke-width="36" fill="none" stroke-linecap="round"/>
<path d="M-170 0 C-190 -120 -120 -190 0 -190 C120 -190 190 -120 170 0Z" fill="${c}" ${line}/>
<path d="M-120 -150 q20 30 0 60 M-60 -180 q20 40 0 80 M20 -186 q20 40 0 90 M90 -170 q20 40 0 80 M140 -120 q14 30 0 60" stroke="${d}" stroke-width="12" fill="none" stroke-linecap="round"/>
<path d="M-60 0 C-70 -60 -30 -80 0 -80 C30 -80 70 -60 60 0Z" fill="${l}"/>
<g transform="translate(-60 -210)">
 <path d="M-110 -40 L-96 -150 L-30 -96Z M110 -40 L96 -150 L30 -96Z" fill="${c}" ${line}/><path d="M-96 -60 L-90 -124 L-50 -92Z M96 -60 L90 -124 L50 -92Z" fill="#f2a6a0"/>
 <ellipse rx="122" ry="104" fill="${c}" ${line}/>
 <path d="M-30 -96 q10 26 0 44 M0 -102 q8 30 0 50 M30 -96 q-10 26 0 44" stroke="${d}" stroke-width="9" fill="none" stroke-linecap="round"/>
 <ellipse cx="0" cy="40" rx="64" ry="44" fill="${l}"/>
 <g transform="translate(-44 -6)"><path d="M-26 0 Q0 -22 26 0 Q0 ${o.wide ? 24 : 10} -26 0Z" fill="#b9d84a" ${line}/><ellipse rx="${o.wide ? 8 : 4}" ry="${o.wide ? 14 : 9}" fill="#111"/><path d="M-28 -4 Q0 ${o.wide ? -24 : -8} 28 -4" stroke="${d}" stroke-width="7" fill="none"/></g>
 <g transform="translate(44 -6)"><path d="M-26 0 Q0 -22 26 0 Q0 ${o.wide ? 24 : 10} -26 0Z" fill="#b9d84a" ${line}/><ellipse rx="${o.wide ? 8 : 4}" ry="${o.wide ? 14 : 9}" fill="#111"/><path d="M-28 -4 Q0 ${o.wide ? -24 : -8} 28 -4" stroke="${d}" stroke-width="7" fill="none"/></g>
 <path d="M-10 26 h20 l-10 12z" fill="#e07a7a"/><path d="M0 38 v10 M0 48 q-12 10 -22 2 M0 48 q12 10 22 2" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
 <path d="M-30 34 h-90 M-30 44 l-84 12 M30 34 h90 M30 44 l84 12" stroke="#fff" stroke-width="2.4" opacity=".85"/>
</g>
<path d="M-110 -4 q-10 -30 20 -30 q26 0 20 30Z M50 -4 q-10 -30 20 -30 q26 0 20 30Z" fill="${l}" ${line}/>
</g>`;
  };

  // Autocollant d’heure de story (en HTML, net, au même endroit que celui de l’appli).
  K.storySticker = (t) => `<div style="position:absolute;right:40px;top:110px;transform:rotate(4deg);background:#fff;color:#111;font:800 44px/1 Helvetica Neue,Arial;padding:12px 24px;border-radius:20px;font-variant-numeric:tabular-nums">${t}</div>`;

  // Lampadaire au sodium, avec halo.
  K.lamp = (x, y, h = 600, c = "#ffb44a") => `<g transform="translate(${x} ${y})"><rect x="-7" y="${-h}" width="14" height="${h}" fill="#3a3a40"/><path d="M0 ${-h} q0 -40 60 -40 h40" stroke="#3a3a40" stroke-width="12" fill="none"/><path d="M80 ${-h - 46} h60 l-10 18 h-40z" fill="#2a2a30"/><ellipse cx="110" cy="${-h - 26}" rx="26" ry="8" fill="#fff2c8"/><circle cx="110" cy="${-h - 20}" r="70" fill="${c}" opacity=".55" filter="url(#bigglow)"/></g>`;

  // Feu tricolore.
  K.trafficLight = (x, y, s = 1, on = "red") => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-8" y="0" width="16" height="420" fill="#2a2a2e"/><rect x="-36" y="-170" width="72" height="180" rx="14" fill="#141416" stroke="#333" stroke-width="3"/>
${["red", "orange", "green"].map((k, i) => `<circle cx="0" cy="${-130 + i * 54}" r="20" fill="${k === on ? { red: "#ff2a1a", orange: "#ffa41a", green: "#2aff6a" }[k] : "#2a2a2a"}"/>${k === on ? `<circle cx="0" cy="${-130 + i * 54}" r="44" fill="${{ red: "#ff2a1a", orange: "#ffa41a", green: "#2aff6a" }[k]}" opacity=".6" filter="url(#glow)"/>` : ""}`).join("")}</g>`;

  // Hortensias (massif) : boules de fleurs bleues et mauves.
  K.hydrangeas = (x, y, w, h, seed = 3) => {
    const r = K.rng(seed);
    let s = `<path d="M${x} ${y} q${w / 2} ${-h * 0.4} ${w} 0 v${h * 0.3} h${-w}z" fill="#2f5a2a"/>`;
    for (let i = 0; i < Math.round(w / 22); i++) {
      const cx = x + r() * w, cy = y - r() * h * 0.6, rr = 28 + r() * 26, c = ["#7d8fe0", "#a77fd6", "#c69ae0", "#6a7fd0", "#e0a6d6"][Math.floor(r() * 5)];
      s += `<ellipse cx="${cx}" cy="${cy + rr * 0.6}" rx="${rr * 1.1}" ry="${rr * 0.5}" fill="#2d5226"/><circle cx="${cx}" cy="${cy}" r="${rr}" fill="${c}"/>`;
      for (let k = 0; k < 9; k++) { const a = r() * 6.28, d = r() * rr * 0.8; s += `<circle cx="${cx + Math.cos(a) * d}" cy="${cy + Math.sin(a) * d}" r="${4 + r() * 4}" fill="${K.shade(c, 0.3)}" opacity=".8"/>`; }
    }
    return s;
  };
})();
