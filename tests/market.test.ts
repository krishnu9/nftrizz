import { beforeEach, describe, expect, it } from "vitest"
import { renderSvg } from "@/lib/art/render"
import { TRAIT_TABLES, rollTraits } from "@/lib/art/traits"
import { tick } from "@/lib/market/bots"
import {
  DAY,
  HOUR,
  MINUTE,
  acceptOffer,
  buy,
  cancelAuction,
  cancelOffer,
  connect,
  createItem,
  list,
  makeOffer,
  minimumBid,
  mint,
  placeBid,
  settleDue,
  startAuction,
  unlist,
} from "@/lib/market/engine"
import { SOL, parseSol, splitSale } from "@/lib/market/money"
import { createMarket } from "@/lib/market/seed"
import { computeStats, dailyVolume } from "@/lib/market/stats"
import type { ArtStyle, MarketState, Token } from "@/lib/market/types"
import { createRng } from "@/lib/rng"

const NOW = Date.UTC(2026, 11, 28, 12)
const ME = "Me"

/** Every lamport: balances, plus escrow in open offers and leading bids. */
function supply(s: MarketState) {
  const balances = Object.values(s.accounts).reduce((sum, a) => sum + a.balance, 0)
  const offers = Object.values(s.offers).reduce((sum, o) => sum + o.price * o.quantity, 0)
  const bids = Object.values(s.tokens).reduce((sum, t) => sum + (t.auction?.bids[0]?.amount ?? 0), 0)
  return balances + offers + bids
}

let s: MarketState
const find = (test: (t: Token) => boolean) => Object.values(s.tokens).find(test)!
const mine = () => find((t) => t.owner === ME && !t.auction)
const listed = () => find((t) => !!t.listing && t.owner !== ME && t.listing.price < 20 * SOL)

beforeEach(() => {
  s = createMarket(NOW)
  connect(s, ME, NOW)
})

describe("seeded market", () => {
  it("is the same every time", () => {
    expect(createMarket(NOW)).toEqual(createMarket(NOW))
  })

  it("starts with a consistent market", () => {
    const stats = computeStats(s, NOW)
    for (const c of Object.values(s.collections)) {
      if (c.slug === "kiln") continue
      expect(stats[c.slug].floor).toBe(c.basePrice)
      expect(stats[c.slug].topOffer!).toBeLessThan(c.basePrice)
    }
    for (const a of s.activity) expect(a.at).toBeLessThanOrEqual(NOW)
    for (const a of Object.values(s.accounts)) expect(a.balance).toBeGreaterThanOrEqual(0)
    expect(new Set(s.activity.map((a) => a.id)).size).toBe(s.activity.length)
  })

  it("has each sale's seller match the previous owner", () => {
    const owner: Record<string, string> = {}
    for (const a of [...s.activity].reverse()) {
      if (a.type !== "sale" && a.type !== "mint") continue
      if (a.type === "sale") expect(a.from).toBe(owner[a.tokenId!])
      owner[a.tokenId!] = a.to!
    }
  })

  it("gives a first wallet some SOL and items, once", () => {
    expect(s.accounts[ME].balance).toBe(250 * SOL)
    expect(Object.values(s.tokens).filter((t) => t.owner === ME)).toHaveLength(3)
    s.me = null
    connect(s, "Another", NOW)
    expect(s.me).toBe(ME)
  })
})

describe("listings", () => {
  it("splits a sale between seller, creator and marketplace", () => {
    const token = listed()
    const { price } = token.listing!
    const seller = token.owner
    const royaltyBps = s.collections[token.slug].royaltyBps
    const before = { me: s.accounts[ME].balance, seller: s.accounts[seller].balance, supply: supply(s) }
    buy(s, ME, [{ id: token.id, price }], NOW)
    expect(token.owner).toBe(ME)
    expect(token.listing).toBeUndefined()
    expect(s.accounts[ME].balance).toBe(before.me - price)
    expect(s.accounts[seller].balance).toBe(before.seller + splitSale(price, royaltyBps).proceeds)
    expect(supply(s)).toBe(before.supply)
  })

  it("buys all of a cart or none of it", () => {
    const [a, b] = Object.values(s.tokens).filter((t) => t.listing && t.slug === "critterbyte")
    const cart = [a, b].map((t) => ({ id: t.id, price: t.listing!.price }))
    unlist(s, b.owner, b.id, NOW)
    const before = structuredClone(s)
    expect(() => buy(s, ME, cart, NOW)).toThrow("no longer for sale")
    expect(s).toEqual(before)
  })

  it("refuses a price that changed, a duplicate, your own item and too little SOL", () => {
    const token = listed()
    const { price } = token.listing!
    expect(() => buy(s, ME, [{ id: token.id, price: price - 1 }], NOW)).toThrow("is now")
    expect(() => buy(s, ME, [{ id: token.id, price }, { id: token.id, price }], NOW)).toThrow("twice")
    expect(() => buy(s, token.owner, [{ id: token.id, price }], NOW)).toThrow("already own")
    s.accounts[ME].balance = 0
    expect(() => buy(s, ME, [{ id: token.id, price }], NOW)).toThrow("You need")
  })

  it("only lets the owner list", () => {
    expect(() => list(s, ME, [{ id: listed().id, price: SOL }], NOW)).toThrow("don't own")
    expect(() => list(s, ME, [{ id: mine().id, price: 0 }], NOW)).toThrow("above zero")
  })
})

describe("offers", () => {
  const offer = (over: Partial<Parameters<typeof makeOffer>[2]> = {}) =>
    makeOffer(
      s,
      ME,
      { slug: "critterbyte", scope: { type: "collection" }, price: 2 * SOL, quantity: 2, expiresAt: NOW + DAY, ...over },
      NOW
    )

  it("holds the full amount and gives it back on cancel", () => {
    const id = offer()
    expect(s.accounts[ME].balance).toBe(246 * SOL)
    cancelOffer(s, ME, id)
    expect(s.accounts[ME].balance).toBe(250 * SOL)
  })

  it("fills one at a time", () => {
    const id = offer()
    const total = supply(s)
    for (let left = 1; left >= 0; left--) {
      const token = find((t) => t.slug === "critterbyte" && t.owner !== ME && !t.auction)
      acceptOffer(s, token.owner, id, token.id, NOW)
      expect(token.owner).toBe(ME)
      expect(s.offers[id]?.quantity ?? 0).toBe(left)
    }
    expect(supply(s)).toBe(total)
  })

  it("only fills a trait offer with that trait", () => {
    const id = offer({ scope: { type: "trait", trait: "Body", value: "Moss" }, quantity: 1 })
    const wrong = find((t) => t.slug === "critterbyte" && t.owner !== ME && t.traits.Body !== "Moss")
    expect(() => acceptOffer(s, wrong.owner, id, wrong.id, NOW)).toThrow("doesn't cover")
  })

  it("refunds on expiry", () => {
    offer()
    settleDue(s, NOW + DAY)
    expect(s.accounts[ME].balance).toBe(250 * SOL)
  })

  it("refunds your offer on an item when you buy it outright", () => {
    const token = listed()
    offer({ slug: token.slug, scope: { type: "item", tokenId: token.id }, price: SOL, quantity: 1 })
    const { price } = token.listing!
    buy(s, ME, [{ id: token.id, price }], NOW)
    expect(s.accounts[ME].balance).toBe(250 * SOL - price)
  })
})

describe("auctions", () => {
  const other = () => Object.keys(s.accounts).find((a) => a !== ME && s.accounts[a].balance > 1000 * SOL)!

  it("starts a reserve auction's clock on the first bid and pays out at the end", () => {
    const token = mine()
    const total = supply(s)
    startAuction(s, ME, token.id, { kind: "reserve", minimum: 5 * SOL, duration: 0 }, NOW)
    expect(token.auction!.endsAt).toBeNull()
    expect(() => placeBid(s, other(), token.id, 4 * SOL, NOW)).toThrow("at least 5 SOL")
    placeBid(s, other(), token.id, 5 * SOL, NOW)
    expect(token.auction!.endsAt).toBe(NOW + DAY)
    expect(minimumBid(token)).toBe(5.5 * SOL)
    expect(() => cancelAuction(s, ME, token.id, NOW)).toThrow("can't be cancelled")
    settleDue(s, NOW + DAY)
    expect(token.owner).toBe(other())
    expect(token.auction).toBeUndefined()
    expect(supply(s)).toBe(total)
  })

  it("refunds whoever is outbid and only charges the difference on a raise", () => {
    const token = find((t) => t.auction?.kind === "timed" && t.slug === "orbital-post")
    const first = minimumBid(token)
    placeBid(s, ME, token.id, first, NOW)
    const raised = minimumBid(token)
    placeBid(s, ME, token.id, raised, NOW)
    expect(s.accounts[ME].balance).toBe(250 * SOL - raised)
    const rival = Object.keys(s.accounts).find((a) => a !== ME && a !== token.owner && s.accounts[a].balance > 1000 * SOL)!
    placeBid(s, rival, token.id, minimumBid(token), NOW)
    expect(s.accounts[ME].balance).toBe(250 * SOL)
    expect(s.notices[0].kind).toBe("outbid")
  })

  it("extends when a bid lands in the last five minutes", () => {
    const token = find((t) => t.auction?.kind === "timed" && t.owner !== ME && t.slug === "orbital-post")
    const at = token.auction!.endsAt! - MINUTE
    placeBid(s, ME, token.id, minimumBid(token), at)
    expect(token.auction!.endsAt).toBe(at + 5 * MINUTE)
  })
})

describe("minting", () => {
  it("mints within the wallet limit while a phase is open", () => {
    const ids = mint(s, ME, "paper-moths", 3, NOW)
    expect(ids.map((id) => s.tokens[id].owner)).toEqual([ME, ME, ME])
    expect(() => mint(s, ME, "paper-moths", 3, NOW)).toThrow("limit is 5")
    expect(() => mint(s, ME, "kiln", 1, NOW)).toThrow("isn't open")
    expect(mint(s, ME, "kiln", 1, NOW + 27 * HOUR)).toEqual(["kiln-1"])
  })

  it("never goes past the supply", () => {
    s.drops["paper-moths"].minted = 119
    expect(() => mint(s, ME, "paper-moths", 2, NOW)).toThrow("Only 1 left")
  })

  it("creates items in your own collections only", () => {
    const base = { name: "First", description: "", traits: {}, art: { style: "kiln" as const, seed: 4 } }
    const id = createItem(s, ME, { ...base, collection: { name: "My Things", royaltyBps: 500 } }, NOW)
    expect(id).toBe("my-things-1")
    expect(createItem(s, ME, { ...base, collection: { slug: "my-things" } }, NOW)).toBe("my-things-2")
    expect(() => createItem(s, ME, { ...base, collection: { name: "my things!", royaltyBps: 0 } }, NOW)).toThrow("taken")
    expect(() => createItem(s, ME, { ...base, collection: { slug: "rizzlers" } }, NOW)).toThrow("your own")
  })
})

describe("a week of simulated trading", () => {
  it("keeps every lamport accounted for and prices sane", () => {
    const r = createRng(7)
    const total = supply(s)
    const token = mine()
    const start = computeStats(s, NOW)
    list(s, ME, [{ id: token.id, price: start[token.slug].floor! }], NOW)
    for (let i = 1; i <= 2000; i++) tick(s, NOW + i * 5 * MINUTE, r, true)
    expect(supply(s)).toBe(total)
    for (const a of Object.values(s.accounts)) expect(a.balance).toBeGreaterThanOrEqual(0)
    expect(token.owner).not.toBe(ME)
    const end = computeStats(s, NOW + 7 * DAY)
    for (const slug of Object.keys(start)) {
      if (!start[slug].floor) continue
      const ratio = (end[slug].floor ?? 0) / start[slug].floor!
      expect(ratio, slug).toBeGreaterThan(0.4)
      expect(ratio, slug).toBeLessThan(2.5)
    }
  })
})

describe("helpers", () => {
  it("parses typed prices", () => {
    expect(parseSol("1.5")).toBe(1.5 * SOL)
    for (const bad of ["", ".", "0", "-1", "1e3", "abc", "1.2.3"]) expect(parseSol(bad)).toBeNull()
  })

  it("buckets daily volume to match the monthly total", () => {
    const days = dailyVolume(s, "rizzlers", 30, NOW)
    const sum = days.reduce((n, d) => n + d.sales, 0)
    expect(sum).toBe(computeStats(s, NOW)["rizzlers"].sales.month)
  })

  it("draws every trait of every style", () => {
    for (const [style, table] of Object.entries(TRAIT_TABLES)) {
      for (const [trait, options] of Object.entries(table)) {
        for (const [value] of options) {
          const traits = { ...rollTraits(style as ArtStyle, createRng(1)), [trait]: value }
          const svg = renderSvg(style as ArtStyle, traits, 1)
          expect(svg, `${style} ${trait} ${value}`).not.toMatch(/undefined|NaN/)
        }
      }
    }
  })
})
