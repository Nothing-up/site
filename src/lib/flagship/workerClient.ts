/**
 * Main-thread client for the Ned Kelly 100M Web Worker (`worker.ts`).
 *
 * When `typeof Worker !== 'undefined'`, runs flagship loading and token generation off the main UI
 * thread while seamlessly relaying `executeTool` and `onApprove` calls back to the page and
 * supporting `AbortSignal` cancellation. When `Worker` is unavailable (SSR, Node, Vitest), falls
 * back transparently to in-thread `loadFlagshipOnce` + `askFlagship`.
 */

import { loadFlagshipOnce, type FlagshipBundle, type FlagshipLoadProgress } from './bundle';
import { askFlagship, type FlagshipAskOptions, type FlagshipReply } from './chat';
import type { FlagshipWorkerEvent, FlagshipWorkerRequest } from './worker';

export interface FlagshipClientAskOptions extends FlagshipAskOptions {
  onLoadProgress?: (progress: FlagshipLoadProgress) => void;
}

export interface WorkerLike {
  postMessage(msg: FlagshipWorkerRequest): void;
  addEventListener(type: 'message', listener: (ev: MessageEvent<FlagshipWorkerEvent>) => void): void;
  addEventListener(type: 'error', listener: (ev: ErrorEvent) => void): void;
  removeEventListener(type: 'message', listener: (ev: MessageEvent<FlagshipWorkerEvent>) => void): void;
  removeEventListener(type: 'error', listener: (ev: ErrorEvent) => void): void;
  terminate(): void;
}

export interface FlagshipWorkerClientOptions {
  bundleUrl?: string;
  preferWebGPU?: boolean;
  /** Optional custom worker constructor/factory (useful for bundlers or unit tests). */
  createWorker?: () => WorkerLike;
  /** Force in-thread fallback even if `Worker` is defined. */
  disableWorker?: boolean;
  /** Preloaded bundle to reuse on in-thread fallback. */
  fallbackBundle?: FlagshipBundle;
}

function makeAbortError(): Error {
  try {
    return new DOMException('The answer was stopped.', 'AbortError');
  } catch {
    const err = new Error('The answer was stopped.');
    err.name = 'AbortError';
    return err;
  }
}

export class FlagshipWorkerClient {
  readonly bundleUrl: string;
  readonly preferWebGPU: boolean;
  private worker: WorkerLike | null = null;
  private seq = 0;
  private fallbackBundle: FlagshipBundle | null = null;
  private readonly createWorkerFn?: () => WorkerLike;
  private readonly disableWorker: boolean;

  constructor(opts: FlagshipWorkerClientOptions = {}) {
    this.bundleUrl = opts.bundleUrl ?? '/models/100m/';
    this.preferWebGPU = opts.preferWebGPU ?? true;
    this.createWorkerFn = opts.createWorker;
    this.disableWorker = opts.disableWorker ?? false;
    this.fallbackBundle = opts.fallbackBundle ?? null;
  }

  get usingWorker(): boolean {
    if (this.disableWorker) return false;
    if (this.createWorkerFn) return true;
    return typeof Worker !== 'undefined';
  }

  private ensureWorker(): WorkerLike {
    if (this.worker) return this.worker;
    if (this.createWorkerFn) {
      this.worker = this.createWorkerFn();
      return this.worker;
    }
    this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }) as unknown as WorkerLike;
    return this.worker;
  }

  private async ensureFallbackBundle(onProgress?: (progress: FlagshipLoadProgress) => void): Promise<FlagshipBundle> {
    if (!this.fallbackBundle) {
      this.fallbackBundle = await loadFlagshipOnce(this.bundleUrl, { preferWebGPU: this.preferWebGPU, onProgress });
    }
    return this.fallbackBundle;
  }

  /** Preload the Q4 flagship bundle in the worker (or in-thread fallback). */
  async load(opts?: { onProgress?: (progress: FlagshipLoadProgress) => void }): Promise<{ backend: 'webgpu' | 'cpu'; mode: 'worker' | 'inline' }> {
    if (!this.usingWorker) {
      const b = await this.ensureFallbackBundle(opts?.onProgress);
      return { backend: b.backend ?? b.runtime?.backend ?? 'cpu', mode: 'inline' };
    }
    let worker: WorkerLike;
    try {
      worker = this.ensureWorker();
    } catch {
      const b = await this.ensureFallbackBundle(opts?.onProgress);
      return { backend: b.backend ?? b.runtime?.backend ?? 'cpu', mode: 'inline' };
    }
    const id = `load_${(this.seq += 1)}`;
    return new Promise((resolve, reject) => {
      const onMessage = (ev: MessageEvent<FlagshipWorkerEvent>) => {
        const msg = ev.data;
        if (!msg || msg.id !== id) return;
        if (msg.type === 'download' || msg.type === 'init') {
          opts?.onProgress?.({ phase: msg.type, loaded: msg.loaded, total: msg.total });
        } else if (msg.type === 'loaded') {
          cleanup();
          resolve({ backend: msg.backend, mode: 'worker' });
        } else if (msg.type === 'error') {
          cleanup();
          reject(new Error(msg.message));
        }
      };
      const onError = (ev: ErrorEvent) => {
        cleanup();
        reject(new Error(ev.message || 'Flagship worker failed to load'));
      };
      const cleanup = () => {
        worker.removeEventListener('message', onMessage);
        worker.removeEventListener('error', onError);
      };
      worker.addEventListener('message', onMessage);
      worker.addEventListener('error', onError);
      worker.postMessage({ type: 'load', id, bundleUrl: this.bundleUrl, preferWebGPU: this.preferWebGPU });
    });
  }

  /** Run a flagship turn off the main thread when Workers exist, or in-thread otherwise. */
  async ask(opts: FlagshipClientAskOptions): Promise<FlagshipReply> {
    if (opts.signal?.aborted) throw makeAbortError();

    if (!this.usingWorker) {
      const bundle = await this.ensureFallbackBundle(opts.onLoadProgress);
      return askFlagship(bundle, opts);
    }

    let worker: WorkerLike;
    try {
      worker = this.ensureWorker();
    } catch {
      const bundle = await this.ensureFallbackBundle(opts.onLoadProgress);
      return askFlagship(bundle, opts);
    }

    const id = `ask_${(this.seq += 1)}`;
    return new Promise<FlagshipReply>((resolve, reject) => {
      let settled = false;

      const onAbort = () => {
        if (settled) return;
        worker.postMessage({ type: 'abort', id });
        cleanup();
        settled = true;
        reject(makeAbortError());
      };

      const onError = (ev: ErrorEvent) => {
        if (settled) return;
        cleanup();
        settled = true;
        reject(new Error(ev.message || 'Flagship worker crashed'));
      };

      const onMessage = (ev: MessageEvent<FlagshipWorkerEvent>) => {
        const msg = ev.data;
        if (!msg || msg.id !== id || settled) return;

        switch (msg.type) {
          case 'download':
          case 'init':
            opts.onLoadProgress?.({ phase: msg.type, loaded: msg.loaded, total: msg.total });
            break;
          case 'prefill':
            opts.onPrefill?.(msg.done, msg.total);
            break;
          case 'token':
            opts.onToken?.(msg.text);
            break;
          case 'reasoning':
            opts.onReasoning?.(msg.text);
            break;
          case 'tool_start':
            opts.onToolStart?.(msg.call);
            break;
          case 'tool_done':
            opts.onToolDone?.(msg.call);
            break;
          case 'tool_request':
            if (!opts.executeTool) {
              worker.postMessage({ type: 'tool_response', reqId: msg.reqId, result: null });
              break;
            }
            opts.executeTool(msg.name, msg.arguments, opts.signal).then(
              (result) => {
                if (!settled) worker.postMessage({ type: 'tool_response', reqId: msg.reqId, result });
              },
              (err: unknown) => {
                if (!settled) {
                  worker.postMessage({
                    type: 'tool_response',
                    reqId: msg.reqId,
                    result: null,
                    error: err instanceof Error ? err.message : String(err),
                  });
                }
              },
            );
            break;
          case 'approve_request':
            if (!opts.onApprove) {
              worker.postMessage({ type: 'approve_response', reqId: msg.reqId, approved: false });
              break;
            }
            opts.onApprove(msg.name, msg.arguments, msg.tier).then(
              (approved) => {
                if (!settled) worker.postMessage({ type: 'approve_response', reqId: msg.reqId, approved });
              },
              () => {
                if (!settled) worker.postMessage({ type: 'approve_response', reqId: msg.reqId, approved: false });
              },
            );
            break;
          case 'done':
            cleanup();
            settled = true;
            resolve(msg.reply);
            break;
          case 'error':
            cleanup();
            settled = true;
            reject(msg.aborted ? makeAbortError() : new Error(msg.message));
            break;
          default:
            break;
        }
      };

      const cleanup = () => {
        worker.removeEventListener('message', onMessage);
        worker.removeEventListener('error', onError);
        opts.signal?.removeEventListener('abort', onAbort);
      };

      worker.addEventListener('message', onMessage);
      worker.addEventListener('error', onError);
      opts.signal?.addEventListener('abort', onAbort, { once: true });

      worker.postMessage({
        type: 'ask',
        id,
        payload: {
          bundleUrl: this.bundleUrl,
          preferWebGPU: this.preferWebGPU,
          turns: opts.turns,
          tokens: opts.tokens,
          sampling: opts.sampling,
          thinking: opts.thinking,
          thinkTokens: opts.thinkTokens,
          system: opts.system,
          tools: opts.tools,
          maxToolRounds: opts.maxToolRounds,
          maxCallsPerRound: opts.maxCallsPerRound,
          stopToolsAfterSuccess: opts.stopToolsAfterSuccess,
          constrainedTools: opts.constrainedTools,
          prefixCache: opts.prefixCache,
          tiers: opts.tiers,
          hasExecutor: Boolean(opts.executeTool),
          hasApprover: Boolean(opts.onApprove),
          run: opts.run,
          step: opts.step,
        },
      });
    });
  }

  terminate(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }
}
