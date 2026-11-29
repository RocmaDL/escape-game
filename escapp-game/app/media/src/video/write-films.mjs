// Écrit les 4 films HyperFrames (plans, sous-titres incrustés, pas de paroles protégées).
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

const css = `
  html,body{margin:0;background:#000}
  #root{position:relative;width:480px;height:854px;overflow:hidden;font-family:Inter,system-ui,sans-serif;color:#fff}
  .shot{position:absolute;inset:0}
  .disco{background:radial-gradient(circle at 30% 12%,#ff4fb3,#2a0a4a 42%,#05010c)}
  .stage{background:linear-gradient(#1a1030,#05010c 55%)}
  .cctv{background:#0c1218}
  .cctv:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(transparent 0 3px,rgba(0,0,0,.18) 3px 4px);pointer-events:none}
  .recroom{background:linear-gradient(#3a2418,#140c08)}
  .ball{position:absolute;left:175px;top:36px;width:130px;height:130px;border-radius:50%;background:repeating-conic-gradient(#fff 0 10deg,#111 10deg 20deg);box-shadow:0 0 40px #ff4fb3}
  .fig{position:absolute;bottom:150px;width:150px}
  .fig .head{position:relative;display:block;width:92px;height:92px;border-radius:50%;background:#f1c7a3;margin:0 auto;z-index:1}
  .fig .eye{position:absolute;top:34px;width:10px;height:12px;border-radius:50%;background:#2a1a12}
  .fig .eye.l{left:22px}.fig .eye.r{right:22px}
  .fig .mouth{position:absolute;left:30px;top:58px;width:32px;height:8px;border-radius:0 0 16px 16px;background:#c47a6a}
  .fig.shout .mouth{height:18px;border-radius:10px;background:#6b2430}
  .fig .body{position:relative;display:block;width:150px;height:210px;border-radius:28px 28px 10px 10px;background:#f4f4ef}
  .fig.tie .body:after{content:"";display:block;width:22px;height:120px;margin:6px auto 0;background:#c0392b;clip-path:polygon(18% 0,82% 0,100% 100%,50% 84%,0 100%)}
  .fig.rambo .head:before{content:"";position:absolute;left:52px;top:38px;width:26px;height:78px;background:#c0392b;clip-path:polygon(12% 0,88% 0,100% 100%,50% 80%,0 100%)}
  .fig.rambo .head:after{content:"";position:absolute;left:16px;top:28px;width:118px;height:16px;background:#c0392b;border-radius:3px}
  .fig.apron .body{background:#f7f4ee}
  .fig.apron .body:before,.fig.apron .body:after{content:"";position:absolute;top:10px;bottom:12px;width:16px;background:#b0181e;border-radius:3px}
  .fig.apron .body:before{left:26px}.fig.apron .body:after{right:26px}
  .fig.tie.apron .body:after{content:"";position:absolute;left:64px;top:6px;width:22px;height:120px;background:#c0392b;clip-path:polygon(18% 0,82% 0,100% 100%,50% 84%,0 100%);right:auto;bottom:auto}
  .fig.green .body{background:#6f8f68}
  .fig.pink .body{background:#ff4fb3}
  .fig.bald .head{background:#e7c2a4}
  .fig.robe .body{background:#d8c4e8}
  .fig.suit .body{background:#1c1c1e}
  .fig.gold .body{background:#c9a227}
  .fig.enzo .body{background:#bf5af2}
  .fig.curly .head:after{content:"";position:absolute;left:-4px;top:-10px;width:100px;height:40px;border-radius:40px 40px 12px 12px;background:#1a1a1a;z-index:2}
  .fig.guard{transform:scale(.86);transform-origin:bottom center}
  .fig.guard .body{background:#141414}
  .stagefloor{position:absolute;left:0;right:0;bottom:0;height:210px;background:linear-gradient(#4a2068,#14081f)}
  .spot{position:absolute;left:60px;top:0;width:360px;height:560px;background:linear-gradient(rgba(255,214,10,.22),transparent 80%);clip-path:polygon(38% 0,62% 0,100% 100%,0 100%)}
  .banner{position:absolute;left:28px;right:28px;top:78px;height:62px;background:#ffd60a;border-radius:6px;color:#3a0d5c;font:900 22px/62px Inter,system-ui,sans-serif;text-align:center}
  .stand{position:absolute;left:232px;bottom:160px;width:10px;height:190px;background:linear-gradient(#eee,#777);z-index:3}
  .stand:before{content:"";position:absolute;top:-40px;left:-16px;width:42px;height:52px;border-radius:18px;background:#f4f4f4;box-shadow:inset 0 -16px 0 #c5c5c5}
  .fig.climb{bottom:20px;transform:rotate(-12deg)}
  .choc{position:absolute;left:60px;bottom:210px;width:360px;height:360px;z-index:3}
  .choc .bowl{position:absolute;left:30px;right:30px;bottom:0;height:64px;background:linear-gradient(#e4e4e4,#8d8d8d);border-radius:10px}
  .choc .t{position:absolute;left:50%;transform:translateX(-50%);background:linear-gradient(#f0d2a4,#6b3a1e);border-radius:10px}
  .choc .t1{bottom:70px;width:250px;height:54px}.choc .t2{bottom:150px;width:170px;height:46px}.choc .t3{bottom:220px;width:100px;height:40px}
  .choc .pour{position:absolute;left:50%;top:36px;bottom:48px;width:26px;margin-left:-13px;background:linear-gradient(#f3d7aa,#5a2f15);border-radius:14px;opacity:.8}
  .behind{filter:blur(1.2px)}
  .fig.back{bottom:340px;transform:scale(.8);transform-origin:bottom center}
  .rec{position:absolute;left:16px;top:18px;z-index:6;display:flex;align-items:center;gap:8px;font:700 18px ui-monospace,monospace;color:#fff}
  .rec i{width:14px;height:14px;border-radius:50%;background:#ff453a;box-shadow:0 0 10px #ff453a}
  .wave{position:absolute;left:28px;right:28px;bottom:150px;height:54px;display:flex;align-items:flex-end;gap:6px;z-index:4}
  .wave b{flex:1;background:#ff453a;border-radius:3px;transform-origin:bottom}
  .wave b:nth-child(1){height:30%}.wave b:nth-child(2){height:70%}.wave b:nth-child(3){height:45%}
  .wave b:nth-child(4){height:90%}.wave b:nth-child(5){height:55%}.wave b:nth-child(6){height:80%}
  .wave b:nth-child(7){height:35%}.wave b:nth-child(8){height:60%}
  .finger{position:absolute;right:0;bottom:240px;width:78px;height:150px;background:#e7c4a8;border-radius:40px 0 0 40px;z-index:5}
  .fig.bat:after{content:"";position:absolute;right:-8px;top:150px;width:14px;height:120px;background:#5a3a1a;border-radius:4px;transform:rotate(18deg)}
  .a{left:40px}.b{left:250px}.c{left:150px}
  .yard{position:absolute;left:0;right:0;top:360px;bottom:0;background:linear-gradient(#243028,#10140f)}
  .path{position:absolute;left:70px;top:360px;bottom:0;width:250px;background:#3a4038;clip-path:polygon(30% 0,70% 0,100% 100%,0 100%)}
  .house{position:absolute;right:18px;top:150px;width:168px;height:230px;background:#3a3228;border-radius:4px;box-shadow:inset 0 0 0 8px #2a241c}
  .house i{display:block;width:52px;height:92px;margin:78px auto 0;background:#140e0a;border:4px solid #c9a227;border-radius:2px}
  .house b{position:absolute;left:58px;top:36px;width:52px;height:32px;background:#f3e2a8;opacity:.85;box-shadow:0 0 24px 8px rgba(243,226,168,.35)}
  .lamp{position:absolute;left:28px;top:90px;width:8px;height:280px;background:#3a3a3a}
  .lamp:after{content:"";position:absolute;top:-6px;left:-16px;width:40px;height:16px;border-radius:3px;background:#ffe7a3;box-shadow:0 40px 50px 18px rgba(255,231,163,.28)}
  .rig{position:absolute;left:36px;bottom:250px;width:390px;height:150px}
  .rig .body{position:absolute;inset:0;background:#ffd60a;border-radius:18px 48px 12px 12px;box-shadow:0 20px 0 #111}
  .rig .stripe{position:absolute;left:0;right:0;top:64px;height:18px;background:#7b2fbf;box-shadow:0 8px 0 #7b2fbf}
  .rig .win{position:absolute;left:168px;top:16px;width:110px;height:52px;background:#101820;border-radius:6px}
  .rig .door{position:absolute;left:-6px;top:14px;width:86px;height:108px;background:#e6bc00;border-radius:8px;transform:rotate(-22deg);transform-origin:right center;box-shadow:6px 10px 0 rgba(0,0,0,.35)}
  .rig.shut .door{display:none}
  .rig .wheel{position:absolute;bottom:-18px;width:52px;height:52px;border-radius:50%;background:#111;border:7px solid #9aa}
  .rig .wheel.l{left:24px}.rig .wheel.r{right:24px}
  .widow{position:absolute;left:150px;bottom:210px;width:130px}
  .widow .face{display:block;width:70px;height:70px;border-radius:50%;background:#e7c4a8;margin:0 auto;position:relative}
  .widow .face:before{content:"";position:absolute;left:-6px;top:-10px;width:82px;height:36px;border-radius:40px 40px 0 0;background:#d0d0d0}
  .widow .robe{display:block;width:130px;height:190px;margin-top:-6px;background:#d8c4e8;border-radius:46px 46px 10px 10px}
  .widow .bat{position:absolute;right:-16px;top:20px;width:16px;height:160px;background:#6b4423;border-radius:4px;transform:rotate(-28deg)}
  .down{position:absolute;left:40px;bottom:180px;width:160px;height:36px;background:#fbfbf5;border-radius:18px;transform:rotate(-8deg)}
  .down:before{content:"";position:absolute;left:-28px;top:-18px;width:46px;height:46px;border-radius:50%;background:#e7c4a8}
  .hud{position:absolute;left:16px;right:16px;top:16px;display:flex;justify-content:space-between;font:700 20px/1 ui-monospace,monospace;color:#9f9;text-shadow:0 0 8px #030}
  .sub{position:absolute;left:16px;right:16px;bottom:36px;z-index:5;margin:0;text-align:center;font-size:26px;line-height:1.25;background:rgba(0,0,0,.82);color:#fff;padding:12px 14px;border-radius:12px}
  .mic{position:absolute;left:210px;top:250px;width:18px;height:90px;background:#ddd;border-radius:8px}
  .fountain{position:absolute;left:140px;top:200px;width:200px;height:80px;background:#5a3a22;border-radius:12px}
  .fountain:after{content:"";position:absolute;left:70px;top:-70px;width:60px;height:70px;background:linear-gradient(#c48a4a,#5a3a22);border-radius:30px 30px 0 0}
  .glitch{position:absolute;inset:0;background:repeating-linear-gradient(#111 0 8px,#3a1020 8px 12px,#0a0 12px 14px);display:grid;place-items:center;font:800 28px ui-monospace,monospace;z-index:4}
`;

const fig = (cls) => `<div class="fig ${cls}"><i class="head"><i class="eye l"></i><i class="eye r"></i><i class="mouth"></i></i><i class="body"></i></div>`;
const stage = (inner) => `<div class="spot"></div><div class="banner">SYNERGIE DISCO NIGHT</div><div class="stagefloor"></div>${inner}`;
const fountain = () => `<div class="choc"><i class="t t3"></i><i class="t t2"></i><i class="t t1"></i><i class="pour"></i><i class="bowl"></i></div>`;
const wave = () => `<div class="wave">${[0, 1, 2, 3, 4, 5, 6, 7].map(() => `<b></b>`).join("")}</div>`;

const films = {
  "vid-dance": {
    duration: 8,
    bg: "disco",
    shots: [
      { t: 0, d: 2.7, html: `<div class="ball" id="ball"></div>${fig("tie a")}${fig("green b")}` },
      { t: 2.7, d: 2.6, html: `${fig("apron shout c")}${fig("green b")}` },
      { t: 5.3, d: 2.7, html: `${fig("tie a")}${fig("rambo green b")}` },
    ],
    subs: [
      [0, "♪ Le DJ relance le même tube disco ♪"],
      [2.7, "Max : « Gaëtan, lâche-toi ! »"],
      [5.3, "La cravate part sur le front. « RAMBO ! »"],
    ],
    anim(tl) {
      return `tl.fromTo("#ball",{rotation:0},{rotation:200,duration:2.6,ease:"none"},0);`;
    },
  },
  "vid-micro": {
    duration: 8,
    bg: "stage",
    shots: [
      { t: 0, d: 2.2, html: stage(`<div class="stand"></div>${fig("bald suit tie c")}`) },
      { t: 2.2, d: 2, html: stage(`${fig("apron climb a")}${fig("bald suit tie b")}`) },
      { t: 4.2, d: 1.8, html: stage(`<div class="stand"></div>${fig("apron shout c")}`) },
      { t: 6, d: 2, html: stage(`${fig("guard bald a")}${fig("apron shout c")}${fig("guard bald b")}`) },
    ],
    subs: [
      [0, "« On n’est pas là pour être bien, on est là pour être mieux ! »"],
      [2.2, "Max monte sur la scène."],
      [4.2, "« Ta synergie, tu peux te la garder ! »"],
      [6, "« J’irai te le dire chez toi ! »"],
    ],
    anim() { return ""; },
  },
  "vid-cam": {
    duration: 10,
    bg: "cctv",
    shots: [
      { t: 0, d: 2.2, html: `<div class="yard"></div><div class="path"></div><div class="lamp"></div><div class="house"><b></b><i></i></div><div class="hud"><b>● REC DINGDONG</b><b>01:29:51</b></div><div class="rig"><i class="body"></i><i class="stripe"></i><i class="win"></i><i class="door"></i><i class="wheel l"></i><i class="wheel r"></i></div>` },
      { t: 2.2, d: 2.2, html: `<div class="yard"></div><div class="path"></div><div class="lamp"></div><div class="house"><b></b><i></i></div><div class="hud"><b>● REC DINGDONG</b><b>01:30:04</b></div><div class="rig shut" id="roll"><i class="body"></i><i class="stripe"></i><i class="win"></i><i class="wheel l"></i><i class="wheel r"></i></div>` },
      { t: 4.4, d: 1.2, html: `<div class="glitch shot">▒▒ SIGNAL CORROMPU ▒▒</div>` },
      { t: 5.6, d: 2.2, html: `<div class="yard"></div><div class="path"></div><div class="lamp"></div><div class="house"><b></b><i></i></div><div class="hud"><b>● REC DINGDONG</b><b>01:36:12</b></div><div class="widow"><i class="face"></i><i class="robe"></i></div>` },
      { t: 7.8, d: 2.2, html: `<div class="yard"></div><div class="path"></div><div class="lamp"></div><div class="hud"><b>● REC DINGDONG</b><b>01:36:41</b></div><div class="rig shut"><i class="body"></i><i class="stripe"></i><i class="win"></i><i class="wheel l"></i><i class="wheel r"></i></div><div class="down"></div><div class="widow"><i class="face"></i><i class="robe"></i><i class="bat"></i></div>` },
    ],
    subs: [
      [0, "01:29:51 — SUV jaune, portière ouverte."],
      [2.2, "01:30:04 — Il se met à rouler. Personne au volant."],
      [4.4, "Signal corrompu."],
      [5.6, "01:36:12 — Une femme en robe de chambre."],
      [7.8, "01:36:41 — La batte. Quelqu’un est à terre."],
    ],
    anim() { return `tl.fromTo("#roll",{x:0},{x:70,duration:2,ease:"none"},2.2);`; },
  },
  "vid-rec22": {
    duration: 8,
    bg: "recroom",
    shots: [
      { t: 0, d: 2.4, html: `<div class="rec"><i></i>ENREGISTREMENT</div>${fig("bald suit behind back a")}${fig("enzo curly behind back b")}${fountain()}${wave()}` },
      { t: 2.4, d: 2.8, html: `<div class="rec"><i></i>ENREGISTREMENT</div>${fig("bald suit behind back c")}${fountain()}${wave()}` },
      { t: 5.2, d: 2.8, html: `<div class="rec"><i></i>ENREGISTREMENT</div>${fig("enzo curly shout behind back c")}${fountain()}${wave()}<div class="finger"></div>` },
    ],
    subs: [
      [0, "Chuchotements, derrière la fontaine à chocolat."],
      [2.4, "« Tes copains Corleoni sont venus me menacer. »"],
      [5.2, "« Tu vas le regretter. » — « Chut… »"],
    ],
    anim() {
      return `tl.fromTo(".wave b",{scaleY:.25},{scaleY:1,duration:.32,yoyo:true,repeat:24,stagger:.05,ease:"sine.inOut"},0);`;
    },
  },
};

for (const [id, film] of Object.entries(films)) {
  const dir = path.join(here, "films", id);
  mkdirSync(dir, { recursive: true });
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const shots = film.shots.map((s, i) => `<div class="clip shot ${film.bg}" data-start="${s.t}" data-duration="${s.d}" data-track-index="${i + 1}">${s.html}<p class="sub">${esc(film.subs[i][1])}</p></div>`).join("\n");
  const html = `<!doctype html>
<html><head><meta charset="utf-8"><script src="../../node_modules/gsap/dist/gsap.min.js"></script></head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${film.duration}" data-width="480" data-height="854">
${shots}
</div>
<style>${css}</style>
<script>
  const tl = gsap.timeline({ paused: true });
  ${film.anim()}
  window.__timelines = window.__timelines || {};
  window.__timelines.main = tl;
</script>
</body></html>`;
  writeFileSync(path.join(dir, "index.html"), html);
  console.log(id, film.duration);
}
