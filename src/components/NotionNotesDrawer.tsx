import { NotionBlock } from "@/types/escape-game";
import {
  X,
  Trash2,
  CheckSquare,
  Square,
  Heading1,
  Heading2,
  AlignLeft,
  Lightbulb,
  Minus,
} from "lucide-react";

type NotionNotesDrawerProps = {
  isOpen: boolean;
  onClose: () => void;
  blocks: NotionBlock[];
  onUpdateBlocks: (blocks: NotionBlock[]) => void;
  gameTitle: string;
};

export const DEFAULT_NOTION_BLOCKS: NotionBlock[] = [
  {
    id: "b-1",
    type: "h1",
    content: "Synopsis & Ambiance de l'Escape Game",
  },
  {
    id: "b-2",
    type: "paragraph",
    content:
      "Les joueurs sont plongés dans une atmosphère feutrée. La musique de fond est lente et mystérieuse. Lumière tamisée conseillée.",
  },
  {
    id: "b-3",
    type: "callout",
    content:
      "💡 Règle du Maître du Jeu : Ne donnez le 2e indice que si l'équipe stagne depuis plus de 7 minutes.",
  },
  {
    id: "b-4",
    type: "h2",
    content: "Matériel physique à préparer (Checklist)",
  },
  {
    id: "b-5",
    type: "todo",
    content: "Imprimer la lettre déchirée en 4 morceaux et la placer sous le tapis",
    checked: true,
  },
  {
    id: "b-6",
    type: "todo",
    content: "Régler le cadenas à 3 chiffres sur la combinaison 4-2-5",
    checked: false,
  },
  {
    id: "b-7",
    type: "todo",
    content: "Cacher la clé dorée finale dans le faux livre",
    checked: false,
  },
  {
    id: "b-8",
    type: "divider",
    content: "",
  },
  {
    id: "b-9",
    type: "h2",
    content: "Idées d'énigmes et pistes narratives à tester",
  },
  {
    id: "b-10",
    type: "paragraph",
    content:
      "- Ajouter une loupe avec filtre rouge pour révéler un message caché sur le journal.\n- Prévoir un son de tic-tac de montre lors des 10 dernières minutes.",
  },
];

export function NotionNotesDrawer({
  isOpen,
  onClose,
  blocks,
  onUpdateBlocks,
  gameTitle,
}: NotionNotesDrawerProps) {
  if (!isOpen) return null;

  const currentBlocks = blocks && blocks.length > 0 ? blocks : DEFAULT_NOTION_BLOCKS;

  const handleContentChange = (id: string, content: string) => {
    onUpdateBlocks(
      currentBlocks.map((b) => (b.id === id ? { ...b, content } : b))
    );
  };

  const handleToggleTodo = (id: string) => {
    onUpdateBlocks(
      currentBlocks.map((b) => (b.id === id ? { ...b, checked: !b.checked } : b))
    );
  };

  const handleDeleteBlock = (id: string) => {
    onUpdateBlocks(currentBlocks.filter((b) => b.id !== id));
  };

  const handleAddBlock = (type: NotionBlock["type"]) => {
    const newBlock: NotionBlock = {
      id: `block-${Date.now()}`,
      type,
      content:
        type === "h1"
          ? "Nouveau titre principal"
          : type === "h2"
          ? "Nouvelle sous-section"
          : type === "todo"
          ? "Nouvelle tâche à cocher..."
          : type === "callout"
          ? "💡 Note importante..."
          : "",
      checked: false,
    };
    onUpdateBlocks([...currentBlocks, newBlock]);
  };

  return (
    <aside className="fixed inset-y-4 right-4 z-40 w-[480px] max-w-[calc(100vw-2rem)] flex flex-col bg-white/95 backdrop-blur-md rounded-3xl border border-stone-200/80 shadow-2xl overflow-hidden transition-all duration-300">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-stone-50/70">
        <div className="flex items-center gap-2">
          <span className="text-lg">📓</span>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-700">
              Carnet de Conception (Style Notion)
            </h2>
            <span className="text-[10px] text-stone-400 truncate max-w-[200px] block">
              {gameTitle || "Scénario & Notes"}
            </span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors"
        >
          <X size={17} />
        </button>
      </div>

      {/* Notion Body */}
      <div className="flex-1 overflow-y-auto px-8 py-6 space-y-4 font-sans text-stone-800">
        {/* Cover / Icon Header */}
        <div className="pb-4 border-b border-stone-100">
          <div className="text-3xl mb-2 select-none">🗝️</div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            {gameTitle || "Grimoire du Scénario"}
          </h1>
          <p className="text-xs text-stone-400 mt-1">
            Écrivez librement le lore, vos brouillons et votre checklist de salle.
          </p>
        </div>

        {/* Blocks rendering */}
        <div className="space-y-3">
          {currentBlocks.map((block) => (
            <div
              key={block.id}
              className="group relative flex items-start gap-2 py-0.5 rounded-lg hover:bg-stone-50/70 transition-colors"
            >
              {/* Type specific render */}
              {block.type === "h1" && (
                <input
                  type="text"
                  value={block.content}
                  onChange={(e) => handleContentChange(block.id, e.target.value)}
                  className="w-full text-lg font-bold text-stone-900 bg-transparent outline-none border-b border-transparent focus:border-stone-300 pb-0.5"
                  placeholder="Titre 1..."
                />
              )}

              {block.type === "h2" && (
                <input
                  type="text"
                  value={block.content}
                  onChange={(e) => handleContentChange(block.id, e.target.value)}
                  className="w-full text-sm font-semibold text-stone-800 bg-transparent outline-none border-b border-transparent focus:border-stone-300 pb-0.5"
                  placeholder="Titre 2..."
                />
              )}

              {block.type === "paragraph" && (
                <textarea
                  rows={2}
                  value={block.content}
                  onChange={(e) => handleContentChange(block.id, e.target.value)}
                  className="w-full text-xs text-stone-700 leading-relaxed bg-transparent outline-none resize-none"
                  placeholder="Écrivez une idée, une réplique..."
                />
              )}

              {block.type === "todo" && (
                <div className="flex items-start gap-2 w-full">
                  <button
                    onClick={() => handleToggleTodo(block.id)}
                    className="mt-0.5 text-stone-400 hover:text-amber-600 transition-colors"
                  >
                    {block.checked ? (
                      <CheckSquare size={15} className="text-emerald-600 fill-emerald-50" />
                    ) : (
                      <Square size={15} />
                    )}
                  </button>
                  <input
                    type="text"
                    value={block.content}
                    onChange={(e) => handleContentChange(block.id, e.target.value)}
                    className={`w-full text-xs bg-transparent outline-none ${
                      block.checked ? "line-through text-stone-400" : "text-stone-800"
                    }`}
                    placeholder="Élément à préparer..."
                  />
                </div>
              )}

              {block.type === "callout" && (
                <div className="w-full p-3 bg-amber-50/80 border border-amber-200/60 rounded-xl">
                  <textarea
                    rows={2}
                    value={block.content}
                    onChange={(e) => handleContentChange(block.id, e.target.value)}
                    className="w-full text-xs text-amber-900 bg-transparent outline-none resize-none leading-normal font-medium"
                    placeholder="Conseil ou indice..."
                  />
                </div>
              )}

              {block.type === "divider" && (
                <hr className="w-full border-t border-stone-200 my-2" />
              )}

              {/* Action delete button on hover */}
              <button
                onClick={() => handleDeleteBlock(block.id)}
                className="opacity-0 group-hover:opacity-100 p-1 text-stone-300 hover:text-rose-500 rounded transition-all mt-0.5"
                title="Supprimer ce bloc"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>

        {/* Add Block Menu */}
        <div className="pt-4 border-t border-stone-100">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => handleAddBlock("paragraph")}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-[11px] font-medium text-stone-700 transition-colors"
            >
              <AlignLeft size={12} /> Texte
            </button>
            <button
              onClick={() => handleAddBlock("todo")}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-[11px] font-medium text-stone-700 transition-colors"
            >
              <CheckSquare size={12} /> Checklist
            </button>
            <button
              onClick={() => handleAddBlock("h1")}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-[11px] font-medium text-stone-700 transition-colors"
            >
              <Heading1 size={12} /> Titre 1
            </button>
            <button
              onClick={() => handleAddBlock("h2")}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-[11px] font-medium text-stone-700 transition-colors"
            >
              <Heading2 size={12} /> Titre 2
            </button>
            <button
              onClick={() => handleAddBlock("callout")}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-[11px] font-medium text-amber-800 transition-colors"
            >
              <Lightbulb size={12} /> Boîte Astuce
            </button>
            <button
              onClick={() => handleAddBlock("divider")}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-[11px] font-medium text-stone-700 transition-colors"
            >
              <Minus size={12} /> Ligne
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
