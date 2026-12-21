// The site's translator, on every page (13 November, Justin asked for a language option that translates the whole site).
// It reads the language the Liberty Machine holds (/api/language, public.site_language); lib/siteLanguage.ts puts the
// page into it from the language's shipped file (10 December), and this pill says what is left at the bottom left:
// nothing when the page is in English or whole, an offer of PLaMo 3 Translate (in this browser) when some text is
// still in English and the reader has not answered, a count while PLaMo works, the reason when it cannot. The page's
// English is untouched underneath; choosing English puts every word back.

import { useEffect, useRef, useState } from 'react';
import {
  LANGUAGE_EVENT,
  PROGRESS_EVENT,
  SiteTranslator,
  declineModel,
  fetchLanguage,
  takeModelOffer,
  type Language,
  type LanguageState,
  type Progress,
} from '../../lib/siteLanguage';
import { BROWSER_MODEL_LABEL } from '../../lib/browserTranslator';

const pill: React.CSSProperties = {
  position: 'fixed', insetInlineStart: 14, bottom: 72, zIndex: 300, direction: 'ltr', textAlign: 'left',
  maxWidth: 'min(420px, calc(100vw - 28px))',
  background: 'var(--panel)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 8, padding: '8px 12px',
  font: 'var(--fs-md)/1.4 var(--sans)', boxShadow: '0 4px 18px color-mix(in srgb, var(--black) 35%, transparent)',
};

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function SiteTranslatorIsland({ initialEvent }: { initialEvent?: CustomEvent<LanguageState> | null }) {
  const tr = useRef<SiteTranslator | null>(null);
  const [p, setP] = useState<Progress | null>(null);
  const [langs, setLangs] = useState<Language[]>([]);

  useEffect(() => {
    const t = new SiteTranslator();
    tr.current = t;
    t.start();
    let live = true;
    // the language this browser last had is shown at once, so a new page does not flash English; the Liberty Machine
    // then says which it is
    try {
      const had = localStorage.getItem('thorp.language');
      if (had && had !== 'en') t.set(had);
    } catch { /* blocked */ }
    const take = (s: LanguageState) => {
      if (!live) return;
      setLangs(s.languages);
      t.setGlossary(s.translator.glossary);
      t.setSiteName(s.translator.site_name);
      t.set(s.language.code, s.language.rtl, s.language);
    };
    if (initialEvent?.detail) take(initialEvent.detail);
    fetchLanguage().then(take).catch(() => { /* no API (a static build): the page stays as it is */ });
    const onLang = (e: Event) => take((e as CustomEvent<LanguageState>).detail);
    const onProg = (e: Event) => setP((e as CustomEvent<Progress>).detail);
    window.addEventListener(LANGUAGE_EVENT, onLang);
    window.addEventListener(PROGRESS_EVENT, onProg);
    return () => {
      live = false;
      t.stop();
      window.removeEventListener(LANGUAGE_EVENT, onLang);
      window.removeEventListener(PROGRESS_EVENT, onProg);
    };
  }, []);

  if (!p || p.code === 'en') return null;
  const name = langs.find((l) => l.code === p.code)?.native_name || p.code;
  if (p.state === 'idle') {
    if (!p.left || !p.offer) return null;
    // the offer is the site's own text, so it is in the shipped file (i18n/extra.json) and shown in the reader's language
    return (
      <div className="sitepill" style={pill} role="status" aria-live="polite">
        <span>Some text on this page is still in English.</span>{' '}
        <span>{`${BROWSER_MODEL_LABEL} can translate it in this browser, after a one-time download.`}</span>
        <div style={{ marginTop: 6, display: 'flex', gap: 8, alignItems: 'center' }}>
          <button type="button" className="consolbtn" onClick={() => void takeModelOffer()}>Translate the rest</button>
          <button type="button" className="consolbtn" onClick={() => declineModel()}>Leave it in English</button>
        </div>
      </div>
    );
  }
  // the site's own convention is MiB labelled MB (the model sizes are quoted that way), so the progress matches the copy
  const size = (n?: number): string => (n == null ? '' : n >= 2 ** 30 ? `${(n / 2 ** 30).toFixed(1)} GB` : `${Math.round(n / 2 ** 20)} MB`);
  if (p.state === 'loading') {
    const loaded = p.loaded ?? 0;
    const total = p.size ?? 0;
    const pct = total ? ` ${Math.round(100 * loaded / total)}%` : '';
    const of = total ? ` (${size(loaded)} of ${size(total)})` : '';
    return (
      <div className="sitepill" style={pill} role="status" aria-live="polite" data-no-translate>
        Loading {BROWSER_MODEL_LABEL} for <bdi>{name}</bdi>…{pct}{of}
        <div style={{ marginTop: 4, opacity: 0.7 }}>The page stays in English until it is ready; it is downloaded once.</div>
      </div>
    );
  }
  if (p.state === 'blocked') {
    return (
      <div className="sitepill" style={pill} role="status" data-no-translate>
        <b>The page is still in English.</b> {p.why}
        <div style={{ marginTop: 6, display: 'flex', gap: 8, alignItems: 'center' }}>
          <button type="button" className="consolbtn" onClick={() => tr.current?.retry()}>try again</button>
          <a href="/settings/browser" style={{ color: 'var(--sky-10)' }}>browser models →</a>
        </div>
      </div>
    );
  }
  return (
    <div className="sitepill" style={pill} role="status" aria-live="polite" data-no-translate>
      Translating into <bdi>{name}</bdi> with {BROWSER_MODEL_LABEL}… {p.done} of {p.total}{p.speed ? ` · ${p.speed.toFixed(1)} tok/s` : ''}
      {p.waiting ? <div style={{ marginTop: 4, opacity: 0.7 }}>The first screen is done; the rest follows as you scroll.</div> : null}
    </div>
  );
}

export default withErrorBoundary(SiteTranslatorIsland, 'SiteTranslator');
