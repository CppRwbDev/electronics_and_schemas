import { useEffect, useMemo, useRef, useState } from 'react';
import type { LabPageProps, Wire } from '../../core/types';
import { Button } from '../../core/components/Button';
import { DataTable } from '../../core/components/DataTable';
import { NumberInput } from '../../core/components/NumberInput';
import { Select } from '../../core/components/Select';
import { formatAmpere, formatOhm, formatVolt } from '../../core/format';
import { addNoise } from '../../core/noise';
import { loadJson, saveJson } from '../../core/storage';
import {
  MAX_SOURCE_VOLTAGE,
  RX_OPTIONS,
  WIRE_GEOMETRY,
  buildWheatstoneModel,
  rxActualForOption,
  terminalPositions,
  type TerminalId,
} from './model';

interface Measurement {
  rx: number;
  trueRx: number;
  errorPercent: number;
  s1Cm: number;
  s2Cm: number;
  rOhm: number;
}

interface ReportFields {
  name: string;
  group: string;
  date: string;
  conclusion: string;
}

interface SavedState {
  wires: Wire[];
  contactCm: number;
  rOhm: number;
  sourceVoltage: number;
  rxId: string;
  history?: Measurement[];
  report?: ReportFields;
}

const TERMINAL_LABELS: Record<TerminalId, string> = {
  SP: '+',
  SN: '−',
  WL: 'L',
  WR: 'R',
  WC: 'C',
  Rxa: 'Rx·a',
  Rxb: 'Rx·b',
  Ra: 'R·a',
  Rb: 'R·b',
  Ga: 'G·a',
  Gb: 'G·b',
  Ta: 'T1',
  Tb: 'T2',
  Tc: 'T3',
};

function ReferenceSchematic({ t }: { t: (key: string) => string }) {
  const pos = terminalPositions(50);
  const links: Array<[TerminalId, TerminalId]> = [
    ['SP', 'WR'],
    ['SN', 'WL'],
    ['Rxa', 'WL'],
    ['Rxb', 'Ta'],
    ['Ra', 'Tb'],
    ['Rb', 'WR'],
    ['Ga', 'Tc'],
    ['Gb', 'WC'],
  ];
  return (
    <svg className="reference-svg" viewBox="0 0 1000 620" role="img" aria-label={t('wheatstone.reference')}>
      <rect x="60" y="330" width="120" height="120" rx="10" className="component-body" />
      <text x="120" y="395" textAnchor="middle" className="component-label">U</text>
      <rect x="260" y="470" width="480" height="60" rx="10" className="component-body" />
      <text x="500" y="505" textAnchor="middle" className="component-label">1 m</text>
      <rect x="300" y="150" width="150" height="54" rx="10" className="component-body" />
      <text x="375" y="183" textAnchor="middle" className="component-label">Rx</text>
      <rect x="620" y="150" width="180" height="54" rx="10" className="component-body" />
      <text x="710" y="183" textAnchor="middle" className="component-label">R</text>
      <rect x="500" y="300" width="120" height="70" rx="10" className="component-body" />
      <text x="560" y="342" textAnchor="middle" className="component-label">G</text>
      {links.map(([a, b], i) => (
        <line
          key={i}
          x1={pos[a].x}
          y1={pos[a].y}
          x2={pos[b].x}
          y2={pos[b].y}
          stroke="#2e7d32"
          strokeWidth="3"
          strokeDasharray="7 6"
        />
      ))}
      <text x="500" y="600" textAnchor="middle" className="component-value">{t('wheatstone.instructions')}</text>
    </svg>
  );
}

export default function WheatstoneLab({ storage, noise, t }: LabPageProps) {
  const saved = useMemo<SavedState | null>(() => loadJson<SavedState | null>(storage, 'wheatstone', null), [storage]);
  const [wires, setWires] = useState<Wire[]>(saved?.wires ?? []);
  const [contactCm, setContactCm] = useState<number>(saved?.contactCm ?? 50);
  const [rOhm, setROhm] = useState<number>(saved?.rOhm ?? 100);
  const [sourceVoltage, setSourceVoltage] = useState<number>(saved?.sourceVoltage ?? 1.5);
  const [rxId, setRxId] = useState<string>(saved?.rxId ?? 'rx-b');
  const [selectedTerminal, setSelectedTerminal] = useState<string | null>(null);
  const [measurement, setMeasurement] = useState<Measurement | null>(null);
  const [history, setHistory] = useState<Measurement[]>(saved?.history ?? []);
  const [showReport, setShowReport] = useState(false);
  const [report, setReport] = useState<ReportFields>(
    saved?.report ?? { name: '', group: '', date: new Date().toISOString().slice(0, 10), conclusion: '' },
  );
  const wireSeq = useRef(0);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragging = useRef(false);

  const rxOption = RX_OPTIONS.find((o) => o.id === rxId) ?? RX_OPTIONS[1];
  const rxActual = rxActualForOption(rxOption);

  useEffect(() => {
    saveJson(storage, 'wheatstone', { wires, contactCm, rOhm, sourceVoltage, rxId, history, report } satisfies SavedState);
  }, [storage, wires, contactCm, rOhm, sourceVoltage, rxId, history, report]);

  const result = useMemo(
    () =>
      buildWheatstoneModel({
        wires,
        contactCm,
        rOhm,
        sourceVoltage,
        rx: rxActual,
      }),
    [wires, contactCm, rOhm, sourceVoltage, rxActual],
  );

  const positions = terminalPositions(contactCm);
  const galvVoltageDisplay = addNoise(result.galvanometerVoltage, {
    enabled: noise.enabled,
    seed: noise.seed,
    key: 'wheatstone-galv-v',
    relative: 0.02,
    absolute: 0.00005,
  });
  const galvCurrentDisplay = addNoise(result.galvanometerCurrent, {
    enabled: noise.enabled,
    seed: noise.seed,
    key: 'wheatstone-galv-a',
    relative: 0.02,
    absolute: 5e-11,
  });

  const addWire = (a: string, b: string) => {
    if (a === b) return;
    const exists = wires.some((w) => (w.a === a && w.b === b) || (w.a === b && w.b === a));
    if (exists) return;
    wireSeq.current += 1;
    setWires((prev) => [...prev, { id: `w${wireSeq.current}`, a, b }]);
    setSelectedTerminal(null);
    setMeasurement(null);
  };

  const handleTerminalClick = (id: TerminalId) => {
    if (!selectedTerminal) {
      setSelectedTerminal(id);
      return;
    }
    if (selectedTerminal === id) {
      setSelectedTerminal(null);
      return;
    }
    addWire(selectedTerminal, id);
  };

  const removeWire = (id: string) => {
    setWires((prev) => prev.filter((w) => w.id !== id));
    setMeasurement(null);
  };

  const clearWires = () => {
    setWires([]);
    setSelectedTerminal(null);
    setMeasurement(null);
    setHistory([]);
  };

  const resetAll = () => {
    clearWires();
    setContactCm(50);
    setROhm(100);
    setSourceVoltage(1.5);
    setRxId('rx-b');
    setMeasurement(null);
  };

  const doMeasure = () => {
    if (result.analysis.canMeasure && result.measuredRx !== undefined) {
      const trueRx = rxActual;
      const next: Measurement = {
        rx: result.measuredRx,
        trueRx,
        errorPercent: (Math.abs(result.measuredRx - trueRx) / trueRx) * 100,
        s1Cm: contactCm,
        s2Cm: 100 - contactCm,
        rOhm,
      };
      setMeasurement(next);
      setHistory((prev) => [...prev, next]);
    } else {
      setMeasurement(null);
    }
  };

  const cmFromClientX = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return contactCm;
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 1000;
    const ratio = (x - WIRE_GEOMETRY.x0) / (WIRE_GEOMETRY.x1 - WIRE_GEOMETRY.x0);
    return Math.min(99, Math.max(1, ratio * 100));
  };

  const contactX = positions.WC.x;

  const resultRows = measurement
    ? [
        { name: t('wheatstone.s1'), value: `${measurement.s1Cm.toFixed(1)} cm (${measurement.s1Cm / 100} m)`, unit: '' },
        { name: t('wheatstone.s2'), value: `${measurement.s2Cm.toFixed(1)} cm (${measurement.s2Cm / 100} m)`, unit: '' },
        { name: t('wheatstone.variableR'), value: formatOhm(measurement.rOhm), unit: '' },
        { name: t('wheatstone.measuredRx'), value: formatOhm(measurement.rx), unit: '' },
        { name: t('wheatstone.trueRx'), value: formatOhm(measurement.trueRx), unit: '' },
        { name: t('wheatstone.errorPercent'), value: measurement.errorPercent.toFixed(2), unit: '%' },
      ]
    : [];

  const averageRx = history.length ? history.reduce((sum, m) => sum + m.rx, 0) / history.length : NaN;

  if (showReport) {
    const metaField = (label: string, value: string, onChange: (v: string) => void, type = 'text') => (
      <label className="field">
        <span>{label}</span>
        <input type={type} value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    );
    return (
      <div className="lab-body report-view">
        <div className="no-print report-toolbar">
          <Button onClick={() => setShowReport(false)}>{t('wheatstone.report.back')}</Button>
          <Button onClick={() => window.print()} className="primary">{t('wheatstone.report.print')}</Button>
        </div>
        <h2>{t('labs.wheatstone.title')}</h2>
        <div className="report-meta">
          {metaField(t('wheatstone.report.studentName'), report.name, (v) => setReport((p) => ({ ...p, name: v })))}
          {metaField(t('wheatstone.report.group'), report.group, (v) => setReport((p) => ({ ...p, group: v })))}
          {metaField(t('wheatstone.report.date'), report.date, (v) => setReport((p) => ({ ...p, date: v })), 'date')}
        </div>
        <section className="panel">
          <h3>{t('wheatstone.report.goal')}</h3>
          <p>{t('wheatstone.goal')}</p>
        </section>
        <section className="panel">
          <h3>{t('wheatstone.report.schematic')}</h3>
          <ReferenceSchematic t={t} />
        </section>
        <section className="panel">
          <h3>{t('wheatstone.report.measurements')}</h3>
          {history.length < 3 ? <p className="status-warn">{t('wheatstone.report.warning')}</p> : null}
          {history.map((m, i) => (
            <div key={i} className="report-measurement">
              <h4>{t('wheatstone.report.measurement')} {i + 1}</h4>
              <DataTable
                columns={[
                  { key: 'no', label: t('wheatstone.report.col.no') },
                  { key: 's1', label: t('wheatstone.report.col.s1') },
                  { key: 's2', label: t('wheatstone.report.col.s2') },
                  { key: 'r', label: t('wheatstone.report.col.r') },
                  { key: 'rx', label: t('wheatstone.report.col.rx') },
                ]}
                rows={[{ no: i + 1, s1: `${m.s1Cm.toFixed(1)} cm`, s2: `${m.s2Cm.toFixed(1)} cm`, r: formatOhm(m.rOhm), rx: formatOhm(m.rx) }]}
              />
            </div>
          ))}
          <DataTable
            columns={[
              { key: 'name', label: t('wheatstone.col.name') },
              { key: 'value', label: t('wheatstone.col.value') },
            ]}
            rows={[
              { name: t('wheatstone.report.count'), value: String(history.length) },
              { name: t('wheatstone.report.averageRx'), value: Number.isFinite(averageRx) ? formatOhm(averageRx) : '—' },
            ]}
          />
        </section>
        <section className="panel">
          <h3>{t('wheatstone.report.conclusion')}</h3>
          <textarea
            className="report-textarea"
            rows={5}
            value={report.conclusion}
            onChange={(e) => setReport((p) => ({ ...p, conclusion: e.target.value }))}
          />
        </section>
      </div>
    );
  }

  return (
    <div className="lab-body">
      <p>{t('wheatstone.goal')}</p>
      <p className="muted">{t('wheatstone.instructions')}</p>

      <div className="lab-layout">
        <section className="panel">
          <h2>{t('wheatstone.stand')}</h2>
          <div className="stand-frame">
            <svg
              ref={svgRef}
              className="stand-svg"
              viewBox="0 0 1000 620"
              onPointerMove={(e) => {
                if (dragging.current) setContactCm(cmFromClientX(e.clientX));
              }}
              onPointerUp={() => {
                dragging.current = false;
              }}
              onPointerLeave={() => {
                dragging.current = false;
              }}
              onClick={(e) => {
                if (e.target === e.currentTarget) setSelectedTerminal(null);
              }}
            >
              <rect x="60" y="330" width="120" height="120" rx="10" className="component-body" />
              <text x="120" y="382" textAnchor="middle" className="component-label">+</text>
              <text x="120" y="428" textAnchor="middle" className="component-label">−</text>
              <text x="120" y="470" textAnchor="middle" className="component-value">{t('wheatstone.sourceVoltage')}</text>

              <rect x="300" y="150" width="150" height="54" rx="10" className="component-body" />
              <text x="375" y="175" textAnchor="middle" className="component-label">Rx</text>
              <text x="375" y="196" textAnchor="middle" className="component-value">{rxOption.label}</text>

              <rect x="620" y="150" width="180" height="54" rx="10" className="component-body" />
              <text x="710" y="175" textAnchor="middle" className="component-label">R</text>
              <text x="710" y="196" textAnchor="middle" className="component-value">{formatOhm(Math.max(rOhm, 0.1))}</text>

              <rect x="500" y="300" width="120" height="70" rx="10" className="component-body" />
              <text x="560" y="330" textAnchor="middle" className="component-label">{t('wheatstone.galvanometer')}</text>
              <text x="560" y="352" textAnchor="middle" className="component-value">{formatVolt(galvVoltageDisplay)}</text>

              <rect x="260" y="470" width="480" height="60" rx="10" className="component-body" />
              <text x="500" y="506" textAnchor="middle" className="component-label">{t('wheatstone.wire')}</text>

              <line x1="470" y1="120" x2="610" y2="120" stroke="#33415c" strokeWidth="4" />
              {(['Ta', 'Tb', 'Tc'] as TerminalId[]).map((id) => (
                <text key={id} x={positions[id].x} y={104} textAnchor="middle" className="terminal-label">{TERMINAL_LABELS[id]}</text>
              ))}

              {wires.map((w) => {
                const a = positions[w.a as TerminalId];
                const b = positions[w.b as TerminalId];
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
                      removeWire(w.id);
                    }}
                  />
                );
              })}

              {(Object.keys(positions) as TerminalId[]).map((id) => (
                <g
                  key={id}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleTerminalClick(id);
                  }}
                >
                  <circle
                    data-testid={`term-${id}`}
                    cx={positions[id].x}
                    cy={positions[id].y}
                    r={7}
                    className={`terminal ${selectedTerminal === id ? 'selected' : ''}`}
                  />
                  <text x={positions[id].x} y={positions[id].y - 12} textAnchor="middle" className="terminal-label">
                    {TERMINAL_LABELS[id]}
                  </text>
                </g>
              ))}

              <g
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  dragging.current = true;
                  (e.target as Element).setPointerCapture?.(e.pointerId);
                }}
                style={{ cursor: 'grab' }}
              >
                <path d={`M ${contactX - 12} 470 L ${contactX + 12} 470 L ${contactX} 452 Z`} fill="#1f6feb" />
                <text x={contactX} y={440} textAnchor="middle" className="terminal-label">{contactCm.toFixed(0)} cm</text>
              </g>
            </svg>
          </div>
          <p className="muted">{t('wheatstone.wireHint')}</p>
        </section>

        <aside className="side">
          <section className="panel">
            <h2>{t('wheatstone.controls')}</h2>
            <NumberInput
              label={t('wheatstone.sourceVoltage')}
              value={sourceVoltage}
              onChange={setSourceVoltage}
              min={0}
              max={MAX_SOURCE_VOLTAGE}
              step={0.05}
              unit="V"
            />
            <NumberInput
              label={t('wheatstone.contactPosition')}
              value={contactCm}
              onChange={(v) => setContactCm(Math.min(99, Math.max(1, v)))}
              min={1}
              max={99}
              step={0.1}
              unit="cm"
            />
            <NumberInput
              label={t('wheatstone.variableR')}
              value={rOhm}
              onChange={setROhm}
              min={1}
              max={10000}
              step={1}
              unit="Ω"
            />
            <Select
              label={t('wheatstone.unknownRx')}
              value={rxId}
              onChange={(v) => {
                setRxId(v);
                setMeasurement(null);
                setHistory([]);
              }}
              options={RX_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
            />
            <div className="button-row">
              <Button onClick={clearWires}>{t('wheatstone.clearWires')}</Button>
              <Button onClick={resetAll}>{t('common.reset')}</Button>
              <Button onClick={() => setShowReport(true)}>{t('wheatstone.report')}</Button>
              <Button onClick={doMeasure} className="primary">{t('wheatstone.measure')}</Button>
            </div>
          </section>

          <section className="panel">
            <h2>{t('wheatstone.galvanometer')}</h2>
            <DataTable
              columns={[
                { key: 'name', label: t('wheatstone.col.name') },
                { key: 'value', label: t('wheatstone.col.value') },
                { key: 'unit', label: t('wheatstone.col.unit') },
              ]}
              rows={[
                { name: t('wheatstone.galvVoltage'), value: formatVolt(galvVoltageDisplay), unit: '' },
                { name: t('wheatstone.galvCurrent'), value: formatAmpere(galvCurrentDisplay), unit: '' },
                {
                  name: t('wheatstone.galvLimit'),
                  value: `|Ig| ≤ ${formatAmpere(result.analysis.galvanometerCurrentLimit)}`,
                  unit: '',
                },
                {
                  name: t('wheatstone.status'),
                  value: result.analysis.correct
                    ? result.analysis.balanced
                      ? t('wheatstone.status.balanced')
                      : t('wheatstone.status.notBalanced')
                    : t('wheatstone.status.incorrect'),
                  unit: '',
                },
              ]}
            />
            {result.solution.error ? <p className="status-bad">{result.solution.error}</p> : null}
            {result.analysis.errors.length > 0 ? (
              <ul className="errors">
                {result.analysis.errors.map((key) => (
                  <li key={key}>{t(key)}</li>
                ))}
              </ul>
            ) : null}
          </section>

          <section className="panel">
            <h2>{t('wheatstone.currents')}</h2>
            <DataTable
              columns={[
                { key: 'name', label: t('wheatstone.col.name') },
                { key: 'value', label: t('wheatstone.col.value') },
                { key: 'unit', label: t('wheatstone.col.unit') },
              ]}
              rows={[
                { name: t('wheatstone.branch.rxCurrent'), value: formatAmpere(result.branchCurrents.rx), unit: '' },
                { name: t('wheatstone.branch.rCurrent'), value: formatAmpere(result.branchCurrents.r), unit: '' },
                { name: t('wheatstone.branch.galvCurrent'), value: formatAmpere(result.branchCurrents.galvanometer), unit: '' },
                { name: t('wheatstone.branch.wireLeft'), value: formatAmpere(result.branchCurrents.wireLeft), unit: '' },
                { name: t('wheatstone.branch.wireRight'), value: formatAmpere(result.branchCurrents.wireRight), unit: '' },
              ]}
            />
            <p className="muted">{t('wheatstone.decadeLimitInfo')}</p>
          </section>

          <section className="panel">
            <h2>{t('wheatstone.results')}</h2>
            {result.analysis.canMeasure ? (
              <p className="status-ok">{t('common.ok')}: |Ig| ≤ {formatAmpere(result.analysis.galvanometerCurrentLimit)}</p>
            ) : (
              <p className="muted">{t('wheatstone.status.notBalanced')}</p>
            )}
            <DataTable
              columns={[
                { key: 'name', label: t('wheatstone.col.name') },
                { key: 'value', label: t('wheatstone.col.value') },
                { key: 'unit', label: t('wheatstone.col.unit') },
              ]}
              rows={resultRows}
              emptyText={t('wheatstone.status.notBalanced')}
            />
          </section>

          <details className="panel">
            <summary>{t('wheatstone.reference')}</summary>
            <ReferenceSchematic t={t} />
          </details>
        </aside>
      </div>
    </div>
  );
}
