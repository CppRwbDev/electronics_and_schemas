import { useEffect, useMemo, useRef, useState } from 'react';
import type { LabPageProps } from '../../core/types';
import { Button } from '../../core/components/Button';
import { DataTable } from '../../core/components/DataTable';
import { NumberInput } from '../../core/components/NumberInput';
import { Select } from '../../core/components/Select';
import { TerminalStand } from '../../core/components/TerminalStand';
import { LineChart } from '../../core/components/LineChart';
import { ReportView, useReportFields } from '../../core/components/ReportView';
import { addNoise } from '../../core/noise';
import { loadJson, saveJson } from '../../core/storage';
import {
  LC_DEFAULTS,
  average,
  experimentalLC,
  findPositivePeaks,
  measurePeriods,
  simulateLc,
  theoreticalLC,
  theoreticalPeriod,
  type LcTrace,
} from './model';

type Phase = 'idle' | 'charged' | 'running' | 'done';

interface Saved {
  sourceVoltage: number;
  speed: number;
}

function Schematic({
  t,
  phase,
  trace = null,
  shown = 0,
  sourceVoltage = 3,
}: {
  t: (k: string) => string;
  phase: Phase;
  trace?: LcTrace | null;
  shown?: number;
  sourceVoltage?: number;
}) {
  const u = Math.max(sourceVoltage, 0.1);
  // oscilloscope mapping: t in [0, durationS] -> x in [752, 948], v in [-1.15u, 1.15u] -> y in [338, 222]
  const sx = (tt: number, dur: number) => 752 + (tt / dur) * 196;
  const sy = (vv: number) => 280 - (vv / (1.15 * u)) * 58;
  const idx = trace ? Math.min(shown, trace.t.length - 1) : -1;
  const vNow = !trace ? (phase === 'charged' ? sourceVoltage : null) : trace.v[idx];
  const scopePts = (() => {
    if (!trace) {
      const y = phase === 'charged' ? sy(sourceVoltage) : sy(0);
      return `752,${y.toFixed(1)} 948,${y.toFixed(1)}`;
    }
    const dur = trace.t[trace.t.length - 1];
    const end = Math.min(idx, trace.t.length - 1);
    const parts: string[] = [];
    for (let k = 0; k <= end; k += 30) {
      parts.push(`${sx(trace.t[k], dur).toFixed(1)},${sy(trace.v[k]).toFixed(1)}`);
    }
    return parts.join(' ');
  })();
  const dot = trace && idx >= 0
    ? { x: sx(trace.t[idx], trace.t[trace.t.length - 1]), y: sy(trace.v[idx]) }
    : null;
  // capacitor plates: positive plate glows with charge, sign follows v_C
  const vCap = vNow ?? 0;
  const posFill = vCap > 0 ? Math.min(1, vCap / u) : 0;
  const negFill = vCap < 0 ? Math.min(1, -vCap / u) : 0;
  // knife switch blade target
  const blade =
    phase === 'charged' ? { x: 255, y: 300 } : phase === 'running' || phase === 'done' ? { x: 365, y: 300 } : { x: 310, y: 252 };
  return (
    <g className="lc-stand" pointerEvents="none">
      {/* contour wiring: source -> S(charge) -> tap -> C -> loop -> rail -> S(common) -> source(-) */}
      <g stroke="#33415c" strokeWidth="3" fill="none">
        <line x1="180" y1="300" x2="255" y2="300" />
        <path d="M 255 300 L 255 360 L 560 360 L 560 300" />
        <line x1="365" y1="300" x2="430" y2="300" />
        <line x1="546" y1="300" x2="596" y2="300" />
        <line x1="692" y1="300" x2="700" y2="300" />
        <line x1="700" y1="300" x2="700" y2="410" />
        <line x1="700" y1="410" x2="125" y2="410" />
        <line x1="125" y1="330" x2="125" y2="410" />
        <line x1="310" y1="312" x2="310" y2="410" />
      </g>
      {[[560, 300], [700, 300], [700, 410], [125, 410], [310, 410]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={4} fill="#33415c" />
      ))}
      {/* DC source */}
      <rect x="70" y="270" width="110" height="60" rx="8" className="art-case" />
      <text x="88" y="292" className="component-label">DC</text>
      <rect x="80" y="296" width="52" height="18" rx="3" className="art-lcd" />
      <text x="106" y="309" textAnchor="middle" className="art-lcd-text" fontSize="11">{u.toFixed(1)} V</text>
      <text x="150" y="290" textAnchor="middle" className="component-value" fontSize="15">+</text>
      <text x="150" y="324" textAnchor="middle" className="component-value" fontSize="15">−</text>
      {/* knife switch S */}
      <circle cx="255" cy="300" r="5" fill="#5f6a76" />
      <circle cx="365" cy="300" r="5" fill="#5f6a76" />
      <line x1="310" y1="300" x2={blade.x} y2={blade.y} stroke="#f0b429" strokeWidth="5" strokeLinecap="round" />
      <circle cx="310" cy="300" r="8" className="art-knob" />
      <text x="255" y="278" textAnchor="middle" className="component-value">Z</text>
      <text x="365" y="278" textAnchor="middle" className="component-value">K</text>
      <text x="310" y="434" textAnchor="middle" className="component-value">S</text>
      {/* inductor */}
      <rect x="424" y="268" width="122" height="64" rx="10" className="art-case-inset" />
      {[0, 1, 2, 3, 4].map((k) => (
        <path key={k} d={`M ${434 + k * 20} 300 a 10 15 0 0 1 20 0`} fill="none" stroke="#b87333" strokeWidth="3.4" />
      ))}
      <text x="485" y="352" textAnchor="middle" className="component-value">L</text>
      {/* capacitor: horizontal can inline in the loop, plates glow with |v_C| */}
      <rect x="596" y="282" width="96" height="36" rx="14" className="art-case" />
      <rect x="606" y="289" width="10" height="22" rx="2" fill="#66bb6a" opacity={posFill * 0.9} data-testid="lc-plate-pos" />
      <rect x="676" y="289" width="10" height="22" rx="2" fill="#66bb6a" opacity={negFill * 0.9} data-testid="lc-plate-neg" />
      <text x="644" y="346" textAnchor="middle" className="component-value">C = 40 µF</text>
      <text x="520" y="448" textAnchor="middle" className="component-value">{t('lc.contour')}</text>
      {/* oscilloscope */}
      <rect x="728" y="176" width="244" height="252" rx="14" fill="#2c333c" stroke="#11161a" strokeWidth="3" />
      <text x="748" y="202" className="component-value" style={{ fill: '#9fb0bd' }}>CH1 · u_C(t)</text>
      <rect x="748" y="212" width="204" height="148" rx="6" fill="#08130c" stroke="#1d4d33" strokeWidth="2" />
      {[236, 260, 284, 308, 332].map((y) => (
        <line key={y} x1="752" y1={y} x2="948" y2={y} stroke="#1d4d33" strokeWidth="1" opacity="0.7" />
      ))}
      {[800, 848, 896].map((x) => (
        <line key={x} x1={x} y1="216" x2={x} y2="356" stroke="#1d4d33" strokeWidth="1" opacity="0.5" />
      ))}
      <polyline points={scopePts} fill="none" stroke="#4ade80" strokeWidth="2" strokeLinejoin="round" data-testid="lc-scope-trace" />
      {dot ? <circle cx={dot.x} cy={dot.y} r="4.5" fill="#a7f3d0" data-testid="lc-scope-dot" /> : null}
      {[0, 1, 2].map((k) => (
        <circle key={k} cx={800 + k * 52} cy={392} r="9" fill="#171c20" stroke="#5f6a76" strokeWidth="2" />
      ))}
      <rect x="770" y="406" width="160" height="18" rx="4" className="art-lcd" />
      <text x="850" y="419" textAnchor="middle" className="art-lcd-text" fontSize="10" data-testid="lc-uc-readout">
        {vNow === null ? '—' : `${vNow >= 0 ? '+' : ''}${vNow.toFixed(2)} V`}
      </text>
    </g>
  );
}

export default function LcOscillationLab({ storage, noise, t }: LabPageProps) {
  const saved = useMemo<Saved | null>(() => loadJson<Saved | null>(storage, 'lc-oscillation', null), [storage]);
  const [sourceVoltage, setSourceVoltage] = useState(saved?.sourceVoltage ?? 3);
  const [speed, setSpeed] = useState(saved?.speed ?? 10);
  const [phase, setPhase] = useState<Phase>('idle');
  const [trace, setTrace] = useState<LcTrace | null>(null);
  const [shown, setShown] = useState(0);
  const [marks, setMarks] = useState<number[]>([]);
  const [showReport, setShowReport] = useState(false);
  const [report, setReport] = useReportFields(storage, 'lc-oscillation-report');
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number>(0);

  useEffect(() => {
    saveJson(storage, 'lc-oscillation', { sourceVoltage, speed } satisfies Saved);
  }, [storage, sourceVoltage, speed]);

  const params = useMemo(() => ({ ...LC_DEFAULTS, sourceVoltage: Math.min(Math.max(sourceVoltage, 0.5), 10) }), [sourceVoltage]);

  const stopPlayback = () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  };

  useEffect(() => stopPlayback, []);

  const startDischarge = () => {
    stopPlayback();
    const tr = simulateLc(params);
    setTrace(tr);
    setShown(0);
    setMarks([]);
    setPhase('running');
    lastRef.current = performance.now();
    const step = params.stepS;
    const tick = (now: number) => {
      const dtReal = (now - lastRef.current) / 1000;
      lastRef.current = now;
      setShown((prev) => {
        // rAF timestamp can precede the performance.now() sampled in
        // startDischarge, giving a small negative dtReal on the first tick;
        // floor() of that would push `shown` negative and crash the render.
        const advance = Math.max(0, Math.floor((dtReal * speed) / step));
        const next = prev + advance;
        if (next >= tr.t.length - 1) {
          stopPlayback();
          setPhase('done');
          return tr.t.length - 1;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const charge = () => {
    stopPlayback();
    setTrace(null);
    setShown(0);
    setMarks([]);
    setPhase('charged');
  };

  const markPeak = () => {
    if (!trace || shown < 2 || phase !== 'running') return;
    const time = trace.t[Math.min(shown, trace.t.length - 1)];
    setMarks((prev) => (prev.length >= 2 ? [prev[1], time] : [...prev, time]));
  };

  const periods = useMemo(() => (trace ? measurePeriods(trace) : []), [trace]);
  const peaks = useMemo(() => (trace ? findPositivePeaks(trace) : []), [trace]);
  const avgPeriod = average(periods);
  const avgDtDisplay = addNoise(avgPeriod, { enabled: noise.enabled, seed: noise.seed, key: 'lc-dt', relative: 0.004, absolute: 0.0005 });
  const manualDt = marks.length === 2 ? marks[1] - marks[0] : NaN;
  const tTheory = theoreticalPeriod(params);
  const lcTheory = theoreticalLC(params);
  const lcExp = Number.isFinite(avgPeriod) ? experimentalLC(avgPeriod) : NaN;
  const gamma = params.resistanceOhm / (2 * params.nominalInductanceH);

  const chartSeries = useMemo(() => {
    if (!trace) return [];
    const end = Math.min(shown, trace.t.length - 1);
    const pts: Array<{ x: number; y: number }> = [];
    for (let k = 0; k <= end; k += 4) pts.push({ x: trace.t[k], y: trace.v[k] });
    return [{ name: 'vC', points: pts }];
  }, [trace, shown]);

  const periodRows = periods.map((dt, idx) => ({
    no: idx + 1,
    dt: dt.toFixed(3),
    peak: `${peaks[idx]?.toFixed(2) ?? '—'} → ${peaks[idx + 1]?.toFixed(2) ?? '—'}`,
  }));

  const resultRows = [
    { name: t('lc.avgPeriod'), value: Number.isFinite(avgDtDisplay) ? avgDtDisplay.toFixed(3) : '—', unit: 's' },
    { name: t('lc.theoryPeriod'), value: tTheory.toFixed(3), unit: 's' },
    { name: t('lc.expLC'), value: Number.isFinite(lcExp) ? (lcExp * 1000).toFixed(1) : '—', unit: 'ms²' },
    { name: t('lc.theoryLC'), value: (lcTheory * 1000).toFixed(1), unit: 'ms²' },
    { name: t('lc.gamma'), value: gamma.toFixed(2), unit: 's⁻¹' },
    { name: t('lc.manualDt'), value: Number.isFinite(manualDt) ? manualDt.toFixed(3) : '—', unit: 's' },
  ];

  if (showReport) {
    return (
      <ReportView
        title={t('labs.lc-oscillation.title')}
        goal={t('lc.goal')}
        schematic={<Schematic t={t} phase={phase} sourceVoltage={params.sourceVoltage} />}
        report={report}
        onReportChange={setReport}
        onBack={() => setShowReport(false)}
        t={t}
      >
        <section className="panel">
          <h3>{t('lc.periods')}</h3>
          <DataTable
            columns={[
              { key: 'no', label: t('pn.col.point') },
              { key: 'peak', label: t('lc.peaks') },
              { key: 'dt', label: 'Δt, s' },
            ]}
            rows={periodRows}
            emptyText="—"
          />
        </section>
        <section className="panel">
          <h3>{t('lc.results')}</h3>
          <DataTable
            columns={[
              { key: 'name', label: t('wheatstone.col.name') },
              { key: 'value', label: t('wheatstone.col.value') },
              { key: 'unit', label: t('wheatstone.col.unit') },
            ]}
            rows={resultRows}
          />
        </section>
      </ReportView>
    );
  }

  return (
    <div className="lab-body">
      <p>{t('lc.goal')}</p>
      <p className="muted">{t('lc.instructions')}</p>
      <p className="muted">{t('lc.modelNote')}</p>
      <div className="lab-layout">
        <section className="panel">
          <h2>{t('lc.stand')}</h2>
          <div className="stand-frame">
            <TerminalStand terminals={[]} wires={[]} onTerminalClick={() => undefined} variant="bench">
              <Schematic t={t} phase={phase} trace={trace} shown={shown} sourceVoltage={params.sourceVoltage} />
            </TerminalStand>
          </div>
          <p className="muted">{t(`lc.status.${phase}`)}</p>
        </section>
        <aside className="side">
          <section className="panel">
            <h2>{t('lc.controls')}</h2>
            <NumberInput label={t('lc.sourceVoltage')} value={sourceVoltage} onChange={setSourceVoltage} min={0.5} max={10} step={0.5} unit="V" />
            <Select
              label={t('lc.speed')}
              value={String(speed)}
              onChange={(v) => setSpeed(Number(v))}
              options={[
                { value: '1', label: '1×' },
                { value: '10', label: '10×' },
                { value: '30', label: '30×' },
              ]}
            />
            <div className="button-row">
              <Button onClick={charge} disabled={phase === 'running'}>{t('lc.charge')}</Button>
              <Button onClick={startDischarge} className="primary" disabled={phase !== 'charged' && phase !== 'done'}>{t('lc.discharge')}</Button>
              <Button onClick={markPeak} disabled={phase !== 'running'}>{t('lc.markPeak')}</Button>
              <Button onClick={() => setShowReport(true)}>{t('lc.report')}</Button>
            </div>
          </section>
          <section className="panel">
            <h2>{t('lc.chart')}</h2>
            <LineChart
              series={chartSeries}
              xLabel="t, s"
              yLabel="u_C, V"
              xMin={0}
              xMax={params.durationS}
              yMin={-params.sourceVoltage}
              yMax={params.sourceVoltage}
              width={520}
              height={260}
            />
          </section>
          <section className="panel">
            <h2>{t('lc.results')}</h2>
            <DataTable
              columns={[
                { key: 'name', label: t('wheatstone.col.name') },
                { key: 'value', label: t('wheatstone.col.value') },
                { key: 'unit', label: t('wheatstone.col.unit') },
              ]}
              rows={resultRows}
            />
          </section>
          <section className="panel">
            <h2>{t('lc.periods')}</h2>
            <DataTable
              columns={[
                { key: 'no', label: t('pn.col.point') },
                { key: 'peak', label: t('lc.peaks') },
                { key: 'dt', label: 'Δt, s' },
              ]}
              rows={periodRows}
              emptyText="—"
            />
          </section>
        </aside>
      </div>
    </div>
  );
}
