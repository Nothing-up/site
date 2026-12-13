// The site's language in the header (20 November): someone who does not read English must find their own language on
// every page without first finding the cog. It is the cog's choice, not a second one: the same list and the same
// pick (lib/siteLanguage.ts: fetchLanguage, chooseLanguage, LANGUAGE_EVENT), so choosing here does exactly what the
// pop-down and the Settings page do, and each of them follows the other through the event.
//
// Each language is named in its own script ("日本語", "Español"), with the English name after it for the English
// reader. The visible plate is the globe and the language's own name; the site's select (components/ui/select.tsx)
// lies over it, unseen, so a phone gets its list as a sheet, a keyboard reaches it as a plain select, and the console's
// model can change the language by name.

import { useEffect, useState } from 'react';
import { LANGUAGE_EVENT, chooseLanguage, fetchLanguage, offeredLanguages, type LanguageState } from '../../lib/siteLanguage';
import { Select } from '@/components/ui/select';

export default function LanguagePicker() {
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
    <span className="langpick" data-no-translate title={err ? `language: ${err}` : 'language'}>
      <span className="langpickface" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M2.5 12h19M12 2.5c2.6 2.6 3.9 5.8 3.9 9.5s-1.3 6.9-3.9 9.5c-2.6-2.6-3.9-5.8-3.9-9.5S9.4 5.1 12 2.5z" />
        </svg>
        {now ? <span className="langpickname" lang={now.code} dir={now.rtl ? 'rtl' : 'ltr'}>{now.native_name}</span> : null}
        <svg className="langpickcaret" viewBox="0 0 10 6" width="9" height="6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M1 1l4 4 4-4" />
        </svg>
      </span>
      <Select
        className="langpickselect"
        value={now?.code ?? 'en'}
        onChange={(e) => void pick(e.target.value)}
        disabled={!s || busy}
        aria-label="Language"
      >
        {!s ? <option value="en">{err ? 'unavailable' : 'reading the languages…'}</option> : null}
        {langs.map((l) => (
          <option key={l.code} value={l.code} lang={l.code}>
            {l.native_name === l.name ? l.name : `${l.native_name} · ${l.name}`}
          </option>
        ))}
      </Select>
    </span>
  );
}
