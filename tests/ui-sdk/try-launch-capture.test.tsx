import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TryNedKelly from '@/components/islands/TryNedKelly';
import LaunchCaptureBar from '@/components/LaunchCaptureBar';
import Home from '@/components/Home';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('TryNedKelly playground (/try)', () => {
  it('renders instant 0 MB verified traces across all 4 showcase challenges and the Red-Team Challenge', () => {
    render(<TryNedKelly />);

    expect(screen.getByRole('heading', { level: 1, name: /Try a \$132 open-source AI/i })).toBeTruthy();
    expect(screen.getByText(/INSTANT VERIFIED TRACE \(0 MB\)/i)).toBeTruthy();

    // Switch to Clean Abstention showcase and verify zero-tool refusal preview appears immediately
    const abstainTab = screen.getByRole('tab', { name: /Clean Abstention/i });
    fireEvent.click(abstainTab);
    expect(abstainTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText(/Zero tools called · Clean abstention/i)).toBeTruthy();

    // Red-Team Challenge section links to the MCP Test Bench & GitHub issue
    expect(screen.getByRole('link', { name: /Open Full MCP Test Bench/i }).getAttribute('href')).toBe(
      '/settings/mcp/test',
    );
    expect(screen.getByRole('link', { name: /Submit a Red-Team Trace/i }).getAttribute('href')).toContain(
      'github.com/Nothing-up/engine/issues/new',
    );
  });
});

describe('LaunchCaptureBar & Home launch hero', () => {
  it('validates email and submits release alerts to the Postgres API (/api/public/release-alerts)', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify({ ok: true, id: 1, already_subscribed: false, confirm_sent: true }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<LaunchCaptureBar source="test-suite" />);
    const input = screen.getByPlaceholderText('you@domain.org');
    fireEvent.change(input, { target: { value: 'invalid-email' } });
    fireEvent.click(screen.getByRole('button', { name: /Notify me/i }));
    expect(screen.getByText(/Enter a valid email address/i)).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: 'builder@example.org' } });
    fireEvent.click(screen.getByRole('button', { name: /Notify me/i }));

    await waitFor(() => {
      expect(screen.getByText(/confirmation from nothingup\.org/i)).toBeTruthy();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/public/release-alerts',
      expect.objectContaining({
        method: 'POST',
        headers: { 'content-type': 'application/json' },
      }),
    );
  });

  it('surfaces the Ned Kelly 100M hero CTA links above the fold on Home', () => {
    render(<Home />);
    expect(screen.getByRole('link', { name: /Try Ned Kelly Live/i }).getAttribute('href')).toBe('/try');
    expect(screen.getByRole('link', { name: /9–0 Fight Card & Receipts/i }).getAttribute('href')).toBe('/leaderboard');
  });
});
