import { useEffect, useMemo, useRef, useState } from 'react';
import type { LabPageProps, Wire } from '../../core/types';
import { Button } from '../../core/components/Button';
import { DataTable } from '../../core/components/DataTable';
import { NumberInput } from '../../core/components/NumberInput';
import { Select } from '../../core/components/Select';
import { LineChart } from '../../core/components/LineChart';
import { TerminalStand } from '../../core/components/TerminalStand';
import { ReportView, useReportFields } from '../../core/components/ReportView';
import { formatAmpere, formatOhm, formatVolt } from '../../core/format';
import { addNoise } from '../../core/noise';
import { loadJson, saveJson } from '../../core/storage';
import { analyzeDutSocket } from '../../engines/circuit/dutSocket';
import {
  PN_DIODE_MODELS,
  dynamicResistance,
  pnOperatingPoint,
  rectificationCoefficient,
  vaxForwardPoints,
  vaxReversePoints,
} from './model';

interface Measurement { dir: 'forward' | 'reverse'; u: number; i: number; r: number; model: string }
interface Saved { wires: Wire[]; diodeId: string; sourceVoltage: number; reostatOhm: number; compareU: number; history?: Measurement[] }

const TERMINALS = [
  { id: 'IN', label: 'IN', x: 520, y: 300 },
  { id: 'OUT', label: 'OUT', x: 520, y: 430 },
  { id: 'A', label: 'A', x: 700, y: 300 },
  { id: 'K', label: 'K', x: 700, y: 430 },
];

function Schematic({ t }: { t: (k: string) => string }) {
  return (
    <>
      <rect x="80" y="330" width="120" height="120" rx="10" className="component-body" />
      <text x="140" y="382" textAnchor="middle" className="component-label">+</text>
      <text x="140" y="428" textAnchor="middle" className="component-label">−</text>
      <text x="140" y="470" textAnchor="middle" className="component-value">U</text>
      <rect x="300" y="180" width="150" height="54" rx="10" className="component-body" />
      <text x="375" y="203" textAnchor="middle" className="component-label">R</text>
      <text x="375" y="222" textAnchor="middle" className="component-value">{t('pn.seriesR')}</text>
      <rect x="640" y="250" width="120" height="180" rx="12" className="component-body" />
      <text x="700" y="240" textAnchor="middle" className="component-label">D</text>
      <path d="M 672 320 L 728 365 L 672 410 Z" fill="#90a4ae" stroke="#33415c" strokeWidth="2" />
      <line x1="728" y1="365" x2="760" y2="365" stroke="#33415c" strokeWidth="3" />
      <line x1="700" y1="300" x2="700" y2="320" stroke="#33415c" strokeWidth="3" />
      <line x1="700" y1="410" x2="700" y2="430" stroke="#33415c" strokeWidth="3" />
      <text x="500" y="285" textAnchor="middle" className="component-value">IN</text>
      <text x="500" y="455" textAnchor="middle" className="component-value">OUT</text>
    </>
  );
}

function MeasurementTable({ rows, t }: { rows: Measurement[]; t: (k: string) => string }) {
  return (
    <DataTable
      columns={[
        { key: 'point', label: t('pn.col.point') },
        { key: 'u', label: t('pn.col.u') },
        { key: 'i', label: t('pn.col.i') },
        { key: 'r', label: t('pn.col.r') },
      ]}
      rows={rows.map((m, i) => ({
        point: i + 1,
        u: m.u.toFixed(3),
        i: (m.i * 1000).toFixed(4),
        r: Number.isFinite(m.r) ? m.r.toFixed(1) : '—',
      }))}
      emptyText="—"
    />
  );
}

export default function PnDiodeLab({ storage, noise, t }: LabPageProps) {
  const saved = useMemo<Saved | null>(() => loadJson<Saved | null>(storage, 'pn-diode', null), [storage]);
  const [wires, setWires] = useState<Wire[]>(saved?.wires ?? []);
  const [diodeId, setDiodeId] = useState(saved?.diodeId ?? 'si');
  const [sourceVoltage, setSourceVoltage] = useState(saved?.sourceVoltage ?? 2);
  const [reostatOhm, setReostatOhm] = useState(saved?.reostatOhm ?? 1000);
  const [compareU, setCompareU] = useState(saved?.compareU ?? 0.7);
  const [history, setHistory] = useState<Measurement[]>(saved?.history ?? []);
  const [selectedTerminal, setSelectedTerminal] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [report, setReport] = useReportFields(storage, 'pn-diode-report');
  const wireSeq = useRef(0);
  const model = PN_DIODE_MODELS.find((d) => d.id === diodeId) ?? PN_DIODE_MODELS[0];

  useEffect(() => {
    saveJson(storage, 'pn-diode', { wires, diodeId, sourceVoltage, reostatOhm, compareU, history } satisfies Saved);
  }, [storage, wires, diodeId, sourceVoltage, reostatOhm, compareU, history]);

  const socket = analyzeDutSocket(wires);
  const op = pnOperatingPoint(model, socket.orientation, sourceVoltage, reostatOhm);
  const uDisplay = addNoise(op.diodeVoltage, { enabled: noise.enabled, seed: noise.seed, key: 'pn-u', relative: 0.01, absolute: 0.0005 });
  const iDisplay = addNoise(op.current, { enabled: noise.enabled, seed: noise.seed, key: 'pn-i', relative: 0.01, absolute: 1e-7 });
  const kRect = rectificationCoefficient(model, compareU);
  const rDyn = dynamicResistance(Math.abs(op.diodeVoltage), op.current);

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
    const dir = socket.orientation;
    if (!op.connected || (dir !== 'forward' && dir !== 'reverse')) return;
    setHistory((prev) => [...prev, {
      dir,
      u: Math.abs(op.diodeVoltage),
      i: op.current,
      r: dynamicResistance(op.diodeVoltage, op.current),
      model: model.id,
    }]);
  };

  const fwd = useMemo(() => vaxForwardPoints(model), [model]);
  const rev = useMemo(() => vaxReversePoints(model), [model]);
  const fwdMeas = history.filter((m) => m.model === model.id && m.dir === 'forward').map((m) => ({ x: m.u, y: m.i * 1000 }));
  const revMeas = history.filter((m) => m.model === model.id && m.dir === 'reverse').map((m) => ({ x: -m.u, y: m.i * 1e6 }));

  const resultRows = [
    { name: t('pn.voltage'), value: formatVolt(uDisplay), unit: '' },
    { name: t('pn.current'), value: formatAmpere(iDisplay), unit: '' },
    { name: t('pn.resistance'), value: Number.isFinite(rDyn) ? formatOhm(rDyn) : '—', unit: '' },
    { name: t('pn.rectification'), value: Number.isFinite(kRect) ? kRect.toExponential(2) : '—', unit: '' },
    { name: t('pn.orientation.forward'), value: t(`pn.orientation.${socket.orientation}`), unit: '' },
  ];

  const histRows = history.filter((m) => m.model === model.id);

  if (showReport) {
    return (
      <ReportView
        title={t('labs.pn-diode.title')}
        goal={t('pn.goal')}
        schematic={<Schematic t={t} />}
        report={report}
        onReportChange={setReport}
        onBack={() => setShowReport(false)}
        t={t}
      >
        <section className="panel">
          <h3>{t('pn.direction.forward')}</h3>
          <MeasurementTable rows={histRows.filter((m) => m.dir === 'forward')} t={t} />
        </section>
        <section className="panel">
          <h3>{t('pn.direction.reverse')}</h3>
          <MeasurementTable rows={histRows.filter((m) => m.dir === 'reverse')} t={t} />
        </section>
        <section className="panel">
          <h3>{t('pn.rectification')}</h3>
          <DataTable
            columns={[{ key: 'name', label: t('wheatstone.col.name') }, { key: 'value', label: t('wheatstone.col.value') }, { key: 'unit', label: t('wheatstone.col.unit') }]}
            rows={[
              { name: t('pn.rectification'), value: Number.isFinite(kRect) ? kRect.toExponential(3) : '—', unit: '' },
              { name: 'U', value: compareU.toFixed(2), unit: 'V' },
            ]}
          />
        </section>
      </ReportView>
    );
  }

  return (
    <div className="lab-body">
      <p>{t('pn.goal')}</p>
      <p className="muted">{t('pn.instructions')}</p>
      <div className="lab-layout">
        <section className="panel">
          <h2>{t('pn.stand')}</h2>
          <div className="stand-frame">
            <TerminalStand
              terminals={TERMINALS}
              wires={wires}
              selectedTerminal={selectedTerminal}
              onTerminalClick={onTerminal}
              onWireClick={(id) => setWires((prev) => prev.filter((w) => w.id !== id))}
              onSvgClick={() => setSelectedTerminal(null)}
            >
              <Schematic t={t} />
            </TerminalStand>
          </div>
          <p className="muted">{t('wheatstone.wireHint')}</p>
        </section>
        <aside className="side">
          <section className="panel">
            <h2>{t('pn.controls')}</h2>
            <Select label={t('pn.select')} value={diodeId} onChange={setDiodeId} options={PN_DIODE_MODELS.map((d) => ({ value: d.id, label: t(d.labelKey) }))} />
            <NumberInput label={t('pn.sourceVoltage')} value={sourceVoltage} onChange={setSourceVoltage} min={0} max={20} step={0.1} unit="V" />
            <NumberInput label={t('pn.seriesR')} value={reostatOhm} onChange={setReostatOhm} min={1} max={10000} step={1} unit="Ω" />
            <NumberInput label={t('pn.compareU')} value={compareU} onChange={setCompareU} min={0.1} max={1.0} step={0.05} unit="V" />
            <div className="button-row">
              <Button onClick={() => setWires([])}>{t('wheatstone.clearWires')}</Button>
              <Button onClick={() => setShowReport(true)}>{t('pn.report')}</Button>
              <Button onClick={measure} className="primary" disabled={!op.connected}>{t('pn.measure')}</Button>
            </div>
            <p className="muted">{model.assumption}</p>
            <p className="muted">{t('pn.assumption')}</p>
          </section>
          <section className="panel">
            <h2>{t('pn.results')}</h2>
            <DataTable columns={[{ key: 'name', label: t('wheatstone.col.name') }, { key: 'value', label: t('wheatstone.col.value') }, { key: 'unit', label: t('wheatstone.col.unit') }]} rows={resultRows} />
            {socket.orientation === 'short' ? <p className="status-bad">{t('pn.warn.short')}</p> : null}
            {!op.connected && socket.orientation === 'open' ? <p className="status-warn">{t('pn.warn.open')}</p> : null}
            {op.overcurrent ? <p className="status-bad">{t('pn.warn.overcurrent')}</p> : null}
          </section>
          <section className="panel">
            <h2>{t('pn.direction.forward')} VAX</h2>
            <LineChart series={[{ name: t('pn.direction.forward'), points: fwd }, { name: t('pn.measure'), points: fwdMeas }]} xLabel="U, V" yLabel="I, mA" yMin={0} yMax={Math.max(20, ...fwd.map((p) => p.y)) * 1.1} />
          </section>
          <section className="panel">
            <h2>{t('pn.direction.reverse')} VAX</h2>
            <LineChart series={[{ name: t('pn.direction.reverse'), points: rev }, { name: t('pn.measure'), points: revMeas }]} xLabel="U, V" yLabel="I, µA" />
          </section>
        </aside>
      </div>
    </div>
  );
}
