"use client"

import { SearchIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { Art, Avatar, Sol, coverToken, personName } from "@/components/bits"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { getStats } from "@/lib/market/stats"
import { useMarket } from "@/lib/market/store"
import type { MarketState } from "@/lib/market/types"
import { cn } from "@/lib/utils"

type Hit = { key: string; href: string; art: React.ReactNode; title: string; detail: React.ReactNode }

function findHits(s: MarketState, query: string): Hit[] {
  const q = query.trim().toLowerCase()
  const stats = getStats(s)
  const collections = Object.values(s.collections)
    .filter((c) => !q || c.name.toLowerCase().includes(q) || personName(s, c.creator).toLowerCase().includes(q))
    .sort((a, b) => stats[b.slug].volume.week - stats[a.slug].volume.week)
    .slice(0, 5)
    .map((c): Hit => {
      const cover = coverToken(s, c.slug)
      return {
        key: c.slug, href: `/collection/${c.slug}`, title: c.name,
        art: cover && <Art token={cover} alt="" className="size-10 rounded-md" />,
        detail: `Collection by ${personName(s, c.creator)}`,
      }
    })
  if (!q) return collections
  const items = Object.values(s.tokens)
    .filter((t) => t.name.toLowerCase().includes(q) || Object.values(t.traits).some((v) => v.toLowerCase() === q))
    .slice(0, 8)
    .map((t): Hit => ({
      key: t.id, href: `/item/${t.id}`, title: t.name,
      art: <Art token={t} alt="" className="size-10 rounded-md" />,
      detail: t.listing ? <Sol value={t.listing.price} /> : t.auction ? "In auction" : "Not listed",
    }))
  const people = Object.values(s.accounts)
    .filter((a) => a.name.toLowerCase().includes(q) || a.address.toLowerCase() === q)
    .slice(0, 3)
    .map((a): Hit => ({
      key: a.address, href: `/profile/${a.address}`, title: a.name,
      art: <Avatar address={a.address} className="size-10" />, detail: "Profile",
    }))
  return [...collections, ...items, ...people]
}

export function Search() {
  const s = useMarket()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const hits = useMemo(() => (open ? findHits(s, query) : []), [s, query, open])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const go = (href: string) => {
    setOpen(false)
    setQuery("")
    setActive(0)
    router.push(href)
  }

  return (
    <>
      <button
        type="button"
        aria-label="Search"
        onClick={() => setOpen(true)}
        className="text-muted-foreground hover:bg-surface flex h-10 items-center gap-2 rounded-lg px-3 text-sm md:border-input md:w-56 md:border xl:w-72"
      >
        <SearchIcon className="max-md:text-foreground size-4" />
        <span className="max-md:hidden">Search</span>
        <kbd className="ml-auto font-sans text-xs max-md:hidden">Ctrl K</kbd>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Search" hideTitle className="top-24 max-w-xl translate-y-0">
          <div className="flex items-center gap-3 border-b px-5 pr-14">
            <SearchIcon className="text-muted-foreground size-5" />
            <input
              autoFocus
              role="combobox"
              aria-expanded
              aria-controls="search-results"
              aria-activedescendant={hits[active] && `hit-${active}`}
              value={query}
              placeholder="Collections, items, traits or people"
              onChange={(e) => {
                setQuery(e.target.value)
                setActive(0)
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") setActive((i) => Math.min(i + 1, hits.length - 1))
                else if (e.key === "ArrowUp") setActive((i) => Math.max(i - 1, 0))
                else if (e.key === "Enter" && hits[active]) go(hits[active].href)
                else return
                e.preventDefault()
              }}
              className="placeholder:text-muted-foreground h-15 w-full bg-transparent text-base outline-none"
            />
          </div>
          <ul id="search-results" role="listbox" aria-label="Results" className="max-h-[60dvh] overflow-y-auto p-2">
            {hits.map((h, i) => (
              <li
                key={h.key}
                id={`hit-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseMove={() => setActive(i)}
                onClick={() => go(h.href)}
                className={cn("flex cursor-pointer items-center gap-3 rounded-lg p-2", i === active && "bg-surface")}
              >
                {h.art}
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{h.title}</span>
                  <span className="text-muted-foreground block text-sm">{h.detail}</span>
                </span>
              </li>
            ))}
            {hits.length === 0 && <li className="text-muted-foreground p-6 text-center text-sm">Nothing matches “{query}”.</li>}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  )
}
