import { useMemo, useState } from 'react';
import type { LabPageProps } from '../../core/types';
import { Button } from '../../core/components/Button';
import { DataTable } from '../../core/components/DataTable';
import { NumberInput } from '../../core/components/NumberInput';
import { Select } from '../../core/components/Select';
import { TerminalStand } from '../../core/components/TerminalStand';
import { LineChart } from '../../core/components/LineChart';
import { ReportView, useReportFields } from '../../core/components/ReportView';
import { formatAmpere } from '../../core/format';
import { addNoise } from '../../core/noise';
import { loadJson } from '../../core/storage';
import {
  ccInputPoint,
  ccInputSeries,
  ccOutputPoint,
  ccOutputSeries,
  CC_INPUT_UCE_PRESETS,
  CC_OUTPUT_IB_PRESETS_UA,
  inputPoint,
  inputSeries,
  MP42_BETA_DEFAULT,
  mp42WithBeta,
  OUTPUT_IB_PRESETS_UA,
  outputPoint,
  outputSeries,
  INPUT_UCE_PRESETS,
  type CcInputMeasurement,
  type CcOutputMeasurement,
  type InputMeasurement,
  type OutputMeasurement,
} from './model';

type Mode = 'ceInput' | 'ceOutput' | 'ccInput' | 'ccOutput';

interface Saved {
  mode?: string;
  beta: number;
  inputUce: number;
  outputIbUa: number;
  ccInUek: number;
  ccInUbkMv: number;
  ccOutIbUa: number;
  ccOutUek: number;
  inputMeasurements: InputMeasurement[];
  outputMeasurements: OutputMeasurement[];
  ccInputMeasurements: CcInputMeasurement[];
  ccOutputMeasurements: CcOutputMeasurement[];
}

function normalizeMode(raw: string | undefined): Mode {
  if (raw === 'ccInput' || raw === 'ccOutput') return raw;
  if (raw === 'output') return 'ceOutput';
  return 'ceInput';
}

const STAND_WIRE = '#33415c';
const STAND_RAIL = '#64748b';
const STAND_POST = '#9aa6b2';

function standWire(d: string) {
  return <path d={d} fill="none" stroke={STAND_WIRE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />;
}

function SourceBox({
  x, y, caption, readout, positiveTop = true,
}: {
  x: number; y: number; caption: string; readout: string; positiveTop?: boolean;
}) {
  return (
    <g className="art-source" pointerEvents="none">
      <rect x={x} y={y} width={120} height={96} rx={10} className="art-case" />
      <rect x={x + 8} y={y + 8} width={104} height={80} rx={6} className="art-case-inset" />
      <text x={x + 60} y={y + 24} textAnchor="middle" className="component-label">{caption}</text>
      <text x={x + 20} y={y + 50} className="component-label">{positiveTop ? '+' : '−'}</text>
      <text x={x + 20} y={y + 88} className="component-label">{positiveTop ? '−' : '+'}</text>
      <rect x={x + 30} y={y + 34} width={80} height={40} rx={5} className="art-lcd" />
      <text x={x + 70} y={y + 60} textAnchor="middle" className="art-lcd-text">{readout}</text>
      <circle cx={x + 60} cy={y} r={5} fill={STAND_POST} stroke="#4a545e" strokeWidth={1.4} />
      <circle cx={x + 60} cy={y + 96} r={5} fill={STAND_POST} stroke="#4a545e" strokeWidth={1.4} />
    </g>
  );
}

function PanelMeter({
  x, y, caption, unit, value, max, readout, testid,
}: {
  x: number; y: number; caption: string; unit: string;
  value: number; max: number; readout: string; testid?: string;
}) {
  const t = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  const angle = -60 + t * 120;
  const cx = x + 60;
  const cy = y + 60;
  const pos = (deg: number, r: number) => ({
    x: cx + Math.sin((deg * Math.PI) / 180) * r,
    y: cy - Math.cos((deg * Math.PI) / 180) * r,
  });
  return (
    <g className="art-meter" pointerEvents="none">
      <rect x={x} y={y} width={120} height={116} rx={10} className="art-case" />
      <rect x={x + 8} y={y + 8} width={104} height={100} rx={6} className="art-case-inset" />
      <text x={cx} y={y + 24} textAnchor="middle" className="component-label">{caption}</text>
      <circle cx={cx} cy={cy} r={22} className="art-dial" />
      {[-60, -30, 0, 30, 60].map((deg) => {
        const p1 = pos(deg, 15);
        const p2 = pos(deg, 21);
        return <line key={deg} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} className="art-tick" />;
      })}
      <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${cx}px ${cy}px` }} className="meter-needle">
        <polygon points={`${cx - 2.5},${cy + 7} ${cx + 2.5},${cy + 7} ${cx},${cy - 18}`} fill="#b71c1c" />
        <circle cx={cx} cy={cy} r={3.2} fill="#3e342c" />
      </g>
      <text x={cx} y={y + 96} textAnchor="middle" className="component-value">{unit}</text>
      <text x={cx} y={y + 110} textAnchor="middle" className="component-value" data-testid={testid}>{readout}</text>
      <circle cx={x} cy={y + 58} r={5} fill={STAND_POST} stroke="#4a545e" strokeWidth={1.4} />
      <circle cx={x + 120} cy={y + 58} r={5} fill={STAND_POST} stroke="#4a545e" strokeWidth={1.4} />
    </g>
  );
}

function LcdBox({ x, y, label, value }: { x: number; y: number; label: string; value: string }) {
  return (
    <g pointerEvents="none">
      <rect x={x} y={y} width={180} height={52} rx={6} className="art-lcd" />
      <text x={x + 90} y={y + 18} textAnchor="middle" className="component-value">{label}</text>
      <text x={x + 90} y={y + 42} textAnchor="middle" className="art-lcd-text">{value}</text>
    </g>
  );
}

interface StandView {
  inCaption: string;
  inSet: string;
  outCaption: string;
  outSet: string;
  inLabel: string;
  inValue: string;
  outLabel: string;
  outValue: string;
  ibUa: number;
  ibText: string;
  ioMa: number;
  ioText: string;
  ioCaption: string;
  overcurrent: boolean;
}

function Schematic({ t, cc, view }: { t: (k: string) => string; cc: boolean; view?: StandView }) {
  const dash = '—';
  const node = (x: number, y: number) => <circle key={`${x}-${y}`} cx={x} cy={y} r={3} fill={STAND_WIRE} />;
  return (
    <g data-testid="bjtc-schematic">
      {/* common rails: CC -> collector on top (−), CE -> emitter/common on bottom (0 V) */}
      {cc ? (
        <g>
          <line x1="40" y1="115" x2="965" y2="115" stroke={STAND_RAIL} strokeWidth="3" />
          <text x="55" y="111" className="component-value">−</text>
          <text x="950" y="111" className="component-value">−</text>
        </g>
      ) : (
        <g>
          <line x1="60" y1="535" x2="940" y2="535" stroke={STAND_RAIL} strokeWidth="3" />
          {[70, 930].map((gx) => (
            <g key={gx} stroke={STAND_RAIL} strokeWidth="2" fill="none">
              <line x1={gx - 12} y1="538" x2={gx + 12} y2="538" />
              <line x1={gx - 8} y1="543" x2={gx + 8} y2="543" />
              <line x1={gx - 4} y1="548" x2={gx + 4} y2="548" />
            </g>
          ))}
        </g>
      )}

      {/* wiring: UE -> emitter to bottom rail; UK -> collector to top rail.
          The I_C/I_E meter is in series: transistor -> meter -> output source. */}
      {/* wiring keeps clear of the can: UE -> C-I_C-Uce"−" / "+"->E rail;
          UK -> E-I_E-Uek"+" / Uek"−"->top rail->C (drops beside the can) */}
      {cc ? (
        <g>
          {standWire('M590 412 V458 H700')}
          {standWire('M820 458 H985 V312 H972 Q962 302 952 312 H890 V320')}
          {standWire('M680 115 V445 H650 V412')}
          {standWire('M620 412 V445 H602 Q590 431 578 445 H360 V338 H330')}
          {standWire('M110 320 V295 H195 V338 H210')}
          {standWire('M110 416 V432 H40 V115')}
          {standWire('M890 416 V432 H965 V115')}
          {node(680, 115)}
          {node(40, 115)}
          {node(965, 115)}
        </g>
      ) : (
        <g>
          {standWire('M590 412 V535')}
          {standWire('M620 412 V430 H602 Q590 416 578 430 H360 V338 H330')}
          {standWire('M650 412 V458 H700')}
          {standWire('M820 458 H878 Q888 448 898 458 H985 V312 H890 V320')}
          {standWire('M110 320 V295 H195 V338 H210')}
          {standWire('M110 416 V535')}
          {standWire('M890 416 V535')}
          {node(590, 535)}
          {node(110, 535)}
          {node(890, 535)}
        </g>
      )}

      {/* instruments */}
      <SourceBox x={50} y={320} caption={view?.inCaption ?? dash} readout={view?.inSet ?? dash} positiveTop={cc} />
      <SourceBox x={830} y={320} caption={view?.outCaption ?? dash} readout={view?.outSet ?? dash} positiveTop={cc} />
      <PanelMeter
        x={210} y={280} caption="I_B" unit="µA"
        value={view?.ibUa ?? 0} max={500}
        readout={view?.ibText ?? dash} testid="bjtc-meter-ib"
      />
      <PanelMeter
        x={700} y={400} caption={view?.ioCaption ?? 'I_C'} unit="mA"
        value={view?.ioMa ?? 0} max={60}
        readout={view?.ioText ?? dash} testid="bjtc-meter-io"
      />
      {view?.overcurrent ? (
        <g data-testid="bjtc-overcurrent">
          <circle cx="802" cy="268" r="11" fill="#c62828" stroke="#7f1d1d" strokeWidth="1.5" />
          <text x="802" y="273" textAnchor="middle" fontSize="14" fontWeight="800" fill="#fff">!</text>
        </g>
      ) : null}
      <LcdBox x={160} y={556} label={view?.inLabel ?? 'U_BE'} value={view?.inValue ?? dash} />
      <LcdBox x={620} y={556} label={view?.outLabel ?? 'U_CE'} value={view?.outValue ?? dash} />

      {/* MP42 all-metal top-hat can; glass only in the lead insulators */}
      <g data-testid="bjtc-can">
        <ellipse cx="620" cy="256" rx="42" ry="10" fill="#b9c2cc" stroke="#5b6670" strokeWidth="1.5" />
        <rect x="582" y="256" width="76" height="94" rx="8" fill="#a8b2bd" stroke="#5b6670" strokeWidth="1.6" />
        <ellipse cx="620" cy="253" rx="38" ry="7" fill="#c6cfd8" opacity="0.7" />
        <text x="620" y="318" textAnchor="middle" className="component-label">MP42</text>
        <text x="620" y="340" textAnchor="middle" className="component-value">p-n-p</text>
        {([590, 620, 650] as const).map((lx) => (
          <g key={lx}>
            <rect x={lx - 6} y="352" width="12" height="30" rx="6" fill="#d7ecf5" fillOpacity="0.85" stroke="#7fa8c9" strokeWidth="1.3" />
            <path d={`M${lx} 350 V412`} stroke="#b87333" strokeWidth="3.5" strokeLinecap="round" />
          </g>
        ))}
      </g>
      <text x="603" y="402" textAnchor="middle" className="component-label">E</text>
      <text x="633" y="402" textAnchor="middle" className="component-label">B</text>
      <text x="663" y="402" textAnchor="middle" className="component-label">C</text>

      <text x="500" y="140" textAnchor="middle" className="component-value">
        {t(cc ? 'bjtc.caption.cc' : 'bjtc.caption')}
      </text>
      <text x="500" y="162" textAnchor="middle" className="component-value">
        {t('bjtc.pinoutShartli')}
      </text>
    </g>
  );
}

export default function BjtCharacteristicsLab({ storage, noise, t }: LabPageProps) {
  const saved = useMemo<Saved | null>(() => loadJson<Saved | null>(storage, 'bjt-characteristics', null), [storage]);
  const [mode, setMode] = useState<Mode>(normalizeMode(saved?.mode));
  const [beta, setBeta] = useState(saved?.beta ?? MP42_BETA_DEFAULT);
  const [inputUce, setInputUce] = useState(saved?.inputUce ?? 4);
  const [inputUbeMv, setInputUbeMv] = useState(300);
  const [outputIbUa, setOutputIbUa] = useState(saved?.outputIbUa ?? 100);
  const [outputUce, setOutputUce] = useState(6);
  const [ccInUek, setCcInUek] = useState(saved?.ccInUek ?? 4);
  const [ccInUbkMv, setCcInUbkMv] = useState(saved?.ccInUbkMv ?? 3680);
  const [ccOutIbUa, setCcOutIbUa] = useState(saved?.ccOutIbUa ?? 150);
  const [ccOutUek, setCcOutUek] = useState(saved?.ccOutUek ?? 6);
  const [inputMeasurements, setInputMeasurements] = useState<InputMeasurement[]>(saved?.inputMeasurements ?? []);
  const [outputMeasurements, setOutputMeasurements] = useState<OutputMeasurement[]>(saved?.outputMeasurements ?? []);
  const [ccInputMeasurements, setCcInputMeasurements] = useState<CcInputMeasurement[]>(saved?.ccInputMeasurements ?? []);
  const [ccOutputMeasurements, setCcOutputMeasurements] = useState<CcOutputMeasurement[]>(saved?.ccOutputMeasurements ?? []);
  const [showReport, setShowReport] = useState(false);
  const [report, setReport] = useReportFields(storage, 'bjt-characteristics-report');

  const p = useMemo(() => mp42WithBeta(beta), [beta]);
  const inputPt = useMemo(() => inputPoint(p, inputUbeMv / 1000, inputUce), [p, inputUbeMv, inputUce]);
  const outputPt = useMemo(() => outputPoint(p, outputIbUa * 1e-6, outputUce), [p, outputIbUa, outputUce]);
  const ccInPt = useMemo(() => ccInputPoint(p, ccInUbkMv / 1000, ccInUek), [p, ccInUbkMv, ccInUek]);
  const ccOutPt = useMemo(() => ccOutputPoint(p, ccOutIbUa * 1e-6, ccOutUek), [p, ccOutIbUa, ccOutUek]);

  const isCc = mode === 'ccInput' || mode === 'ccOutput';
  const isInputMode = mode === 'ceInput' || mode === 'ccInput';
  const live = mode === 'ceInput'
    ? { ube: inputPt.ube, uce: inputPt.uce, ib: inputPt.ib, ic: inputPt.ic, ibTarget: NaN }
    : mode === 'ceOutput'
      ? { ube: outputPt.ube, uce: outputPt.uce, ib: outputPt.ib, ic: outputPt.ic, ibTarget: outputIbUa * 1e-6 }
      : mode === 'ccInput'
        ? { ube: ccInPt.ube, uce: ccInPt.uek, ib: ccInPt.ib, ic: ccInPt.ic, ibTarget: NaN }
        : { ube: ccOutPt.ube, uce: ccOutPt.uek, ib: ccOutPt.ib, ic: ccOutPt.ie - ccOutPt.ib, ibTarget: ccOutIbUa * 1e-6 };
  const ieLive = live.ib + live.ic; // |Ie| = |Ib| + |Ic| in all modes

  const ibD = addNoise(live.ib, { enabled: noise.enabled, seed: noise.seed, key: 'bjtc-ib', relative: 0.015, absolute: 1e-8 });
  const icD = addNoise(live.ic, { enabled: noise.enabled, seed: noise.seed, key: 'bjtc-ic', relative: 0.015, absolute: 1e-7 });
  const ieD = addNoise(ieLive, { enabled: noise.enabled, seed: noise.seed, key: 'bjtc-ie', relative: 0.015, absolute: 1e-7 });
  // beta from the displayed (noisy) currents: UE beta=Ic/Ib, UK beta=Ie/Ib-1
  const betaShown = ibD > 1e-12 ? (isCc ? ieD / ibD - 1 : icD / ibD) : NaN;

  const measure = () => {
    if (mode === 'ceInput') {
      setInputMeasurements((prev) => [...prev, { kind: 'input', uce: inputPt.uce, ube: inputPt.ube, ib: inputPt.ib }]);
    } else if (mode === 'ceOutput') {
      setOutputMeasurements((prev) => [...prev, {
        kind: 'output',
        ibTarget: outputIbUa * 1e-6,
        uce: outputPt.uce,
        ube: outputPt.ube,
        ib: outputPt.ib,
        ic: outputPt.ic,
      }]);
    } else if (mode === 'ccInput') {
      setCcInputMeasurements((prev) => [...prev, {
        kind: 'ccInput', uek: ccInPt.uek, ubk: ccInPt.ubk, ube: ccInPt.ube, ib: ccInPt.ib, ic: ccInPt.ic,
      }]);
    } else {
      setCcOutputMeasurements((prev) => [...prev, {
        kind: 'ccOutput', ibTarget: ccOutIbUa * 1e-6, uek: ccOutPt.uek, ube: ccOutPt.ube, ib: ccOutPt.ib, ie: ccOutPt.ie,
      }]);
    }
  };

  const ubkLive = live.uce - live.ube; // |U_BC| in CC modes
  const fmtStandV = (v: number) => (v < 1 ? `${(v * 1000).toFixed(0)} mV` : `${v.toFixed(2)} V`);
  const standView: StandView = {
    inCaption: isInputMode ? (isCc ? t('bjtc.ubk') : t('bjtc.ube')) : 'Ib',
    inSet: mode === 'ceInput' ? `${inputUbeMv} mV`
      : mode === 'ceOutput' ? `${outputIbUa} µA`
      : mode === 'ccInput' ? `${ccInUbkMv} mV`
      : `${ccOutIbUa} µA`,
    outCaption: isCc ? t('bjtc.outputUek') : t('bjtc.outputUce'),
    outSet: mode === 'ceInput' ? `${inputUce} V`
      : mode === 'ceOutput' ? `${outputUce} V`
      : mode === 'ccInput' ? `${ccInUek} V`
      : `${ccOutUek} V`,
    inLabel: isCc ? 'U_BK' : 'U_BE',
    inValue: isCc ? fmtStandV(Math.max(0, ubkLive)) : fmtStandV(live.ube),
    outLabel: isCc ? 'U_EK' : 'U_CE',
    outValue: fmtStandV(live.uce),
    ibUa: ibD * 1e6,
    ibText: formatAmpere(ibD),
    ioMa: (isCc ? ieD : icD) * 1e3,
    ioText: formatAmpere(isCc ? ieD : icD),
    ioCaption: isCc ? 'I_E' : 'I_C',
    overcurrent: live.ic > 0.05,
  };
  const chartSeries = mode === 'ceInput' ? inputSeries(inputMeasurements)
    : mode === 'ceOutput' ? outputSeries(outputMeasurements)
      : mode === 'ccInput' ? ccInputSeries(ccInputMeasurements)
        : ccOutputSeries(ccOutputMeasurements);
  const chart = mode === 'ceInput'
    ? { xLabel: 'U_BE, mV', yLabel: 'I_B, µA', xMax: 450 }
    : mode === 'ceOutput'
      ? { xLabel: '|U_CE|, V', yLabel: 'I_C, mA', xMax: 12 }
      : mode === 'ccInput'
        ? { xLabel: '|U_BK|, mV', yLabel: 'I_B, µA', xMax: 10000 }
        : { xLabel: '|U_EK|, V', yLabel: 'I_E, mA', xMax: 12 };

  const inputRows = inputMeasurements.map((m, i) => ({
    no: i + 1,
    uce: m.uce.toFixed(0),
    ube: (m.ube * 1000).toFixed(0),
    ib: (m.ib * 1e6).toFixed(1),
  }));
  const outputRows = outputMeasurements.map((m, i) => ({
    no: i + 1,
    ib: (m.ibTarget * 1e6).toFixed(0),
    uce: m.uce.toFixed(1),
    ube: (m.ube * 1000).toFixed(0),
    ic: (m.ic * 1e3).toFixed(2),
  }));
  const ccInputRows = ccInputMeasurements.map((m, i) => ({
    no: i + 1,
    uek: m.uek.toFixed(0),
    ubk: (m.ubk * 1000).toFixed(0),
    ube: (m.ube * 1000).toFixed(0),
    ib: (m.ib * 1e6).toFixed(1),
  }));
  const ccOutputRows = ccOutputMeasurements.map((m, i) => ({
    no: i + 1,
    ib: (m.ibTarget * 1e6).toFixed(0),
    uek: m.uek.toFixed(1),
    ube: (m.ube * 1000).toFixed(0),
    ie: (m.ie * 1e3).toFixed(2),
  }));

  const warnings: string[] = [];
  if ((mode === 'ceInput' && inputUbeMv > 500) || (mode === 'ccInput' && ccInPt.ube > 0.75)) warnings.push(t('bjtc.warn.ube'));
  if (mode === 'ceInput' && inputUce > 10) warnings.push(t('bjtc.warn.uce'));
  if (mode === 'ccInput' && ccInPt.ube <= 0.02) warnings.push(t('bjtc.warn.ubk'));
  if (live.ic > 0.05) warnings.push(t('bjtc.warn.ic'));

  if (showReport) {
    return (
      <ReportView
        title={t('labs.bjt-characteristics.title')}
        goal={t('bjtc.goal')}
        schematic={<Schematic t={t} cc={isCc} />}
        report={report}
        onReportChange={setReport}
        onBack={() => setShowReport(false)}
        t={t}
      >
        <section className="panel">
          <h3>{t('bjtc.inputTitle')}</h3>
          <DataTable
            columns={[
              { key: 'no', label: t('pn.col.point') },
              { key: 'uce', label: 'Uce, V' },
              { key: 'ube', label: 'Ube, mV' },
              { key: 'ib', label: 'Ib, µA' },
            ]}
            rows={inputRows}
            emptyText="—"
          />
        </section>
        <section className="panel">
          <h3>{t('bjtc.outputTitle')}</h3>
          <DataTable
            columns={[
              { key: 'no', label: t('pn.col.point') },
              { key: 'ib', label: 'Ib, µA' },
              { key: 'uce', label: 'Uce, V' },
              { key: 'ube', label: 'Ube, mV' },
              { key: 'ic', label: 'Ic, mA' },
            ]}
            rows={outputRows}
            emptyText="—"
          />
        </section>
        <section className="panel">
          <h3>{t('bjtc.ccInputTitle')}</h3>
          <DataTable
            columns={[
              { key: 'no', label: t('pn.col.point') },
              { key: 'uek', label: 'Uek, V' },
              { key: 'ubk', label: 'Ubk, mV' },
              { key: 'ube', label: 'Ube, mV' },
              { key: 'ib', label: 'Ib, µA' },
            ]}
            rows={ccInputRows}
            emptyText="—"
          />
        </section>
        <section className="panel">
          <h3>{t('bjtc.ccOutputTitle')}</h3>
          <DataTable
            columns={[
              { key: 'no', label: t('pn.col.point') },
              { key: 'ib', label: 'Ib, µA' },
              { key: 'uek', label: 'Uek, V' },
              { key: 'ube', label: 'Ube, mV' },
              { key: 'ie', label: 'Ie, mA' },
            ]}
            rows={ccOutputRows}
            emptyText="—"
          />
        </section>
      </ReportView>
    );
  }

  return (
    <div className="lab-body">
      <p>{t('bjtc.goal')}</p>
      <p className="muted">{t('bjtc.instructions')}</p>
      <p className="muted">{t('bjtc.modelNote')}</p>
      <div className="lab-layout">
        <section className="panel">
          <h2>{t('bjtc.stand')}</h2>
          <div className="stand-frame">
            <TerminalStand variant="bench" terminals={[]} wires={[]} onTerminalClick={() => undefined}>
              <Schematic t={t} cc={isCc} view={standView} />
            </TerminalStand>
          </div>
        </section>
        <aside className="side">
          <section className="panel">
            <h2>{t('bjtc.controls')}</h2>
            <Select
              label={t('bjtc.mode')}
              value={mode}
              onChange={(v) => setMode(v as Mode)}
              options={[
                { value: 'ceInput', label: t('bjtc.mode.input') },
                { value: 'ceOutput', label: t('bjtc.mode.output') },
                { value: 'ccInput', label: t('bjtc.mode.ccInput') },
                { value: 'ccOutput', label: t('bjtc.mode.ccOutput') },
              ]}
            />
            <NumberInput label={t('bjtc.beta')} value={beta} onChange={setBeta} min={5} max={100} step={1} />
            {mode === 'ceInput' ? (
              <>
                <div className="button-row">
                  {INPUT_UCE_PRESETS.map((u) => (
                    <Button key={u} onClick={() => setInputUce(u)} className={inputUce === u ? 'primary' : ''}>{u} V</Button>
                  ))}
                </div>
                <NumberInput label={t('bjtc.ube')} value={inputUbeMv} onChange={setInputUbeMv} min={0} max={600} step={5} unit="mV" />
              </>
            ) : mode === 'ceOutput' ? (
              <>
                <div className="button-row">
                  {OUTPUT_IB_PRESETS_UA.map((u) => (
                    <Button key={u} onClick={() => setOutputIbUa(u)} className={outputIbUa === u ? 'primary' : ''}>{u} µA</Button>
                  ))}
                </div>
                <NumberInput label={t('bjtc.outputUce')} value={outputUce} onChange={setOutputUce} min={2} max={12} step={0.5} unit="V" />
              </>
            ) : mode === 'ccInput' ? (
              <>
                <div className="button-row">
                  {CC_INPUT_UCE_PRESETS.map((u) => (
                    <Button key={u} onClick={() => { setCcInUek(u); setCcInUbkMv(u * 1000 - 320); }} className={ccInUek === u ? 'primary' : ''}>{u} V</Button>
                  ))}
                </div>
                <NumberInput label={t('bjtc.ubk')} value={ccInUbkMv} onChange={setCcInUbkMv} min={0} max={ccInUek * 1000 - 100} step={10} unit="mV" />
              </>
            ) : (
              <>
                <div className="button-row">
                  {CC_OUTPUT_IB_PRESETS_UA.map((u) => (
                    <Button key={u} onClick={() => setCcOutIbUa(u)} className={ccOutIbUa === u ? 'primary' : ''}>{u} µA</Button>
                  ))}
                </div>
                <NumberInput label={t('bjtc.outputUek')} value={ccOutUek} onChange={setCcOutUek} min={2} max={12} step={0.5} unit="V" />
              </>
            )}
            <div className="button-row">
              <Button onClick={measure} className="primary">{t('bjtc.measure')}</Button>
              <Button onClick={() => {
                setInputMeasurements([]); setOutputMeasurements([]);
                setCcInputMeasurements([]); setCcOutputMeasurements([]);
              }}>{t('common.reset')}</Button>
              <Button onClick={() => setShowReport(true)}>{t('bjtc.report')}</Button>
            </div>
          </section>
          <section className="panel">
            <h2>{mode === 'ceInput' ? t('bjtc.inputTitle') : mode === 'ceOutput' ? t('bjtc.outputTitle') : mode === 'ccInput' ? t('bjtc.ccInputTitle') : t('bjtc.ccOutputTitle')}</h2>
            <DataTable
              columns={[
                { key: 'name', label: t('wheatstone.col.name') },
                { key: 'value', label: t('wheatstone.col.value') },
                { key: 'unit', label: t('wheatstone.col.unit') },
              ]}
              rows={[
                { name: 'U_BE', value: (live.ube * 1000).toFixed(0), unit: 'mV' },
                ...(isCc ? [{ name: 'U_BK', value: ubkLive.toFixed(2), unit: 'V' }] : []),
                { name: isCc ? 'U_EK' : 'U_CE', value: live.uce.toFixed(1), unit: 'V' },
                { name: 'I_B', value: formatAmpere(ibD), unit: '' },
                { name: isCc ? 'I_E' : 'I_C', value: formatAmpere(isCc ? ieD : icD), unit: '' },
                { name: isCc ? 'β = Ie/Ib − 1' : 'β = Ic/Ib', value: Number.isFinite(betaShown) ? betaShown.toFixed(1) : '—', unit: '' },
              ]}
            />
            {warnings.map((w) => (
              <p key={w} className="status-warn">{w}</p>
            ))}
          </section>
          <section className="panel">
            <h2>{t('bjtc.chart')}</h2>
            <LineChart
              series={chartSeries.map((s) => ({ ...s, dotsOnly: true }))}
              xLabel={chart.xLabel}
              yLabel={chart.yLabel}
              xMax={chart.xMax}
              width={520}
              height={260}
            />
          </section>
        </aside>
      </div>
    </div>
  );
}
