// kit/capture.js : barre d’état et fin de page pour les captures d’écran (avec kit/capture.css).
(function () {
  const CAP = (window.CAP = {});
  // Barre d’état : heure, réseau (barres 1..4), « 4G »/« 5G »/« Wi-Fi », batterie en %.
  CAP.etat = ({ heure = "9:41", barres = 3, reseau = "4G", batterie = 60, couleur = "#000", fond = "transparent" } = {}) => {
    const wifi = reseau === "wifi" ? `<svg width="16" height="12" viewBox="0 0 16 12"><path fill="currentColor" d="M8 10.8l2.2-2.3a3.1 3.1 0 0 0-4.4 0zM3.4 6.1l1.5 1.5a4.4 4.4 0 0 1 6.2 0l1.5-1.5a6.5 6.5 0 0 0-9.2 0zM.9 3.6l1.5 1.5a8 8 0 0 1 11.2 0l1.5-1.5a10.1 10.1 0 0 0-14.2 0z"/></svg>` : `<span class="g">${reseau}</span>`;
    const bars = [1, 2, 3, 4].map((k) => `<i class="${k <= barres ? "" : "off"}"></i>`).join("");
    const low = batterie <= 20 ? "low" : "";
    return `<div class="etat" style="color:${couleur};background:${fond}"><span>${heure}</span><span class="encoche"></span><span class="droite"><span class="reseau">${bars}</span>${wifi}<span class="batt ${low}"><b style="width:${Math.max(1.5, (batterie / 100) * 20)}px"></b></span></span></div>`;
  };
  // Signale la page prête (polices et images chargées).
  CAP.pret = async () => {
    if (document.fonts) await document.fonts.ready;
    await Promise.all([...document.images].map((im) => (im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; }))));
    window.__size = { w: 585, h: 1266 };
    window.__ready = true;
  };
})();
