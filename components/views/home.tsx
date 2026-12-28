"use client"

import Link from "next/link"
import { useState } from "react"
import { Art, Change, Countdown, Person, Sol, Verified, coverToken } from "@/components/bits"
import { DropCard } from "@/components/drop-card"
import { TokenCard, TokenGrid } from "@/components/token-card"
import { Button } from "@/components/ui/button"
import { Segmented } from "@/components/ui/controls"
import { minimumBid } from "@/lib/market/engine"
import { getStats, type Range } from "@/lib/market/stats"
import { useMarket } from "@/lib/market/store"
import type { MarketState, Token } from "@/lib/market/types"

export const RANGE_OPTIONS: { value: Range; label: string }[] = [
  { value: "day", label: "24h" },
  { value: "week", label: "7d" },
  { value: "month", label: "30d" },
]

function Section({ title, href, more, extra, children }: { title: string; href?: string; more?: string; extra?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="page mt-16">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">{title}</h2>
        {extra}
        {href && <Link href={href} className="text-muted-foreground hover:text-foreground text-sm font-semibold">{more}</Link>}
      </div>
      {children}
    </section>
  )
}

export function HomeView() {
  const s = useMarket()
  const [range, setRange] = useState<Range>("week")
  const stats = getStats(s)
  const top = Object.values(s.collections)
    .filter((c) => stats[c.slug].items > 0)
    .sort((a, b) => stats[b.slug].volume[range] - stats[a.slug].volume[range])
    .slice(0, 8)
  const auctions = Object.values(s.tokens)
    .filter((t) => t.auction)
    .sort((a, b) => (a.auction!.endsAt ?? Infinity) - (b.auction!.endsAt ?? Infinity))
  // The most wanted auction gets the wall.
  const feature = [...auctions].sort((a, b) => (b.auction!.bids[0]?.amount ?? 0) - (a.auction!.bids[0]?.amount ?? 0))[0]
  const recent = s.activity.filter((a) => a.type === "sale").map((a) => a.tokenId!)
  const sold = [...new Set(recent)].slice(0, 6).map((id) => s.tokens[id])

  return (
    <>
      <Hero s={s} feature={feature} />
      <Section title="Top collections" extra={<Segmented label="Time range" value={range} onChange={setRange} options={RANGE_OPTIONS} />}>
        <ol className="grid grid-flow-row gap-x-12 md:grid-flow-col md:grid-cols-2 md:grid-rows-4">
          {top.map((c, i) => (
            <li key={c.slug} className="border-b">
              <Link href={`/collection/${c.slug}`} className="hover:bg-surface -mx-2 flex items-center gap-4 rounded-lg px-2 py-3">
                <span className="text-muted-foreground w-4 text-sm tabular-nums">{i + 1}</span>
                <Art token={coverToken(s, c.slug)!} alt="" className="size-14 rounded-lg" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{c.name} <Verified collection={c} /></span>
                  <span className="text-muted-foreground text-sm">Floor <Sol value={stats[c.slug].floor} /></span>
                </span>
                <span className="text-right text-sm">
                  <Sol value={stats[c.slug].volume[range]} className="block text-base font-semibold" />
                  <Change value={stats[c.slug].change[range]} />
                </span>
              </Link>
            </li>
          ))}
        </ol>
        <Link href="/collections" className="text-muted-foreground hover:text-foreground mt-5 inline-block text-sm font-semibold">All collections</Link>
      </Section>
      <Section title="Drops" href="/drops" more="All drops">
        <div className="grid gap-5 lg:grid-cols-2">
          {Object.values(s.drops).map((d) => <DropCard key={d.slug} drop={d} />)}
        </div>
      </Section>
      <Section title="Live auctions">
        <TokenGrid>{auctions.slice(0, 6).map((t) => <TokenCard key={t.id} token={t} />)}</TokenGrid>
      </Section>
      <Section title="Just sold" href="/activity" more="All activity">
        <TokenGrid>{sold.map((t) => <TokenCard key={t.id} token={t} />)}</TokenGrid>
      </Section>
    </>
  )
}

/** A gallery wall: one auction hung large with its placard, and neighbours that change with the market. */
function Hero({ s, feature }: { s: MarketState; feature?: Token }) {
  const wall = ["pocket-monuments", "critterbyte", "loose-threads", "orbital-post"].flatMap((slug) => coverToken(s, slug) ?? []) as Token[]
  return (
    <section className="bg-surface">
      <div className="page grid items-center gap-10 py-10 lg:grid-cols-[1fr_1.25fr] lg:gap-14 lg:py-14">
        <div>
          <h1 className="text-5xl leading-[0.98] font-extrabold tracking-tight sm:text-6xl xl:text-7xl">Generative art that winks back</h1>
          <p className="text-muted-foreground mt-5 max-w-md text-lg">
            Buy it, bid on it, mint it or make your own. Every piece here is drawn by code, and every trade uses play SOL.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link href="/collections">Browse collections</Link></Button>
            <Button asChild size="lg" variant="outline"><Link href="/create">Make something</Link></Button>
          </div>
        </div>
        {feature?.auction && (
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            <div className="col-span-2 row-span-2">
              <Link href={`/item/${feature.id}`} className="block">
                <Art token={feature} className="rounded-xl shadow-lg" />
              </Link>
            </div>
            {wall.slice(0, 2).map((t) => (
              <Link key={t.id} href={`/item/${t.id}`}><Art token={t} className="rounded-xl shadow-md" /></Link>
            ))}
            <div className="bg-background col-span-3 flex flex-col justify-between gap-4 rounded-xl p-4 shadow-md sm:col-span-2 sm:p-5">
              <div>
                <Link href={`/item/${feature.id}`} className="font-heading text-xl font-bold hover:underline sm:text-2xl">{feature.name}</Link>
                <p className="text-muted-foreground text-sm">by <Person address={s.collections[feature.slug].creator} /></p>
              </div>
              <div className="flex flex-wrap items-end justify-between gap-4">
              <dl className="flex gap-6 text-sm">
                <div>
                  <dt className="text-muted-foreground">{feature.auction.bids.length ? "Top bid" : "Opens at"}</dt>
                  <dd className="font-semibold"><Sol value={feature.auction.bids[0]?.amount ?? minimumBid(feature)} /></dd>
                </div>
                {feature.auction.endsAt && (
                  <div>
                    <dt className="text-muted-foreground">Ends in</dt>
                    <dd className="min-w-24 font-semibold"><Countdown until={feature.auction.endsAt} /></dd>
                  </div>
                )}
              </dl>
              <Button asChild className="max-sm:w-full"><Link href={`/item/${feature.id}`}>Place a bid</Link></Button>
              </div>
            </div>
            {wall[2] && <Link href={`/item/${wall[2].id}`} className="max-sm:hidden"><Art token={wall[2]} className="rounded-xl shadow-md" /></Link>}
          </div>
        )}
      </div>
    </section>
  )
}
