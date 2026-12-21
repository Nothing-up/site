// PLaMo's progress, as a modal: the reader has asked PLaMo to translate what the shipped file does not hold, and can
// watch or close it and keep reading while the work continues (the SiteTranslator is independent of this component).
// The credit names the PLaMo team, whose model translates in the browser what the site did not ahead of time.
//
// It opens on MODEL_EVENT with a yes, which only the pill's offer dispatches (10 December: a language pick is written
// from the shipped file at once, with nothing to watch). PROGRESS_EVENT carries the same progress the pill uses.

import { useEffect, useRef, useState } from 'react';
import { Modal, ModalClose, ModalTitle } from '@/components/ui/modal';
import '@/styles/translation-modal.css';
import { LANGUAGE_EVENT, MODEL_EVENT, PROGRESS_EVENT, fetchLanguage, type LanguageState, type Progress } from '@/lib/siteLanguage';
import { BROWSER_MODEL_LABEL, BROWSER_MODEL_URL, PREFERRED_NETWORKS_URL } from '@/lib/browserTranslator';

const sized = (n: number): string => (n >= 2 ** 30 ? `${(n / 2 ** 30).toFixed(1)} GB` : `${Math.round(n / 2 ** 20)} MB`);

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function TranslationModal({ initialOpen = false }: { initialOpen?: boolean }) {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<LanguageState['language'] | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const visible = open && !!lang;

  useEffect(() => {
    const openForCurrent = () => {
      void fetchLanguage().then((s) => {
        if (!s?.language || s.language.code === 'en') return;
        setLang(s.language);
        setProgress({ code: s.language.code, state: 'idle', done: 0, total: 0 });
        setOpen(true);
      }).catch(() => undefined);
    };
    if (initialOpen) openForCurrent();
    const onLang = (e: Event) => {
      const s = (e as CustomEvent<LanguageState>).detail;
      if (!s?.language || s.language.code === 'en') setOpen(false);
    };
    const onModel = (e: Event) => {
      if (!(e as CustomEvent<{ on: boolean }>).detail?.on) { setOpen(false); return; }
      openForCurrent();
    };
    const onProgress = (e: Event) => {
      const p = (e as CustomEvent<Progress>).detail;
      setProgress((cur) => (cur && p.code === cur.code ? p : cur));
    };
    window.addEventListener(LANGUAGE_EVENT, onLang);
    window.addEventListener(MODEL_EVENT, onModel);
    window.addEventListener(PROGRESS_EVENT, onProgress);
    return () => {
      window.removeEventListener(LANGUAGE_EVENT, onLang);
      window.removeEventListener(MODEL_EVENT, onModel);
      window.removeEventListener(PROGRESS_EVENT, onProgress);
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    document.documentElement.dataset.translationModal = 'open';
    return () => { delete document.documentElement.dataset.translationModal; };
  }, [visible]);

  // The shell stays in the page, hidden, so the translator can translate its copy before it is opened.
  const state = progress?.state ?? 'idle';
  const done = progress?.done ?? 0;
  const total = progress?.total ?? 0;
  const loading = state === 'loading';
  const waiting = state === 'working' && !!progress?.waiting;
  const pct = loading
    ? progress?.size ? Math.round((100 * (progress.loaded ?? 0)) / progress.size) : 0
    : total ? Math.round((100 * done) / total) : 0;
  const status = loading
    ? `${pct}%${progress?.size ? ` · ${sized(progress.loaded ?? 0)} / ${sized(progress.size)}` : ''}`
    : state === 'working'
      ? `${done} / ${total}${waiting ? ' · the first screen is done; the rest follows as you scroll' : ''}`
      : state === 'blocked'
        ? `PLaMo: ${progress?.why || 'unknown error'}`
        : total && done >= total
          ? `${done} / ${total}`
          : '…';

  return (
    <Modal open={visible} onClose={() => setOpen(false)} veil="tmod-backdrop" className="tmod" keepMounted initialFocus={() => closeRef.current}
      dir={lang?.rtl ? 'rtl' : 'ltr'} data-translate-first="">
        <div className="tmod-head">
          <ModalTitle>Translating into {lang ? <span>{lang.native_name}</span> : null}</ModalTitle>
          <ModalClose ref={closeRef} className="tmod-close" aria-label="Close, keep translating" title="Close, keep translating">×</ModalClose>
        </div>
        <p>PLaMo 3 Translate is translating the rest of this page in your browser: the text the site did not translate ahead of time. It starts with the screen you are on and follows you down as you scroll; you can close this and keep reading.</p>
        <p className={`tmod-status${state === 'blocked' ? ' tmod-warn' : ''}`} role="status" aria-live="polite" data-no-translate>{status}</p>
        {state === 'working' && progress?.speed ? (
          <p className="tmod-speed" data-no-translate>on-device · {progress.speed.toFixed(1)} tok/s · {progress.device === 'gpu' ? 'GPU' : 'CPU'}</p>
        ) : null}
        <span className="tmod-bar" aria-hidden="true"><i style={{ width: `${state === 'blocked' ? 100 : pct}%` }} /></span>
        <p className="tmod-credit">
          <b>{BROWSER_MODEL_LABEL}</b> is built by the PLaMo team at Preferred Networks. Thank you for releasing a
          translation model small enough to run in a browser. <a href={PREFERRED_NETWORKS_URL} target="_blank" rel="noreferrer">Preferred Networks ↗</a>{' '}
          · <a href={BROWSER_MODEL_URL} target="_blank" rel="noreferrer">the model card ↗</a>
        </p>
        <div className="tmod-actions">
          <ModalClose className="tmod-primary">Keep reading</ModalClose>
          {state === 'blocked' ? <a className="tmod-btn" href="/settings/browser" onClick={() => setOpen(false)}>browser models →</a> : null}
        </div>
    </Modal>
  );
}

export default withErrorBoundary(TranslationModal, 'TranslationModal');
