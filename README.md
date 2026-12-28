# NFTRizz

A Solana-style NFT marketplace for generative art. Buy, sweep, bid, auction, make offers, mint and create.

It's a demo: the SOL is play money, the other collectors are simulated, and nothing touches a real blockchain. Everything is saved in your browser.

## Run it

You need Node 20.9 or later and pnpm.

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000 and connect a demo wallet. You get 250 play SOL and three items. "Start over" in the wallet menu resets everything.

| Command | What it does |
| --- | --- |
| `pnpm test` | Marketplace rules, seeded data and art |
| `pnpm typecheck` | Types |
| `pnpm lint` | Lint |
| `pnpm build` | Production build |

## How it fits together

- `lib/market/engine.ts`: every marketplace rule, as plain functions with no UI
- `lib/market/seed.ts`: the starting collections, sales history, offers and auctions
- `lib/market/bots.ts`: the simulated collectors, who follow the same rules you do
- `lib/market/store.ts`: runs actions, saves to the browser and keeps the market moving
- `lib/art/`: the ten art styles. Traits decide what's drawn, and a seed fills in the rest
- `components/views/`: one file per page

Amounts are whole lamports, never fractions of SOL, so nothing is lost to rounding.

See [docs/FEATURES.md](docs/FEATURES.md) for the feature list and what could come next.
