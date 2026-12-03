// Capture d’écran d’un écran du jeu à une étape donnée (pour vérifier une UI sans clics manuels).
// Prérequis : serveur lancé avec AFW_TIME_SCALE=0.05 (npm run dev:fast).
// Usage : node scripts/snap.mjs --stage home --hash "#/whatsup/w-camille" --out /tmp/x.png [--base http://localhost:3210] [--game CODE --token T] [--wait 1500] [--click "texte du bouton"]
// Étapes : lobby, lock, home (env1), env2, env3, video, env4, env5, env6, deposition, trial, ended
// Taille : --w 852 --h 393 pour le paysage (iPhone 15 par défaut, 393×852).
// Vrai iPhone : --safe 59,34 simule les marges (encoche, barre d’accueil) ; --swipe x1,y1,x2,y2
// fait glisser un doigt (écran tactile) avant la capture, la sortie donne alors le hash obtenu.
// Astuce : --keep écrit l’identité (code/token) pour réutiliser la même partie (plus rapide).
import puppeteer from "puppeteer-core";
import { existsSync, writeFileSync } from "node:fs";

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => (a.startsWith("--") ? [...acc, [a.slice(2), arr[i + 1]?.startsWith("--") || arr[i + 1] === undefined ? "1" : arr[i + 1]]] : acc), []));
const BASE = args.base ?? "http://localhost:3210";
const STAGES = ["lobby", "lock", "home", "env2", "env3", "video", "env4", "env5", "env6", "deposition", "trial", "ended"];
const stage = args.stage ?? "home";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const post = async (path, body, token) => (await fetch(BASE + path, { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { "x-player-token": token } : {}) }, body: JSON.stringify(body) })).json();

async function snapshotState(code, token) {
  const ctrl = new AbortController();
  const res = await fetch(`${BASE}/api/games/${code}/stream?t=${encodeURIComponent(token)}`, { signal: ctrl.signal });
  const reader = res.body.getReader();
  let buf = "";
  for (;;) {
    const { value } = await reader.read();
    buf += new TextDecoder().decode(value);
    const m = /event: state\ndata: (.*)\n\n/.exec(buf);
    if (m) { ctrl.abort(); return JSON.parse(m[1]); }
  }
}
async function until(code, token, pred, label, timeout = 40000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { const s = await snapshotState(code, token); if (pred(s)) return s; await sleep(400); }
  throw new Error("délai dépassé : " + label);
}
const say = async (code, token, text, choice) => { await sleep(1300); return post(`/api/games/${code}/action`, { type: "say", thread: "t-avocat", text, choice }, token); };
const hasReq = (p) => (s) => Object.values(s.items).some((i) => i.kind === "request" && i.puzzle === p);

async function advance(code, token, target) {
  const idx = STAGES.indexOf(target);
  if (idx >= 1) await post(`/api/games/${code}/action`, { type: "start" }, token);
  if (idx >= 2) { await sleep(1300); await post(`/api/games/${code}/action`, { type: "unlock", code: "140394" }, token); await until(code, token, (s) => s.envelopes[0].open, "env1"); }
  if (idx >= 3) { await until(code, token, hasReq("env2"), "req2"); await say(code, token, "0135"); await until(code, token, (s) => s.envelopes[1].open, "env2"); }
  if (idx >= 4) { await until(code, token, hasReq("env3"), "req3"); await say(code, token, "GZ-777-LB"); await until(code, token, (s) => s.envelopes[2].open, "env3"); }
  if (idx >= 5) {
    let s = await until(code, token, (s) => !s.call || s.call.state !== "ringing", "ligne", 5000).catch(() => null);
    s = await snapshotState(code, token);
    if (s.call && s.call.state === "ringing") { await post(`/api/games/${code}/action`, { type: "call-decline" }, token); await until(code, token, (x) => !x.call, "ligne libre", 15000); }
    await post(`/api/games/${code}/action`, { type: "call", contact: "jojo" }, token);
    await post(`/api/games/${code}/action`, { type: "call-choose", option: "camera" }, token);
    await sleep(1300);
    await post(`/api/games/${code}/action`, { type: "call-input", value: "DINGDONGCAM-14" }, token);
    await post(`/api/games/${code}/action`, { type: "call-hangup" }, token);
    await until(code, token, (x) => x.items["vid-cam"], "vidéo");
  }
  if (idx >= 6) { await post(`/api/games/${code}/action`, { type: "profile", handle: "labestia" }, token); await until(code, token, hasReq("env4"), "req4"); await say(code, token, "Enzo Vanderbeck"); await until(code, token, (s) => s.envelopes[3].open, "env4"); }
  if (idx >= 7) { await until(code, token, hasReq("env5"), "req5"); await say(code, token, "212 boulevard Foch"); await until(code, token, (s) => s.envelopes[4].open, "env5"); }
  if (idx >= 8) {
    const s = await until(code, token, (x) => x.call?.contact === "jojo" && x.call.state === "ringing", "Jojo appelle");
    void s;
    await post(`/api/games/${code}/action`, { type: "call-answer" }, token);
    await sleep(1300);
    await post(`/api/games/${code}/action`, { type: "call-input", value: "Gaëtan" }, token);
    await until(code, token, (x) => x.envelopes[5].open, "env6");
  }
  if (idx >= 9) await until(code, token, (x) => (x.suggestions["t-avocat"] ?? []).length > 1, "déposition");
  if (idx >= 10) {
    for (const choice of ["gaetan", "julie", "frein", "parler"]) {
      await until(code, token, (x) => (x.suggestions["t-avocat"] ?? []).some((o) => o.id === choice), "question " + choice);
      await say(code, token, "", choice);
    }
    await until(code, token, (x) => x.status === "trial", "audience");
  }
  if (idx >= 11) await until(code, token, (x) => x.status === "ended", "fin", 60000);
}

(async () => {
  let code = args.game, token = args.token, playerId;
  if (!code) {
    const c = await post("/api/games", { name: args.name ?? "Léa", color: 0 });
    code = c.code; token = c.token; playerId = c.playerId;
    await advance(code, token, stage);
  } else {
    playerId = (await snapshotState(code, token)).you.id;
  }
  if (!args["allow-call"]) {
    const s = await snapshotState(code, token);
    if (s.call?.state === "ringing") await post(`/api/games/${code}/action`, { type: "call-decline" }, token);
  }
  if (args.keep) writeFileSync(".snap-game.json", JSON.stringify({ code, token, playerId }));
  const exe = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find(existsSync);
  const browser = await puppeteer.launch({ executablePath: exe, headless: true, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
  const page = await browser.newPage();
  await page.setViewport({ width: Number(args.w ?? 393), height: Number(args.h ?? 852), deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.setUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1");
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && !m.text().includes("navigator.vibrate") && errors.push(m.text()));
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await page.evaluate(({ code, token, playerId }) => {
    sessionStorage.setItem(`afw:id:${code}`, JSON.stringify({ code, token, playerId }));
    sessionStorage.setItem(`afw:prologue:${code}:${playerId}`, "1");
  }, { code, token, playerId });
  await page.goto(`${BASE}/p/${code}${args.hash ?? ""}`, { waitUntil: "networkidle2" });
  if (args.safe) {
    const [t, b] = String(args.safe).split(",").map(Number);
    await page.addStyleTag({ content: `:root, html.on-phone { --safe-t: ${t}px !important; --safe-b: ${b}px !important; }` });
  }
  await sleep(Number(args.wait ?? 1500));
  if (args.click) {
    await page.evaluate((t) => { const el = [...document.querySelectorAll("button,a,[role=button]")].find((b) => b.textContent?.includes(t)); el?.click(); }, args.click);
    await sleep(Number(args.wait ?? 1200));
  }
  if (args.swipe) {
    const [x1, y1, x2, y2] = String(args.swipe).split(",").map(Number);
    // --mouse : le même geste à la souris (comparaison avec le doigt).
    const at = (i) => [x1 + ((x2 - x1) * i) / 12, y1 + ((y2 - y1) * i) / 12];
    if (args.mouse) await page.mouse.move(x1, y1), await page.mouse.down();
    else await page.touchscreen.touchStart(x1, y1);
    for (let i = 1; i <= 12; i++) {
      if (args.mouse) await page.mouse.move(...at(i));
      else await page.touchscreen.touchMove(...at(i));
      await sleep(16);
    }
    if (args.mouse) await page.mouse.up();
    else await page.touchscreen.touchEnd();
    await sleep(900);
  }
  const out = args.out ?? `/tmp/snap-${stage}.png`;
  const hash = await page.evaluate(() => location.pathname + location.hash);
  // --probe ".nc" : dit si l’élément est affiché (centre de notifications ouvert, etc.).
  const probe = args.probe ? await page.evaluate((q) => !!document.querySelector(q), args.probe) : undefined;
  await page.screenshot({ path: out });
  await browser.close();
  console.log(JSON.stringify({ out, code, token, hash, probe, errors }));
})().catch((e) => { console.error(e); process.exit(1); });
