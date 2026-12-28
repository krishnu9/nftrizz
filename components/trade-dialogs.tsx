"use client"

import { useMemo, useState } from "react"
import { Art, Sol } from "@/components/bits"
import { Button } from "@/components/ui/button"
import { Segmented } from "@/components/ui/controls"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Field, Input, PriceInput } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { DAY, HOUR, list, makeOffer, startAuction } from "@/lib/market/engine"
import { MARKET_FEE_BPS, parseSol, splitSale, toSol } from "@/lib/market/money"
import { collectionTokens, getStats, traitCounts } from "@/lib/market/stats"
import { act, useMarket } from "@/lib/market/store"
import type { Token } from "@/lib/market/types"

type Open = { open: boolean; onOpenChange: (open: boolean) => void }

const priceError = (text: string) => text !== "" && parseSol(text) === null && "Enter a price of at least 0.001 SOL."

export function ListDialog({ tokens, open, onOpenChange, onDone }: Open & { tokens: Token[]; onDone?: () => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={tokens.length === 1 ? `Sell ${tokens[0].name}` : `List ${tokens.length} items`}>
        {tokens.length > 0 && (
          <ListForm
            tokens={tokens}
            done={() => {
              onOpenChange(false)
              onDone?.()
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function ListForm({ tokens, done }: { tokens: Token[]; done: () => void }) {
  const s = useMarket()
  const stats = getStats(s)
  const one = tokens.length === 1 ? tokens[0] : undefined
  const [mode, setMode] = useState<"fixed" | "auction">("fixed")
  const [prices, setPrices] = useState<Record<string, string>>(() =>
    Object.fromEntries(tokens.map((t) => [t.id, t.listing ? String(toSol(t.listing.price)) : ""]))
  )
  const [kind, setKind] = useState<"timed" | "reserve">("timed")
  const [hours, setHours] = useState("24")

  const parsed = tokens.map((t) => ({ token: t, price: parseSol(prices[t.id] ?? "") }))
  const valid = parsed.every((p) => p.price !== null)
  const proceeds = parsed.reduce(
    (sum, p) => sum + (p.price ? splitSale(p.price, s.collections[p.token.slug].royaltyBps).proceeds : 0),
    0
  )
  const matchFloor = () =>
    setPrices(Object.fromEntries(tokens.map((t) => {
      const { floor } = stats[t.slug]
      return [t.id, floor ? String(toSol(floor)) : (prices[t.id] ?? "")]
    })))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!valid) return
    const result =
      mode === "auction" && one
        ? act((d, me, now) => startAuction(d, me, one.id, { kind, minimum: parsed[0].price!, duration: Number(hours) * HOUR }, now), "Auction started")
        : act((d, me, now) => list(d, me, parsed.map((p) => ({ id: p.token.id, price: p.price! })), now), one ? "Listed for sale" : `${tokens.length} items listed`)
    if (result) done()
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-5">
        {one && (
          <Segmented
            label="How to sell" value={mode} onChange={setMode} className="flex w-full"
            options={[{ value: "fixed", label: "Fixed price" }, { value: "auction", label: "Auction" }]}
          />
        )}
        {mode === "auction" && (
          <>
            <Segmented
              label="Auction type" value={kind} onChange={setKind} className="flex w-full"
              options={[{ value: "timed", label: "Timed" }, { value: "reserve", label: "Reserve" }]}
            />
            <p className="text-muted-foreground text-sm">
              {kind === "timed"
                ? "Runs for a set time, starting now. The highest bid wins."
                : "Stays open until someone bids your reserve price. That starts a 24-hour clock."}
            </p>
          </>
        )}
        {parsed.map(({ token }) => {
          const { floor } = stats[token.slug]
          const label = mode === "auction" ? (kind === "timed" ? "Starting bid" : "Reserve price") : one ? "Price" : token.name
          return (
            <div key={token.id} className="flex items-start gap-3">
              {!one && <Art token={token} alt="" className="mt-6 size-10 rounded-md" />}
              <div className="flex-1">
                <Field label={label} error={priceError(prices[token.id] ?? "")} hint={floor !== null && <>Collection floor <Sol value={floor} /></>}>
                  <PriceInput value={prices[token.id] ?? ""} onChange={(e) => setPrices({ ...prices, [token.id]: e.target.value })} />
                </Field>
              </div>
            </div>
          )
        })}
        {mode === "auction" && kind === "timed" && (
          <Field label="Length">
            <Select
              label="Length" value={hours} onChange={setHours} className="w-full"
              options={[{ value: "1", label: "1 hour" }, { value: "6", label: "6 hours" }, { value: "24", label: "1 day" }, { value: "72", label: "3 days" }, { value: "168", label: "7 days" }]}
            />
          </Field>
        )}
        {mode === "fixed" && <Button variant="outline" size="sm" onClick={matchFloor}>Match floor {one ? "price" : "prices"}</Button>}
      </div>
      <div className="space-y-3 border-t p-5">
        <dl className="text-muted-foreground space-y-1 text-sm">
          <div className="flex justify-between"><dt>Marketplace fee</dt><dd>{MARKET_FEE_BPS / 100}%</dd></div>
          {one && <div className="flex justify-between"><dt>Creator royalty</dt><dd>{s.collections[one.slug].royaltyBps / 100}%</dd></div>}
          <div className="text-foreground flex justify-between font-semibold">
            <dt>You receive{mode === "auction" && " at least"}</dt><dd><Sol value={proceeds} /></dd>
          </div>
        </dl>
        <Button type="submit" size="lg" className="w-full" disabled={!valid}>
          {mode === "auction" ? "Start auction" : one?.listing ? "Update price" : "List for sale"}
        </Button>
      </div>
    </form>
  )
}

const ANY = "any"

/** An offer on one item, or on any item in a collection, optionally with a trait. */
export function OfferDialog({ slug, token, open, onOpenChange }: Open & { slug: string; token?: Token }) {
  const s = useMarket()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={token ? `Offer on ${token.name}` : `Offer on any ${s.collections[slug].name}`}
        description={token ? undefined : "Anyone who owns a matching item can sell to you at your price."}
      >
        <OfferForm slug={slug} token={token} done={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function OfferForm({ slug, token, done }: { slug: string; token?: Token; done: () => void }) {
  const s = useMarket()
  const { floor, topOffer } = getStats(s)[slug]
  const [price, setPrice] = useState("")
  const [quantity, setQuantity] = useState("1")
  const [days, setDays] = useState("3")
  const [trait, setTrait] = useState(ANY)
  const [value, setValue] = useState("")
  const traits = useMemo(() => traitCounts(collectionTokens(s, slug)), [s, slug])

  const amount = parseSol(price)
  const count = token ? 1 : Number(quantity)
  const validCount = Number.isInteger(count) && count >= 1 && count <= 50
  const total = (amount ?? 0) * (validCount ? count : 1)
  const balance = s.me ? s.accounts[s.me].balance : null

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!amount || !validCount) return
    const scope = token
      ? { type: "item" as const, tokenId: token.id }
      : trait === ANY
        ? { type: "collection" as const }
        : { type: "trait" as const, trait, value }
    const result = act(
      (d, me, now) => makeOffer(d, me, { slug, scope, price: amount, quantity: count, expiresAt: now + Number(days) * DAY }, now),
      "Offer placed"
    )
    if (result) done()
  }

  return (
    <form onSubmit={submit} className="space-y-4 overflow-y-auto px-5 pb-5">
      {!token && Object.keys(traits).length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Trait">
            <Select
              label="Trait" value={trait} className="w-full"
              onChange={(t) => {
                setTrait(t)
                if (t !== ANY) setValue(Object.keys(traits[t])[0])
              }}
              options={[{ value: ANY, label: "Any item" }, ...Object.keys(traits).map((t) => ({ value: t, label: t }))]}
            />
          </Field>
          {trait !== ANY && (
            <Field label="Value">
              <Select
                label="Value" value={value} onChange={setValue} className="w-full"
                options={Object.entries(traits[trait] ?? {}).map(([v, n]) => ({ value: v, label: `${v} (${n})` }))}
              />
            </Field>
          )}
        </div>
      )}
      <Field
        label={token ? "Your offer" : "Price per item"}
        error={priceError(price)}
        hint={<span className="flex justify-between"><span>Floor <Sol value={floor} /></span><span>Top collection offer <Sol value={topOffer} /></span></span>}
      >
        <PriceInput autoFocus value={price} onChange={(e) => setPrice(e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        {!token && (
          <Field label="Quantity" error={!validCount && "1 to 50"}>
            <Input type="number" min={1} max={50} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </Field>
        )}
        <Field label="Expires in">
          <Select
            label="Expires in" value={days} onChange={setDays} className="w-full"
            options={[{ value: "1", label: "1 day" }, { value: "3", label: "3 days" }, { value: "7", label: "7 days" }, { value: "30", label: "30 days" }]}
          />
        </Field>
      </div>
      <div className="flex items-baseline justify-between border-t pt-4 text-sm font-semibold">
        <span>Held until it&apos;s filled, cancelled or expires</span><Sol value={total} />
      </div>
      {balance !== null && total > balance && <p role="alert" className="text-negative text-sm">You have <Sol value={balance} />.</p>}
      <Button type="submit" size="lg" className="w-full" disabled={!amount || !validCount || (balance !== null && total > balance)}>
        {s.me ? "Place offer" : "Connect wallet to offer"}
      </Button>
    </form>
  )
}
