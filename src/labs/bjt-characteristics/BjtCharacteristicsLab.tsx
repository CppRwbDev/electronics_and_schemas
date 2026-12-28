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
  effectiveBeta,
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

function Schematic({ t, cc }: { t: (k: string) => string; cc: boolean }) {
  return (
    <>
      <rect x="120" y="200" width="140" height="100" rx="10" className="component-body" />
      <text x="190" y="245" textAnchor="middle" className="component-label">ES-4</text>
      <text x="190" y="272" textAnchor="middle" className="component-value">{t('bjtc.standName')}</text>
      <circle cx="640" cy="300" r="80" className="component-body" />
      <text x="640" y="290" textAnchor="middle" className="component-label">VT</text>
      <text x="640" y="312" textAnchor="middle" className="component-value">MP42</text>
      <line x1="640" y1="220" x2="640" y2="380" stroke="#33415c" strokeWidth="2" />
      <line x1="560" y1="300" x2="720" y2="300" stroke="#33415c" strokeWidth="2" />
      <text x="745" y="215" textAnchor="middle" className="component-label">B</text>
      <text x="745" y="305" textAnchor="middle" className="component-label">E</text>
      <text x="745" y="395" textAnchor="middle" className="component-label">C</text>
      <line x1="720" y1="300" x2="820" y2="300" stroke="#33415c" strokeWidth="2" />
      <line x1="820" y1="300" x2="820" y2="170" stroke="#33415c" strokeWidth="2" />
      <text x="850" y="160" className="component-value">Ek</text>
      <line x1="640" y1="380" x2="640" y2="470" stroke="#33415c" strokeWidth="2" />
      <line x1="560" y1="300" x2="560" y2="470" stroke="#33415c" strokeWidth="2" />
      <line x1="560" y1="470" x2="820" y2="470" stroke="#33415c" strokeWidth="2" />
      <line x1="820" y1="470" x2="820" y2="300" stroke="#33415c" strokeWidth="2" />
      <text x="420" y="540" textAnchor="middle" className="component-value">{t(cc ? 'bjtc.caption.cc' : 'bjtc.caption')}</text>
    </>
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

  const live = mode === 'ceInput'
    ? { ube: inputPt.ube, uce: inputPt.uce, ib: inputPt.ib, ic: inputPt.ic, ibTarget: NaN }
    : mode === 'ceOutput'
      ? { ube: outputPt.ube, uce: outputPt.uce, ib: outputPt.ib, ic: outputPt.ic, ibTarget: outputIbUa * 1e-6 }
      : mode === 'ccInput'
        ? { ube: ccInPt.ube, uce: ccInPt.uek, ib: ccInPt.ib, ic: ccInPt.ic, ibTarget: NaN }
        : { ube: ccOutPt.ube, uce: ccOutPt.uek, ib: ccOutPt.ib, ic: ccOutPt.ie - ccOutPt.ib, ibTarget: ccOutIbUa * 1e-6 };
  const ieLive = live.ib + live.ic; // |Ie| = |Ib| + |Ic| in all modes
  const betaEff = effectiveBeta(live.ib, live.ic);

  const ibD = addNoise(live.ib, { enabled: noise.enabled, seed: noise.seed, key: 'bjtc-ib', relative: 0.015, absolute: 1e-8 });
  const icD = addNoise(live.ic, { enabled: noise.enabled, seed: noise.seed, key: 'bjtc-ic', relative: 0.015, absolute: 1e-7 });
  const ieD = addNoise(ieLive, { enabled: noise.enabled, seed: noise.seed, key: 'bjtc-ie', relative: 0.015, absolute: 1e-7 });
  const betaD = addNoise(betaEff, { enabled: noise.enabled, seed: noise.seed, key: 'bjtc-beta', relative: 0.02, absolute: 0.2 });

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

  const isCc = mode === 'ccInput' || mode === 'ccOutput';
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
            <TerminalStand terminals={[]} wires={[]} onTerminalClick={() => undefined}>
              <Schematic t={t} cc={isCc} />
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
                { name: isCc ? 'U_EK' : 'U_CE', value: live.uce.toFixed(1), unit: 'V' },
                { name: 'I_B', value: formatAmpere(ibD), unit: '' },
                { name: isCc ? 'I_E' : 'I_C', value: formatAmpere(isCc ? ieD : icD), unit: '' },
                { name: 'β = Ic/Ib', value: Number.isFinite(betaD) ? betaD.toFixed(1) : '—', unit: '' },
              ]}
            />
            {warnings.map((w) => (
              <p key={w} className="status-warn">{w}</p>
            ))}
          </section>
          <section className="panel">
            <h2>{t('bjtc.chart')}</h2>
            <LineChart
              series={chartSeries}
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
