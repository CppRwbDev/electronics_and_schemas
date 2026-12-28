import { useEffect, useMemo, useRef, useState } from 'react';
import type { LabPageProps, Wire } from '../../core/types';
import { Button } from '../../core/components/Button';
import { DataTable } from '../../core/components/DataTable';
import { NumberInput } from '../../core/components/NumberInput';
import { Select } from '../../core/components/Select';
import { formatAmpere, formatOhm, formatVolt } from '../../core/format';
import { ReportView, type ReportFields } from '../../core/components/ReportView';
import { AnalogMeter, AxialResistor, BusBar, DcSource, Rheostat, SlideWire, StandLug, cablePath, type CableObstacle, type CableRect } from '../../core/components/standArt';
import { TerminalStand, type StandTerminal } from '../../core/components/TerminalStand';
import { addNoise } from '../../core/noise';
import { loadJson, saveJson } from '../../core/storage';
import {
  GALVANOMETER_RESISTANCE_OHM,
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

interface SavedState {
  wires: Wire[];
  contactCm: number;
  rOhm: number;
  sourceVoltage: number;
  rxId: string;
  history?: Measurement[];
  rxDone?: string[];
  rSet?: boolean;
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

const WIRING_ERROR_KEYS = new Set([
  'wheatstone.err.short',
  'wheatstone.err.sourceAcross',
  'wheatstone.err.rxLink',
  'wheatstone.err.rLink',
  'wheatstone.err.galvLink',
]);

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
  const [sourceVoltage, setSourceVoltage] = useState<number>(saved?.sourceVoltage ?? 1);
  const [rxId, setRxId] = useState<string>(saved?.rxId ?? 'rx-b');
  const [selectedTerminal, setSelectedTerminal] = useState<string | null>(null);
  const [measurement, setMeasurement] = useState<Measurement | null>(null);
  const [history, setHistory] = useState<Measurement[]>(saved?.history ?? []);
  const [rxDone, setRxDone] = useState<string[]>(saved?.rxDone ?? []);
  const [rSet, setRSet] = useState<boolean>(saved?.rSet ?? false);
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
    saveJson(storage, 'wheatstone', { wires, contactCm, rOhm, sourceVoltage, rxId, history, rxDone, rSet, report } satisfies SavedState);
  }, [storage, wires, contactCm, rOhm, sourceVoltage, rxId, history, rxDone, rSet, report]);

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
  const galvCurrentDisplay = addNoise(result.galvanometerCurrent, {
    enabled: noise.enabled,
    seed: noise.seed,
    key: 'wheatstone-galv-a',
    relative: 0.02,
    absolute: 5e-11,
  });
  const galvVoltageDisplay = galvCurrentDisplay * GALVANOMETER_RESISTANCE_OHM;
  const meterLive = !result.analysis.errors.some((key) => WIRING_ERROR_KEYS.has(key));
  const meterAmps = meterLive ? galvCurrentDisplay : 0;
  const meterReadout = meterLive ? `${(galvCurrentDisplay * 1e6).toFixed(2)} µA` : '—';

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
    setRSet(false);
    setSourceVoltage(1);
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
      setRxDone((prev) => (prev.includes(rxId) ? prev : [...prev, rxId]));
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

  const standTerminals: StandTerminal[] = (Object.keys(positions) as TerminalId[]).map((id) => ({
    id,
    label: TERMINAL_LABELS[id],
    x: positions[id].x,
    y: positions[id].y,
  }));

  // Cables must not cover the slide-wire scale numbers or its caption.
  const RULER_LABEL_RECTS: CableRect[] = [];
  for (let i = 0; i <= 10; i += 1) {
    const tx = WIRE_GEOMETRY.x0 + i * ((WIRE_GEOMETRY.x1 - WIRE_GEOMETRY.x0) / 10);
    RULER_LABEL_RECTS.push({ x0: tx - 17, y0: 512, x1: tx + 17, y1: 542 });
  }
  RULER_LABEL_RECTS.push({ x0: 440, y0: 530, x1: 560, y1: 564 });

  const wirePath = (a: StandTerminal, b: StandTerminal) => {
    const own = standTerminals.filter((t) => t.id !== a.id && t.id !== b.id);
    const obstacles: CableObstacle[] = own.map((t) => ({ x: t.x, y: t.y, r: 22 }));
    const labelRects: CableRect[] = own.map((t) => {
      const half = t.label.length * 4.5 + 5;
      return { x0: t.x - half, y0: t.y - 32, x1: t.x + half, y1: t.y - 11 };
    });
    const rects: CableRect[] = [
      ...RULER_LABEL_RECTS,
      ...labelRects,
      { x0: 562, y0: 296, x1: 664, y1: 304 },
      { x0: 644, y0: 364, x1: 666, y1: 376 },
    ];
    return cablePath(a, b, { obstacles, rects, maxY: Math.max(a.y, b.y) + 16 });
  };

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

  // PDF "Tajribalarni o'tkazish tartibi" — two methods. Steps are checked
  // automatically from the stand state; they never block the student.
  const wiringOk = !result.analysis.errors.some((key) => WIRING_ERROR_KEYS.has(key));
  const uIs1v = Math.abs(sourceVoltage - 1) <= 0.051;
  // Step checks must only reflect state the student can see — never the
  // hidden actual Rx. "R entered" is tracked via rSet (set by the R input).
  const rEntered = rSet;
  const contactAtMid = Math.abs(contactCm - 50) <= 0.5;
  const hasMeasurement = history.length > 0;
  const repeatedRx = rxDone.length >= 2;
  const stepDefs: Array<{ group: 'm1' | 'm2'; key: string; done: boolean }> = [
    { group: 'm1', key: 'wire', done: wiringOk },
    { group: 'm1', key: 'volt', done: uIs1v },
    { group: 'm1', key: 'rhalf', done: rEntered },
    { group: 'm1', key: 'slide', done: result.analysis.balanced },
    { group: 'm1', key: 'write', done: hasMeasurement },
    { group: 'm1', key: 'repeat', done: repeatedRx },
    { group: 'm2', key: 'c50', done: contactAtMid },
    { group: 'm2', key: 'volt', done: uIs1v },
    { group: 'm2', key: 'rpick', done: result.analysis.balanced },
    { group: 'm2', key: 'write', done: hasMeasurement },
    { group: 'm2', key: 'repeat', done: repeatedRx },
  ];
  const stepLabel = (key: string) => t(`wheatstone.step.${key}`);

  if (showReport) {
    return (
      <ReportView
        title={t('labs.wheatstone.title')}
        goal={t('wheatstone.goal')}
        schematic={<div className="chart-scroll"><ReferenceSchematic t={t} /></div>}
        report={report}
        onReportChange={(patch) => setReport((p) => ({ ...p, ...patch }))}
        onBack={() => setShowReport(false)}
        t={t}
      >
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
      </ReportView>
    );
  }

  return (
    <div className="lab-body">
      <p>{t('wheatstone.goal')}</p>
      <p className="muted">{t('wheatstone.instructions')}</p>

      <div className="lab-layout">
        <section className="panel">
          <h2>{t('wheatstone.stand')}</h2>
          <div className="stand-frame stand-bench">
            <TerminalStand
              variant="bench"
              svgRef={svgRef}
              terminals={standTerminals}
              wires={wires}
              selectedTerminal={selectedTerminal}
              onTerminalClick={(id) => handleTerminalClick(id as TerminalId)}
              onWireClick={removeWire}
              onSvgClick={() => setSelectedTerminal(null)}
              onPointerMove={(e) => {
                if (dragging.current) setContactCm(cmFromClientX(e.clientX));
              }}
              onPointerUp={() => {
                dragging.current = false;
              }}
              onPointerLeave={() => {
                dragging.current = false;
              }}
              wirePath={wirePath}
            >
              <DcSource x={40} y={300} volts={sourceVoltage} maxVolts={MAX_SOURCE_VOLTAGE} caption={t('wheatstone.sourceVoltage')} />
              <AxialResistor x={375} y={207} ohms={rxOption.value} caption="Rx" value={rxOption.label} />
              <Rheostat x={710} y={207} ohms={Math.max(rOhm, 0.1)} caption="R" value={formatOhm(Math.max(rOhm, 0.1))} />
              <AnalogMeter
                x={665}
                y={280}
                amperes={meterAmps}
                caption={t('wheatstone.galvanometer')}
                readout={meterReadout}
              />
              <SlideWire x0={WIRE_GEOMETRY.x0} x1={WIRE_GEOMETRY.x1} y={WIRE_GEOMETRY.y} label={t('wheatstone.wire')} />
              <BusBar x1={470} x2={610} y={120} />
              <g pointerEvents="none">
                <StandLug x1={160} y1={370} x2={184} y2={370} />
                <StandLug x1={160} y1={410} x2={184} y2={410} />
                <StandLug x1={630} y1={207} x2={612} y2={207} />
                <StandLug x1={790} y1={207} x2={808} y2={207} />
                <StandLug x1={660} y1={300} x2={566} y2={300} />
                <StandLug x1={662} y1={366} x2={642} y2={370} />
              </g>

              <g
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  dragging.current = true;
                  (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
                }}
                style={{ cursor: 'grab' }}
              >
                <rect x={contactX - 31} y={WIRE_GEOMETRY.y - 45} width={62} height={100} fill="transparent" />
                <path d={`M ${contactX - 14} ${WIRE_GEOMETRY.y - 6} L ${contactX + 14} ${WIRE_GEOMETRY.y - 6} L ${contactX + 5} ${WIRE_GEOMETRY.y + 8} L ${contactX - 5} ${WIRE_GEOMETRY.y + 8} Z`} fill="#c5ced6" stroke="#2c343c" strokeWidth="1.2" />
                <text x={contactX} y={WIRE_GEOMETRY.y + 76} textAnchor="middle" className="terminal-label">{contactCm.toFixed(0)} cm</text>
              </g>
            </TerminalStand>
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
              onChange={(v) => {
                setROhm(v);
                setRSet(true);
              }}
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
            <h2>{t('wheatstone.steps')}</h2>
            <h3>{t('wheatstone.method1')}</h3>
            <ul className="step-list">
              {stepDefs.filter((s) => s.group === 'm1').map((s) => (
                <li key={s.key} className={s.done ? 'step-done' : ''} data-testid={`ws-step-${s.key}`}>
                  {s.done ? '✓' : '○'} {stepLabel(s.key)}
                </li>
              ))}
            </ul>
            <h3>{t('wheatstone.method2')}</h3>
            <ul className="step-list">
              {stepDefs.filter((s) => s.group === 'm2').map((s) => (
                <li key={s.key} className={s.done ? 'step-done' : ''} data-testid={`ws-step2-${s.key}`}>
                  {s.done ? '✓' : '○'} {stepLabel(s.key)}
                </li>
              ))}
            </ul>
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
                { name: t('wheatstone.branch.galvCurrent'), value: formatAmpere(galvCurrentDisplay), unit: '' },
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
              emptyText={result.analysis.canMeasure ? t('wheatstone.pressMeasure') : t('wheatstone.status.notBalanced')}
            />
          </section>

          <details className="panel">
            <summary>{t('wheatstone.reference')}</summary>
            <div className="chart-scroll"><ReferenceSchematic t={t} /></div>
          </details>
        </aside>
      </div>
    </div>
  );
}
