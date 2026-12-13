// Tests for the Factory OpenShell Inference Studio (/factory/inference):
// verifies mandatory NVIDIA OpenShell policy enforcement, package tier switching, and live CLI/YAML updates.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { InferenceStudio } from '@nothingup/factory-ui';

afterEach(cleanup);

test('enforces NVIDIA OpenShell policy across every inference package and updates manifest live', () => {
  render(<InferenceStudio />);

  const yaml = screen.getByTestId('openshell-policy-yaml');
  const cli = screen.getByTestId('openshell-cli');

  // Default: Dedicated Sovereign Endpoint with OpenShell deny-by-default rules
  expect(yaml.textContent).toContain('openshell.nvidia.com/v1alpha1');
  expect(yaml.textContent).toContain('factory.nothingup.org/runtime: nvidia-openshell');
  expect(yaml.textContent).toContain('injectCredentialsInSandbox: false');
  expect(yaml.textContent).toContain('requireSignedPassport: true');
  expect(cli.textContent).toContain('openshell sandbox create');
  expect(cli.textContent).toContain('--gpu');

  // Switch to Regulated & Air-Gapped Fleet -> microvm isolation & deny_all egress
  fireEvent.click(screen.getByRole('button', { name: /Regulated & Air-Gapped Fleet/i }));
  expect(yaml.textContent).toContain('isolation: microvm');
  expect(yaml.textContent).toContain('mode: deny_all');

  // Switch to Edge & Tool Caller -> allowlist_only egress & container isolation without forced --gpu
  fireEvent.click(screen.getByRole('button', { name: /Edge & Tool Caller/i }));
  expect(yaml.textContent).toContain('isolation: container');
  expect(yaml.textContent).toContain('mode: allowlist_only');
  expect(cli.textContent).not.toContain('--gpu');
});
