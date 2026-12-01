import { ArrowLeft, Link2, Plus, Trash2 } from "lucide-react";
import { SceneNode, StoryEntity } from "@/types/escape-game";
import { ENTITY_KINDS } from "@/data/story-schema";
import { entityLabel, scenesOf } from "@/utils/story";
import { WritingField } from "@/components/WritingField";

type EntitySheetProps = {
  entity: StoryEntity;
  entities: StoryEntity[];
  nodes: SceneNode[];
  onChange: (patch: Partial<StoryEntity>) => void;
  onDelete: () => void;
  onBack: () => void;
  onOpenEntity: (id: string) => void;
  onOpenScene: (id: string) => void;
  getContext: () => string;
};

const LINK_SUGGESTIONS = [
  "connaît",
  "se méfie de",
  "protège",
  "travaille pour",
  "cache",
  "détient",
  "a volé",
  "a écrit",
  "ouvre",
  "mène à",
];

const inputClass =
  "w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-500 focus:border-amber-600 focus:outline-2 focus:outline-amber-600/30";

export function EntitySheet({
  entity,
  entities,
  nodes,
  onChange,
  onDelete,
  onBack,
  onOpenEntity,
  onOpenScene,
  getContext,
}: EntitySheetProps) {
  const kind = ENTITY_KINDS[entity.kind];
  const others = entities.filter((e) => e.id !== entity.id);
  const incoming = entities.filter((e) => e.id !== entity.id && e.links.some((l) => l.targetId === entity.id));
  const scenes = scenesOf(entity, nodes);
  const listId = `links-${entity.id}`;

  const setField = (key: string, value: string) => onChange({ fields: { ...entity.fields, [key]: value } });

  const toggleScene = (sceneId: string) =>
    onChange({
      sceneIds: entity.sceneIds.includes(sceneId)
        ? entity.sceneIds.filter((id) => id !== sceneId)
        : [...entity.sceneIds, sceneId],
    });

  const updateLink = (index: number, patch: Partial<StoryEntity["links"][number]>) =>
    onChange({ links: entity.links.map((l, i) => (i === index ? { ...l, ...patch } : l)) });

  const addLink = () => {
    const taken = new Set(entity.links.map((l) => l.targetId));
    const target = others.find((e) => !taken.has(e.id)) ?? others[0];
    if (target) onChange({ links: [...entity.links, { targetId: target.id, label: "" }] });
  };

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-amber-600"
      >
        <ArrowLeft size={15} aria-hidden="true" /> Toutes les fiches
      </button>

      <div className="grid grid-cols-[1fr_auto] gap-3">
        <div>
          <label htmlFor={`name-${entity.id}`} className="text-sm font-semibold text-stone-800">
            Nom
          </label>
          <input
            id={`name-${entity.id}`}
            type="text"
            value={entity.name}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder={entity.kind === "character" ? "Ex. Mme Dubreuil" : entity.kind === "place" ? "Ex. La cave voûtée" : "Ex. La clé dorée"}
            className={`mt-1.5 ${inputClass}`}
          />
        </div>
        <div>
          <label htmlFor={`role-${entity.id}`} className="text-sm font-semibold text-stone-800">
            Rôle
          </label>
          <select
            id={`role-${entity.id}`}
            value={entity.role}
            onChange={(e) => onChange({ role: e.target.value })}
            className={`mt-1.5 ${inputClass}`}
          >
            {[...new Set([entity.role, ...kind.roles])]
              .filter(Boolean)
              .map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
          </select>
        </div>
      </div>

      <WritingField
        label="En une phrase"
        question={kind.summaryQuestion}
        placeholder={kind.summaryPlaceholder}
        value={entity.summary}
        onChange={(summary) => onChange({ summary })}
        kind="entity"
        task={`Résumé de la fiche ${kind.label.toLowerCase()} « ${entity.name || "sans nom"} »`}
        getContext={getContext}
      />

      {kind.fields.map((f) => (
        <WritingField
          key={f.key}
          label={f.label}
          question={f.question}
          placeholder={f.placeholder}
          minRows={f.rows}
          value={entity.fields[f.key] ?? ""}
          onChange={(v) => setField(f.key, v)}
          kind="entity"
          task={`${f.label} de ${kind.label.toLowerCase()} « ${entity.name || "sans nom"} »`}
          getContext={getContext}
        />
      ))}

      {/* Liens vers d’autres fiches */}
      <section aria-labelledby={`links-title-${entity.id}`} className="space-y-3 border-t border-stone-200 pt-5">
        <div className="flex items-center justify-between gap-2">
          <h3 id={`links-title-${entity.id}`} className="flex items-center gap-1.5 text-sm font-semibold text-stone-800">
            <Link2 size={15} className="text-amber-700" aria-hidden="true" /> Liens avec d’autres fiches
          </h3>
          <button
            type="button"
            onClick={addLink}
            disabled={others.length === 0}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-amber-600 disabled:text-stone-500 disabled:hover:bg-transparent"
          >
            <Plus size={13} aria-hidden="true" /> Ajouter
          </button>
        </div>

        {others.length === 0 && (
          <p className="text-sm text-stone-600">Créez d’autres fiches pour pouvoir les relier à celle-ci.</p>
        )}

        <datalist id={listId}>
          {LINK_SUGGESTIONS.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>

        <ul className="space-y-2">
          {entity.links.map((link, index) => {
            const target = entities.find((e) => e.id === link.targetId);
            return (
              <li key={index} className="rounded-xl border border-stone-200 bg-stone-50/70 p-2.5">
                <div className="flex items-center gap-2 text-sm text-stone-700">
                  <span className="shrink-0 font-medium">{entityLabel(entity)}</span>
                  <label className="sr-only" htmlFor={`link-label-${entity.id}-${index}`}>
                    Nature du lien
                  </label>
                  <input
                    id={`link-label-${entity.id}-${index}`}
                    list={listId}
                    type="text"
                    value={link.label}
                    onChange={(e) => updateLink(index, { label: e.target.value })}
                    placeholder="connaît, cache, a volé…"
                    className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm placeholder:text-stone-500 focus:border-amber-600 focus:outline-2 focus:outline-amber-600/30"
                  />
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <label className="sr-only" htmlFor={`link-target-${entity.id}-${index}`}>
                    Fiche reliée
                  </label>
                  <select
                    id={`link-target-${entity.id}-${index}`}
                    value={target ? link.targetId : ""}
                    onChange={(e) => updateLink(index, { targetId: e.target.value })}
                    className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm focus:border-amber-600 focus:outline-2 focus:outline-amber-600/30"
                  >
                    {!target && <option value="">Fiche supprimée</option>}
                    {others.map((e) => (
                      <option key={e.id} value={e.id}>
                        {ENTITY_KINDS[e.kind].label} · {entityLabel(e)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    aria-label="Supprimer ce lien"
                    onClick={() => onChange({ links: entity.links.filter((_, i) => i !== index) })}
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-stone-600 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-rose-600"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        {incoming.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-stone-700">Reliée par</p>
            <ul className="mt-1 space-y-1">
              {incoming.map((other) => (
                <li key={other.id} className="text-sm text-stone-700">
                  <button
                    type="button"
                    onClick={() => onOpenEntity(other.id)}
                    className="font-medium text-amber-900 underline underline-offset-2 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-amber-600"
                  >
                    {entityLabel(other)}
                  </button>{" "}
                  <span className="text-stone-600">
                    {other.links
                      .filter((l) => l.targetId === entity.id)
                      .map((l) => l.label || "lié à")
                      .join(", ")}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Présence dans les scènes */}
      <section aria-labelledby={`scenes-title-${entity.id}`} className="space-y-2 border-t border-stone-200 pt-5">
        <h3 id={`scenes-title-${entity.id}`} className="text-sm font-semibold text-stone-800">
          Apparaît dans les scènes
        </h3>
        {nodes.length === 0 ? (
          <p className="text-sm text-stone-600">Aucune scène pour le moment.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {scenes.map(({ node, linked, mentioned }) => (
              <li key={node.id} className="flex items-center gap-1">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={linked}
                  onClick={() => toggleScene(node.id)}
                  className={`rounded-full border px-3 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
                    linked
                      ? "border-amber-700 bg-amber-100 text-amber-950"
                      : mentioned
                      ? "border-dashed border-amber-600 bg-white text-stone-800 hover:bg-amber-50"
                      : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
                  }`}
                >
                  {linked ? "✓ " : ""}
                  {node.data.label}
                  {mentioned && !linked ? " · citée" : ""}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenScene(node.id)}
                  aria-label={`Ouvrir la scène ${node.data.label}`}
                  className="rounded-md px-1.5 py-1 text-xs text-stone-600 underline underline-offset-2 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-amber-600"
                >
                  ouvrir
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="border-t border-stone-200 pt-4">
        <button
          type="button"
          onClick={onDelete}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-rose-600"
        >
          <Trash2 size={14} aria-hidden="true" /> Supprimer cette fiche
        </button>
      </div>
    </div>
  );
}
