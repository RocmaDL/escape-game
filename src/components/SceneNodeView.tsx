import { Handle, NodeProps, Position } from "@xyflow/react";
import { SceneNode } from "@/types/escape-game";
import {
  Clock,
  KeyRound,
  Lightbulb,
  Lock,
  Sparkles,
  Flag,
  Play,
  Puzzle,
  Sliders,
  Video as VideoIcon,
} from "lucide-react";

export function SceneNodeView({ data, selected }: NodeProps<SceneNode>) {
  const isStart = data.kind === "Start";
  const isEnd = data.kind === "Fin";
  const puzzle = data.puzzle;
  const puzzleType = puzzle?.type || "code";
  const hasCode = Boolean(puzzle?.answer?.trim() || puzzle?.switchTarget || puzzle?.puzzlePieces?.length);
  const hintsCount = puzzle?.hints?.filter((h) => h?.trim().length > 0).length ?? 0;

  return (
    <div
      className={`relative min-w-[220px] max-w-[270px] rounded-2xl p-4 transition-all duration-150 select-none shadow-sm cursor-pointer border ${
        selected
          ? "ring-2 ring-amber-700/60 shadow-lg scale-[1.02] bg-white border-amber-300"
          : "bg-white/95 hover:bg-white hover:shadow-md border-stone-200 hover:border-stone-300"
      }`}
      style={{
        boxShadow: selected
          ? "0 12px 28px -6px rgba(120, 80, 40, 0.16), 0 8px 12px -6px rgba(120, 80, 40, 0.08)"
          : "0 4px 12px -2px rgba(40, 30, 20, 0.05)",
      }}
    >
      {/* Target handle for incoming connections */}
      {!isStart && (
        <Handle
          type="target"
          position={Position.Left}
          className="!w-4 !h-4 !-left-2 !bg-stone-300 hover:!bg-amber-600 !border-2 !border-white transition-all hover:scale-125 shadow-sm"
        />
      )}

      {/* Media Preview Thumbnail if image or video is attached */}
      {data.mediaUrl && (
        <div className="mb-3 rounded-xl overflow-hidden border border-stone-100 bg-stone-900 aspect-video relative group">
          {data.mediaType === "video" ? (
            <div className="w-full h-full flex items-center justify-center bg-stone-900 text-stone-300">
              <VideoIcon size={24} className="opacity-70" />
            </div>
          ) : (
            <img
              src={data.mediaUrl}
              alt={data.label}
              className="w-full h-full object-cover"
            />
          )}
          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/60 text-[9px] font-mono text-white/90">
            {data.mediaType === "video" ? "Vidéo" : "Image"}
          </span>
        </div>
      )}

      {/* Header with Type Badge and Duration */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium tracking-wide"
          style={{
            backgroundColor: `${data.color}18`,
            color: data.color,
          }}
        >
          {isStart && <Play size={10} className="fill-current" />}
          {isEnd && <Flag size={10} />}
          {!isStart && !isEnd && (
            puzzleType === "puzzle_pieces" ? (
              <Puzzle size={10} />
            ) : puzzleType === "switches" ? (
              <Sliders size={10} />
            ) : hasCode ? (
              <Lock size={10} />
            ) : (
              <Sparkles size={10} />
            )
          )}
          {data.kind}
        </span>

        <span className="inline-flex items-center gap-1 text-[11px] text-stone-500 font-mono">
          <Clock size={11} className="text-stone-400" />
          {data.durationMinutes || 10}m
        </span>
      </div>

      {/* Title */}
      <h3 className="font-semibold text-stone-900 text-sm leading-tight mb-1 truncate">
        {data.label || "Nouvelle scène"}
      </h3>

      {/* Story summary or prompt */}
      <p className="text-stone-500 text-xs line-clamp-2 leading-relaxed mb-3">
        {puzzle?.prompt || data.story || "Cliquez pour configurer l'énigme et l'histoire."}
      </p>

      {/* Footer tags: Code and Hints status */}
      <div className="flex items-center gap-2 pt-2 border-t border-stone-100 text-[11px]">
        {puzzleType === "puzzle_pieces" ? (
          <span className="inline-flex items-center gap-1 text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md font-mono text-[10px]">
            <Puzzle size={11} /> {puzzle?.puzzlePieces?.length || 4} pièces
          </span>
        ) : puzzleType === "switches" ? (
          <span className="inline-flex items-center gap-1 text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md font-mono text-[10px]">
            <Sliders size={11} /> Leviers
          </span>
        ) : hasCode ? (
          <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-mono text-[10px]">
            <KeyRound size={11} />
            {puzzle?.answer}
          </span>
        ) : (
          <span className="text-stone-400 italic text-[11px]">Passage libre</span>
        )}

        {hintsCount > 0 && (
          <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-md text-[10px] ml-auto">
            <Lightbulb size={11} />
            {hintsCount}
          </span>
        )}
      </div>

      {/* Source handle for outgoing connections */}
      {!isEnd && (
        <Handle
          type="source"
          position={Position.Right}
          className="!w-4 !h-4 !-right-2 !bg-stone-300 hover:!bg-amber-600 !border-2 !border-white transition-all hover:scale-125 shadow-sm"
        />
      )}
    </div>
  );
}
