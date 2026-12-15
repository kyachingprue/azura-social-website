'use client';

import {Minus, Plus, RotateCcw} from 'lucide-react';
import {useState} from 'react';

export interface RegionalNodeMetric {
  region: string;
  usersShare: number;
  latencyMs: number;
  uptimePct: number;
  storageTb: number;
}

interface RegionalTrafficMapProps {
  nodes: RegionalNodeMetric[];
  selectedRegion: string | null;
  onSelectRegion: (region: string) => void;
}

interface PinCoordinate {
  x: number;
  y: number;
  shortLabel: string;
  color: string;
}

const REGION_COORDS: Record<string, PinCoordinate> = {
  'US-West (Portland)': {x: 84, y: 74, shortLabel: 'US-W', color: '#2563EB'},
  'US-East (Virginia)': {x: 118, y: 79, shortLabel: 'US-E', color: '#10B981'},
  'EU-Central (Frankfurt)': {x: 214, y: 66, shortLabel: 'EU-C', color: '#F59E0B'},
  'AP-Northeast (Tokyo)': {x: 332, y: 80, shortLabel: 'AP-NE', color: '#06B6D4'},
};

export function RegionalTrafficMap({
  nodes,
  selectedRegion,
  onSelectRegion,
}: RegionalTrafficMapProps) {
  const [zoom, setZoom] = useState(1);

  const activeNode =
    nodes.find((n) => n.region === selectedRegion) ?? nodes[0] ?? null;

  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200/90 bg-slate-50/90 p-3 dark:border-slate-800 dark:bg-[#060D1B]">
      {/* Zoom controls (top-left like reference design) */}
      <div className="absolute top-2.5 left-2.5 z-10 flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white/95 shadow-xs dark:border-slate-700 dark:bg-[#0B1426]/95">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
          aria-label="Zoom in map"
          className="flex h-6 w-6 items-center justify-center text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300 transition-colors cursor-pointer"
        >
          <Plus className="h-3 w-3" />
        </button>
        <div className="h-px bg-slate-200 dark:bg-slate-700" />
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
          aria-label="Zoom out map"
          className="flex h-6 w-6 items-center justify-center text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300 transition-colors cursor-pointer"
        >
          <Minus className="h-3 w-3" />
        </button>
        {zoom > 1 && (
          <>
            <div className="h-px bg-slate-200 dark:bg-slate-700" />
            <button
              type="button"
              onClick={() => setZoom(1)}
              aria-label="Reset map zoom"
              className="flex h-6 w-6 items-center justify-center text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-2.5 w-2.5" />
            </button>
          </>
        )}
      </div>

      {/* Stylized vector world silhouette */}
      <div className="flex h-44 w-full items-center justify-center overflow-hidden">
        <svg
          viewBox="0 0 400 200"
          role="img"
          aria-label="Global edge traffic distribution map"
          className="h-full w-full transition-transform duration-200"
          style={{transform: `scale(${zoom})`, transformOrigin: 'center center'}}
        >
          {/* Subtle lat/long grid */}
          <g stroke="currentColor" className="text-slate-200/70 dark:text-slate-800/70" strokeWidth="0.5" strokeDasharray="2 3">
            <line x1="20" y1="60" x2="380" y2="60" />
            <line x1="20" y1="100" x2="380" y2="100" />
            <line x1="20" y1="140" x2="380" y2="140" />
            <line x1="120" y1="20" x2="120" y2="180" />
            <line x1="210" y1="20" x2="210" y2="180" />
            <line x1="300" y1="20" x2="300" y2="180" />
          </g>

          {/* Continents silhouette */}
          <g className="fill-slate-300/80 dark:fill-slate-700/70">
            {/* North America */}
            <path d="M44 46 L112 40 L138 56 L128 84 L106 94 L95 104 L76 92 L58 76 Z" />
            {/* Greenland */}
            <path d="M138 24 L164 22 L158 40 L138 38 Z" />
            {/* South America */}
            <path d="M104 110 L132 114 L144 134 L128 168 L112 174 L104 144 Z" />
            {/* Europe */}
            <path d="M188 46 L236 42 L248 64 L224 78 L194 74 L184 62 Z" />
            {/* Africa */}
            <path d="M188 86 L232 86 L248 112 L234 152 L208 158 L196 124 L182 104 Z" />
            {/* Asia */}
            <path d="M244 40 L338 44 L360 66 L342 96 L312 106 L282 100 L256 84 L242 64 Z" />
            {/* Japan / Islands */}
            <path d="M332 72 L344 74 L338 92 L328 88 Z" />
            {/* Australia */}
            <path d="M306 128 L346 126 L354 152 L322 158 L302 146 Z" />
          </g>

          {/* Network links between active edge clusters */}
          <g stroke="#3B82F6" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="3 3" fill="none">
            <path d="M84 74 Q 150 45 214 66" />
            <path d="M118 79 Q 166 56 214 66" />
            <path d="M214 66 Q 274 52 332 80" />
          </g>

          {/* Interactive Regional Nodes */}
          {nodes.map((node) => {
            const coord = REGION_COORDS[node.region];
            if (!coord) return null;
            const isSelected = activeNode?.region === node.region;

            return (
              <g
                key={node.region}
                onClick={() => onSelectRegion(node.region)}
                className="cursor-pointer"
              >
                <circle
                  cx={coord.x}
                  cy={coord.y}
                  r={isSelected ? 13 : 9}
                  fill={coord.color}
                  fillOpacity={isSelected ? 0.24 : 0.14}
                />
                <circle
                  cx={coord.x}
                  cy={coord.y}
                  r={isSelected ? 5.5 : 4}
                  fill={coord.color}
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected node summary footer */}
      {activeNode && (
        <div className="mt-1 flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-[11px] dark:border-slate-800 dark:bg-[#0B1426]">
          <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
            {activeNode.region}
          </span>
          <span className="shrink-0 font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {activeNode.usersShare}% · {activeNode.latencyMs}ms · {activeNode.storageTb}TB
          </span>
        </div>
      )}
    </div>
  );
}
