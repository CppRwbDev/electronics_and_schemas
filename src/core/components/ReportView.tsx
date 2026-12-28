import { useEffect, useState, type ReactNode } from 'react';
import type { LabStorage } from '../types';
import { Button } from './Button';
import { loadJson, saveJson } from '../storage';

export interface ReportFields {
  name: string;
  group: string;
  date: string;
  conclusion: string;
}

export function useReportFields(storage: LabStorage, key: string): [ReportFields, (patch: Partial<ReportFields>) => void] {
  const [report, setReport] = useState<ReportFields>(() => {
    const saved = loadJson<ReportFields | null>(storage, key, null);
    return saved ?? { name: '', group: '', date: new Date().toISOString().slice(0, 10), conclusion: '' };
  });
  useEffect(() => {
    saveJson(storage, key, report);
  }, [storage, key, report]);
  return [report, (patch) => setReport((prev) => ({ ...prev, ...patch }))];
}

function MetaField({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

export function ReportView({
  title,
  goal,
  schematic,
  children,
  report,
  onReportChange,
  onBack,
  t,
}: {
  title: string;
  goal: string;
  schematic: ReactNode;
  children: ReactNode;
  report: ReportFields;
  onReportChange: (patch: Partial<ReportFields>) => void;
  onBack: () => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}) {
  return (
    <div className="lab-body report-view">
      <div className="no-print report-toolbar">
        <Button onClick={onBack}>{t('report.back')}</Button>
        <Button onClick={() => window.print()} className="primary">{t('report.print')}</Button>
      </div>
      <h2>{title}</h2>
      <div className="report-meta">
        <MetaField label={t('report.studentName')} value={report.name} onChange={(v) => onReportChange({ name: v })} />
        <MetaField label={t('report.group')} value={report.group} onChange={(v) => onReportChange({ group: v })} />
        <MetaField label={t('report.date')} value={report.date} onChange={(v) => onReportChange({ date: v })} type="date" />
      </div>
      <section className="panel">
        <h3>{t('report.goal')}</h3>
        <p>{goal}</p>
      </section>
      <section className="panel">
        <h3>{t('report.schematic')}</h3>
        {schematic}
      </section>
      {children}
      <section className="panel">
        <h3>{t('report.conclusion')}</h3>
        <textarea
          className="report-textarea"
          rows={5}
          value={report.conclusion}
          onChange={(e) => onReportChange({ conclusion: e.target.value })}
        />
      </section>
    </div>
  );
}
