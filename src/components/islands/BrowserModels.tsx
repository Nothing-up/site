// Settings → Browser models (17 November, Justin: "a settings page for the browser models under /settings with a tab
// for the UI's internal models"). The models the interface itself runs in this browser.
//
// There is one row: Translation, PLaMo 3 Translate 0.8B (pfnet/plamo-3-translate-0.8b-GGUF), run by wllama (llama.cpp
// in WASM, with WebGPU offload). The quant is chosen below (Q4_K_M by default); a phone can also try WebGPU instead of
// the two CPU threads, and decode timings can be logged to the console for benchmarking. Since 10 December it is the
// fallback: the site's own text is shipped translated, and PLaMo translates the rest only when the reader says yes
// (the pill's offer, or "When text is still in English" below). A failure is said here and in the pill.

import { useEffect, useState } from 'react';
import '@/styles/ui-models.css';
import { cardCls } from '@/lib/ui';
import {
  BROWSER_EVENT, BROWSER_MODEL_LABEL, BROWSER_MODEL_NOTE, BROWSER_MODEL_URL, PLAMO_QUANTS, PREFERRED_NETWORKS_URL,
  benchTranslator, browserSupported, browserTranslatorCached, browserTranslatorLoaded, browserTranslatorStatus,
  chooseBenchTranslator, choosePhoneGpu, chooseTranslationQuant, isPhone, phoneGpu, translationQuant,
  unloadBrowserTranslator, warmBrowserTranslator, type BrowserProgress,
} from '@/lib/browserTranslator';
import { Select } from '@/components/ui/select';
import { MODEL_EVENT, declineModel, modelChoice, resetModelChoice, takeModelOffer } from '@/lib/siteLanguage';

const pct = (p: BrowserProgress): string => (p.total > 0 ? `${Math.round(100 * p.loaded / p.total)}%` : '');
const sized = (n: number): string => (n >= 2 ** 30 ? `${(n / 2 ** 30).toFixed(1)} GB` : `${Math.round(n / 2 ** 20)} MB`);

export default function BrowserModels() {
  const [progress, setProgress] = useState<BrowserProgress | null>(null);
  const [status, setStatus] = useState(() => browserTranslatorStatus());
  const [cached, setCached] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [quant, setQuant] = useState('q4_k_m');
  const [gpuPhone, setGpuPhone] = useState(false);
  const [bench, setBench] = useState(false);
  const [onPhone, setOnPhone] = useState(false);
  const [rest, setRest] = useState<'on' | 'off' | 'ask'>('ask');

  useEffect(() => {
    void browserTranslatorCached().then(setCached);
    setQuant(translationQuant().key);
    setGpuPhone(phoneGpu());
    setBench(benchTranslator());
    setOnPhone(isPhone());
    const onBrowser = (e: Event) => {
      const p = (e as CustomEvent<BrowserProgress>).detail;
      setProgress(p);
      setStatus(browserTranslatorStatus());
      if (p.state === 'ready') setCached(true);
    };
    const onModel = () => setRest(modelChoice() ?? 'ask');
    onModel();
    window.addEventListener(BROWSER_EVENT, onBrowser);
    window.addEventListener(MODEL_EVENT, onModel);
    return () => {
      window.removeEventListener(BROWSER_EVENT, onBrowser);
      window.removeEventListener(MODEL_EVENT, onModel);
    };
  }, []);

  const loaded = browserTranslatorLoaded();
  const supported = browserSupported();
  const quantInfo = PLAMO_QUANTS.find((q) => q.key === quant) ?? PLAMO_QUANTS[0];

  const download = async (): Promise<void> => {
    setBusy(true);
    setErr('');
    try {
      await warmBrowserTranslator();
      setCached(true);
    } catch (e) {
      setErr(String((e as Error)?.message ?? e));
    } finally {
      setBusy(false);
      setStatus(browserTranslatorStatus());
    }
  };
  const free = (): void => {
    unloadBrowserTranslator();
    setStatus(browserTranslatorStatus());
    setProgress(null);
    setCached(true); // the memory is freed; the weights stay in the browser's cache
  };
  const onQuant = (key: string): void => {
    chooseTranslationQuant(key);
    setQuant(key);
    setStatus(browserTranslatorStatus());
    // the build that was cached is the old one: the new quant may need its own download (and the old one is pruned)
    void browserTranslatorCached().then(setCached);
  };
  const onGpuPhone = (on: boolean): void => {
    choosePhoneGpu(on);
    setGpuPhone(on);
    setStatus(browserTranslatorStatus());
  };
  const onBench = (on: boolean): void => {
    chooseBenchTranslator(on);
    setBench(on);
  };

  return (
    <section className={cardCls(false, 'panel')}>
      <h2>The UI’s internal models <span className="note">what the interface itself runs in this browser, not on the server</span></h2>
      <p className="s">
        These are the models the page runs for its own work in this browser. Translation is the row below, always
        on-device — nothing is sent to the server.
      </p>

      <div className="uimline">
        <span className="uimrole">Translation</span>
        <span className="uimnow" dir="auto"><span data-no-translate>{BROWSER_MODEL_LABEL}</span> · in this browser</span>
        <span className="uimhint" dir="auto">{quantInfo.size}, {quantInfo.tag}, downloaded once · for text not translated ahead of time</span>
        <span className="uimacts">
          {!loaded ? <button type="button" className="uimbtn" onClick={() => void download()} disabled={busy || !supported}>{busy ? (cached ? 'loading…' : 'downloading…') : cached ? 'load now' : `download now (${quantInfo.size})`}</button> : null}
          {loaded ? <button type="button" className="uimbtn ghost" onClick={free}>free memory</button> : null}
        </span>
      </div>

      <div className="uimdim" style={{ display: 'grid', gap: 10, marginTop: 12 }}>
        <label className="s" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ minWidth: 110 }}>When text is still in English</span>
          <Select
            value={rest}
            onChange={(e) => {
              const v = e.target.value;
              if (v === 'on') void takeModelOffer().then((ok) => setRest(ok ? 'on' : modelChoice() ?? 'ask'));
              else if (v === 'off') declineModel();
              else resetModelChoice();
              setRest(v === 'on' ? rest : (v as 'off' | 'ask'));
            }}
            style={{ font: 'inherit' }}
          >
            <option value="ask">offer PLaMo on the page</option>
            <option value="on">translate it with PLaMo</option>
            <option value="off">leave it in English</option>
          </Select>
        </label>
        <label className="s" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ minWidth: 110 }}>Quantisation</span>
          <Select value={quant} onChange={(e) => onQuant(e.target.value)} style={{ font: 'inherit' }}>
            {PLAMO_QUANTS.map((q) => <option key={q.key} value={q.key}>{q.tag} · {q.size}</option>)}
          </Select>
        </label>
        <span className="uimhint" dir="auto">{quantInfo.note} · switching downloads the other build once</span>
        {onPhone ? (
          <label className="s" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={gpuPhone} onChange={(e) => onGpuPhone(e.target.checked)} />
            <span>Run on this phone’s GPU (uncheck to force the CPU path)</span>
          </label>
        ) : null}
        <label className="s" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input type="checkbox" checked={bench} onChange={(e) => onBench(e.target.checked)} />
          <span>Log decode timings to the console (tok/s)</span>
        </label>
      </div>

      {!supported ? (
        <p className="uimdim">
          This browser has no WebGPU, so PLaMo cannot run here. The page stays in English.
        </p>
      ) : null}

      <div className="uimdim" style={{ marginTop: 8 }} role="status" aria-live="polite" dir="auto">
        {progress?.state === 'loading' || status.loading ? (
          <>
            <div>Loading {BROWSER_MODEL_LABEL}…{progress?.total ? ` ${pct(progress)} (${sized(progress.loaded)} of ${sized(progress.total)})` : ''}</div>
            <span className="setbar" aria-hidden="true" style={{ display: 'block', maxWidth: 320 }}>
              <i style={{ width: `${progress?.total ? Math.max(1, 100 * progress.loaded / progress.total) : 2}%` }} />
            </span>
          </>
        ) : loaded ? (
          <span>Loaded in this browser ({quantInfo.size} of weights). Choosing English frees it.</span>
        ) : cached ? (
          <span>Downloaded and cached in this browser ({quantInfo.size}). It loads when a page in another language has text still in English and you have said yes; choosing English frees the memory but keeps the weights.</span>
        ) : cached === null ? (
          <span>Checking this browser’s cache…</span>
        ) : (
          <span>Not downloaded yet. Choosing a language does not download it: the site’s own text is translated ahead of time. It is downloaded once if you ask it to translate the rest.</span>
        )}
        {err || status.why ? <div style={{ marginTop: 4 }}>{err || status.why}</div> : null}
      </div>

      <p className="s mt">
        {BROWSER_MODEL_NOTE}{' '}
        <a href={PREFERRED_NETWORKS_URL} target="_blank" rel="noreferrer">Preferred Networks, the lab ↗</a> ·{' '}
        <a href={BROWSER_MODEL_URL} target="_blank" rel="noreferrer">PLaMo 3 Translate 0.8B, the model ↗</a> ·{' '}
        <a href="/orbitals/masaq/jp/pfn">in the Reach <span className="dirarrow" aria-hidden="true">→</span></a>
      </p>
      <p className="s">
        The trigger is your yes: a page in another language is written from the site’s own translations at once, and
        when some of it is still in English the pill at the bottom left offers PLaMo for the rest. Picking another
        language reuses the same weights; picking English frees them. Nothing is sent to Thorp’s server.
      </p>
    </section>
  );
}
