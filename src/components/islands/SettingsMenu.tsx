// The settings cog, top right, as a pop-down (13 November): the way to the full settings page and the dashboard
// login. The language is not repeated here: it is the header's own picker beside the cog (islands/LanguagePicker),
// so this menu holds two things and no more (25 November, Justin: "language shouldn't be included in this dropdown").
// "More settings" opens /settings, what the dashboard runs on.
//
// The models moved out of it earlier: what runs the chat is the console's own connect page, and what translates the
// site is Settings → Browser models.

import { useEffect, useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@ui-sdk/react/popover';
import { isInternet } from '@/lib/edition';
import { LOGOUT_EVENT, logOut, useLogin } from '../../lib/login';

const COG =
  'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z';

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

/** Mounted only on local deployments so the internet build never calls /api/login. */
function LocalLoginRow({ onClose }: { onClose: () => void }) {
  const login = useLogin();
  if (login?.logged_in) {
    return (
      <span className="settingsmenulogin">
        <span>Logged in as {login.username}</span>
        <button type="button" className="settingsmenulogout" onClick={() => { void logOut(); onClose(); }}>Log out</button>
      </span>
    );
  }
  if (!login) return null;
  return (
    <a className="settingsmenuact" href={`/login?next=${encodeURIComponent(location.pathname)}`} onClick={onClose}>
      Log in <span className="dirarrow" data-no-translate aria-hidden="true">→</span>
    </a>
  );
}

function SettingsMenu({ atSettings = false }: { atSettings?: boolean }) {
  const [open, setOpen] = useState(false);
  const [loggedOutMsg, setLoggedOutMsg] = useState<string | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onLogout = (e: Event) => {
      const user = (e as CustomEvent<{ username?: string | null }>).detail?.username;
      setLoggedOutMsg(user ? `Logged out (${user})` : 'Logged out');
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setLoggedOutMsg(null), 4000);
    };
    window.addEventListener(LOGOUT_EVENT, onLogout);
    return () => {
      window.removeEventListener(LOGOUT_EVENT, onLogout);
      if (timer) clearTimeout(timer);
    };
  }, []);

  // a ui-sdk Popover (2 December): it places itself under the cog, flips at the window's edge, and closes on Escape or a
  // press outside, handing focus back to the cog
  return (
    <>
      <Popover open={open} onOpenChange={(v) => setOpen(v)}>
        <PopoverTrigger
          className="cog"
          id="settingscog"
          title="settings: the full settings page, and logging in"
          aria-label="Settings"
          aria-current={atSettings ? 'page' : undefined}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={COG} />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </PopoverTrigger>
        <PopoverContent className="settingsmenu" aria-label="Settings" side="bottom" align="end" sideOffset={8} collisionPadding={8}>
          <a className="settingsmenuact" href="/settings" onClick={() => setOpen(false)}>
            {isInternet ? 'Settings' : 'More settings'} <span className="dirarrow" data-no-translate aria-hidden="true">→</span>
          </a>
          {isInternet ? (
            <a className="settingsmenuact" href="/muse" onClick={() => setOpen(false)}>
              The Muse <span className="dirarrow" data-no-translate aria-hidden="true">→</span>
            </a>
          ) : (
            <LocalLoginRow onClose={() => setOpen(false)} />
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
