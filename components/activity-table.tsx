"use client"

import { ArrowRightLeft, Gavel, HandCoins, Sparkles, Tag, TagsIcon, Timer } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { Art, Empty, Person, Sol } from "@/components/bits"
import { Button } from "@/components/ui/button"
import { useMarket } from "@/lib/market/store"
import type { Activity, ActivityType } from "@/lib/market/types"
import { formatDateTime, timeAgo, useNow } from "@/lib/time"

export const ACTIVITY: Record<ActivityType, { label: string; Icon: typeof Tag }> = {
  sale: { label: "Sale", Icon: ArrowRightLeft },
  mint: { label: "Mint", Icon: Sparkles },
  list: { label: "Listing", Icon: Tag },
  offer: { label: "Offer", Icon: HandCoins },
  bid: { label: "Bid", Icon: Gavel },
  auction: { label: "Auction", Icon: Timer },
  delist: { label: "Delisted", Icon: TagsIcon },
}

const PAGE = 25

export function ActivityTable({ items, showItem = true }: { items: Activity[]; showItem?: boolean }) {
  const s = useMarket()
  const now = useNow()
  const [limit, setLimit] = useState(PAGE)
  if (items.length === 0) return <Empty title="No activity yet">Sales, listings, bids and mints will show up here.</Empty>
  return (
    <>
      <div className="relative overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-muted-foreground text-left">
            <tr className="border-b [&>th]:py-2.5 [&>th]:pr-4 [&>th]:font-medium">
              <th>Event</th>
              {showItem && <th>Item</th>}
              <th className="text-right">Price</th>
              <th className="max-md:hidden">From</th>
              <th className="max-md:hidden">To</th>
              <th className="!pr-0 text-right">When</th>
            </tr>
          </thead>
          <tbody>
            {items.slice(0, limit).map((a) => {
              const { label, Icon } = ACTIVITY[a.type]
              const token = a.tokenId ? s.tokens[a.tokenId] : undefined
              return (
                <tr key={a.id} className="border-b [&>td]:py-2.5 [&>td]:pr-4">
                  <td>
                    <span className="flex items-center gap-2 font-medium">
                      <Icon className="text-muted-foreground size-4 max-sm:hidden" /> {label}
                    </span>
                  </td>
                  {showItem && (
                    <td className="w-full max-w-0 sm:w-auto sm:max-w-64">
                      {token ? (
                        <Link href={`/item/${token.id}`} className="flex items-center gap-3 font-semibold hover:underline">
                          <Art token={token} alt="" className="size-10 shrink-0 rounded-md" />
                          <span className="line-clamp-2">{token.name}</span>
                        </Link>
                      ) : (
                        <Link href={`/collection/${a.slug}?tab=offers`} className="flex h-10 items-center font-semibold hover:underline">
                          <span className="truncate">Any {s.collections[a.slug].name}</span>
                        </Link>
                      )}
                    </td>
                  )}
                  <td className="text-right">{a.price ? <Sol value={a.price} className="font-semibold" /> : null}</td>
                  <td className="max-w-36 max-md:hidden">{a.type === "mint" ? null : <Person address={a.from} />}</td>
                  <td className="max-w-36 max-md:hidden">{a.to && <Person address={a.to} />}</td>
                  <td className="text-muted-foreground !pr-0 text-right whitespace-nowrap">
                    <time dateTime={new Date(a.at).toISOString()} title={formatDateTime(a.at)}>{timeAgo(a.at, now)}</time>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {items.length > limit && (
        <div className="mt-6 text-center">
          <Button variant="outline" onClick={() => setLimit(limit + PAGE * 2)}>Show more</Button>
        </div>
      )}
    </>
  )
}
