import { useId, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref } from 'react';
import type { Wire } from '../types';
import { hangingCablePath, wireColor } from './standArt';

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
  variant = 'plain',
  wirePath,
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
  /** `bench` draws hanging cables and metal sockets. Other labs stay on `plain`. */
  variant?: 'plain' | 'bench';
  /** Bench only: custom cable routing. Defaults to a sagging quadratic curve. */
  wirePath?: (a: StandTerminal, b: StandTerminal, id: string) => string;
}) {
  const pos = new Map(terminals.map((t) => [t.id, t]));
  const uid = useId().replace(/:/g, '');
  const [vx, vy, vw, vh] = viewBox.split(/[\s,]+/).map(Number);
  const bench = variant === 'bench';
  const armed = Boolean(selectedTerminal);

  // Enlarged touch targets must not overlap: shrink each socket's hit ellipse
  // on whichever axis is needed until every pair of boxes is clear.
  const HIT_MAX = 30;
  const HIT_MIN = 8;
  const hitRx = terminals.map(() => HIT_MAX);
  const hitRy = terminals.map(() => HIT_MAX);
  for (let iter = 0; iter < 16; iter += 1) {
    let changed = false;
    for (let i = 0; i < terminals.length; i += 1) {
      for (let j = i + 1; j < terminals.length; j += 1) {
        const dx = Math.abs(terminals[i].x - terminals[j].x);
        const dy = Math.abs(terminals[i].y - terminals[j].y);
        if (dx >= hitRx[i] + hitRx[j] || dy >= hitRy[i] + hitRy[j]) continue;
        const needX = hitRx[i] + hitRx[j] - dx;
        const needY = hitRy[i] + hitRy[j] - dy;
        const useX = dx < 1 ? false : dy < 1 ? true : needX <= needY;
        const dist = useX ? dx : dy;
        if (dist < 1) continue;
        const radii = useX ? hitRx : hitRy;
        const k = Math.min(1, (0.9 * dist) / (radii[i] + radii[j]));
        const ni = Math.max(HIT_MIN, radii[i] * k);
        const nj = Math.max(HIT_MIN, radii[j] * k);
        if (ni !== radii[i] || nj !== radii[j]) {
          radii[i] = ni;
          radii[j] = nj;
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
  return (
    <svg
      ref={svgRef}
      className={bench ? 'stand-svg stand-svg-bench' : 'stand-svg'}
      viewBox={viewBox}
      onClick={(e) => {
        if (e.target === e.currentTarget) onSvgClick?.();
      }}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerLeave}
    >
      {bench ? (
        <g pointerEvents="none">
          <defs>
            <linearGradient id={`${uid}-panel`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#e7edf2" />
              <stop offset="1" stopColor="#c5ced6" />
            </linearGradient>
            <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f4f7fa" />
              <stop offset="0.45" stopColor="#9aa6b2" />
              <stop offset="1" stopColor="#5c6770" />
            </linearGradient>
            <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#1b242c" floodOpacity="0.28" />
            </filter>
          </defs>
          <rect x={vx} y={vy} width={vw} height={vh} fill={`url(#${uid}-panel)`} />
          <rect x={vx + 10} y={vy + 10} width={vw - 20} height={vh - 20} rx={16} fill="none" stroke="#f7fafc" strokeOpacity="0.7" />
          <rect x={vx + 12} y={vy + 12} width={vw - 24} height={vh - 24} rx={14} fill="none" stroke="#8b97a3" strokeOpacity="0.55" />
        </g>
      ) : null}
      {children}
      {wires.map((w) => {
        const a = pos.get(w.a);
        const b = pos.get(w.b);
        if (!a || !b) return null;
        const remove = (e: { stopPropagation: () => void }) => {
          e.stopPropagation();
          onWireClick?.(w.id);
        };
        if (!bench) {
          return (
            <line
              key={w.id}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              className="wire-line"
              onClick={remove}
            />
          );
        }
        const d = wirePath ? wirePath(a, b, w.id) : hangingCablePath(a.x, a.y, b.x, b.y);
        const color = wireColor(w.id);
        return (
          <g key={w.id} className="wire-cable" onClick={remove}>
            <path d={d} className="wire-shadow" />
            <path d={d} className="wire-hit" />
            <path d={d} stroke={color} className="wire-sheath" />
            <circle cx={a.x} cy={a.y} r={5.5} fill={color} className="wire-plug" />
            <circle cx={b.x} cy={b.y} r={5.5} fill={color} className="wire-plug" />
          </g>
        );
      })}
      {terminals.map((t, i) => {
        const selected = selectedTerminal === t.id;
        const ready = armed && !selected;
        if (!bench) {
          return (
            <g key={t.id} onClick={(e) => { e.stopPropagation(); onTerminalClick(t.id); }}>
              <circle
                data-testid={`term-${t.id}`}
                cx={t.x}
                cy={t.y}
                r={7}
                className={`terminal ${selected ? 'selected' : ''}`}
              />
              <text x={t.x} y={t.y - 12} textAnchor="middle" className="terminal-label">
                {t.label}
              </text>
            </g>
          );
        }
        return (
          <g
            key={t.id}
            className={`socket ${selected ? 'selected' : ''} ${ready ? 'ready' : ''}`}
            onClick={(e) => { e.stopPropagation(); onTerminalClick(t.id); }}
          >
            <circle cx={t.x} cy={t.y} r={9} fill={`url(#${uid}-metal)`} className="socket-rim" filter={`url(#${uid}-soft)`} />
            <circle cx={t.x} cy={t.y} r={3.4} className="socket-hole" />
            <text x={t.x} y={t.y - 16} textAnchor="middle" className="terminal-label">
              {t.label}
            </text>
            <ellipse data-testid={`term-${t.id}`} cx={t.x} cy={t.y} rx={hitRx[i]} ry={hitRy[i]} className="socket-hit" />
          </g>
        );
      })}
      {overlay}
    </svg>
  );
}
