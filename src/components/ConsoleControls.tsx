// The chat console's settings controls on ui-sdk (2 December): a switch, a checkbox, a select and a slider in the
// console's own look. Being ui-sdk parts, each is named and visible to an agent through the console's bridge
// (lib/consoleAgent.ts), which reads them and sets them through their change callbacks, like a person would.
import type { ReactNode } from 'react';
import { Switch, SwitchThumb } from '@ui-sdk/react/switch';
import { Checkbox, CheckboxIndicator } from '@ui-sdk/react/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectList,
  SelectScrollDownArrow,
  SelectScrollUpArrow,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/react/select';
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack } from '@ui-sdk/react/slider';

/** The console's on/off switch: the track and thumb of the old consoleswitch, and its word beside it. */
export function ConsoleSwitch({ label, checked, onChange, disabled, inert, word, title, confirm }: {
  label: string;
  checked: boolean;
  onChange: (on: boolean) => void;
  disabled?: boolean;
  /** dimmed, as for a model that has no such mode */
  inert?: boolean;
  /** the word beside it; "on" and "off" by default */
  word?: string;
  title?: string;
  /** an agent must ask a person before it flips this (data-agent-confirm) */
  confirm?: string;
}) {
  return (
    <label className={`consoleswitch${checked ? ' on' : ''}${inert ? ' inert' : ''}`} title={title}>
      <Switch className="consoleswitchtrack" aria-label={label} checked={checked} disabled={disabled}
        onCheckedChange={(v) => onChange(v)} data-agent-confirm={confirm}>
        <SwitchThumb className="consoleswitchthumb" />
      </Switch>
      <span className="consoleswitchlabel">{word ?? (checked ? 'on' : 'off')}</span>
    </label>
  );
}

export function ConsoleCheckbox({ label, checked, onChange, children, title, confirm }: {
  label: string;
  checked: boolean;
  onChange: (on: boolean) => void;
  children?: ReactNode;
  title?: string;
  confirm?: string;
}) {
  return (
    <label className="consolesetline consolecheck" title={title}>
      <Checkbox className="consolecheckbox" aria-label={label} checked={checked} onCheckedChange={(v) => onChange(v === true)}
        data-agent-confirm={confirm}>
        <CheckboxIndicator className="consolecheckmark">✓</CheckboxIndicator>
      </Checkbox>
      {children}
    </label>
  );
}

export type Choice = { value: string; label: string; disabled?: boolean };

/** A list of choices in a popup, for the console's settings: its trigger looks like the old native select. */
export function ConsoleSelect({ label, value, choices, onChange, disabled, title }: {
  label: string;
  value: string;
  choices: Choice[];
  onChange: (value: string) => void;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <Select<string>
      items={choices}
      value={value}
      onValueChange={(v) => { if (v != null) onChange(v); }}
      disabled={disabled}
      presentation="auto"
    >
      <SelectTrigger className="consoleselect" aria-label={label} title={title}>
        <SelectValue />
        <span className="consoleselectcaret" aria-hidden="true">▾</span>
      </SelectTrigger>
      <SelectContent className="consoleselectlist">
        <SelectScrollUpArrow className="consoleselectarrow" aria-hidden="true">▴</SelectScrollUpArrow>
        <SelectList className="consoleselectscroll">
          {choices.map((c) => (
            <SelectItem key={c.value} value={c.value} disabled={c.disabled} className="consoleselectitem">{c.label}</SelectItem>
          ))}
        </SelectList>
        <SelectScrollDownArrow className="consoleselectarrow" aria-hidden="true">▾</SelectScrollDownArrow>
      </SelectContent>
    </Select>
  );
}

export function ConsoleSlider({ label, value, min, max, step, onChange }: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <Slider className="consoleslider" aria-label={label} value={value} min={min} max={max} step={step} thumbAlignment="edge"
      onValueChange={(v) => onChange(Array.isArray(v) ? v[0] : v)}>
      <SliderControl className="consoleslidercontrol">
        <SliderTrack className="consoleslidertrack">
          <SliderIndicator className="consolesliderfill" />
          <SliderThumb className="consoleslidethumb" aria-label={label} />
        </SliderTrack>
      </SliderControl>
    </Slider>
  );
}
