import { useEffect, useMemo, useState } from 'react';
import type { LabPageProps } from '../../core/types';
import { Button } from '../../core/components/Button';
import { DataTable } from '../../core/components/DataTable';
import { NumberInput } from '../../core/components/NumberInput';
import { TerminalStand } from '../../core/components/TerminalStand';
import { ReportView, useReportFields } from '../../core/components/ReportView';
import { formatAmpere, formatVolt } from '../../core/format';
import { addNoise } from '../../core/noise';
import { loadJson, saveJson } from '../../core/storage';
import { CE_DEFAULTS, evaluateCeStage, outputAmplitude } from './model';
import type { CeStageParams } from '../../engines/physics/bjt';

interface Saved {
  r2: number;
  re: number;
  bypassed: boolean;
  inputPpMv: number;
}

function Schematic({ t, bypassed }: { t: (k: string) => string; bypassed: boolean }) {
  const res = '#f0b429';
  return (
    <>
      {/* supply rails */}
      <line x1="120" y1="90" x2="120" y2="560" stroke="#64748b" strokeWidth="3" />
      <text x="100" y="80" textAnchor="middle" className="component-value">+9 V</text>
      <line x1="120" y1="560" x2="880" y2="560" stroke="#64748b" strokeWidth="3" />
      <text x="100" y="585" textAnchor="middle" className="component-value">GND</text>
      {/* R1 bias top */}
      <line x1="120" y1="140" x2="300" y2="140" stroke="#33415c" strokeWidth="2" />
      <rect x="300" y="128" width="80" height="24" rx="4" fill="none" stroke={res} strokeWidth="2" />
      <text x="340" y="118" textAnchor="middle" className="component-value">R1</text>
      <line x1="380" y1="140" x2="470" y2="140" stroke="#33415c" strokeWidth="2" />
      <line x1="470" y1="140" x2="470" y2="330" stroke="#33415c" strokeWidth="2" />
      {/* R2 bias bottom */}
      <line x1="470" y1="330" x2="470" y2="430" stroke="#33415c" strokeWidth="2" />
      <rect x="458" y="430" width="24" height="80" rx="4" fill="none" stroke={res} strokeWidth="2" />
      <text x="500" y="475" className="component-value">R2</text>
      <line x1="470" y1="510" x2="470" y2="560" stroke="#33415c" strokeWidth="2" />
      <line x1="470" y1="560" x2="120" y2="560" stroke="#33415c" strokeWidth="2" />
      {/* input coupling cap + generator */}
      <rect x="60" y="300" width="110" height="70" rx="10" className="component-body" />
      <text x="115" y="330" textAnchor="middle" className="component-label">~</text>
      <text x="115" y="352" textAnchor="middle" className="component-value">1 kHz</text>
      <line x1="170" y1="335" x2="240" y2="335" stroke="#33415c" strokeWidth="2" />
      <line x1="240" y1="335" x2="240" y2="300" stroke="#33415c" strokeWidth="2" />
      <line x1="215" y1="300" x2="265" y2="300" stroke="#33415c" strokeWidth="3" />
      <line x1="215" y1="318" x2="265" y2="318" stroke="#33415c" strokeWidth="3" />
      <line x1="265" y1="318" x2="265" y2="330" stroke="#33415c" strokeWidth="2" />
      <line x1="265" y1="330" x2="470" y2="330" stroke="#33415c" strokeWidth="2" />
      {/* transistor */}
      <circle cx="620" cy="330" r="75" className="component-body" />
      <text x="620" y="322" textAnchor="middle" className="component-label">VT</text>
      <text x="620" y="342" textAnchor="middle" className="component-value">BD137</text>
      <line x1="620" y1="255" x2="620" y2="405" stroke="#33415c" strokeWidth="2" />
      <line x1="545" y1="330" x2="695" y2="330" stroke="#33415c" strokeWidth="2" />
      {/* base lead to bias node */}
      <line x1="470" y1="330" x2="545" y2="330" stroke="#33415c" strokeWidth="2" />
      <text x="700" y="250" textAnchor="middle" className="component-label">B</text>
      <text x="700" y="340" textAnchor="middle" className="component-label">E</text>
      <text x="700" y="430" textAnchor="middle" className="component-label">C</text>
      {/* collector: Rc to +rail */}
      <line x1="695" y1="330" x2="760" y2="330" stroke="#33415c" strokeWidth="2" />
      <line x1="760" y1="330" x2="760" y2="140" stroke="#33415c" strokeWidth="2" />
      <rect x="748" y="180" width="24" height="80" rx="4" fill="none" stroke={res} strokeWidth="2" />
      <text x="800" y="225" className="component-value">Rc</text>
      <line x1="760" y1="140" x2="120" y2="140" stroke="#33415c" strokeWidth="2" />
      {/* emitter: Re to gnd + bypass cap */}
      <line x1="620" y1="405" x2="620" y2="470" stroke="#33415c" strokeWidth="2" />
      <rect x="608" y="470" width="24" height="80" rx="4" fill="none" stroke={res} strokeWidth="2" />
      <text x="580" y="515" textAnchor="end" className="component-value">Re</text>
      <line x1="620" y1="550" x2="620" y2="560" stroke="#33415c" strokeWidth="2" />
      <line x1="620" y1="560" x2="120" y2="560" stroke="#33415c" strokeWidth="2" />
      {/* bypass cap across Re */}
      <line x1="760" y1="470" x2="760" y2="550" stroke={bypassed ? '#2ca02c' : '#94a3b8'} strokeWidth="2" strokeDasharray={bypassed ? undefined : '5 4'} />
      <line x1="745" y1="470" x2="775" y2="470" stroke={bypassed ? '#2ca02c' : '#94a3b8'} strokeWidth="3" />
      <line x1="745" y1="550" x2="775" y2="550" stroke={bypassed ? '#2ca02c' : '#94a3b8'} strokeWidth="3" />
      <line x1="775" y1="470" x2="800" y2="470" stroke={bypassed ? '#2ca02c' : '#94a3b8'} strokeWidth="2" />
      <line x1="775" y1="550" x2="800" y2="550" stroke={bypassed ? '#2ca02c' : '#94a3b8'} strokeWidth="2" />
      <line x1="800" y1="470" x2="800" y2="440" stroke={bypassed ? '#2ca02c' : '#94a3b8'} strokeWidth="2" />
      <line x1="800" y1="440" x2="790" y2="440" stroke={bypassed ? '#2ca02c' : '#94a3b8'} strokeWidth="2" />
      <line x1="800" y1="560" x2="800" y2="590" stroke={bypassed ? '#2ca02c' : '#94a3b8'} strokeWidth="2" />
      <text x="830" y="505" className="component-value">Ce</text>
      {/* output coupling cap */}
      <line x1="760" y1="330" x2="830" y2="330" stroke="#33415c" strokeWidth="2" />
      <line x1="830" y1="310" x2="880" y2="310" stroke="#33415c" strokeWidth="3" />
      <line x1="830" y1="328" x2="880" y2="328" stroke="#33415c" strokeWidth="3" />
      <line x1="880" y1="328" x2="880" y2="330" stroke="#33415c" strokeWidth="2" />
      <line x1="880" y1="330" x2="920" y2="330" stroke="#33415c" strokeWidth="2" />
      <text x="950" y="320" textAnchor="middle" className="component-value">Ua</text>
      <text x="340" y="590" textAnchor="middle" className="component-value">{t('ce.caption')}</text>
    </>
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
  const [re, setRe] = useState(saved?.re ?? CE_DEFAULTS.re);
  const [bypassed, setBypassed] = useState(saved?.bypassed ?? true);
  const [inputPpMv, setInputPpMv] = useState(saved?.inputPpMv ?? 40);
  const [showReport, setShowReport] = useState(false);
  const [report, setReport] = useReportFields(storage, 'ce-amplifier-report');

  useEffect(() => {
    saveJson(storage, 'ce-amplifier', { r2, re, bypassed, inputPpMv } satisfies Saved);
  }, [storage, r2, re, bypassed, inputPpMv]);

  const stage: CeStageParams = useMemo(() => ({ ...CE_DEFAULTS, r2, re }), [r2, re]);
  const ev = useMemo(() => evaluateCeStage(stage, bypassed), [stage, bypassed]);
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
    { name: t('ce.kuMeasured'), value: Number.isFinite(measuredKu) ? measuredKu.toFixed(1) : '—', unit: '' },
    { name: t('ce.inputPp'), value: inputPpMv.toFixed(0), unit: 'mV' },
    { name: t('ce.outputPp'), value: (out.pp * 1000).toFixed(0), unit: 'mV' },
  ];

  if (showReport) {
    return (
      <ReportView
        title={t('labs.ce-amplifier.title')}
        goal={t('ce.goal')}
        schematic={<Schematic t={t} bypassed={bypassed} />}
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
            <TerminalStand terminals={[]} wires={[]} onTerminalClick={() => undefined}>
              <Schematic t={t} bypassed={bypassed} />
            </TerminalStand>
          </div>
        </section>
        <aside className="side">
          <section className="panel">
            <h2>{t('ce.controls')}</h2>
            <NumberInput label={t('ce.r2')} value={r2} onChange={setR2} min={100} max={5000} step={10} unit="Ω" />
            <NumberInput label={t('ce.re')} value={re} onChange={setRe} min={0} max={5000} step={10} unit="Ω" />
            <NumberInput label={t('ce.inputPp')} value={inputPpMv} onChange={setInputPpMv} min={1} max={300} step={1} unit="mV" />
            <label className="field">
              <span>{t('ce.bypass')}</span>
              <input type="checkbox" checked={bypassed} onChange={(e) => setBypassed(e.target.checked)} />
            </label>
            <div className="button-row">
              <Button onClick={() => { setR2(CE_DEFAULTS.r2); setRe(CE_DEFAULTS.re); setBypassed(true); }}>{t('ce.reset')}</Button>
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
