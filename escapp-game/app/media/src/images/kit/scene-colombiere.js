// Parking du Domaine de la Colombière, nuit du 27 au 28 novembre (stories de Kelly à 0:28 et 0:30).
// Un seul décor pour les deux images : gravier humide, château et ses fenêtres de fête, guirlande, lampadaires au sodium.
import { THREE, tex, ground, castAll } from "./gl3d.js";
import { clio } from "./cars.js";
import { sky, streetLamp, treeCard, stringLights, facade } from "./world3d.js";

export function colombiere(st, { parked = true } = {}) {
  const { scene } = st;
  scene.background = sky({ top: "#03050c", mid: "#121a2c", low: "#5a3a30", glowY: 0.55 });
  scene.backgroundIntensity = 10;
  scene.fog = new THREE.FogExp2("#141218", 0.016);
  // Gravier, humide par plaques (averse vers 23 h) : plus sombre et brillant.
  const grav = TX.gravel({ w: 1024, h: 1024, seed: 4, size: 7, base: [150, 140, 124] });
  const wetN = PH.noise(31);
  const wet = TX.canvas(512, 512, (x, y) => { const v = PH.fbm(wetN, x * 0.006, y * 0.006, 4); return [235 - TX.smooth(-0.05, 0.25, v) * 150, 0, 0]; });
  const wd = wet.getContext("2d").getImageData(0, 0, 512, 512).data;
  const gravWet = TX.map(grav, ([r, g, b], x, y) => { const k = 1 - wd[((y >> 1) * 512 + (x >> 1)) * 4] / 255; return [r * (1 - k * 0.22), g * (1 - k * 0.22), b * (1 - k * 0.2)]; });
  scene.add(ground(160, { map: tex(gravWet), rough: 1, tile: 2.2, roughMap: tex(wet, { srgb: false }) }));
  // Lampadaires au sodium
  const lamp = streetLamp({ h: 6.5, color: "#ff9a3c", power: 950, angle: 0.95, arm: 1.6, glow: 26 });
  lamp.position.set(-3.4, 0, -3.6);
  scene.add(lamp);
  const lamp2 = streetLamp({ h: 6.5, color: "#ff9a3c", power: 700, angle: 0.95, arm: 1.6, glow: 20, shadow: false });
  lamp2.position.set(9, 0, -16); lamp2.rotation.y = Math.PI;
  scene.add(lamp2);
  // Le château : façade claire, fenêtres de la fête (roses, violettes, dorées)
  const stone = TX.stucco({ w: 512, h: 512, seed: 3, color: [206, 196, 176] });
  const wins = [], cols = ["#ff4fb3", "#ffcf8a", "#8e5cff", "#ffcf8a", "#ff4fb3", "#ffb060"];
  for (let i = 0; i < 6; i++) {
    wins.push({ x: 1.5 + i * 3.4, y: 1.0, w: 1.5, h: 2.8, color: cols[i], glow: 2.2 + (i % 3), light: i % 2 ? 10 : 0 });
    wins.push({ x: 1.5 + i * 3.4, y: 5.2, w: 1.4, h: 2.2, color: i % 3 ? "#0a0c10" : "#ffcf8a", glow: i % 3 ? 0 : 1.4 });
  }
  const chateau = facade({ w: 21, h: 9, map: tex(stone, { repeat: [4, 2] }), color: "#8f887a", windows: wins, roof: "#1c1f24", roofH: 4.5, depth: 12 });
  chateau.position.set(-14, 0, -30);
  scene.add(chateau);
  for (const [x, z, h, s] of [[-18, -25, 12, 2], [-10, -23, 10, 5], [-22, -14, 9, 11], [15, -32, 13, 7], [8, -38, 11, 13], [24, -26, 12, 17]]) {
    const t = treeCard({ h, w: h * 0.8, seed: s, color: "#1a2016", bare: 0.45, camera: st.camera }); t.position.set(x, 0, z); scene.add(t);
  }
  scene.add(stringLights([-12, 4.2, -21], [6, 4.6, -22], { n: 22, sag: 0.9, bulb: 10, lights: 2, power: 4 }));
  scene.add(stringLights([-12, 4.2, -21], [-6, 3.8, -13], { n: 9, sag: 0.4, bulb: 9, lights: 1, power: 3 }));
  scene.add(new THREE.HemisphereLight("#2a3550", "#14100c", 2.0));
  const cars = [];
  if (parked) {
    for (const [col, x, z, r] of [["#3b1416", -4.3, -6.2, 0.25], ["#d9d9d6", 5.6, -9.5, -0.1], ["#1c2a44", -9, -12, 0.1]]) {
      const c = castAll(clio({ color: col })); c.position.set(x, 0, z); c.rotation.y = -Math.PI / 2 + r; scene.add(c); cars.push(c);
    }
  }
  return { lamp, cars, chateau };
}
