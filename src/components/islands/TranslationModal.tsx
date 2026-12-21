// Tiny lazy shell for the translation progress modal (mounted on every page via Layout.astro).
// Avoids downloading/parsing siteLanguage.ts, browserTranslator.ts, or modal CSS until the reader
// opts into in-browser PLaMo translation (`thorp:translate-model` with `detail.on === true`).

import { lazy, Suspense, useEffect, useState } from 'react';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

const TranslationModalInner = lazy(() => import('../translator/TranslationModalInner'));

function TranslationModalShell() {
  const [activated, setActivated] = useState(false);

  useEffect(() => {
    if (activated) return;
    const onModel = (e: Event) => {
      if ((e as CustomEvent<{ on: boolean }>).detail?.on) {
        setActivated(true);
      }
    };
    window.addEventListener('thorp:translate-model', onModel);
    return () => window.removeEventListener('thorp:translate-model', onModel);
  }, [activated]);

  if (!activated) return null;

  return (
    <Suspense fallback={null}>
      <TranslationModalInner initialOpen />
    </Suspense>
  );
}

export default withErrorBoundary(TranslationModalShell, 'TranslationModal');
