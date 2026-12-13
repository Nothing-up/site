import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { BrowserLoRATrainer } from "../../src/lib/nedkelly/lora";
import { NedKelly, type Bundle } from "../../src/lib/nedkelly/model";

function loadDiskBundle(id: "1m" | "9m"): { bundle: Bundle; weights: Float32Array } {
  const dir = resolve(process.cwd(), "public/models", id);
  const bundle = JSON.parse(readFileSync(resolve(dir, "model.json"), "utf8")) as Bundle;
  const buf = readFileSync(resolve(dir, "model.bin"));
  const weights = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
  return { bundle, weights };
}

describe("BrowserLoRATrainer", () => {
  it("matches reference NedKelly forward logits at step 0 (B = 0) on 9m", () => {
    const { bundle, weights } = loadDiskBundle("9m");
    const ref = new NedKelly(bundle, weights);
    const trainer = new BrowserLoRATrainer(bundle, weights, { rank: 8, adaptedLayers: 4 });

    const ids = trainer.tokenizer.encode("The sun rose over the");
    const refAll = ref.forward(ids);
    const V = bundle.hull.vocab;
    const refLast = refAll.subarray((ids.length - 1) * V, ids.length * V);
    const loraLast = trainer.forwardLastWithLoRA(ids);

    let maxDiff = 0;
    for (let i = 0; i < V; i++) {
      maxDiff = Math.max(maxDiff, Math.abs(refLast[i] - loraLast[i]));
    }
    expect(maxDiff).toBeLessThan(1e-4);
  });

  it("reduces loss and merges LoRA deltas cleanly on 9m (3.36M)", () => {
    const { bundle, weights } = loadDiskBundle("9m");
    const trainer = new BrowserLoRATrainer(bundle, weights, {
      rank: 8,
      alpha: 16,
      adaptedLayers: 4,
      contextLen: 32,
      lr: 4e-3,
    });

    const corpus =
      "Question: What is the workshop motto?\nAnswer: Measure twice, train once, ship the receipt.\n" +
      "Question: What is the workshop motto?\nAnswer: Measure twice, train once, ship the receipt.\n";

    const before = trainer.generateGreedy("Question: What is the workshop motto?\nAnswer:", 14);
    const windows = trainer.prepareWindows(corpus);
    expect(windows.length).toBeGreaterThan(0);

    const losses: number[] = [];
    const t0 = performance.now();
    for (let step = 0; step < 15; step++) {
      const w = windows[step % windows.length];
      const { loss } = trainer.lossAndBackwardFromPrefix(w.prefixHidden, w.ids.subarray(1, w.T + 1), w.T);
      trainer.optimizerStep();
      losses.push(loss);
    }
    const elapsedMs = performance.now() - t0;
    const after = trainer.generateGreedy("Question: What is the workshop motto?\nAnswer:", 14);

    // Loss must fall substantially
    expect(losses[losses.length - 1]).toBeLessThan(losses[0] * 0.7);
    expect(before).not.toEqual(after);

    // Merged weights must match live LoRA forward
    const merged = trainer.exportMergedWeights();
    const mergedRef = new NedKelly(bundle, merged);
    const ids = trainer.tokenizer.encode("Question: What is");
    const mergedAll = mergedRef.forward(ids);
    const V = bundle.hull.vocab;
    const mergedLast = mergedAll.subarray((ids.length - 1) * V, ids.length * V);
    const liveLast = trainer.forwardLastWithLoRA(ids);

    let maxDiff = 0;
    for (let i = 0; i < V; i++) {
      maxDiff = Math.max(maxDiff, Math.abs(mergedLast[i] - liveLast[i]));
    }
    expect(maxDiff).toBeLessThan(1e-3);

    const adapter = trainer.exportAdapter();
    expect(adapter.format).toBe("thorp-lora-v1");
    expect(adapter.trainableParams).toBe(trainer.trainableParams);
    expect(elapsedMs / 15).toBeLessThan(2000);
    console.log(
      `[9m LoRA] 15 steps: ${losses[0].toFixed(3)} -> ${losses[losses.length - 1].toFixed(3)} (${(elapsedMs / 15).toFixed(1)} ms/step) | before=${JSON.stringify(before)} | after=${JSON.stringify(after)}`,
    );
  });
});
