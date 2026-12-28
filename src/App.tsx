import { Suspense, useEffect, useMemo, useState } from 'react';
import { getLab, sortedLabs } from './core/labRegistry';
import { useI18n } from './core/i18n';
import { localStorageBackend, loadNoiseSettings } from './core/storage';
import { LabShell } from './core/components/LabShell';
import { Button } from './core/components/Button';
import type { Lang } from './core/types';

function parseHash(): { name: string; id?: string } {
  const hash = window.location.hash.replace(/^#\/?/, '');
  const [name, id] = hash.split('/');
  if (name === 'lab' && id) return { name: 'lab', id };
  return { name: 'home' };
}

export default function App() {
  const { t, lang } = useI18n();
  const [route, setRoute] = useState(parseHash);
  const noise = useMemo(() => loadNoiseSettings(localStorageBackend), []);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (hash: string) => {
    window.location.hash = hash;
  };

  if (route.name === 'lab' && route.id) {
    const manifest = getLab(route.id);
    if (!manifest) {
      return (
        <LabShell title={t('app.title')} onHome={() => go('#/')}>
          <p>{t('common.error')}: {route.id}</p>
        </LabShell>
      );
    }
    return (
      <LabShell title={t(manifest.titleKey)} onHome={() => go('#/')}>
        <Suspense fallback={<p>Loading…</p>}>
          {manifest.available && manifest.Component ? (
            <manifest.Component
              storage={localStorageBackend}
              noise={noise}
              lang={lang as Lang}
              t={t}
            />
          ) : (
            <p>{t(manifest.descriptionKey)}</p>
          )}
        </Suspense>
      </LabShell>
    );
  }

  return (
    <div className="home">
      <header className="home-header">
        <h1>{t('app.title')}</h1>
      </header>
      <section className="lab-grid">
        {sortedLabs().map((lab) => (
          <article key={lab.id} className={`lab-card ${lab.available ? '' : 'disabled'}`}>
            <h2>{t(lab.titleKey)}</h2>
            <p>{t(lab.descriptionKey)}</p>
            {lab.available ? (
              <Button onClick={() => go(`#/lab/${lab.id}`)}>{t('common.open')}</Button>
            ) : (
              <Button disabled>{t('common.comingSoon')}</Button>
            )}
          </article>
        ))}
      </section>
      <footer className="disclaimer muted">{t('common.disclaimer')}</footer>
    </div>
  );
}
