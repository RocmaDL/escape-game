// Scènes en volume (three.js, WebGL logiciel de Chrome) rendues en lumière LINÉAIRE flottante,
// puis remises à kit/devices.js pour le développement « téléphone ». Module ES : une page l’importe avec
//   <script type="importmap">{"imports":{"three":"./kit/vendor/three/three.module.min.js"}}</script>
//   import { THREE, stage, renderLinear, M } from "./kit/gl3d.js";
// three.js r170 (licence MIT, kit/vendor/three/LICENSE).
import * as THREE from "three";
import { RoundedBoxGeometry } from "./vendor/three/RoundedBoxGeometry.js";
import { mergeGeometries } from "./vendor/three/BufferGeometryUtils.js";
export { THREE, RoundedBoxGeometry, mergeGeometries };

// Scène, caméra et moteur. ss : suréchantillonnage (anticrénelage par moyenne).
export function stage({ w, h, ss = 2, fov = 50, near = 0.05, far = 800, shadows = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.setSize(64, 64, false);
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const camera = new THREE.PerspectiveCamera(fov, w / h, near, far);
  return { THREE, renderer, scene, camera, w, h, ss };
}

// Rendu flottant → image PH { w, h, d } (RVB linéaire), et carte de profondeur (distance à la caméra, en mètres).
export function renderLinear(st, { depth = false } = {}) {
  const { renderer, scene, camera, w, h, ss } = st;
  const W = w * ss, H = h * ss;
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, format: THREE.RGBAFormat, depthBuffer: true, samples: 0 });
  renderer.setRenderTarget(rt);
  renderer.clear();
  renderer.render(scene, camera);
  const buf = new Float32Array(W * H * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, W, H, buf);
  const im = { w, h, d: downsample(buf, W, H, ss, 3) };
  let dep = null;
  if (depth) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: "varying float vz; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vz = length(mv.xyz); gl_Position = projectionMatrix * mv; }",
      fragmentShader: "varying float vz; void main(){ gl_FragColor = vec4(vz, 0.0, 0.0, 1.0); }",
      side: THREE.DoubleSide,
    });
    const bg = scene.background, fog = scene.fog;
    scene.background = new THREE.Color(1000, 0, 0);
    scene.fog = null;
    scene.overrideMaterial = mat;
    const hidden = [];
    scene.traverse((o) => { if (o.userData.noDepth && o.visible) { o.visible = false; hidden.push(o); } });
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(rt, 0, 0, W, H, buf);
    hidden.forEach((o) => (o.visible = true));
    scene.overrideMaterial = null;
    scene.background = bg;
    scene.fog = fog;
    dep = downsample(buf, W, H, ss, 1);
  }
  renderer.setRenderTarget(null);
  rt.dispose();
  return { im, depth: dep };
}

// Moyenne de blocs ss×ss et retournement vertical (WebGL lit de bas en haut).
function downsample(buf, W, H, ss, ch) {
  const w = W / ss, h = H / ss, o = new Float32Array(w * h * ch), k = 1 / (ss * ss);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const j = ((h - 1 - y) * w + x) * ch;
    for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
      const i = ((y * ss + sy) * W + (x * ss + sx)) * 4;
      for (let c = 0; c < ch; c++) o[j + c] += buf[i + c] * k;
    }
  }
  return o;
}

// Texture depuis un canvas (couleur sRGB par défaut).
export function tex(cv, { repeat = [1, 1], srgb = true, aniso = 8, wrap = true } = {}) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (wrap) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}
// Canvas dessiné à la main : draw(ctx, w, h).
export function drawCanvas(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  return c;
}

// Carte d’environnement (reflets) : sphère dégradée + panneaux lumineux, préfiltrée (PMREM).
// lights : [{ dir: [x,y,z], color: "#ffb060", intensity: 8, size: 0.2 }]
export function envMap(renderer, { top = "#05070c", horizon = "#1a1a22", ground = "#050505", lights = [], intensity = 1 } = {}) {
  const env = new THREE.Scene();
  const geo = new THREE.SphereGeometry(50, 48, 24);
  const cTop = new THREE.Color(top), cHor = new THREE.Color(horizon), cGr = new THREE.Color(ground), col = [];
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 50, c = y > 0 ? cHor.clone().lerp(cTop, Math.pow(y, 0.6)) : cHor.clone().lerp(cGr, Math.pow(-y, 0.4));
    col.push(c.r * intensity, c.g * intensity, c.b * intensity);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  env.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const l of lights) {
    const d = new THREE.Vector3(...l.dir).normalize().multiplyScalar(40);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(40 * (l.w ?? l.size ?? 0.2), 40 * (l.h ?? l.size ?? 0.2)), new THREE.MeshBasicMaterial({ color: new THREE.Color(l.color ?? "#fff").multiplyScalar(l.intensity ?? 5), side: THREE.DoubleSide }));
    m.position.copy(d);
    m.lookAt(0, 0, 0);
    env.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.02);
  pm.dispose();
  return rt.texture;
}

// ——— Matières
export const M = {
  // Peinture carrosserie (vernis) ; metallic : 0 (unie) à 1 (métallisée).
  paint: (color, { metallic = 0.3, rough = 0.38, clearcoat = 1, ccRough = 0.06 } = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: metallic, roughness: rough, clearcoat, clearcoatRoughness: ccRough }),
  matte: (color, rough = 0.85, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...o }),
  plastic: (color = "#141416", rough = 0.55) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 }),
  rubber: () => new THREE.MeshStandardMaterial({ color: "#121212", roughness: 0.92, metalness: 0 }),
  chrome: (rough = 0.12, color = "#e6e6e6") => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 1 }),
  gold: (rough = 0.28) => new THREE.MeshStandardMaterial({ color: "#d9a640", roughness: rough, metalness: 1 }),
  // Vitre : transmission physique (voit l’intérieur) + reflets.
  glass: (tint = "#2a3236", { transmission = 0.82, rough = 0.03, opacity = 1 } = {}) => new THREE.MeshPhysicalMaterial({ color: tint, metalness: 0, roughness: rough, transmission, thickness: 0.01, ior: 1.5, transparent: opacity < 1, opacity, side: THREE.DoubleSide }),
  // Vitre opaque sombre (teintée), moins coûteuse.
  darkGlass: (tint = "#07090b") => new THREE.MeshPhysicalMaterial({ color: tint, metalness: 0, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 }),
  // Surface qui émet (phares, néons, écrans) : intensité en unités linéaires.
  glow: (color, intensity = 4, map = null) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), map, toneMapped: false }),
};

// Profil 2D (x, y) extrudé sur une épaisseur (axe z, centré) avec arrondi des arêtes.
// steps : subdivisions dans l’épaisseur ; deform(v) : déformation de chaque sommet (bombé, effilé…).
export function extrude(points, depth, { bevel = 0.04, segments = 4, holes = [], steps = 1, deform = null } = {}) {
  const sh = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.001, depth - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: segments, curveSegments: 24, steps });
  g.translate(0, 0, -(depth - 2 * bevel) / 2);
  if (deform) { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); deform(v); p.setXYZ(i, v.x, v.y, v.z); } }
  g.computeVertexNormals();
  return g;
}
// Courbe de Bézier quadratique ou cubique échantillonnée → points (pour les profils).
export function bez(p0, p1, p2, p3, n = 10) {
  const out = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    if (p3) out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
    else out.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]);
  }
  return out;
}
export function arc(cx, cy, r, a0, a1, n = 16) {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return out;
}

// Ombre portée : réglages d’une lumière qui projette des ombres douces.
export function shadowed(light, { size = 2048, radius = 4, near = 0.5, far = 60, area = 10, bias = -0.0004 } = {}) {
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  light.shadow.radius = radius;
  light.shadow.bias = bias;
  light.shadow.normalBias = 0.02;
  const c = light.shadow.camera;
  c.near = near; c.far = far;
  if (c.isOrthographicCamera) { c.left = -area; c.right = area; c.top = area; c.bottom = -area; }
  return light;
}
// Tout le groupe projette et reçoit des ombres.
export function castAll(obj, cast = true, receive = true) {
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } });
  return obj;
}
// Plan de sol texturé (taille en m, texture répétée tous les `tile` m).
export function ground(size, { map, rough = 0.9, tile = 4, color = "#ffffff", normalMap = null, roughMap = null, normalScale = 1 } = {}) {
  const g = new THREE.PlaneGeometry(size, size);
  g.rotateX(-Math.PI / 2);
  const rep = size / tile;
  if (map) map.repeat.set(rep, rep);
  if (normalMap) normalMap.repeat.set(rep, rep);
  if (roughMap) roughMap.repeat.set(rep, rep);
  const m = new THREE.MeshStandardMaterial({ color, map, roughness: rough, metalness: 0, normalMap, roughnessMap: roughMap, normalScale: new THREE.Vector2(normalScale, normalScale) });
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  return mesh;
}
// Cône de lumière visible dans la brume (additif), de la source vers le bas.
export function lightCone({ height = 6, radius = 3, color = "#ffb060", intensity = 0.05 } = {}) {
  const g = new THREE.ConeGeometry(radius, height, 48, 1, true);
  g.translate(0, -height / 2, 0);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { c: { value: new THREE.Color(color).multiplyScalar(intensity) }, H: { value: height } },
    vertexShader: "varying vec3 vp; varying vec3 vn; varying vec3 vv; void main(){ vp = position; vec4 mv = modelViewMatrix*vec4(position,1.0); vn = normalize(normalMatrix*normal); vv = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }",
    fragmentShader: "uniform vec3 c; uniform float H; varying vec3 vp; varying vec3 vn; varying vec3 vv; void main(){ float t = clamp(-vp.y/H,0.0,1.0); float edge = pow(abs(dot(vn,vv)),1.5); gl_FragColor = vec4(c*(1.0-t)*(1.0-t)*edge, 1.0); }",
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.userData.noDepth = true;
  return mesh;
}
// Sprite lumineux (halo d’une lampe, braise, feu) : disque additif.
export function glowSprite(color = "#ffb060", size = 0.3, intensity = 6) {
  const c = drawCanvas(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.08, "rgba(255,255,255,.7)"); g.addColorStop(0.25, "rgba(255,255,255,.18)"); g.addColorStop(0.55, "rgba(255,255,255,.04)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const m = new THREE.SpriteMaterial({ map: tex(c, { wrap: false }), color: new THREE.Color(color).multiplyScalar(intensity), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const s = new THREE.Sprite(m);
  s.scale.set(size, size, size);
  s.userData.noDepth = true;
  return s;
}

// Carte d’environnement capturée DANS la scène (cube autour d’un point) : les vrais reflets du décor
// (fenêtres, lampadaires, guirlandes) sur la carrosserie et les vitres. hide : objets masqués pendant la capture.
export function envFromScene(st, pos, { hide = [], size = 256 } = {}) {
  const { renderer, scene } = st;
  const crt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType });
  const cc = new THREE.CubeCamera(0.1, 500, crt);
  cc.position.set(...pos);
  const vis = hide.map((o) => o.visible);
  hide.forEach((o) => (o.visible = false));
  cc.update(renderer, scene);
  hide.forEach((o, i) => (o.visible = vis[i]));
  const pm = new THREE.PMREMGenerator(renderer);
  const out = pm.fromCubemap(crt.texture).texture;
  pm.dispose();
  return out;
}
// Applique une carte d’environnement à tous les matériaux d’un objet.
export function setEnv(obj, env, intensity = 1) {
  obj.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial) { o.material.envMap = env; o.material.envMapIntensity = intensity; o.material.needsUpdate = true; } });
}
