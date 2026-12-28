"use client"

import { useMemo, useState } from "react"
import { Person } from "@/components/bits"
import { Chart } from "@/components/charts"
import { Segmented } from "@/components/ui/controls"
import { DAY } from "@/lib/market/engine"
import { toSol } from "@/lib/market/money"
import { collectionTokens, dailyVolume, getStats } from "@/lib/market/stats"
import { useMarket } from "@/lib/market/store"
import { formatDateTime, formatDay, useNow } from "@/lib/time"

/** Group listing prices into even steps from the floor up. */
function priceBuckets(prices: number[], count = 8) {
  if (prices.length === 0) return []
  const [min, max] = [Math.min(...prices), Math.max(...prices)]
  const step = (max - min) / count || 1
  const n = max === min ? 1 : count
  const fmt = (v: number) => v.toFixed(max < 10 ? 1 : 0)
  return Array.from({ length: n }, (_, i) => ({
    label: `${fmt(min + i * step)}–${fmt(min + (i + 1) * step)}`,
    value: prices.filter((p) => Math.min(n - 1, Math.floor((p - min) / step)) === i).length,
  }))
}

export function CollectionAnalytics({ slug }: { slug: string }) {
  const s = useMarket()
  const now = useNow()
  const [days, setDays] = useState<"7" | "30">("30")
  const { floor } = getStats(s)[slug]
  const tokens = useMemo(() => collectionTokens(s, slug), [s, slug])

  const floors = s.floors[slug].filter((p) => p.at >= now - Number(days) * DAY).map((p) => ({ label: formatDateTime(p.at), value: toSol(p.price) }))
  if (floor !== null) floors.push({ label: "Now", value: toSol(floor) })
  const volume = dailyVolume(s, slug, Number(days), now).map((d) => ({
    label: formatDay(d.at), value: d.volume, note: `${d.sales} ${d.sales === 1 ? "sale" : "sales"}`,
  }))
  const depth = priceBuckets(tokens.flatMap((t) => (t.listing ? [toSol(t.listing.price)] : [])))
  const held: Record<string, number> = {}
  for (const t of tokens) held[t.owner] = (held[t.owner] ?? 0) + 1
  const holders = Object.entries(held).sort((a, b) => b[1] - a[1]).slice(0, 6)
  const most = holders[0]?.[1] ?? 1

  return (
    <div className="space-y-8">
      <Segmented label="Time range" value={days} onChange={setDays} options={[{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }]} />
      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">
        <Chart title="Floor price" kind="line" points={floors} />
        <Chart title="Daily volume" kind="bar" points={volume.some((d) => d.value > 0) ? volume : []} />
        <Chart title="Listings by price" kind="bar" points={depth} unit="listed" />
        <section>
          <h3 className="mb-3 text-base font-bold">Largest holders</h3>
          <ul className="space-y-1 text-sm">
            {holders.map(([address, n]) => (
              <li key={address} className="grid grid-cols-[9rem_1fr_5.5rem] items-center gap-3 py-1">
                <Person address={address} avatar />
                <span className="bg-surface h-2 overflow-hidden rounded-full"><span className="bg-primary block h-full rounded-full" style={{ width: `${(n / most) * 100}%` }} /></span>
                <span className="text-right tabular-nums">{n} <span className="text-muted-foreground">({((n / tokens.length) * 100).toFixed(0)}%)</span></span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
