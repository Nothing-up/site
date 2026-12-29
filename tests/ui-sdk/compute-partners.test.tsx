import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import ComputePartners from '@/components/islands/ComputePartners';
import { DISCORD_URL } from '@/lib/links';
import { mainTabFor } from '@/lib/nav';

describe('ComputePartners simplified UX', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('leaves top header unlit (Home/places) for /partners/compute now that Countries lives in footer', () => {
    expect(mainTabFor('/partners/compute')).toBe('places');
    expect(mainTabFor('/partner')).toBe('places');
  });

  it('keeps technical Slurm configs collapsed by default and avoids leaking a default facility slug', () => {
    render(<ComputePartners />);
    expect(screen.queryByText(/Overlapping scavenger partition/i)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /View Slurm & SSH configs/i }));
    expect(screen.getByText(/Overlapping scavenger partition/i)).toBeTruthy();
    expect(screen.getByText(/--cluster-id <your-cluster-id>/i)).toBeTruthy();
  });

  it('uses empty defaults for hardware inputs and hides them when Cohort 1 Credit Grant is selected', () => {
    render(<ComputePartners />);
    const gpuSpec = screen.getByLabelText(/GPU Model \/ Cluster Spec/i) as HTMLInputElement;
    const totalGpus = screen.getByLabelText(/Total GPUs/i) as HTMLInputElement;
    expect(gpuSpec.value).toBe('');
    expect(totalGpus.value).toBe('');

    fireEvent.click(screen.getByRole('button', { name: /Sponsor Cohort 1/i }));
    expect(screen.queryByLabelText(/GPU Model \/ Cluster Spec/i)).toBeNull();
    expect(screen.queryByLabelText(/Total GPUs/i)).toBeNull();
  });

  it('submits to /api/marketplace/offer and shows notification confirmation to justin@nothingup.org', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true, id: 77, notified: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(<ComputePartners />);
    fireEvent.click(screen.getByRole('button', { name: /Sponsor Cohort 1/i }));
    fireEvent.change(screen.getByLabelText(/Organisation/i), { target: { value: 'NEXTDC' } });
    fireEvent.change(screen.getByLabelText(/Work Email/i), { target: { value: 'grants@nextdc.com' } });
    fireEvent.click(screen.getByRole('button', { name: /Submit Partnership Proposal/i }));

    await waitFor(() => {
      expect(screen.getByText(/proposal #77 recorded/i)).toBeTruthy();
    });
    expect(screen.getAllByText(/justin@nothingup\.org/i).length).toBeGreaterThan(0);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/marketplace/offer',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('links to Discord, not an email address, when submission fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'API temporarily unavailable' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(<ComputePartners />);
    fireEvent.click(screen.getByRole('button', { name: /Sponsor Cohort 1/i }));
    fireEvent.change(screen.getByLabelText(/Organisation/i), { target: { value: 'Firmus' } });
    fireEvent.change(screen.getByLabelText(/Work Email/i), { target: { value: 'ops@firmus.co' } });
    fireEvent.click(screen.getByRole('button', { name: /Submit Partnership Proposal/i }));

    const alert = await screen.findByRole('alert');
    expect(alert.querySelector(`a[href="${DISCORD_URL}"]`)).toBeTruthy();
    expect(alert.querySelector('a[href^="mailto:"]')).toBeNull();
  });
});
