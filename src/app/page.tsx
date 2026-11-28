"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Background,
  BackgroundVariant,
  Connection,
  Edge,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { SceneNodeView } from "@/components/SceneNodeView";
import { FloatingDock } from "@/components/FloatingDock";
import { InspectorDrawer } from "@/components/InspectorDrawer";
import { DiagnosticDrawer } from "@/components/DiagnosticDrawer";
import { GuideDrawer } from "@/components/GuideDrawer";
import { PlayerView } from "@/components/PlayerView";
import { ResetSheetModal } from "@/components/ResetSheetModal";
import { NotionNotesDrawer, DEFAULT_NOTION_BLOCKS } from "@/components/NotionNotesDrawer";
import { CollaborationOverlay } from "@/components/CollaborationOverlay";
import { GAME_TEMPLATES } from "@/data/templates";
import { analyzeEscapeGame } from "@/utils/diagnostic";
import { useCollaboration } from "@/utils/collab";
import { startTutorial } from "@/utils/tutorial";
import { GameTemplate, NotionBlock, SceneData, SceneNode } from "@/types/escape-game";
import { Plus, Flag, Play } from "lucide-react";

const nodeTypes = { scene: SceneNodeView };

const defaultEdgeStyle = {
  type: "smoothstep",
  animated: true,
  style: { stroke: "#b8b2a7", strokeWidth: 2 },
  markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: "#b8b2a7" },
};

function FlowEditor() {
  const { fitView, zoomIn, zoomOut, screenToFlowPosition } = useReactFlow();

  // Initialisation à partir du 1er modèle débutant pour éviter la page blanche
  const initialProject = GAME_TEMPLATES[0].project;
  const [nodes, setNodes, onNodesChange] = useNodesState<SceneNode>(initialProject.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initialProject.edges);
  const [title, setTitle] = useState(initialProject.title);
  const [notesBlocks, setNotesBlocks] = useState<NotionBlock[]>(DEFAULT_NOTION_BLOCKS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saved, setSaved] = useState(true);
  const [mounted, setMounted] = useState(false);

  // Tiroirs et Modales
  const [isDiagnosticOpen, setIsDiagnosticOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [isResetSheetOpen, setIsResetSheetOpen] = useState(false);
  const [isNotesOpen, setIsNotesOpen] = useState(false);

  // Menu contextuel au clic droit
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    flowPos: { x: number; y: number };
  } | null>(null);

  // Synchronisation collaborative reçue d'un autre pair
  const handleSyncProject = useCallback((incoming: unknown) => {
    const data = incoming as { title?: string; nodes?: SceneNode[]; edges?: Edge[]; notesBlocks?: NotionBlock[] };
    if (!data) return;
    if (data.title) setTitle(data.title);
    if (data.nodes && Array.isArray(data.nodes)) setNodes(data.nodes);
    if (data.edges && Array.isArray(data.edges)) setEdges(data.edges);
    if (data.notesBlocks && Array.isArray(data.notesBlocks)) setNotesBlocks(data.notesBlocks);
  }, [setEdges, setNodes]);

  // Hook de collaboration multi-utilisateurs
  const { currentUser, peers, broadcastCursor, broadcastProjectUpdate } = useCollaboration(handleSyncProject);

  // Chargement depuis localStorage
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const stored = localStorage.getItem("escape-game-project-v3");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.title) setTitle(parsed.title);
          if (parsed.nodes && parsed.nodes.length > 0) setNodes(parsed.nodes);
          if (parsed.edges) setEdges(parsed.edges);
          if (parsed.notesBlocks && Array.isArray(parsed.notesBlocks)) setNotesBlocks(parsed.notesBlocks);
        }
      } catch {
        // Garder les seed nodes en cas de souci
      }
      setMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, [setEdges, setNodes]);

  // Sauvegarde automatique et diffusion collaborative (Debounce de 600ms)
  useEffect(() => {
    if (!mounted) return;
    const markTimer = setTimeout(() => {
      setSaved(false);
    }, 0);

    const saveTimer = setTimeout(() => {
      const projectData = { title, nodes, edges, notesBlocks };
      localStorage.setItem("escape-game-project-v3", JSON.stringify(projectData));
      broadcastProjectUpdate(projectData);
      setSaved(true);
    }, 600);

    return () => {
      clearTimeout(markTimer);
      clearTimeout(saveTimer);
    };
  }, [title, nodes, edges, notesBlocks, mounted, broadcastProjectUpdate]);

  // Raccourcis clavier (Échap pour fermer, etc.)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedId(null);
        setIsDiagnosticOpen(false);
        setIsGuideOpen(false);
        setIsNotesOpen(false);
        setIsResetSheetOpen(false);
        setContextMenu(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Analyse en temps réel
  const report = useMemo(() => analyzeEscapeGame(nodes, edges), [nodes, edges]);

  // Nœud sélectionné pour l'inspecteur
  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedId) || null,
    [nodes, selectedId]
  );

  // Création de lien entre scènes
  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((current) =>
        addEdge(
          {
            ...connection,
            ...defaultEdgeStyle,
          },
          current
        )
      );
    },
    [setEdges]
  );

  // Ajout de scène
  const handleAddScene = (
    kind: "Start" | "Enigme" | "Fin" = "Enigme",
    pos?: { x: number; y: number }
  ) => {
    const id = `scene-${Date.now()}`;
    const position = pos ?? {
      x: 350 + (nodes.length % 4) * 60,
      y: 200 + (nodes.length % 3) * 70,
    };

    const color =
      kind === "Start" ? "#eab308" : kind === "Fin" ? "#10b981" : "#3b82f6";
    const label =
      kind === "Start"
        ? "Introduction"
        : kind === "Fin"
        ? "Sortie finale"
        : `Énigme ${nodes.filter((n) => n.data.kind === "Enigme").length + 1}`;

    const newNode: SceneNode = {
      id,
      type: "scene",
      position,
      data: {
        label,
        kind,
        meta: kind === "Fin" ? "Victoire" : "À définir",
        color,
        story: "",
        durationMinutes: 10,
        puzzle: {
          id: `p-${Date.now()}`,
          title: label,
          prompt: "Quelle est l'énigme à résoudre pour débloquer cette étape ?",
          answer: "",
          type: "code",
          hints: ["", ""],
          explanation: "",
        },
        items: [],
      },
    };

    setNodes((curr) => [...curr, newNode]);
    setSelectedId(id);
    setContextMenu(null);
  };

  // Mise à jour des données d'un nœud
  const handleUpdateNode = (id: string, updatedData: Partial<SceneData>) => {
    setNodes((curr) =>
      curr.map((node) => {
        if (node.id === id) {
          return {
            ...node,
            data: {
              ...node.data,
              ...updatedData,
            },
          };
        }
        return node;
      })
    );
  };

  // Suppression d'un nœud
  const handleDeleteNode = (id: string) => {
    setNodes((curr) => curr.filter((n) => n.id !== id));
    setEdges((curr) => curr.filter((e) => e.source !== id && e.target !== id));
    if (selectedId === id) setSelectedId(null);
  };

  // Duplication d'un nœud
  const handleDuplicateNode = (id: string) => {
    const original = nodes.find((n) => n.id === id);
    if (!original) return;

    const newId = `scene-${Date.now()}`;
    const copyNode: SceneNode = {
      ...original,
      id: newId,
      position: {
        x: original.position.x + 40,
        y: original.position.y + 40,
      },
      data: {
        ...original.data,
        label: `${original.data.label} (copie)`,
      },
    };

    setNodes((curr) => [...curr, copyNode]);
    setSelectedId(newId);
  };

  // Chargement d'un template prédéfini
  const handleLoadTemplate = (template: GameTemplate) => {
    setTitle(template.project.title);
    setNodes(template.project.nodes);
    setEdges(template.project.edges);
    if (template.project.notesBlocks) setNotesBlocks(template.project.notesBlocks);
    setIsGuideOpen(false);
    setTimeout(() => {
      fitView({ padding: 0.3, duration: 400 });
    }, 100);
  };

  // Export JSON
  const handleExport = () => {
    const payload = JSON.stringify({ title, nodes, edges, notesBlocks }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.toLowerCase().replace(/\s+/g, "-") || "escape-game"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Import JSON
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.nodes && Array.isArray(parsed.nodes)) {
          if (parsed.title) setTitle(parsed.title);
          setNodes(parsed.nodes);
          setEdges(parsed.edges || []);
          if (parsed.notesBlocks && Array.isArray(parsed.notesBlocks)) {
            setNotesBlocks(parsed.notesBlocks);
          }
          setTimeout(() => fitView({ padding: 0.3, duration: 400 }), 100);
        }
      } catch {
        alert("Fichier JSON invalide. Assurez-vous d'importer un projet exporté depuis Chambre Noire.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  // Double-clic sur la toile pour créer une scène instantanément
  const handlePaneDoubleClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (
      target.closest(".react-flow__node") ||
      target.closest("button") ||
      target.closest("aside") ||
      target.closest("header")
    ) {
      return;
    }
    const flowPos = screenToFlowPosition({ x: e.clientX, y: e.clientY });
    handleAddScene("Enigme", flowPos);
  };

  // Clic droit sur le canvas (Menu contextuel)
  const handlePaneContextMenu = (e: MouseEvent | React.MouseEvent) => {
    e.preventDefault();
    const flowPos = screenToFlowPosition({ x: e.clientX, y: e.clientY });
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      flowPos,
    });
  };

  return (
    <div
      className="w-screen h-screen relative overflow-hidden bg-[#f8f7f3]"
      onMouseMove={(e) => broadcastCursor(e.clientX, e.clientY, selectedId)}
    >
      {/* Collaboration Live Cursors Overlay */}
      <CollaborationOverlay peers={peers} />

      {/* Top and Bottom Floating Toolbars (Excalidraw style) */}
      <FloatingDock
        title={title}
        onTitleChange={setTitle}
        report={report}
        saved={saved}
        currentUser={currentUser}
        peers={peers}
        onOpenDiagnostic={() => {
          setIsDiagnosticOpen(true);
          setSelectedId(null);
          setIsGuideOpen(false);
          setIsNotesOpen(false);
        }}
        onOpenGuide={() => {
          setIsGuideOpen(true);
          setSelectedId(null);
          setIsDiagnosticOpen(false);
          setIsNotesOpen(false);
        }}
        onOpenNotes={() => {
          setIsNotesOpen(true);
          setSelectedId(null);
          setIsDiagnosticOpen(false);
          setIsGuideOpen(false);
        }}
        onStartTutorial={startTutorial}
        onOpenPlayer={() => setIsPlayerOpen(true)}
        onOpenResetSheet={() => setIsResetSheetOpen(true)}
        onExport={handleExport}
        onImport={handleImport}
        onAddScene={(kind) => handleAddScene(kind)}
        onFitView={() => fitView({ padding: 0.25, duration: 300 })}
        onZoomIn={() => zoomIn({ duration: 200 })}
        onZoomOut={() => zoomOut({ duration: 200 })}
      />

      {/* Main Flow Canvas */}
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={(_, node) => {
          setSelectedId(node.id);
          setIsDiagnosticOpen(false);
          setIsGuideOpen(false);
          setIsNotesOpen(false);
          setContextMenu(null);
        }}
        onPaneClick={() => {
          setSelectedId(null);
          setContextMenu(null);
        }}
        onPaneContextMenu={handlePaneContextMenu}
        onDoubleClick={handlePaneDoubleClick}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        minZoom={0.35}
        maxZoom={1.6}
        deleteKeyCode={["Backspace", "Delete"]}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={24} size={1.2} color="#ddd9cf" />
        <MiniMap
          position="bottom-right"
          pannable
          zoomable
          nodeColor={(node) => (node.data as SceneData).color || "#ccc"}
          maskColor="rgba(248, 247, 243, 0.75)"
          className="!bottom-6 !right-6 !rounded-2xl !border !border-stone-200/80 !shadow-lg !overflow-hidden"
        />
      </ReactFlow>

      {/* Right-click Context Menu */}
      {contextMenu && (
        <div
          className="fixed z-50 w-52 p-1.5 rounded-2xl bg-white/95 backdrop-blur-md border border-stone-200/80 shadow-2xl text-xs space-y-1 animate-in fade-in zoom-in-95"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onMouseLeave={() => setContextMenu(null)}
        >
          <button
            onClick={() => handleAddScene("Enigme", contextMenu.flowPos)}
            className="w-full flex items-center gap-2 px-3 py-2 text-stone-700 hover:bg-stone-100 rounded-xl transition-colors text-left font-medium"
          >
            <Plus size={14} className="text-amber-600" />
            <span>Créer une énigme ici</span>
          </button>

          <button
            onClick={() => handleAddScene("Start", contextMenu.flowPos)}
            className="w-full flex items-center gap-2 px-3 py-2 text-stone-700 hover:bg-stone-100 rounded-xl transition-colors text-left font-medium"
          >
            <Play size={14} className="text-amber-600" />
            <span>Créer le départ (Start)</span>
          </button>

          <button
            onClick={() => handleAddScene("Fin", contextMenu.flowPos)}
            className="w-full flex items-center gap-2 px-3 py-2 text-stone-700 hover:bg-stone-100 rounded-xl transition-colors text-left font-medium"
          >
            <Flag size={14} className="text-emerald-600" />
            <span>Créer la sortie (Fin)</span>
          </button>
        </div>
      )}

      {/* Drawers and Modals */}
      <InspectorDrawer
        node={selectedNode}
        onUpdate={handleUpdateNode}
        onDelete={handleDeleteNode}
        onDuplicate={handleDuplicateNode}
        onClose={() => setSelectedId(null)}
      />

      <DiagnosticDrawer
        isOpen={isDiagnosticOpen}
        onClose={() => setIsDiagnosticOpen(false)}
        report={report}
        onSelectNode={(id) => {
          setSelectedId(id);
          setIsDiagnosticOpen(false);
        }}
      />

      <GuideDrawer
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        onLoadTemplate={handleLoadTemplate}
      />

      <NotionNotesDrawer
        isOpen={isNotesOpen}
        onClose={() => setIsNotesOpen(false)}
        blocks={notesBlocks}
        onUpdateBlocks={setNotesBlocks}
        gameTitle={title}
      />

      <PlayerView
        isOpen={isPlayerOpen}
        onClose={() => setIsPlayerOpen(false)}
        title={title}
        nodes={nodes}
        edges={edges}
      />

      <ResetSheetModal
        isOpen={isResetSheetOpen}
        onClose={() => setIsResetSheetOpen(false)}
        title={title}
        nodes={nodes}
        edges={edges}
      />
    </div>
  );
}

export default function Home() {
  return (
    <ReactFlowProvider>
      <FlowEditor />
    </ReactFlowProvider>
  );
}
