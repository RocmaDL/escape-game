import { KeyboardEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AlignLeft,
  CheckSquare,
  GripVertical,
  Heading1,
  Heading2,
  Lightbulb,
  List,
  Minus,
  Plus,
  Square,
  Trash2,
  Undo2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { NotionBlock, NotionBlockType } from "@/types/escape-game";
import { DEFAULT_NOTION_BLOCKS } from "@/data/default-notes";
import { AutoTextarea } from "@/components/AutoTextarea";

type NotesEditorProps = {
  blocks: NotionBlock[];
  onChange: (blocks: NotionBlock[]) => void;
};

const TYPE_META: Record<NotionBlockType, { label: string; hint: string; icon: LucideIcon; placeholder: string }> = {
  paragraph: { label: "Texte", hint: "Un paragraphe", icon: AlignLeft, placeholder: "Écrivez, ou tapez / pour choisir un type de bloc" },
  h1: { label: "Titre 1", hint: "# puis espace", icon: Heading1, placeholder: "Titre" },
  h2: { label: "Titre 2", hint: "## puis espace", icon: Heading2, placeholder: "Sous-titre" },
  bullet: { label: "Liste à puces", hint: "- puis espace", icon: List, placeholder: "Élément de liste" },
  todo: { label: "Checklist", hint: "[] puis espace", icon: CheckSquare, placeholder: "À préparer" },
  callout: { label: "Encadré", hint: "> puis espace", icon: Lightbulb, placeholder: "Conseil ou règle du maître du jeu" },
  divider: { label: "Séparateur", hint: "Ligne horizontale", icon: Minus, placeholder: "" },
};

const TYPE_ORDER: NotionBlockType[] = ["paragraph", "h1", "h2", "bullet", "todo", "callout", "divider"];

// Raccourcis de saisie façon Markdown, appliqués quand le paragraphe ne contient que le préfixe.
const SHORTCUTS: Record<string, NotionBlockType> = {
  "# ": "h1",
  "## ": "h2",
  "- ": "bullet",
  "* ": "bullet",
  "[] ": "todo",
  "> ": "callout",
};

const newId = () => `b-${Math.random().toString(36).slice(2, 10)}`;

type Menu = { id: string; mode: "convert" | "insert" } | null;
type Caret = number | "start" | "end";

export function NotesEditor({ blocks, onChange }: NotesEditorProps) {
  const [menu, setMenu] = useState<Menu>(null);
  const [deleted, setDeleted] = useState<{ block: NotionBlock; index: number } | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [drop, setDrop] = useState<{ id: string; after: boolean } | null>(null);

  const elements = useRef(new Map<string, HTMLElement>());
  const pendingFocus = useRef<{ id: string; caret: Caret } | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const register = useCallback((id: string) => (el: HTMLElement | null) => {
    if (el) elements.current.set(id, el);
    else elements.current.delete(id);
  }, []);

  const focusBlock = useCallback((id: string, caret: Caret) => {
    const el = elements.current.get(id);
    if (!el) return;
    el.focus();
    if (el instanceof HTMLTextAreaElement) {
      const pos = caret === "start" ? 0 : caret === "end" ? el.value.length : Math.min(caret, el.value.length);
      el.setSelectionRange(pos, pos);
    }
  }, []);

  // Le focus demandé est appliqué après le rendu qui crée ou modifie le bloc
  useLayoutEffect(() => {
    const request = pendingFocus.current;
    if (!request) return;
    pendingFocus.current = null;
    focusBlock(request.id, request.caret);
  }, [blocks, focusBlock]);

  // À l’ouverture d’un menu, le focus va sur son premier choix
  useEffect(() => {
    if (menu) menuRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
  }, [menu]);

  useEffect(() => {
    return () => {
      if (undoTimer.current) clearTimeout(undoTimer.current);
    };
  }, []);

  const update = (id: string, patch: Partial<NotionBlock>) =>
    onChange(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));

  const insertAt = (index: number, block: NotionBlock, caret: Caret = "start") => {
    const next = [...blocks];
    next.splice(index, 0, block);
    pendingFocus.current = { id: block.id, caret };
    onChange(next);
  };

  const convert = (id: string, type: NotionBlockType) => {
    const current = blocks.find((b) => b.id === id);
    if (!current) return;
    pendingFocus.current = { id, caret: "end" };
    update(id, {
      type,
      content: type === "divider" ? "" : current.content,
      checked: type === "todo" ? Boolean(current.checked) : undefined,
    });
  };

  const removeBlock = (id: string, withUndo: boolean, focusPrevious = true) => {
    const index = blocks.findIndex((b) => b.id === id);
    if (index < 0) return;
    const removed = blocks[index];
    const target = blocks[index - 1] ?? blocks[index + 1];
    if (target && focusPrevious) pendingFocus.current = { id: target.id, caret: "end" };
    onChange(blocks.filter((b) => b.id !== id));
    if (withUndo && (removed.content.trim() || removed.type === "divider")) {
      setDeleted({ block: removed, index });
      if (undoTimer.current) clearTimeout(undoTimer.current);
      undoTimer.current = setTimeout(() => setDeleted(null), 8000);
    }
  };

  const undoDelete = () => {
    if (!deleted) return;
    insertAt(Math.min(deleted.index, blocks.length), deleted.block, "end");
    setDeleted(null);
    if (undoTimer.current) clearTimeout(undoTimer.current);
  };

  const move = (id: string, delta: number, caret: Caret = "end") => {
    const index = blocks.findIndex((b) => b.id === id);
    const target = index + delta;
    if (index < 0 || target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    [next[index], next[target]] = [next[target], next[index]];
    pendingFocus.current = { id, caret };
    onChange(next);
  };

  const reorder = (fromId: string, toId: string, after: boolean) => {
    if (fromId === toId) return;
    const moving = blocks.find((b) => b.id === fromId);
    if (!moving) return;
    const rest = blocks.filter((b) => b.id !== fromId);
    const at = rest.findIndex((b) => b.id === toId);
    rest.splice(after ? at + 1 : at, 0, moving);
    onChange(rest);
  };

  const handleText = (block: NotionBlock, value: string) => {
    if (block.type === "paragraph" && SHORTCUTS[value]) {
      pendingFocus.current = { id: block.id, caret: "start" };
      update(block.id, {
        type: SHORTCUTS[value],
        content: "",
        checked: SHORTCUTS[value] === "todo" ? false : undefined,
      });
      return;
    }
    update(block.id, { content: value });
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>, block: NotionBlock, index: number) => {
    const el = e.currentTarget as HTMLTextAreaElement;
    const collapsed = el.selectionStart === el.selectionEnd;
    const atStart = collapsed && el.selectionStart === 0;
    const atEnd = collapsed && el.selectionStart === el.value.length;

    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      move(block.id, e.key === "ArrowUp" ? -1 : 1, el.selectionStart);
      return;
    }

    if (e.key === "/" && block.content === "") {
      e.preventDefault();
      setMenu({ id: block.id, mode: "convert" });
      return;
    }

    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (block.content === "" && block.type !== "paragraph") {
        convert(block.id, "paragraph");
        return;
      }
      const before = el.value.slice(0, el.selectionStart);
      const after = el.value.slice(el.selectionEnd);
      const nextType: NotionBlockType = block.type === "bullet" || block.type === "todo" ? block.type : "paragraph";
      const fresh: NotionBlock = { id: newId(), type: nextType, content: after, checked: nextType === "todo" ? false : undefined };
      const next = [...blocks];
      next[index] = { ...block, content: before };
      next.splice(index + 1, 0, fresh);
      pendingFocus.current = { id: fresh.id, caret: "start" };
      onChange(next);
      return;
    }

    if (e.key === "Backspace" && atStart) {
      if (block.type !== "paragraph") {
        e.preventDefault();
        convert(block.id, "paragraph");
        return;
      }
      const previous = blocks[index - 1];
      if (!previous) return;
      e.preventDefault();
      if (previous.type === "divider") {
        // Un séparateur se supprime d’abord, le texte reste en place
        const next = blocks.filter((b) => b.id !== previous.id);
        pendingFocus.current = { id: block.id, caret: "start" };
        onChange(next);
      } else if (block.content === "") {
        removeBlock(block.id, false);
      } else {
        // Fusion avec le bloc précédent : le curseur reste à la jointure
        const joint = previous.content.length;
        const next = blocks
          .map((b) => (b.id === previous.id ? { ...b, content: previous.content + block.content } : b))
          .filter((b) => b.id !== block.id);
        pendingFocus.current = { id: previous.id, caret: joint };
        onChange(next);
      }
      return;
    }

    if (e.key === "ArrowUp" && atStart && index > 0) {
      e.preventDefault();
      focusBlock(blocks[index - 1].id, "end");
    } else if (e.key === "ArrowDown" && atEnd && index < blocks.length - 1) {
      e.preventDefault();
      focusBlock(blocks[index + 1].id, "start");
    }
  };

  const handleDividerKeyDown = (e: KeyboardEvent<HTMLElement>, block: NotionBlock, index: number) => {
    if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      removeBlock(block.id, true);
    } else if (e.key === "ArrowUp" && index > 0) {
      e.preventDefault();
      focusBlock(blocks[index - 1].id, "end");
    } else if (e.key === "ArrowDown" && index < blocks.length - 1) {
      e.preventDefault();
      focusBlock(blocks[index + 1].id, "start");
    } else if (e.key === "Enter") {
      e.preventDefault();
      insertAt(index + 1, { id: newId(), type: "paragraph", content: "" });
    }
  };

  const chooseFromMenu = (type: NotionBlockType) => {
    if (!menu) return;
    const current = menu;
    setMenu(null);
    if (current.mode === "convert") {
      convert(current.id, type);
      return;
    }
    const index = current.id === "__end" ? blocks.length : blocks.findIndex((b) => b.id === current.id) + 1;
    insertAt(index, { id: newId(), type, content: "", checked: type === "todo" ? false : undefined }, "start");
  };

  const closeMenu = () => {
    const current = menu;
    setMenu(null);
    if (current && current.id !== "__end") focusBlock(current.id, "end");
  };

  const handleMenuKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      items[(at + 1) % items.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      items[(at - 1 + items.length) % items.length]?.focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeMenu();
    }
  };

  const renderMenu = (id: string, mode: "convert" | "insert") => {
    if (!menu || menu.id !== id || menu.mode !== mode) return null;
    return (
      <div
        ref={menuRef}
        role="menu"
        aria-label={mode === "convert" ? "Changer le type du bloc" : "Ajouter un bloc"}
        onKeyDown={handleMenuKeyDown}
        className="absolute left-9 top-full z-20 mt-1 w-60 rounded-2xl border border-stone-200 bg-white p-1.5 shadow-xl"
      >
        {TYPE_ORDER.map((type) => {
          const meta = TYPE_META[type];
          const Icon = meta.icon;
          return (
            <button
              key={type}
              type="button"
              role="menuitem"
              onClick={() => chooseFromMenu(type)}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm text-stone-800 hover:bg-stone-100 focus-visible:bg-stone-100 focus-visible:outline-2 focus-visible:outline-amber-600"
            >
              <Icon size={16} className="shrink-0 text-stone-500" aria-hidden="true" />
              <span className="flex-1 font-medium">{meta.label}</span>
              <span className="text-xs text-stone-500">{meta.hint}</span>
            </button>
          );
        })}
      </div>
    );
  };

  const reveal =
    "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity";
  const iconButton =
    "inline-flex size-7 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-800 focus-visible:outline-2 focus-visible:outline-amber-600";

  if (blocks.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50/60 p-6 text-center">
        <p className="text-sm font-semibold text-stone-800">Le carnet est vide</p>
        <p className="mx-auto mt-1 max-w-xs text-sm text-stone-600">
          Notez le synopsis, vos idées d’énigmes et la liste du matériel à préparer.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => insertAt(0, { id: newId(), type: "paragraph", content: "" })}
            className="rounded-xl bg-stone-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-stone-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
          >
            Commencer à écrire
          </button>
          <button
            type="button"
            onClick={() => onChange(DEFAULT_NOTION_BLOCKS.map((b) => ({ ...b, id: newId() })))}
            className="rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
          >
            Partir d’un plan type
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div role="group" aria-label="Blocs du carnet de conception" className="space-y-0.5">
        {blocks.map((block, index) => {
          const meta = TYPE_META[block.type];
          const isDropBefore = drop?.id === block.id && !drop.after;
          const isDropAfter = drop?.id === block.id && drop.after;

          return (
            <div
              key={block.id}
              data-block-id={block.id}
              onDragOver={(e) => {
                if (!dragId) return;
                e.preventDefault();
                const rect = e.currentTarget.getBoundingClientRect();
                setDrop({ id: block.id, after: e.clientY > rect.top + rect.height / 2 });
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragId && drop) reorder(dragId, drop.id, drop.after);
                setDragId(null);
                setDrop(null);
              }}
              className={`group relative flex items-start gap-1 rounded-lg border-l-2 border-transparent py-0.5 pr-1 focus-within:border-amber-500 focus-within:bg-stone-50/80 hover:bg-stone-50/60 ${
                isDropBefore ? "border-t-2 border-t-amber-500" : ""
              } ${isDropAfter ? "border-b-2 border-b-amber-500" : ""} ${dragId === block.id ? "opacity-40" : ""}`}
            >
              {/* Gouttière : ajouter, déplacer */}
              <div className={`flex shrink-0 items-center pt-0.5 ${reveal}`}>
                <button
                  type="button"
                  aria-label="Ajouter un bloc en dessous"
                  onClick={() => setMenu({ id: block.id, mode: "insert" })}
                  className={iconButton}
                >
                  <Plus size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  draggable
                  aria-label="Déplacer le bloc (glisser, ou flèches haut et bas)"
                  onDragStart={(e) => {
                    setDragId(block.id);
                    const row = e.currentTarget.closest("[data-block-id]");
                    if (row) e.dataTransfer.setDragImage(row, 0, 0);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragEnd={() => {
                    setDragId(null);
                    setDrop(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                      e.preventDefault();
                      move(block.id, e.key === "ArrowUp" ? -1 : 1);
                      requestAnimationFrame(() =>
                        document.querySelector<HTMLButtonElement>(`[data-block-id="${block.id}"] [draggable]`)?.focus()
                      );
                    }
                  }}
                  className={`${iconButton} cursor-grab active:cursor-grabbing`}
                >
                  <GripVertical size={15} aria-hidden="true" />
                </button>
              </div>

              {/* Contenu du bloc */}
              <div className="min-w-0 flex-1">
                {block.type === "divider" && (
                  <div
                    ref={register(block.id)}
                    role="separator"
                    tabIndex={0}
                    aria-label="Séparateur. Retour arrière pour le supprimer."
                    onKeyDown={(e) => handleDividerKeyDown(e, block, index)}
                    className="rounded py-3 focus-visible:outline-2 focus-visible:outline-amber-600"
                  >
                    <hr className="border-t border-stone-300" />
                  </div>
                )}

                {block.type === "h1" && (
                  <AutoTextarea
                    elementRef={register(block.id)}
                    aria-label="Titre 1"
                    value={block.content}
                    placeholder={meta.placeholder}
                    onChange={(e) => handleText(block, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, block, index)}
                    className="mt-3 w-full bg-transparent text-xl font-bold leading-snug text-stone-900 outline-none placeholder:text-stone-500"
                  />
                )}

                {block.type === "h2" && (
                  <AutoTextarea
                    elementRef={register(block.id)}
                    aria-label="Titre 2"
                    value={block.content}
                    placeholder={meta.placeholder}
                    onChange={(e) => handleText(block, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, block, index)}
                    className="mt-2 w-full bg-transparent text-base font-semibold leading-snug text-stone-800 outline-none placeholder:text-stone-500"
                  />
                )}

                {block.type === "paragraph" && (
                  <AutoTextarea
                    elementRef={register(block.id)}
                    aria-label="Paragraphe"
                    value={block.content}
                    placeholder={meta.placeholder}
                    onChange={(e) => handleText(block, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, block, index)}
                    className="w-full bg-transparent text-sm leading-relaxed text-stone-800 outline-none placeholder:text-stone-500"
                  />
                )}

                {block.type === "bullet" && (
                  <div className="flex items-start gap-2">
                    <span aria-hidden="true" className="select-none pt-[1px] text-sm leading-relaxed text-stone-500">
                      •
                    </span>
                    <AutoTextarea
                      elementRef={register(block.id)}
                      aria-label="Élément de liste"
                      value={block.content}
                      placeholder={meta.placeholder}
                      onChange={(e) => handleText(block, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, block, index)}
                      className="w-full bg-transparent text-sm leading-relaxed text-stone-800 outline-none placeholder:text-stone-500"
                    />
                  </div>
                )}

                {block.type === "todo" && (
                  <div className="flex items-start gap-2">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={Boolean(block.checked)}
                      aria-label={block.checked ? "Marquer comme à faire" : "Marquer comme fait"}
                      onClick={() => update(block.id, { checked: !block.checked })}
                      className="mt-px inline-flex size-6 shrink-0 items-center justify-center rounded-md text-stone-500 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-amber-600"
                    >
                      {block.checked ? (
                        <CheckSquare size={17} className="text-emerald-700" aria-hidden="true" />
                      ) : (
                        <Square size={17} aria-hidden="true" />
                      )}
                    </button>
                    <AutoTextarea
                      elementRef={register(block.id)}
                      aria-label="Tâche"
                      value={block.content}
                      placeholder={meta.placeholder}
                      onChange={(e) => handleText(block, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, block, index)}
                      className={`w-full bg-transparent pt-[3px] text-sm leading-relaxed outline-none placeholder:text-stone-500 ${
                        block.checked ? "text-stone-500 line-through" : "text-stone-800"
                      }`}
                    />
                  </div>
                )}

                {block.type === "callout" && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3">
                    <Lightbulb size={16} className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
                    <AutoTextarea
                      elementRef={register(block.id)}
                      aria-label="Encadré"
                      value={block.content}
                      placeholder={meta.placeholder}
                      onChange={(e) => handleText(block, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, block, index)}
                      className="w-full bg-transparent text-sm font-medium leading-relaxed text-amber-950 outline-none placeholder:text-amber-800/70"
                    />
                  </div>
                )}
              </div>

              <button
                type="button"
                aria-label="Supprimer le bloc"
                onClick={() => removeBlock(block.id, true)}
                className={`${iconButton} mt-0.5 hover:!bg-rose-50 hover:!text-rose-700 ${reveal}`}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>

              {renderMenu(block.id, "convert")}
              {renderMenu(block.id, "insert")}
            </div>
          );
        })}
      </div>

      <div className="relative mt-3">
        <button
          type="button"
          onClick={() => setMenu({ id: "__end", mode: "insert" })}
          className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
        >
          <Plus size={15} aria-hidden="true" /> Ajouter un bloc
        </button>
        {renderMenu("__end", "insert")}
      </div>

      <div role="status" aria-live="polite" className="sticky bottom-0 mt-3 flex min-h-9 items-center">
        {deleted && (
          <div className="flex w-full items-center justify-between gap-3 rounded-xl bg-stone-900 px-3.5 py-2 text-sm text-stone-50 shadow-lg">
            <span>Bloc supprimé.</span>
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
      <p className="mt-1 text-xs text-stone-600">
        Entrée crée un bloc, Maj+Entrée saute une ligne, / change le type, Alt+↑ ou ↓ déplace le bloc.
      </p>
    </div>
  );
}

