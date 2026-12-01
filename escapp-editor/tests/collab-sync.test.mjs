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
import { migrateLegacyBlocks } from "../src/utils/notes-migrate.ts";

const scene = (id, label = id, extra = {}) => ({
  id,
  type: "scene",
  position: { x: 0, y: 0 },
  data: { label, kind: "Enigme", meta: "", color: "#3b82f6", story: "", durationMinutes: 5, items: [], ...extra },
});
const project = (nodes, extra = {}) => ({
  title: "T", nodes, edges: [], notesBlocks: [], entities: [], brief: {}, ...extra,
});
const block = (id, content = "", type = "paragraph") => ({ id, type, content });
const entity = (id, name = id, extra = {}) => ({
  id, kind: "character", name, role: "Allié", summary: "", fields: {}, links: [], sceneIds: [], ...extra,
});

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

// ---------------------------------------------------------------------------
// Carnet, fiches et trame : synchronisation fine
// ---------------------------------------------------------------------------

test("deux personnes qui écrivent dans des blocs différents ne s’écrasent pas", () => {
  const base = project([], { notesBlocks: [block("b1", "un"), block("b2", "deux")] });
  const sA = createState(base);
  const sB = createState(base);

  const a1 = project([], { notesBlocks: [block("b1", "un — A"), block("b2", "deux")] });
  const b1 = project([], { notesBlocks: [block("b1", "un"), block("b2", "deux — B")] });
  const patchA = diffLocal(sA, a1, 100);
  const patchB = diffLocal(sB, b1, 105);
  assert.deepEqual(patchA.blocks.map((x) => x.block.id), ["b1"]);
  assert.deepEqual(patchB.blocks.map((x) => x.block.id), ["b2"]);

  const projA = applyPatch(a1, acceptRemote(sA, patchB));
  const projB = applyPatch(b1, acceptRemote(sB, patchA));
  assert.deepEqual(projA.notesBlocks.map((x) => x.content), ["un — A", "deux — B"]);
  assert.deepEqual(projB.notesBlocks.map((x) => x.content), ["un — A", "deux — B"]);
});

test("un bloc inséré au milieu apparaît au bon endroit chez les autres", () => {
  const base = project([], { notesBlocks: [block("b1"), block("b3")] });
  const sA = createState(base);
  const sB = createState(base);
  const withMiddle = project([], { notesBlocks: [block("b1"), block("b2", "milieu"), block("b3")] });
  const patch = diffLocal(sA, withMiddle, 100);
  const out = applyPatch(base, acceptRemote(sB, patch));
  assert.deepEqual(out.notesBlocks.map((b) => b.id), ["b1", "b2", "b3"]);
});

test("déplacer un bloc ne renvoie que le nouvel ordre", () => {
  const base = project([], { notesBlocks: [block("b1"), block("b2"), block("b3")] });
  const s = createState(base);
  const moved = project([], { notesBlocks: [block("b3"), block("b1"), block("b2")] });
  const patch = diffLocal(s, moved, 100);
  assert.equal(patch.blocks, undefined);
  assert.deepEqual(patch.blockOrder.value, ["b3", "b1", "b2"]);
});

test("anti-écho sur le carnet, les fiches et la trame", () => {
  const local = project([], { notesBlocks: [block("b1")], entities: [entity("e1")], brief: { pitch: "a" } });
  const state = createState(local);
  const incoming = {
    blocks: [{ block: block("b1", "distant"), ts: 50 }],
    entities: [{ entity: entity("e1", "Distant"), ts: 50 }],
    brief: [{ key: "pitch", value: "b", ts: 50 }],
  };
  const applied = applyPatch(local, acceptRemote(state, incoming));
  assert.equal(applied.notesBlocks[0].content, "distant");
  assert.equal(applied.entities[0].name, "Distant");
  assert.equal(applied.brief.pitch, "b");
  assert.equal(diffLocal(state, applied, 100), null);
});

test("trame : chaque champ converge séparément", () => {
  const s = createState(project([], { brief: { pitch: "p", tone: "t" } }));
  const newer = acceptRemote(s, { brief: [{ key: "pitch", value: "p2", ts: 20 }] });
  assert.equal(newer.brief[0].value, "p2");
  const older = acceptRemote(s, { brief: [{ key: "pitch", value: "p0", ts: 10 }] });
  assert.equal(older, null);
});

test("une fiche supprimée n’est pas ressuscitée par une édition plus ancienne", () => {
  const s = createState(project([], { entities: [entity("e1")] }));
  diffLocal(s, project([]), 200);
  assert.equal(acceptRemote(s, { entities: [{ entity: entity("e1", "ancienne"), ts: 150 }] }), null);
});

test("un nouvel arrivant reçoit carnet, fiches et trame dans le bon ordre", () => {
  const live = project([scene("a")], {
    notesBlocks: [block("b2", "deux"), block("b1", "un")],
    entities: [entity("e1", "Camille", { links: [{ targetId: "e2", label: "connaît" }], sceneIds: ["a"] })],
    brief: { pitch: "Évasion" },
  });
  const state = createState(live);
  const wire = JSON.parse(JSON.stringify(toFullPatch(state, live)));
  const { project: joined, state: joinedState } = acceptFull(sanitizePatch(wire));
  assert.deepEqual(joined.notesBlocks.map((b) => b.id), ["b2", "b1"]);
  assert.equal(joined.entities[0].links[0].label, "connaît");
  assert.equal(joined.brief.pitch, "Évasion");
  assert.equal(diffLocal(joinedState, joined, 400), null);
});

test("assainissement : blocs, fiches et trame mal formés", () => {
  assert.equal(sanitizePatch({ blocks: [{ block: { id: "x", type: "script", content: "" }, ts: 1 }] }), null);
  assert.equal(sanitizePatch({ entities: [{ entity: { id: "e", kind: "alien" }, ts: 1 }] }), null);
  assert.equal(sanitizePatch({ brief: [{ key: "Pitch!", value: "x", ts: 1 }] }), null);
  const ok = sanitizePatch({
    entities: [{ entity: { id: "e", kind: "item", name: "Clé", links: [{ targetId: "e2", label: 3 }], fields: { "<x>": "no", found: "ok" } }, ts: 1 }],
  });
  assert.deepEqual(ok.entities[0].entity.fields, { found: "ok" });
  assert.equal(ok.entities[0].entity.links[0].label, "");
});

test("migration de l’ancien carnet : puces et emojis", () => {
  const legacy = [
    { id: "a", type: "callout", content: "💡 Règle du maître du jeu" },
    { id: "b", type: "paragraph", content: "- Une loupe\n- Un tic-tac" },
    { id: "c", type: "paragraph", content: "Intro\n- Puce" },
    { id: "d", type: "h1", content: "Titre" },
  ];
  const out = migrateLegacyBlocks(legacy);
  assert.equal(out[0].content, "Règle du maître du jeu");
  assert.deepEqual(out.slice(1, 3).map((b) => [b.type, b.content]), [["bullet", "Une loupe"], ["bullet", "Un tic-tac"]]);
  assert.deepEqual(out.slice(3, 5).map((b) => b.type), ["paragraph", "bullet"]);
  assert.equal(out[5].type, "h1");
  const ids = out.map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length, "identifiants uniques");
});

test("migration : rien à changer renvoie le même tableau", () => {
  const modern = [{ id: "a", type: "paragraph", content: "Texte" }, { id: "b", type: "bullet", content: "x" }];
  assert.equal(migrateLegacyBlocks(modern), modern);
});
