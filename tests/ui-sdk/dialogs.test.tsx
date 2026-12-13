import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { QueueDialog } from '../../src/components/islands/QueueDialog';

test("a queue card's window is a named modal dialog; arrows step the queue and Escape closes it", async () => {
  const onClose = vi.fn(), onPrev = vi.fn(), onNext = vi.fn();
  render(
    <QueueDialog onClose={onClose} nav={{ pos: 2, total: 3, onPrev, onNext }} labelledBy="qvtitle">
      <div className="qvwrap">
        <h2 id="qvtitle">v24 base</h2>
        <input aria-label="note" />
        <button type="button">Copy</button>
      </div>
    </QueueDialog>,
  );
  const dialog = screen.getByRole('dialog', { name: 'v24 base' });
  expect(dialog.className).toContain('qv-dialog');

  fireEvent.keyDown(screen.getByRole('button', { name: 'Copy' }), { key: 'ArrowRight' });
  expect(onNext).toHaveBeenCalledOnce();
  fireEvent.keyDown(screen.getByRole('button', { name: 'Copy' }), { key: 'ArrowLeft' });
  expect(onPrev).toHaveBeenCalledOnce();
  // a field keeps its arrow keys
  fireEvent.keyDown(screen.getByRole('textbox', { name: 'note' }), { key: 'ArrowRight' });
  expect(onNext).toHaveBeenCalledOnce();

  await act(async () => { fireEvent.keyDown(dialog, { key: 'Escape' }); });
  expect(onClose).toHaveBeenCalled();
});
