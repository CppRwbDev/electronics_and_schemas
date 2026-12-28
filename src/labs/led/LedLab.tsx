import { useEffect, useMemo, useRef, useState } from 'react';
import type { LabPageProps, Wire } from '../../core/types';
import { Button } from '../../core/components/Button';
import { DataTable } from '../../core/components/DataTable';
import { NumberInput } from '../../core/components/NumberInput';
import { Select } from '../../core/components/Select';
import { LineChart } from '../../core/components/LineChart';
import { TerminalStand } from '../../core/components/TerminalStand';
import { ReportView, useReportFields } from '../../core/components/ReportView';
import { formatAmpere, formatVolt } from '../../core/format';
import { addNoise } from '../../core/noise';
import { loadJson, saveJson } from '../../core/storage';
import { analyzeDutSocket } from '../../engines/circuit/dutSocket';
import { LED_MODELS, LED_SERIES_RESISTANCE_OHM, ledCurrentAtVoltage, ledOperatingPoint } from './model';

interface Measurement { u: number; i: number; r: number; led: string }
interface Saved { wires: Wire[]; ledId: string; sourceVoltage: number; history?: Measurement[] }

const TERMINALS = [
  { id: 'IN', label: 'IN', x: 520, y: 300 },
  { id: 'OUT', label: 'OUT', x: 520, y: 430 },
  { id: 'A', label: 'A', x: 700, y: 300 },
  { id: 'K', label: 'K', x: 700, y: 430 },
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

  const resultRows = [
    { name: t('led.voltage'), value: formatVolt(uDisplay), unit: '' },
    { name: t('led.current'), value: formatAmpere(iDisplay), unit: '' },
    { name: t('led.power'), value: (uDisplay * iDisplay).toFixed(3), unit: 'W' },
    { name: t('led.orientation.forward'), value: t(`led.orientation.${socket.orientation}`), unit: '' },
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
          <LineChart series={[{ name: t('led.vax'), points: modelCurve }, { name: t('led.measure'), points: measuredPoints }]} xLabel="U, V" yLabel="I, mA" yMin={0} yMax={35} />
          <DataTable
            columns={[
              { key: 'point', label: t('led.col.point') },
              { key: 'u', label: t('led.col.u') },
              { key: 'i', label: t('led.col.i') },
              { key: 'r', label: t('led.col.r') },
            ]}
            rows={history.map((m, i) => ({ point: i + 1, u: m.u.toFixed(3), i: (m.i * 1000).toFixed(3), r: Number.isFinite(m.r) ? m.r.toFixed(1) : '—' }))}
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
          <div className="stand-frame">
            <TerminalStand
              terminals={TERMINALS}
              wires={wires}
              selectedTerminal={selectedTerminal}
              onTerminalClick={onTerminal}
              onWireClick={(id) => setWires((prev) => prev.filter((w) => w.id !== id))}
              onSvgClick={() => setSelectedTerminal(null)}
            >
              <Schematic ledColor={led.color} t={t} />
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
            {!op.connected ? <p className="status-warn">{t('pn.warn.open')}</p> : null}
          </section>
          <section className="panel">
            <h2>{t('led.vax')}</h2>
            <LineChart series={[{ name: t('led.vax'), points: modelCurve }, { name: t('led.measure'), points: measuredPoints }]} xLabel="U, V" yLabel="I, mA" yMin={0} yMax={35} />
          </section>
        </aside>
      </div>
    </div>
  );
}
