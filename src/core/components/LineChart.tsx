interface Point {
  x: number;
  y: number;
}

interface Series {
  name: string;
  points: Point[];
  color?: string;
  /** Draw measured points as dots only — no connecting line. */
  dotsOnly?: boolean;
}

const COLORS = ['#1f77b4', '#d62728', '#2ca02c', '#9467bd', '#ff7f0e'];

export function LineChart({
  series,
  width = 640,
  height = 360,
  xLabel = 'x',
  yLabel = 'y',
  xMin,
  xMax,
  yMin,
  yMax,
}: {
  series: Series[];
  width?: number;
  height?: number;
  xLabel?: string;
  yLabel?: string;
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
}) {
  const all = series.flatMap((s) => s.points);
  const pad = (min: number, max: number) => {
    if (min === max) return [min - 1, max + 1];
    const d = (max - min) * 0.08;
    return [min - d, max + d];
  };
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const [x0, x1] = all.length === 0
    ? [xMin ?? 0, xMax ?? 1]
    : pad(Math.min(...xs, xMin ?? Infinity), Math.max(...xs, xMax ?? -Infinity));
  const [y0, y1] = all.length === 0
    ? [yMin ?? 0, yMax ?? 1]
    : pad(Math.min(...ys, yMin ?? Infinity), Math.max(...ys, yMax ?? -Infinity));
  const margin = { left: 56, right: 16, top: 16, bottom: 44 };
  const iw = width - margin.left - margin.right;
  const ih = height - margin.top - margin.bottom;
  const sx = (x: number) => margin.left + ((x - x0) / (x1 - x0)) * iw;
  const sy = (y: number) => margin.top + ih - ((y - y0) / (y1 - y0)) * ih;
  const ticks = (min: number, max: number, count = 5) => {
    const out: number[] = [];
    for (let i = 0; i <= count; i++) out.push(min + ((max - min) * i) / count);
    return out;
  };
  return (
    <div className="chart-scroll">
    <svg className="line-chart" viewBox={`0 0 ${width} ${height}`} role="img">
      {ticks(x0, x1).map((v) => (
        <g key={`x${v}`}>
          <line x1={sx(v)} y1={margin.top} x2={sx(v)} y2={margin.top + ih} className="grid" />
          <text x={sx(v)} y={margin.top + ih + 16} className="tick" textAnchor="middle">
            {Number(v.toPrecision(4))}
          </text>
        </g>
      ))}
      {ticks(y0, y1).map((v) => (
        <g key={`y${v}`}>
          <line x1={margin.left} y1={sy(v)} x2={margin.left + iw} y2={sy(v)} className="grid" />
          <text x={margin.left - 8} y={sy(v) + 4} className="tick" textAnchor="end">
            {Number(v.toPrecision(4))}
          </text>
        </g>
      ))}
      {series.map((s, i) =>
        s.dotsOnly ? (
          <g key={s.name}>
            {s.points.map((p, j) => (
              <circle key={j} cx={sx(p.x)} cy={sy(p.y)} r={4} fill={s.color ?? COLORS[i % COLORS.length]} />
            ))}
          </g>
        ) : (
          <polyline
            key={s.name}
            points={s.points.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ')}
            fill="none"
            stroke={s.color ?? COLORS[i % COLORS.length]}
            strokeWidth={2}
          />
        ),
      )}
      <text x={margin.left + iw / 2} y={height - 8} className="axis-label" textAnchor="middle">
        {xLabel}
      </text>
      <text x={14} y={margin.top + ih / 2} className="axis-label" textAnchor="middle" transform={`rotate(-90 14 ${margin.top + ih / 2})`}>
        {yLabel}
      </text>
    </svg>
    </div>
  );
}
