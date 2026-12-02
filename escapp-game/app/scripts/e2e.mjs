// Joue une partie complète via l’API, à deux joueurs, et vérifie chaque étape.
// Usage : AFW_TIME_SCALE=0.05 npm run dev   puis   node scripts/e2e.mjs [http://localhost:3210]
// (le serveur doit tourner avec des délais accélérés pour que le script reste court).

const BASE = process.argv[2] ?? "http://localhost:3210";
let failures = 0;
const ok = (cond, msg) => {
  if (cond) console.log("  ✓", msg);
  else {
    failures++;
    console.log("  ✗", msg);
  }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function post(path, body, token) {
  const r = await fetch(BASE + path, { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { "x-player-token": token } : {}) }, body: JSON.stringify(body) });
  return r.json();
}

/** Ouvre le flux SSE d’un joueur et garde le dernier état reçu. */
function watch(code, token) {
  const box = { state: null, raw: "", close: null };
  const ctrl = new AbortController();
  box.close = () => ctrl.abort();
  (async () => {
    const res = await fetch(`${BASE}/api/games/${code}/stream?t=${encodeURIComponent(token)}`, { signal: ctrl.signal });
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf("\n\n")) >= 0) {
          const chunk = buf.slice(0, i);
          buf = buf.slice(i + 2);
          const ev = /event: (\w+)/.exec(chunk)?.[1];
          const data = chunk.split("\n").filter((l) => l.startsWith("data: ")).map((l) => l.slice(6)).join("\n");
          if (ev === "state") {
            box.state = JSON.parse(data);
            box.raw = data;
          }
        }
      }
    } catch {
      /* fermé */
    }
  })();
  return box;
}

async function until(box, pred, label, timeout = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (box.state && pred(box.state)) return true;
    await sleep(200);
  }
  ok(false, `délai dépassé : ${label}`);
  return false;
}

const req = (s, puzzle) => Object.values(s.items).find((i) => i.kind === "request" && i.puzzle === puzzle);

(async () => {
  console.log(`E2E contre ${BASE}`);

  console.log("Session");
  const c = await post("/api/games", { name: "Léa", color: 0 });
  ok(c.ok && /^[A-Z2-9]{6}$/.test(c.code), `partie créée (${c.code})`);
  const code = c.code;
  const A = watch(code, c.token);
  const dup = await post(`/api/games/${code}/join`, { name: "léa", color: 1 });
  ok(!dup.ok && dup.error === "name-taken" && dup.suggestion, "pseudo déjà pris refusé, avec proposition");
  const j = await post(`/api/games/${code}/join`, { name: "Malo", color: 0 });
  ok(j.ok, "deuxième joueur entré");
  const B = watch(code, j.token);
  await until(A, (s) => s.players.length === 2 && s.players.every((p) => p.connected), "deux joueurs connectés");
  ok(A.state.players.find((p) => p.name === "Malo").color !== 0, "couleur déjà prise remplacée");
  ok(Object.keys(A.state.items).length === 0, "rien du téléphone n’est envoyé au salon");

  console.log("Début de partie");
  await post(`/api/games/${code}/action`, { type: "start" }, j.token);
  await until(A, (s) => s.status === "playing", "partie lancée chez tous");
  ok(A.state.lockScreen.notifications.some((n) => n.text.includes("14 mars 1994")), "message de l’avocat sur l’écran de verrouillage");
  ok(!A.raw.includes("GZ-777-LB") && !/(?<![0-9])0135(?![0-9])/.test(A.raw) && !A.raw.includes("BOULEVARD FOCH"), "aucune réponse dans l’état verrouillé");
  const bad = await post(`/api/games/${code}/action`, { type: "unlock", code: "123456" }, c.token);
  ok(!bad.ok && bad.message === "Ce n’est pas le bon code.", "code faux : message neutre");
  await until(B, (s) => s.journal.some((e) => e.kind === "code" && e.value === "123456" && e.ok === false), "essai fautif visible au journal avec sa valeur");
  const h = await post(`/api/games/${code}/action`, { type: "hint" }, j.token);
  ok(h.ok, "aide 1 sur le téléphone");
  await sleep(1300);
  const u = await post(`/api/games/${code}/action`, { type: "unlock", code: "140394" }, j.token);
  ok(u.ok, "déverrouillage JJMMAA");
  await until(A, (s) => s.phoneUnlocked && s.envelopes[0].open, "téléphone déverrouillé et enveloppe 1 ouverte chez l’autre joueur");
  ok(!A.state.envelopes[1].title && !A.state.envelopes[1].pieces, "enveloppe 2 scellée sans aperçu");

  console.log("Enveloppe 1 → 2");
  await until(A, (s) => req(s, "env2"), "demande de l’avocat (heure)");
  ok(!A.raw.includes("GZ-777-LB") || A.raw.includes("story-parking"), "la plaque n’arrive qu’avec la story du parking");
  const m = await fetch(`${BASE}/api/games/${code}/media/radar-net?t=${encodeURIComponent(c.token)}`);
  ok(m.status === 403, "média verrouillé refusé (radar net)");
  const m2 = await fetch(`${BASE}/api/games/${code}/media/parking?t=${encodeURIComponent(c.token)}`);
  ok(m2.status === 200 && /svg|webp|png/.test(m2.headers.get("content-type") ?? ""), "média débloqué servi (story du parking)");
  await sleep(1300);
  let r = await post(`/api/games/${code}/action`, { type: "answer", request: "req-env2", value: "1:35" }, c.token);
  ok(r.ok, "0135 accepté (saisi « 1:35 »)");
  await until(A, (s) => s.envelopes[1].open, "enveloppe 2 ouverte");
  const again = await post(`/api/games/${code}/action`, { type: "answer", request: "req-env2", value: "0135" }, j.token);
  ok(again.ok && again.data?.already, "deuxième bonne réponse : une seule ouverture");

  console.log("Enveloppe 2 → 3");
  await until(A, (s) => req(s, "env3"), "demande de la plaque");
  await sleep(1300);
  r = await post(`/api/games/${code}/action`, { type: "answer", request: "req-env3", value: "gz 777 lb" }, j.token);
  ok(r.ok, "plaque acceptée en minuscules avec espaces");
  await until(A, (s) => s.envelopes[2].open, "enveloppe 3 ouverte");

  console.log("Vidéo (appel à Jojo)");
  await until(A, (s) => s.call?.state === "ringing" || !s.call, "pas d’appel bloquant", 5000);
  if (A.state.call?.state === "ringing") {
    await post(`/api/games/${code}/action`, { type: "call-answer" }, c.token);
    await post(`/api/games/${code}/action`, { type: "call-choose", option: A.state.call?.options?.[0]?.id ?? "oui" }, c.token);
    await until(A, (s) => !s.call || s.call.state === "ended", "appel de maman terminé", 10000);
    await until(A, (s) => !s.call, "ligne libérée", 10000);
  }
  r = await post(`/api/games/${code}/action`, { type: "call", contact: "jojo" }, c.token);
  ok(r.ok, "appel sortant à Jojo");
  await until(B, (s) => s.call?.leaderId === A.state.you.id, "l’autre joueur voit l’appel mené par Léa");
  const notLeader = await post(`/api/games/${code}/action`, { type: "call-choose", option: "camera" }, j.token);
  ok(!notLeader.ok && notLeader.error === "not-leader", "le spectateur ne peut pas intervenir");
  await post(`/api/games/${code}/action`, { type: "call-choose", option: "camera" }, c.token);
  await until(A, (s) => s.call?.input, "Jojo demande le nom du réseau");
  await sleep(1300);
  await post(`/api/games/${code}/action`, { type: "call-input", value: "Wi-Fi de Mamie Paulette" }, c.token);
  await until(A, (s) => s.call?.lines.some((l) => l.text.includes("Mamie Paulette") && l.who === "them"), "réplique « mauvais réseau »");
  await sleep(1300);
  await post(`/api/games/${code}/action`, { type: "call-input", value: "dingdongcam-14" }, c.token);
  await until(A, (s) => s.items["jo-video"] && s.items["vid-cam"], "vidéo livrée par Jojo");
  await post(`/api/games/${code}/action`, { type: "call-hangup" }, c.token);

  console.log("Enveloppe 3 → 4 (Instagrim)");
  r = await post(`/api/games/${code}/action`, { type: "profile", handle: "enzo.vanderbeck" }, c.token);
  ok(!r.ok, "compte d’Enzo introuvable avant @labestia");
  r = await post(`/api/games/${code}/action`, { type: "search", app: "instagrim", q: "bestia" }, c.token);
  ok(r.ok && r.data.some((x) => x.id === "labestia"), "recherche @labestia");
  r = await post(`/api/games/${code}/action`, { type: "profile", handle: "labestia" }, c.token);
  ok(r.ok && r.data.following.includes("enzo.vanderbeck"), "abonnements de @labestia : enzo.vanderbeck");
  await until(A, (s) => req(s, "env4"), "demande du propriétaire");
  await sleep(1300);
  r = await post(`/api/games/${code}/action`, { type: "answer", request: "req-env4", value: "Enzo Vanderbeck" }, j.token);
  ok(r.ok, "ENZO VANDERBECK accepté");
  await until(A, (s) => s.envelopes[3].open && s.items["vid-rec22"], "enveloppe 4 ouverte, album synchronisé");

  console.log("Enveloppe 4 → 5 (Mapz)");
  r = await post(`/api/games/${code}/action`, { type: "search", app: "mapz", q: "burger" }, j.token);
  ok(r.ok && r.data[0]?.extra?.address?.startsWith("212 boulevard Foch"), "Mapz trouve le Burger Titan");
  await until(A, (s) => req(s, "env5"), "demande de l’adresse du radar");
  await sleep(1300);
  r = await post(`/api/games/${code}/action`, { type: "answer", request: "req-env5", value: "212 bd Foch, Valmont" }, j.token);
  ok(r.ok, "adresse acceptée avec abréviation et ville");
  await until(A, (s) => s.envelopes[4].open, "enveloppe 5 ouverte");

  console.log("Enveloppe 5 → 6 (Jojo rappelle)");
  await until(A, (s) => s.call?.contact === "jojo" && s.call.state === "ringing", "Jojo appelle (entrant, chez tous)");
  await post(`/api/games/${code}/action`, { type: "call-decline" }, c.token);
  await until(A, (s) => Object.values(s.items).some((i) => i.thread === "voicemail" && i.from === "Jojo le Boss" && i.voice?.transcript.includes("radar")), "appel refusé : Jojo laisse un message vocal");
  await until(A, (s) => Object.values(s.items).some((i) => i.thread === "w-jojo" && i.text?.includes("raccroches au nez")), "puis un message écrit");
  await until(A, (s) => s.call?.contact === "jojo" && s.call.state === "ringing", "Jojo rappelle une fois", 20000);
  await post(`/api/games/${code}/action`, { type: "call-answer" }, j.token);
  await until(A, (s) => s.call?.leaderId === B.state.you.id && s.call.input, "Malo décroche et mène l’appel");
  await post(`/api/games/${code}/action`, { type: "call-choose", option: "radar-aide" }, j.token);
  await until(A, (s) => s.call?.lines.some((l) => l.who === "them" && l.text.includes("Cherche dans tes messages")), "aide de Jojo sans l’avocat");
  await sleep(1300);
  await post(`/api/games/${code}/action`, { type: "call-input", value: "Julie" }, j.token);
  await until(A, (s) => s.call?.lines.some((l) => l.text.includes("aucune Julie dans ta galerie")), "« Julie » : Jojo n’a pas de Julie en photo, c’est le conducteur qui crie");
  await sleep(1300);
  await post(`/api/games/${code}/action`, { type: "call-input", value: "Maman" }, j.token);
  await until(A, (s) => s.call?.lines.some((l) => l.text.includes("C’est pas ta mère")), "mauvaise personne : « J’ai comparé avec ta mère »");
  await sleep(1300);
  await post(`/api/games/${code}/action`, { type: "call-input", value: "Raymond" }, j.token);
  await until(A, (s) => s.call?.lines.some((l) => l.text.includes("personne de ce nom dans ta galerie")), "nom inconnu : « personne de ce nom dans ta galerie »");
  ok(A.state.hints?.puzzle === "env6" && A.state.suggestions["t-avocat"]?.some((x) => x.id === "hint"), "aide de l’avocat proposée à l’étape du défloutage");
  await sleep(1300);
  await post(`/api/games/${code}/action`, { type: "call-input", value: "gaetan" }, j.token);
  await until(A, (s) => s.envelopes[5].open, "GAETAN sans accent ouvre l’enveloppe 6");

  console.log("Déposition et fin");
  await until(A, (s) => s.deposition.available, "déposition proposée", 30000);
  r = await post(`/api/games/${code}/action`, { type: "accuse", answers: { volant: "veuve", mobile: "julie", cause: "frein", presence: "parler" } }, c.token);
  ok(r.ok && r.data.verdict === "fausse-fin", "accuser la veuve : fausse fin comique");
  r = await post(`/api/games/${code}/action`, { type: "accuse", answers: { volant: "gaetan", mobile: "heritage", cause: "frein", presence: "parler" } }, c.token);
  ok(r.ok && r.data.verdict === "rejet", "mauvais mobile : « Reprenons »");
  r = await post(`/api/games/${code}/action`, { type: "accuse", answers: { volant: "gaetan", mobile: "julie", cause: "frein", presence: "parler" } }, c.token);
  ok(r.ok && r.data.verdict === "ok", "bonne déposition");
  await until(A, (s) => s.status === "trial", "audience en direct");
  await until(B, (s) => s.status === "ended" && s.ending, "fin de partie chez tous", 45000);
  ok(B.state.ending.stats.codesTried >= 8, `statistiques (${B.state.ending.stats.codesTried} codes tentés)`);

  console.log("Arrivée tardive");
  const late = await post(`/api/games/${code}/join`, { name: "Zoé", color: 2 });
  ok(late.ok && late.late, "un troisième joueur rejoint après la fin, en retard");
  const C = watch(code, late.token);
  await until(C, (s) => s.journal.length > 20 && s.phoneUnlocked, "le retardataire reçoit tout le journal");

  A.close();
  B.close();
  C.close();
  console.log(failures ? `\n${failures} échec(s)` : "\nTout est bon.");
  process.exit(failures ? 1 : 0);
})();
