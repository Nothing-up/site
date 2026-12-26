import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LoginForm } from '@/components/LoginGate';
import SettingsMenu from '@/components/islands/SettingsMenu';
import { announceLogin, defaultLandingPath, setActiveWorkspaceId, type LoginState } from '@/lib/login';

const loggedOut: LoginState = {
  logged_in: false,
  username: null,
  email: null,
  configured: true,
  has_passkey: true,
  monthly_credit_usd: 0,
  orgs: [],
  active_org_id: null,
};

const partnerUser: LoginState = {
  logged_in: true,
  username: 'sam',
  email: 'sam@resetdata.com.au',
  configured: true,
  has_passkey: true,
  role: 'partner',
  role_label: 'Compute Partner',
  monthly_credit_usd: 0,
  orgs: [
    {
      id: 'org-resetdata',
      slug: 'resetdata',
      name: 'ResetData',
      kind: 'datacentre',
      role: 'ops',
      provider_id: 'resetdata-mel',
    },
  ],
  active_org_id: 'org-resetdata',
};

describe('Unified auth flow (email 6-digit code + passkey)', () => {
  beforeEach(() => {
    setActiveWorkspaceId(null);
    announceLogin(loggedOut);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('routes builders to /factory, data centre partners to /partner, and respects ?next=', () => {
    const builder: LoginState = { ...loggedOut, logged_in: true, username: 'alex', role: 'builder' };
    expect(defaultLandingPath(builder)).toBe('/factory');
    expect(defaultLandingPath(builder, '/factory/finetune')).toBe('/factory/finetune');
    expect(defaultLandingPath(builder, 'https://evil.example')).toBe('/factory');
    expect(defaultLandingPath(partnerUser)).toBe('/partner');
    expect(defaultLandingPath(partnerUser, '/settings/keys')).toBe('/settings/keys');
  });

  it('walks a new builder through email 6-digit code sign-in with no Microsoft/GitHub/Muse UI', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url === '/api/login/email/request') {
        return new Response(JSON.stringify({ sent: true, is_new: true, expires_in: 600 }), { status: 200 });
      }
      if (url === '/api/login/email/verify') {
        return new Response(
          JSON.stringify({
            logged_in: true,
            username: 'alex',
            email: 'alex@startup.com.au',
            configured: true,
            has_passkey: false,
            role: 'builder',
            role_label: 'Builder',
            monthly_credit_usd: 0,
            orgs: [],
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify(loggedOut), { status: 200 });
    });

    const onSignedIn = vi.fn();
    render(<LoginForm what="The Factory" onSignedIn={onSignedIn} />);

    expect(screen.queryByText(/Microsoft/i)).toBeNull();
    expect(screen.queryByText(/GitHub/i)).toBeNull();
    expect(screen.queryByText(/Muse/i)).toBeNull();
    expect(screen.getByRole('link', { name: /Partner with us/i }).getAttribute('href')).toBe('/partners/compute');

    fireEvent.change(screen.getByLabelText(/Work or personal email/i), { target: { value: 'alex@startup.com.au' } });
    fireEvent.click(screen.getByRole('button', { name: /Continue with email/i }));

    const codeInput = await screen.findByLabelText(/6-digit verification code/i);
    expect((screen.getByLabelText(/Display name \/ handle/i) as HTMLInputElement).value).toBe('alex');

    fireEvent.input(codeInput, { target: { value: '482910' } });
    fireEvent.click(screen.getByRole('button', { name: /Verify & sign in/i }));

    await waitFor(() => expect(onSignedIn).toHaveBeenCalledTimes(1));
    expect(onSignedIn.mock.calls[0][1]).toBe('email');
    expect(onSignedIn.mock.calls[0][0].username).toBe('alex');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/login/email/verify',
      expect.objectContaining({ method: 'POST', credentials: 'same-origin' }),
    );
  });

  it('shows the Data Centre Partner org banner and locks invited email when ?invite= is present', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.startsWith('/api/login/invite?token=inv-dc-1')) {
        return new Response(
          JSON.stringify({ valid: true, email: 'ops@firmus.com.au', org_name: 'Firmus', org_id: 'org-firmus', role: 'ops' }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify(loggedOut), { status: 200 });
    });

    render(<LoginForm what="your Compute Partner Portal" inviteToken="inv-dc-1" />);

    expect(await screen.findByText(/Join Firmus/i)).toBeTruthy();
    const emailInput = screen.getByLabelText(/Work email/i) as HTMLInputElement;
    expect(emailInput.value).toBe('ops@firmus.com.au');
    expect(emailInput.readOnly).toBe(true);
  });

  it('shows a visible Sign in button when logged out and workspace switcher when signed in as a DC partner', async () => {
    const { rerender } = render(<SettingsMenu />);
    const signInLink = screen.getByRole('link', { name: 'Sign in' });
    expect(signInLink.getAttribute('href')).toContain('/login');
    expect(screen.queryByText(/Muse/i)).toBeNull();

    act(() => {
      announceLogin(partnerUser);
    });
    rerender(<SettingsMenu />);

    const accountBtn = await screen.findByRole('button', { name: /Account menu \(ResetData\)/i });
    fireEvent.click(accountBtn);

    expect(await screen.findByRole('menuitem', { name: /Partner Portal/i })).toBeTruthy();
    expect(screen.getByRole('menuitemradio', { name: /Personal · The Factory/i })).toBeTruthy();
    expect(screen.getByRole('menuitemradio', { name: /ResetData · ops/i })).toBeTruthy();
  });
});
