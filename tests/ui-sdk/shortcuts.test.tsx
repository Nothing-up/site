// The window keydown listeners became ui-sdk's useShortcut (10 December). One shortcut runs a press, the newest that
// can, so a nested Escape (the reader's contents over its full page) folds the inner thing first; plain keys stay with
// a field unless the shortcut allows it.
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, expect, test } from 'vitest';
import { useShortcut } from '@ui-sdk/react/shortcuts';

afterEach(cleanup);

function Pane() {
  const [full, setFull] = useState(true);
  const [toc, setToc] = useState(false);
  useShortcut(full ? 'escape' : null, () => setFull(false), { allowInInput: true });
  useShortcut(toc ? 'escape' : null, () => setToc(false), { allowInInput: true });
  return (
    <div>
      <output data-testid="state">{`${full ? 'full' : 'shut'} ${toc ? 'toc' : 'notoc'}`}</output>
      <button type="button" onClick={() => setToc(true)}>Contents</button>
      <input aria-label="field" />
    </div>
  );
}

test('the newer Escape folds the contents; the next one puts the page away', () => {
  const v = render(<Pane />);
  fireEvent.click(v.getByText('Contents'));
  expect(v.getByTestId('state').textContent).toBe('full toc');
  act(() => { fireEvent.keyDown(document.body, { key: 'Escape' }); });
  expect(v.getByTestId('state').textContent).toBe('full notoc');
  act(() => { fireEvent.keyDown(document.body, { key: 'Escape' }); });
  expect(v.getByTestId('state').textContent).toBe('shut notoc');
});

function Queue() {
  const [hits, setHits] = useState(0);
  useShortcut('/', () => setHits((n) => n + 1));
  return <><output data-testid="hits">{hits}</output><input aria-label="search" /></>;
}

test('a plain key is left to a field, and runs anywhere else', () => {
  const v = render(<Queue />);
  act(() => { fireEvent.keyDown(v.getByLabelText('search'), { key: '/' }); });
  expect(v.getByTestId('hits').textContent).toBe('0');
  act(() => { fireEvent.keyDown(document.body, { key: '/' }); });
  expect(v.getByTestId('hits').textContent).toBe('1');
});
