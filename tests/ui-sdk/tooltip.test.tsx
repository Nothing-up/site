import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Tip } from '../../src/components/ui/tooltip';
import { pageAgent } from '../../src/lib/consoleAgent';

test('a Tip renders no element of its own: the control keeps its place and gains a described-by tooltip', () => {
  const { container } = render(
    <div className="row">
      <Tip label="deal the hand step by step"><button type="button" className="b">▶ play</button></Tip>
      <Tip label=""><button type="button">bare</button></Tip>
    </div>,
  );
  const row = container.firstElementChild!;
  const play = screen.getByRole('button', { name: '▶ play' });
  expect(play.parentElement).toBe(row);
  expect(play.className).toBe('b');
  const tip = document.getElementById(play.getAttribute('aria-describedby')!)!;
  expect(tip.getAttribute('role')).toBe('tooltip');
  expect(tip.textContent).toBe('deal the hand step by step');
  expect(tip.hidden).toBe(true);
  // an empty label is the control alone
  expect(screen.getByRole('button', { name: 'bare' }).hasAttribute('aria-describedby')).toBe(false);
});

test("a button with a Tip is one the console's model can press", () => {
  render(<Tip label="pin this chat"><button type="button">Pin</button></Tip>);
  const found = pageAgent()!.snapshot().filter((c) => !c.offPage);
  expect(found.find((c) => c.label === 'Pin')?.actions).toContain('press');
});
