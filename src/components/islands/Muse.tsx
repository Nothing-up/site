// /muse (25 November): the internet VSM's member page — the five systems, the post-training consent, and the memory
// store the member may read in full and prune (docs/specs/internet-local-architecture-2026-11-25.md §4–§5). It is the
// internet-facing site's account page; the operator's Settings are the local build's.

import { useCallback, useEffect, useState } from 'react';
import {
  clearMemberToken, exchangeKey, memberGet, memberPost, memberToken, registerMember,
  type MemberMemory, type MemberVsm,
} from '@/lib/member';
import { btnCls, cardCls, emptyCls, fieldCls, pillCls } from '@/lib/ui';
import { sectionProps } from '@/lib/useApi';
import { Select } from '@/components/ui/select';

const errText = (e: unknown): string => (e instanceof Error ? e.message : String(e));

// Every country the browser can name, from its own table: AA to ZZ, keeping the codes it has a name for, less the
// groupings and test codes, the retired codes (YU, SU, ZR...) and the reserved ones (UK is GB's): ISO's 249 and Kosovo.
const NOT_COUNTRIES = new Set([
  'EU', 'EZ', 'UN', 'QO', 'XA', 'XB', 'ZZ',
  'AN', 'BU', 'CS', 'DD', 'DY', 'FX', 'HV', 'NH', 'RH', 'SU', 'TP', 'VD', 'YD', 'YU', 'ZR',
  'AC', 'CP', 'CQ', 'DG', 'EA', 'IC', 'TA', 'UK',
]);
const countries = (): { code: string; name: string }[] => {
  const names = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
  const out: { code: string; name: string }[] = [];
  for (let a = 65; a <= 90; a++) for (let b = 65; b <= 90; b++) {
    const code = String.fromCharCode(a, b);
    const name = NOT_COUNTRIES.has(code) ? undefined : names.of(code);
    if (name) out.push({ code, name });
  }
  return out.sort((x, y) => x.name.localeCompare(y.name));
};

/** Join (7 December): handle, country and an optional business tax number; the key comes back once. Asked for only
 *  when someone wants to keep their progress or pay for a run, so the form says why the country is needed. */
function Join({ onOpen }: { onOpen: (key: string) => Promise<void> }) {
  const [list] = useState(countries);
  const [handle, setHandle] = useState('');
  const [country, setCountry] = useState('AU');
  const [taxId, setTaxId] = useState('');
  const [accept, setAccept] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [minted, setMinted] = useState<{ key: string; handle: string } | null>(null);

  const join = async (): Promise<void> => {
    setBusy(true);
    setErr('');
    try {
      setMinted(await registerMember({ handle: handle.trim() || undefined, country, tax_id: taxId.trim() || undefined }));
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };

  if (minted) {
    return (
      <section className={cardCls(false, 'panel')}>
        <h2>Your key <span className="note">{minted.handle} · shown this once</span></h2>
        <p className="s">
          Copy it somewhere safe now. Only a hash of it is kept, so if it is lost there is no reset: write to us and we
          will prove who you are by hand.
        </p>
        <code style={{ display: 'block', wordBreak: 'break-all', userSelect: 'all', padding: '8px 0' }}>{minted.key}</code>
        <button type="button" className={btnCls('default')} disabled={busy} onClick={() => { setBusy(true); void onOpen(minted.key).finally(() => setBusy(false)); }}>
          {busy ? 'opening…' : 'I have saved it: open my account'}
        </button>
      </section>
    );
  }

  return (
    <section className={cardCls(false, 'panel')}>
      <h2>Join <span className="note">only to keep your progress or to pay for a training run</span></h2>
      <p className="s">
        Reading, the Training and local Factory runs need no account. Your country decides the tax on anything you buy:
        Australians pay GST once Nothing Up is registered for it, and a business tax number lets a business abroad pay
        its own country&apos;s tax.
      </p>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <input className={fieldCls('w-48')} value={handle} onChange={(e) => setHandle(e.target.value)}
          placeholder="a handle (optional)" aria-label="handle" spellCheck={false} autoComplete="off" />
        <Select className={fieldCls('w-56')} value={country} onChange={(e) => setCountry(e.target.value)} aria-label="your country">
          {list.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </Select>
        <input className={fieldCls('w-56')} value={taxId} onChange={(e) => setTaxId(e.target.value)}
          placeholder="ABN or VAT number (businesses)" aria-label="business tax number (optional)" spellCheck={false} autoComplete="off" />
      </div>
      <label style={{ display: 'flex', gap: 8, alignItems: 'baseline', marginTop: 8 }}>
        <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
        <span className="s">I understand the key is shown once and cannot be recovered.</span>
      </label>
      <button type="button" className={btnCls('default')} disabled={busy || !accept} onClick={() => void join()}>
        {busy ? 'joining…' : 'join'}
      </button>
      {err ? <div className={emptyCls()}>{err}</div> : null}
    </section>
  );
}

function Muse() {
  const [token, setToken] = useState('');
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [vsm, setVsm] = useState<MemberVsm | null>(null);
  const [memories, setMemories] = useState<MemberMemory[] | null>(null);
  const [consent, setConsent] = useState<boolean>(false);

  useEffect(() => { setToken(memberToken()); }, []);

  const load = useCallback(async () => {
    setErr('');
    try {
      const [v, m] = await Promise.all([
        memberGet<MemberVsm>('/api/v1/vsm'),
        memberGet<{ memories: MemberMemory[] }>('/api/v1/memory'),
      ]);
      setVsm(v);
      setConsent(v.consent.post_training);
      setMemories(m.memories);
    } catch (e) {
      setErr(errText(e));
    }
  }, []);

  useEffect(() => { if (token) void load(); }, [token, load]);

  const connect = async (given?: string): Promise<void> => {
    setBusy(true);
    setErr('');
    try {
      const t = await exchangeKey((given ?? key).trim());
      setKey('');
      setToken(t);
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const forget = async (id: number): Promise<void> => {
    setBusy(true);
    setErr('');
    try {
      await memberPost('/api/v1/memory/forget', { id });
      await load();
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const setPostTraining = async (on: boolean): Promise<void> => {
    setBusy(true);
    setErr('');
    try {
      const out = await memberPost<{ post_training: boolean }>('/api/v1/consent', { post_training: on, terms: 'v1' });
      setConsent(out.post_training);
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div {...sectionProps('muse')}>
      <h1>The Muse <span className="q">the internet-facing side of Nothing Up: a companion for the world after the machine, with its receipt kept in the open</span></h1>

      {!token ? (
        <section className={cardCls(false, 'panel')}>
          <h2>Open your account <span className="note">a key, shown to you once when you joined; there is no password</span></h2>
          <p className="s">
            Paste the key you were given. It is traded once for a session in this browser, and the key itself is not
            kept. If you have lost it, there is no recovery: write to us and we will prove who you are by hand.
          </p>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              className={fieldCls('w-72')}
              type="password"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="nb_…"
              spellCheck={false}
              autoComplete="off"
              aria-label="your key"
            />
            <button type="button" className={btnCls('default')} disabled={busy || !key.trim()} onClick={() => void connect()}>
              {busy ? 'opening…' : 'open'}
            </button>
          </div>
          {err ? <div className={emptyCls()}>{err}</div> : null}
        </section>
      ) : null}

      {!token ? <Join onOpen={connect} /> : null}

      {token && err && !vsm ? (
        <div className={emptyCls()}>
          {err}. This page needs the internet deployment&apos;s member API; it does not run on the local dashboard.
        </div>
      ) : null}

      {token && vsm ? (
        <>
          <section className={cardCls(false, 'panel')}>
            <h2>Your account <span className="note">{vsm.handle} · {vsm.scope}</span></h2>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span className={pillCls('good')}>the harness remembers {vsm.memory_count} thing{vsm.memory_count === 1 ? '' : 's'}</span>
              <button type="button" className={btnCls('ghost')} onClick={() => { clearMemberToken(); setToken(''); setVsm(null); setMemories(null); }}>
                close this browser&apos;s session
              </button>
            </div>
          </section>

          <section className={cardCls(false, 'panel')}>
            <h2>The five systems <span className="note">how the Muse is governed, S1 to S5</span></h2>
            <dl className="setlist">
              {vsm.systems.map((s) => (
                <div key={s.key} className="contents">
                  <dt><code>{s.key}</code> {s.name}</dt>
                  <dd className="s">{s.about}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className={cardCls(false, 'panel')}>
            <h2>Post-training <span className="note">what you ask may be used to teach the next model; it is off until you say so</span></h2>
            <label style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
              <input type="checkbox" checked={consent} disabled={busy} onChange={(e) => void setPostTraining(e.target.checked)} />
              <span>
                <b>{consent ? 'you have agreed' : 'you have not agreed'}</b>{' '}
                <span className="s">— turning this off stops new use; it cannot un-teach what is already learned.</span>
              </span>
            </label>
            {vsm.consent.updated_at ? <p className="s">last changed {vsm.consent.updated_at}{vsm.consent.terms ? ` · terms ${vsm.consent.terms}` : ''}</p> : null}
          </section>

          <section className={cardCls(false, 'panel')}>
            <h2>What the harness remembers <span className="note">the whole store; delete anything you would rather it did not keep</span></h2>
            {!memories ? <p className="note">reading your memory…</p> : !memories.length ? (
              <div className={emptyCls()}>nothing yet.</div>
            ) : (
              <div className="setlist">
                {memories.map((m) => (
                  <div key={m.id} className="contents">
                    <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', justifyContent: 'space-between' }}>
                      <span><span className={pillCls('')}>{m.kind}</span> {m.text}{m.about ? <span className="s"> · about {m.about}</span> : null}</span>
                      <button type="button" className={btnCls('ghost')} disabled={busy} onClick={() => void forget(m.id)}>
                        forget
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {err ? <div className={emptyCls()}>{err}</div> : null}
          </section>
        </>
      ) : null}
    </div>
  );
}

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

export default withErrorBoundary(Muse, 'Muse');
