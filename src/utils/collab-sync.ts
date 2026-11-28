// Logique de synchronisation collaborative, pure et sans dépendance réseau.
//
// Principe : chaque scène (nœud) porte un horodatage de dernière modification.
// Quand deux personnes modifient la même scène en même temps, tout le monde
// converge vers la version la plus récente. Les liens, le titre et le carnet
// suivent la même règle, chacun avec son propre horodatage.
//
// Aucun import runtime : ce fichier est testable directement avec Node.
import type { Edge } from "@xyflow/react";
import type { NotionBlock, SceneNode } from "../types/escape-game";

export type Stamped<T> = { value: T; ts: number };

export type SyncProject = {
  title: string;
  nodes: SceneNode[];
  edges: Edge[];
  notesBlocks: NotionBlock[];
};

/** Message de modification : ne contient que ce qui a changé. */
export type Patch = {
  nodes?: { node: SceneNode; ts: number }[];
  removed?: { id: string; ts: number }[];
  edges?: Stamped<Edge[]>;
  title?: Stamped<string>;
  notes?: Stamped<NotionBlock[]>;
};

type Entry = { json: string; ts: number };

/** Mémoire locale de ce que les autres connaissent déjà. */
export type SyncState = {
  nodes: Map<string, Entry>;
  tombstones: Map<string, number>;
  edges: Entry;
  title: Entry;
  notes: Entry;
};

// Limites défensives pour tout ce qui arrive du réseau.
export const MAX_NODES = 500;
export const MAX_PATCH_BYTES = 180_000;
const MAX_STRING = 20_000;

// Champs purement locaux (sélection, mesure, glissement) : jamais synchronisés.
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

export function createState(project: SyncProject, ts = 0): SyncState {
  const nodes = new Map<string, Entry>();
  for (const node of project.nodes) nodes.set(node.id, { json: nodeJson(node), ts });
  return {
    nodes,
    tombstones: new Map(),
    edges: { json: JSON.stringify(cleanEdges(project.edges)), ts },
    title: { json: JSON.stringify(project.title), ts },
    notes: { json: JSON.stringify(project.notesBlocks), ts },
  };
}

/**
 * Compare le projet courant à la mémoire et renvoie ce qui a changé
 * (ou null). Met la mémoire à jour avec l’horodatage `now`.
 */
export function diffLocal(state: SyncState, project: SyncProject, now: number): Patch | null {
  const patch: Patch = {};
  const seen = new Set<string>();

  for (const node of project.nodes) {
    seen.add(node.id);
    const json = nodeJson(node);
    const known = state.nodes.get(node.id);
    if (!known || known.json !== json) {
      state.nodes.set(node.id, { json, ts: now });
      state.tombstones.delete(node.id);
      (patch.nodes ??= []).push({ node: JSON.parse(json) as SceneNode, ts: now });
    }
  }

  for (const id of [...state.nodes.keys()]) {
    if (!seen.has(id)) {
      state.nodes.delete(id);
      state.tombstones.set(id, now);
      (patch.removed ??= []).push({ id, ts: now });
    }
  }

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

  const notesJson = JSON.stringify(project.notesBlocks);
  if (notesJson !== state.notes.json) {
    state.notes = { json: notesJson, ts: now };
    patch.notes = { value: JSON.parse(notesJson) as NotionBlock[], ts: now };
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

  for (const { node, ts } of patch.nodes ?? []) {
    const known = state.nodes.get(node.id);
    const dead = state.tombstones.get(node.id);
    if ((known && known.ts > ts) || (dead !== undefined && dead > ts)) continue;
    state.nodes.set(node.id, { json: nodeJson(node), ts });
    state.tombstones.delete(node.id);
    (accepted.nodes ??= []).push({ node, ts });
  }

  for (const { id, ts } of patch.removed ?? []) {
    const known = state.nodes.get(id);
    if (known && known.ts > ts) continue;
    state.nodes.delete(id);
    state.tombstones.set(id, ts);
    (accepted.removed ??= []).push({ id, ts });
  }

  if (patch.edges && patch.edges.ts >= state.edges.ts) {
    state.edges = { json: JSON.stringify(patch.edges.value), ts: patch.edges.ts };
    accepted.edges = patch.edges;
  }
  if (patch.title && patch.title.ts >= state.title.ts) {
    state.title = { json: JSON.stringify(patch.title.value), ts: patch.title.ts };
    accepted.title = patch.title;
  }
  if (patch.notes && patch.notes.ts >= state.notes.ts) {
    state.notes = { json: JSON.stringify(patch.notes.value), ts: patch.notes.ts };
    accepted.notes = patch.notes;
  }

  return Object.keys(accepted).length > 0 ? accepted : null;
}

/** Applique un patch accepté au projet local. La sélection locale est conservée. */
export function applyPatch(project: SyncProject, patch: Patch): SyncProject {
  let nodes = project.nodes;

  if (patch.removed?.length) {
    const gone = new Set(patch.removed.map((r) => r.id));
    nodes = nodes.filter((n) => !gone.has(n.id));
  }

  if (patch.nodes?.length) {
    const incoming = new Map(patch.nodes.map((n) => [n.node.id, n.node]));
    nodes = nodes.map((local) => {
      const remote = incoming.get(local.id);
      if (!remote) return local;
      incoming.delete(local.id);
      return { ...local, ...cleanNode(remote), selected: local.selected };
    });
    for (const remote of incoming.values()) nodes = [...nodes, cleanNode(remote) as SceneNode];
  }

  return {
    title: patch.title ? patch.title.value : project.title,
    nodes,
    edges: patch.edges ? patch.edges.value : project.edges,
    notesBlocks: patch.notes ? patch.notes.value : project.notesBlocks,
  };
}

/** Photographie complète de l’état, pour un nouvel arrivant. */
export function toFullPatch(state: SyncState, project: SyncProject): Patch {
  return {
    nodes: project.nodes.map((node) => ({
      node: cleanNode(node) as SceneNode,
      ts: state.nodes.get(node.id)?.ts ?? 0,
    })),
    edges: { value: cleanEdges(project.edges), ts: state.edges.ts },
    title: { value: project.title, ts: state.title.ts },
    notes: { value: project.notesBlocks, ts: state.notes.ts },
  };
}

/** Remplace tout : utilisé par un nouvel arrivant qui reçoit l’état du salon. */
export function acceptFull(patch: Patch): { project: SyncProject; state: SyncState } {
  const nodes = (patch.nodes ?? []).map((n) => cleanNode(n.node) as SceneNode);
  const project: SyncProject = {
    title: patch.title?.value ?? "",
    nodes,
    edges: patch.edges?.value ?? [],
    notesBlocks: patch.notes?.value ?? [],
  };
  const state = createState(project, 0);
  for (const { node, ts } of patch.nodes ?? []) state.nodes.set(node.id, { json: nodeJson(node), ts });
  state.edges.ts = patch.edges?.ts ?? 0;
  state.title.ts = patch.title?.ts ?? 0;
  state.notes.ts = patch.notes?.ts ?? 0;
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

function safeMediaUrl(url: unknown): string | undefined {
  if (typeof url !== "string" || url.length === 0) return undefined;
  if (/^https?:\/\//i.test(url) || /^data:(image|video)\//i.test(url)) return url;
  return undefined;
}

function sanitizeNode(raw: unknown): SceneNode | null {
  if (!isObject(raw) || typeof raw.id !== "string" || raw.id.length > 100) return null;
  const pos = raw.position;
  if (!isObject(pos) || !isTs(pos.x) || !isTs(pos.y)) return null;
  const data = raw.data;
  if (!isObject(data) || typeof data.label !== "string" || data.label.length > MAX_STRING) return null;
  if (!["Start", "Enigme", "Branche", "Fin"].includes(data.kind as string)) return null;
  const cleaned = {
    ...data,
    mediaUrl: safeMediaUrl(data.mediaUrl),
    mediaType: safeMediaUrl(data.mediaUrl) ? data.mediaType : undefined,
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
    if (!Array.isArray(raw.removed) || raw.removed.length > MAX_NODES) return null;
    patch.removed = [];
    for (const entry of raw.removed) {
      if (!isObject(entry) || typeof entry.id !== "string" || !isTs(entry.ts)) return null;
      patch.removed.push({ id: entry.id, ts: entry.ts });
    }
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

  if (raw.notes !== undefined) {
    if (!isObject(raw.notes) || !isTs(raw.notes.ts) || !Array.isArray(raw.notes.value)) return null;
    if (raw.notes.value.length > 2000) return null;
    patch.notes = { value: raw.notes.value as NotionBlock[], ts: raw.notes.ts };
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
