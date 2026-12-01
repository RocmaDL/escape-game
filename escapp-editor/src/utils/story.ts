import { EntityKind, SceneNode, StoryBrief, StoryEntity } from "@/types/escape-game";
import { BRIEF_FIELDS, ENTITY_KINDS } from "@/data/story-schema";

export const newEntityId = () => `e-${Math.random().toString(36).slice(2, 10)}`;

export function newEntity(kind: EntityKind): StoryEntity {
  return {
    id: newEntityId(),
    kind,
    name: "",
    role: ENTITY_KINDS[kind].roles[0],
    summary: "",
    fields: {},
    links: [],
    sceneIds: [],
  };
}

export const entityLabel = (e: StoryEntity) => e.name.trim() || `${ENTITY_KINDS[e.kind].label} sans nom`;

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Texte lisible d’une scène : narration, consigne et titre. */
export function sceneText(node: SceneNode): string {
  return [node.data.label, node.data.story, node.data.puzzle?.prompt].filter(Boolean).join(" ");
}

/** Une fiche est « mentionnée » si son nom (au moins 3 lettres) apparaît comme mot entier. */
export function mentions(text: string, entity: StoryEntity): boolean {
  const name = normalize(entity.name.trim());
  if (name.length < 3) return false;
  const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(name)}([^a-z0-9]|$)`);
  return pattern.test(normalize(text));
}

/** Scènes d’une fiche : celles qu’on a liées à la main et celles où son nom apparaît. */
export function scenesOf(entity: StoryEntity, nodes: SceneNode[]) {
  const linked = new Set(entity.sceneIds);
  return nodes.map((node) => ({
    node,
    linked: linked.has(node.id),
    mentioned: mentions(sceneText(node), entity),
  }));
}

export type StoryIssue = {
  id: string;
  type: "warning" | "tip";
  title: string;
  message: string;
  entityId?: string;
  sceneId?: string;
  /** Correction en un clic : lier la fiche à la scène où elle est citée. */
  fix?: { label: string; entityId: string; sceneId: string };
};

/** Cohérence entre la trame, les fiches et les scènes. */
export function analyzeStory(entities: StoryEntity[], brief: StoryBrief, nodes: SceneNode[]): StoryIssue[] {
  const issues: StoryIssue[] = [];
  const sceneIds = new Set(nodes.map((n) => n.id));
  const entityIds = new Set(entities.map((e) => e.id));

  if (!brief.pitch?.trim()) {
    issues.push({
      id: "brief-pitch",
      type: "warning",
      title: "L’accroche est vide",
      message: "Sans accroche, impossible de présenter le jeu aux joueurs. Deux phrases suffisent.",
    });
  }
  const emptyBrief = BRIEF_FIELDS.filter((f) => f.key !== "pitch" && !brief[f.key]?.trim());
  if (emptyBrief.length >= 3) {
    issues.push({
      id: "brief-empty",
      type: "tip",
      title: `${emptyBrief.length} points de la trame restent à écrire`,
      message: `À compléter : ${emptyBrief.map((f) => f.label.toLowerCase()).join(", ")}.`,
    });
  }

  const seenNames = new Map<string, StoryEntity>();
  for (const entity of entities) {
    const label = entityLabel(entity);

    if (!entity.name.trim()) {
      issues.push({
        id: `noname-${entity.id}`,
        type: "warning",
        title: "Une fiche n’a pas de nom",
        message: "Donnez un nom à cette fiche pour pouvoir la retrouver et la relier.",
        entityId: entity.id,
      });
      continue;
    }

    const key = normalize(entity.name.trim());
    const twin = seenNames.get(key);
    if (twin) {
      issues.push({
        id: `dup-${entity.id}`,
        type: "warning",
        title: `Deux fiches s’appellent « ${entity.name.trim()} »`,
        message: "Deux fiches au même nom risquent d’être confondues dans les scènes.",
        entityId: entity.id,
      });
    } else {
      seenNames.set(key, entity);
    }

    const scenes = scenesOf(entity, nodes);
    const used = scenes.some((s) => s.linked || s.mentioned);

    for (const s of scenes) {
      if (s.mentioned && !s.linked) {
        issues.push({
          id: `unlinked-${entity.id}-${s.node.id}`,
          type: "tip",
          title: `« ${label} » est citée mais pas liée`,
          message: `Le nom apparaît dans « ${s.node.data.label} ». Liez la fiche pour que la présence soit suivie.`,
          entityId: entity.id,
          sceneId: s.node.id,
          fix: { label: "Lier à cette scène", entityId: entity.id, sceneId: s.node.id },
        });
      }
    }

    if (!used && entity.kind !== "place") {
      issues.push({
        id: `unused-${entity.id}`,
        type: "warning",
        title: `« ${label} » n’apparaît dans aucune scène`,
        message:
          entity.kind === "item"
            ? "Un objet que les joueurs ne trouvent jamais est un indice perdu."
            : "Un personnage jamais présent n’aura aucun effet sur le jeu.",
        entityId: entity.id,
      });
    }

    if (entity.sceneIds.some((id) => !sceneIds.has(id))) {
      issues.push({
        id: `ghost-${entity.id}`,
        type: "tip",
        title: `« ${label} » pointe vers une scène supprimée`,
        message: "Ouvrez la fiche et retirez les scènes qui n’existent plus.",
        entityId: entity.id,
      });
    }

    if (entity.links.some((l) => !entityIds.has(l.targetId))) {
      issues.push({
        id: `deadlink-${entity.id}`,
        type: "tip",
        title: `« ${label} » a un lien vers une fiche supprimée`,
        message: "Ouvrez la fiche et supprimez ce lien devenu vide.",
        entityId: entity.id,
      });
    }

    if (entity.kind === "item" && !entity.fields.use?.trim()) {
      issues.push({
        id: `nouse-${entity.id}`,
        type: "tip",
        title: `À quoi sert « ${label} » ?`,
        message: "Précisez l’énigme qu’il débloque ou l’information qu’il donne, sinon c’est une fausse piste involontaire.",
        entityId: entity.id,
      });
    }
  }

  const hasIncoming = new Set(entities.flatMap((e) => e.links.map((l) => l.targetId)));
  if (entities.length > 2) {
    for (const entity of entities) {
      if (entity.name.trim() && entity.links.length === 0 && !hasIncoming.has(entity.id)) {
        issues.push({
          id: `isolated-${entity.id}`,
          type: "tip",
          title: `« ${entityLabel(entity)} » n’est reliée à aucune fiche`,
          message: "Qui la connaît ? Que détient-elle ? Un lien rend l’histoire plus dense.",
          entityId: entity.id,
        });
      }
    }
  }

  for (const node of nodes) {
    if (!node.data.story?.trim()) {
      issues.push({
        id: `nostory-${node.id}`,
        type: "tip",
        title: `« ${node.data.label} » n’a pas de narration`,
        message: "Les joueurs verront un texte générique. Une ou deux phrases d’ambiance suffisent.",
        sceneId: node.id,
      });
    }
  }

  // Les avertissements d’abord
  return issues.sort((a, b) => (a.type === b.type ? 0 : a.type === "warning" ? -1 : 1));
}

/**
 * Contexte compact de l’histoire pour l’IA : trame, fiches (résumé et liens)
 * et titres de scènes. Volontairement borné pour limiter la taille et le coût.
 */
export function buildStoryContext(
  title: string,
  brief: StoryBrief,
  entities: StoryEntity[],
  nodes: SceneNode[]
): string {
  const lines: string[] = [`Titre du jeu : ${title || "sans titre"}`];

  for (const f of BRIEF_FIELDS) {
    const v = brief[f.key]?.trim();
    if (v) lines.push(`${f.label} : ${v}`);
  }

  const byId = new Map(entities.map((e) => [e.id, e]));
  for (const e of entities.slice(0, 30)) {
    if (!e.name.trim()) continue;
    const links = e.links
      .map((l) => {
        const target = byId.get(l.targetId);
        return target?.name.trim() ? `${l.label || "lié à"} ${target.name.trim()}` : null;
      })
      .filter(Boolean)
      .join(" ; ");
    lines.push(
      `${ENTITY_KINDS[e.kind].label} « ${e.name.trim()} » (${e.role})${e.summary.trim() ? ` : ${e.summary.trim()}` : ""}${
        links ? ` — liens : ${links}` : ""
      }`
    );
  }

  nodes.slice(0, 30).forEach((n, i) => {
    const story = n.data.story?.trim();
    lines.push(`Scène ${i + 1} « ${n.data.label} »${story ? ` : ${story.slice(0, 200)}` : ""}`);
  });

  return lines.join("\n").slice(0, 6000);
}
