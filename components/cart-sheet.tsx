"use client"

import { X } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { Art, Sol } from "@/components/bits"
import { Button } from "@/components/ui/button"
import { Dialog, SheetContent } from "@/components/ui/dialog"
import { buy } from "@/lib/market/engine"
import { splitSale } from "@/lib/market/money"
import { act, useMarket, useStore } from "@/lib/market/store"

export function CartSheet() {
  const s = useMarket()
  const { cart, cartOpen, setCartOpen, removeFromCart, clearCart } = useStore()
  const [bought, setBought] = useState<string[]>([])

  const items = cart.flatMap((c) => {
    const token = s.tokens[c.id]
    return token?.listing ? [{ token, price: token.listing.price, was: c.price }] : []
  })
  const total = items.reduce((sum, i) => sum + i.price, 0)
  const royalties = items.reduce((sum, i) => sum + splitSale(i.price, s.collections[i.token.slug].royaltyBps).royalty, 0)
  const balance = s.me ? s.accounts[s.me].balance : null
  const short = balance !== null && balance < total

  const checkout = () => {
    const ids = items.map((i) => i.token.id)
    const done = act((d, me, now) => buy(d, me, items.map((i) => ({ id: i.token.id, price: i.price })), now))
    if (!done) return
    clearCart()
    setBought(ids)
  }

  return (
    <Dialog
      open={cartOpen}
      onOpenChange={(open) => {
        setCartOpen(open)
        if (!open) setBought([])
      }}
    >
      <SheetContent title={bought.length ? (bought.length === 1 ? "It's yours" : "They're yours") : "Cart"}>
        {bought.length > 0 ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="grid flex-1 grid-cols-2 content-start gap-3 overflow-y-auto px-5 pb-5">
              {bought.map((id) => s.tokens[id] && (
                <Link key={id} href={`/item/${id}`} onClick={() => setCartOpen(false)} className={bought.length === 1 ? "col-span-2" : ""}>
                  <Art token={s.tokens[id]} className="animate-in zoom-in-90 fade-in-0 rounded-xl duration-300" />
                  <p className="mt-1.5 truncate text-sm font-semibold">{s.tokens[id].name}</p>
                </Link>
              ))}
            </div>
            <div className="border-t p-5">
              <Button asChild size="lg" className="w-full">
                <Link href={`/profile/${s.me}`} onClick={() => setCartOpen(false)}>See your collection</Link>
              </Button>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 pb-20 text-center">
            <p className="font-heading text-lg font-bold">Nothing here yet</p>
            <p className="text-muted-foreground mt-1 mb-5 text-sm">Add items from any collection and buy them all at once.</p>
            <Button asChild variant="outline"><Link href="/collections" onClick={() => setCartOpen(false)}>Browse collections</Link></Button>
          </div>
        ) : (
          <>
            <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3">
              {items.map(({ token, price, was }) => (
                <li key={token.id} className="hover:bg-surface flex items-center gap-3 rounded-lg p-2">
                  <Art token={token} alt="" className="size-14 rounded-md" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/item/${token.id}`} onClick={() => setCartOpen(false)} className="block truncate text-sm font-semibold hover:underline">{token.name}</Link>
                    {price !== was && <p className="text-negative text-xs">Price changed from <Sol value={was} /></p>}
                  </div>
                  <Sol value={price} className="text-sm font-semibold" />
                  <button type="button" aria-label={`Remove ${token.name}`} onClick={() => removeFromCart(token.id)} className="hover:bg-border rounded-md p-1.5">
                    <X className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="space-y-3 border-t p-5">
              <div className="text-muted-foreground flex justify-between text-sm">
                <span>Includes creator royalties</span><Sol value={royalties} />
              </div>
              <div className="flex items-baseline justify-between font-semibold">
                <span>Total</span><Sol value={total} className="font-heading text-2xl font-bold" />
              </div>
              {short && (
                <p role="alert" className="text-negative text-sm">
                  You have <Sol value={balance} />. Remove something, or get play SOL from the wallet menu.
                </p>
              )}
              <Button size="lg" className="w-full" disabled={short} onClick={checkout}>
                {s.me ? `Buy ${items.length} ${items.length === 1 ? "item" : "items"}` : "Connect wallet to buy"}
              </Button>
              <button type="button" onClick={clearCart} className="text-muted-foreground hover:text-foreground w-full text-sm">Clear cart</button>
            </div>
          </>
        )}
      </SheetContent>
    </Dialog>
  )
}
