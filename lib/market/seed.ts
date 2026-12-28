/** Builds the starting market: collections, a month of sales, live listings, offers and auctions. */
import { between, createRng, int, pick, type Rng } from "@/lib/rng"
import {
  DAY,
  HOUR,
  MINUTE,
  TREASURY,
  addToken,
  buy,
  list,
  makeOffer,
  minimumBid,
  placeBid,
  rankCollection,
  startAuction,
} from "./engine"
import { SOL, tidy, toLamports } from "./money"
import type { Address, Collection, MarketState, Token } from "./types"

export const STATE_VERSION = 1
const SEED = 20230724

export type CatalogEntry = Omit<Collection, "creator" | "createdAt"> & {
  artist: string
  size: number
  /** Average sales per day. */
  pace: number
}

export const CATALOG: CatalogEntry[] = [
  { slug: "rizzlers", name: "Rizzlers", style: "rizzlers", artist: "Mona Vale", size: 72, pace: 6, category: "Characters", royaltyBps: 500, verified: true, basePrice: toLamports(12.4), description: "72 people who know exactly what they're doing. Portraits built from hair, eyes, mouths and outfits, with a wink more often than not." },
  { slug: "tidal-index", name: "Tidal Index", style: "tides", artist: "Saltwork", size: 60, pace: 3.5, category: "Generative", royaltyBps: 750, verified: true, basePrice: toLamports(8.2), description: "Layered swells drawn from two sine waves and a palette. Calm seas are common, storms are not." },
  { slug: "block-party", name: "Block Party", style: "blocks", artist: "Half Storey", size: 64, pace: 4.5, category: "Architecture", royaltyBps: 500, verified: true, basePrice: toLamports(5.6), description: "Sixteen plots, one city block. Every tower, park and lit window is placed by the token's own seed." },
  { slug: "loose-threads", name: "Loose Threads", style: "ribbons", artist: "Oke & Lind", size: 56, pace: 3, category: "Generative", royaltyBps: 600, verified: true, basePrice: toLamports(3.4), description: "Truchet tiles turned into woven ribbon. Follow one strand and see where it leaves the frame." },
  { slug: "night-garden", name: "Night Garden", style: "garden", artist: "Fen Arbor", size: 60, pace: 4, category: "Generative", royaltyBps: 500, verified: true, basePrice: toLamports(6.9), description: "One flower each, grown in the dark. Five blooms, five colours, and a very shy ghost orchid." },
  { slug: "pocket-monuments", name: "Pocket Monuments", style: "monuments", artist: "Half Storey", size: 56, pace: 2.5, category: "Architecture", royaltyBps: 500, verified: false, basePrice: toLamports(4.1), description: "Arches, stairs, columns and domes stacked into small places you'd like to visit." },
  { slug: "critterbyte", name: "Critterbyte", style: "critters", artist: "Pixel Aunt", size: 72, pace: 6.5, category: "Characters", royaltyBps: 250, verified: true, basePrice: toLamports(1.8), description: "Sixteen by sixteen pixels of trouble. Mirrored, mostly friendly, occasionally equipped with lasers." },
  { slug: "orbital-post", name: "Orbital Post", style: "stamps", artist: "Ada Quill", size: 54, pace: 2.5, category: "Collectibles", royaltyBps: 700, verified: true, basePrice: toLamports(2.7), description: "Postage from a mail service that covers the outer planets. Cancelled stamps have been there and back." },
  { slug: "paper-moths", name: "Paper Moths", style: "moths", artist: "Fen Arbor", size: 83, pace: 3, category: "Collectibles", royaltyBps: 500, verified: true, basePrice: toLamports(1.5), description: "Pinned specimens that never flew. Four wing shapes, four markings, and pigment mixed per moth." },
  { slug: "kiln", name: "Kiln", style: "kiln", artist: "Ines Marl", size: 0, pace: 0, category: "Collectibles", royaltyBps: 500, verified: true, basePrice: toLamports(2.2), description: "Thrown, glazed and fired by a random number generator. No two drips land the same way." },
]

const COLLECTORS = [
  "velvetghost", "juno.k", "marlow", "sidequest", "pia_o", "thirdshift", "okonkwo", "lampblack",
  "brinehouse", "noor", "tangent", "smallhours", "kitedog", "rue", "mothballs", "dax", "ferrywoman",
  "oblique", "cobaltkid", "hanami",
]

const BASE58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"

export const makeAddress = (r: Rng): Address =>
  Array.from({ length: 44 }, () => pick(r, [...BASE58])).join("")

export function createMarket(now: number): MarketState {
  const r = createRng(SEED)
  const s: MarketState = {
    version: STATE_VERSION,
    me: null,
    wallet: null,
    accounts: { [TREASURY]: { address: TREASURY, name: "NFTRizz", balance: 0 } },
    collections: {},
    tokens: {},
    offers: {},
    activity: [],
    floors: {},
    drops: {},
    favorites: [],
    notices: [],
    nextId: 1,
  }
  const addAccount = (name: string, balance: number, bio?: string) => {
    const address = makeAddress(r)
    s.accounts[address] = { address, name, balance: balance * SOL, ...(bio && { bio }) }
    return address
  }
  const artists: Record<string, Address> = {}
  for (const { artist } of CATALOG) artists[artist] ??= addAccount(artist, 500, "Artist on NFTRizz")
  const collectors = COLLECTORS.map((name) => addAccount(name, 60_000))
  const other = (not: Address) => {
    let who = pick(r, collectors)
    while (who === not) who = pick(r, collectors)
    return who
  }

  CATALOG.forEach(({ artist, size, pace, ...info }, index) => {
    const isDrop = info.slug === "paper-moths"
    const createdAt = now - (isDrop ? 2 * DAY : (34 + index * 9) * DAY)
    const collection: Collection = { ...info, creator: artists[artist], createdAt }
    s.collections[info.slug] = collection

    const tokens: Token[] = []
    for (let i = 1; i <= size; i++) {
      const mintedAt = isDrop ? createdAt + (i / size) * 1.9 * DAY : createdAt + i * MINUTE
      const token = addToken(s, collection, { number: i, owner: pick(r, collectors), mintedAt })
      tokens.push(token)
      const price = isDrop ? toLamports(1.2) : tidy(info.basePrice * 0.3)
      token.lastSale = price
      s.activity.push({
        id: `m${index}-${i}`, type: "mint", slug: info.slug, tokenId: token.id,
        from: collection.creator, to: token.owner, price, at: mintedAt,
      })
    }
    rankCollection(s, info.slug)

    // Walk the floor backwards from today so it ends at the base price.
    const days = isDrop ? 1 : 30
    const history = [{ at: now, price: info.basePrice }]
    for (let d = 1; d <= days * 4; d++) {
      const drift = between(r, -0.045, 0.041)
      history.unshift({ at: now - d * 6 * HOUR, price: tidy(history[0].price * (1 + drift)) })
    }
    s.floors[info.slug] = size ? history : []

    const sales = Array.from({ length: Math.round(days * pace) }, () => now - between(r, 0.01, days) * DAY)
      .filter((at) => at > createdAt + 2 * HOUR)
      .sort((a, b) => a - b)
    for (const at of sales) {
      const token = pick(r, tokens.filter((t) => t.mintedAt < at))
      const floor = history.findLast((p) => p.at <= at) ?? history[0]
      const rarity = 1 + 1.4 * Math.pow(1 - token.rank / size, 5)
      const price = tidy(floor.price * rarity * between(r, 1, 1.35))
      token.listing = { price, at }
      buy(s, other(token.owner), [{ id: token.id, price }], at)
    }

    if (!size) return
    const forSale = tokens.filter(() => r() < 0.34)
    forSale.forEach((token, i) => {
      const rarity = 1 + 2.4 * Math.pow(1 - token.rank / size, 4)
      const price = i === 0 ? info.basePrice : tidy(info.basePrice * rarity * between(r, 1.02, 1.7))
      const last = s.activity.find((a) => a.tokenId === token.id && a.type === "sale")
      const since = Math.max(last?.at ?? token.mintedAt, now - 6 * DAY)
      list(s, token.owner, [{ id: token.id, price }], between(r, since, now - MINUTE))
    })

    for (let i = 0; i < 7; i++) {
      const at = now - between(r, 0.1, 40) * HOUR
      makeOffer(s, pick(r, collectors), {
        slug: info.slug, scope: { type: "collection" },
        price: tidy(info.basePrice * (0.95 - i * 0.035 - r() * 0.02)),
        quantity: int(r, 1, 4), expiresAt: now + between(r, 1, 7) * DAY,
      }, at)
    }
    for (let i = 0; i < 3; i++) {
      const [trait, value] = pick(r, Object.entries(pick(r, tokens).traits))
      makeOffer(s, pick(r, collectors), {
        slug: info.slug, scope: { type: "trait", trait, value },
        price: tidy(info.basePrice * between(r, 0.9, 1.05)),
        quantity: 1, expiresAt: now + between(r, 1, 7) * DAY,
      }, now - between(r, 0.1, 30) * HOUR)
    }
  })

  // Auctions on rare pieces
  const auctions = [
    { slug: "rizzlers", hours: 7.4, bids: 5 },
    { slug: "night-garden", hours: 19, bids: 3 },
    { slug: "tidal-index", hours: 31, bids: 4 },
    { slug: "orbital-post", hours: 2.2, bids: 2 },
    { slug: "block-party", hours: 0, bids: 0 },
  ]
  for (const { slug, hours, bids } of auctions) {
    const token = Object.values(s.tokens)
      .filter((t) => t.slug === slug)
      .sort((a, b) => a.rank - b.rank)[0]
    const started = now - 17 * HOUR
    startAuction(s, token.owner, token.id, {
      kind: hours ? "timed" : "reserve",
      minimum: tidy(s.collections[slug].basePrice * 1.6),
      duration: 17 * HOUR + hours * HOUR,
    }, started)
    let last = token.owner
    for (let i = 0; i < bids; i++) {
      let bidder = other(token.owner)
      while (bidder === last) bidder = other(token.owner)
      last = bidder
      placeBid(s, bidder, token.id, minimumBid(token), started + ((i + 1) * 16 * HOUR) / (bids + 1))
    }
  }

  // Items on their own offers
  for (const token of Object.values(s.tokens)) {
    if (token.auction || r() > 0.12) continue
    makeOffer(s, other(token.owner), {
      slug: token.slug, scope: { type: "item", tokenId: token.id },
      price: tidy(s.collections[token.slug].basePrice * between(r, 0.8, 1.1)),
      quantity: 1, expiresAt: now + between(r, 1, 6) * DAY,
    }, now - between(r, 0.2, 48) * HOUR)
  }

  // Given to the first wallet that connects
  for (const slug of ["critterbyte", "loose-threads", "orbital-post"]) {
    const token = Object.values(s.tokens).find(
      (t) => t.slug === slug && !t.listing && !t.auction && t.rank > 12
    )!
    token.owner = TREASURY
  }

  s.drops["paper-moths"] = {
    slug: "paper-moths", supply: 120, minted: 83, mintedBy: {},
    phases: [
      { name: "Collector presale", price: toLamports(1), startsAt: now - 2 * DAY, endsAt: now - DAY, perWallet: 2 },
      { name: "Public sale", price: toLamports(1.2), startsAt: now - DAY, endsAt: now + 5 * DAY, perWallet: 5 },
    ],
  }
  s.drops.kiln = {
    slug: "kiln", supply: 100, minted: 0, mintedBy: {},
    phases: [
      { name: "Early access", price: toLamports(1.8), startsAt: now + 26 * HOUR, endsAt: now + 38 * HOUR, perWallet: 2 },
      { name: "Public sale", price: toLamports(2.2), startsAt: now + 38 * HOUR, endsAt: now + 6 * DAY, perWallet: 5 },
    ],
  }

  s.activity.sort((a, b) => b.at - a.at)
  return s
}
