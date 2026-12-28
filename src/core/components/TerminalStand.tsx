import type { PointerEvent as ReactPointerEvent, ReactNode, Ref } from 'react';
import type { Wire } from '../types';

export interface StandTerminal {
  id: string;
  label: string;
  x: number;
  y: number;
}

export function TerminalStand({
  viewBox = '0 0 1000 620',
  terminals,
  wires,
  selectedTerminal,
  onTerminalClick,
  onWireClick,
  onSvgClick,
  onPointerMove,
  onPointerUp,
  onPointerLeave,
  svgRef,
  children,
  overlay,
}: {
  viewBox?: string;
  terminals: StandTerminal[];
  wires: Wire[];
  selectedTerminal?: string | null;
  onTerminalClick: (id: string) => void;
  onWireClick?: (id: string) => void;
  onSvgClick?: () => void;
  onPointerMove?: (e: ReactPointerEvent<SVGSVGElement>) => void;
  onPointerUp?: (e: ReactPointerEvent<SVGSVGElement>) => void;
  onPointerLeave?: (e: ReactPointerEvent<SVGSVGElement>) => void;
  svgRef?: Ref<SVGSVGElement>;
  children?: ReactNode;
  overlay?: ReactNode;
}) {
  const pos = new Map(terminals.map((t) => [t.id, t]));
  return (
    <svg
      ref={svgRef}
      className="stand-svg"
      viewBox={viewBox}
      onClick={(e) => {
        if (e.target === e.currentTarget) onSvgClick?.();
      }}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerLeave}
    >
      {children}
      {wires.map((w) => {
        const a = pos.get(w.a);
        const b = pos.get(w.b);
        if (!a || !b) return null;
        return (
          <line
            key={w.id}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            className="wire-line"
            onClick={(e) => {
              e.stopPropagation();
              onWireClick?.(w.id);
            }}
          />
        );
      })}
      {terminals.map((t) => (
        <g key={t.id} onClick={(e) => { e.stopPropagation(); onTerminalClick(t.id); }}>
          <circle
            data-testid={`term-${t.id}`}
            cx={t.x}
            cy={t.y}
            r={7}
            className={`terminal ${selectedTerminal === t.id ? 'selected' : ''}`}
          />
          <text x={t.x} y={t.y - 12} textAnchor="middle" className="terminal-label">
            {t.label}
          </text>
        </g>
      ))}
      {overlay}
    </svg>
  );
}
