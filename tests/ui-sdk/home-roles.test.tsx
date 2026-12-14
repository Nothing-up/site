// Interactive tests for the homepage three-role selector (13 December):
// default role, click switching, 1/2/3 keyboard shortcuts (yielding to inputs), arrow keys, and ?role= deep links.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import Home from '@/components/Home';
import { HOME_ROLE_STORAGE_KEY } from '@/lib/homeRoles';

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
});

afterEach(() => {
  cleanup();
});

test('opens on Public & Press and switches cards on click', () => {
  render(<Home />);

  expect(screen.getByRole('tab', { name: /Public & Press/i }).getAttribute('aria-selected')).toBe('true');
  expect(screen.getByRole('heading', { name: 'The Charter' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'New Here' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'The Press Pack' })).toBeTruthy();

  fireEvent.click(screen.getByRole('tab', { name: /Startups & Builders/i }));

  expect(screen.getByRole('tab', { name: /Startups & Builders/i }).getAttribute('aria-selected')).toBe('true');
  expect(screen.getByRole('heading', { name: 'The Factory' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'The Library' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Cohort 1 & Universities' })).toBeTruthy();
  expect(window.location.search).toBe('?role=startups');
  expect(window.localStorage.getItem(HOME_ROLE_STORAGE_KEY)).toBe('startups');
});

test('1 / 2 / 3 shortcuts switch roles outside inputs and yield inside inputs', () => {
  render(
    <>
      <Home />
      <input aria-label="console-field" />
    </>,
  );

  // Inside an input, pressing 3 must not hijack typing.
  act(() => { fireEvent.keyDown(screen.getByLabelText('console-field'), { key: '3' }); });
  expect(screen.getByRole('tab', { name: /Public & Press/i }).getAttribute('aria-selected')).toBe('true');

  // Outside an input, pressing 3 switches to Data Centres & GPUs.
  act(() => { fireEvent.keyDown(document.body, { key: '3' }); });
  expect(screen.getByRole('tab', { name: /Data Centres & GPUs/i }).getAttribute('aria-selected')).toBe('true');
  expect(screen.getByRole('heading', { name: 'Compute Partners' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'The Compute Market' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Compute Partner Portal' })).toBeTruthy();
  expect(screen.getByTestId('compute-integration-bar')).toBeTruthy();
  expect(screen.getByText(/Slurm Mode B · Outbound Bridge/i)).toBeTruthy();
  expect(screen.getByText(/Slurm Mode A · Coordinator Push/i)).toBeTruthy();
  expect(screen.getByText(/Static SSH GPU Pool/i)).toBeTruthy();
});

test('supports arrow-key tab navigation and ?role= deep link precedence', () => {
  window.localStorage.setItem(HOME_ROLE_STORAGE_KEY, 'startups');
  window.history.replaceState(null, '', '/?role=compute');

  render(<Home />);
  const computeTab = screen.getByRole('tab', { name: /Data Centres & GPUs/i });
  expect(computeTab.getAttribute('aria-selected')).toBe('true');
  expect(screen.getByTestId('compute-integration-bar')).toBeTruthy();

  // ArrowRight wraps around from compute (index 2) to public (index 0) and hides the DC integration bar.
  fireEvent.keyDown(computeTab, { key: 'ArrowRight' });
  expect(screen.getByRole('tab', { name: /Public & Press/i }).getAttribute('aria-selected')).toBe('true');
  expect(screen.queryByTestId('compute-integration-bar')).toBeNull();
});
