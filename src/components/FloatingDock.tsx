import { useRef } from "react";
import {
  Compass,
  Download,
  FileText,
  Maximize2,
  Play,
  Plus,
  Puzzle,
  ShieldAlert,
  Upload,
  ZoomIn,
  ZoomOut,
  Flag,
  PenLine,
  GraduationCap,
  Link2,
  Users,
} from "lucide-react";
import { DiagnosticReport, CollabUser } from "@/types/escape-game";
import type { CollabStatus } from "@/utils/collab";

type FloatingDockProps = {
  title: string;
  onTitleChange: (newTitle: string) => void;
  report: DiagnosticReport;
  saved: boolean;
  currentUser: CollabUser | null;
  peers: CollabUser[];
  collabStatus: CollabStatus;
  onShare: () => void;
  onOpenDiagnostic: () => void;
  onOpenGuide: () => void;
  onOpenPlayer: () => void;
  onOpenResetSheet: () => void;
  onOpenWriting: () => void;
  onStartTutorial: () => void;
  onExport: () => void;
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onAddScene: (kind?: "Start" | "Enigme" | "Fin") => void;
  onFitView: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
};

export function FloatingDock({
  title,
  onTitleChange,
  report,
  saved,
  currentUser,
  peers,
  collabStatus,
  onShare,
  onOpenDiagnostic,
  onOpenGuide,
  onOpenPlayer,
  onOpenResetSheet,
  onOpenWriting,
  onStartTutorial,
  onExport,
  onImport,
  onAddScene,
  onFitView,
  onZoomIn,
  onZoomOut,
}: FloatingDockProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const collabLabel =
    collabStatus === "solo"
      ? "Inviter : crée un lien de salon et le copie"
      : collabStatus === "unavailable"
      ? "Le mode multi n’est pas configuré sur ce site"
      : collabStatus === "error"
      ? "Connexion au salon perdue — cliquer pour copier le lien"
      : collabStatus === "connecting"
      ? "Connexion au salon en cours…"
      : `Salon actif, ${peers.length + 1} personne${peers.length > 0 ? "s" : ""} — cliquer pour copier le lien`;

  const collabDot =
    collabStatus === "connected"
      ? "bg-emerald-500"
      : collabStatus === "error"
      ? "bg-rose-500"
      : "bg-amber-500 animate-pulse";

  const scoreBadgeColor =
    report.score >= 85
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : report.score >= 60
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : "bg-rose-50 text-rose-700 border-rose-200";

  return (
    <>
      {/* Hidden file input for project import */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={onImport}
        className="hidden"
      />

      {/* Top Floating Island */}
      <header className="fixed top-4 inset-x-4 md:inset-x-8 z-30 flex items-center justify-between pointer-events-none">
        {/* Left: Project Branding & Name */}
        <div
          id="brand-header"
          className="flex items-center gap-2 bg-white/90 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-stone-200/80 shadow-md pointer-events-auto"
        >
          <div className="w-8 h-8 rounded-xl bg-stone-900 text-stone-100 flex items-center justify-center shadow-inner">
            <Puzzle size={16} strokeWidth={2.2} />
          </div>
          <div className="flex flex-col">
            <input
              type="text"
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              className="font-bold text-stone-800 text-xs md:text-sm bg-transparent outline-none border-b border-transparent hover:border-stone-300 focus:border-amber-600 transition-colors w-36 md:w-56"
              placeholder="Nom de votre escape game..."
            />
            <span className="text-[10px] text-stone-400 font-medium">
              Chambre Noire · Échappez-vous !
            </span>
          </div>
        </div>

        {/* Center: Main Mode Switches & Diagnostic */}
        <div
          id="dock-modes"
          className="flex items-center gap-1.5 bg-white/90 backdrop-blur-md p-1.5 rounded-2xl border border-stone-200/80 shadow-md pointer-events-auto"
        >
          {/* Guide & Modèles */}
          <button
            onClick={onOpenGuide}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors"
          >
            <Compass size={14} className="text-amber-600" />
            <span className="hidden sm:inline">Guide & Modèles</span>
          </button>

          {/* Diagnostic Button */}
          <button
            id="dock-diagnostic"
            onClick={onOpenDiagnostic}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${scoreBadgeColor}`}
          >
            <ShieldAlert size={14} />
            <span>Diagnostic</span>
            <span className="font-mono text-[11px] ml-0.5">{report.score}/100</span>
          </button>

          {/* Atelier d'écriture : histoire, fiches, carnet, liens */}
          <button
            id="dock-writing"
            onClick={onOpenWriting}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-stone-700 hover:text-stone-900 hover:bg-stone-100 transition-colors"
            title="Ouvrir l’atelier d’écriture : histoire, personnages, carnet"
          >
            <PenLine size={14} className="text-purple-700" />
            <span className="hidden md:inline">Écriture</span>
          </button>

          {/* Jouer / Tester (The Genially Killer Button) */}
          <button
            id="dock-player"
            onClick={onOpenPlayer}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-sm hover:shadow"
            title="Tester le jeu en mode interactif (remplaçant Genially)"
          >
            <Play size={14} className="fill-current" />
            <span>Jouer / Tester</span>
          </button>
        </div>

        {/* Right: Actions, Collaboration presence & Tour */}
        <div className="flex items-center gap-1.5 bg-white/90 backdrop-blur-md p-1.5 rounded-2xl border border-stone-200/80 shadow-md pointer-events-auto">
          {/* Collaboration : inviter / état du salon */}
          <button
            id="dock-collab"
            type="button"
            onClick={onShare}
            disabled={collabStatus === "unavailable"}
            aria-label={collabLabel}
            title={collabLabel}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 disabled:opacity-60 disabled:hover:bg-stone-100 text-stone-700 text-xs font-medium transition-colors"
          >
            {collabStatus === "solo" ? (
              <Users size={14} className="text-amber-600" />
            ) : (
              <span className={`w-2 h-2 rounded-full ${collabDot}`} />
            )}
            <span className="hidden lg:inline text-[11px]">
              {collabStatus === "solo"
                ? "Inviter"
                : collabStatus === "unavailable"
                ? "Multi indisponible"
                : collabStatus === "error"
                ? "Hors ligne"
                : collabStatus === "connecting"
                ? "Connexion…"
                : currentUser?.name || "Toi"}
            </span>
            {collabStatus === "connected" && peers.length > 0 && (
              <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded-full">
                +{peers.length}
              </span>
            )}
            {collabStatus === "connected" && <Link2 size={12} className="text-stone-400" />}
          </button>

          {/* Visite guidée Driver.js */}
          <button
            onClick={onStartTutorial}
            className="p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-xl transition-colors"
            title="Lancer la visite guidée (Tutoriel)"
          >
            <GraduationCap size={16} className="text-amber-600" />
          </button>

          {/* Fiche Reset */}
          <button
            onClick={onOpenResetSheet}
            className="p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-xl transition-colors"
            title="Fiche de reset imprimable (Maître du jeu)"
          >
            <FileText size={16} />
          </button>

          {/* Import JSON */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-xl transition-colors"
            title="Importer un projet JSON"
          >
            <Upload size={16} />
          </button>

          {/* Export JSON */}
          <button
            onClick={onExport}
            className="p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-xl transition-colors"
            title="Télécharger le projet (JSON)"
          >
            <Download size={16} />
          </button>

          {/* Sauvegardé indicator */}
          <span
            className={`w-2 h-2 rounded-full mx-1.5 transition-colors ${
              saved ? "bg-emerald-500" : "bg-amber-500 animate-pulse"
            }`}
            title={saved ? "Enregistré automatiquement" : "Sauvegarde en cours..."}
          />
        </div>
      </header>

      {/* Bottom Floating Toolbar (Excalidraw Style) */}
      <div
        id="bottom-dock"
        className="fixed bottom-6 inset-x-0 z-30 flex items-center justify-center pointer-events-none"
      >
        <div className="flex items-center gap-1.5 bg-white/95 backdrop-blur-md p-2 rounded-2xl border border-stone-200/80 shadow-xl pointer-events-auto">
          {/* Add Scene */}
          <button
            onClick={() => onAddScene("Enigme")}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold shadow-sm transition-all"
          >
            <Plus size={15} />
            <span>Nouvelle énigme</span>
          </button>

          {/* Add Start */}
          <button
            onClick={() => onAddScene("Start")}
            className="p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-xl transition-colors"
            title="Ajouter une scène de départ"
          >
            <Play size={16} />
          </button>

          {/* Add End */}
          <button
            onClick={() => onAddScene("Fin")}
            className="p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-xl transition-colors"
            title="Ajouter la scène de victoire (Fin)"
          >
            <Flag size={16} />
          </button>

          <div className="w-[1px] h-5 bg-stone-200 mx-1" />

          {/* Zoom controls */}
          <button
            onClick={onZoomIn}
            className="p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-xl transition-colors"
            title="Zoom avant"
          >
            <ZoomIn size={16} />
          </button>

          <button
            onClick={onZoomOut}
            className="p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-xl transition-colors"
            title="Zoom arrière"
          >
            <ZoomOut size={16} />
          </button>

          <button
            onClick={onFitView}
            className="p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-xl transition-colors"
            title="Recentrer tout le graphe"
          >
            <Maximize2 size={16} />
          </button>
        </div>
      </div>
    </>
  );
}
