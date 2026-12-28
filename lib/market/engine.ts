/**
 * The marketplace rules. Every function changes the state it is given and throws a
 * MarketError, before changing anything, when the action isn't allowed. The store runs
 * them inside immer, so the UI only ever sees complete updates.
 */
import { createRng, hash } from "@/lib/rng"
import { rollTraits } from "@/lib/art/traits"
import { SOL, formatSol, splitSale } from "./money"
import type {
  Activity,
  Address,
  ArtStyle,
  Collection,
  Drop,
  Lamports,
  MarketState,
  Notice,
  Offer,
  OfferScope,
  Token,
  Traits,
} from "./types"

export class MarketError extends Error {}

export const TREASURY: Address = "RizzTreasury1111111111111111111111111111111"
export const MINUTE = 60_000
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR
export const RESERVE_DURATION = DAY
export const EXTENSION_WINDOW = 5 * MINUTE
export const FAUCET_AMOUNT = 100 * SOL
const STARTING_BALANCE = 250 * SOL
const MAX_ACTIVITY = 3000

const fail = (message: string): never => {
  throw new MarketError(message)
}

function assertPrice(price: Lamports) {
  if (!Number.isSafeInteger(price) || price <= 0) fail("Enter a price above zero.")
}

function getToken(s: MarketState, id: string): Token {
  return s.tokens[id] ?? fail("That item doesn't exist.")
}

function debit(s: MarketState, who: Address, amount: Lamports) {
  const account = s.accounts[who] ?? fail("Connect a wallet first.")
  if (account.balance < amount) {
    fail(`You need ${formatSol(amount)} SOL but have ${formatSol(account.balance)} SOL.`)
  }
  account.balance -= amount
}

function credit(s: MarketState, who: Address, amount: Lamports) {
  s.accounts[who].balance += amount
}

const newId = (s: MarketState) => (s.nextId++).toString(36)

function log(s: MarketState, entry: Omit<Activity, "id">) {
  s.activity.unshift({ id: newId(s), ...entry })
  if (s.activity.length > MAX_ACTIVITY) s.activity.length = MAX_ACTIVITY
}

function notify(
  s: MarketState,
  who: Address,
  kind: Notice["kind"],
  text: string,
  href: string,
  at: number
) {
  if (who !== s.wallet) return
  s.notices.unshift({ id: newId(s), kind, text, href, at, read: false })
  if (s.notices.length > 50) s.notices.length = 50
}

const itemHref = (id: string) => `/item/${id}`

/** Hand a token over. The buyer's payment must already be taken from a balance or escrow. */
function settleSale(s: MarketState, token: Token, buyer: Address, price: Lamports, at: number) {
  const seller = token.owner
  const collection = s.collections[token.slug]
  const { fee, royalty, proceeds } = splitSale(price, collection.royaltyBps)
  credit(s, seller, proceeds)
  credit(s, collection.creator, royalty)
  credit(s, TREASURY, fee)
  token.owner = buyer
  token.lastSale = price
  delete token.listing
  delete token.auction
  log(s, { type: "sale", slug: token.slug, tokenId: token.id, from: seller, to: buyer, price, at })

  // The new owner may have had an open offer on the item they just got.
  for (const offer of Object.values(s.offers)) {
    if (
      offer.bidder === buyer &&
      offer.scope.type === "item" &&
      offer.scope.tokenId === token.id
    ) {
      closeOffer(s, offer)
    }
  }
}

// Fixed-price listings

export function list(
  s: MarketState,
  seller: Address,
  items: { id: string; price: Lamports }[],
  at: number
) {
  if (items.length === 0) fail("Choose at least one item to list.")
  for (const { id, price } of items) {
    assertPrice(price)
    const token = getToken(s, id)
    if (token.owner !== seller) fail(`You don't own ${token.name}.`)
    if (token.auction) fail(`${token.name} is up for auction.`)
  }
  for (const { id, price } of items) {
    const token = s.tokens[id]
    token.listing = { price, at }
    log(s, { type: "list", slug: token.slug, tokenId: id, from: seller, price, at })
  }
}

export function unlist(s: MarketState, seller: Address, id: string, at: number) {
  const token = getToken(s, id)
  if (token.owner !== seller) fail("You don't own this item.")
  if (!token.listing) fail("This item isn't listed.")
  delete token.listing
  log(s, { type: "delist", slug: token.slug, tokenId: id, from: seller, at })
}

/** Buy one or many at the prices the buyer saw. Either everything goes through or nothing does. */
export function buy(
  s: MarketState,
  buyer: Address,
  items: { id: string; price: Lamports }[],
  at: number
) {
  if (items.length === 0) fail("Your cart is empty.")
  if (new Set(items.map((i) => i.id)).size !== items.length) fail("An item is in the cart twice.")
  let total = 0
  for (const { id, price } of items) {
    const token = getToken(s, id)
    if (!token.listing) return fail(`${token.name} is no longer for sale.`)
    if (token.owner === buyer) fail(`You already own ${token.name}.`)
    if (token.listing.price !== price) {
      fail(`${token.name} is now ${formatSol(token.listing.price)} SOL.`)
    }
    total += price
  }
  debit(s, buyer, total)
  for (const { id, price } of items) {
    const token = s.tokens[id]
    const seller = token.owner
    settleSale(s, token, buyer, price, at)
    notify(s, seller, "sold", `${token.name} sold for ${formatSol(price)} SOL`, itemHref(id), at)
  }
}

// Offers

export function offerMatches(offer: Offer, token: Token): boolean {
  if (offer.slug !== token.slug) return false
  switch (offer.scope.type) {
    case "item":
      return offer.scope.tokenId === token.id
    case "trait":
      return token.traits[offer.scope.trait] === offer.scope.value
    case "collection":
      return true
  }
}

function closeOffer(s: MarketState, offer: Offer) {
  credit(s, offer.bidder, offer.price * offer.quantity)
  delete s.offers[offer.id]
}

export function makeOffer(
  s: MarketState,
  bidder: Address,
  input: {
    slug: string
    scope: OfferScope
    price: Lamports
    quantity: number
    expiresAt: number
  },
  at: number
): string {
  const { slug, scope, price, quantity, expiresAt } = input
  assertPrice(price)
  if (!s.collections[slug]) fail("That collection doesn't exist.")
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
    fail("Choose a quantity from 1 to 50.")
  }
  if (expiresAt <= at) fail("Choose an expiry in the future.")
  let tokenId: string | undefined
  if (scope.type === "item") {
    const token = getToken(s, scope.tokenId)
    if (token.slug !== slug) fail("That item is in another collection.")
    if (token.owner === bidder) fail("You already own this item.")
    if (token.auction) fail("This item is up for auction. Place a bid instead.")
    if (quantity !== 1) fail("An offer on one item can only be for one.")
    tokenId = token.id
  }
  debit(s, bidder, price * quantity)
  const id = `o${newId(s)}`
  s.offers[id] = { id, slug, scope, bidder, price, quantity, at, expiresAt }
  log(s, { type: "offer", slug, tokenId, from: bidder, price, at })
  if (tokenId) {
    const token = s.tokens[tokenId]
    notify(
      s,
      token.owner,
      "offer",
      `${formatSol(price)} SOL offer on ${token.name}`,
      itemHref(tokenId),
      at
    )
  }
  return id
}

export function cancelOffer(s: MarketState, bidder: Address, id: string) {
  const offer = s.offers[id] ?? fail("That offer is no longer open.")
  if (offer.bidder !== bidder) fail("That isn't your offer.")
  closeOffer(s, offer)
}

export function acceptOffer(
  s: MarketState,
  seller: Address,
  offerId: string,
  tokenId: string,
  at: number
) {
  const offer = s.offers[offerId] ?? fail("That offer is no longer open.")
  const token = getToken(s, tokenId)
  if (offer.expiresAt <= at) fail("That offer has expired.")
  if (token.owner !== seller) fail("You don't own this item.")
  if (offer.bidder === seller) fail("You can't accept your own offer.")
  if (token.auction) fail("This item is up for auction.")
  if (!offerMatches(offer, token)) fail("That offer doesn't cover this item.")
  // Take one unit out of escrow. settleSale pays it to the seller.
  offer.quantity -= 1
  if (offer.quantity === 0) delete s.offers[offerId]
  settleSale(s, token, offer.bidder, offer.price, at)
  notify(
    s,
    offer.bidder,
    "accepted",
    `Your ${formatSol(offer.price)} SOL offer got you ${token.name}`,
    itemHref(tokenId),
    at
  )
}

// Auctions

export function startAuction(
  s: MarketState,
  seller: Address,
  id: string,
  input: { kind: "reserve" | "timed"; minimum: Lamports; duration: number },
  at: number
) {
  const token = getToken(s, id)
  assertPrice(input.minimum)
  if (token.owner !== seller) fail("You don't own this item.")
  if (token.auction) fail("This item is already up for auction.")
  if (input.kind === "timed" && input.duration < HOUR) fail("Auctions run for at least an hour.")
  delete token.listing
  token.auction = {
    kind: input.kind,
    minimum: input.minimum,
    startedAt: at,
    endsAt: input.kind === "timed" ? at + input.duration : null,
    bids: [],
  }
  log(s, { type: "auction", slug: token.slug, tokenId: id, from: seller, price: input.minimum, at })
}

export function cancelAuction(s: MarketState, seller: Address, id: string, at: number) {
  const token = getToken(s, id)
  if (token.owner !== seller) fail("You don't own this item.")
  if (!token.auction) return fail("This item isn't up for auction.")
  if (token.auction.bids.length > 0) fail("An auction with bids can't be cancelled.")
  delete token.auction
  log(s, { type: "delist", slug: token.slug, tokenId: id, from: seller, at })
}

/** The opening bid is the minimum. After that each bid must beat the last by 10%. */
export function minimumBid(token: Token): Lamports {
  const auction = token.auction
  if (!auction) return 0
  if (auction.bids.length === 0) return auction.minimum
  return Math.ceil((auction.bids[0].amount * 1.1) / 10_000_000) * 10_000_000
}

export function placeBid(
  s: MarketState,
  bidder: Address,
  id: string,
  amount: Lamports,
  at: number
) {
  const token = getToken(s, id)
  const auction = token.auction
  if (!auction) return fail("This item isn't up for auction.")
  if (auction.endsAt !== null && auction.endsAt <= at) fail("This auction has ended.")
  if (token.owner === bidder) fail("You can't bid on your own auction.")
  assertPrice(amount)
  const minimum = minimumBid(token)
  if (amount < minimum) fail(`The next bid must be at least ${formatSol(minimum)} SOL.`)

  const previous = auction.bids[0]
  // Raising your own bid only needs the difference.
  const held = previous?.bidder === bidder ? previous.amount : 0
  debit(s, bidder, amount - held)
  if (previous && previous.bidder !== bidder) {
    credit(s, previous.bidder, previous.amount)
    notify(
      s,
      previous.bidder,
      "outbid",
      `You were outbid on ${token.name}. It's now ${formatSol(amount)} SOL`,
      itemHref(id),
      at
    )
  }
  auction.bids.unshift({ bidder, amount, at })
  if (auction.endsAt === null) auction.endsAt = at + RESERVE_DURATION
  else if (auction.endsAt - at < EXTENSION_WINDOW) auction.endsAt = at + EXTENSION_WINDOW
  log(s, { type: "bid", slug: token.slug, tokenId: id, from: bidder, price: amount, at })
  notify(
    s,
    token.owner,
    "bid",
    `${formatSol(amount)} SOL bid on ${token.name}`,
    itemHref(id),
    at
  )
}

// Minting

/** Rarity is the sum of 1 / frequency over a token's traits. Rank 1 is the rarest. */
export function rankCollection(s: MarketState, slug: string) {
  const tokens = Object.values(s.tokens).filter((t) => t.slug === slug)
  const counts: Record<string, number> = {}
  const key = (trait: string, value: string) => `${trait}\u0000${value}`
  for (const t of tokens) {
    for (const [trait, value] of Object.entries(t.traits)) {
      counts[key(trait, value)] = (counts[key(trait, value)] ?? 0) + 1
    }
  }
  const score = (t: Token) =>
    Object.entries(t.traits).reduce((sum, [k, v]) => sum + tokens.length / counts[key(k, v)], 0)
  tokens
    .map((t) => ({ t, score: score(t) }))
    .sort((a, b) => b.score - a.score || a.t.number - b.t.number)
    .forEach(({ t }, i) => {
      t.rank = i + 1
    })
}

export function addToken(
  s: MarketState,
  collection: Collection,
  input: {
    number: number
    owner: Address
    mintedAt: number
    name?: string
    description?: string
    traits?: Traits
    seed?: number
    style?: ArtStyle
    image?: string
  }
): Token {
  const id = `${collection.slug}-${input.number}`
  const seed = input.seed ?? hash(id)
  const style = input.image ? undefined : (input.style ?? collection.style)
  const token: Token = {
    id,
    slug: collection.slug,
    number: input.number,
    name: input.name ?? `${collection.name} #${input.number}`,
    traits: input.traits ?? (style ? rollTraits(style, createRng(seed)) : {}),
    seed,
    owner: input.owner,
    rank: 0,
    mintedAt: input.mintedAt,
  }
  if (style) token.style = style
  if (input.image) token.image = input.image
  if (input.description) token.description = input.description
  s.tokens[id] = token
  return token
}

export function activePhase(drop: Drop, at: number) {
  return drop.phases.find((p) => p.startsAt <= at && at < p.endsAt)
}

export function mint(
  s: MarketState,
  who: Address,
  slug: string,
  quantity: number,
  at: number
): string[] {
  const drop = s.drops[slug] ?? fail("That drop doesn't exist.")
  const phase = activePhase(drop, at)
  if (!phase) return fail("Minting isn't open right now.")
  if (!Number.isInteger(quantity) || quantity < 1) fail("Choose how many to mint.")
  if (drop.minted + quantity > drop.supply) {
    fail(drop.minted >= drop.supply ? "Sold out." : `Only ${drop.supply - drop.minted} left.`)
  }
  const already = drop.mintedBy[who] ?? 0
  if (already + quantity > phase.perWallet) fail(`The limit is ${phase.perWallet} per wallet.`)
  debit(s, who, phase.price * quantity)
  const collection = s.collections[slug]
  credit(s, collection.creator, phase.price * quantity)
  drop.mintedBy[who] = already + quantity
  const ids: string[] = []
  for (let i = 0; i < quantity; i++) {
    drop.minted += 1
    const token = addToken(s, collection, { number: drop.minted, owner: who, mintedAt: at })
    token.lastSale = phase.price
    ids.push(token.id)
    log(s, {
      type: "mint",
      slug,
      tokenId: token.id,
      from: collection.creator,
      to: who,
      price: phase.price,
      at,
    })
  }
  rankCollection(s, slug)
  return ids
}

export function slugify(name: string) {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
}

export function createItem(
  s: MarketState,
  creator: Address,
  input: {
    name: string
    description: string
    traits: Traits
    /** An existing collection of yours, or the name of a new one. */
    collection: { slug: string } | { name: string; royaltyBps: number }
    art: { image: string } | { style: ArtStyle; seed: number }
  },
  at: number
): string {
  const name = input.name.trim()
  if (!name) fail("Give the item a name.")
  if (!s.accounts[creator]) fail("Connect a wallet first.")
  let collection: Collection
  if ("slug" in input.collection) {
    collection = s.collections[input.collection.slug] ?? fail("That collection doesn't exist.")
    if (collection.creator !== creator || !collection.userMade) {
      fail("You can only add to your own collections.")
    }
  } else {
    const { royaltyBps } = input.collection
    const title = input.collection.name.trim()
    const slug = slugify(title)
    if (!slug) fail("Give the collection a name with letters or numbers.")
    if (s.collections[slug]) fail("That collection name is taken.")
    if (!Number.isInteger(royaltyBps) || royaltyBps < 0 || royaltyBps > 1000) {
      fail("Royalties can be 0% to 10%.")
    }
    collection = {
      slug,
      name: title,
      creator,
      description: "",
      category: "Collectibles",
      royaltyBps,
      verified: false,
      createdAt: at,
      basePrice: SOL,
      userMade: true,
    }
    s.collections[slug] = collection
    s.floors[slug] = []
  }
  const number =
    1 +
    Object.values(s.tokens).reduce(
      (max, t) => (t.slug === collection.slug ? Math.max(max, t.number) : max),
      0
    )
  const token = addToken(s, collection, {
    number,
    owner: creator,
    mintedAt: at,
    name,
    description: input.description.trim(),
    traits: input.traits,
    ...input.art,
  })
  rankCollection(s, collection.slug)
  log(s, {
    type: "mint",
    slug: collection.slug,
    tokenId: token.id,
    from: creator,
    to: creator,
    at,
  })
  return token.id
}

// Wallet

export function connect(s: MarketState, newAddress: Address, at: number) {
  if (s.wallet) {
    s.me = s.wallet
    return
  }
  s.accounts[newAddress] = { address: newAddress, name: "You", balance: STARTING_BALANCE }
  s.me = newAddress
  s.wallet = newAddress
  const gifts = Object.values(s.tokens).filter((t) => t.owner === TREASURY)
  for (const token of gifts) token.owner = newAddress
  notify(
    s,
    newAddress,
    "welcome",
    `Welcome! You have 250 play SOL and ${gifts.length} items to start with`,
    `/profile/${newAddress}`,
    at
  )
}

export function faucet(s: MarketState, who: Address) {
  if (!s.accounts[who]) fail("Connect a wallet first.")
  credit(s, who, FAUCET_AMOUNT)
}

export function rename(s: MarketState, who: Address, name: string, bio: string) {
  const account = s.accounts[who] ?? fail("Connect a wallet first.")
  const trimmed = name.trim()
  if (trimmed.length < 2 || trimmed.length > 24) fail("Names are 2 to 24 characters.")
  account.name = trimmed
  account.bio = bio.trim().slice(0, 160)
}

// Time passing

/** Close auctions and offers whose time is up. Safe to call as often as you like. */
export function settleDue(s: MarketState, at: number): boolean {
  let changed = false
  for (const token of Object.values(s.tokens)) {
    const auction = token.auction
    if (!auction || auction.endsAt === null || auction.endsAt > at) continue
    changed = true
    const top = auction.bids[0]
    const seller = token.owner
    const endedAt = auction.endsAt
    if (!top) {
      delete token.auction
      notify(s, seller, "ended", `The auction for ${token.name} ended without bids`, itemHref(token.id), endedAt)
      continue
    }
    settleSale(s, token, top.bidder, top.amount, endedAt)
    const price = formatSol(top.amount)
    notify(s, seller, "sold", `${token.name} sold at auction for ${price} SOL`, itemHref(token.id), endedAt)
    notify(s, top.bidder, "won", `You won ${token.name} for ${price} SOL`, itemHref(token.id), endedAt)
  }
  for (const offer of Object.values(s.offers)) {
    if (offer.expiresAt <= at) {
      closeOffer(s, offer)
      changed = true
    }
  }
  if (changed) s.activity.sort((a, b) => b.at - a.at)
  return changed
}
