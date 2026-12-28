"use client"

import { ArrowDown } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { Art, Change, Empty, Sol, Verified, coverToken } from "@/components/bits"
import { RANGE_OPTIONS } from "@/components/views/home"
import { Segmented } from "@/components/ui/controls"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { getStats, type CollectionStats, type Range } from "@/lib/market/stats"
import { useMarket } from "@/lib/market/store"
import { cn } from "@/lib/utils"

type Column = "volume" | "change" | "sales" | "floor" | "topOffer" | "owners" | "listed"
const COLUMNS: { key: Column; label: string; hide?: string }[] = [
  { key: "floor", label: "Floor" },
  { key: "change", label: "Change", hide: "max-md:hidden" },
  { key: "topOffer", label: "Top offer", hide: "max-lg:hidden" },
  { key: "volume", label: "Volume" },
  { key: "sales", label: "Sales", hide: "max-md:hidden" },
  { key: "owners", label: "Owners", hide: "max-lg:hidden" },
  { key: "listed", label: "Listed", hide: "max-lg:hidden" },
]

const read = (st: CollectionStats, key: Column, range: Range): number => {
  if (key === "volume" || key === "sales") return st[key][range]
  if (key === "change") return st.change[range] ?? -Infinity
  if (key === "listed") return st.items ? st.listed / st.items : 0
  return st[key] ?? -1
}

export function CollectionsView() {
  const s = useMarket()
  const [range, setRange] = useState<Range>("week")
  const [sort, setSort] = useState<Column>("volume")
  const [category, setCategory] = useState("all")
  const [query, setQuery] = useState("")
  const stats = getStats(s)
  const rows = Object.values(s.collections)
    .filter((c) => stats[c.slug].items > 0)
    .filter((c) => category === "all" || c.category === category)
    .filter((c) => c.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => read(stats[b.slug], sort, range) - read(stats[a.slug], sort, range))

  return (
    <div className="page pt-10">
      <h1 className="text-4xl font-extrabold tracking-tight">Collections</h1>
      <div className="mt-6 mb-4 flex flex-wrap gap-3">
        <Input type="search" aria-label="Filter collections" placeholder="Filter by name" value={query} onChange={(e) => setQuery(e.target.value)} className="sm:w-60" />
        <Select
          label="Category" value={category} onChange={setCategory} className="max-sm:flex-1"
          options={[{ value: "all", label: "All categories" }, ...["Characters", "Generative", "Architecture", "Collectibles"].map((c) => ({ value: c, label: c }))]}
        />
        <Segmented label="Time range" value={range} onChange={setRange} options={RANGE_OPTIONS} className="sm:ml-auto" />
      </div>
      {rows.length === 0 ? (
        <Empty title="No collections match">Try another name or category.</Empty>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-muted-foreground border-b text-right">
              <th className="py-3 text-left font-medium">Collection</th>
              {COLUMNS.map((c) => (
                <th key={c.key} aria-sort={sort === c.key ? "descending" : undefined} className={cn("py-3 pl-4 font-medium", c.hide)}>
                  <button type="button" onClick={() => setSort(c.key)} className={cn("hover:text-foreground inline-flex items-center gap-1", sort === c.key && "text-foreground font-semibold")}>
                    {sort === c.key && <ArrowDown className="size-3.5" />}{c.label}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const st = stats[c.slug]
              return (
                <tr key={c.slug} className="hover:bg-surface relative border-b text-right tabular-nums [&>td]:pl-4">
                  <th scope="row" className="py-3 text-left font-normal">
                    <span className="flex items-center gap-3">
                      <Art token={coverToken(s, c.slug)!} alt="" className="size-12 rounded-lg sm:size-14" />
                      <span className="min-w-0">
                        <Link href={`/collection/${c.slug}`} className="font-semibold after:absolute after:inset-0">{c.name}</Link> <Verified collection={c} />
                        <span className="text-muted-foreground block max-sm:hidden">by {s.accounts[c.creator].name}</span>
                      </span>
                    </span>
                  </th>
                  <td><Sol value={st.floor} className="font-semibold" /></td>
                  <td className="max-md:hidden"><Change value={st.change[range]} /></td>
                  <td className="max-lg:hidden"><Sol value={st.topOffer} /></td>
                  <td><Sol value={st.volume[range]} className="font-semibold" /></td>
                  <td className="max-md:hidden">{st.sales[range]}</td>
                  <td className="max-lg:hidden">{st.owners}</td>
                  <td className="max-lg:hidden">{Math.round((st.listed / st.items) * 100)}%</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}
