import { useEffect, useMemo, useState } from 'react';
import type { LabPageProps } from '../../core/types';
import { Button } from '../../core/components/Button';
import { DataTable } from '../../core/components/DataTable';
import { Select } from '../../core/components/Select';
import { ReportView, useReportFields } from '../../core/components/ReportView';
import { loadJson, saveJson } from '../../core/storage';
import {
  EXPECTED_TRUTH,
  GATES,
  INPUT_COMBOS,
  LAWS,
  checkLaw,
  gateOutput,
  type GateId,
  type LawId,
  type LogicValue,
} from './model';

interface Row { a: LogicValue; b: LogicValue; out: LogicValue }
interface Saved { gate: GateId; a: LogicValue; b: LogicValue; rows?: Row[]; law?: LawId; lawOk?: boolean | null }

function comboIndex(a: LogicValue, b: LogicValue): number {
  return INPUT_COMBOS.findIndex(([x, y]) => x === a && y === b);
}

export default function LogicGatesLab({ storage, t }: LabPageProps) {
  const saved = useMemo<Saved | null>(() => loadJson<Saved | null>(storage, 'logic-gates', null), [storage]);
  const [gate, setGate] = useState<GateId>(saved?.gate ?? 'and');
  const [a, setA] = useState<LogicValue>(saved?.a ?? 0);
  const [b, setB] = useState<LogicValue>(saved?.b ?? 0);
  const [rows, setRows] = useState<Row[]>(saved?.rows ?? []);
  const [law, setLaw] = useState<LawId>(saved?.law ?? 'commutative');
  const [lawOk, setLawOk] = useState<boolean | null>(saved?.lawOk ?? null);
  const [showReport, setShowReport] = useState(false);
  const [report, setReport] = useReportFields(storage, 'logic-gates-report');

  useEffect(() => {
    saveJson(storage, 'logic-gates', { gate, a, b, rows, law, lawOk } satisfies Saved);
  }, [storage, gate, a, b, rows, law, lawOk]);

  const out = gateOutput(gate, a, b);

  const record = () => {
    setRows((prev) => [...prev, { a, b, out }]);
  };
  const runAll = () => {
    setRows(INPUT_COMBOS.map(([x, y]) => ({ a: x, b: y, out: gateOutput(gate, x, y) })));
  };
  const runLaw = () => {
    setLawOk(checkLaw(law).ok);
  };

  const tableRows = rows.map((r, i) => {
    const idx = comboIndex(r.a, r.b);
    const expected = idx >= 0 ? EXPECTED_TRUTH[gate][idx] : null;
    return {
      point: i + 1,
      a: r.a,
      b: r.b,
      out: r.out,
      expected: expected ?? '—',
      status: expected === null ? '—' : expected === r.out ? t('common.ok') : t('logic.fail'),
    };
  });

  const inputButton = (label: string, value: LogicValue, set: (v: LogicValue) => void) => (
    <Button className={value === 1 ? 'primary' : ''} onClick={() => set(value === 1 ? 0 : 1)}>
      {label}: {value}
    </Button>
  );

  if (showReport) {
    return (
      <ReportView
        title={t('labs.logic-gates.title')}
        goal={t('logic.goal')}
        schematic={
          <div className="panel">
            <p>{t(`logic.gate.${gate}`)}: {t(`logic.gate.${gate}.desc`)}</p>
          </div>
        }
        report={report}
        onReportChange={setReport}
        onBack={() => setShowReport(false)}
        t={t}
      >
        <section className="panel">
          <h3>{t('logic.tableTitle')}</h3>
          <DataTable
            columns={[
              { key: 'point', label: t('pn.col.point') },
              { key: 'a', label: 'A' },
              { key: 'b', label: 'B' },
              { key: 'out', label: t('logic.out') },
              { key: 'expected', label: t('logic.expected') },
              { key: 'status', label: t('logic.status') },
            ]}
            rows={tableRows}
            emptyText="—"
          />
        </section>
        <section className="panel">
          <h3>{t('logic.lawTitle')}</h3>
          <p>{lawOk === null ? '—' : lawOk ? t('logic.pass') : t('logic.fail')}</p>
        </section>
      </ReportView>
    );
  }

  return (
    <div className="lab-body">
      <p>{t('logic.goal')}</p>
      <p className="muted">{t('logic.instructions')}</p>
      <div className="lab-layout">
        <section className="panel">
          <h2>{t('logic.trainer')}</h2>
          <div className="field">
            <span>{t('logic.gateLabel')}</span>
            <Select label={t('logic.gateLabel')} value={gate} onChange={(v) => setGate(v as GateId)} options={GATES.map((g) => ({ value: g.id, label: `${g.symbol} — ${t(g.labelKey)}` }))} />
          </div>
          <div className="button-row">
            {inputButton('A', a, setA)}
            {inputButton('B', b, setB)}
          </div>
          <p style={{ fontSize: '2rem', fontWeight: 700, margin: '12px 0' }}>
            {t('logic.out')}: <span className={out ? 'status-ok' : 'status-bad'}>{out}</span>
          </p>
          <p className="muted">{t(`logic.gate.${gate}.desc`)}</p>
          <div className="button-row">
            <Button onClick={record}>{t('pn.measure')}</Button>
            <Button onClick={runAll} className="primary">{t('logic.runAll')}</Button>
            <Button onClick={() => setRows([])}>{t('wheatstone.clearWires')}</Button>
            <Button onClick={() => setShowReport(true)}>{t('logic.report')}</Button>
          </div>
        </section>
        <aside className="side">
          <section className="panel">
            <h2>{t('logic.tableTitle')}</h2>
            <DataTable
              columns={[
                { key: 'point', label: t('pn.col.point') },
                { key: 'a', label: 'A' },
                { key: 'b', label: 'B' },
                { key: 'out', label: t('logic.out') },
                { key: 'expected', label: t('logic.expected') },
                { key: 'status', label: t('logic.status') },
              ]}
              rows={tableRows}
              emptyText="—"
            />
          </section>
          <section className="panel">
            <h2>{t('logic.lawTitle')}</h2>
            <Select label={t('logic.lawLabel')} value={law} onChange={(v) => { setLaw(v as LawId); setLawOk(null); }} options={LAWS.map((l) => ({ value: l, label: t(`logic.law.${l}`) }))} />
            <div className="button-row">
              <Button onClick={runLaw} className="primary">{t('logic.checkLaw')}</Button>
            </div>
            {lawOk !== null ? (
              <p className={lawOk ? 'status-ok' : 'status-bad'}>{lawOk ? t('logic.pass') : t('logic.fail')}</p>
            ) : null}
          </section>
        </aside>
      </div>
    </div>
  );
}
