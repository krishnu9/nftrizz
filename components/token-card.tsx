"use client"

import { Check, Plus } from "lucide-react"
import Link from "next/link"
import { Art, Countdown, FavoriteButton, Sol } from "@/components/bits"
import { useMe, useStore } from "@/lib/market/store"
import type { Token } from "@/lib/market/types"
import { cn } from "@/lib/utils"

type Props = {
  token: Token
  /** Outlines the card, for sweeping. */
  marked?: boolean
  /** Turns the card into a checkbox. */
  selection?: { selected: boolean; onToggle: () => void }
}

export function TokenCard({ token, marked, selection }: Props) {
  const me = useMe()
  const inCart = useStore((s) => s.cart.some((c) => c.id === token.id))
  const addToCart = useStore((s) => s.addToCart)
  const removeFromCart = useStore((s) => s.removeFromCart)
  const { listing, auction } = token
  const buyable = listing && token.owner !== me && !selection
  const highlighted = marked || inCart || selection?.selected

  return (
    <article className="group relative min-w-0">
      <div className={cn("relative overflow-hidden rounded-xl", highlighted && "ring-primary ring-offset-background ring-3 ring-offset-2")}>
        <Art token={token} className="transition-transform duration-300 group-hover:scale-[1.03]" />
        {auction && (
          <span className="bg-background absolute bottom-2 left-2 rounded-full px-2.5 py-1 text-xs font-semibold">
            {auction.endsAt ? <Countdown until={auction.endsAt} /> : "Reserve not met"}
          </span>
        )}
      </div>
      <div className="mt-2.5 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-sans text-sm font-semibold">
            {selection ? (
              <button type="button" aria-pressed={selection.selected} onClick={selection.onToggle} className="block w-full truncate text-left after:absolute after:inset-0">
                {token.name}
              </button>
            ) : (
              <Link href={`/item/${token.id}`} className="block truncate after:absolute after:inset-0">{token.name}</Link>
            )}
          </h3>
          <p className="mt-0.5 text-sm">
            {auction ? (
              <><span className="text-muted-foreground">{auction.bids.length ? "Bid " : "From "}</span><Sol value={auction.bids[0]?.amount ?? auction.minimum} className="font-semibold" /></>
            ) : listing ? (
              <Sol value={listing.price} className="font-semibold" />
            ) : token.lastSale ? (
              <span className="text-muted-foreground">Last <Sol value={token.lastSale} /></span>
            ) : (
              <span className="text-muted-foreground">Not listed</span>
            )}
          </p>
        </div>
        {buyable && (
          <button
            type="button"
            aria-pressed={inCart}
            aria-label={inCart ? `Remove ${token.name} from cart` : `Add ${token.name} to cart`}
            onClick={() => (inCart ? removeFromCart(token.id) : addToCart([{ id: token.id, price: listing.price }]))}
            className={cn(
              "relative z-10 grid size-9 shrink-0 place-items-center rounded-lg transition-colors [&_svg]:size-4",
              inCart ? "bg-primary text-primary-foreground" : "bg-surface hover:bg-primary hover:text-primary-foreground"
            )}
          >
            {inCart ? <Check /> : <Plus />}
          </button>
        )}
      </div>
      {!selection && (
        <FavoriteButton id={token.id} className="absolute top-2 right-2 z-10 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100 sm:aria-pressed:opacity-100" />
      )}
      {selection?.selected && (
        <span className="bg-primary text-primary-foreground absolute top-2 left-2 grid size-7 place-items-center rounded-full"><Check className="size-4" /></span>
      )}
    </article>
  )
}

export function TokenGrid({ children, dense }: { children: React.ReactNode; dense?: boolean }) {
  return (
    <div
      className={cn(
        "grid gap-x-4 gap-y-6",
        dense
          ? "grid-cols-3 sm:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))]"
          : "grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(12.5rem,1fr))]"
      )}
    >
      {children}
    </div>
  )
}
