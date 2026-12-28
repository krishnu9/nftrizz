"use client"

import { produce } from "immer"
import { toast } from "sonner"
import { create } from "zustand"
import { createRng } from "@/lib/rng"
import { tick } from "./bots"
import { MarketError, connect, settleDue } from "./engine"
import { STATE_VERSION, createMarket, makeAddress } from "./seed"
import type { Address, Lamports, MarketState } from "./types"

const KEY = "nftrizz:market"
const PREFS_KEY = "nftrizz:prefs"
const TICK_MS = 9_000

type CartItem = { id: string; price: Lamports }

type Store = {
  /** Null until it has loaded in the browser. */
  market: MarketState | null
  cart: CartItem[]
  cartOpen: boolean
  walletOpen: boolean
  liveMarket: boolean
  setCartOpen: (open: boolean) => void
  setWalletOpen: (open: boolean) => void
  setLiveMarket: (on: boolean) => void
  addToCart: (items: CartItem[]) => void
  removeFromCart: (id: string) => void
  clearCart: () => void
}

export const useStore = create<Store>()((set) => ({
  market: null,
  cart: [],
  cartOpen: false,
  walletOpen: false,
  liveMarket: true,
  setCartOpen: (cartOpen) => set({ cartOpen }),
  setWalletOpen: (walletOpen) => set({ walletOpen }),
  setLiveMarket: (liveMarket) => {
    set({ liveMarket })
    localStorage.setItem(PREFS_KEY, JSON.stringify({ liveMarket }))
  },
  addToCart: (items) =>
    set((s) => ({
      cart: [...s.cart, ...items.filter((i) => !s.cart.some((c) => c.id === i.id))].slice(0, 50),
    })),
  removeFromCart: (id) => set((s) => ({ cart: s.cart.filter((c) => c.id !== id) })),
  clearCart: () => set({ cart: [] }),
}))

/** The loaded market. Only use this inside pages, which render after it has loaded. */
export function useMarket(): MarketState {
  const market = useStore((s) => s.market)
  if (!market) throw new Error("useMarket was used before the market loaded")
  return market
}

export function useMe(): Address | null {
  return useStore((s) => s.market?.me ?? null)
}

// Saving

let saveTimer: ReturnType<typeof setTimeout> | undefined

function save() {
  clearTimeout(saveTimer)
  saveTimer = undefined
  const { market } = useStore.getState()
  if (!market) return
  try {
    localStorage.setItem(KEY, JSON.stringify(market))
  } catch {
    toast.error("Your browser's storage is full, so new changes won't be kept after you close this tab.", {
      id: "storage",
    })
  }
}

function saveSoon() {
  saveTimer ??= setTimeout(save, 400)
}

function read(raw: string | null): MarketState | null {
  if (!raw) return null
  try {
    const state = JSON.parse(raw) as MarketState
    return state.version === STATE_VERSION ? state : null
  } catch {
    return null
  }
}

function setMarket(market: MarketState) {
  useStore.setState((s) => ({
    market,
    // Drop anything that sold or was delisted while it sat in the cart.
    cart: s.cart.every((c) => market.tokens[c.id]?.listing)
      ? s.cart
      : s.cart.filter((c) => market.tokens[c.id]?.listing),
  }))
}

// Acting on the market

/**
 * Run a marketplace action. Shows the reason and returns undefined if it isn't allowed.
 * Opens the wallet dialog if there's no wallet yet.
 */
export function act<T>(
  change: (s: MarketState, me: Address, now: number) => T,
  success?: string
): { value: T } | undefined {
  const { market } = useStore.getState()
  if (!market) return
  if (!market.me) {
    useStore.getState().setWalletOpen(true)
    return
  }
  const me = market.me
  const now = Date.now()
  let value: T
  try {
    const next = produce(market, (draft) => {
      settleDue(draft, now)
      value = change(draft, me, now)
    })
    setMarket(next)
  } catch (error) {
    if (!(error instanceof MarketError)) throw error
    toast.error(error.message)
    return
  }
  saveSoon()
  if (success) toast.success(success)
  return { value: value! }
}

/** Changes that need no wallet, such as favourites and reading notifications. */
export function update(change: (s: MarketState) => void) {
  const { market } = useStore.getState()
  if (!market) return
  setMarket(produce(market, (draft) => void change(draft)))
  saveSoon()
}

export function connectWallet() {
  update((s) => connect(s, makeAddress(createRng(crypto.getRandomValues(new Uint32Array(1))[0])), Date.now()))
  useStore.setState({ walletOpen: false })
}

export function disconnectWallet() {
  update((s) => {
    s.me = null
  })
  useStore.setState({ cart: [] })
}

export function resetMarket() {
  setMarket(createMarket(Date.now()))
  useStore.setState({ cart: [] })
  save()
}

export function toggleFavorite(id: string) {
  update((s) => {
    const i = s.favorites.indexOf(id)
    if (i >= 0) s.favorites.splice(i, 1)
    else s.favorites.unshift(id)
  })
}

/** Load the saved market and keep it moving. Returns a cleanup function. */
export function startMarket(): () => void {
  try {
    const prefs = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}")
    if (prefs.liveMarket === false) useStore.setState({ liveMarket: false })
  } catch {
    // Unreadable preferences fall back to the defaults.
  }
  const saved = read(localStorage.getItem(KEY))
  const now = Date.now()
  setMarket(saved ? produce(saved, (d) => void settleDue(d, now)) : createMarket(now))
  saveSoon()

  const rng = createRng(now)
  const timer = setInterval(() => {
    const { market, liveMarket } = useStore.getState()
    // Only the visible tab runs the market, so two tabs don't overwrite each other.
    if (!market || document.visibilityState !== "visible") return
    const seen = market.notices[0]?.id
    const next = produce(market, (d) => tick(d, Date.now(), rng, liveMarket))
    if (next === market) return
    setMarket(next)
    saveSoon()
    const latest = next.notices[0]
    if (latest && latest.id !== seen) toast(latest.text)
  }, TICK_MS)

  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return
    const other = read(e.newValue)
    if (other) setMarket(other)
  }
  const onHide = () => {
    if (saveTimer) save()
  }
  window.addEventListener("storage", onStorage)
  window.addEventListener("pagehide", onHide)
  document.addEventListener("visibilitychange", onHide)
  return () => {
    clearInterval(timer)
    window.removeEventListener("storage", onStorage)
    window.removeEventListener("pagehide", onHide)
    document.removeEventListener("visibilitychange", onHide)
  }
}
