// Logique de synchronisation collaborative, pure et sans dépendance réseau.
//
// Principe : chaque élément (scène, bloc de carnet, fiche d’histoire, champ de
// la trame) porte un horodatage de dernière modification. Quand deux personnes
// modifient le même élément en même temps, tout le monde converge vers la
// version la plus récente. Deux personnes qui écrivent dans des éléments
// différents ne s’écrasent jamais.
//
// Aucun import runtime : ce fichier est testable directement avec Node.
import type { Edge } from "@xyflow/react";
import type { NotionBlock, SceneNode, StoryBrief, StoryEntity } from "../types/escape-game";

export type Stamped<T> = { value: T; ts: number };

export type SyncProject = {
  title: string;
  nodes: SceneNode[];
  edges: Edge[];
  notesBlocks: NotionBlock[];
  entities: StoryEntity[];
  brief: StoryBrief;
};

/** Message de modification : ne contient que ce qui a changé. */
export type Patch = {
  nodes?: { node: SceneNode; ts: number }[];
  removed?: { id: string; ts: number }[];
  edges?: Stamped<Edge[]>;
  title?: Stamped<string>;
  blocks?: { block: NotionBlock; ts: number }[];
  blocksRemoved?: { id: string; ts: number }[];
  blockOrder?: Stamped<string[]>;
  entities?: { entity: StoryEntity; ts: number }[];
  entitiesRemoved?: { id: string; ts: number }[];
  brief?: { key: string; value: string; ts: number }[];
};

type Entry = { json: string; ts: number };

/** Une collection d’éléments identifiés, avec pierres tombales pour les suppressions. */
type Keyed = { items: Map<string, Entry>; tombstones: Map<string, number> };

/** Mémoire locale de ce que les autres connaissent déjà. */
export type SyncState = {
  nodes: Keyed;
  blocks: Keyed;
  entities: Keyed;
  blockOrder: Entry;
  edges: Entry;
  title: Entry;
  brief: Map<string, Entry>;
};

// Limites défensives pour tout ce qui arrive du réseau.
export const MAX_NODES = 500;
export const MAX_PATCH_BYTES = 180_000;
const MAX_STRING = 20_000;
const MAX_BLOCKS = 2000;
const MAX_ENTITIES = 300;

// ---------------------------------------------------------------------------
// Sérialisation : on ne synchronise jamais les champs purement locaux.
// ---------------------------------------------------------------------------

// Sélection, mesure, glissement : propres à chaque écran.
function cleanNode(node: SceneNode) {
  return { id: node.id, type: node.type, position: node.position, data: node.data };
}

function cleanEdges(edges: Edge[]) {
  return edges.map((edge) => {
    const rest = { ...edge } as Edge & { selected?: boolean };
    delete rest.selected;
    return rest;
  });
}

const nodeJson = (node: SceneNode) => JSON.stringify(cleanNode(node));
const blockJson = (block: NotionBlock) => JSON.stringify(block);
const entityJson = (entity: StoryEntity) => JSON.stringify(entity);

const emptyKeyed = (): Keyed => ({ items: new Map(), tombstones: new Map() });

function keyedFrom<T>(list: T[], idOf: (t: T) => string, json: (t: T) => string, ts: number): Keyed {
  const k = emptyKeyed();
  for (const item of list) k.items.set(idOf(item), { json: json(item), ts });
  return k;
}

const orderJson = (blocks: NotionBlock[]) => JSON.stringify(blocks.map((b) => b.id));

export function createState(project: SyncProject, ts = 0): SyncState {
  const brief = new Map<string, Entry>();
  for (const [key, value] of Object.entries(project.brief ?? {})) {
    brief.set(key, { json: JSON.stringify(value ?? ""), ts });
  }
  return {
    nodes: keyedFrom(project.nodes, (n) => n.id, nodeJson, ts),
    blocks: keyedFrom(project.notesBlocks, (b) => b.id, blockJson, ts),
    entities: keyedFrom(project.entities, (e) => e.id, entityJson, ts),
    blockOrder: { json: orderJson(project.notesBlocks), ts },
    edges: { json: JSON.stringify(cleanEdges(project.edges)), ts },
    title: { json: JSON.stringify(project.title), ts },
    brief,
  };
}

// ---------------------------------------------------------------------------
// Génériques : diff local et acceptation distante d’une collection.
// ---------------------------------------------------------------------------

function diffKeyed<T>(
  k: Keyed,
  list: T[],
  idOf: (t: T) => string,
  json: (t: T) => string,
  now: number
): { changed: { item: T; ts: number }[]; removed: { id: string; ts: number }[] } {
  const changed: { item: T; ts: number }[] = [];
  const removed: { id: string; ts: number }[] = [];
  const seen = new Set<string>();

  for (const item of list) {
    const id = idOf(item);
    seen.add(id);
    const j = json(item);
    const known = k.items.get(id);
    if (!known || known.json !== j) {
      k.items.set(id, { json: j, ts: now });
      k.tombstones.delete(id);
      changed.push({ item, ts: now });
    }
  }
  for (const id of [...k.items.keys()]) {
    if (!seen.has(id)) {
      k.items.delete(id);
      k.tombstones.set(id, now);
      removed.push({ id, ts: now });
    }
  }
  return { changed, removed };
}

function acceptKeyed<T>(
  k: Keyed,
  incoming: { item: T; ts: number }[] | undefined,
  removed: { id: string; ts: number }[] | undefined,
  idOf: (t: T) => string,
  json: (t: T) => string
): { items: { item: T; ts: number }[]; removed: { id: string; ts: number }[] } {
  const acceptedItems: { item: T; ts: number }[] = [];
  const acceptedRemoved: { id: string; ts: number }[] = [];

  for (const { item, ts } of incoming ?? []) {
    const id = idOf(item);
    const known = k.items.get(id);
    const dead = k.tombstones.get(id);
    // À égalité, le message reçu l’emporte ; une suppression plus récente aussi
    if ((known && known.ts > ts) || (dead !== undefined && dead > ts)) continue;
    k.items.set(id, { json: json(item), ts });
    k.tombstones.delete(id);
    acceptedItems.push({ item, ts });
  }
  for (const { id, ts } of removed ?? []) {
    const known = k.items.get(id);
    if (known && known.ts > ts) continue;
    k.items.delete(id);
    k.tombstones.set(id, ts);
    acceptedRemoved.push({ id, ts });
  }
  return { items: acceptedItems, removed: acceptedRemoved };
}

// ---------------------------------------------------------------------------
// Diff local, acceptation distante, application.
// ---------------------------------------------------------------------------

/**
 * Compare le projet courant à la mémoire et renvoie ce qui a changé
 * (ou null). Met la mémoire à jour avec l’horodatage `now`.
 */
export function diffLocal(state: SyncState, project: SyncProject, now: number): Patch | null {
  const patch: Patch = {};

  const nodes = diffKeyed(state.nodes, project.nodes, (n) => n.id, nodeJson, now);
  if (nodes.changed.length) patch.nodes = nodes.changed.map((c) => ({ node: JSON.parse(nodeJson(c.item)) as SceneNode, ts: c.ts }));
  if (nodes.removed.length) patch.removed = nodes.removed;

  const blocks = diffKeyed(state.blocks, project.notesBlocks, (b) => b.id, blockJson, now);
  if (blocks.changed.length) patch.blocks = blocks.changed.map((c) => ({ block: c.item, ts: c.ts }));
  if (blocks.removed.length) patch.blocksRemoved = blocks.removed;

  const order = orderJson(project.notesBlocks);
  if (order !== state.blockOrder.json) {
    state.blockOrder = { json: order, ts: now };
    patch.blockOrder = { value: project.notesBlocks.map((b) => b.id), ts: now };
  }

  const entities = diffKeyed(state.entities, project.entities, (e) => e.id, entityJson, now);
  if (entities.changed.length) patch.entities = entities.changed.map((c) => ({ entity: c.item, ts: c.ts }));
  if (entities.removed.length) patch.entitiesRemoved = entities.removed;

  const edgesJson = JSON.stringify(cleanEdges(project.edges));
  if (edgesJson !== state.edges.json) {
    state.edges = { json: edgesJson, ts: now };
    patch.edges = { value: JSON.parse(edgesJson) as Edge[], ts: now };
  }

  const titleJson = JSON.stringify(project.title);
  if (titleJson !== state.title.json) {
    state.title = { json: titleJson, ts: now };
    patch.title = { value: project.title, ts: now };
  }

  for (const [key, value] of Object.entries(project.brief ?? {})) {
    const j = JSON.stringify(value ?? "");
    const known = state.brief.get(key);
    if (!known || known.json !== j) {
      state.brief.set(key, { json: j, ts: now });
      (patch.brief ??= []).push({ key, value: value ?? "", ts: now });
    }
  }

  return Object.keys(patch).length > 0 ? patch : null;
}

/**
 * Filtre un patch reçu : ne garde que les éléments plus récents que ce
 * que l’on connaît (à égalité, le message reçu l’emporte), met la mémoire
 * à jour et renvoie le sous-ensemble à appliquer à l’écran (ou null).
 */
export function acceptRemote(state: SyncState, patch: Patch): Patch | null {
  const accepted: Patch = {};

  const nodes = acceptKeyed(
    state.nodes,
    patch.nodes?.map((n) => ({ item: n.node, ts: n.ts })),
    patch.removed,
    (n) => n.id,
    nodeJson
  );
  if (nodes.items.length) accepted.nodes = nodes.items.map((i) => ({ node: i.item, ts: i.ts }));
  if (nodes.removed.length) accepted.removed = nodes.removed;

  const blocks = acceptKeyed(
    state.blocks,
    patch.blocks?.map((b) => ({ item: b.block, ts: b.ts })),
    patch.blocksRemoved,
    (b) => b.id,
    blockJson
  );
  if (blocks.items.length) accepted.blocks = blocks.items.map((i) => ({ block: i.item, ts: i.ts }));
  if (blocks.removed.length) accepted.blocksRemoved = blocks.removed;

  if (patch.blockOrder && patch.blockOrder.ts >= state.blockOrder.ts) {
    state.blockOrder = { json: JSON.stringify(patch.blockOrder.value), ts: patch.blockOrder.ts };
    accepted.blockOrder = patch.blockOrder;
  }

  const entities = acceptKeyed(
    state.entities,
    patch.entities?.map((e) => ({ item: e.entity, ts: e.ts })),
    patch.entitiesRemoved,
    (e) => e.id,
    entityJson
  );
  if (entities.items.length) accepted.entities = entities.items.map((i) => ({ entity: i.item, ts: i.ts }));
  if (entities.removed.length) accepted.entitiesRemoved = entities.removed;

  if (patch.edges && patch.edges.ts >= state.edges.ts) {
    state.edges = { json: JSON.stringify(patch.edges.value), ts: patch.edges.ts };
    accepted.edges = patch.edges;
  }
  if (patch.title && patch.title.ts >= state.title.ts) {
    state.title = { json: JSON.stringify(patch.title.value), ts: patch.title.ts };
    accepted.title = patch.title;
  }
  for (const field of patch.brief ?? []) {
    const known = state.brief.get(field.key);
    if (known && known.ts > field.ts) continue;
    state.brief.set(field.key, { json: JSON.stringify(field.value), ts: field.ts });
    (accepted.brief ??= []).push(field);
  }

  return Object.keys(accepted).length > 0 ? accepted : null;
}

function mergeById<T extends { id: string }>(
  local: T[],
  incoming: T[] | undefined,
  removedIds: string[] | undefined,
  merge: (local: T, remote: T) => T
): T[] {
  let list = local;
  if (removedIds?.length) {
    const gone = new Set(removedIds);
    list = list.filter((x) => !gone.has(x.id));
  }
  if (incoming?.length) {
    const map = new Map(incoming.map((x) => [x.id, x]));
    list = list.map((l) => {
      const r = map.get(l.id);
      if (!r) return l;
      map.delete(l.id);
      return merge(l, r);
    });
    for (const r of map.values()) list = [...list, r];
  }
  return list;
}

/** Applique un patch accepté au projet local. La sélection locale est conservée. */
export function applyPatch(project: SyncProject, patch: Patch): SyncProject {
  const nodes = mergeById(
    project.nodes,
    patch.nodes?.map((n) => cleanNode(n.node) as SceneNode),
    patch.removed?.map((r) => r.id),
    (local, remote) => ({ ...local, ...remote, selected: local.selected })
  );

  let notesBlocks = mergeById(
    project.notesBlocks,
    patch.blocks?.map((b) => b.block),
    patch.blocksRemoved?.map((r) => r.id),
    (_local, remote) => remote
  );
  if (patch.blockOrder) {
    const rank = new Map(patch.blockOrder.value.map((id, i) => [id, i]));
    // Les blocs inconnus de l’ordre reçu (ajouts locaux récents) restent à la fin
    notesBlocks = [...notesBlocks].sort(
      (a, b) => (rank.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (rank.get(b.id) ?? Number.MAX_SAFE_INTEGER)
    );
  }

  const entities = mergeById(
    project.entities,
    patch.entities?.map((e) => e.entity),
    patch.entitiesRemoved?.map((r) => r.id),
    (_local, remote) => remote
  );

  let brief = project.brief;
  if (patch.brief?.length) {
    brief = { ...brief };
    for (const f of patch.brief) (brief as Record<string, string>)[f.key] = f.value;
  }

  return {
    title: patch.title ? patch.title.value : project.title,
    nodes,
    edges: patch.edges ? patch.edges.value : project.edges,
    notesBlocks,
    entities,
    brief,
  };
}

/** Photographie complète de l’état, pour un nouvel arrivant. */
export function toFullPatch(state: SyncState, project: SyncProject): Patch {
  return {
    nodes: project.nodes.map((node) => ({
      node: cleanNode(node) as SceneNode,
      ts: state.nodes.items.get(node.id)?.ts ?? 0,
    })),
    edges: { value: cleanEdges(project.edges), ts: state.edges.ts },
    title: { value: project.title, ts: state.title.ts },
    blocks: project.notesBlocks.map((block) => ({ block, ts: state.blocks.items.get(block.id)?.ts ?? 0 })),
    blockOrder: { value: project.notesBlocks.map((b) => b.id), ts: state.blockOrder.ts },
    entities: project.entities.map((entity) => ({ entity, ts: state.entities.items.get(entity.id)?.ts ?? 0 })),
    brief: Object.entries(project.brief ?? {}).map(([key, value]) => ({
      key,
      value: value ?? "",
      ts: state.brief.get(key)?.ts ?? 0,
    })),
  };
}

/** Remplace tout : utilisé par un nouvel arrivant qui reçoit l’état du salon. */
export function acceptFull(patch: Patch): { project: SyncProject; state: SyncState } {
  const rank = new Map((patch.blockOrder?.value ?? []).map((id, i) => [id, i]));
  const blocks = (patch.blocks ?? [])
    .map((b) => b.block)
    .sort((a, b) => (rank.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (rank.get(b.id) ?? Number.MAX_SAFE_INTEGER));
  const brief: Record<string, string> = {};
  for (const f of patch.brief ?? []) brief[f.key] = f.value;

  const project: SyncProject = {
    title: patch.title?.value ?? "",
    nodes: (patch.nodes ?? []).map((n) => cleanNode(n.node) as SceneNode),
    edges: patch.edges?.value ?? [],
    notesBlocks: blocks,
    entities: (patch.entities ?? []).map((e) => e.entity),
    brief,
  };

  const state = createState(project, 0);
  for (const { node, ts } of patch.nodes ?? []) state.nodes.items.set(node.id, { json: nodeJson(node), ts });
  for (const { block, ts } of patch.blocks ?? []) state.blocks.items.set(block.id, { json: blockJson(block), ts });
  for (const { entity, ts } of patch.entities ?? []) state.entities.items.set(entity.id, { json: entityJson(entity), ts });
  for (const f of patch.brief ?? []) state.brief.set(f.key, { json: JSON.stringify(f.value), ts: f.ts });
  state.edges.ts = patch.edges?.ts ?? 0;
  state.title.ts = patch.title?.ts ?? 0;
  state.blockOrder.ts = patch.blockOrder?.ts ?? 0;
  return { project, state };
}

/** Retire les médias embarqués (data:) trop lourds pour un message temps réel. */
export function stripEmbeddedMedia(patch: Patch): { patch: Patch; stripped: boolean } {
  let stripped = false;
  const nodes = patch.nodes?.map(({ node, ts }) => {
    if (node.data.mediaUrl?.startsWith("data:")) {
      stripped = true;
      return { node: { ...node, data: { ...node.data, mediaUrl: undefined, mediaType: undefined } }, ts };
    }
    return { node, ts };
  });
  return { patch: nodes ? { ...patch, nodes } : patch, stripped };
}

export function patchSize(patch: Patch): number {
  return JSON.stringify(patch).length;
}

// ---------------------------------------------------------------------------
// Assainissement : tout message réseau est traité comme non fiable.
// ---------------------------------------------------------------------------

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isTs = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

const isId = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 100;

const str = (v: unknown, max = MAX_STRING): string => (typeof v === "string" ? v.slice(0, max) : "");

function safeMediaUrl(url: unknown): string | undefined {
  if (typeof url !== "string" || url.length === 0) return undefined;
  if (/^https?:\/\//i.test(url) || /^data:(image|video)\//i.test(url)) return url;
  return undefined;
}

function sanitizeNode(raw: unknown): SceneNode | null {
  if (!isObject(raw) || !isId(raw.id)) return null;
  const pos = raw.position;
  if (!isObject(pos) || !isTs(pos.x) || !isTs(pos.y)) return null;
  const data = raw.data;
  if (!isObject(data) || typeof data.label !== "string" || data.label.length > MAX_STRING) return null;
  if (!["Start", "Enigme", "Branche", "Fin"].includes(data.kind as string)) return null;
  const media = safeMediaUrl(data.mediaUrl);
  const cleaned = {
    ...data,
    mediaUrl: media,
    mediaType: media ? data.mediaType : undefined,
    items: Array.isArray(data.items) ? data.items : [],
  };
  return {
    id: raw.id,
    type: typeof raw.type === "string" ? raw.type : "scene",
    position: { x: pos.x, y: pos.y },
    data: cleaned,
  } as SceneNode;
}

function sanitizeEdges(raw: unknown): Edge[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_NODES * 4) return null;
  const out: Edge[] = [];
  for (const e of raw) {
    if (!isObject(e) || typeof e.id !== "string" || typeof e.source !== "string" || typeof e.target !== "string") {
      return null;
    }
    out.push(e as unknown as Edge);
  }
  return out;
}

const BLOCK_TYPES = ["h1", "h2", "paragraph", "bullet", "todo", "callout", "divider"];

function sanitizeBlock(raw: unknown): NotionBlock | null {
  if (!isObject(raw) || !isId(raw.id) || !BLOCK_TYPES.includes(raw.type as string)) return null;
  const block: NotionBlock = {
    id: raw.id,
    type: raw.type as NotionBlock["type"],
    content: str(raw.content),
  };
  if (typeof raw.checked === "boolean") block.checked = raw.checked;
  return block;
}

const ENTITY_KINDS = ["character", "place", "item"];

function sanitizeEntity(raw: unknown): StoryEntity | null {
  if (!isObject(raw) || !isId(raw.id) || !ENTITY_KINDS.includes(raw.kind as string)) return null;

  const fields: Record<string, string> = {};
  if (isObject(raw.fields)) {
    for (const [k, v] of Object.entries(raw.fields).slice(0, 20)) {
      if (/^[a-z]{1,30}$/.test(k)) fields[k] = str(v, 5000);
    }
  }

  const links: StoryEntity["links"] = [];
  if (Array.isArray(raw.links)) {
    for (const l of raw.links.slice(0, 50)) {
      if (isObject(l) && isId(l.targetId)) links.push({ targetId: l.targetId, label: str(l.label, 200) });
    }
  }

  const sceneIds = Array.isArray(raw.sceneIds) ? raw.sceneIds.filter(isId).slice(0, 200) : [];

  return {
    id: raw.id,
    kind: raw.kind as StoryEntity["kind"],
    name: str(raw.name, 200),
    role: str(raw.role, 100),
    summary: str(raw.summary, 5000),
    fields,
    links,
    sceneIds,
  };
}

function sanitizeRemoved(raw: unknown, max: number): { id: string; ts: number }[] | null {
  if (!Array.isArray(raw) || raw.length > max) return null;
  const out: { id: string; ts: number }[] = [];
  for (const entry of raw) {
    if (!isObject(entry) || !isId(entry.id) || !isTs(entry.ts)) return null;
    out.push({ id: entry.id, ts: entry.ts });
  }
  return out;
}

export function sanitizePatch(raw: unknown): Patch | null {
  if (!isObject(raw)) return null;
  const patch: Patch = {};

  if (raw.nodes !== undefined) {
    if (!Array.isArray(raw.nodes) || raw.nodes.length > MAX_NODES) return null;
    patch.nodes = [];
    for (const entry of raw.nodes) {
      if (!isObject(entry) || !isTs(entry.ts)) return null;
      const node = sanitizeNode(entry.node);
      if (!node) return null;
      patch.nodes.push({ node, ts: entry.ts });
    }
  }
  if (raw.removed !== undefined) {
    const removed = sanitizeRemoved(raw.removed, MAX_NODES);
    if (!removed) return null;
    patch.removed = removed;
  }

  if (raw.edges !== undefined) {
    if (!isObject(raw.edges) || !isTs(raw.edges.ts)) return null;
    const edges = sanitizeEdges(raw.edges.value);
    if (!edges) return null;
    patch.edges = { value: edges, ts: raw.edges.ts };
  }

  if (raw.title !== undefined) {
    if (!isObject(raw.title) || !isTs(raw.title.ts) || typeof raw.title.value !== "string") return null;
    patch.title = { value: raw.title.value.slice(0, 200), ts: raw.title.ts };
  }

  if (raw.blocks !== undefined) {
    if (!Array.isArray(raw.blocks) || raw.blocks.length > MAX_BLOCKS) return null;
    patch.blocks = [];
    for (const entry of raw.blocks) {
      if (!isObject(entry) || !isTs(entry.ts)) return null;
      const block = sanitizeBlock(entry.block);
      if (!block) return null;
      patch.blocks.push({ block, ts: entry.ts });
    }
  }
  if (raw.blocksRemoved !== undefined) {
    const removed = sanitizeRemoved(raw.blocksRemoved, MAX_BLOCKS);
    if (!removed) return null;
    patch.blocksRemoved = removed;
  }
  if (raw.blockOrder !== undefined) {
    if (!isObject(raw.blockOrder) || !isTs(raw.blockOrder.ts) || !Array.isArray(raw.blockOrder.value)) return null;
    if (raw.blockOrder.value.length > MAX_BLOCKS || !raw.blockOrder.value.every(isId)) return null;
    patch.blockOrder = { value: raw.blockOrder.value as string[], ts: raw.blockOrder.ts };
  }

  if (raw.entities !== undefined) {
    if (!Array.isArray(raw.entities) || raw.entities.length > MAX_ENTITIES) return null;
    patch.entities = [];
    for (const entry of raw.entities) {
      if (!isObject(entry) || !isTs(entry.ts)) return null;
      const entity = sanitizeEntity(entry.entity);
      if (!entity) return null;
      patch.entities.push({ entity, ts: entry.ts });
    }
  }
  if (raw.entitiesRemoved !== undefined) {
    const removed = sanitizeRemoved(raw.entitiesRemoved, MAX_ENTITIES);
    if (!removed) return null;
    patch.entitiesRemoved = removed;
  }

  if (raw.brief !== undefined) {
    if (!Array.isArray(raw.brief) || raw.brief.length > 20) return null;
    patch.brief = [];
    for (const f of raw.brief) {
      if (!isObject(f) || !isTs(f.ts) || typeof f.key !== "string" || !/^[a-z]{1,20}$/.test(f.key)) return null;
      patch.brief.push({ key: f.key, value: str(f.value, 5000), ts: f.ts });
    }
  }

  return patch;
}

/** Identifiant de salon : 12 caractères, tiré de l’aléa cryptographique. */
export function newRoomId(): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export function parseRoomId(hash: string): string | null {
  const match = /^#?salon=([a-z0-9]{8,32})$/.exec(hash);
  return match ? match[1] : null;
}
