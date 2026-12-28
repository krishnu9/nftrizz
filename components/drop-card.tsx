"use client"

import Link from "next/link"
import { Art, Countdown, Sol, previewToken } from "@/components/bits"
import { activePhase } from "@/lib/market/engine"
import { useMarket } from "@/lib/market/store"
import type { Drop } from "@/lib/market/types"
import { useNow } from "@/lib/time"

export type DropStatus = "live" | "upcoming" | "sold out" | "ended"

export function dropStatus(drop: Drop, now: number): DropStatus {
  if (drop.minted >= drop.supply) return "sold out"
  if (activePhase(drop, now)) return "live"
  return drop.phases.some((p) => p.startsAt > now) ? "upcoming" : "ended"
}

export function DropProgress({ drop }: { drop: Drop }) {
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-sm">
        <span className="font-semibold tabular-nums">{drop.minted} minted</span>
        <span className="text-muted-foreground tabular-nums">of {drop.supply}</span>
      </div>
      <div className="bg-border h-2 overflow-hidden rounded-full" role="progressbar" aria-label="Minted" aria-valuenow={drop.minted} aria-valuemin={0} aria-valuemax={drop.supply}>
        <div className="bg-primary h-full rounded-full transition-[width] duration-500" style={{ width: `${(drop.minted / drop.supply) * 100}%` }} />
      </div>
    </div>
  )
}

export function DropCard({ drop }: { drop: Drop }) {
  const s = useMarket()
  const now = useNow(5000)
  const collection = s.collections[drop.slug]
  const status = dropStatus(drop, now)
  const phase = activePhase(drop, now)
  const next = drop.phases.find((p) => p.startsAt > now)
  return (
    <Link href={`/drops/${drop.slug}`} className="group block overflow-hidden rounded-2xl border">
      <div className="grid grid-cols-3">
        {[1, 2, 3].map((i) => <Art key={i} token={previewToken(collection.style!, i)} alt="" />)}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 p-5">
        <div>
          <h3 className="text-xl font-bold group-hover:underline">{collection.name}</h3>
          <p className="text-muted-foreground text-sm">by {s.accounts[collection.creator].name}</p>
        </div>
        <div className="w-48">
          {status === "upcoming" && next ? (
            <p className="text-sm">
              <span className="text-muted-foreground">Opens in </span><span className="font-semibold"><Countdown until={next.startsAt} /></span>
              <span className="text-muted-foreground block">From <Sol value={next.price} className="text-foreground font-semibold" /></span>
            </p>
          ) : (
            <>
              <DropProgress drop={drop} />
              <p className="mt-1.5 text-sm">{phase && status === "live" ? <>Minting at <Sol value={phase.price} className="font-semibold" /></> : status === "sold out" ? "Sold out" : "Ended"}</p>
            </>
          )}
        </div>
      </div>
    </Link>
  )
}

