/**
 * Dedicated Web Worker entrypoint for Ned Kelly 100M in-browser inference.
 *
 * Hosts `loadFlagshipOnce` + `askFlagship` off the main UI thread so Q4 Gated-DeltaNet / WebGPU
 * stepping never blocks scrolling, typing, or streaming paints. Relays `executeTool` and
 * `onApprove` callbacks back to the main thread over structured postMessage RPC.
 */

import {
  initFlagshipFromRaw,
  loadFlagshipOnce,
  type FlagshipBundle,
  type FlagshipLoadProgress,
  type FlagshipRawAssets,
} from './bundle';
import {
  askFlagship,
  type FlagshipAskOptions,
  type FlagshipReply,
  type FlagshipSampling,
  type FlagshipToolDef,
  type FlagshipToolProgress,
  type FlagshipTurn,
} from './chat';

export interface WorkerAskPayload {
  bundleUrl: string;
  fallbackBundleUrls?: string[];
  preferWebGPU?: boolean;
  turns: FlagshipTurn[];
  tokens: number;
  sampling?: Partial<FlagshipSampling>;
  thinking?: boolean | null;
  thinkTokens?: number;
  system?: string;
  tools?: FlagshipToolDef[];
  maxToolRounds?: number;
  maxCallsPerRound?: number;
  stopToolsAfterSuccess?: boolean;
  constrainedTools?: boolean;
  prefixCache?: boolean;
  tiers?: Record<string, string>;
  hasExecutor: boolean;
  hasApprover: boolean;
  run?: string;
  step?: string | null;
}

export type FlagshipWorkerRequest =
  | { type: 'load'; id: string; bundleUrl: string; fallbackBundleUrls?: string[]; preferWebGPU?: boolean }
  | {
      type: 'load_preloaded';
      id: string;
      bundleUrl: string;
      preferWebGPU?: boolean;
      raw: FlagshipRawAssets;
    }
  | { type: 'ask'; id: string; payload: WorkerAskPayload }
  | { type: 'abort'; id: string }
  | {
      type: 'tool_response';
      reqId: string;
      result: { result: Record<string, unknown>; tier?: string } | null;
      error?: string;
    }
  | { type: 'approve_response'; reqId: string; approved: boolean };

export type FlagshipWorkerEvent =
  | { type: 'download'; id: string; loaded: number; total: number }
  | { type: 'init'; id: string; loaded: number; total: number }
  | { type: 'loaded'; id: string; backend: 'webgpu' | 'cpu' }
  | { type: 'prefill'; id: string; done: number; total: number }
  | { type: 'token'; id: string; text: string }
  | { type: 'reasoning'; id: string; text: string }
  | { type: 'tool_start'; id: string; call: FlagshipToolProgress }
  | { type: 'tool_done'; id: string; call: FlagshipToolProgress }
  | {
      type: 'tool_request';
      id: string;
      reqId: string;
      name: string;
      arguments: Record<string, unknown>;
    }
  | {
      type: 'approve_request';
      id: string;
      reqId: string;
      name: string;
      arguments: Record<string, unknown>;
      tier?: string;
    }
  | { type: 'done'; id: string; reply: FlagshipReply }
  | { type: 'error'; id: string; message: string; aborted?: boolean };

interface WorkerScopeLike {
  postMessage(msg: FlagshipWorkerEvent): void;
  addEventListener(type: 'message', listener: (ev: MessageEvent<FlagshipWorkerRequest>) => void): void;
}

const activeControllers = new Map<string, AbortController>();
const pendingToolCalls = new Map<
  string,
  {
    resolve: (val: { result: Record<string, unknown>; tier?: string } | null) => void;
    reject: (err: Error) => void;
  }
>();
const pendingApprovals = new Map<string, (approved: boolean) => void>();
const bundleCache = new Map<string, Promise<FlagshipBundle>>();
const askChains = new Map<string, Promise<void>>();
let rpcSeq = 0;

function bundleKeyOf(bundleUrl: string, preferWebGPU?: boolean): string {
  return `${bundleUrl}::${preferWebGPU === false ? 'cpu' : 'auto'}`;
}

function getBundle(
  bundleUrl: string,
  preferWebGPU?: boolean,
  onProgress?: (progress: FlagshipLoadProgress) => void,
  fallbackBundleUrls?: readonly string[],
): Promise<FlagshipBundle> {
  const key = bundleKeyOf(bundleUrl, preferWebGPU);
  let p = bundleCache.get(key);
  if (!p) {
    p = loadFlagshipOnce(bundleUrl, {
      preferWebGPU: preferWebGPU ?? true,
      onProgress,
      fallbackBases: fallbackBundleUrls,
    });
    p.catch(() => bundleCache.delete(key));
    bundleCache.set(key, p);
  } else if (onProgress) {
    // Also subscribe to an in-flight load if one is still downloading/initializing
    void loadFlagshipOnce(bundleUrl, {
      preferWebGPU: preferWebGPU ?? true,
      onProgress,
      fallbackBases: fallbackBundleUrls,
    });
  }
  return p;
}

export function attachFlagshipWorker(scope: WorkerScopeLike): void {
  const emit = (msg: FlagshipWorkerEvent): void => {
    scope.postMessage(msg);
  };

  scope.addEventListener('message', (ev: MessageEvent<FlagshipWorkerRequest>) => {
    const msg = ev.data;
    if (!msg) return;

    if (msg.type === 'abort') {
      const ctl = activeControllers.get(msg.id);
      if (ctl) ctl.abort();
      return;
    }

    if (msg.type === 'tool_response') {
      const waiter = pendingToolCalls.get(msg.reqId);
      if (!waiter) return;
      pendingToolCalls.delete(msg.reqId);
      if (msg.error) waiter.reject(new Error(msg.error));
      else waiter.resolve(msg.result);
      return;
    }

    if (msg.type === 'approve_response') {
      const waiter = pendingApprovals.get(msg.reqId);
      if (!waiter) return;
      pendingApprovals.delete(msg.reqId);
      waiter(msg.approved);
      return;
    }

    if (msg.type === 'load') {
      getBundle(
        msg.bundleUrl,
        msg.preferWebGPU,
        (p) => {
          emit({ type: p.phase, id: msg.id, loaded: p.loaded, total: p.total });
        },
        msg.fallbackBundleUrls,
      ).then(
        (bundle) => emit({ type: 'loaded', id: msg.id, backend: bundle.backend ?? bundle.runtime?.backend ?? 'cpu' }),
        (err: unknown) => emit({ type: 'error', id: msg.id, message: err instanceof Error ? err.message : String(err) }),
      );
      return;
    }

    if (msg.type === 'load_preloaded') {
      const key = bundleKeyOf(msg.bundleUrl, msg.preferWebGPU);
      const p = initFlagshipFromRaw(msg.bundleUrl, msg.raw, {
        preferWebGPU: msg.preferWebGPU ?? true,
        onProgress: (prog) => {
          emit({ type: prog.phase, id: msg.id, loaded: prog.loaded, total: prog.total });
        },
      });
      p.catch(() => bundleCache.delete(key));
      bundleCache.set(key, p);
      p.then(
        (bundle) => emit({ type: 'loaded', id: msg.id, backend: bundle.backend ?? bundle.runtime?.backend ?? 'cpu' }),
        (err: unknown) => emit({ type: 'error', id: msg.id, message: err instanceof Error ? err.message : String(err) }),
      );
      return;
    }

    if (msg.type === 'ask') {
      const ctl = new AbortController();
      activeControllers.set(msg.id, ctl);
      const { payload } = msg;
      const key = bundleKeyOf(payload.bundleUrl, payload.preferWebGPU);
      const prev = askChains.get(key) ?? Promise.resolve();

      const run = prev
        .catch(() => undefined)
        .then(async () => {
          try {
            if (ctl.signal.aborted) {
              emit({ type: 'error', id: msg.id, message: 'The answer was stopped.', aborted: true });
              return;
            }
            const bundle = await getBundle(
              payload.bundleUrl,
              payload.preferWebGPU,
              (p) => {
                emit({ type: p.phase, id: msg.id, loaded: p.loaded, total: p.total });
              },
              payload.fallbackBundleUrls,
            );
            if (ctl.signal.aborted) {
              emit({ type: 'error', id: msg.id, message: 'The answer was stopped.', aborted: true });
              return;
            }
            const askOpts: FlagshipAskOptions = {
              turns: payload.turns,
              tokens: payload.tokens,
              sampling: payload.sampling,
              thinking: payload.thinking,
              thinkTokens: payload.thinkTokens,
              system: payload.system,
              tools: payload.tools,
              maxToolRounds: payload.maxToolRounds,
              maxCallsPerRound: payload.maxCallsPerRound,
              stopToolsAfterSuccess: payload.stopToolsAfterSuccess,
              constrainedTools: payload.constrainedTools,
              prefixCache: payload.prefixCache,
              tiers: payload.tiers,
              run: payload.run,
              step: payload.step,
              signal: ctl.signal,
              onPrefill: (done, total) => emit({ type: 'prefill', id: msg.id, done, total }),
              onToken: (text) => emit({ type: 'token', id: msg.id, text }),
              onReasoning: (text) => emit({ type: 'reasoning', id: msg.id, text }),
              onToolStart: (call) => emit({ type: 'tool_start', id: msg.id, call }),
              onToolDone: (call) => emit({ type: 'tool_done', id: msg.id, call }),
            };

            if (payload.hasExecutor) {
              askOpts.executeTool = (name, args, signal) =>
                new Promise((resolve, reject) => {
                  if (signal?.aborted) {
                    reject(new Error('The answer was stopped.'));
                    return;
                  }
                  const reqId = `tool_${(rpcSeq += 1)}`;
                  const onAbort = () => {
                    pendingToolCalls.delete(reqId);
                    reject(new Error('The answer was stopped.'));
                  };
                  signal?.addEventListener('abort', onAbort, { once: true });
                  pendingToolCalls.set(reqId, {
                    resolve: (val) => {
                      signal?.removeEventListener('abort', onAbort);
                      resolve(val);
                    },
                    reject: (err) => {
                      signal?.removeEventListener('abort', onAbort);
                      reject(err);
                    },
                  });
                  emit({ type: 'tool_request', id: msg.id, reqId, name, arguments: args });
                });
            }

            if (payload.hasApprover) {
              askOpts.onApprove = (name, args, tier) =>
                new Promise((resolve) => {
                  const reqId = `appr_${(rpcSeq += 1)}`;
                  pendingApprovals.set(reqId, resolve);
                  emit({ type: 'approve_request', id: msg.id, reqId, name, arguments: args, tier });
                });
            }

            const reply = await askFlagship(bundle, askOpts);
            emit({ type: 'done', id: msg.id, reply });
          } catch (err: unknown) {
            const isAbort = ctl.signal.aborted || (err instanceof Error && err.name === 'AbortError');
            emit({
              type: 'error',
              id: msg.id,
              message: err instanceof Error ? err.message : String(err),
              aborted: isAbort,
            });
          } finally {
            activeControllers.delete(msg.id);
          }
        });

      askChains.set(key, run);
      void run.finally(() => {
        if (askChains.get(key) === run) askChains.delete(key);
      });
    }
  });
}

// Auto-bind only inside a real DedicatedWorkerGlobalScope (not when imported in SSR / Node / Vitest tests)
if (
  typeof self !== 'undefined' &&
  typeof (self as unknown as { importScripts?: unknown }).importScripts === 'function' &&
  typeof (self as unknown as { postMessage?: unknown }).postMessage === 'function'
) {
  attachFlagshipWorker(self as unknown as WorkerScopeLike);
}
