/// <reference lib="webworker" />
/**
 * Dedicated Web Worker for BrowserLoRATrainer.
 * Keeps all checkpoint loading, frozen-prefix caching, LoRA forward/backward passes,
 * and greedy sampling off the main UI thread so the page stays at 60 fps and Stop is instant.
 */

import {
  BrowserLoRATrainer,
  loadAttentionBundle,
  type DownloadProgress,
  type LoRAAdapterExport,
  type LoRAStepReading,
} from "./lora";
import type { Bundle } from "./model";

export type LoRAWorkerRequest =
  | { type: "load"; modelId: "9m" | "1m"; rank: number }
  | { type: "run"; modelId: "9m" | "1m"; rank: number; corpus: string; steps: number; prompt: string }
  | { type: "stop" }
  | { type: "reset"; prompt: string }
  | { type: "generate"; requestId: number; prompt: string; maxNewTokens?: number }
  | { type: "exportAdapter"; requestId: number }
  | { type: "exportMerged"; requestId: number };

export type LoRAWorkerResponse =
  | { type: "downloadProgress"; modelId: "9m" | "1m"; progress: DownloadProgress }
  | {
      type: "ready";
      modelId: "9m" | "1m";
      baseParams: number;
      trainableParams: number;
      layers: number;
      adaptedLayers: number;
    }
  | { type: "beforeSample"; text: string }
  | { type: "phase"; phase: "loading" | "caching_prefix" | "training" | "done" }
  | { type: "step"; reading: LoRAStepReading }
  | { type: "done"; finalSample: string }
  | { type: "generated"; requestId: number; text: string }
  | { type: "adapterExport"; requestId: number; adapter: LoRAAdapterExport }
  | { type: "mergedExport"; requestId: number; buffer: ArrayBuffer }
  | { type: "error"; message: string };

const bundleCache = new Map<"9m" | "1m", { bundle: Bundle; weights: Float32Array }>();
let trainer: BrowserLoRATrainer | null = null;
let loadedModelId: "9m" | "1m" | null = null;
let loadedRank = 8;

const post = (msg: LoRAWorkerResponse, transfer?: Transferable[]) => {
  if (transfer && transfer.length > 0) {
    self.postMessage(msg, transfer);
  } else {
    self.postMessage(msg);
  }
};

async function ensureTrainer(modelId: "9m" | "1m", rank: number, forceFresh: boolean): Promise<BrowserLoRATrainer> {
  let cached = bundleCache.get(modelId);
  if (!cached) {
    post({ type: "phase", phase: "loading" });
    cached = await loadAttentionBundle(modelId, (progress) => {
      post({ type: "downloadProgress", modelId, progress });
    });
    bundleCache.set(modelId, cached);
  }
  if (!trainer || loadedModelId !== modelId || loadedRank !== rank || forceFresh) {
    trainer = new BrowserLoRATrainer(cached.bundle, cached.weights, {
      rank,
      alpha: rank * 2,
      adaptedLayers: 4,
      contextLen: 40,
      lr: 4e-3,
    });
    loadedModelId = modelId;
    loadedRank = rank;
  }
  post({
    type: "ready",
    modelId,
    baseParams: trainer.baseParams,
    trainableParams: trainer.trainableParams,
    layers: trainer.hull.layers,
    adaptedLayers: trainer.adaptedLayerCount,
  });
  return trainer;
}

self.onmessage = async (ev: MessageEvent<LoRAWorkerRequest>) => {
  const msg = ev.data;
  try {
    if (msg.type === "stop") {
      trainer?.stop();
      return;
    }

    if (msg.type === "load") {
      await ensureTrainer(msg.modelId, msg.rank, false);
      post({ type: "phase", phase: "done" });
      return;
    }

    if (msg.type === "run") {
      const t = await ensureTrainer(msg.modelId, msg.rank, true);
      // Snapshot exact base checkpoint output (B = 0)
      const before = t.generateGreedy(msg.prompt, 28);
      post({ type: "beforeSample", text: before });

      post({ type: "phase", phase: "caching_prefix" });
      // Allow message flush before prefix pass
      await new Promise((r) => setTimeout(r, 0));

      post({ type: "phase", phase: "training" });
      await t.runSteps(msg.corpus, msg.steps, msg.prompt, (reading) => {
        post({ type: "step", reading });
      });

      const finalSample = t.generateGreedy(msg.prompt, 28);
      post({ type: "phase", phase: "done" });
      post({ type: "done", finalSample });
      return;
    }

    if (msg.type === "reset") {
      if (!trainer) return;
      trainer.resetLoRA();
      const before = trainer.generateGreedy(msg.prompt, 28);
      post({ type: "beforeSample", text: before });
      return;
    }

    if (msg.type === "generate") {
      if (!trainer) throw new Error("Checkpoint not loaded yet.");
      const text = trainer.generateGreedy(msg.prompt, msg.maxNewTokens ?? 28);
      post({ type: "generated", requestId: msg.requestId, text });
      return;
    }

    if (msg.type === "exportAdapter") {
      if (!trainer) throw new Error("No trained adapter to export.");
      post({ type: "adapterExport", requestId: msg.requestId, adapter: trainer.exportAdapter() });
      return;
    }

    if (msg.type === "exportMerged") {
      if (!trainer) throw new Error("No trained weights to export.");
      const merged = trainer.exportMergedWeights();
      const buf = new ArrayBuffer(merged.byteLength);
      new Uint8Array(buf).set(new Uint8Array(merged.buffer, merged.byteOffset, merged.byteLength));
      post({ type: "mergedExport", requestId: msg.requestId, buffer: buf }, [buf]);
      return;
    }
  } catch (err) {
    post({ type: "error", message: err instanceof Error ? err.message : String(err) });
  }
};
