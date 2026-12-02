/* Caméra de téléphone pour les vidéos de soirée : ce qui fait qu’une vidéo a l’air filmée par un invité.
 * - bougé de la main (bruit lisse à plusieurs fréquences, respiration, à-coups)
 * - mise au point (cercle de confusion selon la profondeur, bokeh en disques sur les lumières)
 * - exposition automatique, balance des blancs, courbe « HDR » de téléphone, saturation des LED
 * - reflet fantôme vert de l’objectif (symétrique des sources fortes par rapport au centre), halo
 * - bruit de capteur en basse lumière (luminance + chrominance), débruitage qui « lisse », accentuation
 * Entrée : une cible flottante rgb = radiance linéaire, a = profondeur (m). Sortie : le canevas WebGL. */
(function () {
  const FS_DOWN = `#version 300 es
precision highp float;
out vec4 O; uniform sampler2D uSrc; uniform vec2 uRes; uniform float uThr;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes; vec2 px = 1.0 / uRes;
  vec3 s = vec3(0.0);
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture(uSrc, uv + vec2(i, j) * px * 0.75).rgb;
  s /= 9.0;
  float l = max(max(s.r, s.g), s.b);
  O = vec4(s * max(l - uThr, 0.0) / max(l, 1e-4), 1.0);
}`;
  const FS_BLUR = `#version 300 es
precision highp float;
out vec4 O; uniform sampler2D uSrc; uniform vec2 uRes; uniform vec2 uDir;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float w[5] = float[](0.227, 0.194, 0.121, 0.054, 0.016);
  vec3 s = texture(uSrc, uv).rgb * w[0];
  for (int i = 1; i < 5; i++) s += (texture(uSrc, uv + uDir * float(i) / uRes).rgb + texture(uSrc, uv - uDir * float(i) / uRes).rgb) * w[i];
  O = vec4(s, 1.0);
}`;
  // Profondeur de champ : rassemblement sur un disque (spirale dorée), poids selon le flou de chaque échantillon.
  const FS_DOF = `#version 300 es
precision highp float;
out vec4 O; uniform sampler2D uSrc; uniform vec2 uRes; uniform float uFocus, uAper, uMaxR;
float coc(float d) { return clamp(uAper * abs(1.0 / max(d, 0.05) - 1.0 / uFocus) * uRes.y, 0.0, uMaxR); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec4 c0 = texture(uSrc, uv);
  float r0 = coc(c0.a);
  vec3 acc = c0.rgb; float wsum = 1.0;
  const int N = 48;
  for (int i = 1; i < N; i++) {
    float fi = float(i);
    float rr = sqrt(fi / float(N)) * uMaxR;
    float a = fi * 2.39996;
    vec2 o = vec2(cos(a), sin(a)) * rr;
    vec4 s = texture(uSrc, uv + o / uRes);
    float rs = coc(s.a);
    // un échantillon compte s’il est assez flou pour atteindre ce pixel ; l’avant-plan flou déborde sur le net
    float w = smoothstep(rr - 1.5, rr + 0.5, min(rs, s.a < c0.a ? rs : r0));
    // les sources fortes dessinent des disques (bokeh)
    w *= 1.0 + 2.0 * smoothstep(1.0, 4.0, max(max(s.r, s.g), s.b));
    acc += s.rgb * w; wsum += w;
  }
  O = vec4(acc / wsum, c0.a);
}`;
  const FS_POST = `#version 300 es
precision highp float;
${GLSL.common}
out vec4 O;
uniform sampler2D uSrc, uB1, uB2;
uniform vec2 uRes; uniform float uExp, uSeed, uNoise, uSat, uGhost, uVig, uSharp, uLift, uFlareTilt;
uniform vec3 uWB;
uniform vec4 uSmudge; // tache de doigt ou de chocolat sur l’objectif : centre, rayon, opacité
uniform vec3 uSmudgeCol;
vec3 at(vec2 uv) { return texture(uSrc, uv).rgb; }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes; vec2 px = 1.0 / uRes;
  vec3 c = at(uv);
  // accentuation du téléphone (halos fins), puis débruitage qui lisse les aplats
  vec3 b = (at(uv + vec2(px.x, 0.0)) + at(uv - vec2(px.x, 0.0)) + at(uv + vec2(0.0, px.y)) + at(uv - vec2(0.0, px.y))) * 0.25;
  c = max(c + uSharp * (c - b), 0.0);
  // halo et reflet fantôme (vert-cyan, symétrique par rapport au centre)
  vec3 bl = texture(uB1, uv).rgb * 0.6 + texture(uB2, uv).rgb * 0.5;
  vec2 g = 1.0 - uv; g = 0.5 + (g - 0.5) * 1.06 + vec2(uFlareTilt, 0.0);
  vec3 gh = texture(uB2, g).rgb;
  c += bl + uGhost * vec3(0.25, 1.0, 0.75) * dot(gh, vec3(0.33));
  // tache sur l’objectif : voile laiteux et couleur
  if (uSmudge.w > 0.0) {
    float d = length((uv - uSmudge.xy) * vec2(uRes.x / uRes.y, 1.0)) / uSmudge.z;
    float m = uSmudge.w * smoothstep(1.0, 0.3, d);
    vec3 haze = texture(uB2, uv).rgb * 3.0 + bl;
    c = mix(c, uSmudgeCol * (0.25 + dot(haze, vec3(0.3))) + haze * 0.6, m);
  }
  // exposition, balance des blancs
  c *= uExp * uWB;
  // bruit de capteur : plus fort dans les ombres, chrominance en taches
  float l = luma(c);
  float sig = uNoise * (0.006 + 0.05 * sqrt(max(l, 0.0)));
  float n1 = (vnoise2(gl_FragCoord.xy / 1.7 + uSeed * 31.7) - 0.5) * 3.2 * 0.7 + gauss(gl_FragCoord.xy + uSeed * 5.3) * 0.3;
  vec2 cn = vec2(vnoise2(gl_FragCoord.xy / 4.0 + uSeed * 13.1 + 7.0), vnoise2(gl_FragCoord.xy / 4.0 + uSeed * 9.7 + 3.0)) - 0.5;
  c += sig * (n1 + vec3(cn.x, -0.5 * (cn.x + cn.y), cn.y) * 1.6);
  c = max(c, 0.0);
  // vignetage de petit objectif
  vec2 cc = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  c *= 1.0 - uVig * dot(cc, cc) * 1.6;
  // courbe de téléphone : ombres un peu relevées, hautes lumières compressées, LED saturées
  c = c / (1.0 + 0.18 * c);
  c = aces(c * 1.05);
  vec3 s = toSRGB(c);
  float y = dot(s, vec3(0.299, 0.587, 0.114));
  s = mix(vec3(y), s, uSat);
  s = uLift + (1.0 - uLift) * s;
  O = vec4(clamp(s, 0.0, 1.0), 1.0);
}`;

  function create(gl, w, h) {
    const P = {
      down: GLK.program(gl, FS_DOWN), blur: GLK.program(gl, FS_BLUR), dof: GLK.program(gl, FS_DOF), post: GLK.program(gl, FS_POST),
    };
    const T = {
      dof: GLK.target(gl, w, h),
      b1a: GLK.target(gl, w / 4, h / 4), b1b: GLK.target(gl, w / 4, h / 4),
      b2a: GLK.target(gl, w / 16, h / 16), b2b: GLK.target(gl, w / 16, h / 16),
    };
    function process(src, o) {
      let img = src;
      if (o.aper > 0) {
        GLK.draw(gl, P.dof, T.dof, { uSrc: src, uRes: [w, h], uFocus: o.focus, uAper: o.aper, uMaxR: o.maxR || 14 });
        img = T.dof;
      }
      GLK.draw(gl, P.down, T.b1a, { uSrc: img, uRes: [w / 4, h / 4], uThr: o.thr ?? 1.0 });
      GLK.draw(gl, P.blur, T.b1b, { uSrc: T.b1a, uRes: [w / 4, h / 4], uDir: [1.5, 0] });
      GLK.draw(gl, P.blur, T.b1a, { uSrc: T.b1b, uRes: [w / 4, h / 4], uDir: [0, 1.5] });
      GLK.draw(gl, P.down, T.b2a, { uSrc: T.b1a, uRes: [w / 16, h / 16], uThr: 0.0 });
      GLK.draw(gl, P.blur, T.b2b, { uSrc: T.b2a, uRes: [w / 16, h / 16], uDir: [1.5, 0] });
      GLK.draw(gl, P.blur, T.b2a, { uSrc: T.b2b, uRes: [w / 16, h / 16], uDir: [0, 1.5] });
      GLK.draw(gl, P.post, null, {
        uSrc: img, uB1: T.b1a, uB2: T.b2a, uRes: [w, h], uExp: o.exp, uSeed: o.seed, uNoise: o.noise ?? 1, uSat: o.sat ?? 1.15,
        uGhost: o.ghost ?? 0.25, uVig: o.vig ?? 0.35, uSharp: o.sharp ?? 0.6, uLift: o.lift ?? 0.02, uFlareTilt: o.flareTilt || 0,
        uWB: o.wb || [1, 1, 1], uSmudge: o.smudge || [0, 0, 0, 0], uSmudgeCol: o.smudgeCol || [0.3, 0.18, 0.1],
      });
    }
    return { process };
  }

  // ——— bruit lisse 1D (JS), pour le bougé et les dérives lentes
  function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function noise1(x, seed = 0) {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return (1 - u) * hash(i + seed * 101.3) + u * hash(i + 1 + seed * 101.3) - 0.5;
  }
  function fbm1(x, seed = 0, oct = 4) { let s = 0, a = 1, w = 0; for (let k = 0; k < oct; k++) { s += a * noise1(x, seed + k * 7.1); w += a; x *= 2.07; a *= 0.5; } return s / w; }
  /** Bougé de la main : petits angles (rad) en lacet, tangage, roulis, et décalage (m). amp ~ 1 = tenu à bout de bras. */
  function shake(t, seed = 1, amp = 1) {
    return {
      yaw: amp * (0.018 * fbm1(t * 0.9, seed) + 0.004 * fbm1(t * 7.0, seed + 3)),
      pitch: amp * (0.016 * fbm1(t * 0.8, seed + 11) + 0.004 * fbm1(t * 6.5, seed + 5) + 0.003 * Math.sin(t * 1.6)),
      roll: amp * (0.03 * fbm1(t * 0.5, seed + 17) + 0.006 * fbm1(t * 5.0, seed + 23)),
      dx: amp * 0.015 * fbm1(t * 0.6, seed + 29), dy: amp * 0.012 * fbm1(t * 0.7, seed + 31),
    };
  }
  window.PHONE = { create, shake, noise1, fbm1 };
})();
