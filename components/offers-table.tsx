"use client"

import Link from "next/link"
import { useState } from "react"
import { Art, Empty, Person, Sol } from "@/components/bits"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { acceptOffer, cancelOffer, offerMatches } from "@/lib/market/engine"
import { splitSale } from "@/lib/market/money"
import { act, useMarket } from "@/lib/market/store"
import type { Offer, Token } from "@/lib/market/types"
import { timeLeft, useNow } from "@/lib/time"

/** Open offers with the right action for whoever is looking. */
export function OffersTable({ offers, token, showTarget }: { offers: Offer[]; token?: Token; showTarget?: boolean }) {
  const s = useMarket()
  const now = useNow()
  const [accepting, setAccepting] = useState<string | null>(null)
  if (offers.length === 0) return <Empty title="No open offers">Offers stay open until they&apos;re filled, cancelled or expire.</Empty>

  const mine = token ? (token.owner === s.me ? [token] : []) : Object.values(s.tokens).filter((t) => t.owner === s.me && !t.auction)
  const offer = accepting ? s.offers[accepting] : undefined
  const sellable = (o: Offer) => (s.me && o.bidder !== s.me ? mine.filter((t) => !t.auction && offerMatches(o, t)) : [])

  return (
    <>
      <div className="relative overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-muted-foreground text-left">
            <tr className="border-b [&>th]:py-2.5 [&>th]:pr-4 [&>th]:font-medium">
              <th>Price</th><th>For</th><th className="max-sm:hidden">Quantity</th><th className="max-sm:hidden">From</th><th className="max-sm:hidden">Expires</th><th><span className="sr-only">Action</span></th>
            </tr>
          </thead>
          <tbody>
            {offers.map((o) => (
              <tr key={o.id} className="h-13 border-b [&>td]:pr-4">
                <td><Sol value={o.price} className="font-semibold" /></td>
                <td><Target offer={o} withCollection={showTarget} /></td>
                <td className="tabular-nums max-sm:hidden">{o.quantity}</td>
                <td className="max-w-36 max-sm:hidden"><Person address={o.bidder} /></td>
                <td className="text-muted-foreground whitespace-nowrap max-sm:hidden">{timeLeft(o.expiresAt, now)}</td>
                <td className="!pr-0 text-right">
                  {o.bidder === s.me ? (
                    <Button size="sm" variant="outline" onClick={() => act((d, me) => cancelOffer(d, me, o.id), "Offer cancelled and SOL returned")}>Cancel</Button>
                  ) : sellable(o).length > 0 ? (
                    <Button size="sm" onClick={() => setAccepting(o.id)}>Accept</Button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Dialog open={!!offer} onOpenChange={(open) => !open && setAccepting(null)}>
        <DialogContent title="Accept offer" description="Choose what to sell. The sale is final.">
          {offer && <AcceptForm key={offer.id} offer={offer} choices={sellable(offer)} done={() => setAccepting(null)} />}
        </DialogContent>
      </Dialog>
    </>
  )
}

function AcceptForm({ offer, choices, done }: { offer: Offer; choices: Token[]; done: () => void }) {
  const s = useMarket()
  const [chosen, setChosen] = useState(choices[0]?.id)
  const { proceeds } = splitSale(offer.price, s.collections[offer.slug].royaltyBps)
  const token = choices.find((t) => t.id === chosen)
  return (
    <div className="space-y-4 overflow-y-auto px-5 pb-5">
      <div className="grid grid-cols-3 gap-3 p-1">
        {choices.map((t) => (
          <button key={t.id} type="button" aria-pressed={t.id === chosen} onClick={() => setChosen(t.id)} className="aria-pressed:outline-primary rounded-lg text-left aria-pressed:outline-3 aria-pressed:outline-offset-2">
            <Art token={t} className="rounded-lg" />
          </button>
        ))}
      </div>
      <div className="flex justify-between text-sm font-semibold"><span>You receive after fees</span><Sol value={proceeds} /></div>
      <Button
        size="lg" className="w-full" disabled={!token}
        onClick={() => token && act((d, me, now) => acceptOffer(d, me, offer.id, token.id, now), `${token.name} sold`) && done()}
      >
        Sell {token?.name}
      </Button>
    </div>
  )
}

function Target({ offer, withCollection }: { offer: Offer; withCollection?: boolean }) {
  const s = useMarket()
  const { name } = s.collections[offer.slug]
  const { scope } = offer
  if (scope.type === "item") return <Link href={`/item/${scope.tokenId}`} className="font-medium hover:underline">{withCollection ? s.tokens[scope.tokenId].name : "This item"}</Link>
  return (
    <Link href={`/collection/${offer.slug}?tab=offers`} className="hover:underline">
      {withCollection ? `Any ${name}` : "Any item"}
      {scope.type === "trait" && <span className="text-muted-foreground block text-xs">{scope.trait}: {scope.value}</span>}
    </Link>
  )
}
