import type { Lamports } from "./types"

export const SOL = 1_000_000_000
export const MARKET_FEE_BPS = 200

export const toLamports = (sol: number): Lamports => Math.round(sol * SOL)
export const toSol = (lamports: Lamports) => lamports / SOL

/** Round to the nearest 0.01 SOL, with a minimum of 0.01. */
export const tidy = (lamports: number): Lamports =>
  Math.max(1, Math.round(lamports / 10_000_000)) * 10_000_000

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })
const plain = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 })
const small = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 })

export function formatSol(lamports: Lamports): string {
  const sol = toSol(lamports)
  if (Math.abs(sol) >= 10_000) return compact.format(sol)
  if (Math.abs(sol) >= 1) return plain.format(sol)
  return small.format(sol)
}

/** Parse what someone typed into a price field. Returns null when it isn't a usable price. */
export function parseSol(text: string): Lamports | null {
  if (!/^\s*\d*\.?\d*\s*$/.test(text)) return null
  const value = Number(text)
  if (!Number.isFinite(value) || value < 0.001 || value > 1_000_000) return null
  return toLamports(value)
}

/** The buyer pays the listed price. Fee and royalty come out of what the seller receives. */
export function splitSale(price: Lamports, royaltyBps: number) {
  const fee = Math.floor((price * MARKET_FEE_BPS) / 10_000)
  const royalty = Math.floor((price * royaltyBps) / 10_000)
  return { fee, royalty, proceeds: price - fee - royalty }
}
