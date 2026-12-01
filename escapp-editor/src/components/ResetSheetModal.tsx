import { SceneNode } from "@/types/escape-game";
import { Edge } from "@xyflow/react";
import { Printer, X, FileText, CheckCircle2, KeyRound } from "lucide-react";

type ResetSheetModalProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  nodes: SceneNode[];
  edges: Edge[];
};

export function ResetSheetModal({ isOpen, onClose, title, nodes }: ResetSheetModalProps) {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white w-full max-w-3xl max-h-[90vh] rounded-3xl shadow-2xl border border-stone-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-stone-50/70">
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-amber-700" />
            <h2 className="text-sm font-bold text-stone-800">
              Fiche de Reset & Guide du Maître du Jeu
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
            >
              <Printer size={14} /> Imprimer la fiche (PDF)
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Printable Content */}
        <div className="flex-1 overflow-y-auto p-8 space-y-6 text-stone-800 printable-area">
          <div className="border-b border-stone-200 pb-4">
            <span className="text-[10px] uppercase font-bold tracking-widest text-amber-800">
              Chambre Noire — Fiche de Préparation
            </span>
            <h1 className="text-2xl font-bold text-stone-900 mt-1">{title}</h1>
            <p className="text-xs text-stone-500 mt-1">
              Cette feuille récapitule l'ensemble des serrures, codes secrets, cachettes et indices
              pour installer et réinitialiser la salle avant la partie.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600">
              Étapes et Réinitialisation ({nodes.length} scènes)
            </h3>

            <div className="border border-stone-200 rounded-2xl overflow-hidden divide-y divide-stone-100 text-xs">
              {nodes.map((node, index) => {
                const puzzle = node.data.puzzle;
                return (
                  <div key={node.id} className="p-4 space-y-2 hover:bg-stone-50/50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-stone-100 text-stone-600 font-mono font-bold flex items-center justify-center text-[10px]">
                          {index + 1}
                        </span>
                        <strong className="text-stone-900 font-semibold">
                          {node.data.label}
                        </strong>
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                          style={{
                            backgroundColor: `${node.data.color}15`,
                            color: node.data.color,
                          }}
                        >
                          {node.data.kind}
                        </span>
                      </div>
                      <span className="text-stone-400 font-mono">
                        ~{node.data.durationMinutes || 10} min
                      </span>
                    </div>

                    {node.data.story && (
                      <p className="text-stone-500 italic text-[11px] pl-7">
                        "{node.data.story}"
                      </p>
                    )}

                    {puzzle && (
                      <div className="pl-7 grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                        <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-200/50">
                          <span className="text-[10px] font-bold text-amber-900 uppercase block mb-1">
                            Énigme & Action des joueurs
                          </span>
                          <p className="text-stone-700 font-medium">
                            {puzzle.prompt || "Résoudre l'étape."}
                          </p>
                        </div>

                        <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200/50">
                          <span className="text-[10px] font-bold text-emerald-900 uppercase block mb-1 flex items-center gap-1">
                            <KeyRound size={11} /> Code secret / Solution à installer
                          </span>
                          <p className="text-emerald-900 font-mono font-bold text-sm">
                            {puzzle.answer || "Aucun code (déblocage automatique)"}
                          </p>
                        </div>
                      </div>
                    )}

                    {puzzle?.hints && puzzle.hints.some((h) => h?.trim().length > 0) && (
                      <div className="pl-7 pt-1 text-[11px] text-stone-500 space-y-0.5">
                        <span className="font-semibold text-stone-700">Indices à souffler :</span>
                        {puzzle.hints.map(
                          (h, i) =>
                            h && (
                              <p key={i}>
                                • <strong>Indice {i + 1} :</strong> {h}
                              </p>
                            )
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 text-xs space-y-1">
            <strong className="text-stone-900 flex items-center gap-1.5">
              <CheckCircle2 size={14} className="text-emerald-600" /> Checklist avant d'accueillir les joueurs :
            </strong>
            <ul className="list-disc pl-5 text-stone-600 space-y-0.5">
              <li>Tous les cadenas sont bien verrouillés avec les combinaisons de cette fiche.</li>
              <li>Les documents et indices sont replacés dans leurs cachettes d'origine.</li>
              <li>Le chronomètre ou l'application de jeu est prêt à être lancé.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
