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

function Schematic({ t, phase }: { t: (k: string) => string; phase: Phase }) {
  return (
    <>
      <rect x="60" y="180" width="130" height="90" rx="10" className="component-body" />
      <text x="125" y="215" textAnchor="middle" className="component-label">DC</text>
      <text x="125" y="240" textAnchor="middle" className="component-value">{t('lc.sourceVoltage')}</text>
      <line x1="190" y1="225" x2="260" y2="225" stroke="#33415c" strokeWidth="2" />
      {/* switch: charge position vs contour position */}
      <circle cx="290" cy="225" r="6" className="component-body" />
      <line
        x1="290" y1="225"
        x2={phase === 'charged' ? 330 : 290}
        y2={phase === 'charged' ? 225 : 190}
        stroke="#f0b429" strokeWidth="3"
      />
      <text x="290" y="270" textAnchor="middle" className="component-value">S</text>
      <line x1="330" y1="225" x2="420" y2="225" stroke="#33415c" strokeWidth="2" />
      {/* coil */}
      {[0, 1, 2, 3].map((k) => (
        <path
          key={k}
          d={`M ${430 + k * 18} 225 a 9 22 0 0 1 18 0`}
          fill="none" stroke="#33415c" strokeWidth="2"
        />
      ))}
      <text x="490" y="270" textAnchor="middle" className="component-value">L</text>
      <line x1="560" y1="225" x2="640" y2="225" stroke="#33415c" strokeWidth="2" />
      {/* capacitor */}
      <line x1="640" y1="225" x2="640" y2="205" stroke="#33415c" strokeWidth="2" />
      <line x1="615" y1="205" x2="665" y2="205" stroke="#33415c" strokeWidth="3" />
      <line x1="615" y1="245" x2="665" y2="245" stroke="#33415c" strokeWidth="3" />
      <line x1="640" y1="245" x2="640" y2="290" stroke="#33415c" strokeWidth="2" />
      <line x1="560" y1="245" x2="720" y2="245" stroke="#33415c" strokeWidth="2" />
      <line x1="720" y1="245" x2="720" y2="180" stroke="#33415c" strokeWidth="2" />
      <line x1="330" y1="225" x2="330" y2="330" stroke="#33415c" strokeWidth="2" />
      <line x1="330" y1="330" x2="720" y2="330" stroke="#33415c" strokeWidth="2" />
      <line x1="720" y1="330" x2="720" y2="245" stroke="#33415c" strokeWidth="2" />
      <text x="500" y="300" textAnchor="middle" className="component-value">C = 40 µF</text>
      <text x="700" y="360" textAnchor="middle" className="component-value">{t('lc.contour')}</text>
    </>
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
        const next = prev + Math.floor((dtReal * speed) / step);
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
        schematic={<Schematic t={t} phase={phase} />}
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
            <TerminalStand terminals={[]} wires={[]} onTerminalClick={() => undefined}>
              <Schematic t={t} phase={phase} />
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
