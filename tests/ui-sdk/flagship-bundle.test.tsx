/**
 * The in-page 100M flagship: its tokeniser must equal the engine's byte-level BPE on known strings, its
 * card must point at a real Q4 bundle of the same checkpoint, and the bundle's first logits must agree with
 * the PyTorch model on the dequantised Q4 weights (argmax after the "What is 2+2?" prompt is <tool_call>,
 * id 10 — the fp32 checkpoint at step 90,388 has 44 ahead by a hair, which quantisation flips).
 */
import { readFileSync } from 'node:fs'
import { it, expect } from 'vitest'
import { ByteBpe } from '@/lib/flagship/bytebpe'
import { renderPrompt } from '@/lib/flagship/chat'
import { browserToolkit } from '@/lib/flagship/browserTools'
import { NothingUpGDNCPU, type GDNBundleManifest } from '@nothingup/factory-ui/lib/nedkelly/gpu/gdn_runtime'

const ROOT = 'public/models/100m'
const readJson = <T,>(name: string): T => JSON.parse(readFileSync(`${ROOT}/${name}`, 'utf8')) as T

function bundle() {
  const manifest = readJson<GDNBundleManifest>('manifest.json')
  const tok = new ByteBpe(readJson('tokenizer.json'))
  const buf = readFileSync(`${ROOT}/weights.bin`)
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer
  return { manifest, tok, cpu: new NothingUpGDNCPU(manifest, ab) }
}

it('reads the 100M tokeniser exactly as tokeniser_bpe.py does', () => {
  const b = bundle()
  const tok = b.tok
  const vectors: [string, number[]][] = [
    ['Hello world', [12712, 2087]],
    ['What is the capital of Australia?', [1794, 344, 291, 7035, 315, 2774, 57]],
    ['<question>What time is it?</question>\n<answer>', [3, 1794, 739, 344, 399, 57, 23, 225, 4]],
    ['emoji 😀 and unicode café naïve — “quotes”', [14849, 8930, 13378, 273, 249, 324, 516, 19802, 25587, 4430, 10389, 154, 134, 352, 941, 29098, 277, 354, 4822, 425, 278]],
    ['<end><eos><bos></answer>', [5, 2, 1, 24]],
    ['   multiple   spaces\n\nand\ttabs\r\nhere  ', [289, 3072, 289, 8391, 327, 437, 224, 110, 4487, 228, 225, 1337, 289]],
  ]
  for (const [text, ids] of vectors) {
    expect(tok.encode(text), text).toEqual(ids)
    expect(tok.decode(ids), text).toBe(text)
  }
  expect(tok.stopIds(['</answer>', '<end>', '<eos>'])).toEqual([24, 5, 2])
})

it('renders the flagship turn and holds the bundle’s card', () => {
  const prompt = renderPrompt([{ role: 'user', content: 'What is 2+2?' }])
  expect(prompt).toBe('<question>What is 2+2?</question>\n<answer>')
  expect(renderPrompt([{ role: 'user', content: 'Hi' }], [{ name: 'browser.time', description: 'd', parameters: {} }]))
    .toContain('<tools>\n[{"name":"browser.time","description":"d","parameters":{}}]\n</tools>\n')

  const entry = readJson<Record<string, unknown>>('entry.json')
  const facts = entry.facts as Record<string, unknown>
  expect(entry.name).toBe('Ned Kelly 100M · in your browser')
  expect(entry.bundle).toBe('/models/100m/')
  expect(entry.bundleMb).toBe(65)
  expect(facts.gdn).toBe('nothingup-gdn-q4-v1')
  expect(facts.context).toBe(2048)
  expect((entry.run as { step: string }).step).toBe('step-90388')
  const b = bundle()
  expect(b.manifest.model.hidden_size).toBe(512)
  expect(b.manifest.model.num_hidden_layers).toBe(25)
  expect(b.manifest.model.layer_types.filter((t) => t === 'full_attention').length).toBe(5)
})

it('holds the Q4 logits to the dequantised PyTorch model: <tool_call> (id 10) after the 2+2 prompt', () => {
  const b = bundle()
  const ids = b.tok.encode(renderPrompt([{ role: 'user', content: 'What is 2+2?' }]))
  expect(ids).toEqual([3, 1794, 344, 247, 44, 37, 44, 57, 23, 225, 4])
  let logits: Float32Array = new Float32Array(b.manifest.model.vocab_size)
  for (const id of ids) logits = b.cpu.step(id)
  let best = 0
  for (let i = 1; i < logits.length; i++) if (logits[i] > logits[best]) best = i
  expect(best).toBe(10)
  expect(b.tok.decode([best])).toBe('<tool_call>')
}, 30000)

it('runs the browser toolkit without a worker for the page and the clock', async () => {
  const kit = browserToolkit({
    page: { title: 'Nothing Up', text: 'The house page.', url: location.href },
    now: new Date('2026-12-18T10:00:00+10:00').getTime(),
  })
  expect(kit.tools.map((t) => t.name)).toEqual(['browser.read_page', 'browser.js', 'browser.time'])
  expect(await kit.run('browser.read_page', { path: '/' })).toContain('The house page.')
  expect(await kit.run('browser.time', {})).toContain('Australia/Brisbane')
  expect(await kit.run('browser.nope', {})).toMatch(/^Error: no tool named/)
})
