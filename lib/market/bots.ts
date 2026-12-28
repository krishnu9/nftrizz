/**
 * Simulated collectors. With only one real person in the market, these are what buy
 * your listings, outbid you and accept your offers. They follow the same rules you do.
 */
import { between, int, pick, weighted, type Rng } from "@/lib/rng"
import {
  DAY,
  HOUR,
  MarketError,
  TREASURY,
  acceptOffer,
  activePhase,
  buy,
  list,
  makeOffer,
  mint,
  minimumBid,
  placeBid,
  settleDue,
  startAuction,
} from "./engine"
import { tidy } from "./money"
import { computeStats, offersFor, type CollectionStats } from "./stats"
import type { Address, MarketState, Token } from "./types"

type Stats = Record<string, CollectionStats>

const FLOOR_INTERVAL = 6 * HOUR
const LIVE_AUCTIONS = 4

function bots(s: MarketState): Address[] {
  const artists = new Set(Object.values(s.collections).map((c) => c.creator))
  return Object.keys(s.accounts).filter(
    (a) => a !== TREASURY && a !== s.wallet && !artists.has(a)
  )
}

/**
 * What bots think the floor should be: between the current floor and the collection's
 * base price, so buying pressure can't push prices away forever.
 */
function fairFloor(s: MarketState, stats: Stats, slug: string) {
  const { basePrice } = s.collections[slug]
  return Math.sqrt((stats[slug].floor ?? basePrice) * basePrice)
}

/** What a bot thinks a token is worth. Rarer tokens are worth more. */
function worth(s: MarketState, stats: Stats, token: Token) {
  const { items } = stats[token.slug]
  return fairFloor(s, stats, token.slug) * (1 + 2 * Math.pow(1 - token.rank / items, 4))
}

function act(s: MarketState, stats: Stats, at: number, r: Rng) {
  const crowd = bots(s)
  const bot = pick(r, crowd)
  const tokens = Object.values(s.tokens)
  const move = weighted(r, [
    ["buy", 30], ["list", 24], ["bid", 14], ["offer", 14], ["accept", 12], ["itemOffer", 8], ["mint", 8],
  ] as const)

  if (move === "buy") {
    const good = tokens.filter(
      (t) => t.listing && t.owner !== bot && t.listing.price <= worth(s, stats, t) * 1.12
    )
    if (!good.length) return
    // Look at a few and take the best deal.
    const token = [pick(r, good), pick(r, good), pick(r, good)].sort(
      (a, b) => a.listing!.price / worth(s, stats, a) - b.listing!.price / worth(s, stats, b)
    )[0]
    buy(s, bot, [{ id: token.id, price: token.listing!.price }], at)
  } else if (move === "list") {
    const idle = tokens.filter((t) => crowd.includes(t.owner) && !t.listing && !t.auction)
    if (!idle.length) return
    const token = pick(r, idle)
    list(s, token.owner, [{ id: token.id, price: tidy(worth(s, stats, token) * between(r, 0.97, 1.4)) }], at)
  } else if (move === "bid") {
    const open = tokens.filter(
      (t) =>
        t.auction && t.owner !== bot && t.auction.bids[0]?.bidder !== bot &&
        minimumBid(t) <= worth(s, stats, t) * 1.5
    )
    if (open.length) {
      const token = pick(r, open)
      placeBid(s, bot, token.id, minimumBid(token), at)
    }
  } else if (move === "offer") {
    const slugs = Object.keys(s.collections).filter((slug) => {
      const mine = Object.values(s.offers).filter((o) => o.slug === slug && o.scope.type === "collection")
      return stats[slug].listed > 0 && mine.length < 12
    })
    if (!slugs.length) return
    const slug = pick(r, slugs)
    makeOffer(s, bot, {
      slug, scope: { type: "collection" }, price: tidy(Math.min(fairFloor(s, stats, slug), stats[slug].floor!) * between(r, 0.8, 0.96)),
      quantity: int(r, 1, 3), expiresAt: at + int(r, 1, 7) * DAY,
    }, at)
  } else if (move === "itemOffer") {
    // Mostly interested in what you own, so your items get offers.
    const yours = tokens.filter((t) => t.owner === s.wallet && !t.auction)
    if (!yours.length) return
    const token = pick(r, yours)
    if (offersFor(s, token).some((o) => o.scope.type === "item" && o.bidder === bot)) return
    makeOffer(s, bot, {
      slug: token.slug, scope: { type: "item", tokenId: token.id },
      price: tidy(worth(s, stats, token) * between(r, 0.82, 1.06)), quantity: 1, expiresAt: at + 3 * DAY,
    }, at)
  } else if (move === "accept") {
    const fair = Object.values(s.offers).filter((o) => o.price >= fairFloor(s, stats, o.slug) * 0.92)
    if (!fair.length) return
    // Your offers get looked at first.
    const offer = fair.find((o) => o.bidder === s.wallet) ?? pick(r, fair)
    const seller = tokens.find(
      (t) =>
        crowd.includes(t.owner) && t.owner !== offer.bidder && !t.auction &&
        offer.price >= worth(s, stats, t) * 0.88 && offersFor(s, t).some((o) => o.id === offer.id)
    )
    if (seller) acceptOffer(s, seller.owner, offer.id, seller.id, at)
  } else {
    const open = Object.values(s.drops).filter((d) => activePhase(d, at) && d.minted < d.supply)
    if (open.length) mint(s, bot, pick(r, open).slug, 1, at)
  }
}

function keepAuctionsGoing(s: MarketState, stats: Stats, at: number, r: Rng) {
  const tokens = Object.values(s.tokens)
  if (tokens.filter((t) => t.auction).length >= LIVE_AUCTIONS) return
  const crowd = bots(s)
  const token = pick(
    r,
    tokens.filter((t) => crowd.includes(t.owner) && !t.auction && t.rank <= 10)
  )
  if (!token) return
  startAuction(s, token.owner, token.id, {
    kind: "timed", minimum: tidy(worth(s, stats, token) * 0.6), duration: int(r, 6, 40) * HOUR,
  }, at)
}

function recordFloors(s: MarketState, stats: Stats, at: number) {
  for (const slug of Object.keys(s.collections)) {
    const history = s.floors[slug]
    const last = history[history.length - 1]
    const { floor } = stats[slug]
    if (floor === null || (last && at - last.at < FLOOR_INTERVAL)) continue
    history.push({ at, price: floor })
    if (history.length > 200) history.shift()
  }
}

/** One step of the market: close what's due, then let one collector do one thing. */
export function tick(s: MarketState, at: number, r: Rng, withBots: boolean) {
  settleDue(s, at)
  const stats = computeStats(s, at)
  recordFloors(s, stats, at)
  if (!withBots) return
  try {
    act(s, stats, at, r)
    keepAuctionsGoing(s, stats, at, r)
  } catch (error) {
    // A bot trying something the rules don't allow just loses its turn.
    if (!(error instanceof MarketError)) throw error
  }
}
