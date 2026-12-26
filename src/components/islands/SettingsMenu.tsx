// Top-right account & settings controls in the header:
//   - Logged out: visible "Sign in" button beside the settings cog (no hidden "The Muse" link).
//   - Logged in: compact account / workspace pill opening a ui-sdk Menu (arrow keys, typeahead,
//     MenuRadioGroup workspace switcher, MenuArrow, mobile sheet via presentation="auto").
//   - Sign-out confirmation routed through the shared ui-sdk ToastRegion (lib/toast.ts).

import { useEffect, useState } from 'react';
import {
  Menu,
  MenuArrow,
  MenuContent,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from '@ui-sdk/react/menu';
import { isLocal } from '@/lib/edition';
import { LOGOUT_EVENT, logOut, useActiveWorkspace, useLogin } from '@/lib/login';
import { notify } from '@/lib/toast';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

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

  useEffect(() => {
    const onLogout = (e: Event) => {
      const user = (e as CustomEvent<{ username?: string | null }>).detail?.username;
      notify.success(user ? `Signed out (${user})` : 'Signed out', { id: 'auth-logout' });
    };
    window.addEventListener(LOGOUT_EVENT, onLogout);
    return () => { window.removeEventListener(LOGOUT_EVENT, onLogout); };
  }, []);

  const signedIn = Boolean(login?.logged_in);
  const pillLabel = activeOrg ? activeOrg.name : (login?.username || login?.email || 'Account');

  if (!signedIn) {
    return (
      <a
        className="headersignin"
        href={signIn}
        onClick={(e) => { e.currentTarget.href = loginHref(); }}
        title="Sign in to The Factory or your Compute Partner Portal"
      >
        Sign in
      </a>
    );
  }

  const workspaceValue = activeOrg ? activeOrg.id : '__personal__';

  return (
    <Menu open={open} onOpenChange={(v) => setOpen(v)} presentation="auto">
      <MenuTrigger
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
      </MenuTrigger>
      <MenuContent className="settingsmenu" aria-label="Account and settings" side="bottom" align="end" sideOffset={8} collisionPadding={8}>
        <MenuArrow className="consolemenuarrow" />
        {login ? (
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
              <MenuRadioGroup
                name="workspace"
                className="settingsmenusection"
                value={workspaceValue}
                onValueChange={(val) => {
                  if (val === '__personal__') {
                    setWorkspace(null);
                  } else {
                    const o = orgs.find((x) => x.id === val);
                    if (o) {
                      setWorkspace(o.id);
                      if (o.kind === 'datacentre' && typeof location !== 'undefined' && location.pathname !== '/partner') {
                        location.assign('/partner');
                      }
                    }
                  }
                  setOpen(false);
                }}
              >
                <MenuGroupLabel className="settingsmenukicker">Workspace</MenuGroupLabel>
                <MenuRadioItem
                  value="__personal__"
                  className={`settingsmenuws${!activeOrg ? ' active' : ''}`}
                >
                  <span>Personal · The Factory</span>
                  {!activeOrg ? <span aria-hidden="true">✓</span> : null}
                </MenuRadioItem>
                {orgs.map((o) => {
                  const active = activeOrg?.id === o.id;
                  return (
                    <MenuRadioItem
                      key={o.id}
                      value={o.id}
                      className={`settingsmenuws${active ? ' active' : ''}`}
                    >
                      <span>{o.name} · {o.role}</span>
                      {active ? <span aria-hidden="true">✓</span> : null}
                    </MenuRadioItem>
                  );
                })}
              </MenuRadioGroup>
            ) : null}

            <MenuSeparator className="settingsmenudivider" />

            <MenuItem value="factory" render={<a className="settingsmenuact" href="/factory" />} onSelect={() => setOpen(false)}>
              The Factory <span className="dirarrow" data-no-translate aria-hidden="true">→</span>
            </MenuItem>
            {isPartner ? (
              <MenuItem value="partner" render={<a className="settingsmenuact" href="/partner" />} onSelect={() => setOpen(false)}>
                Partner Portal <span className="dirarrow" data-no-translate aria-hidden="true">→</span>
              </MenuItem>
            ) : null}
            <MenuItem value="settings" render={<a className="settingsmenuact" href="/settings" />} onSelect={() => setOpen(false)}>
              Settings &amp; API keys <span className="dirarrow" data-no-translate aria-hidden="true">→</span>
            </MenuItem>
            {isLocal ? (
              <MenuItem value="admin" render={<a className="settingsmenuact" href="/admin/settings" />} onSelect={() => setOpen(false)}>
                Admin console <span className="dirarrow" data-no-translate aria-hidden="true">→</span>
              </MenuItem>
            ) : null}

            <MenuSeparator className="settingsmenudivider" />

            <MenuItem
              value="sign-out"
              className="settingsmenulogin"
              onSelect={() => { void logOut(); setOpen(false); }}
            >
              <span>Signed in</span>
              <span className="settingsmenulogout">Sign out</span>
            </MenuItem>
          </>
        ) : null}
      </MenuContent>
    </Menu>
  );
}

export default withErrorBoundary(SettingsMenu, 'SettingsMenu');
