"use client"

import { Bell } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { update, useMarket } from "@/lib/market/store"
import { timeAgo, useNow } from "@/lib/time"
import { cn } from "@/lib/utils"

export function Notifications() {
  const { notices, me } = useMarket()
  const now = useNow()
  if (!me) return null
  const unread = notices.filter((n) => !n.read).length
  const markRead = () =>
    update((s) => {
      for (const n of s.notices) n.read = true
    })
  return (
    <Popover onOpenChange={(open) => !open && unread > 0 && markRead()}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications, ${unread} unread`}>
          <Bell />
          {unread > 0 && <span className="bg-primary absolute top-2 right-2 size-2 rounded-full" />}
        </Button>
      </PopoverTrigger>
      <PopoverContent>
        <p className="font-heading px-4 pt-4 pb-2 text-lg font-bold">Notifications</p>
        {notices.length === 0 ? (
          <p className="text-muted-foreground px-4 pb-5 text-sm">Sales, bids and offers on your items show up here.</p>
        ) : (
          <ul className="max-h-96 overflow-y-auto p-2 pt-0">
            {notices.map((n) => (
              <li key={n.id}>
                <PopoverClose asChild>
                  <Link href={n.href} className="hover:bg-surface flex gap-3 rounded-lg p-2.5 text-sm">
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-border" : "bg-primary")} />
                    <span>
                      {n.text}
                      <span className="text-muted-foreground block text-xs">{timeAgo(n.at, now)}</span>
                    </span>
                  </Link>
                </PopoverClose>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  )
}
