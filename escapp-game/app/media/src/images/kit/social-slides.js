// Gabarits de carrousels « faits sur un outil de design en ligne » : Steven (LinkedOut recyclé sur Instagrim)
// et la newsletter Synergex. Textes exacts du scénario (extra/social.ts). Dépend de social.js.
(function () {
  const SOC = window.SOC;
  const css = (s) => { const st = document.createElement("style"); st.textContent = s; document.head.appendChild(st); };
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

  // ——— Steven | Growth Mindset : « Ce que les lasagnes m’ont appris sur le leadership »
  const STEVEN = [
    { bg: "#0a6cff", bg2: "#3d8bff", kick: "Leçon n° 1", text: "le buffet, c’est du <mark>réseau</mark>.", alt: "Leçon n° 1 : le buffet, c’est du réseau." },
    { bg: "#2d2a6e", bg2: "#4a46a8", kick: "Leçon n° 2", text: "le réseau, c’est du <mark>buffet</mark>.", alt: "Leçon n° 2 : le réseau, c’est du buffet." },
    { bg: "#6e2a5c", bg2: "#a3417f", kick: "Leçon n° 3", text: "je suis stagiaire et j’ai mangé <mark>4 parts</mark>.", alt: "Leçon n° 3 : je suis stagiaire et j’ai mangé 4 parts." },
  ];
  SOC.steven = async (n) => {
    const s = STEVEN[n - 1], W = 1080, H = 1350;
    css(`html,body{margin:0;background:#000}
#c{position:relative;width:${W}px;height:${H}px;overflow:hidden;font-family:Inter;color:#fff;background:linear-gradient(155deg,${s.bg2} 0%,${s.bg} 55%,${s.bg} 100%)}
#c:before{content:"";position:absolute;right:-180px;top:-160px;width:620px;height:620px;border-radius:50%;background:rgba(255,255,255,.07)}
#c:after{content:"";position:absolute;left:-120px;bottom:-200px;width:520px;height:520px;border-radius:50%;border:60px solid rgba(255,255,255,.05)}
.dots{position:absolute;left:80px;top:360px;width:180px;height:120px;background-image:radial-gradient(rgba(255,255,255,.35) 3px,transparent 3.5px);background-size:30px 30px}
.prof{position:absolute;left:80px;top:80px;display:flex;align-items:center;gap:22px}
.av{width:96px;height:96px;border-radius:50%;background:linear-gradient(140deg,#ffd166,#ef476f);display:grid;place-items:center;font:800 40px Inter;color:#fff;box-shadow:0 0 0 6px rgba(255,255,255,.9)}
.nm{font:800 34px Inter}.hd{font:500 27px Inter;opacity:.8;margin-top:4px}
.num{position:absolute;right:80px;top:104px;font:700 30px Inter;padding:10px 22px;border-radius:40px;background:rgba(255,255,255,.16)}
.kick{position:absolute;left:80px;top:500px;font:800 36px Inter;letter-spacing:6px;text-transform:uppercase;color:#ffd166}
.txt{position:absolute;left:80px;right:80px;top:572px;font:800 116px/1.06 Inter;letter-spacing:-3.5px}
mark{background:linear-gradient(transparent 58%,#ffd166 58%,#ffd166 92%,transparent 92%);color:#fff;padding:0 6px;margin:0 -6px;white-space:nowrap}
.foot{position:absolute;left:80px;right:80px;bottom:84px;display:flex;justify-content:space-between;align-items:center;font:600 30px Inter}
.foot .t{opacity:.78;max-width:640px;line-height:1.3}
.sw{display:flex;align-items:center;gap:14px;font:800 34px Inter}
.bar{position:absolute;left:80px;right:80px;bottom:200px;height:2px;background:rgba(255,255,255,.25)}`);
    const swipe = n < 3 ? `<div class="sw">Swipe <svg width="64" height="34" viewBox="0 0 64 34"><path d="M2 17h52M40 3l16 14-16 14" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></div>` : `<div class="sw">Agree ? <svg width="40" height="40" viewBox="0 0 40 40"><path d="M5 21l10 10L35 9" stroke="#ffd166" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`;
    document.body.innerHTML = `<div id="c"><div class="dots"></div>
<div class="prof"><div class="av">S</div><div><div class="nm">Steven | Growth Mindset</div><div class="hd">@steven.stagiaire</div></div></div>
<div class="num">${n}/3</div><div class="kick">${s.kick}</div><div class="txt">${s.text}</div><div class="bar"></div>
<div class="foot"><div class="t">Ce que les lasagnes m’ont appris sur le leadership</div>${swipe}</div></div>`;
    await SOC.digital({ w: W, h: H, fonts: ["800 94px Inter", "600 30px Inter", "500 27px Inter"], q: 0.82, clues: { text: s.alt, zones: [{ label: "Texte de la diapositive", x: 60, y: 540, w: 960, h: 520 }] } });
  };

  // ——— Synergex : « Notre newsletter en 3 slides »
  const SYN = [
    { bg: "#0a6cff", kick: "Newsletter · novembre", text: "10 conseils pour être mieux", icon: "spark" },
    { bg: "#0050c8", kick: "Conseil n° 7", text: "Ne soyez pas bien.", icon: "no" },
    { bg: "#003a91", kick: "Conseil n° 8", text: "Soyez mieux.", icon: "up" },
  ];
  const ICON = {
    spark: `<svg width="230" height="230" viewBox="-115 -115 230 230"><path d="M0-100C8-30 30-8 100 0 30 8 8 30 0 100-8 30-30 8-100 0-30-8-8-30 0-100z" fill="#fff"/><path d="M70-90C73-70 80-63 100-60 80-57 73-50 70-30 67-50 60-57 40-60 60-63 67-70 70-90z" fill="#9cc4ff"/><circle cx="-70" cy="70" r="12" fill="#9cc4ff"/></svg>`,
    no: `<svg width="230" height="230" viewBox="-115 -115 230 230"><circle r="92" fill="none" stroke="#fff" stroke-width="20"/><path d="M-64 64L64-64" stroke="#fff" stroke-width="20" stroke-linecap="round"/><path d="M-30-8a30 30 0 0 1 60 0" fill="none" stroke="#9cc4ff" stroke-width="12" stroke-linecap="round" transform="translate(0 30)"/></svg>`,
    up: `<svg width="230" height="230" viewBox="0 0 230 230"><rect x="20" y="150" width="34" height="60" rx="6" fill="#9cc4ff"/><rect x="74" y="118" width="34" height="92" rx="6" fill="#9cc4ff"/><rect x="128" y="80" width="34" height="130" rx="6" fill="#fff"/><path d="M20 120L90 70l40 26 80-76" stroke="#fff" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M168 18h44v44" stroke="#fff" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  };
  SOC.synergex = async (n) => {
    const s = SYN[n - 1], W = 1080, H = 1350;
    css(`html,body{margin:0;background:#000}
#c{position:relative;width:${W}px;height:${H}px;overflow:hidden;font-family:Inter;color:#fff;background:radial-gradient(120% 90% at 85% 10%,rgba(255,255,255,.16),transparent 60%),${s.bg}}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.06) 2px,transparent 2px),linear-gradient(90deg,rgba(255,255,255,.06) 2px,transparent 2px);background-size:90px 90px;mask-image:linear-gradient(160deg,#000,transparent 70%)}
.logo{position:absolute;left:90px;top:90px;display:flex;align-items:center;gap:18px;font:900 50px Inter;letter-spacing:-2px}
.logo i{width:56px;height:56px;position:relative;display:block}.logo i:before,.logo i:after{content:"";position:absolute;top:8px;width:38px;height:38px;border-radius:50%;border:8px solid #fff;box-sizing:border-box}.logo i:before{left:0}.logo i:after{left:18px;border-color:#9cc4ff}
.ic{position:absolute;right:90px;top:300px}
.kick{position:absolute;left:90px;top:620px;font:700 34px Inter;letter-spacing:5px;text-transform:uppercase;color:#9cc4ff}
.txt{position:absolute;left:90px;right:120px;top:680px;font:850 112px/1.02 Inter;letter-spacing:-3.5px}
.foot{position:absolute;left:90px;right:90px;bottom:90px;display:flex;justify-content:space-between;align-items:flex-end;font:600 28px Inter;color:rgba(255,255,255,.8)}
.pg{display:flex;gap:12px}.pg b{width:16px;height:16px;border-radius:50%;background:rgba(255,255,255,.35)}.pg b.on{background:#fff;width:46px;border-radius:9px}`);
    document.body.innerHTML = `<div id="c"><div class="grid"></div><div class="logo"><i></i>synergex</div><div class="ic">${ICON[s.icon]}</div>
<div class="kick">${s.kick}</div><div class="txt">${s.text}</div>
<div class="foot"><div>Ensemble, au-delà du possible.</div><div class="pg">${[1, 2, 3].map((k) => `<b class="${k === n ? "on" : ""}"></b>`).join("")}</div></div></div>`;
    await SOC.digital({ w: W, h: H, fonts: ["850 112px Inter", "700 34px Inter", "900 50px Inter"], q: 0.84, clues: { text: (n === 1 ? "" : s.kick + " : ") + s.text, zones: [{ label: "Texte", x: 70, y: 600, w: 940, h: 420 }] } });
  };
})();
