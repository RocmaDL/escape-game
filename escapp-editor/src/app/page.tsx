"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { WritingStudio } from "@/components/WritingStudio";
import { DEFAULT_NOTION_BLOCKS } from "@/data/default-notes";
import { BriefKey } from "@/data/story-schema";
import { buildStoryContext } from "@/utils/story";
import { migrateLegacyBlocks } from "@/utils/notes-migrate";
import { CollaborationOverlay } from "@/components/CollaborationOverlay";
import { GAME_TEMPLATES } from "@/data/templates";
import { analyzeEscapeGame } from "@/utils/diagnostic";
import { useCollaboration } from "@/utils/collab";
import { useLiveStory } from "@/utils/live-story";
import { Patch, SyncProject, applyPatch, newRoomId, parseRoomId } from "@/utils/collab-sync";
import { startTutorial } from "@/utils/tutorial";
import { GameTemplate, NotionBlock, SceneData, SceneNode, StoryBrief, StoryEntity } from "@/types/escape-game";
import { Plus, Flag, Play } from "lucide-react";

const nodeTypes = { scene: SceneNodeView };

// Le projet solo garde sa clé historique ; chaque salon a la sienne pour ne
// jamais écraser le travail personnel en rejoignant le salon de quelqu’un.
const storageKey = (roomId: string | null) =>
  roomId ? `escape-game-room-${roomId}` : "escape-game-project-v3";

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
  const [entities, setEntities] = useState<StoryEntity[]>([]);
  const [brief, setBrief] = useState<StoryBrief>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saved, setSaved] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [roomId, setRoomId] = useState<string | null>(null);
  // Mode histoire (?histoire=afterwork) : projet synchronisé depuis le document, jamais sauvegardé en local
  const [storyMode, setStoryMode] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const roomIdRef = useRef<string | null>(null);

  // Tiroirs et Modales
  const [isDiagnosticOpen, setIsDiagnosticOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [isResetSheetOpen, setIsResetSheetOpen] = useState(false);
  const [isWritingOpen, setIsWritingOpen] = useState(false);

  // Menu contextuel au clic droit
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    flowPos: { x: number; y: number };
  } | null>(null);

  useEffect(() => {
    roomIdRef.current = roomId;
  }, [roomId]);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 5000);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
    };
  }, []);

  // Modifications reçues d’un autre participant (déjà filtrées par ancienneté)
  const handleRemotePatch = useCallback(
    (patch: Patch) => {
      const base: SyncProject = { title: "", nodes: [], edges: [], notesBlocks: [], entities: [], brief: {} };
      if (patch.nodes || patch.removed) {
        setNodes((curr) => applyPatch({ ...base, nodes: curr }, patch).nodes);
      }
      if (patch.edges) setEdges(patch.edges.value);
      if (patch.title) setTitle(patch.title.value);
      if (patch.blocks || patch.blocksRemoved || patch.blockOrder) {
        setNotesBlocks((curr) => applyPatch({ ...base, notesBlocks: curr }, patch).notesBlocks);
      }
      if (patch.entities || patch.entitiesRemoved) {
        setEntities((curr) => applyPatch({ ...base, entities: curr }, patch).entities);
      }
      if (patch.brief) setBrief((curr) => applyPatch({ ...base, brief: curr }, patch).brief);
    },
    [setEdges, setNodes]
  );

  // Arrivée dans un salon existant : l’état du salon remplace le projet local
  const handleRemoteFull = useCallback(
    (incoming: SyncProject) => {
      setTitle(incoming.title);
      setNodes(incoming.nodes);
      setEdges(incoming.edges);
      setNotesBlocks(incoming.notesBlocks);
      setEntities(incoming.entities);
      setBrief(incoming.brief);
      setSelectedId(null);
      setTimeout(() => fitView({ padding: 0.3, duration: 400 }), 150);
    },
    [fitView, setEdges, setNodes]
  );

  const syncProject = useMemo<SyncProject>(
    () => ({ title, nodes, edges, notesBlocks, entities, brief }),
    [title, nodes, edges, notesBlocks, entities, brief]
  );

  // Multi-utilisateurs (Supabase Realtime), actif seulement dans un salon
  const { currentUser, peers, status: collabStatus, broadcastCursor } = useCollaboration({
    roomId,
    project: syncProject,
    onPatch: handleRemotePatch,
    onFull: handleRemoteFull,
    onNotice: showNotice,
  });

  // Histoire du document de conception, rechargée toute seule quand elle change
  useLiveStory({ enabled: mounted && storyMode, onProject: handleRemoteFull, onNotice: showNotice });

  // Chargement initial : salon lu dans l’adresse (#salon=…), puis sauvegarde locale
  useEffect(() => {
    const timer = setTimeout(() => {
      const room = parseRoomId(window.location.hash);
      setRoomId(room);
      setStoryMode(new URLSearchParams(window.location.search).get("histoire") === "afterwork");
      try {
        const stored = localStorage.getItem(storageKey(room));
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.title) setTitle(parsed.title);
          if (parsed.nodes && parsed.nodes.length > 0) setNodes(parsed.nodes);
          if (parsed.edges) setEdges(parsed.edges);
          if (parsed.notesBlocks && Array.isArray(parsed.notesBlocks)) setNotesBlocks(migrateLegacyBlocks(parsed.notesBlocks));
          if (Array.isArray(parsed.entities)) setEntities(parsed.entities);
          if (parsed.brief && typeof parsed.brief === "object") setBrief(parsed.brief);
        }
      } catch {
        // Garder les seed nodes en cas de souci
      }
      setMounted(true);
    }, 0);

    // Changer le salon à la main dans l’adresse recharge proprement la page
    const onHashChange = () => {
      if (parseRoomId(window.location.hash) !== roomIdRef.current) {
        window.location.reload();
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("hashchange", onHashChange);
    };
  }, [setEdges, setNodes]);

  // Sauvegarde automatique locale (debounce de 600 ms)
  useEffect(() => {
    if (!mounted || storyMode) return;
    const markTimer = setTimeout(() => {
      setSaved(false);
    }, 0);

    const saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(storageKey(roomId), JSON.stringify({ title, nodes, edges, notesBlocks, entities, brief }));
        setSaved(true);
      } catch {
        showNotice("Sauvegarde locale impossible (stockage du navigateur plein).");
      }
    }, 600);

    return () => {
      clearTimeout(markTimer);
      clearTimeout(saveTimer);
    };
  }, [title, nodes, edges, notesBlocks, entities, brief, mounted, storyMode, roomId, showNotice]);

  const handleBriefChange = useCallback(
    (key: BriefKey, value: string) => setBrief((curr) => ({ ...curr, [key]: value })),
    []
  );

  const getStoryContext = useCallback(
    () => buildStoryContext(title, brief, entities, nodes),
    [title, brief, entities, nodes]
  );

  // Lier ou délier une fiche d’une scène depuis l’inspecteur
  const handleToggleEntityScene = useCallback((entityId: string, sceneId: string) => {
    setEntities((curr) =>
      curr.map((e) =>
        e.id === entityId
          ? {
              ...e,
              sceneIds: e.sceneIds.includes(sceneId)
                ? e.sceneIds.filter((id) => id !== sceneId)
                : [...e.sceneIds, sceneId],
            }
          : e
      )
    );
  }, []);

  // Inviter : crée le salon au premier clic, puis copie le lien
  const handleShare = async () => {
    if (collabStatus === "unavailable") {
      showNotice("Le mode multi n’est pas configuré sur ce site.");
      return;
    }
    let id = roomId;
    if (!id) {
      id = newRoomId();
      try {
        localStorage.setItem(storageKey(id), JSON.stringify({ title, nodes, edges, notesBlocks, entities, brief }));
      } catch {
        // la sauvegarde automatique réessaiera
      }
      window.history.replaceState(null, "", `#salon=${id}`);
      setRoomId(id);
    }
    const url = `${window.location.origin}${window.location.pathname}#salon=${id}`;
    try {
      await navigator.clipboard.writeText(url);
      showNotice("Lien du salon copié. Envoyez-le à vos co-créateurs : ils rejoignent cette toile.");
    } catch {
      showNotice(`Copiez ce lien pour inviter : ${url}`);
    }
  };

  // Raccourcis clavier (Échap pour fermer, etc.)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedId(null);
        setIsDiagnosticOpen(false);
        setIsGuideOpen(false);
        setIsWritingOpen(false);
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
    if (template.project.notesBlocks) setNotesBlocks(migrateLegacyBlocks(template.project.notesBlocks));
    setEntities(template.project.entities ?? []);
    setBrief(template.project.brief ?? {});
    setIsGuideOpen(false);
    setTimeout(() => {
      fitView({ padding: 0.3, duration: 400 });
    }, 100);
  };

  // Export JSON
  const handleExport = () => {
    const payload = JSON.stringify({ title, nodes, edges, notesBlocks, entities, brief }, null, 2);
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
            setNotesBlocks(migrateLegacyBlocks(parsed.notesBlocks));
          }
          setEntities(Array.isArray(parsed.entities) ? parsed.entities : []);
          setBrief(parsed.brief && typeof parsed.brief === "object" ? parsed.brief : {});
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
      onMouseMove={(e) => {
        const p = screenToFlowPosition({ x: e.clientX, y: e.clientY });
        broadcastCursor(p.x, p.y);
      }}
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
        collabStatus={collabStatus}
        onShare={handleShare}
        onOpenDiagnostic={() => {
          setIsDiagnosticOpen(true);
          setSelectedId(null);
          setIsGuideOpen(false);
          setIsWritingOpen(false);
        }}
        onOpenGuide={() => {
          setIsGuideOpen(true);
          setSelectedId(null);
          setIsDiagnosticOpen(false);
          setIsWritingOpen(false);
        }}
        onOpenWriting={() => {
          setIsWritingOpen(true);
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
          setIsWritingOpen(false);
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

      {/* Messages courts (lien copié, média trop lourd…) */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed top-20 inset-x-0 z-40 flex justify-center px-4"
      >
        {notice && (
          <p className="pointer-events-auto max-w-md rounded-2xl bg-stone-900 text-stone-50 text-xs leading-relaxed px-4 py-2.5 shadow-xl">
            {notice}
          </p>
        )}
      </div>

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
        entities={entities}
        getStoryContext={getStoryContext}
        onToggleEntityScene={handleToggleEntityScene}
        onOpenWriting={() => {
          setIsWritingOpen(true);
          setSelectedId(null);
        }}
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

      <WritingStudio
        isOpen={isWritingOpen}
        onClose={() => setIsWritingOpen(false)}
        gameTitle={title}
        brief={brief}
        onBriefChange={handleBriefChange}
        entities={entities}
        onEntitiesChange={setEntities}
        nodes={nodes}
        notesBlocks={notesBlocks}
        onNotesChange={setNotesBlocks}
        onSelectScene={(id) => {
          setSelectedId(id);
          setIsWritingOpen(false);
        }}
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
