import { GAME_TEMPLATES } from "@/data/templates";
import { GameTemplate } from "@/types/escape-game";
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Compass,
  Lightbulb,
  Sparkles,
  Timer,
  X,
  Zap,
} from "lucide-react";

type GuideDrawerProps = {
  isOpen: boolean;
  onClose: () => void;
  onLoadTemplate: (template: GameTemplate) => void;
};

export function GuideDrawer({ isOpen, onClose, onLoadTemplate }: GuideDrawerProps) {
  if (!isOpen) return null;

  return (
    <aside className="fixed inset-y-4 right-4 z-40 w-[420px] max-w-[calc(100vw-2rem)] flex flex-col bg-white/95 backdrop-blur-md rounded-3xl border border-stone-200/80 shadow-2xl overflow-hidden transition-all duration-300 animate-in slide-in-from-right">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-stone-50/70">
        <div className="flex items-center gap-2">
          <Compass size={17} className="text-amber-700" />
          <h2 className="text-sm font-bold text-stone-800">Guide du créateur débutant</h2>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors"
        >
          <X size={17} />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs text-stone-600">
        {/* Templates library */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={15} className="text-amber-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700">
              Modèles prêts à l'emploi
            </h3>
          </div>
          <p className="text-stone-500 mb-3 leading-relaxed">
            Pour débuter sans paniquer, partez d'une structure éprouvée en 1 clic :
          </p>

          <div className="space-y-3">
            {GAME_TEMPLATES.map((tmpl) => (
              <div
                key={tmpl.id}
                className="p-3.5 rounded-2xl border border-stone-200/80 hover:border-amber-300 hover:bg-amber-50/30 transition-all group bg-white shadow-sm"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <h4 className="font-bold text-stone-800 text-xs">{tmpl.name}</h4>
                  <span className="text-[10px] font-semibold text-amber-800 bg-amber-100/70 px-2 py-0.5 rounded-full">
                    {tmpl.badge}
                  </span>
                </div>
                <p className="text-stone-500 text-[11px] leading-relaxed mb-3">
                  {tmpl.description}
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                  <span className="flex items-center gap-1 text-[11px] text-stone-400">
                    <Timer size={12} /> ~{tmpl.duration} min
                  </span>
                  <button
                    onClick={() => onLoadTemplate(tmpl)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-900 bg-amber-100/80 hover:bg-amber-200/80 px-3 py-1 rounded-lg transition-colors"
                  >
                    Utiliser ce modèle <ChevronRight size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4 Golden Rules */}
        <div className="pt-4 border-t border-stone-100 space-y-3">
          <div className="flex items-center gap-2">
            <BookOpen size={15} className="text-amber-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700">
              Les 4 règles d'or d'un escape game réussi
            </h3>
          </div>

          <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200/60 space-y-1">
            <strong className="text-stone-800 font-semibold flex items-center gap-1.5">
              <CheckCircle2 size={13} className="text-emerald-600" /> 1. La boucle d'énigme
            </strong>
            <p className="text-[11px] text-stone-500 leading-normal pl-5">
              Chaque énigme suit la même logique : <strong>Observation/Fouille</strong> ➔{" "}
              <strong>Réflexion/Déchiffrement</strong> ➔ <strong>Code ou Cadenas</strong> ➔{" "}
              <strong>Récompense / Déblocage</strong>.
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200/60 space-y-1">
            <strong className="text-stone-800 font-semibold flex items-center gap-1.5">
              <Lightbulb size={13} className="text-amber-600" /> 2. La règle des 2 indices
            </strong>
            <p className="text-[11px] text-stone-500 leading-normal pl-5">
              Ne laissez jamais des joueurs bloqués plus de 5 minutes. Prévoyez toujours un premier
              indice léger, puis un second plus explicite.
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200/60 space-y-1">
            <strong className="text-stone-800 font-semibold flex items-center gap-1.5">
              <Zap size={13} className="text-blue-600" /> 3. La diversité des énigmes
            </strong>
            <p className="text-[11px] text-stone-500 leading-normal pl-5">
              Alternez les plaisirs : un cadenas à 3 chiffres, une énigme visuelle, un objet caché,
              un message inversé dans un miroir. Tout le monde participe ainsi !
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200/60 space-y-1">
            <strong className="text-stone-800 font-semibold flex items-center gap-1.5">
              <Timer size={13} className="text-rose-600" /> 4. Le temps de jeu idéal
            </strong>
            <p className="text-[11px] text-stone-500 leading-normal pl-5">
              45 minutes pour un escape game maison ou en classe avec 4 à 6 énigmes est le format
              parfait pour maintenir l'adrénaline au maximum sans frustration.
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
