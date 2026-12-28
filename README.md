# NFTRizz

NFTRizz is a Solana-style NFT marketplace for generative art. You can collect pieces, trade them, bid in auctions, mint from artist drops and make your own.

![The NFTRizz home page, with a live auction and a wall of generative art](docs/screenshots/home.png)

It started as a navbar in 2023 and is a hobby project, not a live marketplace. The SOL is play money, the other collectors are simulated, and nothing touches a real blockchain. Everything is saved in your browser.

## What you can do

- **Browse** collections by floor price, volume and change, and filter items by trait, price or rarity
- **Buy** one item, fill a cart, or sweep the cheapest items in a collection
- **Make offers** on one item, on a trait or on a whole collection
- **Sell** at a fixed price, list in bulk, or run a timed or reserve auction
- **Mint** from limited drops, or create your own items from an uploaded image or one of ten art generators
- **Keep track** with a profile, favourites, notifications, price charts and an activity feed

### Collections

Every trait changes what gets drawn, so filtering by trait filters by look.

![The Night Garden collection page, with its stats, filters and items](docs/screenshots/collection.png)

### Auctions

If you're outbid, your SOL comes straight back. A bid in the last five minutes adds time. This one is in dark mode.

![An auction for Tidal Index #18 in dark mode, with its bid history](docs/screenshots/auction-dark.png)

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
