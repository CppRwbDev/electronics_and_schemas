import { useEffect, useMemo, useRef, useState } from 'react';
import type { LabPageProps, Wire } from '../../core/types';
import { Button } from '../../core/components/Button';
import { DataTable } from '../../core/components/DataTable';
import { NumberInput } from '../../core/components/NumberInput';
import { Select } from '../../core/components/Select';
import { LineChart } from '../../core/components/LineChart';
import { TerminalStand, type StandTerminal } from '../../core/components/TerminalStand';
import { AxialResistor, DcSource, LedLamp, StandLug, cablePath, type CableObstacle, type CableRect } from '../../core/components/standArt';
import { ReportView, useReportFields } from '../../core/components/ReportView';
import { formatAmpere, formatOhm, formatVolt } from '../../core/format';
import { addNoise } from '../../core/noise';
import { loadJson, saveJson } from '../../core/storage';
import { analyzeDutSocket } from '../../engines/circuit/dutSocket';
import { LED_MAX_CURRENT_A, LED_MODELS, LED_SERIES_RESISTANCE_OHM, ledCurrentAtVoltage, ledOperatingPoint, ledOverLimit } from './model';

interface Measurement { u: number; i: number; r: number; led: string }
interface Saved { wires: Wire[]; ledId: string; sourceVoltage: number; history?: Measurement[] }

const TERMINALS: StandTerminal[] = [
  { id: 'IN', label: '+', x: 545, y: 275 },
  { id: 'OUT', label: '−', x: 545, y: 350 },
  { id: 'A', label: 'A', x: 770, y: 260 },
  { id: 'K', label: 'K', x: 732, y: 424 },
];

function Schematic({ ledColor, t }: { ledColor: string; t: (k: string) => string }) {
  return (
    <>
      <rect x="80" y="330" width="120" height="120" rx="10" className="component-body" />
      <text x="140" y="382" textAnchor="middle" className="component-label">+</text>
      <text x="140" y="428" textAnchor="middle" className="component-label">−</text>
      <text x="140" y="470" textAnchor="middle" className="component-value">{t('led.sourceVoltage')}</text>
      <rect x="300" y="170" width="150" height="54" rx="10" className="component-body" />
      <text x="375" y="203" textAnchor="middle" className="component-label">R</text>
      <text x="375" y="222" textAnchor="middle" className="component-value">{LED_SERIES_RESISTANCE_OHM} Ω</text>
      <rect x="640" y="250" width="120" height="180" rx="12" className="component-body" />
      <text x="700" y="240" textAnchor="middle" className="component-label">LED</text>
      <path d="M 672 330 L 728 365 L 672 400 Z" fill={ledColor} opacity="0.85" />
      <line x1="700" y1="300" x2="700" y2="330" stroke="#33415c" strokeWidth="3" />
      <line x1="700" y1="400" x2="700" y2="430" stroke="#33415c" strokeWidth="3" />
      <text x="500" y="285" textAnchor="middle" className="component-value">IN</text>
      <text x="500" y="455" textAnchor="middle" className="component-value">OUT</text>
    </>
  );
}

export default function LedLab({ storage, noise, t }: LabPageProps) {
  const saved = useMemo<Saved | null>(() => loadJson<Saved | null>(storage, 'led', null), [storage]);
  const [wires, setWires] = useState<Wire[]>(saved?.wires ?? []);
  const [ledId, setLedId] = useState(saved?.ledId ?? 'green');
  const [sourceVoltage, setSourceVoltage] = useState(saved?.sourceVoltage ?? 2);
  const [history, setHistory] = useState<Measurement[]>(saved?.history ?? []);
  const [selectedTerminal, setSelectedTerminal] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [report, setReport] = useReportFields(storage, 'led-report');
  const wireSeq = useRef(0);
  const led = LED_MODELS.find((l) => l.id === ledId) ?? LED_MODELS[0];

  useEffect(() => {
    saveJson(storage, 'led', { wires, ledId, sourceVoltage, history } satisfies Saved);
  }, [storage, wires, ledId, sourceVoltage, history]);

  const socket = analyzeDutSocket(wires);
  const op = ledOperatingPoint(led, socket.orientation, sourceVoltage, LED_SERIES_RESISTANCE_OHM);
  const uDisplay = addNoise(op.diodeVoltage, { enabled: noise.enabled, seed: noise.seed, key: 'led-u', relative: 0.01, absolute: 0.0005 });
  const iDisplay = addNoise(op.current, { enabled: noise.enabled, seed: noise.seed, key: 'led-i', relative: 0.01, absolute: 1e-6 });

  const addWire = (a: string, b: string) => {
    if (a === b || wires.some((w) => (w.a === a && w.b === b) || (w.a === b && w.b === a))) return;
    wireSeq.current += 1;
    setWires((prev) => [...prev, { id: `w${wireSeq.current}`, a, b }]);
    setSelectedTerminal(null);
  };
  const onTerminal = (id: string) => {
    if (!selectedTerminal) { setSelectedTerminal(id); return; }
    if (selectedTerminal === id) { setSelectedTerminal(null); return; }
    addWire(selectedTerminal, id);
  };

  const measure = () => {
    if (!op.connected) return;
    const u = op.diodeVoltage;
    const i = op.current;
    setHistory((prev) => [...prev, { u, i, r: Math.abs(i) > 1e-12 ? Math.abs(u / i) : NaN, led: led.id }]);
  };

  const modelCurve = useMemo(() => {
    const pts: Array<{ x: number; y: number }> = [];
    for (let u = 0; u <= 3.05; u += 0.05) pts.push({ x: u, y: ledCurrentAtVoltage(led, u) * 1000 });
    return pts;
  }, [led]);
  const measuredPoints = history.filter((m) => m.led === led.id).map((m) => ({ x: m.u, y: m.i * 1000 }));
  const extrapolated = op.connected && op.overcurrent;
  const measuredExtrapolated = history.some((m) => m.led === led.id && ledOverLimit(Math.abs(m.i)));

  const wirePath = (a: StandTerminal, b: StandTerminal) => {
    const own = TERMINALS.filter((t) => t.id !== a.id && t.id !== b.id);
    const obstacles: CableObstacle[] = own.map((t) => ({ x: t.x, y: t.y, r: 22 }));
    const rects: CableRect[] = [
      ...own.map((t) => {
        const half = t.label.length * 4.5 + 5;
        return { x0: t.x - half, y0: t.y - 32, x1: t.x + half, y1: t.y - 11 };
      }),
      { x0: 245, y0: 230, x1: 378, y1: 382 },
      { x0: 406, y0: 236, x1: 543, y1: 322 },
      { x0: 672, y0: 304, x1: 702, y1: 334 },
      { x0: 704, y0: 314, x1: 782, y1: 388 },
      { x0: 730, y0: 186, x1: 862, y1: 228 },
      { x0: 726, y0: 394, x1: 758, y1: 436 },
      { x0: 742, y0: 428, x1: 866, y1: 438 },
      { x0: 776, y0: 254, x1: 866, y1: 268 },
      { x0: 854, y0: 254, x1: 868, y1: 438 },
    ];
    return cablePath(a, b, { obstacles, rects, maxY: Math.max(a.y, b.y) + 16 });
  };

  const resultRows = [
    { name: t('led.voltage'), value: formatVolt(uDisplay), unit: '' },
    { name: t('led.current'), value: formatAmpere(iDisplay), unit: '' },
    { name: t('led.power'), value: (uDisplay * iDisplay).toFixed(3), unit: 'W' },
    { name: t('led.connection'), value: t(`led.orientation.${socket.orientation}`), unit: '' },
  ];

  if (showReport) {
    return (
      <ReportView
        title={t('labs.led.title')}
        goal={t('led.goal')}
        schematic={<Schematic ledColor={led.color} t={t} />}
        report={report}
        onReportChange={setReport}
        onBack={() => setShowReport(false)}
        t={t}
      >
        <section className="panel">
          <h3>{t('led.vax')}</h3>
          <p className="muted">{t('led.interpNote')}</p>
          <LineChart series={[{ name: t('led.vax'), points: modelCurve }, { name: t('led.measure'), points: measuredPoints, dotsOnly: true }]} xLabel="U, V" yLabel="I, mA" yMin={0} yMax={35} />
          {measuredExtrapolated ? <p className="muted">{t('led.extrapolated')}</p> : null}
          <DataTable
            columns={[
              { key: 'point', label: t('led.col.point') },
              { key: 'led', label: t('led.col.type') },
              { key: 'u', label: t('led.col.u') },
              { key: 'i', label: t('led.col.i') },
              { key: 'r', label: t('led.col.r') },
            ]}
            rows={history.map((m, i) => ({
              point: i + 1,
              led: m.led ? t(`led.${m.led}`) : '—',
              u: m.u.toFixed(3),
              i: (m.i * 1000).toFixed(3),
              r: Number.isFinite(m.r) ? m.r.toFixed(1) : '—',
            }))}
            emptyText="—"
          />
        </section>
      </ReportView>
    );
  }

  return (
    <div className="lab-body">
      <p>{t('led.goal')}</p>
      <p className="muted">{t('led.instructions')}</p>
      <p className="muted">{t('led.interpNote')}</p>
      <div className="lab-layout">
        <section className="panel">
          <h2>{t('led.stand')}</h2>
          <div className="stand-frame stand-bench">
            <TerminalStand
              variant="bench"
              terminals={TERMINALS}
              wires={wires}
              selectedTerminal={selectedTerminal}
              onTerminalClick={onTerminal}
              onWireClick={(id) => setWires((prev) => prev.filter((w) => w.id !== id))}
              onSvgClick={() => setSelectedTerminal(null)}
              wirePath={wirePath}
            >
              <DcSource x={250} y={235} volts={sourceVoltage} maxVolts={12} caption={t('led.sourceVoltage')} />
              <AxialResistor x={470} y={275} width={120} ohms={LED_SERIES_RESISTANCE_OHM} caption={t('led.seriesR')} value={formatOhm(LED_SERIES_RESISTANCE_OHM)} />
              <g pointerEvents="none">
                <StandLug x1={372} y1={275} x2={409} y2={275} />
                <StandLug x1={531} y1={275} x2={542} y2={275} />
                <StandLug x1={372} y1={350} x2={540} y2={350} />
              </g>
              <g className="art-led-panel" pointerEvents="none">
                <rect x={660} y={175} width={220} height={280} rx={14} className="art-case" />
                <rect x={668} y={183} width={204} height={264} rx={10} className="art-case-inset" />
                <text x={770} y={207} textAnchor="middle" className="component-label">LED</text>
                {led.id === 'ir' ? (
                  <g>
                    <rect x={792} y={197} width={46} height={26} rx={6} className="art-ir-badge" />
                    <text x={815} y={216} textAnchor="middle" className="art-ir-text">IR</text>
                  </g>
                ) : null}
                <LedLamp
                  cx={742}
                  cy={340}
                  color={led.color}
                  currentA={led.id === 'ir' ? 0 : op.current}
                  maxA={LED_MAX_CURRENT_A}
                />
                <path d="M 730 414 L 730 418 L 746 418 L 746 432 L 860 432 L 860 260 L 781 260" fill="none" className="art-lead" />
                <path d="M 754 396 L 754 410 L 738 410 L 738 417" fill="none" className="art-lead" />
                {op.overcurrent ? (
                  <g data-testid="led-overcurrent">
                    <circle cx={686} cy={318} r={13} fill="#c62828" stroke="#7f1d1d" strokeWidth="1.5" />
                    <text x={686} y={323} textAnchor="middle" className="art-ir-text">!</text>
                  </g>
                ) : null}
              </g>
            </TerminalStand>
          </div>
          <p className="muted">{t('wheatstone.wireHint')}</p>
        </section>
        <aside className="side">
          <section className="panel">
            <h2>{t('led.controls')}</h2>
            <Select label={t('led.select')} value={ledId} onChange={setLedId} options={LED_MODELS.map((l) => ({ value: l.id, label: t(l.labelKey) }))} />
            <NumberInput label={t('led.sourceVoltage')} value={sourceVoltage} onChange={setSourceVoltage} min={0} max={12} step={0.05} unit="V" />
            <NumberInput label={t('led.seriesR')} value={LED_SERIES_RESISTANCE_OHM} onChange={() => undefined} min={100} max={100} step={1} unit="Ω" />
            <div className="button-row">
              <Button onClick={() => setWires([])}>{t('wheatstone.clearWires')}</Button>
              <Button onClick={() => setShowReport(true)}>{t('led.report')}</Button>
              <Button onClick={measure} className="primary" disabled={!op.connected}>{t('led.measure')}</Button>
            </div>
          </section>
          <section className="panel">
            <h2>{t('led.results')}</h2>
            <DataTable columns={[{ key: 'name', label: t('wheatstone.col.name') }, { key: 'value', label: t('wheatstone.col.value') }, { key: 'unit', label: t('wheatstone.col.unit') }]} rows={resultRows} />
            {socket.orientation === 'reverse' ? <p className="status-warn">{t('led.warn.reverse')}</p> : null}
            {op.overcurrent ? <p className="status-bad">{t('led.warn.overcurrent')}</p> : null}
            {extrapolated ? <p className="muted">{t('led.extrapolated')}</p> : null}
            {!op.connected ? <p className="status-warn">{t('pn.warn.open')}</p> : null}
          </section>
          <section className="panel">
            <h2>{t('led.vax')}</h2>
            <LineChart series={[{ name: t('led.vax'), points: modelCurve }, { name: t('led.measure'), points: measuredPoints, dotsOnly: true }]} xLabel="U, V" yLabel="I, mA" yMin={0} yMax={35} />
          </section>
        </aside>
      </div>
    </div>
  );
}
