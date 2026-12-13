/**
 * Main-thread client for `lora.worker.ts`.
 * Provides promise-based calls for generation/exports and streaming callbacks for training & downloads.
 */

import type { DownloadProgress, LoRAAdapterExport, LoRAStepReading } from "./lora";
import type { LoRAWorkerRequest, LoRAWorkerResponse } from "./lora.worker";

export interface LoRAWorkerHandlers {
  onDownloadProgress?: (modelId: "9m" | "1m", progress: DownloadProgress) => void;
  onReady?: (info: {
    modelId: "9m" | "1m";
    baseParams: number;
    trainableParams: number;
    layers: number;
    adaptedLayers: number;
  }) => void;
  onPhase?: (phase: "loading" | "caching_prefix" | "training" | "done") => void;
  onBeforeSample?: (text: string) => void;
  onStep?: (reading: LoRAStepReading) => void;
  onDone?: (finalSample: string) => void;
  onError?: (message: string) => void;
}

export class LoRAWorkerClient {
  private worker: Worker;
  private handlers: LoRAWorkerHandlers;
  private nextReqId = 1;
  private pendingGen = new Map<number, (text: string) => void>();
  private pendingAdapter = new Map<number, (adapter: LoRAAdapterExport) => void>();
  private pendingMerged = new Map<number, (buffer: ArrayBuffer) => void>();

  constructor(handlers: LoRAWorkerHandlers = {}) {
    this.handlers = handlers;
    this.worker = new Worker(new URL("./lora.worker.ts", import.meta.url), { type: "module" });
    this.worker.onmessage = (ev: MessageEvent<LoRAWorkerResponse>) => {
      const msg = ev.data;
      switch (msg.type) {
        case "downloadProgress":
          this.handlers.onDownloadProgress?.(msg.modelId, msg.progress);
          break;
        case "ready":
          this.handlers.onReady?.(msg);
          break;
        case "phase":
          this.handlers.onPhase?.(msg.phase);
          break;
        case "beforeSample":
          this.handlers.onBeforeSample?.(msg.text);
          break;
        case "step":
          this.handlers.onStep?.(msg.reading);
          break;
        case "done":
          this.handlers.onDone?.(msg.finalSample);
          break;
        case "generated": {
          const resolve = this.pendingGen.get(msg.requestId);
          if (resolve) {
            this.pendingGen.delete(msg.requestId);
            resolve(msg.text);
          }
          break;
        }
        case "adapterExport": {
          const resolve = this.pendingAdapter.get(msg.requestId);
          if (resolve) {
            this.pendingAdapter.delete(msg.requestId);
            resolve(msg.adapter);
          }
          break;
        }
        case "mergedExport": {
          const resolve = this.pendingMerged.get(msg.requestId);
          if (resolve) {
            this.pendingMerged.delete(msg.requestId);
            resolve(msg.buffer);
          }
          break;
        }
        case "error":
          this.handlers.onError?.(msg.message);
          break;
      }
    };
    this.worker.onerror = (err) => {
      this.handlers.onError?.(err.message || "LoRA worker crashed");
    };
  }

  private send(req: LoRAWorkerRequest): void {
    this.worker.postMessage(req);
  }

  run(params: { modelId: "9m" | "1m"; rank: number; corpus: string; steps: number; prompt: string }): void {
    this.send({ type: "run", ...params });
  }

  stop(): void {
    this.send({ type: "stop" });
  }

  reset(prompt: string): void {
    this.send({ type: "reset", prompt });
  }

  generate(prompt: string, maxNewTokens = 28): Promise<string> {
    const requestId = this.nextReqId++;
    return new Promise((resolve) => {
      this.pendingGen.set(requestId, resolve);
      this.send({ type: "generate", requestId, prompt, maxNewTokens });
    });
  }

  exportAdapter(): Promise<LoRAAdapterExport> {
    const requestId = this.nextReqId++;
    return new Promise((resolve) => {
      this.pendingAdapter.set(requestId, resolve);
      this.send({ type: "exportAdapter", requestId });
    });
  }

  exportMerged(): Promise<ArrayBuffer> {
    const requestId = this.nextReqId++;
    return new Promise((resolve) => {
      this.pendingMerged.set(requestId, resolve);
      this.send({ type: "exportMerged", requestId });
    });
  }

  dispose(): void {
    this.worker.terminate();
  }
}
