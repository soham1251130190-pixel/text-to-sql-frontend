import React, { useMemo, useRef, useState } from 'react';
import { KeyRound, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { JoinEdge, TableCard } from '../../types/api';

interface ErDiagramProps {
  tables: Record<string, TableCard>;
  edges: JoinEdge[];
  selectedTable: string;
  onSelectTable: (name: string) => void;
}

interface Pos {
  x: number;
  y: number;
}

const INITIAL_POSITIONS: Record<string, Pos> = {
  outlets: { x: 420, y: 210 },
  group_loans: { x: 40, y: 30 },
  individual_loans: { x: 40, y: 340 },
  outlet_targets: { x: 790, y: 40 },
  overdue_daily: { x: 790, y: 230 },
  staff: { x: 420, y: 460 },
  staff_attendance: { x: 790, y: 450 },
};

const NODE_WIDTH = 230;
const NODE_HEADER_H = 34;
const ROW_H = 22;

export const ErDiagram: React.FC<ErDiagramProps> = ({
  tables,
  edges,
  selectedTable,
  onSelectTable,
}) => {
  const [positions, setPositions] = useState<Record<string, Pos>>(INITIAL_POSITIONS);
  const [zoom, setZoom] = useState(0.92);
  const [dragging, setDragging] = useState<{
    table: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const connectedTables = useMemo(() => {
    const set = new Set<string>([selectedTable]);
    edges.forEach((e) => {
      if (e.from_table === selectedTable) set.add(e.to_table);
      if (e.to_table === selectedTable) set.add(e.from_table);
    });
    return set;
  }, [edges, selectedTable]);

  // Deduplicate visual edges between the same pair of tables for cleaner SVG paths,
  // while listing all join columns in the edge label.
  const groupedEdges = useMemo(() => {
    const map = new Map<string, { from: string; to: string; labels: string[]; isSelf: boolean }>();
    edges.forEach((e) => {
      const key = `${e.from_table}->${e.to_table}`;
      const existing = map.get(key);
      const colLabel = `${e.from_column} = ${e.to_column}`;
      if (existing) {
        if (!existing.labels.includes(colLabel)) existing.labels.push(colLabel);
      } else {
        map.set(key, {
          from: e.from_table,
          to: e.to_table,
          labels: [colLabel],
          isSelf: e.from_table === e.to_table,
        });
      }
    });
    return Array.from(map.values());
  }, [edges]);

  const handlePointerDown = (table: string, e: React.PointerEvent) => {
    e.stopPropagation();
    onSelectTable(table);
    const pos = positions[table] ?? { x: 100, y: 100 };
    setDragging({
      table,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const dx = (e.clientX - dragging.startX) / zoom;
    const dy = (e.clientY - dragging.startY) / zoom;
    setPositions((prev) => ({
      ...prev,
      [dragging.table]: {
        x: Math.max(10, Math.round(dragging.origX + dx)),
        y: Math.max(10, Math.round(dragging.origY + dy)),
      },
    }));
  };

  const handlePointerUp = () => {
    setDragging(null);
  };

  const tableList = Object.values(tables);

  const getNodeHeight = (t: TableCard) => {
    const keyCols = t.columns.filter((c) => c.is_key || t.key_columns.includes(c.name));
    const shown = Math.min(Math.max(keyCols.length, 3), 6);
    return NODE_HEADER_H + shown * ROW_H + 10;
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Interactive Entity-Relationship Diagram (7 Tables · 15 Logical Joins)
          </h3>
          <p className="text-xs text-slate-500">
            Drag tables to rearrange, click to highlight connected tables. Logical relationships only — no declared PostgreSQL FK constraints.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.55, +(z - 0.1).toFixed(2)))}
            className="rounded border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
            title="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="w-12 text-center font-mono text-xs text-slate-600">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.4, +(z + 0.1).toFixed(2)))}
            className="rounded border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
            title="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPositions(INITIAL_POSITIONS);
              setZoom(0.92);
            }}
            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="relative h-[560px] w-full overflow-auto bg-slate-50/70"
      >
        <div
          style={{
            width: 1120,
            height: 650,
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
          }}
          className="relative"
        >
          {/* SVG Edges */}
          <svg
            width={1120}
            height={650}
            className="pointer-events-none absolute inset-0"
          >
            <defs>
              <marker
                id="arrow-muted"
                markerWidth="8"
                markerHeight="6"
                refX="7"
                refY="3"
                orient="auto"
              >
                <polygon points="0 0, 8 3, 0 6" fill="#94a3b8" />
              </marker>
              <marker
                id="arrow-active"
                markerWidth="8"
                markerHeight="6"
                refX="7"
                refY="3"
                orient="auto"
              >
                <polygon points="0 0, 8 3, 0 6" fill="#2563eb" />
              </marker>
            </defs>

            {groupedEdges.map((edge, i) => {
              const fromPos = positions[edge.from] ?? { x: 0, y: 0 };
              const toPos = positions[edge.to] ?? { x: 0, y: 0 };
              const fromTable = tables[edge.from];
              const toTable = tables[edge.to];
              if (!fromTable || !toTable) return null;

              const isActive =
                edge.from === selectedTable || edge.to === selectedTable;

              if (edge.isSelf) {
                const sx = fromPos.x + NODE_WIDTH;
                const sy = fromPos.y + 30;
                const path = `M ${sx} ${sy} C ${sx + 55} ${sy - 30}, ${sx + 55} ${sy + 55}, ${sx} ${sy + 35}`;
                return (
                  <g key={i}>
                    <path
                      d={path}
                      fill="none"
                      stroke={isActive ? '#2563eb' : '#cbd5e1'}
                      strokeWidth={isActive ? 2 : 1.4}
                      markerEnd={isActive ? 'url(#arrow-active)' : 'url(#arrow-muted)'}
                    />
                    {isActive && (
                      <text
                        x={sx + 48}
                        y={sy + 14}
                        className="fill-blue-700 font-mono text-[10px] font-semibold"
                      >
                        manager_id = staff_no
                      </text>
                    )}
                  </g>
                );
              }

              const x1 = fromPos.x + NODE_WIDTH / 2;
              const y1 = fromPos.y + getNodeHeight(fromTable) / 2;
              const x2 = toPos.x + NODE_WIDTH / 2;
              const y2 = toPos.y + getNodeHeight(toTable) / 2;
              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2;

              return (
                <g key={i}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isActive ? '#2563eb' : '#cbd5e1'}
                    strokeWidth={isActive ? 2 : 1.25}
                    strokeDasharray={isActive ? undefined : '4 3'}
                    markerEnd={isActive ? 'url(#arrow-active)' : 'url(#arrow-muted)'}
                  />
                  {isActive && (
                    <g transform={`translate(${mx}, ${my})`}>
                      <rect
                        x={-72}
                        y={-10}
                        width={144}
                        height={18}
                        rx={4}
                        fill="#eff6ff"
                        stroke="#bfdbfe"
                      />
                      <text
                        textAnchor="middle"
                        y={3}
                        className="fill-blue-800 font-mono text-[9.5px] font-medium"
                      >
                        {edge.labels[0]}
                        {edge.labels.length > 1 ? ` (+${edge.labels.length - 1})` : ''}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Table Nodes */}
          {tableList.map((table) => {
            const pos = positions[table.name] ?? { x: 40, y: 40 };
            const isSelected = table.name === selectedTable;
            const isConnected = connectedTables.has(table.name);
            const keyCols = table.columns
              .filter((c) => c.is_key || table.key_columns.includes(c.name))
              .slice(0, 6);

            return (
              <div
                key={table.name}
                style={{
                  left: pos.x,
                  top: pos.y,
                  width: NODE_WIDTH,
                }}
                onClick={() => onSelectTable(table.name)}
                className={`absolute select-none overflow-hidden rounded-md border bg-white shadow-sm transition-shadow ${
                  isSelected
                    ? 'z-20 border-blue-600 ring-2 ring-blue-500/25'
                    : isConnected
                      ? 'z-10 border-teal-400'
                      : 'z-0 border-slate-300 opacity-85'
                }`}
              >
                <div
                  onPointerDown={(e) => handlePointerDown(table.name, e)}
                  className={`flex cursor-grab items-center justify-between px-3 py-2 text-xs font-semibold active:cursor-grabbing ${
                    isSelected
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-900 text-slate-100'
                  }`}
                >
                  <span className="font-mono">{table.name}</span>
                  <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px]">
                    {table.column_count} cols
                  </span>
                </div>
                <div className="divide-y divide-slate-100 px-2.5 py-1 text-[11px]">
                  {keyCols.map((col) => (
                    <div
                      key={col.name}
                      className="flex items-center justify-between py-1 text-slate-700"
                    >
                      <span className="flex items-center gap-1 font-mono font-medium">
                        <KeyRound className="h-3 w-3 text-amber-500" />
                        {col.name}
                      </span>
                      <span className="text-[10px] text-slate-400">{col.type}</span>
                    </div>
                  ))}
                  {table.columns.length > keyCols.length && (
                    <div className="py-1 text-center text-[10px] text-slate-400">
                      +{table.columns.length - keyCols.length} more columns
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
