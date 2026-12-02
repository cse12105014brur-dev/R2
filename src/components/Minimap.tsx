import { useMemo } from 'react';
import { MinimapPoint, RacerMinimapPos } from '../game/types';

interface MinimapProps {
  points: MinimapPoint[];
  racers: RacerMinimapPos[];
  circuitName: string;
}

export function Minimap({ points, racers, circuitName }: MinimapProps) {
  const layout = useMemo(() => {
    if (points.length === 0) return null;
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const p of points) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    const pad = 26;
    const width = Math.max(1, maxX - minX);
    const height = Math.max(1, maxZ - minZ);
    const scale = Math.min((156 - pad * 2) / width, (132 - pad * 2) / height);
    const offsetX = (156 - width * scale) * 0.5 - minX * scale;
    const offsetY = (132 - height * scale) * 0.5 - minZ * scale;

    // Flip X so +X (left) maps cleanly to screen right/left relative to north-up
    const mapCoord = (x: number, z: number) => ({
      sx: 156 - (x * scale + offsetX),
      sy: 132 - (z * scale + offsetY),
    });

    const d =
      points
        .map((p, idx) => {
          const { sx, sy } = mapCoord(p.x, p.z);
          return `${idx === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`;
        })
        .join(' ') + ' Z';

    const start = mapCoord(points[0].x, points[0].z);
    return { d, mapCoord, start };
  }, [points]);

  if (!layout) return null;

  return (
    <div className="bg-[#0a0e16]/85 border border-white/12 rounded-xl p-3 w-[180px] select-none pointer-events-none">
      <div className="flex items-center justify-between text-[11px] font-medium text-slate-400 mb-1.5 px-0.5">
        <span className="truncate">{circuitName}</span>
        <span className="text-slate-500">Map</span>
      </div>
      <svg viewBox="0 0 156 132" className="w-full h-[118px] overflow-visible" aria-label="Circuit map">
        {/* Track outline shadow */}
        <path
          d={layout.d}
          fill="none"
          stroke="rgba(15, 23, 42, 0.9)"
          strokeWidth="10"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {/* Road ribbon */}
        <path
          d={layout.d}
          fill="none"
          stroke="rgba(148, 163, 184, 0.55)"
          strokeWidth="5.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {/* Start / Finish gate marker */}
        <circle cx={layout.start.sx} cy={layout.start.sy} r="4" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />

        {/* Rival racers */}
        {racers
          .filter((r) => !r.isPlayer)
          .map((r) => {
            const { sx, sy } = layout.mapCoord(r.x, r.z);
            return (
              <circle
                key={r.id}
                cx={sx}
                cy={sy}
                r="4.2"
                fill={r.color}
                stroke="#0a0e16"
                strokeWidth="1.4"
              />
            );
          })}

        {/* Player chevron marker */}
        {racers
          .filter((r) => r.isPlayer)
          .map((r) => {
            const { sx, sy } = layout.mapCoord(r.x, r.z);
            const deg = (r.heading * 180) / Math.PI;
            return (
              <g key={r.id} transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)}) rotate(${deg.toFixed(1)})`}>
                <polygon
                  points="0,-7.5 5.2,5.5 0,2.8 -5.2,5.5"
                  fill="#ef4444"
                  stroke="#ffffff"
                  strokeWidth="1.4"
                />
              </g>
            );
          })}
      </svg>
    </div>
  );
}
