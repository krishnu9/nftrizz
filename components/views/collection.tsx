"use client"

import { Grid2x2, Grid3x3, SlidersHorizontal, X } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useMemo, useState } from "react"
import { ActivityTable } from "@/components/activity-table"
import { Art, Change, Empty, Person, Sol, Verified, coverToken } from "@/components/bits"
import { CollectionAnalytics } from "@/components/collection-analytics"
import { OffersTable } from "@/components/offers-table"
import { TokenCard, TokenGrid } from "@/components/token-card"
import { OfferDialog } from "@/components/trade-dialogs"
import { Button } from "@/components/ui/button"
import { Checkbox, Segmented, Slider, Tabs, TabsContent, TabsList } from "@/components/ui/controls"
import { Dialog, DialogTrigger, SheetContent } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { parseSol } from "@/lib/market/money"
import { collectionTokens, getStats, traitCounts } from "@/lib/market/stats"
import { useMarket, useStore } from "@/lib/market/store"
import type { Token } from "@/lib/market/types"

const SORTS = [
  { value: "price", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rarity", label: "Rarest first" },
  { value: "recent", label: "Recently listed" },
  { value: "number", label: "Number" },
]

const MAX_SWEEP = 20

export function CollectionView({ slug }: { slug: string }) {
  const s = useMarket()
  const params = useSearchParams()
  const [offering, setOffering] = useState(false)
  const collection = s.collections[slug]
  const tokens = useMemo(() => collectionTokens(s, slug), [s, slug])

  if (!collection) {
    return (
      <div className="page pt-16">
        <Empty title="Collection not found" action={<Button asChild><Link href="/collections">Browse collections</Link></Button>}>
          It may have been made in another browser. Creations stay on the device they were made on.
        </Empty>
      </div>
    )
  }
  const stats = getStats(s)[slug]
  const offers = Object.values(s.offers).filter((o) => o.slug === slug && o.scope.type !== "item").sort((a, b) => b.price - a.price)
  const cover = coverToken(s, slug)
  const banner = [...tokens].sort((a, b) => a.rank - b.rank).slice(1, 9)
  const setTab = (tab: string) => window.history.replaceState(null, "", tab === "items" ? `/collection/${slug}` : `?tab=${tab}`)

  return (
    <>
      <div className="flex h-36 overflow-hidden sm:h-52" aria-hidden>
        {banner.map((t) => <Art key={t.id} token={t} alt="" className="h-full w-auto min-w-[36vw] flex-1 sm:min-w-[20vw] lg:min-w-0" />)}
      </div>
      <div className="page">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-end gap-4 sm:gap-5">
            {cover && <Art token={cover} alt="" className="ring-background relative -mt-12 size-24 shrink-0 rounded-2xl ring-4 sm:-mt-14 sm:size-32" />}
            <div className="pt-4">
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">{collection.name} <span className="text-[0.7em]"><Verified collection={collection} /></span></h1>
              <p className="text-muted-foreground mt-1 text-sm">by <Person address={collection.creator} className="text-foreground font-semibold" /></p>
            </div>
          </div>
          <Button variant="outline" onClick={() => setOffering(true)} disabled={tokens.length === 0}>Make a collection offer</Button>
        </div>
        {collection.description && <p className="mt-5 max-w-2xl">{collection.description}</p>}
        <dl className="mt-6 grid grid-cols-3 gap-x-4 gap-y-5 sm:flex sm:flex-wrap sm:gap-x-10 [&_dd]:text-lg [&_dd]:font-semibold [&_dt]:text-muted-foreground [&_dt]:text-sm">
          <div><dt>Floor</dt><dd><Sol value={stats.floor} /></dd></div>
          <div><dt>7d change</dt><dd><Change value={stats.change.week} /></dd></div>
          <div><dt>Top offer</dt><dd><Sol value={stats.topOffer} /></dd></div>
          <div><dt>7d volume</dt><dd><Sol value={stats.volume.week} /></dd></div>
          <div><dt>Listed</dt><dd className="tabular-nums">{stats.listed} of {stats.items}</dd></div>
          <div><dt>Owners</dt><dd className="tabular-nums">{stats.owners}</dd></div>
          <div><dt>Royalty</dt><dd className="tabular-nums">{collection.royaltyBps / 100}%</dd></div>
        </dl>

        <Tabs value={params.get("tab") ?? "items"} onValueChange={setTab} className="mt-8">
          <TabsList
            tabs={[
              { value: "items", label: "Items", count: tokens.length },
              { value: "offers", label: "Offers", count: offers.length },
              { value: "analytics", label: "Analytics" },
              { value: "activity", label: "Activity" },
            ]}
          />
          <TabsContent value="items" className="pt-5"><Items slug={slug} tokens={tokens} /></TabsContent>
          <TabsContent value="offers" className="pt-4"><OffersTable offers={offers} /></TabsContent>
          <TabsContent value="analytics" className="pt-6"><CollectionAnalytics slug={slug} /></TabsContent>
          <TabsContent value="activity" className="pt-2"><ActivityTable items={s.activity.filter((a) => a.slug === slug)} /></TabsContent>
        </Tabs>
      </div>
      <OfferDialog slug={slug} open={offering} onOpenChange={setOffering} />
    </>
  )
}

type Filters = { traits: Record<string, string[]>; listedOnly: boolean; min: string; max: string }

/** Trait filters live in the URL as ?t=Eyes:Wink so they can be linked to. */
function readTraits(params: URLSearchParams): Record<string, string[]> {
  const traits: Record<string, string[]> = {}
  for (const entry of params.getAll("t")) {
    const i = entry.indexOf(":")
    if (i > 0) (traits[entry.slice(0, i)] ??= []).push(entry.slice(i + 1))
  }
  return traits
}

function Items({ slug, tokens }: { slug: string; tokens: Token[] }) {
  const s = useMarket()
  const params = useSearchParams()
  const addToCart = useStore((st) => st.addToCart)
  const setCartOpen = useStore((st) => st.setCartOpen)
  const traits = useMemo(() => readTraits(params), [params])
  const [listedOnly, setListedOnly] = useState(false)
  const [min, setMin] = useState("")
  const [max, setMax] = useState("")
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState("price")
  const [size, setSize] = useState<"large" | "small">("large")
  const [sweep, setSweep] = useState(0)

  const counts = useMemo(() => traitCounts(tokens), [tokens])
  const setTraits = (next: Record<string, string[]>) => {
    const search = new URLSearchParams()
    for (const [trait, values] of Object.entries(next)) for (const v of values) search.append("t", `${trait}:${v}`)
    window.history.replaceState(null, "", search.size ? `?${search}` : `/collection/${slug}`)
    setSweep(0)
  }
  const toggle = (trait: string, value: string) => {
    const now = traits[trait] ?? []
    setTraits({ ...traits, [trait]: now.includes(value) ? now.filter((v) => v !== value) : [...now, value] })
  }
  const clear = () => {
    setTraits({})
    setListedOnly(false)
    setMin("")
    setMax("")
  }

  const [low, high] = [parseSol(min), parseSol(max)]
  const q = query.trim().toLowerCase().replace(/^#/, "")
  const price = (t: Token) => t.listing?.price ?? t.auction?.bids[0]?.amount ?? t.auction?.minimum
  const shown = tokens
    .filter((t) => {
      if (q && !t.name.toLowerCase().includes(q)) return false
      if (listedOnly && !t.listing) return false
      const p = price(t)
      if (low !== null && (p === undefined || p < low)) return false
      if (high !== null && (p === undefined || p > high)) return false
      return Object.entries(traits).every(([trait, values]) => !values.length || values.includes(t.traits[trait]))
    })
    .sort((a, b) => {
      if (sort === "rarity") return a.rank - b.rank
      if (sort === "number") return a.number - b.number
      if (sort === "recent") return (b.listing?.at ?? 0) - (a.listing?.at ?? 0) || a.number - b.number
      // Items without a price go last either way.
      const [pa, pb] = [price(a), price(b)]
      if (pa === undefined || pb === undefined) return Number(pa === undefined) - Number(pb === undefined) || a.number - b.number
      return sort === "price" ? pa - pb : pb - pa
    })

  const cheapest = shown.filter((t) => t.listing && t.owner !== s.me).sort((a, b) => a.listing!.price - b.listing!.price).slice(0, MAX_SWEEP)
  const swept = cheapest.slice(0, sweep)
  const marked = new Set(swept.map((t) => t.id))
  const active = Object.values(traits).flat().length + Number(listedOnly) + Number(low !== null) + Number(high !== null)
  const filters = (
    <FilterPanel
      counts={counts} total={tokens.length}
      value={{ traits, listedOnly, min, max }}
      onToggle={toggle} onListed={setListedOnly} onMin={setMin} onMax={setMax}
    />
  )

  return (
    <div className="lg:grid lg:grid-cols-[15rem_1fr] lg:gap-8">
      <aside aria-label="Filters" className="max-lg:hidden">{filters}</aside>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" className="lg:hidden"><SlidersHorizontal /> Filters{active > 0 && ` (${active})`}</Button>
            </DialogTrigger>
            <SheetContent side="left" title="Filters"><div className="overflow-y-auto px-5 pb-8">{filters}</div></SheetContent>
          </Dialog>
          <Input type="search" aria-label="Find in this collection" placeholder="Find by name or number" value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-36 flex-1" />
          <Select label="Sort" value={sort} onChange={setSort} options={SORTS} className="max-sm:flex-1" />
          <Segmented
            label="Grid size" value={size} onChange={setSize}
            options={[{ value: "large", label: <Grid2x2 />, name: "Large" }, { value: "small", label: <Grid3x3 />, name: "Small" }]}
          />
        </div>
        <div className="mt-3 mb-5 flex min-h-9 flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground mr-1 tabular-nums">{shown.length} {shown.length === 1 ? "item" : "items"}</span>
          {Object.entries(traits).flatMap(([trait, values]) => values.map((v) => (
            <button key={trait + v} type="button" onClick={() => toggle(trait, v)} aria-label={`Remove filter ${trait}: ${v}`} className="bg-surface hover:bg-border flex h-8 items-center gap-1.5 rounded-full pr-2 pl-3 font-medium">
              {trait}: {v} <X className="size-3.5" />
            </button>
          )))}
          {active > 0 && <button type="button" onClick={clear} className="text-primary font-semibold">Clear all</button>}
          {cheapest.length > 1 && (
            <div className="flex items-center gap-3 max-sm:w-full sm:ml-auto">
              <span className="font-semibold">Sweep</span>
              <Slider label="Items to sweep, cheapest first" min={0} max={cheapest.length} value={[sweep]} onValueChange={([v]) => setSweep(v)} className="sm:w-36" />
              <span className="w-5 text-right tabular-nums">{sweep}</span>
              <Button
                size="sm" disabled={!swept.length}
                onClick={() => {
                  addToCart(swept.map((t) => ({ id: t.id, price: t.listing!.price })))
                  setSweep(0)
                  setCartOpen(true)
                }}
              >
                {swept.length ? <>Add <Sol value={swept.reduce((sum, t) => sum + t.listing!.price, 0)} className="[&>span]:text-current" /></> : "Add to cart"}
              </Button>
            </div>
          )}
        </div>
        {shown.length === 0 ? (
          <Empty title={tokens.length ? "No items match" : "Nothing minted yet"} action={active > 0 && <Button variant="outline" onClick={clear}>Clear filters</Button>}>
            {tokens.length ? "Loosen a filter to see more." : "Items appear here as they're minted."}
          </Empty>
        ) : (
          <TokenGrid dense={size === "small"}>{shown.map((t) => <TokenCard key={t.id} token={t} marked={marked.has(t.id)} />)}</TokenGrid>
        )}
      </div>
    </div>
  )
}

function FilterPanel({
  counts, total, value, onToggle, onListed, onMin, onMax,
}: {
  counts: Record<string, Record<string, number>>
  total: number
  value: Filters
  onToggle: (trait: string, value: string) => void
  onListed: (on: boolean) => void
  onMin: (text: string) => void
  onMax: (text: string) => void
}) {
  return (
    <div className="space-y-6 text-sm">
      <label className="flex h-10 items-center gap-2.5 font-semibold">
        <Checkbox checked={value.listedOnly} onCheckedChange={(on) => onListed(on === true)} /> Buy now only
      </label>
      <fieldset>
        <legend className="mb-2 font-semibold">Price in SOL</legend>
        <div className="flex items-center gap-2">
          <Input inputMode="decimal" aria-label="Lowest price" placeholder="Min" value={value.min} onChange={(e) => onMin(e.target.value)} />
          <span className="text-muted-foreground">to</span>
          <Input inputMode="decimal" aria-label="Highest price" placeholder="Max" value={value.max} onChange={(e) => onMax(e.target.value)} />
        </div>
      </fieldset>
      {Object.entries(counts).map(([trait, values]) => (
        <fieldset key={trait}>
          <legend className="mb-1 font-semibold">{trait}</legend>
          {Object.entries(values).sort((a, b) => b[1] - a[1]).map(([v, n]) => (
            <label key={v} className="hover:bg-surface -mx-2 flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5">
              <Checkbox checked={value.traits[trait]?.includes(v) ?? false} onCheckedChange={() => onToggle(trait, v)} />
              <span className="flex-1 truncate">{v}</span>
              <span className="text-muted-foreground tabular-nums" title={`${Math.round((n / total) * 100)}% have this`}>{n}</span>
            </label>
          ))}
        </fieldset>
      ))}
    </div>
  )
}
