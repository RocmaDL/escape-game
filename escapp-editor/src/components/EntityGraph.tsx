"use client";

import { useMemo } from "react";
import { Background, BackgroundVariant, Controls, MarkerType, MiniMap, ReactFlow, ReactFlowProvider } from "@xyflow/react";
import type { Edge, Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { X } from "lucide-react";
import { EntityKind, StoryEntity } from "@/types/escape-game";
import { ENTITY_KINDS } from "@/data/story-schema";
import { entityLabel } from "@/utils/story";

// Vue en graphe de toutes les fiches et de leurs liens. Personnages au centre,
// lieux puis objets en anneaux extérieurs. Un clic ouvre la fiche.

const COULEURS: Record<EntityKind, string> = { character: "#b45309", place: "#0369a1", item: "#047857" };

type Props = { entities: StoryEntity[]; onOpen: (id: string) => void; onClose: () => void };

function Graphe({ entities, onOpen }: Pick<Props, "entities" | "onOpen">) {
  const { nodes, edges } = useMemo(() => {
    const nommees = entities.filter((e) => e.name.trim());
    const ids = new Set(nommees.map((e) => e.id));
    // Placement par forces (répulsion entre toutes les fiches, attraction le long des liens) :
    // les fiches liées se rapprochent, les croisements diminuent. Calcul déterministe.
    const pts = nommees.map((e, i) => {
      const a = (2 * Math.PI * i) / Math.max(nommees.length, 1);
      return { id: e.id, x: Math.cos(a) * 400, y: Math.sin(a) * 300, vx: 0, vy: 0 };
    });
    const index = new Map(pts.map((p, i) => [p.id, i]));
    const paires = nommees.flatMap((e) =>
      e.links.filter((l) => ids.has(l.targetId)).map((l) => [index.get(e.id)!, index.get(l.targetId)!] as const)
    );
    const K = 190;
    for (let it = 0; it < 500; it++) {
      const t = 1 - it / 500;
      for (const p of pts) { p.vx = 0; p.vy = 0; }
      for (let i = 0; i < pts.length; i++)
        for (let j = i + 1; j < pts.length; j++) {
          const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
          const d = Math.max(Math.hypot(dx, dy), 1);
          const f = (K * K) / d;
          pts[i].vx += (dx / d) * f; pts[i].vy += (dy / d) * f;
          pts[j].vx -= (dx / d) * f; pts[j].vy -= (dy / d) * f;
        }
      for (const [a, b] of paires) {
        const dx = pts[a].x - pts[b].x, dy = pts[a].y - pts[b].y;
        const d = Math.max(Math.hypot(dx, dy), 1);
        const f = (d * d) / K;
        pts[a].vx -= (dx / d) * f; pts[a].vy -= (dy / d) * f;
        pts[b].vx += (dx / d) * f; pts[b].vy += (dy / d) * f;
      }
      for (const p of pts) {
        const d = Math.max(Math.hypot(p.vx, p.vy), 1);
        const pas = Math.min(d, 60 * t + 2);
        p.x += (p.vx / d) * pas; p.y += (p.vy / d) * pas;
      }
    }
    const noeuds: Node[] = nommees.map((e, i) => {
      const k = e.kind;
      return {
        id: e.id,
        position: { x: pts[i].x * 1.25, y: pts[i].y },
        data: { label: `${entityLabel(e)}` },
        style: {
          background: "#fffdf8",
          border: `2px solid ${COULEURS[k]}`,
          borderRadius: k === "character" ? 999 : k === "place" ? 6 : 14,
          color: "#1c1917",
          fontSize: 15,
          fontWeight: 600,
          padding: "8px 14px",
          width: "auto",
          maxWidth: 180,
          textAlign: "center",
        },
      };
    });
    const liens: Edge[] = nommees.flatMap((e) =>
      e.links
        .filter((l) => ids.has(l.targetId))
        .map((l, i) => ({
          id: `${e.id}-${l.targetId}-${i}`,
          source: e.id,
          target: l.targetId,
          label: l.label || "est lié à",
          type: "straight",
          markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: "#78716c" },
          style: { stroke: "#78716c", strokeWidth: 1.5 },
          labelStyle: { fontSize: 13, fill: "#44403c" },
          labelBgStyle: { fill: "#fffdf8" },
        }))
    );
    return { nodes: noeuds, edges: liens };
  }, [entities]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      fitView
      fitViewOptions={{ padding: 0.04 }}
      nodesConnectable={false}
      elementsSelectable
      onNodeClick={(_, n) => onOpen(n.id)}
      minZoom={0.2}
    >
      <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="#d6d3d1" />
      <Controls showInteractive={false} />
      <MiniMap pannable zoomable />
    </ReactFlow>
  );
}

export function EntityGraph({ entities, onOpen, onClose }: Props) {
  const nbLiens = entities.reduce((s, e) => s + e.links.length, 0);
  return (
    <div role="dialog" aria-modal="true" aria-label="Graphe des fiches" className="fixed inset-0 z-[80] flex flex-col bg-stone-50">
      <div className="flex items-center gap-3 border-b border-stone-200 bg-white px-4 py-3">
        <h2 className="text-base font-bold text-stone-900">Graphe des fiches</h2>
        <p className="text-xs text-stone-600">
          {entities.length} fiches · {nbLiens} liens · clic sur une fiche pour l’ouvrir
        </p>
        <ul className="ml-auto hidden gap-3 text-xs text-stone-700 sm:flex">
          {(Object.keys(COULEURS) as EntityKind[]).map((k) => (
            <li key={k} className="flex items-center gap-1">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 border-2"
                style={{ borderColor: COULEURS[k], borderRadius: k === "character" ? 999 : k === "place" ? 2 : 6 }}
              />
              {ENTITY_KINDS[k].plural}
            </li>
          ))}
        </ul>
        <button type="button" onClick={onClose} aria-label="Fermer le graphe" className="rounded-lg p-2 text-stone-700 hover:bg-stone-100">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="min-h-0 flex-1">
        <ReactFlowProvider>
          <Graphe entities={entities} onOpen={onOpen} />
        </ReactFlowProvider>
      </div>
    </div>
  );
}
