// The site's two models in Settings, and the notice where one is missing (13 November, Justin: "needs to show in each place
// where no model is configured, then the configuration should be in settings but to read about those models should be in the
// models section"). lib/uiModels.ts says what the models are; this sets them up.
//
//   ChatModelLine   what answers the chat terminal, and the way to the console's connect page
//   TranslatorLine  what translates the site: PLaMo 3 Translate, in this browser (17 November; there is no server
//                   translator and no own-box translation option now)
//   NoModelNotice   the short note a place shows when its model is not set up: what it would use, where to set it up, and why

import { useEffect, useState } from 'react';
import '@/styles/ui-models.css';
import { loadConnection, type Connection } from '@/lib/providers';
import * as UI from '@/lib/uiModels';
import {
  MODELS_SECTION, openChatConnect, uiModel, type UiRole,
} from '@/lib/uiModels';
import { BROWSER_MODEL_SIZE } from '@/lib/browserTranslator';
import { go } from '@/lib/go';

function Copy({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <span className="uimcode">
      <code>{text}</code>
      <button type="button" onClick={() => { void navigator.clipboard?.writeText(text).then(() => { setDone(true); window.setTimeout(() => setDone(false), 1400); }).catch(() => {}); }} aria-label={`copy: ${text}`}>
        {done ? 'copied' : 'copy'}
      </button>
    </span>
  );
}

/** What answers the chat terminal. The connection itself is the console's; this names it and opens the console's own
 *  connect page, where local and cloud models are found. */
export function ChatModelLine({ onOpen }: { onOpen?: () => void }) {
  const [conn, setConn] = useState<Connection | null | undefined>(undefined);
  useEffect(() => {
    setConn(loadConnection());
    const on = () => setConn(loadConnection());
    window.addEventListener('storage', on);
    window.addEventListener('focus', on);
    return () => { window.removeEventListener('storage', on); window.removeEventListener('focus', on); };
  }, []);
  const m = uiModel('chat');
  const now = !conn ? null : conn.wire === 'thorp' ? 'Thorp’s own models, on this site’s server' : `${conn.modelLabel || conn.model} · ${conn.label}${conn.where === 'local' ? ', on your computer' : ', with your key'}`;
  return (
    <div className="uimline">
      <span className="uimrole">Chat, reasoning and tools</span>
      <span className="uimnow" dir="auto" data-no-translate>{now || <span className="uimmissing">no model set up</span>}</span>
      {!now || !m.match.test(conn?.model || '') ? <span className="uimhint" dir="auto">built for {m.name}</span> : null}
      <span className="uimacts">
        <button type="button" className="uimbtn" onClick={() => { openChatConnect(); onOpen?.(); }}>{now ? 'switch' : 'connect your box'}</button>
        <a href={MODELS_SECTION} onClick={() => onOpen?.()}>why {m.name} <span className="dirarrow" aria-hidden="true">→</span></a>
      </span>
    </div>
  );
}

/** What translates the text the shipped files do not hold: PLaMo 3 Translate, in this browser, if the reader asks. */
export function TranslatorLine({ onOpen }: { onOpen?: () => void }) {
  const m = uiModel('translation');
  return (
    <div className="uimline">
      <span className="uimrole">Translation</span>
      <span className="uimnow" dir="auto" data-no-translate>{m.name} · in this browser</span>
      <span className="uimhint" dir="auto">{BROWSER_MODEL_SIZE}, downloaded once, if you ask · for text not translated ahead of time</span>
      <span className="uimacts">
        <a href="/settings/browser" onClick={onOpen}>browser models <span className="dirarrow" aria-hidden="true">→</span></a>
        <a href={MODELS_SECTION} onClick={onOpen}>why {m.name} <span className="dirarrow" aria-hidden="true">→</span></a>
      </span>
    </div>
  );
}

/** The note a place shows when its model is not set up. */
export function NoModelNotice({ role, onSetUp }: { role: UiRole; onSetUp?: () => void }) {
  const m = uiModel(role);
  return (
    <div className="uimnotice">
      <b>{role === 'chat' ? 'No chat model is set up.' : 'No translator is set up.'}</b>{' '}
      This site is built for <b data-no-translate>{m.name}</b> ({m.maker}, {m.size.split(',')[0]}), which you can run on your own computer.{' '}
      <span className="uimacts">
        {onSetUp ? <button type="button" className="uimbtn" onClick={onSetUp}>set it up</button> : null}
        <a href={MODELS_SECTION}>why we chose it <span className="dirarrow" aria-hidden="true">→</span></a>
      </span>
    </div>
  );
}

/** The Models section's cards for the site's own two models (/orbitals/masaq/models#ui-models): what each does here, why
 *  we chose it, and how to run it; setting it up is Settings'. */
export function UiModelsSection() {
  const { UI_MODELS } = UI;
  return (
    <section className="uimodels" id="ui-models" aria-label="the models that run this site">
      <h2 className="band labgroup">The models that run this site <span className="q">two jobs, one model each: chosen by us; the chat model can run on your own computer, the translator in your browser</span></h2>
      <p>
        Every other model in the Reach is one we read. These two are the ones the site itself works with: one answers in the
        chat terminal, the other translates the site. The chat model can run on your own computer instead of ours; the
        translator runs in this browser, so the text never leaves the page.
      </p>
      <div className="uimgrid">
        {UI_MODELS.map((m) => (
          <article key={m.key} className="uimcard">
            <span className="uimrole">{m.role === 'chat' ? 'Chat, reasoning and tools' : 'Translation'}</span>
            <h3>{m.name}<span>{m.maker}</span></h3>
            <dl>
              <div><dt>What it does here</dt><dd>{m.does}</dd></div>
              <div><dt>Why we chose it</dt><dd>{m.why}</dd></div>
              <div><dt>Its size and licence</dt><dd>{m.size} · {m.licence}</dd></div>
              <div>
                <dt>{m.role === 'chat' ? 'On your own computer' : 'In this browser'}</dt>
                <dd>
                  {m.role === 'chat' ? (
                    <>With Ollama: <Copy text={m.ollama} /></>
                  ) : (
                    <>Runs in this page with wllama (llama.cpp in WebAssembly): {BROWSER_MODEL_SIZE} at Q4_K_M, downloaded once and cached. <a href="/settings/browser">set it up <span className="dirarrow" aria-hidden="true">→</span></a></>
                  )}
                  {m.caveat ? <span className="uimdim" style={{ display: 'block', marginTop: 4 }}>{m.caveat}</span> : null}
                </dd>
              </div>
            </dl>
            <span className="uimacts">
              <button type="button" className="uimbtn" onClick={() => { if (m.role === 'chat') openChatConnect(); else go('/settings/browser'); }}>set it up</button>
              <a href={m.page} target="_blank" rel="noopener">the model’s card ↗</a>
              <a href={m.gguf} target="_blank" rel="noopener">its GGUF build ↗</a>
            </span>
          </article>
        ))}
      </div>
    </section>
  );
}
