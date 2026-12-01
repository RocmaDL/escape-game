import { KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, BookOpen, Compass, Lightbulb, MapPin, PenLine, Plus, Share2, User, X, Package, Undo2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { EntityKind, NotionBlock, SceneNode, StoryBrief, StoryEntity } from "@/types/escape-game";
import { BRIEF_FIELDS, BriefKey, ENTITY_KINDS, KIND_ORDER } from "@/data/story-schema";
import { analyzeStory, buildStoryContext, entityLabel, newEntity, scenesOf } from "@/utils/story";
import { WritingField } from "@/components/WritingField";
import { NotesEditor } from "@/components/NotesEditor";
import { EntitySheet } from "@/components/EntitySheet";
import { RelationMap } from "@/components/RelationMap";
import { EntityGraph } from "@/components/EntityGraph";

type Tab = "story" | "sheets" | "notes" | "links";

type WritingStudioProps = {
  isOpen: boolean;
  onClose: () => void;
  gameTitle: string;
  brief: StoryBrief;
  onBriefChange: (key: BriefKey, value: string) => void;
  entities: StoryEntity[];
  onEntitiesChange: (entities: StoryEntity[]) => void;
  nodes: SceneNode[];
  notesBlocks: NotionBlock[];
  onNotesChange: (blocks: NotionBlock[]) => void;
  onSelectScene: (id: string) => void;
};

const KIND_ICON: Record<EntityKind, LucideIcon> = { character: User, place: MapPin, item: Package };

export function WritingStudio({
  isOpen,
  onClose,
  gameTitle,
  brief,
  onBriefChange,
  entities,
  onEntitiesChange,
  nodes,
  notesBlocks,
  onNotesChange,
  onSelectScene,
}: WritingStudioProps) {
  const [tab, setTab] = useState<Tab>("story");
  const [kind, setKind] = useState<EntityKind>("character");
  const [openId, setOpenId] = useState<string | null>(null);
  const [graphOpen, setGraphOpen] = useState(false);
  const [removed, setRemoved] = useState<{
    entity: StoryEntity;
    index: number;
    links: { ownerId: string; link: StoryEntity["links"][number] }[];
  } | null>(null);
  const removedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ story: null, sheets: null, notes: null, links: null });

  useEffect(() => {
    return () => {
      if (removedTimer.current) clearTimeout(removedTimer.current);
    };
  }, []);

  const getContext = useCallback(
    () => buildStoryContext(gameTitle, brief, entities, nodes),
    [gameTitle, brief, entities, nodes]
  );
  const issues = useMemo(() => analyzeStory(entities, brief, nodes), [entities, brief, nodes]);

  if (!isOpen) return null;

  const filled = BRIEF_FIELDS.filter((f) => brief[f.key]?.trim()).length;
  const open = entities.find((e) => e.id === openId) ?? null;

  const updateEntity = (id: string, patch: Partial<StoryEntity>) =>
    onEntitiesChange(entities.map((e) => (e.id === id ? { ...e, ...patch } : e)));

  const createEntity = (k: EntityKind) => {
    const entity = newEntity(k);
    onEntitiesChange([...entities, entity]);
    setKind(k);
    setOpenId(entity.id);
  };

  const deleteEntity = (id: string) => {
    const index = entities.findIndex((e) => e.id === id);
    if (index < 0) return;
    const entity = entities[index];
    const links = entities.flatMap((e) =>
      e.links.filter((l) => l.targetId === id).map((link) => ({ ownerId: e.id, link }))
    );
    onEntitiesChange(
      entities
        .filter((e) => e.id !== id)
        .map((e) => ({ ...e, links: e.links.filter((l) => l.targetId !== id) }))
    );
    setOpenId(null);
    setRemoved({ entity, index, links });
    if (removedTimer.current) clearTimeout(removedTimer.current);
    removedTimer.current = setTimeout(() => setRemoved(null), 10000);
  };

  const undoDelete = () => {
    if (!removed) return;
    const restored = [...entities];
    restored.splice(Math.min(removed.index, restored.length), 0, removed.entity);
    onEntitiesChange(
      restored.map((e) => {
        const back = removed.links.filter((l) => l.ownerId === e.id).map((l) => l.link);
        return back.length ? { ...e, links: [...e.links, ...back] } : e;
      })
    );
    setRemoved(null);
  };

  const goToEntity = (id: string) => {
    const target = entities.find((e) => e.id === id);
    if (!target) return;
    setKind(target.kind);
    setOpenId(id);
    setTab("sheets");
  };

  const tabs: { id: Tab; label: string; icon: LucideIcon; badge?: number }[] = [
    { id: "story", label: "Histoire", icon: Compass },
    { id: "sheets", label: "Fiches", icon: User, badge: entities.length },
    { id: "notes", label: "Carnet", icon: BookOpen },
    { id: "links", label: "Liens", icon: Share2, badge: issues.length },
  ];

  const handleTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const order = tabs.map((t) => t.id);
    const at = order.indexOf(tab);
    let next: number | null = null;
    if (e.key === "ArrowRight") next = (at + 1) % order.length;
    else if (e.key === "ArrowLeft") next = (at - 1 + order.length) % order.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = order.length - 1;
    if (next === null) return;
    e.preventDefault();
    setTab(order[next]);
    tabRefs.current[order[next]]?.focus();
  };

  const listForKind = entities.filter((e) => e.kind === kind);
  const kindMeta = ENTITY_KINDS[kind];

  return (
    <aside
      role="dialog"
      aria-label="Atelier d’écriture"
      className="drawer-in fixed inset-y-4 right-4 z-40 flex w-[520px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-6 py-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <PenLine size={18} className="shrink-0 text-amber-700" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-stone-900">Atelier d’écriture</h2>
            <p className="max-w-[300px] truncate text-xs text-stone-600">{gameTitle || "Histoire du jeu"}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer l’atelier d’écriture"
          className="inline-flex size-9 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-200/70 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-amber-600"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div role="tablist" aria-label="Sections de l’atelier" className="flex gap-1 border-b border-stone-200 px-4 pt-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[t.id] = el;
              }}
              type="button"
              role="tab"
              id={`studio-tab-${t.id}`}
              aria-selected={active}
              aria-controls={`studio-panel-${t.id}`}
              tabIndex={active ? 0 : -1}
              onClick={() => setTab(t.id)}
              onKeyDown={handleTabKey}
              className={`-mb-px inline-flex items-center gap-1.5 rounded-t-lg border-b-2 px-3 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-amber-600 ${
                active ? "border-amber-700 text-stone-900" : "border-transparent text-stone-600 hover:text-stone-900"
              }`}
            >
              <Icon size={15} aria-hidden="true" />
              {t.label}
              {t.badge ? (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-xs font-bold ${
                    t.id === "links" ? "bg-amber-200 text-amber-950" : "bg-stone-200 text-stone-800"
                  }`}
                >
                  <span className="sr-only">{t.id === "links" ? "points à vérifier : " : "fiches : "}</span>
                  {t.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`studio-panel-${tab}`}
        aria-labelledby={`studio-tab-${tab}`}
        tabIndex={0}
        className="flex-1 overflow-y-auto px-6 py-5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-600"
      >
        {/* ------------------------------------------------------------ Histoire */}
        {tab === "story" && (
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between text-sm">
                <p className="font-semibold text-stone-800">La trame de votre jeu</p>
                <p className="text-stone-600">
                  {filled} sur {BRIEF_FIELDS.length} points écrits
                </p>
              </div>
              <div
                role="progressbar"
                aria-label="Avancement de la trame"
                aria-valuemin={0}
                aria-valuemax={BRIEF_FIELDS.length}
                aria-valuenow={filled}
                className="mt-2 h-2 overflow-hidden rounded-full bg-stone-200"
              >
                <div className="h-full rounded-full bg-amber-600 transition-[width]" style={{ width: `${(filled / BRIEF_FIELDS.length) * 100}%` }} />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                Répondez aux questions dans l’ordre, ou laissez l’IA proposer un premier jet que vous retouchez. Ce que vous
                écrivez ici sert de contexte à toutes les suggestions.
              </p>
            </div>

            {BRIEF_FIELDS.map((f) => (
              <WritingField
                key={f.key}
                label={f.label}
                question={f.question}
                placeholder={f.placeholder}
                minRows={f.rows}
                value={brief[f.key] ?? ""}
                onChange={(v) => onBriefChange(f.key, v)}
                kind="brief"
                task={`${f.label} de l’histoire`}
                getContext={getContext}
              />
            ))}
          </div>
        )}

        {/* -------------------------------------------------------------- Fiches */}
        {tab === "sheets" && !open && entities.length > 1 && (
          <button
            type="button"
            onClick={() => setGraphOpen(true)}
            className="mb-3 inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-50"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            Voir le graphe des fiches
          </button>
        )}
        {graphOpen && (
          <EntityGraph
            entities={entities}
            onClose={() => setGraphOpen(false)}
            onOpen={(id) => {
              setGraphOpen(false);
              goToEntity(id);
            }}
          />
        )}
        {tab === "sheets" &&
          (open ? (
            <EntitySheet
              entity={open}
              entities={entities}
              nodes={nodes}
              onChange={(patch) => updateEntity(open.id, patch)}
              onDelete={() => deleteEntity(open.id)}
              onBack={() => setOpenId(null)}
              onOpenEntity={goToEntity}
              onOpenScene={onSelectScene}
              getContext={getContext}
            />
          ) : (
            <div className="space-y-4">
              <div role="group" aria-label="Type de fiche" className="grid grid-cols-3 gap-1.5 rounded-2xl bg-stone-100 p-1">
                {KIND_ORDER.map((k) => {
                  const Icon = KIND_ICON[k];
                  const active = kind === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setKind(k)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-amber-600 ${
                        active ? "bg-white text-stone-900 shadow-sm" : "text-stone-700 hover:bg-white/60"
                      }`}
                    >
                      <Icon size={15} aria-hidden="true" />
                      {ENTITY_KINDS[k].plural}
                      <span className="text-xs font-bold text-stone-600">{entities.filter((e) => e.kind === k).length}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => createEntity(kind)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-stone-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
              >
                <Plus size={15} aria-hidden="true" /> Nouveau · {kindMeta.label.toLowerCase()}
              </button>

              {listForKind.length === 0 ? (
                <p className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-4 text-sm leading-relaxed text-stone-600">
                  {kindMeta.emptyHint}
                </p>
              ) : (
                <ul className="space-y-2">
                  {listForKind.map((e) => {
                    const sceneCount = scenesOf(e, nodes).filter((s) => s.linked || s.mentioned).length;
                    return (
                      <li key={e.id}>
                        <button
                          type="button"
                          onClick={() => setOpenId(e.id)}
                          className="w-full rounded-2xl border border-stone-200 bg-white p-3.5 text-left hover:border-amber-400 hover:bg-amber-50/40 focus-visible:outline-2 focus-visible:outline-amber-600"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-bold text-stone-900">{entityLabel(e)}</span>
                            <span className="shrink-0 rounded-full bg-stone-100 px-2 py-0.5 text-xs font-semibold text-stone-700">
                              {e.role}
                            </span>
                          </div>
                          {e.summary && <p className="mt-1 line-clamp-2 text-sm text-stone-700">{e.summary}</p>}
                          <p className="mt-2 text-xs text-stone-600">
                            {sceneCount} scène{sceneCount > 1 ? "s" : ""} · {e.links.length} lien{e.links.length > 1 ? "s" : ""}
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ))}

        {/* -------------------------------------------------------------- Carnet */}
        {tab === "notes" && <NotesEditor blocks={notesBlocks} onChange={onNotesChange} />}

        {/* --------------------------------------------------------------- Liens */}
        {tab === "links" && (
          <div className="space-y-8">
            <section aria-labelledby="coherence-title" className="space-y-3">
              <h3 id="coherence-title" className="flex items-center gap-2 text-sm font-bold text-stone-900">
                <Lightbulb size={16} className="text-amber-700" aria-hidden="true" /> Cohérence de l’histoire
              </h3>
              {issues.length === 0 ? (
                <p className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-950">
                  Aucune incohérence détectée : trame, fiches et scènes se répondent.
                </p>
              ) : (
                <ul className="space-y-2">
                  {issues.map((issue) => (
                    <li
                      key={issue.id}
                      className={`rounded-xl border p-3 text-sm ${
                        issue.type === "warning" ? "border-amber-300 bg-amber-50" : "border-stone-200 bg-stone-50"
                      }`}
                    >
                      <p className="flex items-start gap-2 font-semibold text-stone-900">
                        {issue.type === "warning" && (
                          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-700" aria-label="À corriger" />
                        )}
                        {issue.title}
                      </p>
                      <p className="mt-1 leading-relaxed text-stone-700">{issue.message}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {issue.fix && (
                          <button
                            type="button"
                            onClick={() => {
                              const target = entities.find((e) => e.id === issue.fix!.entityId);
                              if (target && !target.sceneIds.includes(issue.fix!.sceneId)) {
                                updateEntity(target.id, { sceneIds: [...target.sceneIds, issue.fix!.sceneId] });
                              }
                            }}
                            className="rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
                          >
                            {issue.fix.label}
                          </button>
                        )}
                        {issue.entityId && (
                          <button
                            type="button"
                            onClick={() => goToEntity(issue.entityId!)}
                            className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-amber-600"
                          >
                            Ouvrir la fiche
                          </button>
                        )}
                        {issue.sceneId && (
                          <button
                            type="button"
                            onClick={() => onSelectScene(issue.sceneId!)}
                            className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-amber-600"
                          >
                            Ouvrir la scène
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="map-title" className="space-y-3">
              <h3 id="map-title" className="text-sm font-bold text-stone-900">
                Carte des relations
              </h3>
              <RelationMap entities={entities} onOpen={goToEntity} />
              <ul className="space-y-1 text-sm text-stone-700">
                {entities.flatMap((e) =>
                  e.links.map((l, i) => {
                    const target = entities.find((t) => t.id === l.targetId);
                    if (!target || !e.name.trim()) return null;
                    return (
                      <li key={`${e.id}-${i}`}>
                        <span className="font-semibold text-stone-900">{entityLabel(e)}</span> {l.label || "est lié à"}{" "}
                        <span className="font-semibold text-stone-900">{entityLabel(target)}</span>
                      </li>
                    );
                  })
                )}
              </ul>
            </section>

            <section aria-labelledby="presence-title" className="space-y-3">
              <h3 id="presence-title" className="text-sm font-bold text-stone-900">
                Qui apparaît dans quelle scène
              </h3>
              {nodes.length === 0 ? (
                <p className="text-sm text-stone-600">Aucune scène pour le moment.</p>
              ) : (
                <ul className="space-y-2">
                  {nodes.map((node) => {
                    const present = entities
                      .filter((e) => e.name.trim())
                      .map((e) => ({ e, s: scenesOf(e, [node])[0] }))
                      .filter(({ s }) => s.linked || s.mentioned);
                    return (
                      <li key={node.id} className="rounded-xl border border-stone-200 p-3">
                        <button
                          type="button"
                          onClick={() => onSelectScene(node.id)}
                          className="text-sm font-semibold text-stone-900 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-amber-600"
                        >
                          {node.data.label}
                        </button>
                        {present.length === 0 ? (
                          <p className="mt-1 text-sm text-stone-600">Personne ni aucun lieu rattaché.</p>
                        ) : (
                          <ul className="mt-2 flex flex-wrap gap-1.5">
                            {present.map(({ e, s }) => {
                              const Icon = KIND_ICON[e.kind];
                              return (
                                <li key={e.id}>
                                  <button
                                    type="button"
                                    onClick={() => goToEntity(e.id)}
                                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-amber-600 ${
                                      s.linked
                                        ? "border-amber-700 bg-amber-100 text-amber-950"
                                        : "border-dashed border-amber-600 bg-white text-stone-800"
                                    }`}
                                  >
                                    <Icon size={12} aria-hidden="true" />
                                    {entityLabel(e)}
                                    {!s.linked && <span className="font-normal"> · citée</span>}
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>

      <div role="status" aria-live="polite">
        {removed && (
          <div className="flex items-center justify-between gap-3 border-t border-stone-200 bg-stone-900 px-6 py-2.5 text-sm text-stone-50">
            <span className="truncate">Fiche « {entityLabel(removed.entity)} » supprimée.</span>
            <button
              type="button"
              onClick={undoDelete}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-semibold text-amber-300 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <Undo2 size={14} aria-hidden="true" /> Annuler
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
