import { useEffect, useMemo, useRef, useState } from 'react';
import type { LabPageProps, Wire } from '../../core/types';
import { Button } from '../../core/components/Button';
import { DataTable } from '../../core/components/DataTable';
import { NumberInput } from '../../core/components/NumberInput';
import { Select } from '../../core/components/Select';
import { TerminalStand, type StandTerminal } from '../../core/components/TerminalStand';
import { DcSource, Rheostat, StandLug, cablePath, type CableObstacle, type CableRect } from '../../core/components/standArt';
import { ReportView, useReportFields } from '../../core/components/ReportView';
import { formatAmpere, formatOhm, formatVolt } from '../../core/format';
import { addNoise } from '../../core/noise';
import { loadJson, saveJson } from '../../core/storage';
import { BJT_MODELS, bjtBias, bjtOperatingPoint, junctionOf, type BjtBias, type Junction, type Pin, type Rail } from './model';

interface Measurement { model: string; junction: string; bias: string; u: number; i: number; r: number }
interface Saved { wires: Wire[]; transistorId: string; sourceVoltage: number; reostatOhm: number; history?: Measurement[] }

const PINS: Pin[] = ['B', 'E', 'C'];
const TERMINALS: StandTerminal[] = [
  { id: 'OUT', label: '−', x: 500, y: 250 },
  { id: 'IN', label: '+', x: 500, y: 470 },
  { id: 'E', label: 'E', x: 760, y: 250 },
  { id: 'C', label: 'C', x: 760, y: 360 },
  { id: 'B', label: 'B', x: 760, y: 470 },
];

// TO-126 front view (datasheet): pin 1 = Emitter, 2 = Collector, 3 = Base.
// Package pins leave the can bottom left-to-right E, C, B; sockets top-to-bottom E, C, B.
const JUNCTION_GLOW_X: Record<Junction, number> = { KE: 895, BE: 910, BK: 925 };

function Schematic({ t }: { t: (k: string) => string }) {
  return (
    <>
      <rect x="80" y="340" width="120" height="120" rx="10" className="component-body" />
      <text x="140" y="382" textAnchor="middle" className="component-label">U</text>
      <text x="140" y="470" textAnchor="middle" className="component-value">{t('bjt.sourceVoltage')}</text>
      <circle cx="650" cy="360" r="70" className="component-body" />
      <text x="650" y="352" textAnchor="middle" className="component-label">{t('bjt.transistor')}</text>
      <line x1="650" y1="290" x2="650" y2="430" stroke="#33415c" strokeWidth="2" />
      <line x1="580" y1="360" x2="720" y2="360" stroke="#33415c" strokeWidth="2" />
      <text x="742" y="255" textAnchor="middle" className="component-label">B</text>
      <text x="742" y="365" textAnchor="middle" className="component-label">E</text>
      <text x="742" y="475" textAnchor="middle" className="component-label">C</text>
      <text x="480" y="235" textAnchor="middle" className="component-value">+</text>
      <text x="480" y="495" textAnchor="middle" className="component-value">−</text>
    </>
  );
}

interface Wiring {
  junction: Junction | null;
  baseRail: Rail | null;
  short: boolean;
}

function analyzeWiring(wires: Wire[]): Wiring {
  const pinRail = new Map<Pin, Rail>();
  let short = false;
  for (const w of wires) {
    const [a, b] = [w.a, w.b];
    const pin = PINS.includes(a as Pin) ? (a as Pin) : PINS.includes(b as Pin) ? (b as Pin) : null;
    const rail = a === 'IN' || a === 'OUT' ? (a as Rail) : b === 'IN' || b === 'OUT' ? (b as Rail) : null;
    if (!pin || !rail) continue;
    const prev = pinRail.get(pin);
    if (prev && prev !== rail) short = true;
    pinRail.set(pin, rail);
  }
  const wired = PINS.filter((p) => pinRail.has(p));
  const rails = new Set(wired.map((p) => pinRail.get(p)));
  if (short || wired.length !== 2 || rails.size !== 2) {
    return { junction: null, baseRail: null, short };
  }
  const junction = junctionOf(wired[0], wired[1]);
  return { junction, baseRail: pinRail.get('B') ?? null, short };
}

export default function BjtJunctionsLab({ storage, noise, t }: LabPageProps) {
  const saved = useMemo<Saved | null>(() => loadJson<Saved | null>(storage, 'bjt-junctions', null), [storage]);
  const [wires, setWires] = useState<Wire[]>(saved?.wires ?? []);
  const [transistorId, setTransistorId] = useState(saved?.transistorId ?? 'bd137');
  const [sourceVoltage, setSourceVoltage] = useState(saved?.sourceVoltage ?? 1);
  const [reostatOhm, setReostatOhm] = useState(saved?.reostatOhm ?? 100);
  const [history, setHistory] = useState<Measurement[]>(saved?.history ?? []);
  const [selectedTerminal, setSelectedTerminal] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [report, setReport] = useReportFields(storage, 'bjt-junctions-report');
  const wireSeq = useRef(0);
  const model = BJT_MODELS.find((m) => m.id === transistorId) ?? BJT_MODELS[0];

  useEffect(() => {
    saveJson(storage, 'bjt-junctions', { wires, transistorId, sourceVoltage, reostatOhm, history } satisfies Saved);
  }, [storage, wires, transistorId, sourceVoltage, reostatOhm, history]);

  const wiring = analyzeWiring(wires);
  const bias: BjtBias = wiring.short
    ? 'short'
    : wiring.junction
      ? bjtBias(model, wiring.junction, wiring.baseRail)
      : 'open';

  const op = bjtOperatingPoint(wiring.junction, bias, sourceVoltage, reostatOhm);
  const uDisplay = addNoise(op.voltage, { enabled: noise.enabled, seed: noise.seed, key: 'bjt-u', relative: 0.01, absolute: 0.0005 });
  const iDisplay = addNoise(op.current, { enabled: noise.enabled, seed: noise.seed, key: 'bjt-i', relative: 0.01, absolute: 1e-7 });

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
    if (!op.junction || (bias !== 'forward' && bias !== 'reverse' && bias !== 'block')) return;
    const u = Math.abs(op.voltage);
    const i = op.current;
    setHistory((prev) => [...prev, {
      model: model.id,
      junction: op.junction!,
      bias,
      u,
      i,
      r: Math.abs(i) > 1e-12 ? Math.abs(u / i) : NaN,
    }]);
  };

  const live = Boolean(op.junction) && bias !== 'open' && bias !== 'short';
  const resultRows = [
    { name: t('bjt.junction'), value: op.junction ?? '—', unit: '' },
    { name: t('bjt.bias'), value: t(`bjt.bias.${bias}`), unit: '' },
    { name: t('pn.voltage'), value: live ? formatVolt(uDisplay) : '—', unit: '' },
    { name: t('pn.current'), value: live ? formatAmpere(iDisplay) : '—', unit: '' },
    { name: t('pn.resistance'), value: live && Number.isFinite(op.voltage / (op.current || NaN)) ? formatOhm(Math.abs(op.voltage / op.current)) : '—', unit: '' },
  ];

  const wirePath = (a: StandTerminal, b: StandTerminal) => {
    const own = TERMINALS.filter((t) => t.id !== a.id && t.id !== b.id);
    const obstacles: CableObstacle[] = own.map((t) => ({ x: t.x, y: t.y, r: 22 }));
    const rects: CableRect[] = [
      ...own.map((t) => {
        const half = t.label.length * 4.5 + 5;
        return { x0: t.x - half, y0: t.y - 32, x1: t.x + half, y1: t.y - 11 };
      }),
      { x0: 245, y0: 203, x1: 378, y1: 356 },
      { x0: 306, y0: 208, x1: 476, y1: 330 },
      { x0: 840, y0: 290, x1: 970, y1: 416 },
      { x0: 772, y0: 394, x1: 948, y1: 478 },
    ];
    return cablePath(a, b, { obstacles, rects, maxY: Math.max(a.y, b.y) + 16 });
  };

  const glowOn = live && (bias === 'forward' || bias === 'reverse') && op.junction !== null && Math.abs(op.current) > 1e-9;
  const glowLevel = Math.min(1, Math.abs(op.current) / 0.005);
  const glowColor = bias === 'forward' ? '#66bb6a' : '#ffb300';

  if (showReport) {
    return (
      <ReportView
        title={t('labs.bjt-junctions.title')}
        goal={t('bjt.goal')}
        schematic={<Schematic t={t} />}
        report={report}
        onReportChange={setReport}
        onBack={() => setShowReport(false)}
        t={t}
      >
        <section className="panel">
          <h3>{t('bjt.measurements')}</h3>
          <DataTable
            columns={[
              { key: 'point', label: t('pn.col.point') },
              { key: 'tr', label: t('bjt.select') },
              { key: 'j', label: t('bjt.junction') },
              { key: 'bias', label: t('bjt.bias') },
              { key: 'u', label: t('pn.col.u') },
              { key: 'i', label: t('pn.col.i') },
              { key: 'r', label: t('pn.col.r') },
            ]}
            rows={history.map((m, i) => ({
              point: i + 1,
              tr: m.model.toUpperCase(),
              j: m.junction,
              bias: t(`bjt.bias.${m.bias}`),
              u: m.u.toFixed(3),
              i: (m.i * 1000).toFixed(4),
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
      <p>{t('bjt.goal')}</p>
      <p className="muted">{t('bjt.instructions')}</p>
      <div className="lab-layout">
        <section className="panel">
          <h2>{t('bjt.stand')}</h2>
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
              <DcSource x={250} y={210} volts={sourceVoltage} maxVolts={2} caption={t('bjt.sourceVoltage')} />
              <Rheostat x={390} y={250} ohms={reostatOhm} min={10} max={10000} caption={t('pn.seriesR')} value={formatOhm(reostatOhm)} />
              <g pointerEvents="none">
                <StandLug x1={370} y1={250} x2={314} y2={250} />
                <StandLug x1={468} y1={250} x2={491} y2={250} />
                <StandLug x1={355} y1={330} x2={355} y2={470} />
                <StandLug x1={355} y1={470} x2={491} y2={470} />
              </g>
              <g className="bjt-package" pointerEvents="none">
                <path d="M 880 398 L 880 410 L 800 410 L 800 250 L 769 250" fill="none" className="art-lead" />
                <path d="M 910 398 L 910 425 L 785 425 L 785 360 L 769 360" fill="none" className="art-lead" />
                <path d="M 940 398 L 940 440 L 769 440 L 769 470" fill="none" className="art-lead" />
                <rect x={845} y={296} width={120} height={104} rx={8} fill="#3d4752" stroke="#22262c" strokeWidth={2} />
                <circle cx={905} cy={320} r={12} fill="#c3ccd4" stroke="#5f6a76" strokeWidth={1.5} />
                <circle cx={905} cy={320} r={7.5} fill="#2c333c" stroke="#171c20" strokeWidth={1} />
                <text x={880} y={390} textAnchor="middle" className="art-marking">E</text>
                <text x={910} y={390} textAnchor="middle" className="art-marking">C</text>
                <text x={940} y={390} textAnchor="middle" className="art-marking">B</text>
                {glowOn && op.junction ? (
                  <circle
                    cx={JUNCTION_GLOW_X[op.junction]}
                    cy={406}
                    r={6 + glowLevel * 8}
                    fill={glowColor}
                    opacity={0.25 + glowLevel * 0.6}
                    data-testid="bjt-glow"
                  />
                ) : null}
                <text x={905} y={352} textAnchor="middle" className="art-marking" fontSize={16} fontWeight={800}>{model.id.toUpperCase()}</text>
                <text x={905} y={370} textAnchor="middle" className="art-marking" fontSize={11} fontWeight={500}>{model.type.toUpperCase()}</text>
                {op.overcurrent ? (
                  <g data-testid="bjt-overcurrent">
                    <circle cx={975} cy={288} r={12} fill="#c62828" stroke="#7f1d1d" strokeWidth="1.5" />
                    <text x={975} y={293} textAnchor="middle" className="art-ir-text">!</text>
                  </g>
                ) : null}
              </g>
            </TerminalStand>
          </div>
          <p className="muted">{t('wheatstone.wireHint')}</p>
        </section>
        <aside className="side">
          <section className="panel">
            <h2>{t('bjt.controls')}</h2>
            <Select label={t('bjt.select')} value={transistorId} onChange={setTransistorId} options={BJT_MODELS.map((m) => ({ value: m.id, label: t(m.labelKey) }))} />
            <NumberInput label={t('bjt.sourceVoltage')} value={sourceVoltage} onChange={setSourceVoltage} min={0} max={2} step={0.05} unit="V" />
            <NumberInput label={t('pn.seriesR')} value={reostatOhm} onChange={setReostatOhm} min={10} max={10000} step={10} unit="Ω" />
            <div className="button-row">
              <Button onClick={() => setWires([])}>{t('wheatstone.clearWires')}</Button>
              <Button onClick={() => setShowReport(true)}>{t('bjt.report')}</Button>
              <Button onClick={measure} className="primary" disabled={bias === 'open' || bias === 'short'}>{t('pn.measure')}</Button>
            </div>
            <p className="muted">{t('bjt.voltageLimit')}</p>
          </section>
          <section className="panel">
            <h2>{t('bjt.results')}</h2>
            <DataTable columns={[{ key: 'name', label: t('wheatstone.col.name') }, { key: 'value', label: t('wheatstone.col.value') }, { key: 'unit', label: t('wheatstone.col.unit') }]} rows={resultRows} />
            {bias === 'reverse' ? <p className="status-warn">{t('led.warn.reverse')}</p> : null}
            {bias === 'block' ? <p className="status-warn">{t('bjt.blockNote')}</p> : null}
            {bias === 'short' ? <p className="status-bad">{t('pn.warn.short')}</p> : null}
            {bias === 'open' ? <p className="status-warn">{t('pn.warn.open')}</p> : null}
          </section>
        </aside>
      </div>
    </div>
  );
}
