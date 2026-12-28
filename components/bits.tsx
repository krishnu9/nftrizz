"use client"

import { BadgeCheck, Heart } from "lucide-react"
import Link from "next/link"
import { artSrc, type ArtInput } from "@/lib/art/render"
import { rollTraits } from "@/lib/art/traits"
import { formatSol } from "@/lib/market/money"
import { toggleFavorite, useMarket, useStore } from "@/lib/market/store"
import type { Address, Collection, Lamports, MarketState, Token } from "@/lib/market/types"
import { createRng, hash } from "@/lib/rng"
import { timeLeft, useNow } from "@/lib/time"
import { cn } from "@/lib/utils"

export function Sol({ value, className }: { value: Lamports | null | undefined; className?: string }) {
  if (value === null || value === undefined) return <span className={cn("text-muted-foreground", className)}>None</span>
  return (
    <span className={cn("whitespace-nowrap tabular-nums", className)}>
      {formatSol(value)}
      <span className="text-muted-foreground ml-1 text-[0.75em] font-medium">SOL</span>
    </span>
  )
}

export function Change({ value }: { value: number | null }) {
  if (value === null) return <span className="text-muted-foreground">New</span>
  const pct = Math.abs(value * 100).toFixed(1)
  if (pct === "0.0") return <span className="text-muted-foreground tabular-nums">0.0%</span>
  return (
    <span className={cn("tabular-nums", value > 0 ? "text-positive" : "text-negative")}>
      {value > 0 ? "+" : "−"}{pct}%
    </span>
  )
}

export function Art({ token, className, alt }: { token: ArtInput & { name?: string }; className?: string; alt?: string }) {
  return (
    <img
      src={artSrc(token)}
      alt={alt ?? token.name ?? ""}
      loading="lazy"
      decoding="async"
      className={cn("bg-surface aspect-square w-full object-cover", className)}
    />
  )
}

/** Everyone gets a critter made from their address. */
export function Avatar({ address, className }: { address: Address; className?: string }) {
  const seed = hash(address)
  return (
    <Art
      token={{ style: "critters", seed, traits: rollTraits("critters", createRng(seed)) }}
      alt=""
      className={cn("size-8 shrink-0 rounded-full", className)}
    />
  )
}

export function shortAddress(address: Address) {
  return `${address.slice(0, 4)}…${address.slice(-4)}`
}

export function personName(s: MarketState, address: Address) {
  if (address === s.me) return "You"
  return s.accounts[address]?.name ?? shortAddress(address)
}

export function Person({ address, avatar, className }: { address: Address; avatar?: boolean; className?: string }) {
  const s = useMarket()
  return (
    <Link href={`/profile/${address}`} className={cn("inline-flex max-w-full items-center gap-1.5 hover:underline", className)}>
      {avatar && <Avatar address={address} className="size-5" />}
      <span className="truncate">{personName(s, address)}</span>
    </Link>
  )
}

export function Verified({ collection }: { collection: Collection }) {
  if (!collection.verified) return null
  return <BadgeCheck role="img" aria-label="Verified" className="text-primary inline size-[1.1em] shrink-0 align-[-0.18em]" />
}

export function Countdown({ until }: { until: number }) {
  const now = useNow(1000)
  return <span className="tabular-nums">{timeLeft(until, now)}</span>
}

export function FavoriteButton({ id, className }: { id: string; className?: string }) {
  const on = useStore((s) => s.market?.favorites.includes(id) ?? false)
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? "Remove from favourites" : "Add to favourites"}
      onClick={() => toggleFavorite(id)}
      className={cn("bg-background/90 hover:bg-background grid size-9 place-items-center rounded-full", className)}
    >
      <Heart className={cn("size-4", on && "fill-primary text-primary")} />
    </button>
  )
}

export function Empty({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="bg-surface flex flex-col items-center rounded-2xl px-6 py-14 text-center">
      <p className="font-heading text-lg font-bold">{title}</p>
      {children && <p className="text-muted-foreground mt-1 max-w-sm text-sm">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** The rarest token stands in for the whole collection. */
export function coverToken(s: MarketState, slug: string): (ArtInput & { name?: string }) | undefined {
  let best: Token | undefined
  for (const t of Object.values(s.tokens)) if (t.slug === slug && (!best || t.rank < best.rank)) best = t
  if (best) return best
  const style = s.collections[slug]?.style
  return style && previewToken(style, 1)
}

/** Sample art for a style, for drops with nothing minted yet. */
export function previewToken(style: NonNullable<Token["style"]>, i: number): ArtInput & { name?: string } {
  const seed = hash(`preview-${style}-${i}`)
  return { style, seed, traits: rollTraits(style, createRng(seed)) }
}
