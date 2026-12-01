import { useState, useRef } from "react";
import { SceneData, SceneNode, ScenePuzzle, PuzzleType, StoryEntity } from "@/types/escape-game";
import { SCENE_PROMPTS } from "@/data/story-schema";
import { entityLabel, mentions, sceneText } from "@/utils/story";
import { WritingField } from "@/components/WritingField";
import {
  X,
  Clock,
  KeyRound,
  Lightbulb,
  Trash2,
  Copy,
  Lock,
  Image as ImageIcon,
  Upload,
  Link as LinkIcon,
} from "lucide-react";

type InspectorDrawerProps = {
  node: SceneNode | null;
  onUpdate: (id: string, updatedData: Partial<SceneData>) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onClose: () => void;
  entities: StoryEntity[];
  getStoryContext: () => string;
  onToggleEntityScene: (entityId: string, sceneId: string) => void;
  onOpenWriting: () => void;
};

const KIND_COLORS: Record<SceneData["kind"], string> = {
  Start: "#eab308",
  Enigme: "#3b82f6",
  Branche: "#a855f7",
  Fin: "#10b981",
};

export function InspectorDrawer({
  node,
  onUpdate,
  onDelete,
  onDuplicate,
  onClose,
  entities,
  getStoryContext,
  onToggleEntityScene,
  onOpenWriting,
}: InspectorDrawerProps) {
  const [activeMediaTab, setActiveMediaTab] = useState<"url" | "file">("url");
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!node) return null;

  const data = node.data;
  const puzzle = data.puzzle || {
    id: `puzzle-${node.id}`,
    title: "",
    prompt: "",
    answer: "",
    type: "code",
    hints: ["", ""],
    explanation: "",
    puzzlePieces: ["Fragment 1", "Fragment 2", "Fragment 3", "Fragment 4"],
    switchCount: 4,
    switchTarget: "1011",
  };

  const handleTitleChange = (val: string) => {
    onUpdate(node.id, { label: val });
  };

  const handleKindChange = (kind: SceneData["kind"]) => {
    onUpdate(node.id, { kind, color: KIND_COLORS[kind] });
  };

  const handleStoryChange = (story: string) => {
    onUpdate(node.id, { story });
  };

  const handleDurationChange = (minutes: number) => {
    onUpdate(node.id, { durationMinutes: Math.max(1, minutes || 5) });
  };

  const handlePuzzleUpdate = (updatedPuzzle: Partial<ScenePuzzle>) => {
    onUpdate(node.id, {
      puzzle: {
        ...puzzle,
        ...updatedPuzzle,
      },
    });
  };

  const handlePuzzleTypeChange = (type: PuzzleType) => {
    const updates: Partial<ScenePuzzle> = { type };
    if (type === "puzzle_pieces" && (!puzzle.puzzlePieces || puzzle.puzzlePieces.length === 0)) {
      updates.puzzlePieces = ["Nord", "Sud", "Est", "Ouest"];
    }
    if (type === "switches" && !puzzle.switchTarget) {
      updates.switchTarget = "1010";
      updates.switchCount = 4;
    }
    handlePuzzleUpdate(updates);
  };

  const handleHintChange = (index: number, val: string) => {
    const hints = [...(puzzle.hints || ["", ""])];
    hints[index] = val;
    handlePuzzleUpdate({ hints });
  };

  const handlePiecesChange = (val: string) => {
    const pieces = val.split("\n").filter((p) => p.trim().length > 0);
    handlePuzzleUpdate({ puzzlePieces: pieces });
  };

  // Upload d'image ou vidéo locale
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isVideo = file.type.startsWith("video/");
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      onUpdate(node.id, {
        mediaUrl: result,
        mediaType: isVideo ? "video" : "image",
      });
    };
    reader.readAsDataURL(file);
  };

  return (
    <aside className="fixed inset-y-4 right-4 z-40 w-[420px] max-w-[calc(100vw-2rem)] flex flex-col bg-white/95 backdrop-blur-md rounded-3xl border border-stone-200/80 shadow-2xl overflow-hidden transition-all duration-300">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-stone-50/70">
        <div className="flex items-center gap-2">
          <span
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: data.color }}
          />
          <span className="text-xs font-semibold tracking-wider uppercase text-stone-500">
            Fiche de scène
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onDuplicate(node.id)}
            className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors"
            title="Dupliquer la scène"
          >
            <Copy size={16} />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors"
            title="Fermer"
          >
            <X size={17} />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm text-stone-700">
        {/* Titre */}
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5">
            Nom de la scène
          </label>
          <input
            type="text"
            value={data.label}
            onChange={(e) => handleTitleChange(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white font-medium text-stone-800 focus:outline-none focus:ring-2 focus:ring-amber-600/30 focus:border-amber-600"
            placeholder="Ex : La bibliothèque secrète..."
          />
        </div>

        {/* Type & Durée */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5">
              Rôle dans le jeu
            </label>
            <select
              value={data.kind}
              onChange={(e) => handleKindChange(e.target.value as SceneData["kind"])}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-stone-800 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-amber-600/30"
            >
              <option value="Start">Introduction (Start)</option>
              <option value="Enigme">Énigme classique</option>
              <option value="Branche">Choix / Branche</option>
              <option value="Fin">Sortie / Victoire (Fin)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5">
              Durée estimée
            </label>
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 bg-white">
              <Clock size={14} className="text-stone-400" />
              <input
                type="number"
                min="1"
                max="60"
                value={data.durationMinutes || 10}
                onChange={(e) => handleDurationChange(parseInt(e.target.value, 10))}
                className="w-12 text-stone-800 text-xs font-medium outline-none bg-transparent"
              />
              <span className="text-stone-400 text-xs">minutes</span>
            </div>
          </div>
        </div>

        {/* Média de la scène (Image ou Vidéo) */}
        <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/70 space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-stone-700">
              <ImageIcon size={14} className="text-amber-600" />
              Illustration / Média de la scène
            </span>
            {data.mediaUrl && (
              <button
                onClick={() => onUpdate(node.id, { mediaUrl: undefined, mediaType: undefined })}
                className="text-[10px] text-rose-500 hover:text-rose-700 font-medium"
              >
                Retirer le média
              </button>
            )}
          </div>

          {data.mediaUrl ? (
            <div className="rounded-xl overflow-hidden border border-stone-200 aspect-video bg-stone-900 relative">
              {data.mediaType === "video" ? (
                <video src={data.mediaUrl} controls className="w-full h-full object-cover" />
              ) : (
                <img src={data.mediaUrl} alt="Aperçu" className="w-full h-full object-cover" />
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex gap-2 text-xs">
                <button
                  onClick={() => setActiveMediaTab("url")}
                  className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-medium transition-colors ${
                    activeMediaTab === "url"
                      ? "bg-white shadow-xs text-stone-800 border border-stone-200"
                      : "text-stone-500 hover:text-stone-800"
                  }`}
                >
                  <LinkIcon size={11} className="inline mr-1" /> Lien Web (URL)
                </button>
                <button
                  onClick={() => setActiveMediaTab("file")}
                  className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-medium transition-colors ${
                    activeMediaTab === "file"
                      ? "bg-white shadow-xs text-stone-800 border border-stone-200"
                      : "text-stone-500 hover:text-stone-800"
                  }`}
                >
                  <Upload size={11} className="inline mr-1" /> Fichier local
                </button>
              </div>

              {activeMediaTab === "url" ? (
                <input
                  type="text"
                  placeholder="https://images.unsplash.com/... ou vidéo MP4"
                  onChange={(e) => {
                    const url = e.target.value.trim();
                    if (url) {
                      const isVid = url.endsWith(".mp4") || url.includes("youtube") || url.includes("vimeo");
                      onUpdate(node.id, { mediaUrl: url, mediaType: isVid ? "video" : "image" });
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs text-stone-800 outline-none focus:ring-2 focus:ring-amber-600/30"
                />
              ) : (
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-3 px-3 rounded-xl border border-dashed border-stone-300 hover:border-amber-500 bg-white hover:bg-amber-50/30 text-stone-600 text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Upload size={14} /> Choisir une image ou vidéo depuis l'ordinateur
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Narration / Immersion (ce que les joueurs voient) */}
        <div className="space-y-3">
          <WritingField
            label="Histoire et immersion"
            question="Ce que voient et entendent les joueurs en arrivant dans cette scène."
            placeholder="Décrivez l’ambiance, les bruits, le décor…"
            minRows={3}
            value={data.story || ""}
            onChange={handleStoryChange}
            kind="scene"
            task={`Narration de la scène « ${data.label} »`}
            getContext={() =>
              `${getStoryContext()}\nScène à écrire : « ${data.label} » (${data.kind})${
                puzzle.prompt ? `\nÉnigme de la scène (à ne pas résoudre dans le texte) : ${puzzle.prompt}` : ""
              }`
            }
          />

          <details className="group rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2">
            <summary className="cursor-pointer text-xs font-semibold text-stone-700 focus-visible:outline-2 focus-visible:outline-amber-600">
              Questions pour trouver quoi écrire
            </summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-stone-700">
              {SCENE_PROMPTS.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </details>

          {/* Fiches présentes dans cette scène */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-stone-700">Fiches présentes dans cette scène</p>
              <button
                type="button"
                onClick={onOpenWriting}
                className="text-xs font-semibold text-amber-800 underline underline-offset-2 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-amber-600"
              >
                Ouvrir l’atelier
              </button>
            </div>
            {entities.filter((e) => e.name.trim()).length === 0 ? (
              <p className="mt-1 text-xs text-stone-600">
                Aucune fiche pour le moment. Créez vos personnages, lieux et objets dans l’atelier d’écriture.
              </p>
            ) : (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {entities
                  .filter((e) => e.name.trim())
                  .map((e) => {
                    const linked = e.sceneIds.includes(node.id);
                    const cited = mentions(sceneText(node), e);
                    return (
                      <li key={e.id}>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={linked}
                          onClick={() => onToggleEntityScene(e.id, node.id)}
                          className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
                            linked
                              ? "border-amber-700 bg-amber-100 text-amber-950"
                              : cited
                              ? "border-dashed border-amber-600 bg-white text-stone-800 hover:bg-amber-50"
                              : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
                          }`}
                        >
                          {linked ? "✓ " : ""}
                          {entityLabel(e)}
                          {cited && !linked ? " · citée" : ""}
                        </button>
                      </li>
                    );
                  })}
              </ul>
            )}
          </div>
        </div>

        {/* Section Énigme & Mécanismes interactifs */}
        <div className="pt-3 border-t border-stone-100 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Lock size={15} className="text-amber-700" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-700">
                Mécanisme de l'énigme
              </h4>
            </div>
          </div>

          {/* Type d'interaction d'énigme */}
          <div>
            <label className="block text-xs font-medium text-stone-500 mb-1">
              Type de défi pour les joueurs
            </label>
            <select
              value={puzzle.type || "code"}
              onChange={(e) => handlePuzzleTypeChange(e.target.value as PuzzleType)}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-800 focus:outline-none focus:ring-2 focus:ring-amber-600/30"
            >
              <option value="code">🔑 Mot de passe ou Code secret (texte/chiffre)</option>
              <option value="padlock">🔢 Cadenas à roulettes rotatives (3 ou 4 chiffres)</option>
              <option value="puzzle_pieces">🧩 Pièces & Fragments à réassembler</option>
              <option value="switches">⚡ Interrupteurs / Leviers logiques</option>
            </select>
          </div>

          {/* Intitulé de l'énigme */}
          <div>
            <label className="block text-xs font-medium text-stone-500 mb-1">
              Consigne de l'énigme (ce que cherchent les joueurs)
            </label>
            <textarea
              rows={2}
              value={puzzle.prompt || ""}
              onChange={(e) => handlePuzzleUpdate({ prompt: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-amber-600/30"
              placeholder="Ex: Reconstituez les morceaux de la lettre déchirée..."
            />
          </div>

          {/* Configuration spécifique selon le type */}
          {puzzle.type === "puzzle_pieces" && (
            <div className="p-3.5 rounded-2xl bg-purple-50/70 border border-purple-200/70 space-y-2">
              <label className="block text-xs font-semibold text-purple-900">
                🧩 Pièces à réassembler (1 fragment par ligne dans le bon ordre)
              </label>
              <textarea
                rows={4}
                value={(puzzle.puzzlePieces || []).join("\n")}
                onChange={(e) => handlePiecesChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-purple-200 bg-white text-xs font-mono text-purple-900 focus:outline-none focus:ring-2 focus:ring-purple-600"
                placeholder="Fragment 1&#10;Fragment 2&#10;Fragment 3&#10;Fragment 4"
              />
              <p className="text-[11px] text-purple-700/80 leading-normal">
                En mode joueur, ces pièces apparaîtront mélangées. Les joueurs devront cliquer dans le bon ordre pour reformer le message !
              </p>
            </div>
          )}

          {puzzle.type === "switches" && (
            <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200/70 space-y-2">
              <label className="block text-xs font-semibold text-blue-900">
                ⚡ Combinaison des leviers attendue (1 = Haut, 0 = Bas)
              </label>
              <input
                type="text"
                value={puzzle.switchTarget || "1011"}
                onChange={(e) => handlePuzzleUpdate({ switchTarget: e.target.value.replace(/[^01]/g, "").slice(0, 4) })}
                className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-white text-sm font-mono tracking-widest font-bold text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                placeholder="Ex: 1010"
              />
              <p className="text-[11px] text-blue-700/80 leading-normal">
                Exemple : "1010" correspond à Levier 1 Haut, Levier 2 Bas, Levier 3 Haut, Levier 4 Bas.
              </p>
            </div>
          )}

          {(puzzle.type === "code" || puzzle.type === "padlock" || !puzzle.type) && (
            <div className="bg-amber-50/60 p-3.5 rounded-2xl border border-amber-200/60 space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                <KeyRound size={13} className="text-amber-700" />
                {puzzle.type === "padlock" ? "Combinaison du cadenas (chiffres)" : "Code secret / Mot de passe"}
              </label>
              <input
                type="text"
                value={puzzle.answer || ""}
                onChange={(e) => handlePuzzleUpdate({ answer: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white font-mono text-sm tracking-wider font-bold text-amber-900 focus:outline-none focus:ring-2 focus:ring-amber-600"
                placeholder={puzzle.type === "padlock" ? "Ex: 425 ou 1984" : "Ex: 425 ou LOUPE ou LIBERTE"}
              />
              <p className="text-[11px] text-amber-700/80 leading-normal">
                Ce code déverrouillera automatiquement le passage vers la scène suivante en mode joueur !
              </p>
            </div>
          )}

          {/* Système d'indices progressifs */}
          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-stone-600">
                <Lightbulb size={13} className="text-amber-600" />
                Indices progressifs (anti-blocage)
              </span>
              <span className="text-[10px] text-stone-400">Recommandé</span>
            </div>

            <div>
              <input
                type="text"
                value={puzzle.hints?.[0] || ""}
                onChange={(e) => handleHintChange(0, e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs text-stone-700 focus:outline-none focus:ring-2 focus:ring-amber-600/30"
                placeholder="Indice 1 (léger coup de pouce)"
              />
            </div>

            <div>
              <input
                type="text"
                value={puzzle.hints?.[1] || ""}
                onChange={(e) => handleHintChange(1, e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs text-stone-700 focus:outline-none focus:ring-2 focus:ring-amber-600/30"
                placeholder="Indice 2 (aide précise)"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-6 py-4 border-t border-stone-100 bg-stone-50/70 flex items-center justify-between">
        <button
          onClick={() => onDelete(node.id)}
          className="flex items-center gap-1.5 text-xs text-rose-600 hover:text-rose-700 font-medium hover:bg-rose-50 px-2.5 py-1.5 rounded-lg transition-colors"
        >
          <Trash2 size={14} />
          Supprimer la scène
        </button>

        <button
          onClick={onClose}
          className="px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-medium hover:bg-stone-800 transition-colors shadow-sm"
        >
          Valider
        </button>
      </div>
    </aside>
  );
}
