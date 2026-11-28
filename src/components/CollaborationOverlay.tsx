import { useViewport } from "@xyflow/react";
import { CollabUser } from "@/types/escape-game";

type CollaborationOverlayProps = {
  peers: CollabUser[];
};

// Les curseurs sont échangés en coordonnées de la toile : chacun les voit au
// bon endroit quelle que soit la taille de sa fenêtre, son zoom ou son décalage.
export function CollaborationOverlay({ peers }: CollaborationOverlayProps) {
  const { x: panX, y: panY, zoom } = useViewport();
  const visible = peers.filter((p) => p.x !== null && p.y !== null);
  if (visible.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden="true">
      {visible.map((peer) => (
        <div
          key={peer.id}
          className="absolute top-0 left-0 transition-transform duration-100 ease-out will-change-transform"
          style={{
            transform: `translate3d(${(peer.x as number) * zoom + panX}px, ${(peer.y as number) * zoom + panY}px, 0)`,
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="drop-shadow-sm">
            <path
              d="M3 3L10.07 19.97L12.58 12.58L19.97 10.07L3 3Z"
              fill={peer.color}
              stroke="#ffffff"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>

          <div
            className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold text-white shadow-md -mt-1 ml-3 select-none whitespace-nowrap"
            style={{ backgroundColor: peer.color }}
          >
            <span>{peer.name}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
