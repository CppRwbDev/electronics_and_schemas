import type { ReactNode } from 'react';
import { useI18n } from '../i18n';
import type { Lang } from '../types';
import { Button } from './Button';
import { Select } from './Select';

const LANGS: Lang[] = ['uz', 'ru', 'en'];
const LANG_LABELS: Record<Lang, string> = { uz: 'O‘zbek', ru: 'Русский', en: 'English' };

export function LabShell({
  title,
  children,
  actions,
  onHome,
}: {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  onHome?: () => void;
}) {
  const { lang, setLang, t } = useI18n();
  const goHome = onHome ?? (() => {
    window.location.hash = '#/';
  });
  return (
    <div className="lab-shell">
      <header className="lab-header no-print">
        <div className="brand">{t('app.title')}</div>
        <div className="header-actions">
          <Button onClick={goHome}>{t('nav.home')}</Button>
          {actions}
          <Button onClick={() => window.print()}>{t('common.print')}</Button>
          <Select
            label={t('common.language')}
            value={lang}
            onChange={(v) => setLang(v as Lang)}
            options={LANGS.map((l) => ({ value: l, label: LANG_LABELS[l] }))}
          />
        </div>
      </header>
      <main>
        <h1>{title}</h1>
        {children}
      </main>
      <footer className="disclaimer muted">{t('common.disclaimer')}</footer>
    </div>
  );
}
