// The console's settings, as an agent sees them through the page's bridge (lib/consoleAgent.ts): every control has a
// name, an agent can change them by those names through their own change callbacks, and a control marked for a person
// (data-agent-confirm) waits for one.
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { createHistory } from '@ui-sdk/react/history';
import { expect, test } from 'vitest';
import { ConsoleCheckbox, ConsoleSelect, ConsoleSlider, ConsoleSwitch } from '../../src/components/ConsoleControls';

let approve = false;
const agent = createAgent({ allow: (step) => !step.confirm || approve });

function Settings() {
  const [debug, setDebug] = useState(false);
  const [budget, setBudget] = useState('0.1');
  const [temp, setTemp] = useState(0.7);
  const [trust, setTrust] = useState(false);
  return (
    <div>
      <ConsoleSwitch label="debug" checked={debug} onChange={setDebug} />
      <ConsoleSelect
        label="token budget"
        value={budget}
        onChange={setBudget}
        choices={[0.1, 0.25, 0.5, 0.75].map((p) => ({ value: String(p), label: `${Math.round(p * 100)}% of the window` }))}
      />
      <ConsoleSlider label="temperature" min={0} max={2} step={0.05} value={temp} onChange={setTemp} />
      <ConsoleCheckbox label="auto-approve acting tools" checked={trust} onChange={setTrust}
        confirm="Lets the model run acting tools without asking you first" />
      <output aria-label="state">{JSON.stringify({ debug, budget, temp, trust })}</output>
    </div>
  );
}

const state = () => JSON.parse(screen.getByRole('status', { name: 'state' }).textContent || '{}');

test('an agent can find and change every console setting', async () => {
  render(<Settings />);
  const components = agent.snapshot().filter((c) => !c.offPage && c.component !== 'more');
  for (const c of components) expect(c.label, `${c.component} ${c.ref} has no name`).toBeTruthy();
  const labels = components.map((c) => c.label);
  for (const l of ['debug', 'token budget', 'temperature', 'auto-approve acting tools']) {
    expect(labels, `${l} is missing from the snapshot`).toContain(l);
  }

  const result = await agent.act({
    steps: [
      { ref: 'debug', action: 'setChecked', args: [true] },
      { ref: 'token budget', action: 'setValue', args: ['25% of the window'] },
      { ref: 'temperature', action: 'setValue', args: [0.2] },
    ],
  });
  expect(result.ok, JSON.stringify(result.error)).toBe(true);
  expect(state()).toMatchObject({ debug: true, budget: '0.25', temp: 0.2 });
});

test('auto-approving acting tools waits for a person', async () => {
  render(<Settings />);
  const trustOn = { steps: [{ ref: 'auto-approve acting tools', action: 'setChecked', args: [true] }] };
  approve = false;
  expect((await agent.act(trustOn)).ok).toBe(false);
  expect(state().trust).toBe(false);
  approve = true;
  expect((await agent.act(trustOn)).ok).toBe(true);
  expect(state().trust).toBe(true);
});

test('history.undoSource("agent") reverts agent-driven console setting changes cleanly', async () => {
  render(<Settings />);
  const history = createHistory(agent);
  try {
    expect(state()).toMatchObject({ debug: false, budget: '0.1', temp: 0.7 });
    const result = await agent.act({
      steps: [
        { ref: 'debug', action: 'setChecked', args: [true] },
        { ref: 'temperature', action: 'setValue', args: [0.2] },
      ],
    });
    expect(result.ok, JSON.stringify(result.error)).toBe(true);
    expect(state()).toMatchObject({ debug: true, temp: 0.2 });

    const unapplied = await history.undoSource('agent');
    expect(unapplied).toEqual([]);
    expect(state()).toMatchObject({ debug: false, temp: 0.7 });
  } finally {
    history.destroy();
  }
});
