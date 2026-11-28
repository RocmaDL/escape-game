import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createState,
  diffLocal,
  acceptRemote,
  applyPatch,
  toFullPatch,
  acceptFull,
  sanitizePatch,
  stripEmbeddedMedia,
  parseRoomId,
  newRoomId,
} from "../src/utils/collab-sync.ts";

const scene = (id, label = id, extra = {}) => ({
  id,
  type: "scene",
  position: { x: 0, y: 0 },
  data: { label, kind: "Enigme", meta: "", color: "#3b82f6", story: "", durationMinutes: 5, items: [], ...extra },
});
const project = (nodes, extra = {}) => ({ title: "T", nodes, edges: [], notesBlocks: [], ...extra });

test("aucun changement : aucun message", () => {
  const p = project([scene("a")]);
  const s = createState(p);
  assert.equal(diffLocal(s, p, 100), null);
});

test("la sélection et la mesure locales ne sont pas diffusées", () => {
  const p = project([scene("a")]);
  const s = createState(p);
  const selected = project([{ ...scene("a"), selected: true, dragging: true, measured: { width: 1, height: 1 } }]);
  assert.equal(diffLocal(s, selected, 100), null);
});

test("seule la scène modifiée est envoyée", () => {
  const p = project([scene("a"), scene("b")]);
  const s = createState(p);
  const next = project([scene("a"), scene("b", "Nouveau titre")]);
  const patch = diffLocal(s, next, 100);
  assert.deepEqual(patch.nodes.map((n) => n.node.id), ["b"]);
  assert.equal(patch.removed, undefined);
});

test("suppression et ajout", () => {
  const s = createState(project([scene("a"), scene("b")]));
  const patch = diffLocal(s, project([scene("a"), scene("c")]), 100);
  assert.deepEqual(patch.removed.map((r) => r.id), ["b"]);
  assert.deepEqual(patch.nodes.map((n) => n.node.id), ["c"]);
});

test("anti-écho : appliquer un patch distant ne le fait pas renvoyer", () => {
  const local = project([scene("a")]);
  const state = createState(local);
  const incoming = { nodes: [{ node: scene("a", "Distant"), ts: 50 }] };
  const accepted = acceptRemote(state, incoming);
  const applied = applyPatch(local, accepted);
  assert.equal(applied.nodes[0].data.label, "Distant");
  assert.equal(diffLocal(state, applied, 100), null, "le diff doit être vide après réception");
});

test("convergence : deux éditions simultanées de la même scène", () => {
  const base = project([scene("a", "base")]);
  const stateA = createState(base);
  const stateB = createState(base);
  let projA = base;
  let projB = base;

  // A modifie à t=100, B à t=120 (plus récent)
  const projA1 = project([scene("a", "version A")]);
  const projB1 = project([scene("a", "version B")]);
  const patchA = diffLocal(stateA, projA1, 100);
  const patchB = diffLocal(stateB, projB1, 120);
  projA = projA1;
  projB = projB1;

  const accA = acceptRemote(stateA, patchB);
  if (accA) projA = applyPatch(projA, accA);
  const accB = acceptRemote(stateB, patchA);
  if (accB) projB = applyPatch(projB, accB);

  assert.equal(accB, null, "B garde sa version, plus récente");
  assert.equal(projA.nodes[0].data.label, "version B");
  assert.equal(projB.nodes[0].data.label, "version B");
});

test("une scène supprimée n’est pas ressuscitée par une édition plus ancienne", () => {
  const s = createState(project([scene("a")]));
  diffLocal(s, project([]), 200);
  assert.equal(acceptRemote(s, { nodes: [{ node: scene("a", "vieille édition"), ts: 150 }] }), null);
});

test("la sélection locale survit à une mise à jour distante", () => {
  const local = project([{ ...scene("a"), selected: true }]);
  const out = applyPatch(local, { nodes: [{ node: scene("a", "Maj"), ts: 1 }] });
  assert.equal(out.nodes[0].selected, true);
  assert.equal(out.nodes[0].data.label, "Maj");
});

test("un nouvel arrivant remplace son projet par celui du salon", () => {
  const roomProject = project([scene("a"), scene("b")], { title: "Salon" });
  const roomState = createState(roomProject);
  diffLocal(roomState, project([scene("a"), scene("b", "édité")], { title: "Salon" }), 300);
  const live = project([scene("a"), scene("b", "édité")], { title: "Salon" });
  const wire = JSON.parse(JSON.stringify(toFullPatch(roomState, live)));
  const clean = sanitizePatch(wire);
  const { project: joined, state } = acceptFull(clean);
  assert.deepEqual(joined.nodes.map((n) => n.id), ["a", "b"]);
  assert.equal(joined.title, "Salon");
  assert.equal(diffLocal(state, joined, 400), null, "pas d’écho après l’arrivée");
});

test("assainissement : refuse les messages mal formés", () => {
  assert.equal(sanitizePatch(null), null);
  assert.equal(sanitizePatch({ nodes: "x" }), null);
  assert.equal(sanitizePatch({ nodes: [{ node: { id: 1 }, ts: 1 }] }), null);
  assert.equal(sanitizePatch({ title: { value: 3, ts: 1 } }), null);
  assert.equal(sanitizePatch({ edges: { value: [{ id: "e" }], ts: 1 } }), null);
});

test("assainissement : une URL de média dangereuse est retirée", () => {
  const out = sanitizePatch({
    nodes: [{ node: scene("a", "x", { mediaUrl: "javascript:alert(1)", mediaType: "image" }), ts: 1 }],
  });
  assert.equal(out.nodes[0].node.data.mediaUrl, undefined);
  const ok = sanitizePatch({
    nodes: [{ node: scene("a", "x", { mediaUrl: "https://exemple.fr/a.png", mediaType: "image" }), ts: 1 }],
  });
  assert.equal(ok.nodes[0].node.data.mediaUrl, "https://exemple.fr/a.png");
});

test("les médias embarqués sont retirés d’un message trop lourd", () => {
  const { patch, stripped } = stripEmbeddedMedia({
    nodes: [{ node: scene("a", "x", { mediaUrl: "data:image/png;base64,AAAA", mediaType: "image" }), ts: 1 }],
  });
  assert.equal(stripped, true);
  assert.equal(patch.nodes[0].node.data.mediaUrl, undefined);
});

test("identifiant de salon : généré puis relu", () => {
  const id = newRoomId();
  assert.match(id, /^[a-z2-9]{12}$/);
  assert.equal(parseRoomId(`#salon=${id}`), id);
  assert.equal(parseRoomId("#salon=../../etc"), null);
  assert.equal(parseRoomId(""), null);
});
