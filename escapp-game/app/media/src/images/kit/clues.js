// Zones d’indice déclarées par les pages (window.__clues = { text, zones: [...] }), relues par check.mjs
// pour agrandir sur la planche de contrôle ce que le joueur doit pouvoir lire.
import { THREE } from "./gl3d.js";

// Rectangle écran (pixels de l’image finale) d’un objet 3D, agrandi d’un facteur pad autour de son centre.
export function clueBox(st, obj, label, pad = 1.6) {
  const { camera, w, h } = st;
  obj.updateWorldMatrix(true, true);
  camera.updateMatrixWorld();
  const box = new THREE.Box3().setFromObject(obj);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(camera);
    const x = (p.x * 0.5 + 0.5) * w, y = (0.5 - p.y * 0.5) * h;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return zone(label, x0, y0, x1 - x0, y1 - y0, pad, w, h);
}
// Rectangle explicite, agrandi d’un facteur pad et borné à l’image.
export function zone(label, x, y, bw, bh, pad = 1, w = Infinity, h = Infinity) {
  const cx = x + bw / 2, cy = y + bh / 2, ww = Math.max(24, bw * pad), hh = Math.max(24, bh * pad);
  const X = Math.max(0, Math.round(cx - ww / 2)), Y = Math.max(0, Math.round(cy - hh / 2));
  return { label, x: X, y: Y, w: Math.round(Math.min(ww, w - X)), h: Math.round(Math.min(hh, h - Y)) };
}
