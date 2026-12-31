import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import PressVerifyKit from '@/components/islands/PressVerifyKit';

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', window.location.pathname);
});

describe('PressVerifyKit interactive verification island', () => {
  it('renders all 4 ARIA tabs and switches pricing models, overhead presets, and LittleLamb basis', () => {
    render(<PressVerifyKit mode="full" />);

    expect(screen.getByRole('tab', { name: /1 · Rival Spot-GPU Calculator/i }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tab', { name: /2 · Ned Kelly Vast\.ai Ledger/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /3 · Primary Source Ledger/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /4 · 60-Second Fact-Check Kit/i })).toBeTruthy();

    // Default: measured_333m_5090, $0.50/hr, 300M LittleLamb -> US$163.2k Top 5 floor
    expect(screen.getAllByText('US$163.2k').length).toBeGreaterThanOrEqual(1);

    // Toggle LittleLamb 600M Qwen3 base -> US$223.8k Top 5 floor
    fireEvent.click(screen.getByRole('button', { name: '600M Qwen3 base' }));
    expect(screen.getAllByText('US$223.8k').length).toBeGreaterThanOrEqual(1);

    // Toggle AUD currency -> AU$ prefix with 1.54 indicative FX (223,818 * 1.54 = ~AU$344.7k)
    fireEvent.click(screen.getByRole('button', { name: 'AUD' }));
    expect(screen.getAllByText('AU$344.7k').length).toBeGreaterThanOrEqual(1);

    // Switch FX live to 2.00 -> ~AU$447.6k
    const fxInput = screen.getByLabelText('AUD per USD exchange rate');
    fireEvent.change(fxInput, { target: { value: '2.00' } });
    expect(screen.getAllByText('AU$447.6k').length).toBeGreaterThanOrEqual(1);

    // Switch pricing model to H100 SXM Cloud
    fireEvent.click(screen.getByRole('button', { name: 'H100 SXM Cloud' }));
    expect(screen.getAllByText('H100 SXM Cloud').length).toBeGreaterThanOrEqual(1);
  });

  it('reconciles Ned Kelly Vast.ai ledger totals and supports custom Olmicro token input', () => {
    render(<PressVerifyKit mode="full" />);

    // Custom Olmicro input updates row from N/A to computed cost (275.5M * 2T @ 331.4M 5090 MFU, $0.50/hr)
    const olmicroInput = screen.getByLabelText(/Custom pretraining trillions of tokens for AllenAI Olmicro-275M/i);
    fireEvent.change(olmicroInput, { target: { value: '2' } });
    expect(screen.getByText('US$3.09k')).toBeTruthy();

    // Switch to Tab 2: Vast.ai Ledger
    fireEvent.click(screen.getByRole('tab', { name: /2 · Ned Kelly Vast\.ai Ledger/i }));
    expect(screen.getAllByText('US$131.68').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('US$229.84').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Measured Receipt').length).toBeGreaterThanOrEqual(3);
    expect(screen.getAllByText('Reconciled Aggregate').length).toBeGreaterThanOrEqual(2);
  });

  it('filters primary source ledger and renders all 6 timed fact-check steps', () => {
    render(<PressVerifyKit mode="full" />);

    // Switch to Tab 3: Source Ledger
    fireEvent.click(screen.getByRole('tab', { name: /3 · Primary Source Ledger/i }));
    expect(screen.getByText(/BFCL v4 \(Overall 11\.1%, Multi-Turn 0\.0%, n=440 across 12 splits\)/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '5 Queensberry Benchmarks' }));
    expect(screen.getByText('5 verified primary links')).toBeTruthy();
    expect(screen.getByText(/sha256:3e42bdb78289/i)).toBeTruthy();

    // Switch to Tab 4: 60-Second Fact-Check Kit
    fireEvent.click(screen.getByRole('tab', { name: /4 · 60-Second Fact-Check Kit/i }));
    expect(screen.getByText(/#1 · 0:00–0:10/)).toBeTruthy();
    expect(screen.getByText(/#6 · 0:50–1:00/)).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Copy' })).toHaveLength(6);
  });

  it('renders cost-compact mode cleanly with link to /press/verify', () => {
    render(<PressVerifyKit mode="cost-compact" />);
    const link = screen.getByRole('link', { name: /Open Full Verifier/i });
    expect(link.getAttribute('href')).toBe('/press/verify');
    expect(screen.getAllByText('US$131.68').length).toBeGreaterThanOrEqual(2);
  });
});
