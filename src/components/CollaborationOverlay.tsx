import { CollabUser } from "@/types/escape-game";

type CollaborationOverlayProps = {
  peers: CollabUser[];
};

export function CollaborationOverlay({ peers }: CollaborationOverlayProps) {
  if (peers.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {peers.map((peer) => (
        <div
          key={peer.id}
          className="absolute top-0 left-0 transition-transform duration-75 ease-out will-change-transform"
          style={{
            transform: `translate3d(${peer.x}px, ${peer.y}px, 0)`,
          }}
        >
          {/* Cursor SVG Arrow */}
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            className="drop-shadow-sm"
          >
            <path
              d="M3 3L10.07 19.97L12.58 12.58L19.97 10.07L3 3Z"
              fill={peer.color}
              stroke="#ffffff"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>

          {/* User Name Tag */}
          <div
            className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold text-white shadow-md -mt-1 ml-3 select-none whitespace-nowrap"
            style={{ backgroundColor: peer.color }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-white/80 animate-pulse" />
            <span>{peer.name}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
