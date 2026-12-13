// The chat terminal's language option (13 November, Justin: "add your language in the chat terminal as an option"). One row
// in the settings pane: pick a language and the Liberty Machine records it (public.site_language) and the whole site is put
// into it from the language's shipped translations (SiteTranslatorIsland, on every page; 10 December), with PLaMo 3
// Translate in this browser for the rest if the reader asks. Each language is shown in its own, so it can be found by
// someone who cannot read the page it is on. English is the way back. The store's languages are the 14 picked for the
// site's readers.

import { useEffect, useState } from 'react';
import { LANGUAGE_EVENT, chooseLanguage, fetchLanguage, offeredLanguages, type LanguageState } from '../../lib/siteLanguage';
import { TranslatorLine } from './UiModelsSetting';
import { Select } from '@/components/ui/select';

export default function LanguageSetting() {
  const [s, setS] = useState<LanguageState | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    fetchLanguage().then((v) => live && setS(v)).catch((e) => live && setErr(String(e?.message ?? e)));
    const on = (e: Event) => setS((e as CustomEvent<LanguageState>).detail);
    window.addEventListener(LANGUAGE_EVENT, on);
    return () => { live = false; window.removeEventListener(LANGUAGE_EVENT, on); };
  }, []);

  const pick = async (code: string) => {
    setBusy(true);
    setErr('');
    try { await chooseLanguage(code); } catch (e) { setErr(String((e as Error)?.message ?? e)); } finally { setBusy(false); }
  };

  const now = s?.language;
  const langs = offeredLanguages(s);
  return (
    <>
    <div className="consolesetrow">
      <span className="consolesetname">language</span>
      <span className="consolesetline">
        <Select
          data-no-translate
          value={now?.code ?? 'en'}
          onChange={(e) => void pick(e.target.value)}
          aria-label="language"
          title="the language the whole site is shown in: English stays the record; the site's own text is translated ahead of time"
          disabled={!s || busy}
          lang={now?.code}
        >
          {!s ? <option value="en">reading the languages…</option> : null}
          {langs.map((l) => (
            <option key={l.code} value={l.code}>
              {l.native_name === l.name ? l.name : `${l.native_name} · ${l.name}`}
            </option>
          ))}
        </Select>
      </span>
      {now && !now.is_source ? (
        <span className="consolesetwhy">
          the site is shown in {now.name}, from translations made ahead of time; text they do not hold stays in English unless you let PLaMo 3 Translate do it in this browser. English stays the record
        </span>
      ) : null}
      {err ? <span className="consolesetwhy">{err}</span> : null}
    </div>
    {/* what translates the rest: PLaMo, in this browser, if the reader asks (10 December) */}
    <div className="consolesetrow"><TranslatorLine /></div>
    </>
  );
}
