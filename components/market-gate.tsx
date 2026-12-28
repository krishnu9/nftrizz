"use client"

import { useEffect } from "react"
import { startMarket, useStore } from "@/lib/market/store"

/** Loads the market in the browser. Pages render once it's there. */
export function MarketGate({ children }: { children: React.ReactNode }) {
  const ready = useStore((s) => s.market !== null)
  useEffect(() => startMarket(), [])
  if (ready) return children
  return (
    <div className="page animate-pulse py-10" role="status" aria-label="Loading the market">
      <div className="bg-surface h-72 rounded-2xl" />
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="bg-surface aspect-square rounded-xl" />
        ))}
      </div>
    </div>
  )
}
