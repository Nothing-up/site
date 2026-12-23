// Top-right account & settings controls in the header:
//   - Logged out: visible "Sign in" button beside the settings cog (no hidden "The Muse" link).
//   - Logged in: compact account / workspace pill opening a popover with workspace switcher
//     (Personal Factory vs Data Centre Partner orgs), quick links, settings, and Sign out.

import { useEffect, useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@ui-sdk/react/popover';
import { isLocal } from '@/lib/edition';
import { LOGOUT_EVENT, logOut, useActiveWorkspace, useLogin } from '@/lib/login';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

const COG =
  'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z';

function loginHref(): string {
  if (typeof location === 'undefined') return '/login';
  const p = location.pathname;
  if (p === '/login') return '/login';
  return `/login?next=${encodeURIComponent(p + location.search)}`;
}

function SettingsMenu({ atSettings = false }: { atSettings?: boolean }) {
  const login = useLogin();
  const { orgs, activeOrg, isPartner, setWorkspace } = useActiveWorkspace(login);
  const [open, setOpen] = useState(false);
  // the server cannot know the reader's address, so the first draw is the plain page on both sides and the way back is added after
  const [signIn, setSignIn] = useState('/login');
  useEffect(() => setSignIn(loginHref()), []);
  const [loggedOutMsg, setLoggedOutMsg] = useState<string | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onLogout = (e: Event) => {
      const user = (e as CustomEvent<{ username?: string | null }>).detail?.username;
      setLoggedOutMsg(user ? `Signed out (${user})` : 'Signed out');
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setLoggedOutMsg(null), 4000);
    };
    window.addEventListener(LOGOUT_EVENT, onLogout);
    return () => {
      window.removeEventListener(LOGOUT_EVENT, onLogout);
      if (timer) clearTimeout(timer);
    };
  }, []);

  const signedIn = Boolean(login?.logged_in);
  const pillLabel = activeOrg ? activeOrg.name : (login?.username || login?.email || 'Account');

  if (!signedIn) {
    return (
      <>
        <a
          className="headersignin"
          href={signIn}
          onClick={(e) => { e.currentTarget.href = loginHref(); }}
          title="Sign in to The Factory or your Compute Partner Portal"
        >
          Sign in
        </a>
        {loggedOutMsg ? <span className="settingsmenutoast" role="status">{loggedOutMsg}</span> : null}
      </>
    );
  }

  return (
    <>
      <Popover open={open} onOpenChange={(v) => setOpen(v)}>
        <PopoverTrigger
          className="cog accountpill"
          id="settingscog"
          title={`Account & settings (${pillLabel})`}
          aria-label={`Account menu (${pillLabel})`}
          aria-current={atSettings ? 'page' : undefined}
        >
          <span className="accountpilltext">
            <span className="accountdot" aria-hidden="true" />
            <span>{pillLabel}</span>
          </span>
        </PopoverTrigger>
        <PopoverContent className="settingsmenu" aria-label="Account and settings" side="bottom" align="end" sideOffset={8} collisionPadding={8}>
          {signedIn && login ? (
            <>
              <div className="settingsmenuhead">
                <b>{login.username || login.email}</b>
                {login.email && login.username && login.email !== login.username ? (
                  <span className="settingsmenusub">{login.email}</span>
                ) : null}
                {login.role_label ? (
                  <span className="settingsmenusub">{login.role_label}</span>
                ) : null}
              </div>

              {orgs.length > 0 ? (
                <div className="settingsmenusection" role="group" aria-label="Workspace">
                  <span className="settingsmenukicker">Workspace</span>
                  <button
                    type="button"
                    className={`settingsmenuws${!activeOrg ? ' active' : ''}`}
                    onClick={() => {
                      setWorkspace(null);
                      setOpen(false);
                    }}
                  >
                    <span>Personal · The Factory</span>
                    {!activeOrg ? <span aria-hidden="true">✓</span> : null}
                  </button>
                  {orgs.map((o) => {
                    const active = activeOrg?.id === o.id;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        className={`settingsmenuws${active ? ' active' : ''}`}
                        onClick={() => {
                          setWorkspace(o.id);
                          setOpen(false);
                          if (o.kind === 'datacentre' && typeof location !== 'undefined' && location.pathname !== '/partner') {
                            location.assign('/partner');
                          }
                        }}
                      >
                        <span>{o.name} · {o.role}</span>
                        {active ? <span aria-hidden="true">✓</span> : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              <div className="settingsmenudivider" />

              <a className="settingsmenuact" href="/factory" onClick={() => setOpen(false)}>
                The Factory <span className="dirarrow" data-no-translate aria-hidden="true">→</span>
              </a>
              {isPartner ? (
                <a className="settingsmenuact" href="/partner" onClick={() => setOpen(false)}>
                  Partner Portal <span className="dirarrow" data-no-translate aria-hidden="true">→</span>
                </a>
              ) : null}
              <a className="settingsmenuact" href="/settings" onClick={() => setOpen(false)}>
                Settings &amp; API keys <span className="dirarrow" data-no-translate aria-hidden="true">→</span>
              </a>
              {isLocal ? (
                <a className="settingsmenuact" href="/admin/settings" onClick={() => setOpen(false)}>
                  Admin console <span className="dirarrow" data-no-translate aria-hidden="true">→</span>
                </a>
              ) : null}

              <div className="settingsmenudivider" />

              <span className="settingsmenulogin">
                <span>Signed in</span>
                <button
                  type="button"
                  className="settingsmenulogout"
                  onClick={() => { void logOut(); setOpen(false); }}
                >
                  Sign out
                </button>
              </span>
            </>
          ) : (
            <>
              <a className="settingsmenuact" href={loginHref()} onClick={() => setOpen(false)}>
                Sign in <span className="dirarrow" data-no-translate aria-hidden="true">→</span>
              </a>
              <a className="settingsmenuact" href="/settings" onClick={() => setOpen(false)}>
                Settings <span className="dirarrow" data-no-translate aria-hidden="true">→</span>
              </a>
              <a className="settingsmenuact" href="/partners/compute" onClick={() => setOpen(false)}>
                Compute Partners <span className="dirarrow" data-no-translate aria-hidden="true">→</span>
              </a>
            </>
          )}
        </PopoverContent>
      </Popover>

      {loggedOutMsg ? (
        <div className="logintoast" role="status" aria-live="polite">
          <span className="logintoastcheck" aria-hidden="true">✓</span>
          <span>{loggedOutMsg}</span>
          <button type="button" className="logintoastclose" aria-label="Dismiss" onClick={() => setLoggedOutMsg(null)}>×</button>
        </div>
      ) : null}
    </>
  );
}

export default withErrorBoundary(SettingsMenu, 'SettingsMenu');
