import type { Dispatch, SetStateAction } from 'react';
import { Button } from '@ui-sdk/react/button';
import { TabNav } from '../TabNav';
import { Tip } from '@/components/ui/tooltip';
import { ConsoleCheckbox, ConsoleSelect, ConsoleSlider, ConsoleSwitch, type Choice } from '../ConsoleControls';
import { PUBLIC_EDITION, connKey, type Connection, type ModelInfo, type Probe } from '@/lib/providers';
import {
  KNOBS,
  convoKeyOf,
  isEdithCowan,
  isGemma,
  type Meta,
  type Model,
  type Panes,
  type Sampling,
  type TemplatePrompt,
} from '@/lib/chatConsoleModel';
import { PromptView } from './ChatTurns';
import { McpServersRow } from './McpServersRow';

export interface ChatSettingsDrawerProps {
  shown: Panes;
  panes: Panes;
  closeAll: () => void;
  setView: 'settings' | 'prompt';
  showSetView: (v: 'settings' | 'prompt') => void;
  conn: Connection | null | undefined;
  chosen: Model | null;
  models: Model[] | null;
  instruct: Model[];
  localModels: { probe: Probe; model: ModelInfo }[];
  probingInkling: boolean;
  pickModelChoice: (v: string) => Promise<void>;
  localKey: (provider: string, model: string) => string;
  isFiveToolsModel: (m: Model) => boolean;
  health: { ok: boolean } | null;
  step: string;
  setStep: (v: string) => void;
  thinking: { why?: string } | null | undefined;
  thinkingToggle: boolean;
  thinkingAuto: boolean;
  think: boolean;
  setThink: (v: boolean) => void;
  thinkOn: boolean;
  reasoningEffort: 'low' | 'medium' | 'high';
  setReasoningEffort: (v: 'low' | 'medium' | 'high') => void;
  thinkCap: number;
  setThinkCap: (v: number) => void;
  thinkCapNow: number;
  tokens: number;
  browserTokens: number;
  contextWindow: number | null;
  budgetShare: number;
  setBudgetShare: (v: number) => void;
  toolsInfo: { why?: string } | null | undefined;
  toolsOk: boolean;
  useTools: boolean;
  setUseTools: (v: boolean) => void;
  trustActing: boolean;
  setTrustActing: (v: boolean) => void;
  sampling: Sampling;
  setSample: (k: keyof Sampling, v: number) => void;
  resetSampling: () => void;
  answerFs: number;
  setAnswerFs: Dispatch<SetStateAction<number>>;
  debug: boolean;
  setDebug: (v: boolean) => void;
  promptRaw: boolean;
  setPromptRaw: Dispatch<SetStateAction<boolean>>;
  tpl: TemplatePrompt | null;
  last: Meta | undefined;
  promptable: boolean;
  system: string;
  setSystem: (v: string) => void;
  useStandard: () => void;
  systemSource: 'preset' | 'cleared' | 'yours';
  preset: { why: string } | null | undefined;
}

export function ChatSettingsDrawer({
  shown,
  panes,
  closeAll,
  setView,
  showSetView,
  conn,
  chosen,
  models,
  instruct,
  localModels,
  probingInkling,
  pickModelChoice,
  localKey,
  isFiveToolsModel,
  health,
  step,
  setStep,
  thinking,
  thinkingToggle,
  thinkingAuto,
  think,
  setThink,
  thinkOn,
  reasoningEffort,
  setReasoningEffort,
  thinkCap,
  setThinkCap,
  thinkCapNow,
  tokens,
  browserTokens,
  contextWindow,
  budgetShare,
  setBudgetShare,
  toolsInfo,
  toolsOk,
  useTools,
  setUseTools,
  trustActing,
  setTrustActing,
  sampling,
  setSample,
  resetSampling,
  answerFs,
  setAnswerFs,
  debug,
  setDebug,
  promptRaw,
  setPromptRaw,
  tpl,
  last,
  promptable,
  system,
  setSystem,
  useStandard,
  systemSource,
  preset,
}: ChatSettingsDrawerProps) {
  return (
    <section id="consoleset" className={`consolecol consoleset${shown.set ? ' on' : ''}`} aria-label="settings" inert={!panes.set}>
      <div className="consolecolhead">
        <b>Settings</b>
        {!panes.chat ? (
          <Tip label="minimise console (Esc)"><button type="button" className="consolbtn consolemin" onClick={closeAll} aria-label="minimise console">▾</button></Tip>
        ) : null}
      </div>
      <TabNav
        level="sub"
        ariaLabel="settings views"
        items={[
          { key: 'settings', label: 'settings', title: 'the model, thinking, tools, budget and the sampler', active: setView === 'settings', onClick: () => showSetView('settings') },
          { key: 'prompt', label: 'prompt', title: 'the instruction the model is given: what its own template writes, and ours to insert', active: setView === 'prompt', onClick: () => showSetView('prompt') },
        ]}
      />
      <div className="consolesetlist">
        {setView === 'settings' ? (<>
        <div className="consolesetrow">
          <span className="consolesetname">model</span>
          <ConsoleSelect
            label="model"
            value={
              conn && conn.wire !== 'thorp'
                ? conn.where === 'cloud'
                  ? connKey(conn)
                  : conn.where === 'local' && !/inkling/i.test(conn.model || '')
                    ? localKey(conn.provider, conn.model)
                    : 'inkling-2'
                : chosen && isGemma(chosen)
                  ? 'gemma-4-12b'
                  : chosen && isEdithCowan(chosen)
                    ? 'edith-cowan-70m'
                    : chosen && !(chosen.kind === 'thorp' && !isEdithCowan(chosen))
                      ? `server:${convoKeyOf(chosen)}`
                      : 'ned-kelly-7m'
            }
            disabled={probingInkling}
            onChange={(v) => void pickModelChoice(v)}
            choices={((): Choice[] => {
              const ned = (models || []).find((m) => m.kind === 'thorp' && !isEdithCowan(m));
              const edith = instruct.find(isEdithCowan);
              const out: Choice[] = [{ value: 'ned-kelly-7m', label: `Ned Kelly 7m${ned?.run?.run ? ` (${ned.run.run})` : ''}` }];
              if (edith) out.push({ value: 'edith-cowan-70m', label: `Edith Cowan 70m${edith.run?.run ? ` (${edith.run.run}, ${edith.run.step})` : ''}` });
              for (const m of instruct.filter((m) => !isGemma(m) && !isEdithCowan(m) && !(m.kind === 'thorp' && isFiveToolsModel(m)))) {
                out.push({ value: `server:${convoKeyOf(m)}`, label: m.name });
              }
              // our own 100M flagship first when its server answers (serve_flagship.py), on either edition
              for (const l of localModels.filter((l) => l.probe.server.id === 'nothingup')) {
                out.unshift({ value: localKey(l.probe.server.id, l.model.id), label: `${l.model.label || l.model.id} (local)` });
              }
              if (!PUBLIC_EDITION) {
                out.push({ value: 'inkling-2', label: probingInkling ? 'Inkling 2 Mini · checking local…' : 'Inkling 2 Mini (local)' });
                for (const l of localModels.filter((l) => !/inkling/i.test(l.model.id) && l.probe.server.id !== 'nothingup')) {
                  out.push({ value: localKey(l.probe.server.id, l.model.id), label: `${l.model.label || l.model.id} (${l.probe.label || l.probe.server.label}, local)` });
                }
              }
              if (conn && conn.where === 'local' && !/inkling/i.test(conn.model || '') && !localModels.some((l) => localKey(l.probe.server.id, l.model.id) === localKey(conn.provider, conn.model))) {
                out.push({ value: localKey(conn.provider, conn.model), label: `${conn.modelLabel || conn.model} (local)` });
              }
              if (conn && conn.where === 'cloud') out.push({ value: connKey(conn), label: `${conn.modelLabel || conn.model} (${conn.label})` });
              if (!PUBLIC_EDITION) {
                out.push({ value: 'gemma-4-12b', label: `Gemma 4 12B${instruct.some(isGemma) ? '' : ' (not downloaded)'}`, disabled: !instruct.some(isGemma) });
                out.push({ value: '__connect__', label: 'Connect local or cloud model…' });
              }
              return out;
            })()}
          />
          {conn && conn.provider === 'nothingup' && health && !health.ok ? (
            <span className="consolesetwhy">
              the 100M is not running — start it with <code>cd nothingup-engine && uv run python scripts/serve_flagship.py --watch 30</code>
            </span>
          ) : conn && conn.wire !== 'thorp' && health && !health.ok ? (
            <span className="consolesetwhy">
              not running locally yet — start with <code>ollama run inkling-2-mini</code> or <code>llama-server -hf ggml-org/Inkling-2-Mini-GGUF:IQ4_NL --port 8080 --jinja</code>
            </span>
          ) : null}
        </div>
        {chosen?.checkpoints?.length ? (
          <div className="consolesetrow">
            <span className="consolesetname">checkpoint</span>
            <ConsoleSelect
              label="checkpoint"
              value={step}
              onChange={setStep}
              title="every checkpoint this leg kept, with its reading on held-out exchanges: bits per byte (lower is better) and how often it ends its own turn"
              choices={[
                { value: '', label: `${chosen.pinned && !chosen.facts?.at_sea ? 'flagship' : 'latest'} (step ${chosen.run?.step?.replace('step-', '')})` },
                ...[...chosen.checkpoints].reverse().map((c) => ({
                  value: String(c.step),
                  label: `step ${c.step}${c.bpb != null ? ` · ${c.bpb.toFixed(2)} bpb` : ''}${c.stopped != null ? ` · ends turn ${Math.round(c.stopped * 100)}%` : ''}`,
                })),
              ]}
            />
          </div>
        ) : null}
        <div className="consolesetrow">
          <span className="consolesetname">thinking</span>
          <ConsoleSwitch
            label="thinking"
            checked={thinkingToggle ? think : thinkingAuto}
            disabled={!thinkingToggle && !thinkingAuto}
            inert={!thinkingToggle && !thinkingAuto}
            onChange={setThink}
            word={thinkingAuto ? 'auto' : thinkOn ? 'on' : 'off'}
            title={thinking?.why || (thinkingToggle ? 'the model\'s own reasoning mode: off asks it to answer directly' : 'this model has no reasoning mode')}
          />
          {thinkOn ? (
            chosen?.via ? (
              <span className="consolesetline" title="how much reasoning effort to request from the model (sends reasoning_effort)">
                <span className="consolesetwhy">effort</span>
                <ConsoleSelect
                  label="reasoning effort"
                  value={reasoningEffort}
                  onChange={(v) => setReasoningEffort(v as 'low' | 'medium' | 'high')}
                  choices={['low', 'medium', 'high'].map((v) => ({ value: v, label: v }))}
                />
              </span>
            ) : (
              <span className="consolesetline" title={thinkCapNow ? `the reasoning is closed at ${thinkCapNow.toLocaleString()} tokens and the answer written in the rest of the budget (never more than half the budget)` : 'no cap: the reasoning and the answer share the budget as they fall'}>
                <span className="consolesetwhy">capped at</span>
                <ConsoleSelect
                  label="thinking cap"
                  value={String(thinkCap)}
                  onChange={(v) => setThinkCap(Number(v))}
                  choices={[
                    ...[256, 512, 1024, 2048, 4096, 8192].map((n) => ({ value: String(n), label: `${Math.min(n, Math.floor(tokens / 2)).toLocaleString()} tokens` })),
                    { value: '0', label: 'no cap' },
                  ]}
                />
              </span>
            )
          ) : !thinkingToggle && !thinkingAuto ? <span className="consolesetwhy">{thinking?.why || 'this model has no reasoning mode'}</span> : null}
        </div>
        <div className="consolesetrow">
          <span className="consolesetname">tools</span>
          <ConsoleSwitch
            label="tools"
            checked={toolsOk && useTools}
            disabled={!toolsOk}
            inert={!toolsOk}
            onChange={setUseTools}
            title={toolsOk ? (chosen?.kind === 'foreign' ? `Liberty Machine (S1–S5), queue, leaderboard, news, live web search, library lookup, browser DOM read/write/panel, JS sandbox, memory, and local voice drone: ${toolsInfo?.why || ''}` : (toolsInfo?.why || '')) : (toolsInfo?.why || 'tools are for connected models and our ships taught the tool leg')}
          />
          {toolsOk && useTools ? (
            <ConsoleCheckbox
              label="auto-approve acting tools"
              checked={trustActing}
              onChange={setTrustActing}
              title="When off, acting tools like browser.browse and comms.call ask for your approval before running"
              confirm="Lets the model run acting tools (browsing, calls) without asking you first, for this session"
            >
              <span className="consolesetwhy">auto-approve acting tools this session</span>
            </ConsoleCheckbox>
          ) : null}
          {!toolsOk ? <span className="consolesetwhy">{toolsInfo?.why || 'tools are for the foreign ships whose chat template takes them, and our ships taught the tool leg'}</span> : null}
        </div>
        {toolsOk ? <McpServersRow toolsOn={useTools} /> : null}
        <div className="consolesetrow" title="the whole completion's budget: the reasoning and the answer share it">
          <span className="consolesetname">budget</span>
          <ConsoleSelect
            label="token budget"
            value={String(budgetShare)}
            onChange={(v) => setBudgetShare(Number(v))}
            title={contextWindow ? `a share of the ${contextWindow.toLocaleString()}-token window: ${tokens.toLocaleString()} tokens` : 'this model\'s window is not known, so the budget is a fixed 4096 tokens'}
            choices={[0.1, 0.25, 0.5, 0.75].map((p) => ({ value: String(p), label: `${Math.round(p * 100)}% of the window${contextWindow ? ` · ${Math.max(1, Math.round(p * contextWindow)).toLocaleString()} tokens` : ''}` }))}
          />
          {!contextWindow ? <span className="consolesetwhy">the window is not known, so the budget is a fixed 4,096 tokens</span> : null}
          {chosen?.via && browserTokens < tokens ? <span className="consolesetwhy">a model connected from this browser is asked for {browserTokens.toLocaleString()} tokens at most</span> : null}
        </div>
        {chosen?.kind === 'foreign' ? (
          <div className="consolesetrow">
            <span className="consolesetname">sampling</span>
            <div className="consolesampling">
              {KNOBS.map((k) => (
                <div key={k.key} className="consolesample" title={k.why}>
                  <span className="consolesamplename">{k.label}</span>
                  <ConsoleSlider label={k.label} min={k.min} max={k.max} step={k.step} value={sampling[k.key]} onChange={(v) => setSample(k.key, v)} />
                  <span className="consolesampleval">{sampling[k.key].toFixed(2)}</span>
                </div>
              ))}
            </div>
            <span className="consolesetline">
              <Button className="consolbtn" onClick={resetSampling} title="the healthy four: temperature 0.70, top-p 0.90, min-p 0.05, repeat 1.10" aria-label="reset sampling to the defaults">defaults</Button>
              <span className="consolesetwhy">a model that repeats itself wants less temperature or more repeat</span>
            </span>
          </div>
        ) : null}
        <div className="consolesetrow">
          <span className="consolesetname">answer text</span>
          <span className="consolesetline" role="group" aria-label="answer text size">
            <Button className="consolbtn" onClick={() => setAnswerFs((v) => Math.max(13, v - 1))} title="smaller answer text" aria-label="smaller answer text">A−</Button>
            <span className="consolesetwhy">{answerFs}px</span>
            <Button className="consolbtn" onClick={() => setAnswerFs((v) => Math.min(20, v + 1))} title="larger answer text" aria-label="larger answer text">A+</Button>
          </span>
        </div>
        <div className="consolesetrow">
          <span className="consolesetname">debug</span>
          <ConsoleSwitch label="debug" checked={debug} onChange={setDebug} title="show the last request and reply beside the chat" />
        </div>
        </>) : (
          <div className="consoleprompt">
            <div className="consolepromptblock">
              <div className="consoleprompthead consolepromptheadbar">
                <div>the model’s own default <span>what its chat template writes before your first turn</span></div>
                <Tip label="toggle formatted vs raw wire prompt"><button type="button" className="consolbtn" onClick={() => setPromptRaw((v) => !v)}>
                  {promptRaw ? 'formatted' : 'raw'}
                </button></Tip>
              </div>
              {!chosen ? (
                <p className="consolesetwhy">no model chosen yet</p>
              ) : chosen.via ? (
                <p className="consolesetwhy">
                  a model connected from this browser takes our prompt at the provider, as a system turn before the thread.
                </p>
              ) : tpl === null ? (
                <p className="consolesetwhy">reading the template…</p>
              ) : tpl.default ? (
                <>
                  <PromptView text={tpl.default} rawMode={promptRaw} />
                  <div className="consolesetline">
                    {promptable ? (
                      <Tip label="put the model’s own default into our prompt, so it can be edited"><button type="button" className="consolbtn" onClick={() => setSystem(tpl.default || '')}>insert</button></Tip>
                    ) : null}
                    <span className="consolesetwhy">{tpl.why}{promptable ? '; it is what the model reads when our prompt is cleared' : ''}</span>
                  </div>
                </>
              ) : (
                <p className="consolesetwhy">{tpl.why}</p>
              )}
            </div>
            {last?.rendered ? (
              <div className="consolepromptblock">
                <div className="consoleprompthead consolepromptheadbar">
                  <div>last prompt sent <span>{last.prompt_tokens != null ? `${last.prompt_tokens.toLocaleString()} tokens` : 'exact text received on the last turn'}</span></div>
                  <Tip label="toggle formatted vs raw wire prompt"><button type="button" className="consolbtn" onClick={() => setPromptRaw((v) => !v)}>
                    {promptRaw ? 'formatted' : 'raw'}
                  </button></Tip>
                </div>
                <PromptView text={last.rendered} rawMode={promptRaw} />
              </div>
            ) : null}
            <label className="consolepromptbox">
              <span className="consoleprompthead">our prompt {chosen ? <span>for {chosen.name}</span> : null}</span>
              <textarea
                value={system}
                onChange={(e) => setSystem(e.target.value)}
                rows={6}
                disabled={!promptable}
                aria-label="our prompt"
                placeholder={!promptable ? 'this model takes no system turn' : 'empty: the model’s own default above is what it reads'}
              />
              <span className="consolesetwhy">
                {promptable
                  ? 'sent as the system turn, through the model’s own template; the question itself is unchanged. Kept in this browser, one per model.'
                  : 'no system turn is sent to this model.'}
              </span>
            </label>
            {promptable ? (
              <div className="consolesetline">
                <button type="button" className="consolbtn" onClick={useStandard} disabled={systemSource === 'preset'} title="put the house standard back, as it was before you edited it">our standard</button>
                <button type="button" className="consolbtn" onClick={() => setSystem('')} disabled={systemSource === 'cleared'} title="send nothing of ours: the model’s own template decides">clear</button>
                <span className="consolesetwhy">
                  {systemSource === 'preset'
                    ? `our standard, ${system.length.toLocaleString()} characters, until you edit it`
                    : systemSource === 'cleared'
                      ? 'cleared: the model’s own template decides'
                      : `yours: ${system.length.toLocaleString()} characters`}
                </span>
              </div>
            ) : null}
            {promptable && preset ? <p className="consolesetwhy">{preset.why}.</p> : null}
            {promptable && thinkingToggle ? (
              <p className="consolesetwhy">its reasoning is turned off by the thinking switch above, not by this prompt: the template opens the think block itself.</p>
            ) : null}
            <p className="consolesetwhy">the template is read, not a weight: the answer’s “the prompt it received” shows exactly where it sat.</p>
          </div>
        )}
      </div>
    </section>
  );
}
