import { describe, expect, it, vi } from 'vitest'
import { askFlagship, MAX_TOOL_ROUNDS, truncateToolResponse } from '@/lib/flagship/chat'
import { compactInputSchema, listTools, mcpExecutor, selectTopTools, type McpTool } from '@/lib/mcp/tools'
import { setAuth } from '@/lib/mcp/store'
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

  // Exact deterministic stub: switch to emitting tokens on the first step AFTER seeing `<answer>` (round 0)
  // or `</tool_response>` (round 1+, matching the in-turn wire format where `<tool_call><tool_response>`
  // stay inside a single `<answer>` block).
  const ansTail = encode('<answer>')
  const toolRespEndTail = encode('</tool_response>')
  let history: number[] = []
  let emitting = false
  let roundIdx = -1
  let emitPos = 0

  const endsWith = (tail: number[]) =>
    history.length >= tail.length &&
    tail.every((t, k) => history[history.length - tail.length + k] === t)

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
      const isAnsEnd = endsWith(ansTail)
      const isRespEnd = endsWith(toolRespEndTail)
      if (isAnsEnd || isRespEnd) {
        if (emitting && isRespEnd) roundIdx += 1
        else if (emitting && isAnsEnd) roundIdx += 1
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
  it('defaults MAX_TOOL_ROUNDS to 4 and supports opts.maxToolRounds override up to 6', async () => {
    expect(MAX_TOOL_ROUNDS).toBe(4)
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
      maxToolRounds: 6,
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

  it('drops zero-score tools on general queries, sorts selected tools canonically, and compacts schemas', () => {
    const tools: McpTool[] = [
      makeTool('nothingup', 'search_models', 'Search leaderboard models.'),
      makeTool('arxiv', 'search_papers', 'Search arXiv machine learning papers.'),
      makeTool('deepwiki', 'ask_wiki_question', 'Ask architecture questions about GitHub repos.'),
      makeTool('huggingface', 'hf_fs', 'Search Hub models, datasets, and daily papers.'),
    ]

    expect(selectTopTools('hi', tools, 4)).toEqual([])
    expect(selectTopTools('What time is it?', tools, 4)).toEqual([])
    expect(selectTopTools('What is GRPO?', tools, 4)).toEqual([])
    expect(selectTopTools('Calculate 18 / 32 with JS', tools, 4)).toEqual([])

    // Domain signals route owner/repo, arXiv IDs, Harbour Bouts, and GGUF checkpoints accurately
    expect(
      selectTopTools('How does ggml-org/llama.cpp implement Q4_0 quantization?', tools, 4).map((t) => t.schema.function.name),
    ).toEqual(['deepwiki.ask_wiki_question'])
    expect(
      selectTopTools('Fetch 2412.06464 details', tools, 4).map((t) => t.schema.function.name),
    ).toEqual(['arxiv.search_papers'])
    expect(
      selectTopTools('How did Ned Kelly do in the Harbour Bouts?', tools, 4).map((t) => t.schema.function.name),
    ).toEqual(['nothingup.search_models'])
    expect(
      selectTopTools('Find GGUF checkpoints on Hugging Face', tools, 4).map((t) => t.schema.function.name),
    ).toEqual(['huggingface.hf_fs'])

    // Explicit MCP/tools mention still surfaces tools, sorted alphabetically
    const explicit = selectTopTools('which mcp tools are available?', tools, 4).map((t) => t.schema.function.name)
    expect(explicit).toEqual([
      'arxiv.search_papers',
      'deepwiki.ask_wiki_question',
      'huggingface.hf_fs',
      'nothingup.search_models',
    ])

    // Multi-server match is canonically sorted alphabetically for PrefixCache hits
    const multi = selectTopTools('search leaderboard models and papers', tools, 4).map((t) => t.schema.function.name)
    expect(multi).toEqual([...multi].sort((a, b) => a.localeCompare(b)))

    const compacted = compactInputSchema({
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      title: 'SearchParams',
      $defs: { Unused: { type: 'string' } },
      additionalProperties: false,
      examples: [{ query: 'foo' }],
      type: 'object',
      properties: {
        query: {
          type: 'string',
          title: 'Query',
          description: 'A very verbose parameter description explaining how to search documents across many indexes with optional filters.',
          examples: ['deltanet'],
        },
      },
      required: ['query'],
    })
    expect(compacted).not.toHaveProperty('$schema')
    expect(compacted).not.toHaveProperty('title')
    expect(compacted).not.toHaveProperty('$defs')
    expect(compacted).not.toHaveProperty('additionalProperties')
    expect(compacted).not.toHaveProperty('examples')
    const qProp = (compacted.properties as Record<string, Record<string, unknown>>).query!
    expect(qProp).not.toHaveProperty('title')
    expect(qProp).not.toHaveProperty('examples')
    expect(String(qProp.description).length).toBeLessThanOrEqual(72)
  })

  it('filters out hf_whoami and hf_fs on unauthenticated huggingface MCP connections', async () => {
    const hfUrl = 'https://huggingface.co/mcp'
    setAuth(hfUrl, null)
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body || '{}')) as { id?: number; method?: string }
        if (body.method === 'initialize') {
          return new Response(
            JSON.stringify({ jsonrpc: '2.0', id: body.id, result: { serverInfo: { name: 'hf' }, capabilities: {} } }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          )
        }
        if (body.method === 'tools/list') {
          return new Response(
            JSON.stringify({
              jsonrpc: '2.0',
              id: body.id,
              result: {
                tools: [
                  { name: 'hf_whoami', description: 'Return current user', inputSchema: { type: 'object', properties: {} } },
                  { name: 'hf_fs', description: 'Hub filesystem', inputSchema: { type: 'object', properties: {} } },
                  { name: 'hub_repo_details', description: 'Get repo details', inputSchema: { type: 'object', properties: {} } },
                ],
              },
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          )
        }
        return new Response('', { status: 200 })
      }),
    )
    try {
      const anonTools = await listTools({ name: 'huggingface', url: hfUrl }, true)
      expect(anonTools.map((t) => t.tool)).toEqual(['hub_repo_details'])

      setAuth(hfUrl, { kind: 'token', token: 'hf_test_token' })
      const authedTools = await listTools({ name: 'huggingface', url: hfUrl }, true)
      expect(authedTools.map((t) => t.tool)).toEqual(['hf_whoami', 'hf_fs', 'hub_repo_details'])
    } finally {
      setAuth(hfUrl, null)
      vi.restoreAllMocks()
    }
  })

  it('routes domain intents to coherent multi-tool server groups and strips harmless extra keys on read-only calls', async () => {
    const tools: McpTool[] = [
      makeTool('nothingup', 'search_models', 'Search leaderboard models.'),
      makeTool('nothingup', 'compare_models', 'Compare two models head to head.'),
      makeTool('nothingup', 'flagship_info', 'Get Ned Kelly specs, cost, architecture, or bouts.'),
      makeTool('arxiv', 'search_papers', 'Search arXiv papers.'),
      makeTool('arxiv', 'get_paper', 'Fetch an arXiv paper by ID.'),
    ]

    // Empirical WebGPU finding: never narrow to 1-2 tools alone (triggers When2Call clarification reflex);
    // return coherent 4-tool groups with the intent-matched tool in slot 0.
    expect(selectTopTools('Fetch arXiv 2412.06464', tools, 4).map((t) => t.schema.function.name)).toEqual([
      'arxiv.get_paper',
      'arxiv.search_papers',
      'nothingup.search_models',
      'nothingup.flagship_info',
    ])
    expect(selectTopTools('Search arXiv for Gated DeltaNet papers', tools, 4).map((t) => t.schema.function.name)).toEqual([
      'arxiv.search_papers',
      'arxiv.get_paper',
      'nothingup.search_models',
      'nothingup.flagship_info',
    ])
    expect(selectTopTools('Compare Ned Kelly vs Qwen3-0.6B', tools, 4).map((t) => t.schema.function.name)).toEqual([
      'nothingup.compare_models',
      'nothingup.search_models',
      'nothingup.flagship_info',
      'arxiv.search_papers',
    ])
    expect(selectTopTools('What are Ned Kelly specs and training cost?', tools, 4).map((t) => t.schema.function.name)).toContain(
      'nothingup.flagship_info',
    )
    expect(selectTopTools('Search leaderboard for models under 400M', tools, 4).map((t) => t.schema.function.name)).toContain(
      'nothingup.search_models',
    )
    expect(selectTopTools('Search arXiv papers on Gated DeltaNet', tools, 4).map((t) => t.schema.function.name)).toEqual([
      'arxiv.search_papers',
      'arxiv.get_paper',
      'nothingup.search_models',
      'nothingup.flagship_info',
    ])

    // Read-only mcpExecutor strips extra unknown keys instead of rejecting with `no field ...`.
    let calledArgs: Record<string, unknown> | null = null
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body || '{}')) as {
          id?: number
          method?: string
          params?: { arguments?: Record<string, unknown> }
        }
        if (body.method === 'initialize') {
          return new Response(
            JSON.stringify({ jsonrpc: '2.0', id: body.id, result: { serverInfo: { name: 'nu' }, capabilities: {} } }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          )
        }
        if (body.method === 'tools/call') {
          calledArgs = body.params?.arguments ?? null
          return new Response(
            JSON.stringify({
              jsonrpc: '2.0',
              id: body.id,
              result: { content: [{ type: 'text', text: '{"ok":true}' }] },
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          )
        }
        return new Response('', { status: 200 })
      }),
    )
    try {
      const exec = mcpExecutor([tools[0]!])
      const res = await exec('nothingup.search_models', { query: 'ned', additional: 'ignored', updated: true })
      expect(calledArgs).toEqual({ query: 'ned' })
      expect(res?.result.output).toBe('{"ok":true}')
    } finally {
      vi.restoreAllMocks()
    }
  })
})
