// The page scrolls in `.pagebody`, not the document, so the keyboard has to be handed that pane (lib/pageKeys.ts).
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { installPageKeys } from '@/lib/pageKeys';
import { scrollMotion } from '@/lib/pageScroll';
import AustraliaMarket from '@/components/islands/AustraliaMarket';

const pane = (): HTMLElement => document.querySelector<HTMLElement>('.pagebody')!;

beforeAll(() => { installPageKeys(); installPageKeys(); });
beforeEach(() => {
  document.body.innerHTML = `
    <a class="skiplink" href="#main-content">Skip to main content</a>
    <header><a href="/library" id="nav">Library</a></header>
    <div class="pagebody"><main id="main-content"><input id="field" /></main></div>`;
  pane().scrollBy = vi.fn() as unknown as typeof Element.prototype.scrollBy;
});
afterEach(() => { cleanup(); document.body.innerHTML = ''; document.body.className = ''; vi.unstubAllGlobals(); });

it('hands a fresh page’s scroll keys to the pane, and takes the tab stop away again', () => {
  fireEvent.keyDown(document.body, { key: 'PageDown' });
  expect(document.activeElement).toBe(pane());
  (document.activeElement as HTMLElement).blur();
  expect(pane().hasAttribute('tabindex')).toBe(false);
});

it('leaves other keys, used keys, typing and a locked page alone', () => {
  fireEvent.keyDown(document.body, { key: 'a' });
  expect(document.activeElement).toBe(document.body);
  const use = (e: Event): void => e.preventDefault();
  document.addEventListener('keydown', use);
  fireEvent.keyDown(document.body, { key: ' ' });
  document.removeEventListener('keydown', use);
  expect(document.activeElement).toBe(document.body);
  document.body.classList.add('scroll-locked');
  fireEvent.keyDown(document.body, { key: ' ' });
  expect(document.activeElement).toBe(document.body);
  document.body.classList.remove('scroll-locked');
  const field = document.getElementById('field')!;
  field.focus();
  fireEvent.keyDown(field, { key: 'Home' });
  expect(document.activeElement).toBe(field);
});

it('turns the page from a header link without losing the link', () => {
  const nav = document.getElementById('nav')!;
  nav.focus();
  fireEvent.keyDown(nav, { key: 'PageDown' });
  expect(pane().scrollBy).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(nav);
});

it('moves focus with the skip link', () => {
  fireEvent.click(document.querySelector('.skiplink')!);
  expect(document.activeElement).toBe(document.getElementById('main-content'));
});

it('scrolls at once for a person who asks for less motion', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  expect(scrollMotion()).toBe('instant');
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  expect(scrollMotion()).toBe('smooth');
});

it('opens a campus from a real button that says whether it is open, once per click', () => {
  render(<AustraliaMarket onOpenAuModels={() => {}} />);
  const row = document.querySelector<HTMLElement>('.mk-row')!;
  const button = row.querySelector('button')!;
  const was = button.getAttribute('aria-expanded');
  fireEvent.click(button);
  expect(button.getAttribute('aria-expanded')).not.toBe(was);
  expect(row.hasAttribute('aria-expanded')).toBe(false);
  expect(screen.getByRole('group', { name: 'Filter by state' }).querySelectorAll('[aria-pressed="true"]')).toHaveLength(1);
});
