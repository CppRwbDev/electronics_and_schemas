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
import { VACUUM_HEATERS, vacuumDiodeCurrent, vacuumRegion } from './model';

interface Measurement { u: number; i: number; heater: number }
interface Saved { wires: Wire[]; heater: number; sourceVoltage: number; history?: Measurement[] }

const TERMINALS = [
  { id: 'IN', label: '+HV', x: 520, y: 300 },
  { id: 'OUT', label: '−', x: 520, y: 430 },
  { id: 'A', label: 'A', x: 700, y: 300 },
  { id: 'K', label: 'K', x: 700, y: 430 },
];

function Schematic({ t }: { t: (k: string) => string }) {
  return (
    <>
      <rect x="80" y="330" width="120" height="120" rx="10" className="component-body" />
      <text x="140" y="382" textAnchor="middle" className="component-label">HV</text>
      <text x="140" y="470" textAnchor="middle" className="component-value">{t('vac.sourceVoltage')}</text>
      <rect x="560" y="240" width="180" height="220" rx="16" className="component-body" />
      <text x="650" y="228" textAnchor="middle" className="component-label">P</text>
      <path d="M 610 380 L 690 380 L 650 330 Z" fill="#90a4ae" stroke="#33415c" strokeWidth="2" />
      <line x1="690" y1="380" x2="720" y2="380" stroke="#33415c" strokeWidth="3" />
      <path d="M 628 420 q 22 -14 44 0 q -22 14 -44 0" fill="none" stroke="#c62828" strokeWidth="3" />
      <text x="650" y="470" textAnchor="middle" className="component-value">{t('vac.heater')}</text>
      <text x="500" y="285" textAnchor="middle" className="component-value">+</text>
      <text x="500" y="455" textAnchor="middle" className="component-value">−</text>
    </>
  );
}

export default function VacuumDiodeLab({ storage, noise, t }: LabPageProps) {
  const saved = useMemo<Saved | null>(() => loadJson<Saved | null>(storage, 'vacuum-diode', null), [storage]);
  const [wires, setWires] = useState<Wire[]>(saved?.wires ?? []);
  const [heater, setHeater] = useState(saved?.heater ?? 6.0);
  const [sourceVoltage, setSourceVoltage] = useState(saved?.sourceVoltage ?? 20);
  const [history, setHistory] = useState<Measurement[]>(saved?.history ?? []);
  const [selectedTerminal, setSelectedTerminal] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [report, setReport] = useReportFields(storage, 'vacuum-diode-report');
  const wireSeq = useRef(0);

  useEffect(() => {
    saveJson(storage, 'vacuum-diode', { wires, heater, sourceVoltage, history } satisfies Saved);
  }, [storage, wires, heater, sourceVoltage, history]);

  const socket = analyzeDutSocket(wires);
  const connected = socket.orientation === 'forward';
  const ua = connected ? Math.max(sourceVoltage, 0) : 0;
  const ia = connected && socket.orientation === 'forward' ? vacuumDiodeCurrent(ua, heater) : 0;
  const region = connected ? vacuumRegion(ua, heater) : 'reverse';

  const uDisplay = addNoise(ua, { enabled: noise.enabled, seed: noise.seed, key: 'vac-u', relative: 0.01, absolute: 0.05 });
  const iDisplay = addNoise(ia, { enabled: noise.enabled, seed: noise.seed, key: 'vac-i', relative: 0.02, absolute: 1e-7 });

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
    if (!connected) return;
    setHistory((prev) => [...prev, { u: ua, i: ia, heater }]);
  };

  const curve = useMemo(() => {
    const pts: Array<{ x: number; y: number }> = [];
    for (let u = 0; u <= 120; u += 2) pts.push({ x: u, y: vacuumDiodeCurrent(u, heater) * 1000 });
    return pts;
  }, [heater]);
  const measPoints = history.filter((m) => m.heater === heater).map((m) => ({ x: m.u, y: m.i * 1000 }));

  const resultRows = [
    { name: t('vac.anodeVoltage'), value: formatVolt(uDisplay), unit: '' },
    { name: t('vac.anodeCurrent'), value: formatAmpere(iDisplay), unit: '' },
    { name: t('vac.region'), value: t(`vac.region.${region}`), unit: '' },
    { name: t('pn.orientation.forward'), value: t(`pn.orientation.${socket.orientation}`), unit: '' },
  ];

  if (showReport) {
    return (
      <ReportView
        title={t('labs.vacuum-diode.title')}
        goal={t('vac.goal')}
        schematic={<Schematic t={t} />}
        report={report}
        onReportChange={setReport}
        onBack={() => setShowReport(false)}
        t={t}
      >
        <section className="panel">
          <h3>{t('vac.vax')}</h3>
          <p className="muted">{t('vac.modelAssumption')}</p>
          <DataTable
            columns={[
              { key: 'point', label: t('pn.col.point') },
              { key: 'heater', label: t('vac.heater') },
              { key: 'u', label: t('pn.col.u') },
              { key: 'i', label: t('vac.col.iMa') },
            ]}
            rows={history.map((m, i) => ({ point: i + 1, heater: m.heater.toFixed(1), u: m.u.toFixed(1), i: (m.i * 1000).toFixed(4) }))}
            emptyText="—"
          />
        </section>
      </ReportView>
    );
  }

  return (
    <div className="lab-body">
      <p>{t('vac.goal')}</p>
      <p className="muted">{t('vac.instructions')}</p>
      <p className="muted">{t('vac.modelAssumption')}</p>
      <div className="lab-layout">
        <section className="panel">
          <h2>{t('vac.stand')}</h2>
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
            <h2>{t('vac.controls')}</h2>
            <Select
              label={t('vac.heater')}
              value={String(heater)}
              onChange={(v) => setHeater(Number(v))}
              options={VACUUM_HEATERS.map((h) => ({ value: String(h), label: `${h.toFixed(1)} V` }))}
            />
            <NumberInput label={t('vac.sourceVoltage')} value={sourceVoltage} onChange={setSourceVoltage} min={0} max={120} step={1} unit="V" />
            <div className="button-row">
              <Button onClick={() => setWires([])}>{t('wheatstone.clearWires')}</Button>
              <Button onClick={() => setShowReport(true)}>{t('vac.report')}</Button>
              <Button onClick={measure} className="primary" disabled={!connected}>{t('pn.measure')}</Button>
            </div>
          </section>
          <section className="panel">
            <h2>{t('vac.results')}</h2>
            <DataTable columns={[{ key: 'name', label: t('wheatstone.col.name') }, { key: 'value', label: t('wheatstone.col.value') }, { key: 'unit', label: t('wheatstone.col.unit') }]} rows={resultRows} />
            {socket.orientation === 'reverse' ? <p className="status-warn">{t('led.warn.reverse')}</p> : null}
            {!connected && socket.orientation !== 'reverse' ? <p className="status-warn">{t('pn.warn.open')}</p> : null}
          </section>
          <section className="panel">
            <h2>{t('vac.vax')}</h2>
            <LineChart series={[{ name: t('vac.vax'), points: curve }, { name: t('pn.measure'), points: measPoints }]} xLabel="Ua, V" yLabel="Ia, mA" yMin={0} yMax={1.3} />
          </section>
        </aside>
      </div>
    </div>
  );
}
