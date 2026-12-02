// Mèmes « Valmont en novembre / en juillet / le jour de ton mariage » (ig-valmont-memes) :
// photo de jPhone à travers une vitre mouillée (gouttes nettes, rue floue derrière), puis montage de mème
// (bandeau blanc, filigrane), recompressé par les repartages. Dépend de social.js, devices.js, textures.js.
(function () {
  const SOC = window.SOC;
  const PW = 1080, PH_ = 1080; // photo carrée avant montage

  // Rue de Valmont dessinée « floue » (elle le sera de toute façon : mise au point sur les gouttes).
  function street(v, r) {
    const c = document.createElement("canvas"); c.width = PW; c.height = PH_;
    const x = c.getContext("2d");
    const skyTop = v === 3 ? "#3b3f4a" : v === 2 ? "#b9c0c6" : "#9ea4aa", skyBot = v === 3 ? "#6b6f78" : v === 2 ? "#d8dcde" : "#c3c6c8";
    let g = x.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, skyTop); g.addColorStop(1, skyBot);
    x.fillStyle = g; x.fillRect(0, 0, PW, PH_);
    if (v === 3) { // éclair au loin
      x.strokeStyle = "rgba(235,240,255,.9)"; x.lineWidth = 7; x.beginPath(); let px = 760, py = 0; x.moveTo(px, py); for (let k = 0; k < 9; k++) { px += (r() - 0.5) * 80; py += 45; x.lineTo(px, py); } x.stroke();
      const gl = x.createRadialGradient(760, 150, 10, 760, 150, 420); gl.addColorStop(0, "rgba(220,230,255,.55)"); gl.addColorStop(1, "rgba(220,230,255,0)"); x.fillStyle = gl; x.fillRect(0, 0, PW, 600);
    }
    // Façades : briques du Nord, enduits, fenêtres
    const facades = v === 3 ? [["#8d8a84", 0, 1080, 170]] : [["#7a4a3a", 0, 260, 120], ["#a59c8e", 260, 520, 90], ["#6e4436", 520, 760, 140], ["#8a8580", 760, 1080, 70]];
    for (const [col, x0, x1, top] of facades) {
      x.fillStyle = col; x.fillRect(x0, top, x1 - x0, 620 - top);
      for (let wy = top + 40; wy < 560; wy += 110) for (let wx = x0 + 30; wx < x1 - 60; wx += 95) {
        const lit = v !== 2 && r() < 0.35;
        x.fillStyle = lit ? "#f2d49a" : "#3a3f46"; x.fillRect(wx, wy, 52, 74);
        x.fillStyle = "rgba(255,255,255,.25)"; x.fillRect(wx, wy + 70, 56, 6);
      }
    }
    if (v === 3) { // église : porche, marches
      x.fillStyle = "#6f6b64"; x.beginPath(); x.moveTo(380, 620); x.lineTo(380, 330); x.quadraticCurveTo(540, 210, 700, 330); x.lineTo(700, 620); x.fill();
      x.fillStyle = "#2b2420"; x.beginPath(); x.moveTo(450, 620); x.lineTo(450, 400); x.quadraticCurveTo(540, 330, 630, 400); x.lineTo(630, 620); x.fill();
      x.fillStyle = "#9a958e"; for (let k = 0; k < 4; k++) x.fillRect(330 - k * 20, 620 + k * 22, 420 + k * 40, 22);
    }
    if (v === 2) { // arbres d’été et terrasse aux parasols fermés
      for (let k = 0; k < 6; k++) { x.fillStyle = `rgb(${58 + r() * 20},${84 + r() * 24},${52 + r() * 14})`; x.beginPath(); x.arc(80 + k * 190, 200 + r() * 60, 110 + r() * 40, 0, 7); x.fill(); }
      for (let k = 0; k < 4; k++) { const px = 150 + k * 250; x.fillStyle = "#c8442e"; x.beginPath(); x.moveTo(px, 470); x.lineTo(px - 26, 640); x.lineTo(px + 26, 640); x.fill(); x.fillStyle = "#ddd"; x.fillRect(px - 3, 640, 6, 120); x.fillStyle = "#3b3b3b"; x.fillRect(px - 70, 740, 140, 10); }
    }
    // Trottoir et chaussée mouillés, reflets
    g = x.createLinearGradient(0, 620, 0, PH_); g.addColorStop(0, v === 3 ? "#3c3d42" : "#5d6064"); g.addColorStop(1, v === 3 ? "#1f2024" : "#3a3c40");
    x.fillStyle = g; x.fillRect(0, 620, PW, PH_ - 620);
    x.save(); x.globalAlpha = 0.18; x.scale(1, -0.55); x.drawImage(c, 0, 0, PW, 620, 0, -(620 + 620 * 0.55) / 0.55, PW, 620); x.restore();
    // Passants aux parapluies, voitures (phares, feux)
    if (v === 3) {
      // la mariée : robe blanche floue sous un parapluie blanc, sur les marches
      x.fillStyle = "#f4f2ee"; x.beginPath(); x.moveTo(520, 520); x.lineTo(470, 700); x.lineTo(600, 700); x.closePath(); x.fill();
      x.beginPath(); x.ellipse(535, 505, 26, 40, 0, 0, 7); x.fill();
      x.fillStyle = "#ffffff"; x.beginPath(); x.ellipse(545, 440, 120, 46, -0.1, Math.PI, 0); x.fill(); x.fillRect(543, 440, 5, 90);
      x.fillStyle = "#1d1d22"; x.beginPath(); x.ellipse(640, 560, 26, 120, 0, 0, 7); x.fill(); // le marié en costume, sous la pluie
    } else {
      for (let k = 0; k < 5; k++) { const px = 80 + r() * 920, py = 640 + r() * 60; x.fillStyle = "#26282d"; x.fillRect(px - 12, py - 110, 24, 110); x.fillStyle = ["#1d2a4a", "#3a3a3a", "#7a1f2a", "#20402a"][k % 4]; x.beginPath(); x.ellipse(px, py - 112, 58, 22, 0, Math.PI, 0); x.fill(); }
    }
    const sharp = document.createElement("canvas"); sharp.width = PW; sharp.height = PH_;
    sharp.getContext("2d").drawImage(c, 0, 0);
    // Flou de l’arrière-plan (mise au point sur la vitre), puis lumières en bokeh
    const b = document.createElement("canvas"); b.width = PW; b.height = PH_;
    const bx = b.getContext("2d"); bx.filter = "blur(26px)"; bx.drawImage(c, -40, -40, PW + 80, PH_ + 80); bx.filter = "none";
    SOC.bokeh(bx, { n: v === 3 ? 10 : 22, w: PW, h: PH_, y0: 600, y1: 760, colors: ["255,230,180", "255,70,50", "255,240,220"], rmin: 18, rmax: 42, seed: 5 + v, alpha: v === 3 ? 0.5 : 0.35 });
    return { b, sharp };
  }

  SOC.rainMeme = async (v, text) => {
    await FONTS.need(["600 56px Inter", "700 26px Inter"]);
    const r = PH.rng(20 + v);
    const { b, sharp } = street(v, r);
    SOC.rainOnGlass(b, sharp, { seed: 9 + v, n: v === 3 ? 1300 : 900, big: v === 3 ? 80 : 60, streaks: v === 3 ? 40 : 24 });
    const im = PH.fromCanvas(b);
    const photo = await DEV.develop(im, "jphone", { exposure: v === 3 ? 1.1 : 1.25, wb: v === 3 ? [0.92, 0.98, 1.1] : [0.97, 1, 1.04], iso: v === 3 ? 900 : 320, sat: 0.85, vig: 0.3, jpeg: 0.85 });
    // Montage du mème : bandeau, photo recadrée, filigrane
    const W = 1080, H = 1080, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const x = cv.getContext("2d");
    const band = SOC.memeBand(x, text, { w: W, size: 58 });
    const ph = H - band, scale = W / PW, sh = ph / scale, sy = (PH_ - sh) / 2;
    x.drawImage(photo, 0, sy, PW, sh, 0, band, W, ph);
    x.font = "700 26px Inter"; x.fillStyle = "rgba(255,255,255,.55)"; x.textAlign = "right"; x.fillText("@valmont.memes", W - 24, H - 24);
    PH.lowres(cv, 1.2);
    await PH.jpeg(cv, 0.74); await PH.jpeg(cv, 0.78);
    window.__clues = { text: `Mème : « ${text} »`, zones: [{ label: "Texte du mème", x: 0, y: 0, w: W, h: band }] };
    window.__size = { w: W, h: H };
    DEV.show(cv);
  };
})();
