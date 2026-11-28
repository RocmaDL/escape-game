import { DiagnosticReport } from "@/types/escape-game";
import { AlertTriangle, CheckCircle2, Info, X, Zap, ArrowRight, ShieldAlert } from "lucide-react";

type DiagnosticDrawerProps = {
  isOpen: boolean;
  onClose: () => void;
  report: DiagnosticReport;
  onSelectNode: (id: string) => void;
};

export function DiagnosticDrawer({
  isOpen,
  onClose,
  report,
  onSelectNode,
}: DiagnosticDrawerProps) {
  if (!isOpen) return null;

  const scoreColor =
    report.score >= 85
      ? "text-emerald-700 bg-emerald-50 border-emerald-200"
      : report.score >= 60
      ? "text-amber-700 bg-amber-50 border-amber-200"
      : "text-rose-700 bg-rose-50 border-rose-200";

  return (
    <aside className="fixed inset-y-4 right-4 z-40 w-96 max-w-[calc(100vw-2rem)] flex flex-col bg-white/95 backdrop-blur-md rounded-3xl border border-stone-200/80 shadow-2xl overflow-hidden transition-all duration-300 animate-in slide-in-from-right">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-stone-50/70">
        <div className="flex items-center gap-2">
          <ShieldAlert size={17} className="text-amber-700" />
          <h2 className="text-sm font-bold text-stone-800">Diagnostic de l'escape game</h2>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors"
        >
          <X size={17} />
        </button>
      </div>

      {/* Score Card */}
      <div className="p-6 border-b border-stone-100 bg-gradient-to-b from-stone-50/40 to-transparent">
        <div className={`p-4 rounded-2xl border ${scoreColor} flex items-center justify-between`}>
          <div>
            <span className="text-[11px] font-semibold tracking-wider uppercase opacity-80 block">
              Score de viabilité
            </span>
            <span className="text-2xl font-bold font-mono">{report.score}/100</span>
          </div>
          <div className="text-right">
            <span className="text-[11px] font-semibold tracking-wider uppercase opacity-80 block">
              Durée totale estimée
            </span>
            <span className="text-base font-bold font-mono">
              ~{report.totalEstimatedMinutes} min
            </span>
          </div>
        </div>

        <p className="text-xs text-stone-500 mt-3 leading-relaxed">
          {report.score >= 85
            ? "✨ Super travail ! Votre escape game est bien équilibré et prêt à être testé."
            : report.score >= 60
            ? "⚠️ Quelques points de vigilance pour éviter que les joueurs ne restent coincés."
            : "🚨 Plusieurs étapes bloquantes détectées. Corrigez les erreurs ci-dessous."}
        </p>
      </div>

      {/* Issues list */}
      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {report.issues.length === 0 ? (
          <div className="py-12 text-center text-stone-400 space-y-2">
            <CheckCircle2 size={36} className="mx-auto text-emerald-500" />
            <p className="text-sm font-medium text-stone-600">Aucun problème détecté !</p>
            <p className="text-xs text-stone-400">
              Votre structure logique est fluide du départ jusqu'à la fin.
            </p>
          </div>
        ) : (
          report.issues.map((issue) => {
            const isError = issue.type === "error";
            const isWarning = issue.type === "warning";

            return (
              <div
                key={issue.id}
                onClick={() => issue.nodeId && onSelectNode(issue.nodeId)}
                className={`p-3.5 rounded-2xl border text-xs transition-all ${
                  issue.nodeId ? "cursor-pointer hover:shadow-md" : ""
                } ${
                  isError
                    ? "bg-rose-50/70 border-rose-200/70 text-rose-900"
                    : isWarning
                    ? "bg-amber-50/70 border-amber-200/70 text-amber-900"
                    : "bg-blue-50/70 border-blue-200/70 text-blue-900"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {isError ? (
                    <AlertTriangle size={15} className="text-rose-600 flex-shrink-0 mt-0.5" />
                  ) : isWarning ? (
                    <Zap size={15} className="text-amber-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <Info size={15} className="text-blue-600 flex-shrink-0 mt-0.5" />
                  )}

                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold leading-snug mb-1">{issue.title}</h4>
                    <p className="opacity-90 leading-relaxed text-[11px]">{issue.message}</p>
                    {issue.nodeId && (
                      <span className="inline-flex items-center gap-1 font-semibold mt-2 text-[10px] underline underline-offset-2">
                        Afficher et corriger la scène <ArrowRight size={10} />
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer advice */}
      <div className="p-4 border-t border-stone-100 bg-stone-50/60 text-center">
        <p className="text-[11px] text-stone-500">
          💡 Conseil de concepteur : testez toujours votre jeu avec une personne qui ne connaît pas les solutions !
        </p>
      </div>
    </aside>
  );
}
