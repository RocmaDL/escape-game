// Les photos du compte @labestia (posts bestia-1, -2, -3) : la voiture mise en scène la nuit, culture tuning
// (néons violets sous la caisse, sol mouillé, fumée). Jamais de plaque (consigne : la plaque n’est lisible que dans `parking`).
import { THREE, M, tex, ground, castAll, glowSprite, drawCanvas, envFromScene, setEnv, shadowed } from "./gl3d.js";
import { bestia } from "./cars.js";
import { streetLamp, treeCard } from "./world3d.js";

// Néon violet sous la caisse : bandes émissives + lumières ponctuelles qui éclairent le sol.
export function underglow(car, { color = "#9b3cff", power = 6 } = {}) {
  // Tubes sous le bas de caisse, entre les passages de roue (roues à ±1,52 m) et en retrait des flancs :
  // on voit surtout leur lueur, jamais un tube devant un pneu.
  for (const z of [0.84, -0.84]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.02, 0.03), M.glow(color, 14)); s.position.set(0, 0.29, z); car.add(s);
  }
  // Flaque de lumière diffuse sur le sol (décalque additif) + deux lumières douces, sans points chauds
  const c = drawCanvas(256, 256, (x) => { const g = x.createRadialGradient(128, 128, 4, 128, 128, 128); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.45, "rgba(255,255,255,.4)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
  const pud = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 3.6), new THREE.MeshBasicMaterial({ map: tex(c, { wrap: false }), color: new THREE.Color(color).multiplyScalar(power * 0.12), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  pud.rotation.x = -Math.PI / 2; pud.position.y = 0.012 - car.position.y; pud.userData.noDepth = true; car.add(pud);
  // Appoint venu du sol (lumière d’hémisphère, sans reflet ponctuel dans le sol mouillé) : teinte les bas de caisse
  const hemi = new THREE.HemisphereLight("#000000", color, power * 0.04); car.add(hemi);
}

// Sol de béton ou de bitume mouillé (reflets brillants)
export function wetFloor(scene, { concrete = false, size = 120, tile = 3 } = {}) {
  const base = concrete ? TX.concrete({ seed: 5, tone: 120 }) : TX.asphalt({ seed: 11, wet: 0.6 });
  const n = PH.noise(41);
  const rough = TX.canvas(512, 512, (x, y) => { const v = PH.fbm(n, x * 0.008, y * 0.008, 4); const k = TX.smooth(-0.1, 0.2, v); return [40 + (1 - k) * 170, 0, 0]; });
  const g = ground(size, { map: tex(base), rough: 1, tile, roughMap: tex(rough, { srgb: false }) });
  g.material.metalness = 0.05;
  scene.add(g);
  return g;
}

export function bestiaCar(opts = {}) {
  const car = castAll(bestia({ plate: false, lights: "drl", ...opts }));
  return car;
}
