import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import LaunchCaptureBar from '@/components/LaunchCaptureBar';
import Home from '@/components/Home';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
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

  it('surfaces the Ned Kelly hero CTA links above the fold and opens the Full-Theatre Chat Terminal', () => {
    const received: CustomEventInit[] = [];
    const onChat = (e: Event) => {
      received.push({ detail: (e as CustomEvent).detail });
    };
    window.addEventListener('thorp:chat', onChat);
    try {
      render(<Home />);
      const tryLink = screen.getByRole('link', { name: /Try Ned Kelly in Your Browser/i });
      expect(tryLink.getAttribute('href')).toBe('/try');
      expect(screen.getByRole('link', { name: /Open the Factory/i }).getAttribute('href')).toBe('/factory');
      expect(screen.getByRole('link', { name: /See the 9–0 Receipts/i }).getAttribute('href')).toBe('/models/ned-kelly/leaderboard');

      fireEvent.click(tryLink);
      expect(received).toHaveLength(1);
      expect(received[0].detail).toEqual({ theatre: true });
    } finally {
      window.removeEventListener('thorp:chat', onChat);
    }
  });
});
