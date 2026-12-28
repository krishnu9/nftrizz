import { DAY, offerMatches } from "./engine"
import { toSol } from "./money"
import type { Address, Lamports, MarketState, Offer, Token } from "./types"

export type CollectionStats = {
  items: number
  floor: Lamports | null
  listed: number
  owners: number
  topOffer: Lamports | null
  volume: { day: Lamports; week: Lamports; month: Lamports }
  sales: { day: number; week: number; month: number }
  /** Floor change as a fraction. Null when there's nothing to compare with. */
  change: { day: number | null; week: number | null; month: number | null }
}

export type Range = "day" | "week" | "month"
export const RANGE_MS: Record<Range, number> = { day: DAY, week: 7 * DAY, month: 30 * DAY }
const RANGES: Range[] = ["day", "week", "month"]

export function computeStats(s: MarketState, now: number): Record<string, CollectionStats> {
  const all: Record<string, CollectionStats> = {}
  const owners: Record<string, Set<Address>> = {}
  for (const slug of Object.keys(s.collections)) {
    owners[slug] = new Set()
    all[slug] = {
      items: 0, floor: null, listed: 0, owners: 0, topOffer: null,
      volume: { day: 0, week: 0, month: 0 },
      sales: { day: 0, week: 0, month: 0 },
      change: { day: null, week: null, month: null },
    }
  }
  for (const t of Object.values(s.tokens)) {
    const stats = all[t.slug]
    stats.items++
    owners[t.slug].add(t.owner)
    if (t.listing) {
      stats.listed++
      if (stats.floor === null || t.listing.price < stats.floor) stats.floor = t.listing.price
    }
  }
  for (const o of Object.values(s.offers)) {
    if (o.scope.type !== "collection") continue
    const stats = all[o.slug]
    if (stats.topOffer === null || o.price > stats.topOffer) stats.topOffer = o.price
  }
  for (const a of s.activity) {
    if (a.type !== "sale" || !a.price) continue
    for (const range of RANGES) {
      if (a.at >= now - RANGE_MS[range]) {
        all[a.slug].volume[range] += a.price
        all[a.slug].sales[range]++
      }
    }
  }
  for (const [slug, stats] of Object.entries(all)) {
    stats.owners = owners[slug].size
    if (stats.floor === null) continue
    for (const range of RANGES) {
      const past = s.floors[slug].findLast((p) => p.at <= now - RANGE_MS[range])
      if (past) stats.change[range] = stats.floor / past.price - 1
    }
  }
  return all
}

let cached: { state: MarketState; stats: Record<string, CollectionStats> } | undefined

/** Stats for every collection, computed once per stored market state. */
export function getStats(s: MarketState) {
  if (cached?.state !== s) cached = { state: s, stats: computeStats(s, Date.now()) }
  return cached.stats
}

export function collectionTokens(s: MarketState, slug: string): Token[] {
  return Object.values(s.tokens).filter((t) => t.slug === slug)
}

/** Open offers that would buy this token, best first. */
export function offersFor(s: MarketState, token: Token): Offer[] {
  return Object.values(s.offers)
    .filter((o) => offerMatches(o, token) && o.bidder !== token.owner)
    .sort((a, b) => b.price - a.price || a.at - b.at)
}

/** What a token would roughly fetch: the floor, or the last sale when nothing is listed. */
export function estimate(s: MarketState, token: Token): Lamports {
  return getStats(s)[token.slug].floor ?? token.lastSale ?? 0
}

export function traitCounts(tokens: Token[]): Record<string, Record<string, number>> {
  const counts: Record<string, Record<string, number>> = {}
  for (const t of tokens) {
    for (const [trait, value] of Object.entries(t.traits)) {
      counts[trait] ??= {}
      counts[trait][value] = (counts[trait][value] ?? 0) + 1
    }
  }
  return counts
}

/** Daily volume and sale count, oldest day first. */
export function dailyVolume(s: MarketState, slug: string, days: number, now: number) {
  const out = Array.from({ length: days }, (_, i) => ({
    at: now - (days - 1 - i) * DAY,
    volume: 0,
    sales: 0,
  }))
  for (const a of s.activity) {
    if (a.type !== "sale" || a.slug !== slug || !a.price) continue
    const i = days - 1 - Math.floor((now - a.at) / DAY)
    if (i < 0 || i >= days) continue
    out[i].volume += toSol(a.price)
    out[i].sales++
  }
  return out
}
