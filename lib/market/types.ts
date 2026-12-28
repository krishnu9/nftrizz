/** All money is in lamports (integers). 1 SOL = 1,000,000,000 lamports. */
export type Lamports = number
export type Address = string
export type Traits = Record<string, string>

export type Account = {
  address: Address
  name: string
  bio?: string
  balance: Lamports
}

export type ArtStyle =
  | "rizzlers"
  | "tides"
  | "blocks"
  | "ribbons"
  | "garden"
  | "monuments"
  | "critters"
  | "stamps"
  | "moths"
  | "kiln"

export type Collection = {
  slug: string
  name: string
  creator: Address
  description: string
  category: "Characters" | "Generative" | "Architecture" | "Collectibles"
  /** Absent for collections made of uploaded images. */
  style?: ArtStyle
  royaltyBps: number
  verified: boolean
  createdAt: number
  basePrice: Lamports
  /** Made in the Create page rather than seeded. */
  userMade?: boolean
}

export type Bid = { bidder: Address; amount: Lamports; at: number }

export type Auction = {
  kind: "reserve" | "timed"
  minimum: Lamports
  startedAt: number
  /** Null until a reserve auction gets its first bid. */
  endsAt: number | null
  bids: Bid[]
}

export type Token = {
  id: string
  slug: string
  number: number
  name: string
  description?: string
  traits: Traits
  seed: number
  style?: ArtStyle
  image?: string
  owner: Address
  rank: number
  mintedAt: number
  listing?: { price: Lamports; at: number }
  auction?: Auction
  lastSale?: Lamports
}

export type OfferScope =
  | { type: "item"; tokenId: string }
  | { type: "collection" }
  | { type: "trait"; trait: string; value: string }

/** The full amount (price × quantity) is held in escrow while an offer is open. */
export type Offer = {
  id: string
  slug: string
  scope: OfferScope
  bidder: Address
  price: Lamports
  quantity: number
  at: number
  expiresAt: number
}

export type ActivityType = "sale" | "mint" | "list" | "delist" | "offer" | "bid" | "auction"

export type Activity = {
  id: string
  type: ActivityType
  slug: string
  tokenId?: string
  from: Address
  to?: Address
  price?: Lamports
  at: number
}

export type DropPhase = {
  name: string
  price: Lamports
  startsAt: number
  endsAt: number
  perWallet: number
}

export type Drop = {
  slug: string
  supply: number
  minted: number
  phases: DropPhase[]
  /** Mints per wallet, keyed by address. */
  mintedBy: Record<Address, number>
}

export type Notice = {
  id: string
  kind: "sold" | "outbid" | "won" | "offer" | "accepted" | "bid" | "welcome" | "ended"
  text: string
  href: string
  at: number
  read: boolean
}

export type MarketState = {
  version: number
  me: Address | null
  /** The wallet made in this browser. Survives disconnecting. */
  wallet: Address | null
  accounts: Record<Address, Account>
  collections: Record<string, Collection>
  tokens: Record<string, Token>
  offers: Record<string, Offer>
  activity: Activity[]
  floors: Record<string, { at: number; price: Lamports }[]>
  drops: Record<string, Drop>
  favorites: string[]
  notices: Notice[]
  nextId: number
}
