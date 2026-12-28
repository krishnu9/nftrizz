"use client"

import { Minus, Plus } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { Art, Countdown, Empty, Person, Sol, previewToken } from "@/components/bits"
import { DropCard, DropProgress, dropStatus } from "@/components/drop-card"
import { TokenCard, TokenGrid } from "@/components/token-card"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { activePhase, mint } from "@/lib/market/engine"
import { collectionTokens } from "@/lib/market/stats"
import { act, useMarket } from "@/lib/market/store"
import { formatDateTime, useNow } from "@/lib/time"
import { cn } from "@/lib/utils"

export function DropsView() {
  const s = useMarket()
  const now = useNow()
  const drops = Object.values(s.drops)
  const open = drops.filter((d) => dropStatus(d, now) === "live" || dropStatus(d, now) === "upcoming")
  const past = drops.filter((d) => !open.includes(d))
  return (
    <div className="page pt-10">
      <h1 className="text-4xl font-extrabold tracking-tight">Drops</h1>
      <p className="text-muted-foreground mt-2">Mint a piece straight from the artist. You see which one you got after you mint.</p>
      {open.length > 0 && <div className="mt-8 grid gap-5 lg:grid-cols-2">{open.map((d) => <DropCard key={d.slug} drop={d} />)}</div>}
      {past.length > 0 && (
        <>
          <h2 className="mt-14 mb-5 text-2xl font-bold">Finished</h2>
          <div className="grid gap-5 lg:grid-cols-2">{past.map((d) => <DropCard key={d.slug} drop={d} />)}</div>
        </>
      )}
    </div>
  )
}

export function DropView({ slug }: { slug: string }) {
  const s = useMarket()
  const now = useNow(1000)
  const [quantity, setQuantity] = useState(1)
  const [minted, setMinted] = useState<string[]>([])
  const drop = s.drops[slug]
  if (!drop) {
    return <div className="page pt-16"><Empty title="Drop not found" action={<Button asChild><Link href="/drops">See all drops</Link></Button>} /></div>
  }
  const collection = s.collections[slug]
  const status = dropStatus(drop, now)
  const phase = activePhase(drop, now)
  const next = drop.phases.find((p) => p.startsAt > now)
  const used = s.me ? (drop.mintedBy[s.me] ?? 0) : 0
  const allowed = phase ? Math.max(0, Math.min(phase.perWallet - used, drop.supply - drop.minted)) : 0
  const count = Math.min(quantity, Math.max(1, allowed))
  const latest = collectionTokens(s, slug).sort((a, b) => b.number - a.number).slice(0, 6)

  return (
    <div className="page pt-8">
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="grid grid-cols-2 gap-3 self-start">
          {[1, 2, 3, 4].map((i) => <Art key={i} token={previewToken(collection.style!, i)} alt={`Sample from ${collection.name}`} className="rounded-xl" />)}
        </div>
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{collection.name}</h1>
          <p className="text-muted-foreground mt-2">by <Person address={collection.creator} className="text-foreground font-semibold" /></p>
          <p className="mt-5 max-w-prose">{collection.description}</p>
          <div className="mt-7"><DropProgress drop={drop} /></div>

          <ol className="mt-7 space-y-2">
            {drop.phases.map((p) => {
              const live = p === phase && status === "live"
              return (
                <li key={p.name} className={cn("flex flex-wrap items-center justify-between gap-x-4 rounded-xl border p-4 text-sm", live && "border-primary bg-primary-soft", p.endsAt <= now && "text-muted-foreground")}>
                  <span>
                    <span className="block font-semibold">{p.name}</span>
                    {p.endsAt <= now ? "Ended" : live ? <>Ends in <Countdown until={p.endsAt} /></> : `Opens ${formatDateTime(p.startsAt)}`}
                  </span>
                  <span className="text-right"><Sol value={p.price} className="block font-semibold" />{p.perWallet} per wallet</span>
                </li>
              )
            })}
          </ol>

          <div className="mt-6">
            {status === "live" && phase ? (
              s.me && allowed === 0 ? (
                <p className="bg-surface rounded-xl p-4 text-sm">You&apos;ve minted all {phase.perWallet} you can in this phase.</p>
              ) : (
                <div className="flex gap-3">
                  <div className="flex items-center rounded-lg border">
                    <Button variant="ghost" size="icon" className="h-12" aria-label="One fewer" disabled={count <= 1} onClick={() => setQuantity(count - 1)}><Minus /></Button>
                    <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">{count}</span>
                    <Button variant="ghost" size="icon" className="h-12" aria-label="One more" disabled={count >= allowed} onClick={() => setQuantity(count + 1)}><Plus /></Button>
                  </div>
                  <Button
                    size="lg" className="flex-1"
                    onClick={() => {
                      const result = act((d, me, t) => mint(d, me, slug, count, t))
                      if (result) {
                        setMinted(result.value)
                        setQuantity(1)
                      }
                    }}
                  >
                    {s.me ? <>Mint for <Sol value={phase.price * count} className="[&>span]:text-current" /></> : "Connect wallet to mint"}
                  </Button>
                </div>
              )
            ) : status === "upcoming" && next ? (
              <p className="bg-surface rounded-xl p-4">Opens in <span className="font-semibold"><Countdown until={next.startsAt} /></span></p>
            ) : (
              <Button asChild size="lg"><Link href={`/collection/${slug}`}>Shop the collection</Link></Button>
            )}
          </div>
        </div>
      </div>
      {latest.length > 0 && (
        <section className="mt-14">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-2xl font-bold">Latest mints</h2>
            <Link href={`/collection/${slug}`} className="text-muted-foreground hover:text-foreground text-sm font-semibold">See collection</Link>
          </div>
          <TokenGrid>{latest.map((t) => <TokenCard key={t.id} token={t} />)}</TokenGrid>
        </section>
      )}
      <Dialog open={minted.length > 0} onOpenChange={(open) => !open && setMinted([])}>
        <DialogContent title={minted.length === 1 ? "Here's your mint" : `Here are your ${minted.length} mints`}>
          <div className={cn("grid gap-3 overflow-y-auto px-5 pb-5", minted.length > 1 && "grid-cols-2")}>
            {minted.map((id) => s.tokens[id] && (
              <Link key={id} href={`/item/${id}`} className="text-sm">
                <Art token={s.tokens[id]} className="animate-in fade-in-0 zoom-in-75 fill-mode-backwards rounded-xl duration-500" />
                <span className="mt-1.5 block font-semibold">{s.tokens[id].name}</span>
                <span className="text-muted-foreground">Rarity rank {s.tokens[id].rank} of {drop.minted}</span>
              </Link>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
