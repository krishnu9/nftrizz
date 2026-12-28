"use client"

import { useState } from "react"
import { ACTIVITY, ActivityTable } from "@/components/activity-table"
import { Select } from "@/components/ui/select"
import { useMarket } from "@/lib/market/store"
import type { ActivityType } from "@/lib/market/types"
import { cn } from "@/lib/utils"

export function ActivityView() {
  const s = useMarket()
  const [types, setTypes] = useState<ActivityType[]>([])
  const [slug, setSlug] = useState("all")
  const items = s.activity.filter((a) => (!types.length || types.includes(a.type)) && (slug === "all" || a.slug === slug))
  return (
    <div className="page pt-10">
      <h1 className="text-4xl font-extrabold tracking-tight">Activity</h1>
      <div className="mt-6 mb-4 flex flex-wrap items-center gap-2">
        {(Object.keys(ACTIVITY) as ActivityType[]).map((t) => {
          const on = types.includes(t)
          return (
            <button
              key={t} type="button" aria-pressed={on}
              onClick={() => setTypes(on ? types.filter((x) => x !== t) : [...types, t])}
              className={cn("h-9 rounded-full border px-3.5 text-sm font-semibold", on ? "border-primary bg-primary-soft" : "border-input hover:bg-surface")}
            >
              {ACTIVITY[t].label}
            </button>
          )
        })}
        <Select
          label="Collection" value={slug} onChange={setSlug} className="sm:ml-auto"
          options={[{ value: "all", label: "All collections" }, ...Object.values(s.collections).map((c) => ({ value: c.slug, label: c.name }))]}
        />
      </div>
      <ActivityTable key={types.join() + slug} items={items} />
    </div>
  )
}
