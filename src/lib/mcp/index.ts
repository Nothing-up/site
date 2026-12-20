// MCP for the whole site, in one place (Settings → MCP, signed off 18 December 2026). The pieces:
//   store.ts     the servers, what each tool may do, sign-ins, and the console-wide choices (localStorage)
//   wire.ts      Streamable HTTP + JSON-RPC to a server, its session, and the local proxy for servers that refuse pages
//   oauth.ts     signing in to a server (its own sign-in page, PKCE, a token for that server alone)
//   tools.ts     tools, resources, prompts; which tools go with a question; checking a call before it leaves
//   registry.ts  finding servers in the official MCP Registry
//   runs.ts      the test bench's runs, verdicts and fixes, exported as training data
// The Settings pages (components/settings/mcp) and the chat console use only what this file exports.

import './oauth';

export * from './store';
export { NeedsSignIn, helloOf, type Hello } from './wire';
export { signIn, signOut, signedIn, finishSignIn, CALLBACK_PATH } from './oauth';
export * from './tools';
export * from './registry';
export * from './runs';
export * from './presets';
