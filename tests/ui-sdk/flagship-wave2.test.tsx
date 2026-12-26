import { describe, expect, it, vi } from 'vitest'
import { cachedFetch, FLAGSHIP_CACHE_NAME, type FlagshipBundle } from '@/lib/flagship/bundle'
import {
  askFlagship,
  formatToolResponseForModel,
  longestCommonPrefix,
  MAX_CALLS_PER_ROUND,
  MAX_STATIC_SNAPSHOTS,
  PrefixCache,
  renderPrompt,
  resetPrefixCache,
} from '@/lib/flagship/chat'
import { isBalancedJsonObject, ToolCallGrammarMask } from '@/lib/flagship/grammar'
import { attachFlagshipWorker, type FlagshipWorkerEvent, type FlagshipWorkerRequest } from '@/lib/flagship/worker'

function makeCharTokenizer() {
  const pieces = new Map<string, number>([
    ['<end>', 1],
    ['<tool_call>', 2],
    ['</tool_call>', 3],
    ['<think>', 4],
    ['</think>', 5],
  ])
  const idToStr = new Map<number, string>()
  for (const [k, v] of pieces) idToStr.set(v, k)
  let nextId = 100

  const encode = (text: string): number[] => {
    const out: number[] = []
    let i = 0
    while (i < text.length) {
      let matched = false
      for (const [p, id] of pieces) {
        if (text.startsWith(p, i)) {
          out.push(id)
          i += p.length
          matched = true
          break
        }
      }
      if (!matched) {
        const ch = text[i]!
        let id = pieces.get(ch)
        if (id === undefined) {
          id = nextId++
          pieces.set(ch, id)
          idToStr.set(id, ch)
        }
        out.push(id)
        i += 1
      }
    }
    return out
  }
  const decode = (ids: number[]): string => ids.map((id) => idToStr.get(id) ?? '').join('')
  return {
    encode,
    decode,
    pieceId: (s: string) => pieces.get(s) ?? null,
    stopIds: (marks: string[]) => marks.map((m) => pieces.get(m)).filter((x): x is number => x !== undefined),
  }
}

function makeScriptedBundle(roundOutputs: string[], opts?: { withSnapshots?: boolean }) {
  const tok = makeCharTokenizer()
  const vocabSize = 2048
  const scriptedIds = roundOutputs.map((s) => tok.encode(`${s}<end>`))
  const ansTail = tok.encode('<answer>')
  const toolRespEndTail = tok.encode('</tool_response>')
  let history: number[] = []
  let emitting = false
  let roundIdx = 0
  let emitPos = 0
  let resets = 0
  let steps = 0
  let skippedLogitSteps = 0
  let snapshotsTaken = 0
  let restores = 0

  const endsWith = (tail: number[]) =>
    history.length >= tail.length &&
    tail.every((t, k) => history[history.length - tail.length + k] === t)

  const runtime = {
    backend: 'cpu' as const,
    reset: () => {
      resets += 1
      history = []
      emitting = false
      roundIdx = 0
      emitPos = 0
    },
    ...(opts?.withSnapshots
      ? {
          snapshot: () => {
            snapshotsTaken += 1
            return {
              backend: 'cpu' as const,
              seqPos: history.length,
              layers: [],
              _history: history.slice(),
              _emitting: emitting,
              _roundIdx: roundIdx,
              _emitPos: emitPos,
              destroy: () => {},
            }
          },
          restore: (snap: unknown) => {
            restores += 1
            const s = snap as { _history: number[]; _emitting: boolean; _roundIdx: number; _emitPos: number }
            history = s._history.slice()
            emitting = s._emitting
            roundIdx = s._roundIdx
            emitPos = s._emitPos
          },
        }
      : {}),
    step: (tokenId: number, stepOpts?: { skipLogits?: boolean }) => {
      steps += 1
      history.push(tokenId)
      const isAnsEnd = endsWith(ansTail)
      const isRespEnd = endsWith(toolRespEndTail)
      if (isAnsEnd || isRespEnd) {
        if (emitting) roundIdx += 1
        emitting = true
        emitPos = 0
      }
      if (stepOpts?.skipLogits) {
        skippedLogitSteps += 1
        return new Float32Array(0)
      }
      const logits = new Float32Array(vocabSize)
      logits.fill(-100)
      if (!emitting) {
        logits[0] = 100
        return logits
      }
      const seq = scriptedIds[Math.min(roundIdx, scriptedIds.length - 1)]!
      const next = seq[Math.min(emitPos, seq.length - 1)]!
      emitPos += 1
      logits[next] = 100
      return logits
    },
  }

  const bundle = {
    manifest: { model: { max_position_embeddings: 4096, vocab_size: vocabSize } },
    tok,
    cpu: runtime,
    runtime,
    backend: 'cpu',
  } as unknown as FlagshipBundle

  return {
    bundle,
    tok,
    stats: () => ({ resets, steps, skippedLogitSteps, snapshotsTaken, restores }),
  }
}

describe('Wave-2 flagship browser upgrades', () => {
  it('computes longest common prefix and reuses exact prefix extensions across tool rounds', async () => {
    expect(longestCommonPrefix([], [1, 2])).toBe(0)
    expect(longestCommonPrefix([1, 2, 3], [1, 2, 4])).toBe(2)
    expect(longestCommonPrefix([1, 2], [1, 2, 3])).toBe(2)

    const pc = new PrefixCache()
    pc.recordPrefill([10, 20, 30], new Float32Array([1, 2, 3]))
    expect(pc.reusablePrefix([10, 20, 30, 40])).toBe(3)
    expect(pc.reusablePrefix([10, 99, 30])).toBe(0)

    const { bundle, stats } = makeScriptedBundle([
      '<tool_call>{"name":"docs.search","arguments":{"q":"gdn"}}</tool_call>',
      'Found it.',
    ])
    const reply = await askFlagship(bundle, {
      turns: [{ role: 'user', content: 'Search GDN docs' }],
      tokens: 128,
      sampling: { temperature: 0, repetition_penalty: 1 },
      tools: [
        {
          name: 'docs.search',
          description: 'Search docs',
          parameters: { type: 'object', properties: { q: { type: 'string' } }, required: ['q'] },
        },
      ],
      executeTool: async () => ({ result: { hits: ['deltanet'] } }),
    })

    expect(reply.answer).toBe('Found it.')
    expect(reply.meta?.prefill_reused_tokens).toBeGreaterThan(0)
    const st = stats()
    // Round 0 called reset() once; round 1 extended the exact prefix so reset() was skipped!
    expect(st.resets).toBe(1)
    expect(st.skippedLogitSteps).toBeGreaterThan(0)

    resetPrefixCache(bundle)
    const second = await askFlagship(bundle, {
      turns: [{ role: 'user', content: 'New unrelated question' }],
      tokens: 64,
      sampling: { temperature: 0, repetition_penalty: 1 },
    })
    expect(second.meta?.prefill_reused_tokens).toBe(0)
    expect(stats().resets).toBe(2)
  })

  it('reuses turn snapshot across <think>+tool rounds and static <tools>+<system> snapshot across new turns', async () => {
    const tools = [
      {
        name: 'browser.time',
        description: 'Return current local date and time.',
        parameters: { type: 'object', properties: {}, required: [] },
      },
    ]
    const system = 'You are Ned Kelly 100M.'
    const { bundle, tok, stats } = makeScriptedBundle(
      [
        '<think>Let me check the clock.</think><tool_call>{"name":"browser.time","arguments":{}}</tool_call>',
        '<think>Got the time.</think>It is 8:05 am.',
      ],
      { withSnapshots: true },
    )

    // Turn 1: thinking is ON, so live tail diverges after <answer> when Round 1 strips <think>.
    // Turn snapshot must still hit and skip re-prefilling the entire Round 0 prompt!
    const first = await askFlagship(bundle, {
      turns: [{ role: 'user', content: 'What time is it?' }],
      tokens: 128,
      sampling: { temperature: 0, repetition_penalty: 1 },
      thinking: true,
      system,
      tools,
      executeTool: async () => ({ result: { text: '8:05 am' } }),
    })

    expect(first.answer).toBe('It is 8:05 am.')
    expect(first.reasoning).toContain('Let me check the clock.')
    expect(first.meta?.prefill_reused_tokens).toBeGreaterThan(0)
    expect(stats().resets).toBe(1)
    expect(stats().restores).toBe(1)

    // Turn 2: completely different question, same <tools> + <system>.
    // Static snapshot must hit so <tools> + <system> is restored instead of reset + re-prefilled!
    const expectedStaticPrefix = `<tools>\n${JSON.stringify(tools)}\n</tools>\n<system>${system}</system>\n`
    const expectedStaticLen = tok.encode(expectedStaticPrefix).length

    const second = await askFlagship(bundle, {
      turns: [{ role: 'user', content: 'Brand new question' }],
      tokens: 64,
      sampling: { temperature: 0, repetition_penalty: 1 },
      thinking: true,
      system,
      tools,
      executeTool: async () => ({ result: { text: '8:06 am' } }),
    })

    expect(second.meta?.prefill_reused_tokens).toBeGreaterThanOrEqual(expectedStaticLen)
    // Still only the single initial reset from Turn 1 Round 0!
    expect(stats().resets).toBe(1)
    expect(stats().restores).toBeGreaterThanOrEqual(2)
  })

  it('caches ok responses in CacheStorage and falls back gracefully when unavailable', async () => {
    const prevCaches = (globalThis as { caches?: unknown }).caches
    const prevFetch = globalThis.fetch
    const store = new Map<string, Response>()
    const openSpy = vi.fn(async (name: string) => {
      expect(name).toBe(FLAGSHIP_CACHE_NAME)
      return {
        match: async (url: string) => store.get(url)?.clone(),
        put: async (url: string, resp: Response) => {
          store.set(url, resp)
        },
      }
    })
    const fetchSpy = vi.fn(async () => new Response('hello-weights', { status: 200 }))

    try {
      Object.defineProperty(globalThis, 'caches', { configurable: true, value: { open: openSpy } })
      globalThis.fetch = fetchSpy as unknown as typeof fetch

      const r1 = await cachedFetch('https://example.test/weights.bin')
      expect(await r1.text()).toBe('hello-weights')
      expect(fetchSpy).toHaveBeenCalledTimes(1)

      const r2 = await cachedFetch('https://example.test/weights.bin')
      expect(await r2.text()).toBe('hello-weights')
      expect(fetchSpy).toHaveBeenCalledTimes(1)

      // Unavailable CacheStorage falls back transparently to direct fetch
      Object.defineProperty(globalThis, 'caches', { configurable: true, value: undefined })
      const r3 = await cachedFetch('https://example.test/manifest.json')
      expect(await r3.text()).toBe('hello-weights')
      expect(fetchSpy).toHaveBeenCalledTimes(2)
    } finally {
      Object.defineProperty(globalThis, 'caches', { configurable: true, value: prevCaches })
      globalThis.fetch = prevFetch
    }
  })

  it('enforces ToolCallGrammarMask inside <tool_call> and stays inactive outside', () => {
    const tok = makeCharTokenizer()
    const mask = new ToolCallGrammarMask(tok, [
      {
        name: 'weather.get',
        parameters: {
          type: 'object',
          properties: { city: { type: 'string' }, units: { type: 'string' } },
          required: ['city'],
        },
      },
    ])

    const closeId = tok.pieceId('</tool_call>')!
    const logitsOutside = new Float32Array(2048).fill(1)
    expect(mask.apply(tok.encode('Thinking freely about rain'), logitsOutside)).toBe(false)
    expect(logitsOutside[closeId]).toBe(1)

    // Header phase: invalid prefix characters masked out, valid next char kept
    const openSeq = tok.encode('<tool_call>{"name":"w')
    const headerLogits = new Float32Array(2048).fill(-10)
    const eId = tok.encode('e')[0]!
    const zId = tok.encode('z')[0]!
    headerLogits[eId] = 5
    headerLogits[zId] = 9
    expect(mask.apply(openSeq, headerLogits)).toBe(true)
    expect(headerLogits[eId]).toBe(5)
    expect(headerLogits[zId]).toBe(-Infinity)
    expect(headerLogits[closeId]).toBe(-Infinity)

    // Missing required key or undeclared extra key blocks </tool_call>
    expect(mask.isCompleteValidCall('{"name":"weather.get","arguments":{}}')).toBe(false)
    expect(mask.isCompleteValidCall('{"name":"weather.get","arguments":{"city":"Brisbane","bogus":1}}')).toBe(false)
    expect(mask.isCompleteValidCall('{"name":"unknown.tool","arguments":{"city":"Brisbane"}}')).toBe(false)

    // Complete schema-valid JSON forces </tool_call> immediately
    const validSeq = tok.encode('<tool_call>{"name":"weather.get","arguments":{"city":"Brisbane"}}')
    const validLogits = new Float32Array(2048).fill(2)
    validLogits[closeId] = 0.5
    expect(mask.apply(validSeq, validLogits)).toBe(true)
    expect(validLogits[closeId]).toBe(0.5)
    expect(validLogits[eId]).toBe(-Infinity)

    // Balanced JSON with an unknown arg key MUST also force </tool_call> instead of trapping generation
    expect(isBalancedJsonObject('{"name":"weather.get","arguments":{"wrong_key":"Brisbane"}}')).toBe(true)
    expect(isBalancedJsonObject('{"name":"weather.get","arguments":{"city":"a}b"}}')).toBe(true)
    expect(isBalancedJsonObject('{"name":"weather.get","arguments":{"city":"a}b"')).toBe(false)
    const unknownKeySeq = tok.encode('<tool_call>{"name":"weather.get","arguments":{"wrong_key":"Brisbane"}}')
    const unknownKeyLogits = new Float32Array(2048).fill(2)
    unknownKeyLogits[closeId] = 0.25
    expect(mask.apply(unknownKeySeq, unknownKeyLogits)).toBe(true)
    expect(unknownKeyLogits[closeId]).toBe(0.25)
    expect(unknownKeyLogits[eId]).toBe(-Infinity)
  })

  it('keeps in-turn <tool_call><tool_response> inside one <answer> block in renderPrompt()', () => {
    const prompt = renderPrompt([
      { role: 'user', content: 'Check time' },
      { role: 'assistant', content: '', calls: [{ name: 'browser.time', arguments: {} }] },
      { role: 'tool', content: '{"text":"10:00"}' },
    ])
    expect(prompt).toBe(
      '<question>Check time</question>\n<answer><tool_call>{"name":"browser.time","arguments":{}}</tool_call><tool_response>{"text":"10:00"}</tool_response>',
    )
    expect(prompt).not.toContain('</answer><end>')

    // Once assistant finishes with a final reply, it closes cleanly before the next user question
    const multi = renderPrompt([
      { role: 'user', content: 'Check time' },
      { role: 'assistant', content: '', calls: [{ name: 'browser.time', arguments: {} }] },
      { role: 'tool', content: '{"text":"10:00"}' },
      { role: 'assistant', content: 'It is 10:00.' },
      { role: 'user', content: 'Thanks!' },
    ])
    expect(multi).toBe(
      '<question>Check time</question>\n<answer><tool_call>{"name":"browser.time","arguments":{}}</tool_call><tool_response>{"text":"10:00"}</tool_response>It is 10:00.</answer><end>\n<question>Thanks!</question>\n<answer>',
    )
  })

  it('keeps up to 4 static snapshots in PrefixCache LRU and destroys evicted snapshots', () => {
    expect(MAX_STATIC_SNAPSHOTS).toBe(4)
    const pc = new PrefixCache()
    const destroyed: number[] = []
    const makeSnap = (id: number) => ({
      backend: 'cpu' as const,
      seqPos: id,
      layers: [],
      destroy: () => {
        destroyed.push(id)
      },
    })

    pc.saveStaticSnapshot([1], makeSnap(1))
    pc.saveStaticSnapshot([2], makeSnap(2))
    pc.saveStaticSnapshot([3], makeSnap(3))
    pc.saveStaticSnapshot([4], makeSnap(4))
    expect(pc.staticSnapshotCount).toBe(4)
    expect(destroyed).toEqual([])

    // Touch [1] so [2] becomes LRU
    expect(pc.bestReuse([1, 99]).reuse).toBe(1)
    pc.saveStaticSnapshot([5], makeSnap(5))
    expect(pc.staticSnapshotCount).toBe(4)
    expect(destroyed).toEqual([2])
    expect(pc.hasStaticSnapshotFor([1])).toBe(true)
    expect(pc.hasStaticSnapshotFor([2])).toBe(false)
    expect(pc.hasStaticSnapshotFor([5])).toBe(true)

    pc.clear()
    expect(destroyed).toEqual([2, 3, 4, 1, 5])
  })

  it('caps calls per round at MAX_CALLS_PER_ROUND=3 and circuit-breaks repeated invalid calls without polluting history', async () => {
    expect(MAX_CALLS_PER_ROUND).toBe(3)
    const { bundle: capBundle } = makeScriptedBundle([
      '<tool_call>{"name":"ro.a","arguments":{"id":1}}</tool_call>' +
        '<tool_call>{"name":"ro.b","arguments":{"id":2}}</tool_call>' +
        '<tool_call>{"name":"ro.c","arguments":{"id":3}}</tool_call>' +
        '<tool_call>{"name":"ro.d","arguments":{"id":4}}</tool_call>',
      'Done.',
    ])
    const capReply = await askFlagship(capBundle, {
      turns: [{ role: 'user', content: 'Run 4 calls' }],
      tokens: 256,
      sampling: { temperature: 0, repetition_penalty: 1 },
      tools: ['ro.a', 'ro.b', 'ro.c', 'ro.d'].map((name) => ({ name, description: name, parameters: {} })),
      executeTool: async (name) => ({ result: { ok: name } }),
    })
    expect(capReply.meta?.tool_calls?.map((c) => c.name)).toEqual(['ro.a', 'ro.b', 'ro.c'])

    const { bundle: badBundle } = makeScriptedBundle([
      '<tool_call>{broken json</tool_call>',
      '<tool_call>{still broken</tool_call>',
      '<tool_call>{should never run</tool_call>',
    ])
    const executed: string[] = []
    const badReply = await askFlagship(badBundle, {
      turns: [{ role: 'user', content: 'Try invalid tool' }],
      tokens: 128,
      constrainedTools: false,
      sampling: { temperature: 0, repetition_penalty: 1 },
      tools: [{ name: 'browser.time', description: 'clock', parameters: {} }],
      executeTool: async (name) => {
        executed.push(name)
        return { result: { ok: true } }
      },
    })
    expect(executed).toEqual([])
    expect(badReply.meta?.rendered).not.toContain('invalid_tool_call')
    expect(badReply.meta?.finish).toBe('stop')
  })

  it('serializes worker ask requests so turn N+1 waits for aborted turn N to unwind', async () => {
    const events: FlagshipWorkerEvent[] = []
    let listener: ((ev: MessageEvent<FlagshipWorkerRequest>) => void) | null = null
    attachFlagshipWorker({
      postMessage: (m) => events.push(m),
      addEventListener: (_t, fn) => {
        listener = fn
      },
    })
    const send = (msg: FlagshipWorkerRequest) => listener?.({ data: msg } as MessageEvent<FlagshipWorkerRequest>)

    // Trigger ask-1 and immediately abort it before ask-2; ask-2 must also complete cleanly without overlap
    send({
      type: 'ask',
      id: 'w_ask_1',
      payload: { bundleUrl: '/nonexistent-test-bundle/', turns: [{ role: 'user', content: 'one' }], tokens: 8, hasExecutor: false, hasApprover: false },
    })
    send({ type: 'abort', id: 'w_ask_1' })
    send({
      type: 'ask',
      id: 'w_ask_2',
      payload: { bundleUrl: '/nonexistent-test-bundle/', turns: [{ role: 'user', content: 'two' }], tokens: 8, hasExecutor: false, hasApprover: false },
    })
    send({ type: 'abort', id: 'w_ask_2' })

    await new Promise((r) => setTimeout(r, 30))
    const errIds = events.filter((e) => e.type === 'error').map((e) => e.id)
    expect(errIds).toEqual(['w_ask_1', 'w_ask_2'])
  })

  it('runs consecutive read_only tools concurrently via Promise.all and acting tools sequentially', async () => {
    const { bundle } = makeScriptedBundle([
      '<tool_call>{"name":"ro.a","arguments":{"id":1}}</tool_call>' +
        '<tool_call>{"name":"ro.b","arguments":{"id":2}}</tool_call>' +
        '<tool_call>{"name":"act.write","arguments":{"id":3}}</tool_call>' +
        '<tool_call>{"name":"act.send","arguments":{"id":4}}</tool_call>' +
        '<tool_call>{"name":"ro.c","arguments":{"id":5}}</tool_call>',
      'All done.',
    ])

    let roInFlight = 0
    let maxRoInFlight = 0
    let actInFlight = 0
    let maxActInFlight = 0
    const approvalOrder: string[] = []
    const events: string[] = []

    const reply = await askFlagship(bundle, {
      turns: [{ role: 'user', content: 'Run mixed tools' }],
      tokens: 256,
      maxCallsPerRound: 5,
      sampling: { temperature: 0, repetition_penalty: 1 },
      tools: [
        { name: 'ro.a', description: 'a', parameters: { type: 'object', properties: { id: { type: 'integer' } } } },
        { name: 'ro.b', description: 'b', parameters: { type: 'object', properties: { id: { type: 'integer' } } } },
        { name: 'act.write', description: 'w', parameters: { type: 'object', properties: { id: { type: 'integer' } } } },
        { name: 'act.send', description: 's', parameters: { type: 'object', properties: { id: { type: 'integer' } } } },
        { name: 'ro.c', description: 'c', parameters: { type: 'object', properties: { id: { type: 'integer' } } } },
      ],
      tiers: {
        'ro.a': 'read_only',
        'ro.b': 'read_only',
        'ro.c': 'read_only',
        'act.write': 'acting',
        'act.send': 'acting',
      },
      onApprove: async (name) => {
        approvalOrder.push(name)
        return name !== 'act.send'
      },
      executeTool: async (name) => {
        if (name.startsWith('ro.')) {
          roInFlight += 1
          maxRoInFlight = Math.max(maxRoInFlight, roInFlight)
          events.push(`start:${name}`)
          await new Promise((r) => setTimeout(r, name === 'ro.a' ? 25 : 5))
          roInFlight -= 1
          events.push(`end:${name}`)
          return { result: { ok: name } }
        }
        actInFlight += 1
        maxActInFlight = Math.max(maxActInFlight, actInFlight)
        await new Promise((r) => setTimeout(r, 5))
        actInFlight -= 1
        return { result: { acted: name } }
      },
    })

    expect(maxRoInFlight).toBe(2)
    expect(maxActInFlight).toBe(1)
    expect(approvalOrder).toEqual(['act.write', 'act.send'])
    // Original call order is strictly preserved in meta.tool_calls even though ro.b finishes before ro.a
    expect(reply.meta?.tool_calls?.map((c) => c.name)).toEqual([
      'ro.a',
      'ro.b',
      'act.write',
      'act.send',
      'ro.c',
    ])
    expect(reply.meta?.tool_calls?.[3]?.result).toEqual({ error: 'declined by the user before running' })
  })

  it('uses full-vocab header fallback and blocks rogue argument keys inside arguments object', () => {
    const tok = makeCharTokenizer()
    const mask = new ToolCallGrammarMask(tok, [
      {
        name: 'nothingup.flagship_info',
        parameters: {
          type: 'object',
          properties: { topic: { type: 'string' } },
          required: ['topic'],
        },
      },
    ])

    // Fill 100 rogue tokens with high logits (pushing valid 'n' outside top-64) to trigger full-vocab fallback.
    const openSeq = tok.encode('<tool_call>{"name":"')
    const nId = tok.encode('n')[0]!
    const rogueLogits = new Float32Array(2048).fill(-100)
    for (let i = 0; i < 80; i++) {
      const ch = tok.encode('z')[0]! + (i % 50)
      if (ch !== nId && ch < 2048) rogueLogits[ch] = 50 + i
    }
    rogueLogits[nId] = -5
    expect(mask.apply(openSeq, rogueLogits)).toBe(true)
    expect(rogueLogits[nId]).toBe(-5)
    let finiteCount = 0
    for (let i = 0; i < rogueLogits.length; i++) if (Number.isFinite(rogueLogits[i]!)) finiteCount += 1
    expect(finiteCount).toBe(1)

    // Argument-key masking on flagship_info: allow 't' (for 'topic'), block 'a', 'u', 'c'.
    const keySeq = tok.encode('<tool_call>{"name":"nothingup.flagship_info","arguments":{"')
    const keyLogits = new Float32Array(2048).fill(-10)
    const tId = tok.encode('t')[0]!
    const aId = tok.encode('a')[0]!
    const uId = tok.encode('u')[0]!
    const cId = tok.encode('c')[0]!
    keyLogits[tId] = 1
    keyLogits[aId] = 10
    keyLogits[uId] = 9
    keyLogits[cId] = 8
    expect(mask.apply(keySeq, keyLogits)).toBe(true)
    expect(keyLogits[tId]).toBe(1)
    expect(keyLogits[aId]).toBe(-Infinity)
    expect(keyLogits[uId]).toBe(-Infinity)
    expect(keyLogits[cId]).toBe(-Infinity)

    // Inside argument value string, key masking MUST be inactive so free text passes untouched.
    const valSeq = tok.encode('<tool_call>{"name":"nothingup.flagship_info","arguments":{"topic":"')
    const valLogits = new Float32Array(2048).fill(3)
    expect(mask.apply(valSeq, valLogits)).toBe(true)
    expect(valLogits[aId]).toBe(3)
    expect(valLogits[uId]).toBe(3)
  })

  it('unwraps tool responses cleanly, writes receipts, sets provenance, and never penalizes prompt tokens', async () => {
    expect(
      formatToolResponseForModel({ output: '{"models":["ned"],"count":1}', server: 'https://nothingup.org/mcp' }),
    ).toBe('{"models":["ned"],"count":1}')
    expect(formatToolResponseForModel({ output: '  plain ok  ', server: 'https://x' })).toBe('plain ok')
    expect(formatToolResponseForModel({ text: '10:00 am' })).toBe('{"result":"10:00 am"}')
    expect(formatToolResponseForModel({ error: 'boom', server: 'https://x' })).toBe('{"error":"boom"}')
    expect(formatToolResponseForModel({ hits: [1], server: 'https://x' })).toBe('{"hits":[1]}')

    // Succeeded remote tool with empty final text -> fallback text, provenance='tool', receipt present, grammar_locked=true.
    const { bundle: toolBundle } = makeScriptedBundle([
      '<tool_call>{"name":"nothingup.flagship_info","arguments":{"topic":"specs"}}</tool_call>',
      '',
    ])
    const toolReply = await askFlagship(toolBundle, {
      turns: [{ role: 'user', content: 'Ned Kelly specs' }],
      tokens: 128,
      sampling: { temperature: 0, repetition_penalty: 1 },
      tools: [
        {
          name: 'nothingup.flagship_info',
          description: 'Specs',
          parameters: { type: 'object', properties: { topic: { type: 'string' } }, required: ['topic'] },
        },
      ],
      executeTool: async () => ({
        result: { output: '{"params_m":103.1}', server: 'https://nothingup.org/api/mcp' },
      }),
    })
    expect(toolReply.meta?.tool_calls).toHaveLength(1)
    expect(toolReply.answer).toBe('Verified tool receipt above.')
    expect(toolReply.meta?.provenance).toBe('tool')
    expect(toolReply.meta?.grammar_locked).toBe(true)
    expect(toolReply.meta?.rendered).not.toContain('nothingup.org/api/mcp')
    expect(toolReply.meta?.rendered).not.toContain('\\"params_m\\"')
    expect(toolReply.meta?.tool_calls?.[0]?.receipt?.ran).toBe(true)
    expect(toolReply.meta?.tool_calls?.[0]?.receipt?.duration_ms).toBeGreaterThanOrEqual(0)
    expect(toolReply.meta?.tool_calls?.[0]?.receipt?.sha256).toMatch(/^[0-9a-f]{64}$/)

    // Local tool -> provenance='local_tool'.
    const { bundle: localBundle } = makeScriptedBundle([
      '<tool_call>{"name":"js.eval","arguments":{"code":"2+2"}}</tool_call>',
      '4',
    ])
    const localReply = await askFlagship(localBundle, {
      turns: [{ role: 'user', content: '2+2' }],
      tokens: 128,
      sampling: { temperature: 0, repetition_penalty: 1 },
      tools: [
        {
          name: 'js.eval',
          description: 'Eval',
          parameters: { type: 'object', properties: { code: { type: 'string' } }, required: ['code'] },
        },
      ],
      executeTool: async () => ({ result: { text: '4' } }),
    })
    expect(localReply.meta?.provenance).toBe('local_tool')

    // Abstention -> provenance='abstained'.
    const { bundle: abstainBundle } = makeScriptedBundle(["I don't have a tool to send emails."])
    const abstainReply = await askFlagship(abstainBundle, {
      turns: [{ role: 'user', content: 'Send an email' }],
      tokens: 64,
      sampling: { temperature: 0, repetition_penalty: 1 },
    })
    expect(abstainReply.meta?.provenance).toBe('abstained')

    // Weights only -> provenance='weights_only'.
    const { bundle: plainBundle } = makeScriptedBundle(['Paris is the capital of France.'])
    const plainReply = await askFlagship(plainBundle, {
      turns: [{ role: 'user', content: 'Capital of France?' }],
      tokens: 64,
      sampling: { temperature: 0, repetition_penalty: 1 },
    })
    expect(plainReply.meta?.provenance).toBe('weights_only')

    // Repetition penalty MUST NOT penalize prompt tokens.
    const tok = makeCharTokenizer()
    const zId = tok.encode('Z')[0]!
    const qId = tok.encode('Q')[0]!
    const endId = tok.pieceId('<end>')!
    const ansTail = tok.encode('<answer>')
    let seenTail: number[] = []
    let emittedOnce = false
    const repBundle = {
      manifest: { model: { max_position_embeddings: 256, vocab_size: 2048 } },
      tok,
      cpu: {
        reset: () => {
          seenTail = []
          emittedOnce = false
        },
        step: (t: number) => {
          seenTail.push(t)
          const logits = new Float32Array(2048).fill(-100)
          const ready =
            seenTail.length >= ansTail.length &&
            ansTail.every((x, i) => seenTail[seenTail.length - ansTail.length + i] === x)
          if (ready && !emittedOnce) {
            emittedOnce = true
            // 'Z' is in the prompt! If prompt tokens were penalized by 2.0, Z (10/2=5) would lose to Q (8).
            logits[zId] = 10
            logits[qId] = 8
            return logits
          }
          logits[endId] = 100
          return logits
        },
      },
      backend: 'cpu',
    } as unknown as FlagshipBundle
    const repReply = await askFlagship(repBundle, {
      turns: [{ role: 'user', content: 'ZZZZZZ' }],
      tokens: 8,
      sampling: { temperature: 0, repetition_penalty: 2.0 },
    })
    expect(repReply.answer).toBe('Z')
  })
})
