# Nothing Up Site (`nothingup.org`)

The public and operator web frontend for [Nothing Up](https://nothingup.org) — built with Astro & React and consuming [`@nothingup/factory-ui`](https://github.com/Nothing-up/factory) directly as a package so Web, macOS, Windows, and Linux Factory surfaces always stay in lockstep.

## Development

```bash
pnpm install
pnpm dev              # http://localhost:4321 (/api proxied to local engine on :8787)
```

## Updating the shared Factory UI

All Factory components live in [`Nothing-up/factory`](https://github.com/Nothing-up/factory) under `packages/factory-ui`. To pull the latest Factory UI into the website:

```bash
pnpm update @nothingup/factory-ui
```

## Checks & Production Build

```bash
pnpm exec tsc --noEmit
pnpm run test:public
pnpm run test:ui
PUBLIC_EDITION=1 pnpm exec astro build   # outputs to dist-public/ (deployed by netlify.toml)
```

## Licences

Code is Apache-2.0 ([LICENSE](LICENSE)); original book, corpus metadata, and site content are CC BY-NC 4.0 ([LICENSE-DATA](LICENSE-DATA)). See [NOTICE.md](NOTICE.md).
