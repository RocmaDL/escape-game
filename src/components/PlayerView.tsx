import { useState, useEffect, useCallback } from "react";
import { SceneNode } from "@/types/escape-game";
import { Edge } from "@xyflow/react";
import {
  Clock,
  KeyRound,
  Lightbulb,
  Lock,
  Unlock,
  X,
  Trophy,
  ArrowRight,
  RotateCcw,
  Sparkles,
  ChevronUp,
  ChevronDown,
} from "lucide-react";

type PlayerViewProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  nodes: SceneNode[];
  edges: Edge[];
};

export function PlayerView({ isOpen, onClose, title, nodes, edges }: PlayerViewProps) {
  const [currentSceneId, setCurrentSceneId] = useState<string>("");
  const [userInput, setUserInput] = useState("");
  const [errorShake, setErrorShake] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [revealedHints, setRevealedHints] = useState<number>(0);
  const [, setUnlockedScenes] = useState<Set<string>>(new Set());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hintsUsedCount, setHintsUsedCount] = useState(0);

  // États spécifiques aux types d'énigmes
  const [padlockDigits, setPadlockDigits] = useState<number[]>([0, 0, 0]);
  const [placedPieces, setPlacedPieces] = useState<string[]>([]);
  const [shuffledPieces, setShuffledPieces] = useState<string[]>([]);
  const [switchesState, setSwitchesState] = useState<boolean[]>([false, false, false, false]);

  const setupScene = useCallback(
    (sceneId: string, node?: SceneNode) => {
      setCurrentSceneId(sceneId);
      const scene = node || nodes.find((n) => n.id === sceneId);
      if (!scene) return;

      const puzzle = scene.data.puzzle;
      const pType = puzzle?.type || "code";

      setUserInput("");
      setRevealedHints(0);
      setErrorShake(false);

      if (pType === "padlock") {
        const targetLen = puzzle?.answer?.length || 3;
        setPadlockDigits(new Array(Math.min(6, Math.max(3, targetLen))).fill(0));
      } else if (pType === "puzzle_pieces") {
        const pieces = puzzle?.puzzlePieces || ["Fragment 1", "Fragment 2", "Fragment 3"];
        setShuffledPieces([...pieces].sort(() => Math.random() - 0.5));
        setPlacedPieces([]);
      } else if (pType === "switches") {
        const count = puzzle?.switchCount || 4;
        setSwitchesState(new Array(count).fill(false));
      }

      const requiresValidation = Boolean(
        puzzle?.answer?.trim() || puzzle?.switchTarget || puzzle?.puzzlePieces?.length
      );
      setIsUnlocked(!requiresValidation);
    },
    [nodes]
  );

  // Initialisation : trouver le point de départ
  useEffect(() => {
    if (!isOpen) return;

    const startNode = nodes.find((n) => n.data.kind === "Start") || nodes[0];
    if (startNode) {
      const timer = setTimeout(() => {
        setupScene(startNode.id, startNode);
        setUnlockedScenes(new Set([startNode.id]));
        setElapsedSeconds(0);
        setHintsUsedCount(0);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isOpen, nodes, setupScene]);

  // Chronomètre
  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  const currentScene = nodes.find((n) => n.id === currentSceneId);
  const outgoingEdges = edges.filter((e) => e.source === currentSceneId);
  const nextScenes = outgoingEdges
    .map((e) => ({
      edge: e,
      targetNode: nodes.find((n) => n.id === e.target),
    }))
    .filter((item): item is { edge: Edge; targetNode: SceneNode } => Boolean(item.targetNode));

  const isFinalScene = currentScene?.data.kind === "Fin";
  const puzzle = currentScene?.data.puzzle;
  const puzzleType = puzzle?.type || "code";
  const requiresValidation = Boolean(
    puzzle?.answer?.trim() || puzzle?.switchTarget || puzzle?.puzzlePieces?.length
  );

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const cleanString = (str: string) =>
    str
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  const unlockSuccess = () => {
    setIsUnlocked(true);
    setErrorShake(false);
    setUnlockedScenes((prev) => new Set([...prev, currentSceneId]));
  };

  const triggerError = () => {
    setErrorShake(true);
    setTimeout(() => setErrorShake(false), 600);
  };

  // Validation Code Texte
  const handleValidateCode = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!puzzle || !puzzle.answer) return;

    if (cleanString(userInput) === cleanString(puzzle.answer)) {
      unlockSuccess();
    } else {
      triggerError();
    }
  };

  // Validation Cadenas rotatif
  const handleValidatePadlock = () => {
    if (!puzzle || !puzzle.answer) return;
    const enteredCode = padlockDigits.join("");
    if (enteredCode === puzzle.answer.trim()) {
      unlockSuccess();
    } else {
      triggerError();
    }
  };

  // Validation Leviers
  const handleToggleSwitch = (index: number) => {
    const nextSwitches = [...switchesState];
    nextSwitches[index] = !nextSwitches[index];
    setSwitchesState(nextSwitches);

    const binaryString = nextSwitches.map((s) => (s ? "1" : "0")).join("");
    const target = puzzle?.switchTarget || "1011";

    if (binaryString === target) {
      unlockSuccess();
    }
  };

  // Gestion des pièces de puzzle
  const handleSelectPiece = (piece: string) => {
    const newPlaced = [...placedPieces, piece];
    setPlacedPieces(newPlaced);
    setShuffledPieces(shuffledPieces.filter((p) => p !== piece));

    const targetPieces = puzzle?.puzzlePieces || [];
    if (newPlaced.length === targetPieces.length) {
      const isCorrect = newPlaced.every((p, i) => p === targetPieces[i]);
      if (isCorrect) {
        unlockSuccess();
      } else {
        triggerError();
        setTimeout(() => {
          setShuffledPieces([...targetPieces].sort(() => Math.random() - 0.5));
          setPlacedPieces([]);
        }, 1000);
      }
    }
  };

  const handleNextScene = (targetId: string) => {
    setupScene(targetId);
  };

  const handleAskHint = () => {
    setRevealedHints((prev) => prev + 1);
    setHintsUsedCount((prev) => prev + 1);
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-stone-900/95 backdrop-blur-xl text-stone-100 overflow-y-auto animate-in fade-in">
      {/* Top Bar Navigation */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-stone-800 bg-stone-900/80 sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <h1 className="text-sm font-bold tracking-wide text-stone-200">
            {title || "Escape Game interactif"}
          </h1>
          <span className="text-[11px] font-mono text-stone-400 bg-stone-800 px-2 py-0.5 rounded-md">
            Mode Joueur (Genially)
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-stone-800/80 px-3 py-1.5 rounded-xl border border-stone-700/60 font-mono text-xs font-semibold text-amber-400">
            <Clock size={14} />
            <span>{formatTime(elapsedSeconds)}</span>
          </div>

          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs text-stone-300 transition-colors"
          >
            <X size={15} />
            Quitter
          </button>
        </div>
      </header>

      {/* Main Playing Stage */}
      <main className="flex-1 flex items-center justify-center p-6 md:p-12">
        {!currentScene ? (
          <div className="text-center text-stone-400">
            <p>Aucune scène trouvée. Définissez une scène avec le type 'Start' dans l'éditeur.</p>
          </div>
        ) : isFinalScene && isUnlocked ? (
          /* Écran de Victoire */
          <div className="max-w-md w-full bg-stone-800/90 border border-emerald-500/40 p-8 rounded-3xl shadow-2xl text-center space-y-6">
            <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto ring-8 ring-emerald-500/10">
              <Trophy size={32} />
            </div>

            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-emerald-400 block mb-1">
                Félicitations
              </span>
              <h2 className="text-2xl font-bold text-white">Évasion Réussie !</h2>
              <p className="text-stone-300 text-sm mt-3 leading-relaxed">
                {currentScene.data.story ||
                  "Vous avez résolu toutes les énigmes et trouvé la sortie avant la fin du temps imparti !"}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 py-3 border-y border-stone-700/60 text-xs font-mono">
              <div className="p-3 bg-stone-900/60 rounded-xl">
                <span className="text-stone-400 block">Temps final</span>
                <span className="text-lg font-bold text-amber-400">
                  {formatTime(elapsedSeconds)}
                </span>
              </div>
              <div className="p-3 bg-stone-900/60 rounded-xl">
                <span className="text-stone-400 block">Indices utilisés</span>
                <span className="text-lg font-bold text-emerald-400">{hintsUsedCount}</span>
              </div>
            </div>

            <div className="flex gap-3 justify-center">
              <button
                onClick={() => {
                  const startNode = nodes.find((n) => n.data.kind === "Start") || nodes[0];
                  if (startNode) setupScene(startNode.id, startNode);
                  setElapsedSeconds(0);
                  setHintsUsedCount(0);
                }}
                className="px-4 py-2.5 rounded-xl bg-stone-700 hover:bg-stone-600 text-xs font-medium text-stone-200 transition-colors flex items-center gap-1.5"
              >
                <RotateCcw size={14} /> Rejouer
              </button>
              <button
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors"
              >
                Retour à l'éditeur
              </button>
            </div>
          </div>
        ) : (
          /* Scène Active */
          <div className="max-w-2xl w-full bg-stone-800/80 border border-stone-700/80 p-8 rounded-3xl shadow-2xl space-y-6">
            {/* Scene Header */}
            <div className="flex items-center justify-between pb-4 border-b border-stone-700/60">
              <div className="flex items-center gap-2">
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase"
                  style={{
                    backgroundColor: `${currentScene.data.color}25`,
                    color: currentScene.data.color,
                  }}
                >
                  {currentScene.data.kind}
                </span>
                <h2 className="text-lg font-bold text-white">{currentScene.data.label}</h2>
              </div>

              {requiresValidation && (
                <span
                  className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full ${
                    isUnlocked
                      ? "text-emerald-400 bg-emerald-500/10 border border-emerald-500/30"
                      : "text-amber-400 bg-amber-500/10 border border-amber-500/30"
                  }`}
                >
                  {isUnlocked ? <Unlock size={12} /> : <Lock size={12} />}
                  {isUnlocked ? "Débloqué" : "Verrouillé"}
                </span>
              )}
            </div>

            {/* Media (Image or Video) */}
            {currentScene.data.mediaUrl && (
              <div className="rounded-2xl overflow-hidden border border-stone-700 aspect-video bg-stone-900 max-h-72 w-full">
                {currentScene.data.mediaType === "video" ? (
                  <video
                    src={currentScene.data.mediaUrl}
                    controls
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <img
                    src={currentScene.data.mediaUrl}
                    alt={currentScene.data.label}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            )}

            {/* Narration Story */}
            <div className="space-y-2">
              <p className="text-stone-300 text-sm leading-relaxed font-sans">
                {currentScene.data.story ||
                  "Vous pénétrez dans cette pièce. Observez bien chaque détail autour de vous..."}
              </p>
            </div>

            {/* Interactive Puzzle Section */}
            {puzzle && (
              <div className="p-5 rounded-2xl bg-stone-900/80 border border-stone-700/60 space-y-4">
                <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold">
                  <Sparkles size={14} />
                  <span>Défi : {puzzle.title || "Énigme active"}</span>
                </div>

                <p className="text-xs text-stone-200 leading-normal font-medium">
                  {puzzle.prompt || "Résolvez le mécanisme pour débloquer la suite."}
                </p>

                {/* MÉCANISME 1 : Cadenas rotatif (padlock) */}
                {puzzleType === "padlock" && !isUnlocked && (
                  <div
                    className={`p-4 bg-stone-950/70 border border-stone-800 rounded-2xl text-center space-y-4 ${
                      errorShake ? "animate-shake border-rose-500" : ""
                    }`}
                  >
                    <span className="text-[11px] font-mono uppercase tracking-wider text-amber-400">
                      Cadenas à combinaison
                    </span>

                    <div className="flex items-center justify-center gap-3">
                      {padlockDigits.map((digit, i) => (
                        <div key={i} className="flex flex-col items-center">
                          <button
                            onClick={() => {
                              const next = [...padlockDigits];
                              next[i] = (next[i] + 1) % 10;
                              setPadlockDigits(next);
                            }}
                            className="p-1 hover:text-amber-400 transition-colors"
                          >
                            <ChevronUp size={16} />
                          </button>
                          <span className="w-10 h-12 flex items-center justify-center bg-stone-800 border border-stone-700 rounded-xl text-xl font-bold font-mono text-white shadow-inner">
                            {digit}
                          </span>
                          <button
                            onClick={() => {
                              const next = [...padlockDigits];
                              next[i] = (next[i] - 1 + 10) % 10;
                              setPadlockDigits(next);
                            }}
                            className="p-1 hover:text-amber-400 transition-colors"
                          >
                            <ChevronDown size={16} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={handleValidatePadlock}
                      className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
                    >
                      Ouvrir le cadenas
                    </button>
                    {errorShake && (
                      <p className="text-rose-400 text-xs">
                        Combinaison incorrecte. Le cadenas reste bloqué !
                      </p>
                    )}
                  </div>
                )}

                {/* MÉCANISME 2 : Pièces à réassembler (puzzle_pieces) */}
                {puzzleType === "puzzle_pieces" && !isUnlocked && (
                  <div
                    className={`p-4 bg-stone-950/70 border border-stone-800 rounded-2xl space-y-3 ${
                      errorShake ? "animate-shake border-rose-500" : ""
                    }`}
                  >
                    <span className="text-[11px] font-mono uppercase tracking-wider text-purple-400 block">
                      Reconstituez les fragments dans le bon ordre :
                    </span>

                    {/* Zone des fragments assemblés */}
                    <div className="min-h-12 p-2.5 rounded-xl bg-stone-800/60 border border-stone-700 flex flex-wrap gap-2 items-center">
                      {placedPieces.length === 0 ? (
                        <span className="text-stone-500 text-xs italic">
                          Cliquez sur les morceaux ci-dessous pour les assembler ici...
                        </span>
                      ) : (
                        placedPieces.map((piece, i) => (
                          <span
                            key={i}
                            className="px-3 py-1.5 bg-purple-900/60 border border-purple-500/50 rounded-lg text-xs font-medium text-purple-200"
                          >
                            {piece}
                          </span>
                        ))
                      )}
                    </div>

                    {/* Pièces restantes à choisir */}
                    <div className="flex flex-wrap gap-2 pt-2">
                      {shuffledPieces.map((piece, i) => (
                        <button
                          key={i}
                          onClick={() => handleSelectPiece(piece)}
                          className="px-3 py-1.5 bg-stone-800 hover:bg-purple-900/40 border border-stone-600 hover:border-purple-400 rounded-lg text-xs font-medium text-stone-200 transition-colors cursor-pointer"
                        >
                          + {piece}
                        </button>
                      ))}
                    </div>

                    {placedPieces.length > 0 && (
                      <button
                        onClick={() => {
                          const target = puzzle?.puzzlePieces || [];
                          setShuffledPieces([...target].sort(() => Math.random() - 0.5));
                          setPlacedPieces([]);
                        }}
                        className="text-[10px] text-stone-400 hover:text-stone-200 underline block"
                      >
                        Recommencer l'assemblage
                      </button>
                    )}
                    {errorShake && (
                      <p className="text-rose-400 text-xs">
                        Mauvais ordre ! Les pièces se réinitialisent...
                      </p>
                    )}
                  </div>
                )}

                {/* MÉCANISME 3 : Leviers / Interrupteurs (switches) */}
                {puzzleType === "switches" && !isUnlocked && (
                  <div className="p-4 bg-stone-950/70 border border-stone-800 rounded-2xl text-center space-y-4">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-blue-400 block">
                      Activez la bonne séquence d'interrupteurs :
                    </span>

                    <div className="flex items-center justify-center gap-4">
                      {switchesState.map((isOn, i) => (
                        <button
                          key={i}
                          onClick={() => handleToggleSwitch(i)}
                          className={`w-12 h-20 rounded-xl flex flex-col items-center justify-between p-2 border transition-all ${
                            isOn
                              ? "bg-blue-600/30 border-blue-400 shadow-md shadow-blue-500/20"
                              : "bg-stone-800 border-stone-700"
                          }`}
                        >
                          <span
                            className={`w-3 h-3 rounded-full ${
                              isOn ? "bg-blue-400 shadow-sm" : "bg-stone-600"
                            }`}
                          />
                          <span className="text-xs font-mono font-bold text-stone-300">
                            {i + 1}
                          </span>
                          <span className="text-[9px] font-mono text-stone-400">
                            {isOn ? "HAUT" : "BAS"}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* MÉCANISME 4 : Code secret texte ou validation classique */}
                {puzzleType === "code" && requiresValidation && !isUnlocked && (
                  <form onSubmit={handleValidateCode} className="space-y-2">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <KeyRound
                          size={15}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
                        />
                        <input
                          type="text"
                          value={userInput}
                          onChange={(e) => setUserInput(e.target.value)}
                          placeholder="Entrez le code ou mot-clé..."
                          className={`w-full pl-9 pr-3 py-2.5 bg-stone-800 border rounded-xl text-sm font-mono tracking-wider text-white focus:outline-none focus:ring-2 ${
                            errorShake
                              ? "border-rose-500 ring-2 ring-rose-500/40 animate-shake"
                              : "border-stone-700 focus:ring-amber-500"
                          }`}
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-semibold transition-colors"
                      >
                        Valider
                      </button>
                    </div>
                    {errorShake && (
                      <p className="text-rose-400 text-xs">
                        Code ou mot de passe incorrect. Cherchez encore !
                      </p>
                    )}
                  </form>
                )}

                {/* Message de succès quand l'énigme est validée */}
                {isUnlocked && requiresValidation && (
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center gap-2 text-emerald-400 text-xs font-medium">
                    <Unlock size={16} />
                    <span>Mécanisme résolu avec succès ! Le passage est ouvert.</span>
                  </div>
                )}

                {/* Hints System */}
                {puzzle.hints && puzzle.hints.some((h) => h?.trim().length > 0) && (
                  <div className="pt-3 border-t border-stone-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-stone-400">Besoin d'aide ?</span>
                      {revealedHints < (puzzle.hints?.length || 0) && (
                        <button
                          onClick={handleAskHint}
                          className="flex items-center gap-1 text-[11px] text-amber-400 hover:text-amber-300 font-medium"
                        >
                          <Lightbulb size={12} />
                          Demander un indice ({revealedHints}/{puzzle.hints?.length})
                        </button>
                      )}
                    </div>

                    {revealedHints > 0 && (
                      <div className="space-y-1.5">
                        {puzzle.hints.slice(0, revealedHints).map((hint, i) => (
                          <div
                            key={i}
                            className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-800/40 text-amber-200 text-xs leading-normal"
                          >
                            💡 <strong>Indice {i + 1} :</strong> {hint}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Navigation / Next steps */}
            <div className="pt-4 border-t border-stone-700/60">
              {isUnlocked || !requiresValidation ? (
                <div>
                  <span className="text-xs font-semibold text-stone-400 block mb-2.5">
                    {nextScenes.length > 1
                      ? "Choisissez votre prochaine direction :"
                      : "Passage débloqué :"}
                  </span>

                  {nextScenes.length > 0 ? (
                    <div className="grid grid-cols-1 gap-2">
                      {nextScenes.map(({ edge, targetNode }) => (
                        <button
                          key={targetNode.id}
                          onClick={() => handleNextScene(targetNode.id)}
                          className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-stone-700/70 hover:bg-stone-600 text-left transition-all border border-stone-600/60 group"
                        >
                          <div>
                            <span className="text-xs font-bold text-white block">
                              {targetNode.data.label}
                            </span>
                            <span className="text-[11px] text-stone-300">
                              {edge.label ? `Lien : ${edge.label}` : targetNode.data.meta}
                            </span>
                          </div>
                          <ArrowRight
                            size={16}
                            className="text-stone-400 group-hover:text-amber-400 group-hover:translate-x-1 transition-all"
                          />
                        </button>
                      ))}
                    </div>
                  ) : isFinalScene ? (
                    <button
                      onClick={() => setIsUnlocked(true)}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-colors"
                    >
                      Terminer l'évasion !
                    </button>
                  ) : (
                    <p className="text-xs text-stone-400 italic">
                      Aucune issue reliée à cette scène dans l'éditeur.
                    </p>
                  )}
                </div>
              ) : (
                <div className="text-center py-2">
                  <p className="text-xs text-stone-500">
                    🔒 Résolvez l'énigme ci-dessus pour débloquer la suite de l'aventure.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
