import { StoryEntity } from "@/types/escape-game";
import { ENTITY_KINDS } from "@/data/story-schema";
import { entityLabel } from "@/utils/story";

type RelationMapProps = {
  entities: StoryEntity[];
  onOpen: (id: string) => void;
};

const COLORS = { character: "#b45309", place: "#0369a1", item: "#047857" } as const;

// Carte des relations : fiches placées en cercle, liens fléchés. Les types se
// distinguent par la forme (rond, carré, losange), pas seulement par la couleur.
export function RelationMap({ entities, onOpen }: RelationMapProps) {
  const named = entities.filter((e) => e.name.trim());
  if (named.length < 2) {
    return (
      <p className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-4 text-sm text-stone-600">
        Créez au moins deux fiches nommées pour voir leurs relations sur une carte.
      </p>
    );
  }

  const radius = Math.min(150, 60 + named.length * 14);
  const pos = new Map(
    named.map((e, i) => {
      const angle = (2 * Math.PI * i) / named.length - Math.PI / 2;
      return [e.id, { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius * 0.8 }];
    })
  );

  const edges = named.flatMap((e) =>
    e.links
      .filter((l) => pos.has(l.targetId))
      .map((l, i) => ({ key: `${e.id}-${l.targetId}-${i}`, from: pos.get(e.id)!, to: pos.get(l.targetId)!, label: l.label }))
  );

  return (
    <svg
      viewBox="-240 -170 480 340"
      role="group"
      aria-label="Carte des relations entre les fiches"
      className="h-auto w-full rounded-2xl border border-stone-200 bg-white"
    >
      <defs>
        <marker id="rel-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#78716c" />
        </marker>
      </defs>

      {edges.map((edge) => {
        const dx = edge.to.x - edge.from.x;
        const dy = edge.to.y - edge.from.y;
        const len = Math.hypot(dx, dy) || 1;
        // On raccourcit le trait pour qu’il s’arrête au bord des formes
        const sx = edge.from.x + (dx / len) * 24;
        const sy = edge.from.y + (dy / len) * 24;
        const ex = edge.to.x - (dx / len) * 28;
        const ey = edge.to.y - (dy / len) * 28;
        return (
          <g key={edge.key}>
            <line x1={sx} y1={sy} x2={ex} y2={ey} stroke="#78716c" strokeWidth="1.5" markerEnd="url(#rel-arrow)" />
            {edge.label && (
              <text
                x={(sx + ex) / 2}
                y={(sy + ey) / 2 - 4}
                textAnchor="middle"
                fontSize="11"
                fill="#44403c"
                stroke="#ffffff"
                strokeWidth="4"
                paintOrder="stroke"
              >
                {edge.label.length > 18 ? `${edge.label.slice(0, 17)}…` : edge.label}
              </text>
            )}
          </g>
        );
      })}

      {named.map((e) => {
        const p = pos.get(e.id)!;
        const color = COLORS[e.kind];
        const name = entityLabel(e);
        return (
          <g
            key={e.id}
            role="button"
            tabIndex={0}
            aria-label={`${ENTITY_KINDS[e.kind].label} ${name}, ${e.links.length} lien${e.links.length > 1 ? "s" : ""}. Ouvrir la fiche.`}
            onClick={() => onOpen(e.id)}
            onKeyDown={(ev) => {
              if (ev.key === "Enter" || ev.key === " ") {
                ev.preventDefault();
                onOpen(e.id);
              }
            }}
            className="cursor-pointer outline-none [&:focus-visible>.shape]:stroke-[4] [&:focus-visible>.shape]:stroke-stone-900"
            transform={`translate(${p.x} ${p.y})`}
          >
            {e.kind === "character" && <circle className="shape" r="22" fill={color} stroke="#fff" strokeWidth="2" />}
            {e.kind === "place" && <rect className="shape" x="-22" y="-22" width="44" height="44" rx="8" fill={color} stroke="#fff" strokeWidth="2" />}
            {e.kind === "item" && <rect className="shape" x="-18" y="-18" width="36" height="36" rx="4" fill={color} stroke="#fff" strokeWidth="2" transform="rotate(45)" />}
            <text textAnchor="middle" dy="5" fontSize="14" fontWeight="700" fill="#fff">
              {name[0]?.toUpperCase()}
            </text>
            <text y="40" textAnchor="middle" fontSize="12" fontWeight="600" fill="#1c1917" stroke="#fff" strokeWidth="4" paintOrder="stroke">
              {name.length > 16 ? `${name.slice(0, 15)}…` : name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
