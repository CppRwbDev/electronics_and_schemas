import { useEffect, useRef, useState } from 'react';

export interface StandPoint {
  x: number;
  y: number;
}

const DIGIT = ['#1c1c1c', '#6b3f24', '#d32f2f', '#ef6c00', '#f6d743', '#2e7d32', '#1565c0', '#6a1b9a', '#bdbdbd', '#f7f7f7'] as const;
const GOLD = '#d4af37';
const SILVER = '#c0c0c0';

/** Four-band resistor colors for a resistance in ohms. Tolerance band is gold (5%). */
export function resistorBandColors(ohms: number): [string, string, string, string] {
  if (!(ohms > 0) || !Number.isFinite(ohms)) return [DIGIT[0], DIGIT[0], DIGIT[0], GOLD];
  const clamped = Math.min(Math.max(ohms, 0.01), 99e6);
  const exp = Math.floor(Math.log10(clamped));
  let digits = Math.round((clamped / 10 ** exp) * 10);
  let multiplier = exp - 1;
  if (digits >= 100) {
    digits = 10;
    multiplier += 1;
  }
  const d1 = Math.floor(digits / 10);
  const d2 = digits % 10;
  const mult = multiplier >= 0 && multiplier <= 9 ? DIGIT[multiplier] : multiplier === -1 ? GOLD : SILVER;
  return [DIGIT[d1]!, DIGIT[d2]!, mult, GOLD];
}

export const WIRE_COLORS = ['#c62828', '#1565c0', '#2e7d32', '#ef6c00', '#6a1b9a', '#00838f', '#c48a12', '#4e342e'] as const;

export function wireColor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 33 + id.charCodeAt(i)) >>> 0;
  return WIRE_COLORS[hash % WIRE_COLORS.length]!;
}

/** Hanging cable from (x1,y1) to (x2,y2). Sag grows with length and always droops downward. */
export function hangingCablePath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const sag = Math.min(54, Math.max(12, len * 0.16));
  let nx = -dy / len;
  let ny = dx / len;
  if (ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  const cx = (x1 + x2) / 2 + nx * sag;
  const cy = (y1 + y2) / 2 + ny * sag;
  return `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
}

export interface CableObstacle {
  x: number;
  y: number;
  r: number;
}

export interface CableRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function quadPoint(p0: StandPoint, c: StandPoint, p1: StandPoint, t: number): StandPoint {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * c.x + t * t * p1.x,
    y: u * u * p0.y + 2 * u * t * c.y + t * t * p1.y,
  };
}

/**
 * Single smooth hanging curve between two points. Tries sag/shift variants and
 * picks the first that clears obstacles, never dipping below `maxY`.
 */
export function cablePath(
  a: StandPoint,
  b: StandPoint,
  opts: { obstacles?: CableObstacle[]; rects?: CableRect[]; maxY?: number } = {},
): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const baseSag = Math.min(54, Math.max(12, len * 0.16));
  let nx = -dy / len;
  let ny = dx / len;
  if (ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  const tx = dx / len;
  const ty = dy / len;
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const limit = opts.maxY ?? Number.POSITIVE_INFINITY;
  const obstacles = opts.obstacles ?? [];
  const rects = opts.rects ?? [];

  const violations = (c: StandPoint) => {
    let bad = 0;
    for (let i = 0; i <= 160; i += 1) {
      const p = quadPoint(a, c, b, i / 160);
      if (p.y > limit) bad += 1;
      for (const o of obstacles) {
        if (Math.hypot(p.x - o.x, p.y - o.y) < o.r) {
          bad += 1;
          break;
        }
      }
      for (const r of rects) {
        if (p.x > r.x0 && p.x < r.x1 && p.y > r.y0 && p.y < r.y1) {
          bad += 1;
          break;
        }
      }
    }
    return bad;
  };

  const sags = [baseSag, baseSag * 0.45, baseSag * 1.5, -baseSag * 0.35];
  const shifts = [0, 70, -70, 140, -140, 220, -220];
  let best: StandPoint | null = null;
  let bestScore = Number.POSITIVE_INFINITY;
  for (const s of sags) {
    for (const sh of shifts) {
      const c = { x: mx + nx * s + tx * sh, y: my + ny * s + ty * sh };
      const score = violations(c);
      if (score < bestScore) {
        bestScore = score;
        best = c;
        if (score === 0) return `M ${a.x} ${a.y} Q ${c.x} ${c.y} ${b.x} ${b.y}`;
      }
    }
  }
  const c = best ?? { x: mx + nx * baseSag, y: my + ny * baseSag };
  return `M ${a.x} ${a.y} Q ${c.x} ${c.y} ${b.x} ${b.y}`;
}

function useSmoothed(value: number): number {
  const [shown, setShown] = useState(value);
  const shownRef = useRef(value);
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const current = shownRef.current;
      const next = current + (value - current) * 0.22;
      if (Math.abs(value - next) < Math.max(Math.abs(value) * 0.02, 1e-9)) {
        shownRef.current = value;
        setShown(value);
        return;
      }
      shownRef.current = next;
      setShown(next);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}

export function AxialResistor({
  x,
  y,
  width = 148,
  ohms,
  caption,
  value,
}: {
  x: number;
  y: number;
  width?: number;
  ohms: number;
  caption: string;
  value: string;
}) {
  const bands = resistorBandColors(ohms);
  const bodyW = width * 0.62;
  const bodyX = x - bodyW / 2;
  return (
    <g className="art-resistor" pointerEvents="none">
      <line x1={x - width / 2} y1={y} x2={x + width / 2} y2={y} className="art-lead" />
      <rect x={bodyX} y={y - 16} width={bodyW} height={32} rx={8} className="art-resistor-body" />
      {bands.map((fill, i) => (
        <rect key={i} x={bodyX + 10 + i * 16} y={y - 16} width={7} height={32} fill={fill} />
      ))}
      <text x={x} y={y - 24} textAnchor="middle" className="component-label">{caption}</text>
      <text x={x} y={y + 36} textAnchor="middle" className="component-value">{value}</text>
    </g>
  );
}

export function Rheostat({
  x,
  y,
  ohms,
  min = 1,
  max = 10000,
  caption,
  value,
}: {
  x: number;
  y: number;
  ohms: number;
  min?: number;
  max?: number;
  caption: string;
  value: string;
}) {
  const span = Math.log(max) - Math.log(min);
  const t = Math.max(0, Math.min(1, (Math.log(Math.max(ohms, min)) - Math.log(min)) / span));
  const angle = -130 + t * 260;
  return (
    <g className="art-rheostat" pointerEvents="none">
      <rect x={x - 78} y={y - 28} width={156} height={56} rx={10} className="art-case" />
      {Array.from({ length: 11 }, (_, i) => (
        <line key={i} x1={x - 58 + i * 8} y1={y - 14} x2={x - 50 + i * 8} y2={y + 14} className="art-winding" />
      ))}
      <line x1={x - 62 + t * 88} y1={y - 22} x2={x - 48 + t * 88} y2={y + 8} className="art-wiper" />
      <g transform={`translate(${x + 62} ${y}) rotate(${angle})`}>
        <circle r={16} className="art-knob" />
        <rect x={-2} y={-14} width={4} height={12} rx={1} fill="#f4f1ea" />
      </g>
      <text x={x - 8} y={y - 36} textAnchor="middle" className="component-label">{caption}</text>
      <text x={x - 8} y={y + 46} textAnchor="middle" className="component-value">{value}</text>
    </g>
  );
}

export function DcSource({
  x,
  y,
  volts,
  maxVolts,
  caption,
}: {
  x: number;
  y: number;
  volts: number;
  maxVolts: number;
  caption: string;
}) {
  const t = Math.max(0, Math.min(1, maxVolts > 0 ? volts / maxVolts : 0));
  const angle = -120 + t * 240;
  return (
    <g className="art-source" pointerEvents="none">
      <rect x={x} y={y} width={120} height={120} rx={12} className="art-case" />
      <rect x={x + 8} y={y + 8} width={104} height={104} rx={8} className="art-case-inset" />
      <text x={x + 22} y={y + 30} className="component-label">+</text>
      <text x={x + 22} y={y + 50} className="component-label">−</text>
      <g transform={`translate(${x + 80} ${y + 56}) rotate(${angle})`}>
        <circle r={25} className="art-knob" />
        <rect x={-2.5} y={-21} width={5} height={14} rx={1.5} fill="#f4f1ea" />
      </g>
      <rect x={x + 12} y={y + 84} width={96} height={26} rx={5} className="art-lcd" />
      <text x={x + 60} y={y + 102} textAnchor="middle" className="art-lcd-text">{volts.toFixed(2)} V</text>
      <text x={x + 60} y={y + 136} textAnchor="middle" className="component-value">{caption}</text>
    </g>
  );
}

export function AnalogMeter({
  x,
  y,
  amperes,
  caption,
  readout,
}: {
  x: number;
  y: number;
  amperes: number;
  caption: string;
  readout: string;
}) {
  const fullScale = 200e-6;
  const smoothed = useSmoothed(Number.isFinite(amperes) ? amperes : 0);
  const clamped = Math.max(-1, Math.min(1, smoothed / fullScale));
  const angle = clamped * 62;
  const cx = x + 70;
  const cy = y + 80;
  const dialR = 38;
  const scalePos = (deg: number, r: number) => ({
    x: cx + Math.sin((deg * Math.PI) / 180) * r,
    y: cy - Math.cos((deg * Math.PI) / 180) * r,
  });
  return (
    <g className="art-meter" pointerEvents="none">
      <rect x={x} y={y} width={140} height={146} rx={12} className="art-case" />
      <rect x={x + 8} y={y + 8} width={124} height={130} rx={8} className="art-case-inset" />
      <text x={cx} y={y + 24} textAnchor="middle" className="component-label">{caption}</text>
      <circle cx={cx} cy={cy} r={dialR} className="art-dial" />
      {[-60, -30, 0, 30, 60].map((deg) => {
        const p1 = scalePos(deg, 28);
        const p2 = scalePos(deg, 36);
        return <line key={deg} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} className="art-tick" />;
      })}
      {([[-75, '−'], [0, '0'], [75, '+']] as const).map(([deg, mark]) => {
        const p = scalePos(deg, 43);
        return (
          <text key={deg} x={p.x} y={p.y + 4} textAnchor="middle" className="art-scale-label">
            {mark}
          </text>
        );
      })}
      <text x={cx} y={cy + 22} textAnchor="middle" className="component-value">µA</text>
      <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${cx}px ${cy}px` }} className="meter-needle">
        <polygon points={`${cx - 3},${cy + 8} ${cx + 3},${cy + 8} ${cx},${cy - 32}`} fill="#b71c1c" />
        <circle cx={cx} cy={cy} r={4.5} fill="#3e342c" />
      </g>
      <text x={cx} y={y + 136} textAnchor="middle" className="component-value" data-testid="meter-readout">{readout}</text>
    </g>
  );
}

export function SlideWire({
  x0,
  x1,
  y,
  label,
}: {
  x0: number;
  x1: number;
  y: number;
  label: string;
}) {
  const ticks = Array.from({ length: 11 }, (_, i) => x0 + ((x1 - x0) * i) / 10);
  return (
    <g className="art-slidewire" pointerEvents="none">
      <rect x={x0 - 16} y={y - 28} width={x1 - x0 + 32} height={64} rx={8} className="art-wood" />
      <line x1={x0} y1={y} x2={x1} y2={y} className="art-nichrome" />
      <line x1={x0} y1={y - 1.2} x2={x1} y2={y - 1.2} className="art-nichrome-sheen" />
      {ticks.map((tx, i) => (
        <g key={tx}>
          <line x1={tx} y1={y + 8} x2={tx} y2={y + (i % 5 === 0 ? 20 : 14)} className="art-tick" />
          {i % 5 === 0 ? (
            <text x={tx} y={y + 32} textAnchor="middle" className="component-value">{i * 10}</text>
          ) : null}
        </g>
      ))}
      <text x={(x0 + x1) / 2} y={y + 50} textAnchor="middle" className="component-label">{label}</text>
    </g>
  );
}

export function BusBar({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  return (
    <g pointerEvents="none">
      <rect x={x1} y={y - 6} width={x2 - x1} height={12} rx={4} className="art-bus" />
    </g>
  );
}

/** Decorative metal strap linking a panel terminal to its element. `sag` bows the strap sideways. */
export function StandLug({
  x1,
  y1,
  x2,
  y2,
  sag = 0,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  sag?: number;
}) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx + (-dy / len) * sag;
  const cy = my + (dx / len) * sag;
  const d = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
  return (
    <g className="art-lug" pointerEvents="none">
      <path d={d} className="art-lug-edge" />
      <path d={d} className="art-lug-core" />
    </g>
  );
}

/** Shared lamp for later labs. Brightness follows forward current. */
export function LedLamp({
  cx,
  cy,
  color,
  currentA,
  maxA = 0.03,
}: {
  cx: number;
  cy: number;
  color: string;
  currentA: number;
  maxA?: number;
}) {
  const forward = Math.max(0, currentA);
  const glow = Math.max(0, Math.min(1, forward / maxA));
  const lit = glow > 0.02;
  const fill = lit ? color : '#2c333c';
  const fillOpacity = lit ? 0.55 + glow * 0.45 : 1;
  return (
    <g className="art-led" pointerEvents="none">
      {lit ? <circle cx={cx} cy={cy + 14} r={20 + glow * 18} fill={color} opacity={0.16 + glow * 0.4} data-testid="led-glow" /> : null}
      <path d={`M ${cx - 32} ${cy + 18} A 32 32 0 0 0 ${cx + 32} ${cy + 18} Z`} fill={fill} opacity={fillOpacity} />
      <rect x={cx - 24} y={cy + 18} width={48} height={20} rx={6} fill={fill} opacity={fillOpacity} />
      <rect x={cx + 22} y={cy + 2} width={5} height={16} rx={2} fill={lit ? '#1c2b22' : '#445'} opacity="0.8" />
      <line x1={cx - 12} y1={cy + 38} x2={cx - 12} y2={cy + 74} className="art-lead" />
      <line x1={cx + 12} y1={cy + 38} x2={cx + 12} y2={cy + 56} className="art-lead" />
    </g>
  );
}
