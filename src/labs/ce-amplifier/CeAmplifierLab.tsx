import { useEffect, useMemo, useState } from 'react';
import type { LabPageProps } from '../../core/types';
import { Button } from '../../core/components/Button';
import { DataTable } from '../../core/components/DataTable';
import { NumberInput } from '../../core/components/NumberInput';
import { TerminalStand } from '../../core/components/TerminalStand';
import { AxialResistor, resistorBandColors } from '../../core/components/standArt';
import { ReportView, useReportFields } from '../../core/components/ReportView';
import { formatAmpere, formatVolt } from '../../core/format';
import { addNoise } from '../../core/noise';
import { loadJson, saveJson } from '../../core/storage';
import { CE_DEFAULTS, evaluateCeStage, outputAmplitude } from './model';
import type { CeStageParams } from '../../engines/physics/bjt';

interface Saved {
  r2: number;
  reVar: number;
  inputPpMv: number;
}

const CE_WIRE = '#33415c';
const CE_RAIL = '#64748b';

function ceWire(d: string) {
  return <path d={d} fill="none" stroke={CE_WIRE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />;
}

function ResistorV({
  x, y1, y2, ohms, label, wiper = false,
}: {
  x: number; y1: number; y2: number; ohms: number; label: string; wiper?: boolean;
}) {
  const bands = resistorBandColors(ohms);
  const h = y2 - y1;
  const by = y1 + h * 0.22;
  const bh = h * 0.56;
  const my = (y1 + y2) / 2;
  return (
    <g pointerEvents="none">
      <line x1={x} y1={y1} x2={x} y2={by} className="art-lead" />
      <line x1={x} y1={by + bh} x2={x} y2={y2} className="art-lead" />
      <rect x={x - 13} y={by} width={26} height={bh} rx={7} className="art-resistor-body" />
      {bands.map((fill, i) => (
        <rect key={i} x={x - 13} y={by + 5 + i * ((bh - 10) / 3)} width={26} height={4} fill={fill} />
      ))}
      {wiper ? <path d={`M${x + 13} ${my} L${x + 26} ${my - 12}`} stroke="#222" strokeWidth="2.4" strokeLinecap="round" /> : null}
      <text x={x + 24} y={my + 4} className="component-value">{label}</text>
    </g>
  );
}

function CapCan({ x, y, w, h, label, uf }: { x: number; y: number; w: number; h: number; label: string; uf: string }) {
  return (
    <g pointerEvents="none">
      <rect x={x} y={y} width={w} height={h} rx={7} fill="#cfd6dd" stroke="#6d543c" strokeWidth="1.5" />
      <ellipse cx={x + w} cy={y + h / 2} rx={7} ry={h / 2} fill="#cfd6dd" stroke="#6d543c" strokeWidth="1.5" />
      <rect x={x + 8} y={y + 2} width={6} height={h - 4} fill="#8a4b2a" />
      <text x={x + w / 2 + 4} y={y - 8} textAnchor="middle" className="component-value">{label}</text>
      <text x={x + w / 2 + 4} y={y + h + 17} textAnchor="middle" className="component-value">{uf}</text>
    </g>
  );
}

function Schematic({
  t, inputPp, outputPp, clipped,
}: {
  t: (k: string) => string;
  inputPp: number;
  outputPp: number;
  clipped: boolean;
}) {
  const node = (x: number, y: number) => <circle key={`${x}-${y}`} cx={x} cy={y} r={3} fill={CE_WIRE} />;
  // oscilloscope screen traces, driven by the model amplitudes
  const SX0 = 782;
  const SX1 = 958;
  const SMID = 220;
  const SN = 140;
  const sScale = (176 * 0.42) / Math.max(outputPp / 2, inputPp / 2, 0.001);
  const trace = (pp: number, invert: boolean, cap?: number) => {
    const pts: string[] = [];
    const amp = pp / 2;
    for (let k = 0; k <= SN; k += 1) {
      const ph = (k / SN) * 2 * Math.PI;
      let y = Math.sin(ph) * amp * (invert ? -1 : 1);
      if (cap !== undefined) y = Math.max(-cap, Math.min(cap, y));
      pts.push(`${SX0 + (k / SN) * (SX1 - SX0)},${SMID - y * sScale}`);
    }
    return pts.join(' ');
  };
  const outCap = clipped ? (outputPp / 2) * 0.92 : undefined;
  return (
    <g data-testid="ce-schematic">
      {/* supply rails */}
      <line x1="110" y1="80" x2="110" y2="215" stroke={CE_RAIL} strokeWidth="3" />
      <text x="96" y="72" textAnchor="middle" className="component-value">+9 V</text>
      <line x1="110" y1="555" x2="960" y2="555" stroke={CE_RAIL} strokeWidth="3" />
      <text x="96" y="580" textAnchor="middle" className="component-value">GND</text>

      {/* wiring (PDF fig.5 topology) */}
      <g>
        {ceWire('M160 330 H190')}
        {ceWire('M100 366 V555')}
        {ceWire('M249 330 H430')}
        {ceWire('M300 200 V430')}
        {ceWire('M155 200 H110')}
        {ceWire('M300 200 H295')}
        {ceWire('M300 510 V555')}
        {ceWire('M640 510 V555')}
        {ceWire('M575 250 H660 V230')}
        {ceWire('M660 160 V140 H110')}
        {ceWire('M600 250 V290')}
        {ceWire('M600 290 H636')}
        {ceWire('M703 290 H770')}
        {ceWire('M478 383 V430 H790')}
        {ceWire('M500 373 H580 V250')}
        {ceWire('M522 403 H430 V330')}
        {ceWire('M320 330 V50 H800 V110')}
        {ceWire('M790 430 V450')}
        {ceWire('M790 500 V505')}
        {ceWire('M790 553 V555')}
        {node(300, 330)}
        {node(320, 330)}
        {node(100, 555)}
        {node(295, 200)}
        {node(110, 200)}
        {node(110, 140)}
        {node(600, 250)}
        {node(640, 430)}
        {node(790, 430)}
      </g>

      {/* signal generator */}
      <g className="art-source" pointerEvents="none">
        <rect x="40" y="290" width="120" height="76" rx="10" className="art-case" />
        <rect x="48" y="298" width="104" height="60" rx="6" className="art-case-inset" />
        <text x="100" y="316" textAnchor="middle" className="component-label">~</text>
        <text x="100" y="334" textAnchor="middle" className="component-value">1 kHz</text>
        <text x="100" y="352" textAnchor="middle" className="component-value">{(inputPp * 1000).toFixed(0)} mV</text>
      </g>

      {/* coupling capacitors */}
      <CapCan x={190} y={312} w={52} h={36} label="C1" uf="47 µF" />
      <CapCan x={636} y={272} w={60} h={36} label="C2" uf="100 µF" />
      <g pointerEvents="none">
        <rect x="777" y="505" width="26" height="48" rx="6" fill="#cfd6dd" stroke="#6d543c" strokeWidth="1.5" />
        <ellipse cx="790" cy="505" rx="13" ry="6" fill="#cfd6dd" stroke="#6d543c" strokeWidth="1.5" />
        <rect x="782" y="507" width="5" height="44" fill="#8a4b2a" />
        <text x="806" y="528" className="component-value">Ce</text>
        <text x="806" y="546" className="component-value">470 µF</text>
      </g>

      {/* bias + collector + emitter resistors */}
      <AxialResistor x={225} y={200} width={140} ohms={47000} caption="R1" value="47 kΩ" />
      <ResistorV x={300} y1={430} y2={510} ohms={47000} label="R2 47k var" wiper />
      <ResistorV x={660} y1={160} y2={230} ohms={10000} label="Rc 10k" />
      <ResistorV x={640} y1={430} y2={510} ohms={1000} label="Re 1k" />
      <ResistorV x={790} y1={450} y2={500} ohms={10000} label="Rv 10k var" wiper />

      {/* BD137 TO-126 style flat case; legs exit bottom E,C,B left→right */}
      <g data-testid="ce-transistor">
        <rect x="455" y="275" width="90" height="85" rx="8" fill="#3d4752" stroke="#232a31" strokeWidth="1.6" />
        <circle cx="500" cy="296" r="7" fill="#14181d" stroke="#4a545e" strokeWidth="1.4" />
        <text x="500" y="316" textAnchor="middle" className="art-marking">BD137</text>
        <text x="500" y="334" textAnchor="middle" className="art-marking" style={{ fontSize: 11 }}>NPN</text>
        <text x="478" y="350" textAnchor="middle" className="art-marking" style={{ fontSize: 12 }}>E</text>
        <text x="500" y="350" textAnchor="middle" className="art-marking" style={{ fontSize: 12 }}>C</text>
        <text x="522" y="350" textAnchor="middle" className="art-marking" style={{ fontSize: 12 }}>B</text>
        <path d="M478 352 V384" stroke="#b87333" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M500 352 V374" stroke="#b87333" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M522 352 V404" stroke="#b87333" strokeWidth="3.5" strokeLinecap="round" />
      </g>
      {/* wire hops where the fan-out crosses legs/wires without connecting */}
      <path d="M514 373 Q522 362 530 373" fill="none" stroke={CE_WIRE} strokeWidth="2" strokeLinecap="round" />
      <path d="M470 403 Q478 392 486 403" fill="none" stroke={CE_WIRE} strokeWidth="2" strokeLinecap="round" />

      {/* oscilloscope: screen traces follow the model amplitudes */}
      <g data-testid="ce-scope">
        <rect x="760" y="110" width="220" height="300" rx="12" className="art-case" />
        <rect x="782" y="140" width="176" height="160" rx="4" fill="#10161c" stroke="#2c343c" strokeWidth="1.6" />
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="782" y1={140 + 160 * f} x2="958" y2={140 + 160 * f} stroke="#26313c" strokeWidth="1" />
        ))}
        {[0.2, 0.4, 0.6, 0.8].map((f) => (
          <line key={f} x1={782 + 176 * f} y1="140" x2={782 + 176 * f} y2="300" stroke="#26313c" strokeWidth="1" />
        ))}
        <line x1="782" y1="220" x2="958" y2="220" stroke="#33415c" strokeWidth="1" strokeDasharray="4 4" />
        <polyline points={trace(inputPp, false)} fill="none" stroke="#1f77b4" strokeWidth="1.6" />
        <polyline points={trace(outputPp, true, outCap)} fill="none" stroke="#d62728" strokeWidth="1.8" />
        <text x="792" y="132" className="component-value">CH1</text>
        <text x="880" y="132" className="component-value">CH2</text>
        <circle cx="800" cy="110" r="4" fill="#1f77b4" />
        {([812, 892] as const).map((kx) => (
          <g key={kx}>
            <circle cx={kx} cy="392" r="12" className="art-knob" />
            <line x1={kx} y1="384" x2={kx} y2="392" stroke="#f4f1ea" strokeWidth="2" />
          </g>
        ))}
      </g>
      <circle cx="772" cy="290" r="5" fill="#d62728" stroke="#7f1d1d" strokeWidth="1.4" />
      <text x="742" y="280" textAnchor="middle" className="component-value">Ua</text>
      <text x="500" y="600" textAnchor="middle" className="component-value">{t('ce.caption')}</text>
    </g>
  );
}

function Scope({ inputPp: uIn, outputPp: uOut, clipped, height = 220 }: { inputPp: number; outputPp: number; clipped: boolean; height?: number }) {
  const W = 560;
  const H = height;
  const mid = H / 2;
  const scale = (H * 0.42) / Math.max(uOut / 2, uIn / 2, 0.001);
  const pts = (pp: number, invert: boolean, ampCap?: number) => {
    const n = 160;
    const out: string[] = [];
    const amp = pp / 2;
    for (let k = 0; k <= n; k += 1) {
      const ph = (k / n) * 2 * Math.PI;
      let y = Math.sin(ph) * amp * (invert ? -1 : 1);
      if (ampCap !== undefined) y = Math.max(-ampCap, Math.min(ampCap, y));
      const x = 40 + (k / n) * (W - 60);
      out.push(`${x},${mid - y * scale}`);
    }
    return out.join(' ');
  };
  const cap = clipped ? (uOut / 2) * 0.92 : undefined;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="scope-svg" role="img">
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1="40" y1={H * f} x2={W - 20} y2={H * f} className="grid" />
      ))}
      <line x1="40" y1={mid} x2={W - 20} y2={mid} className="grid" strokeDasharray="4 4" />
      <text x="8" y={mid - (uOut / 2) * scale + 4} className="tick">CH2</text>
      <text x="8" y={mid - (uIn / 2) * scale + 4} className="tick">CH1</text>
      <polyline points={pts(uIn, false)} fill="none" stroke="#1f77b4" strokeWidth="1.6" />
      <polyline points={pts(uOut, true, cap)} fill="none" stroke="#d62728" strokeWidth="1.8" />
    </svg>
  );
}

export default function CeAmplifierLab({ storage, noise, t }: LabPageProps) {
  const saved = useMemo<Saved | null>(() => loadJson<Saved | null>(storage, 'ce-amplifier', null), [storage]);
  const [r2, setR2] = useState(saved?.r2 ?? CE_DEFAULTS.r2);
  const [reVar, setReVar] = useState(saved?.reVar ?? CE_DEFAULTS.reVar);
  const [inputPpMv, setInputPpMv] = useState(saved?.inputPpMv ?? 40);
  const [showReport, setShowReport] = useState(false);
  const [report, setReport] = useReportFields(storage, 'ce-amplifier-report');

  useEffect(() => {
    saveJson(storage, 'ce-amplifier', { r2, reVar, inputPpMv } satisfies Saved);
  }, [storage, r2, reVar, inputPpMv]);

  const stage: CeStageParams = useMemo(() => ({ ...CE_DEFAULTS, r2, reVar }), [r2, reVar]);
  const ev = useMemo(() => evaluateCeStage(stage), [stage]);
  const inputPp = inputPpMv / 1000;
  const out = outputAmplitude(ev.gain, inputPp, ev.op, stage.vcc);
  const measuredKu = inputPp > 0 ? out.pp / inputPp : NaN;
  const ubeD = addNoise(ev.op.vbe, { enabled: noise.enabled, seed: noise.seed, key: 'ce-ube', relative: 0.01, absolute: 0.002 });
  const uceD = addNoise(ev.op.vce, { enabled: noise.enabled, seed: noise.seed, key: 'ce-uce', relative: 0.01, absolute: 0.02 });
  const icD = addNoise(ev.op.ic, { enabled: noise.enabled, seed: noise.seed, key: 'ce-ic', relative: 0.01, absolute: 1e-6 });
  const kuD = addNoise(ev.gain, { enabled: noise.enabled, seed: noise.seed, key: 'ce-ku', relative: 0.01, absolute: 0.05 });

  const warnings: string[] = [];
  if (out.clipped) warnings.push(t('ce.warn.clip'));
  if (ev.op.vce < 1) warnings.push(t('ce.warn.saturation'));
  if (ev.op.vce > stage.vcc - 1) warnings.push(t('ce.warn.cutoff'));
  if (inputPpMv > 100) warnings.push(t('ce.warn.largeSignal'));

  const resultRows = [
    { name: 'U_BE', value: formatVolt(ubeD), unit: '' },
    { name: 'U_CE', value: formatVolt(uceD), unit: '' },
    { name: 'I_C', value: formatAmpere(icD), unit: '' },
    { name: 'I_B', value: formatAmpere(addNoise(ev.op.ib, { enabled: noise.enabled, seed: noise.seed, key: 'ce-ib', relative: 0.02, absolute: 1e-8 })), unit: '' },
    { name: t('ce.kuComputed'), value: kuD.toFixed(1), unit: '' },
    { name: t('ce.kuRange'), value: `${ev.gainMin.toFixed(1)}–${ev.gainMax.toFixed(1)}`, unit: '' },
    { name: t('ce.kuMeasured'), value: Number.isFinite(measuredKu) ? measuredKu.toFixed(1) : '—', unit: '' },
    { name: t('ce.inputPp'), value: inputPpMv.toFixed(0), unit: 'mV' },
    { name: t('ce.outputPp'), value: (out.pp * 1000).toFixed(0), unit: 'mV' },
  ];

  if (showReport) {
    return (
      <ReportView
        title={t('labs.ce-amplifier.title')}
        goal={t('ce.goal')}
        schematic={<Schematic t={t} inputPp={inputPp} outputPp={out.pp} clipped={out.clipped} />}
        report={report}
        onReportChange={setReport}
        onBack={() => setShowReport(false)}
        t={t}
      >
        <section className="panel">
          <h3>{t('ce.results')}</h3>
          <DataTable
            columns={[
              { key: 'name', label: t('wheatstone.col.name') },
              { key: 'value', label: t('wheatstone.col.value') },
              { key: 'unit', label: t('wheatstone.col.unit') },
            ]}
            rows={resultRows}
          />
          <p className="muted">{t('ce.modelNote')}</p>
        </section>
      </ReportView>
    );
  }

  return (
    <div className="lab-body">
      <p>{t('ce.goal')}</p>
      <p className="muted">{t('ce.instructions')}</p>
      <p className="muted">{t('ce.modelNote')}</p>
      <div className="lab-layout">
        <section className="panel">
          <h2>{t('ce.stand')}</h2>
          <div className="stand-frame">
            <TerminalStand variant="bench" terminals={[]} wires={[]} onTerminalClick={() => undefined}>
              <Schematic t={t} inputPp={inputPp} outputPp={out.pp} clipped={out.clipped} />
            </TerminalStand>
          </div>
        </section>
        <aside className="side">
          <section className="panel">
            <h2>{t('ce.controls')}</h2>
            <NumberInput label={t('ce.r2')} value={r2} onChange={setR2} min={500} max={47000} step={100} unit="Ω" />
            <NumberInput label={t('ce.reVar')} value={reVar} onChange={setReVar} min={0} max={10000} step={50} unit="Ω" />
            <NumberInput label={t('ce.inputPp')} value={inputPpMv} onChange={setInputPpMv} min={1} max={300} step={1} unit="mV" />
            <div className="button-row">
              <Button onClick={() => { setR2(CE_DEFAULTS.r2); setReVar(CE_DEFAULTS.reVar); }}>{t('ce.reset')}</Button>
              <Button onClick={() => setShowReport(true)}>{t('ce.report')}</Button>
            </div>
          </section>
          <section className="panel">
            <h2>{t('ce.scope')}</h2>
            <Scope inputPp={inputPp} outputPp={out.pp} clipped={out.clipped} />
            <p className="muted">CH1 (ko'k): kirish · CH2 (qizil): chiqish</p>
          </section>
          <section className="panel">
            <h2>{t('ce.results')}</h2>
            {warnings.map((w) => (
              <p key={w} className="status-warn">{w}</p>
            ))}
            <DataTable
              columns={[
                { key: 'name', label: t('wheatstone.col.name') },
                { key: 'value', label: t('wheatstone.col.value') },
                { key: 'unit', label: t('wheatstone.col.unit') },
              ]}
              rows={resultRows}
            />
          </section>
        </aside>
      </div>
    </div>
  );
}
