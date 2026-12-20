import { describe, expect, it } from 'vitest'
import { askFlagship, MAX_TOOL_ROUNDS, truncateToolResponse } from '@/lib/flagship/chat'
import { selectTopTools, type McpTool } from '@/lib/mcp/tools'
import type { FlagshipBundle } from '@/lib/flagship/bundle'

function makeTool(server: string, tool: string, description: string): McpTool {
  return {
    server,
    url: `https://mcp.example/${server}`,
    tool,
    description,
    inputSchema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
    readOnly: true,
    destructive: false,
    schema: {
      type: 'function',
      function: {
        name: `${server}.${tool}`,
        description,
        parameters: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
      },
    },
  }
}

/** Minimal fake ByteBpe + GDN bundle that emits scripted `<tool_call>` rounds followed by a final answer. */
function fakeBundle(roundOutputs: string[], ctx = 4096): FlagshipBundle {
  const pieces = new Map<string, number>([
    ['<end>', 1],
    ['<tool_call>', 2],
    ['</tool_call>', 3],
    ['<think>', 4],
    ['</think>', 5],
  ])
  let nextId = 100
  const idToStr = new Map<number, string>()
  for (const [k, v] of pieces) idToStr.set(v, k)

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
  const vocabSize = 2048
  const scriptedIds = roundOutputs.map((s) => encode(`${s}<end>`))
  let currentRound = -1
  let cursor = 0

  const tok = {
    encode,
    decode,
    pieceId: (s: string) => pieces.get(s) ?? null,
    stopIds: (marks: string[]) => marks.map((m) => pieces.get(m)).filter((x): x is number => x !== undefined),
  }
  const cpu = {
    reset: () => {
      currentRound += 1
      cursor = 0
    },
    step: () => {
      const logits = new Float32Array(vocabSize)
      logits.fill(-100)
      const seq = scriptedIds[Math.min(currentRound, scriptedIds.length - 1)]!
      const tokId = seq[Math.min(cursor, seq.length - 1)]!
      logits[tokId] = 100
      return logits
    },
  }
  // Wrap prefill vs decode calls cleanly by advancing cursor only after prefill finishes.
  let seenResets = -1
  let callCount = 0
  let prefillLen = 0
  const wrappedCpu = {
    reset: () => {
      seenResets += 1
      callCount = 0
      cursor = 0
      // Compute expected prompt tokens count from askFlagship isn't passed directly; track via sentinel.
      // Instead detect decode phase by passing a helper script marker below.
      void cpu
    },
    step: () => {
      // Unused; replaced below.
      return new Float32Array(vocabSize)
    },
  }
  void wrappedCpu

  // Exact deterministic stub: switch to emitting tokens on the first step AFTER seeing `<answer>` end sequence.
  const ansTail = encode('<answer>')
  let history: number[] = []
  let emitting = false
  let roundIdx = -1
  let emitPos = 0

  const exactCpu = {
    reset: () => {
      history = []
      emitting = false
      roundIdx = 0
      emitPos = 0
      void seenResets
      void callCount
      void prefillLen
    },
    step: (tokenId: number) => {
      const logits = new Float32Array(vocabSize)
      logits.fill(-100)
      history.push(tokenId)
      const isAnsEnd =
        history.length >= ansTail.length &&
        ansTail.every((t, k) => history[history.length - ansTail.length + k] === t)
      if (isAnsEnd) {
        if (emitting) roundIdx += 1
        emitting = true
        emitPos = 0
      } else if (!emitting) {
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

  return {
    manifest: { model: { max_position_embeddings: ctx, vocab_size: vocabSize } },
    tok,
    cpu: exactCpu,
  } as unknown as FlagshipBundle
}

describe('Top-100 MCP browser runtime upgrades', () => {
  it('raises MAX_TOOL_ROUNDS to 8 and completes a 6-round multi-turn loop', async () => {
    expect(MAX_TOOL_ROUNDS).toBe(8)
    const rounds = [
      '<tool_call>{"name":"sqlite.list_tables","arguments":{}}</tool_call>',
      '<tool_call>{"name":"sqlite.describe_table","arguments":{"table_name":"orders"}}</tool_call>',
      '<tool_call>{"name":"sqlite.read_query","arguments":{"query":"SELECT 1"}}</tool_call>',
      '<tool_call>{"name":"sqlite.read_query","arguments":{"query":"SELECT 2"}}</tool_call>',
      '<tool_call>{"name":"sqlite.read_query","arguments":{"query":"SELECT 3"}}</tool_call>',
      '<tool_call>{"name":"sqlite.read_query","arguments":{"query":"SELECT 4"}}</tool_call>',
      'Done after 6 tool rounds.',
    ]
    const b = fakeBundle(rounds, 4096)
    const reply = await askFlagship(b, {
      turns: [{ role: 'user', content: 'Inspect database in 6 steps.' }],
      tokens: 256,
      sampling: { temperature: 0, repetition_penalty: 1 },
      tools: [
        { name: 'sqlite.list_tables', description: 'List tables', parameters: { type: 'object', properties: {} } },
        { name: 'sqlite.describe_table', description: 'Describe table', parameters: { type: 'object', properties: { table_name: { type: 'string' } } } },
        { name: 'sqlite.read_query', description: 'Run SQL', parameters: { type: 'object', properties: { query: { type: 'string' } } } },
      ],
      executeTool: async (_name, _args) => ({ result: { ok: true } }),
    })
    expect(reply.meta?.tool_calls).toHaveLength(6)
    expect(reply.answer).toContain('Done after 6 tool rounds.')
    expect(reply.meta?.finish).toBe('stop')
  })

  it('respects opts.maxToolRounds override', async () => {
    const rounds = [
      '<tool_call>{"name":"git.status","arguments":{}}</tool_call>',
      '<tool_call>{"name":"git.diff","arguments":{}}</tool_call>',
      '<tool_call>{"name":"git.log","arguments":{}}</tool_call>',
      'Final',
    ]
    const b = fakeBundle(rounds, 4096)
    const reply = await askFlagship(b, {
      turns: [{ role: 'user', content: 'Check git.' }],
      tokens: 256,
      maxToolRounds: 2,
      sampling: { temperature: 0, repetition_penalty: 1 },
      tools: [
        { name: 'git.status', description: 'Status', parameters: { type: 'object', properties: {} } },
        { name: 'git.diff', description: 'Diff', parameters: { type: 'object', properties: {} } },
        { name: 'git.log', description: 'Log', parameters: { type: 'object', properties: {} } },
      ],
      executeTool: async () => ({ result: { ok: true } }),
    })
    expect(reply.meta?.tool_calls).toHaveLength(2)
  })

  it('truncates oversized tool responses cleanly with an explicit marker', () => {
    const short = JSON.stringify({ ok: true, value: 42 })
    expect(truncateToolResponse(short, 500)).toBe(short)

    const big = JSON.stringify({ markdown: 'alpha '.repeat(2000) })
    const out = truncateToolResponse(big, 600)
    expect(out.length).toBeLessThanOrEqual(600)
    expect(out).toMatch(/\.\.\. \[truncated \d+ chars\]$/)
    expect(out.startsWith('{"markdown":"alpha ')).toBe(true)
  })

  it('keeps companion tools from matched small servers together under topK = 8', () => {
    const tools: McpTool[] = [
      makeTool('context7', 'resolve-library-id', 'Resolve a library name into a Context7 library ID.'),
      makeTool('context7', 'query-docs', 'Fetch up-to-date documentation snippets for a resolved ID.'),
      makeTool('deepwiki', 'read_wiki_structure', 'List wiki table of contents for a GitHub repository.'),
      makeTool('deepwiki', 'read_wiki_contents', 'Read markdown documentation for a repository wiki section.'),
      makeTool('sqlite', 'list_tables', 'List database tables.'),
      makeTool('sqlite', 'describe_table', 'Describe column definitions for a table.'),
      makeTool('sqlite', 'read_query', 'Run a read-only SQL SELECT query.'),
      makeTool('weather', 'forecast', 'Weather forecast by latitude and longitude.'),
      makeTool('fx', 'latest', 'Foreign exchange spot rates.'),
      makeTool('dns', 'resolve', 'Lookup DNS A/TXT records.'),
      makeTool('ssl', 'inspect', 'Inspect TLS certificates.'),
      makeTool('rss', 'fetch', 'Read RSS or Atom feed items.'),
    ]

    const c7 = selectTopTools('resolve the react library id', tools, 8).map((t) => t.schema.function.name)
    expect(c7).toContain('context7.resolve-library-id')
    expect(c7).toContain('context7.query-docs')

    const dw = selectTopTools('read wiki structure for owner/repo', tools, 8).map((t) => t.schema.function.name)
    expect(dw).toContain('deepwiki.read_wiki_structure')
    expect(dw).toContain('deepwiki.read_wiki_contents')

    const sq = selectTopTools('list tables in database', tools, 8).map((t) => t.schema.function.name)
    expect(sq).toContain('sqlite.list_tables')
    expect(sq).toContain('sqlite.describe_table')
    expect(sq).toContain('sqlite.read_query')
  })
})
