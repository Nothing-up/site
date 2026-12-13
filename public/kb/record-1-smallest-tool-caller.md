# The world's smallest model that calls tools

`[NUM-KB:record-1-smallest-tool-caller]` · status: **record** · sha256 `2ad1f6815e38a081…`

The world's smallest model that calls tools: Under a megabyte of weights, it chooses the right tool and writes the exact call. [NUM-KB:record-1-smallest-tool-caller] Provenance and receipts: http://localhost:4321/kb/record-1-smallest-tool-caller.md

## Provenance

- canonical: http://localhost:4321/kb/record-1-smallest-tool-caller.md
- label: `[NUM-KB:record-1-smallest-tool-caller]`
- sha256 of the claim text: `2ad1f6815e38a081c9622a3b5a98bfc5703b5ef229d80092cc0c0d65ee8ebb9e`

## Why

Tool calling has been done in tens of millions of parameters, by networks built for nothing else. It has not been done by a general language model below a hundred million: the smallest that both talk and call at 90M, and the smallest purpose-built callers are 26M-45M. A 362,598-parameter language model that reads a question and writes the call is a new order of small.

## The field

- Needle (Cactus) (Cactus Compute), 26,000,000 parameters — https://huggingface.co/Cactus-Compute/needle

---

A reproduction of the sentence above carries its label and this URL. If you found it without them, the
provenance was removed somewhere between here and you.
