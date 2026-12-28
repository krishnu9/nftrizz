"use client"

import { Share2 } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"
import { ActivityTable } from "@/components/activity-table"
import { Art, Countdown, Empty, FavoriteButton, Person, Sol, Verified } from "@/components/bits"
import { Chart } from "@/components/charts"
import { OffersTable } from "@/components/offers-table"
import { TokenCard, TokenGrid } from "@/components/token-card"
import { ListDialog, OfferDialog } from "@/components/trade-dialogs"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { PriceInput } from "@/components/ui/input"
import { buy, cancelAuction, minimumBid, placeBid, unlist } from "@/lib/market/engine"
import { formatSol, parseSol, toSol } from "@/lib/market/money"
import { collectionTokens, getStats, offersFor, traitCounts } from "@/lib/market/stats"
import { act, useMarket, useStore } from "@/lib/market/store"
import type { Token } from "@/lib/market/types"
import { formatDateTime, timeAgo, useNow } from "@/lib/time"

export function ItemView({ id }: { id: string }) {
  const s = useMarket()
  const token = s.tokens[id]
  if (!token) {
    return (
      <div className="page pt-16">
        <Empty title="Item not found" action={<Button asChild><Link href="/collections">Browse collections</Link></Button>}>
          It may not be minted yet, or it was made in another browser.
        </Empty>
      </div>
    )
  }
  const collection = s.collections[token.slug]
  const siblings = collectionTokens(s, token.slug)
  const counts = traitCounts(siblings)
  const history = s.activity.filter((a) => a.tokenId === id)
  const sales = history.filter((a) => (a.type === "sale" || a.type === "mint") && a.price).reverse()
  const more = siblings.filter((t) => t.id !== id && (t.listing || t.auction)).slice(0, 6)

  return (
    <div className="page pt-6">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
        <div className="lg:sticky lg:top-22 lg:self-start">
          <Art token={token} className="mx-auto max-w-[calc(100dvh-8rem)] rounded-2xl" />
        </div>
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Link href={`/collection/${token.slug}`} className="text-primary font-semibold hover:underline">{collection.name} <Verified collection={collection} /></Link>
              <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-5xl">{token.name}</h1>
            </div>
            <div className="flex shrink-0">
              <FavoriteButton id={id} className="hover:bg-surface size-10 [&_svg]:size-5" />
              <Button
                variant="ghost" size="icon" aria-label="Copy link"
                onClick={() => navigator.clipboard.writeText(location.href).then(() => toast("Link copied"), () => toast.error("Couldn't copy the link"))}
              >
                <Share2 className="!size-5" />
              </Button>
            </div>
          </div>
          <div className="text-muted-foreground mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <span>Owned by <Person address={token.owner} className="text-foreground font-semibold" /></span>
            <span>Made by <Person address={collection.creator} className="text-foreground font-semibold" /></span>
            {Object.keys(token.traits).length > 0 && <span className="tabular-nums">Rarity rank <span className="text-foreground font-semibold">{token.rank} of {siblings.length}</span></span>}
          </div>
          {token.description && <p className="mt-5 max-w-prose whitespace-pre-line">{token.description}</p>}

          <TradeBox token={token} />

          {Object.keys(token.traits).length > 0 && (
            <section className="mt-10">
              <h2 className="mb-3 text-xl font-bold">Traits</h2>
              <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3">
                {Object.entries(token.traits).map(([trait, value]) => {
                  const n = counts[trait][value]
                  return (
                    <li key={trait} className="border-b">
                      <Link href={`/collection/${token.slug}?t=${encodeURIComponent(`${trait}:${value}`)}`} className="group block py-2.5 text-sm">
                        <span className="text-muted-foreground block">{trait}</span>
                        <span className="flex justify-between gap-2">
                          <span className="truncate font-semibold group-hover:underline">{value}</span>
                          <span className="text-muted-foreground tabular-nums">{Math.round((n / siblings.length) * 100)}%</span>
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
          {!token.auction && (
            <section className="mt-10">
              <h2 className="mb-1 text-xl font-bold">Offers</h2>
              <OffersTable offers={offersFor(s, token).slice(0, 10)} token={token} />
            </section>
          )}
          <Chart
            className="mt-10" title="Sale prices" kind="line"
            points={sales.map((a) => ({ label: formatDateTime(a.at), value: toSol(a.price!), note: a.type === "mint" ? "mint" : undefined }))}
          />
        </div>
      </div>
      <section className="mt-14">
        <h2 className="mb-1 text-xl font-bold">History</h2>
        <ActivityTable items={history} showItem={false} />
      </section>
      {more.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 text-xl font-bold">More from {collection.name}</h2>
          <TokenGrid>{more.map((t) => <TokenCard key={t.id} token={t} />)}</TokenGrid>
        </section>
      )}
    </div>
  )
}

function TradeBox({ token }: { token: Token }) {
  const s = useMarket()
  const [dialog, setDialog] = useState<"list" | "offer" | "buy" | null>(null)
  const inCart = useStore((st) => st.cart.some((c) => c.id === token.id))
  const addToCart = useStore((st) => st.addToCart)
  const setCartOpen = useStore((st) => st.setCartOpen)
  const setWalletOpen = useStore((st) => st.setWalletOpen)
  const { floor } = getStats(s)[token.slug]
  const { listing, auction } = token
  const isOwner = token.owner === s.me
  const best = offersFor(s, token)[0]
  const balance = s.me ? s.accounts[s.me].balance : 0
  const close = (open: boolean) => !open && setDialog(null)

  return (
    <section aria-label="Trade" className="mt-6 rounded-2xl border p-5">
      {auction ? (
        <AuctionBox token={token} />
      ) : (
        <>
          <p className="text-muted-foreground text-sm">{listing ? "Price" : token.lastSale ? "Not for sale. Last sold for" : "Not for sale"}</p>
          {(listing || token.lastSale) && <Sol value={listing?.price ?? token.lastSale} className="font-heading text-4xl font-bold" />}
          <p className="text-muted-foreground mt-1 text-sm">
            Floor <Sol value={floor} /> · Best offer <Sol value={best?.price} />
          </p>
          <div className="mt-5 flex flex-wrap gap-3 [&>button]:flex-1">
            {isOwner ? (
              <>
                <Button size="lg" onClick={() => setDialog("list")}>{listing ? "Change price" : "Sell"}</Button>
                {listing && <Button size="lg" variant="outline" onClick={() => act((d, me, now) => unlist(d, me, token.id, now), "No longer for sale")}>Remove listing</Button>}
              </>
            ) : (
              <>
                {listing && <Button size="lg" onClick={() => (s.me ? setDialog("buy") : setWalletOpen(true))}>Buy now</Button>}
                {listing && (
                  <Button size="lg" variant="secondary" onClick={() => (inCart ? setCartOpen(true) : addToCart([{ id: token.id, price: listing.price }]))}>
                    {inCart ? "View cart" : "Add to cart"}
                  </Button>
                )}
                <Button size="lg" variant="outline" onClick={() => setDialog("offer")}>Make offer</Button>
              </>
            )}
          </div>
        </>
      )}
      <ListDialog tokens={[token]} open={dialog === "list"} onOpenChange={close} />
      <OfferDialog slug={token.slug} token={token} open={dialog === "offer"} onOpenChange={close} />
      <Dialog open={dialog === "buy" && !!listing} onOpenChange={close}>
        <DialogContent title={`Buy ${token.name}`}>
          {listing && (
            <div className="space-y-4 overflow-y-auto px-5 pb-5">
              <Art token={token} className="mx-auto max-w-52 rounded-xl" />
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">Price, fees included</dt><dd className="font-semibold"><Sol value={listing.price} /></dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Balance after</dt><dd><Sol value={balance - listing.price} /></dd></div>
              </dl>
              <Button
                size="lg" className="w-full" disabled={balance < listing.price}
                onClick={() => act((d, me, now) => buy(d, me, [{ id: token.id, price: listing.price }], now), `${token.name} is yours`) && setDialog(null)}
              >
                {balance < listing.price ? "Not enough SOL" : "Confirm purchase"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}

function AuctionBox({ token }: { token: Token }) {
  const s = useMarket()
  const now = useNow()
  const [text, setText] = useState("")
  const auction = token.auction!
  const top = auction.bids[0]
  const minimum = minimumBid(token)
  const amount = text === "" ? minimum : parseSol(text)
  const tooLow = amount === null || amount < minimum
  const isOwner = token.owner === s.me
  return (
    <>
      <div className="flex flex-wrap justify-between gap-4">
        <div>
          <p className="text-muted-foreground text-sm">{top ? "Highest bid" : auction.kind === "reserve" ? "Reserve price" : "Starting bid"}</p>
          <Sol value={top?.amount ?? auction.minimum} className="font-heading text-4xl font-bold" />
          {top && <p className="text-muted-foreground mt-1 text-sm">by <Person address={top.bidder} /></p>}
        </div>
        <div className="sm:text-right">
          <p className="text-muted-foreground text-sm">{auction.endsAt ? "Ends in" : "Not started"}</p>
          <p className="font-heading text-2xl leading-10 font-bold">{auction.endsAt ? <Countdown until={auction.endsAt} /> : "Awaiting first bid"}</p>
        </div>
      </div>
      {isOwner ? (
        top ? <p className="text-muted-foreground mt-4 text-sm">There&apos;s a bid, so this auction will run to the end.</p> : (
          <Button size="lg" variant="outline" className="mt-5 w-full" onClick={() => act((d, me, t) => cancelAuction(d, me, token.id, t), "Auction cancelled")}>Cancel auction</Button>
        )
      ) : (
        <form
          className="mt-5"
          onSubmit={(e) => {
            e.preventDefault()
            if (!tooLow && act((d, me, t) => placeBid(d, me, token.id, amount, t), "You're the highest bidder")) setText("")
          }}
        >
          <div className="flex gap-3">
            <label className="flex-1">
              <span className="sr-only">Your bid</span>
              <PriceInput className="h-12" value={text} onChange={(e) => setText(e.target.value)} placeholder={`${toSol(minimum)} or more`} aria-invalid={tooLow} />
            </label>
            <Button type="submit" size="lg" disabled={tooLow}>{amount && !tooLow ? `Bid ${formatSol(amount)} SOL` : "Place bid"}</Button>
          </div>
          <p className={tooLow ? "text-negative mt-2 text-sm" : "text-muted-foreground mt-2 text-sm"} role={tooLow ? "alert" : undefined}>
            {tooLow ? `The next bid must be at least ${formatSol(minimum)} SOL.` : "If you're outbid, your SOL comes straight back. A bid in the last 5 minutes adds time."}
          </p>
        </form>
      )}
      {auction.bids.length > 0 && (
        <ul className="mt-5 max-h-52 overflow-y-auto border-t pt-2 text-sm">
          {auction.bids.map((b) => (
            <li key={b.at} className="flex items-center justify-between gap-3 py-1.5">
              <Person address={b.bidder} avatar />
              <span><Sol value={b.amount} className="font-semibold" /> <span className="text-muted-foreground ml-2 inline-block w-16 text-right">{timeAgo(b.at, now)}</span></span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
