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

const GATE_MID = 180;

function GateSymbol({ gate, t }: { gate: GateId; t: (k: string) => string }) {
  const body = (() => {
    switch (gate) {
      case 'and':
      case 'nand':
        return <path d="M 470 140 H 556 A 44 44 0 0 1 556 220 H 470 Z" className="art-case" />;
      case 'or':
      case 'xor':
        return (
          <path
            d="M 470 142 C 505 142, 532 164, 588 180 C 532 196, 505 218, 470 218 C 496 202, 496 158, 470 142 Z"
            className="art-case"
          />
        );
      case 'not':
        return <path d="M 470 140 L 568 180 L 470 220 Z" className="art-case" />;
    }
  })();
  const bubble = gate === 'nand' || gate === 'not';
  const outX = gate === 'and' || gate === 'nand' ? 621 : gate === 'or' || gate === 'xor' ? 597 : 587;
  return (
    <g data-testid={`logic-gate-${gate}`} pointerEvents="none">
      {gate === 'xor' ? (
        <path
          d="M 456 148 C 482 150, 502 164, 514 180 C 502 196, 482 210, 456 212"
          fill="none"
          stroke="#3d4752"
          strokeWidth="2.4"
        />
      ) : null}
      {body}
      <line x1={455} y1={150} x2={470} y2={150} stroke="#3d4752" strokeWidth="2.4" />
      {gate !== 'not' ? <line x1={455} y1={210} x2={470} y2={210} stroke="#3d4752" strokeWidth="2.4" /> : null}
      <line x1={gate === 'and' || gate === 'nand' ? 600 : gate === 'or' || gate === 'xor' ? 588 : 568} y1={GATE_MID} x2={outX} y2={GATE_MID} stroke="#3d4752" strokeWidth="2.4" />
      {bubble ? <circle cx={gate === 'not' ? 578 : 612} cy={GATE_MID} r={9} className="art-case" /> : null}
      <text x={455} y={145} textAnchor="end" className="component-value">A</text>
      {gate !== 'not' ? <text x={455} y={215} textAnchor="end" className="component-value">B</text> : null}
      <text x={540} y={252} textAnchor="middle" className="component-value">{t(`logic.gate.${gate}`)}</text>
    </g>
  );
}

function ToggleSwitch({
  cx,
  cy,
  label,
  value,
  onToggle,
  dim = false,
  testId,
}: {
  cx: number;
  cy: number;
  label: string;
  value: LogicValue;
  onToggle: () => void;
  dim?: boolean;
  testId: string;
}) {
  return (
    <g onClick={onToggle} style={{ cursor: 'pointer' }} data-testid={testId} opacity={dim ? 0.4 : 1}>
      <rect x={cx - 55} y={cy - 30} width={110} height={58} rx={8} className="art-case" />
      <text x={cx} y={cy - 42} textAnchor="middle" className="component-label">{label}</text>
      <line
        x1={cx}
        y1={cy + 24}
        x2={cx}
        y2={cy - 16}
        stroke="#22262c"
        strokeWidth="7"
        strokeLinecap="round"
        transform={`rotate(${value ? -6 : 24} ${cx} ${cy + 24})`}
      />
      <circle cx={cx} cy={cy + 24} r={7} className="art-knob" />
      <text x={cx - 34} y={cy + 4} textAnchor="middle" className="component-value">0</text>
      <text x={cx + 34} y={cy + 4} textAnchor="middle" className="component-value">1</text>
      <rect x={cx - 16} y={cy - 22} width={32} height={16} rx={3} className="art-lcd" />
      <text x={cx} y={cy - 10} textAnchor="middle" className="art-lcd-text">{value}</text>
    </g>
  );
}

function TrainerPanel({
  gate,
  a,
  b,
  out,
  onToggleA,
  onToggleB,
  t,
}: {
  gate: GateId;
  a: LogicValue;
  b: LogicValue;
  out: LogicValue;
  onToggleA: () => void;
  onToggleB: () => void;
  t: (k: string) => string;
}) {
  const notGate = gate === 'not';
  const sig = (v: LogicValue) => (v === 1 ? '#2e7d32' : '#8d98a3');
  const wire = { stroke: '#3d4752', strokeWidth: 3, fill: 'none' } as const;
  return (
    <svg className="trainer-svg" viewBox="0 0 1000 360" role="img" aria-label={t('logic.trainer')}>
      <rect x={20} y={16} width={960} height={328} rx={16} fill="#e9e4d8" stroke="#8b97a3" strokeWidth="2" />
      <rect x={32} y={28} width={936} height={304} rx={12} fill="none" stroke="#b9b2a2" strokeWidth="1.5" />
      {[[44, 40], [956, 40], [44, 320], [956, 320]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={6} fill="#b9c4cf" stroke="#5f6a76" strokeWidth="1.5" />
          <line x1={x - 3} y1={y} x2={x + 3} y2={y} stroke="#5f6a76" strokeWidth="1.5" />
        </g>
      ))}
      <text x={56} y={56} className="component-label">{t('logic.trainer')}</text>

      <ToggleSwitch cx={170} cy={140} label="A" value={a} onToggle={onToggleA} testId="logic-switch-a" />
      <ToggleSwitch cx={170} cy={260} label="B" value={b} onToggle={onToggleB} dim={notGate} testId="logic-switch-b" />

      {/* trainer wiring: switch -> gate input -> lamp */}
      {notGate ? (
        <path d="M 225 140 H 300 V 180 H 455" {...wire} stroke={sig(a)} />
      ) : (
        <>
          <path d="M 225 140 H 320 V 150 H 455" {...wire} stroke={sig(a)} />
          <path d="M 225 260 H 340 V 210 H 455" {...wire} stroke={sig(b)} />
        </>
      )}
      <GateSymbol gate={gate} t={t} />
      <path
        d={`M ${gate === 'and' || gate === 'nand' ? 621 : gate === 'or' || gate === 'xor' ? 597 : 587} ${GATE_MID} H 726`}
        {...wire}
        stroke={sig(out)}
      />

      <g data-testid="logic-lamp">
        {out === 1 ? <circle cx={760} cy={180} r={36} fill="#66bb6a" opacity={0.22} data-testid="logic-lamp-glow" /> : null}
        <rect x={724} y={206} width={72} height={16} rx={5} className="art-case" />
        <circle cx={760} cy={180} r={30} fill={out === 1 ? '#66bb6a' : '#39424d'} stroke="#22262c" strokeWidth="3" />
        <circle cx={760} cy={180} r={19} fill={out === 1 ? '#c8e6c9' : '#4a545f'} />
        <text x={760} y={187} textAnchor="middle" fontSize={22} fontWeight={800} fill={out === 1 ? '#1b5e20' : '#90a4ae'}>{out}</text>
        <text x={760} y={250} textAnchor="middle" className="component-label">Y</text>
      </g>
    </svg>
  );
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
          <div style={{ overflowX: 'auto' }}>
            <TrainerPanel
              gate={gate}
              a={a}
              b={b}
              out={out}
              onToggleA={() => setA(a === 1 ? 0 : 1)}
              onToggleB={() => setB(b === 1 ? 0 : 1)}
              t={t}
            />
          </div>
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
