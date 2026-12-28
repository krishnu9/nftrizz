import { createRng } from "@/lib/rng"
import type { ArtStyle, Traits } from "@/lib/market/types"
import { PAINTERS } from "./styles"

export type ArtInput = { style?: ArtStyle; seed: number; traits: Traits; image?: string }

export function renderSvg(style: ArtStyle, traits: Traits, seed: number): string {
  const body = PAINTERS[style](traits, createRng(seed ^ 0x9e3779b9))
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="800" height="800">${body}</svg>`
}

const cache = new Map<string, string>()

/** An image source for a token. Drawn once per token and then reused. */
export function artSrc(token: ArtInput): string {
  if (token.image) return token.image
  if (!token.style) return ""
  const key = `${token.style}:${token.seed}:${Object.values(token.traits).join()}`
  let src = cache.get(key)
  if (!src) {
    src = `data:image/svg+xml,${encodeURIComponent(renderSvg(token.style, token.traits, token.seed))}`
    cache.set(key, src)
  }
  return src
}
