// Tiny gated shell for the site translator (mounted on every page via Layout.astro).
// English visitors pay ~0 KB parse/hydration cost: `siteLanguage.ts` and `browserTranslator.ts` (~65 KB)
// are only dynamically imported when a non-English language is saved in localStorage or selected live.

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import type { LanguageState } from '../../lib/siteLanguage';

const SiteTranslatorInner = lazy(() => import('../translator/SiteTranslatorInner'));

const hasSavedNonEnglish = (): boolean => {
  try {
    const lang = localStorage.getItem('thorp.language');
    const visitor = localStorage.getItem('thorp.language.visitor');
    return (!!lang && lang !== 'en') || (!!visitor && visitor !== 'en');
  } catch {
    return false;
  }
};

function SiteTranslatorShell() {
  const [activated, setActivated] = useState(false);
  const initialEvent = useRef<CustomEvent<LanguageState> | null>(null);

  useEffect(() => {
    if (activated) return;
    if (hasSavedNonEnglish()) {
      setActivated(true);
      return;
    }
    const onLang = (e: Event) => {
      const ev = e as CustomEvent<LanguageState>;
      const code = ev.detail?.language?.code;
      if (code && code !== 'en') {
        initialEvent.current = ev;
        setActivated(true);
      }
    };
    window.addEventListener('thorp:language', onLang);
    return () => window.removeEventListener('thorp:language', onLang);
  }, [activated]);

  if (!activated) return null;

  return (
    <Suspense fallback={null}>
      <SiteTranslatorInner initialEvent={initialEvent.current} />
    </Suspense>
  );
}

export default withErrorBoundary(SiteTranslatorShell, 'SiteTranslator');
