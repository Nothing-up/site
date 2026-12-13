import { act, fireEvent, render, screen } from '@testing-library/react';
import * as React from 'react';
import { expect, test, vi } from 'vitest';
import { readOptions, Select } from '../../src/components/ui/select';
import { pageAgent } from '../../src/lib/consoleAgent';

test('readOptions walks options, groups, fragments and arrays like a native select', () => {
  const extra = [3, 4].map((n) => <option key={n} value={n}>{`page ${n}`}</option>);
  const entries = readOptions(
    <>
      <option value="">all</option>
      <option>50</option>
      <option value="x" disabled>
        x {'·'} y
      </option>
      <option value="gone" hidden>gone</option>
      <optgroup label="more">
        {extra}
        {null}
      </optgroup>
    </>,
  );
  expect(entries).toEqual([
    { value: '', label: 'all' },
    { value: '50', label: '50' },
    { value: 'x', label: 'x · y', disabled: true },
    { type: 'group', label: 'more', items: [{ value: '3', label: 'page 3' }, { value: '4', label: 'page 4' }] },
  ]);
});

function Picker({ onPick }: { onPick: (v: string) => void }) {
  const [n, setN] = React.useState(2);
  return (
    <>
      <label htmlFor="chapter">chapter</label>
      <Select id="chapter" className="mine" value={n} onChange={(e) => { setN(Number(e.target.value)); onPick(e.currentTarget.value); }}>
        {[1, 2, 3].map((c) => <option key={c} value={c}>{`Chapter ${c}`}</option>)}
      </Select>
    </>
  );
}

test('the trigger keeps the id, the label and the chosen option, and a pick reports e.target.value', async () => {
  const onPick = vi.fn();
  render(<Picker onPick={onPick} />);
  const trigger = screen.getByLabelText('chapter');
  expect(trigger.getAttribute('data-slot')).toBe('select-trigger');
  expect(trigger.id).toBe('chapter');
  expect(trigger.className).toContain('uiselect');
  expect(trigger.className).toContain('mine');
  expect(trigger.textContent).toContain('Chapter 2');

  await act(async () => { fireEvent.click(trigger); });
  const option = await screen.findByRole('option', { name: 'Chapter 3' });
  await act(async () => { fireEvent.click(option); });
  expect(onPick).toHaveBeenCalledWith('3');
  expect(screen.getByLabelText('chapter').textContent).toContain('Chapter 3');
});

test("the console's model sees the select by its label and can set it", async () => {
  const onPick = vi.fn();
  render(<Picker onPick={onPick} />);
  const agent = pageAgent()!;
  const labels = agent.snapshot().filter((c) => !c.offPage).map((c) => c.label);
  expect(labels).toContain('chapter');
  const result = await agent.act({ steps: [{ ref: 'chapter', action: 'setValue', args: ['Chapter 1'] }] });
  expect(result.ok, JSON.stringify(result.error)).toBe(true);
  expect(onPick).toHaveBeenCalledWith('1');
});
