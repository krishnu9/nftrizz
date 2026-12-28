import { CATALOG } from "@/lib/market/seed"

/** Page titles for links. Items made in the browser aren't known here, so they get a plain title. */
export function collectionInfo(slug: string) {
  const entry = CATALOG.find((c) => c.slug === slug)
  return entry ? { title: entry.name, description: entry.description } : { title: "Collection" }
}

export function itemInfo(id: string) {
  const [, slug, number] = id.match(/^(.+)-(\d+)$/) ?? []
  const entry = CATALOG.find((c) => c.slug === slug)
  return entry ? { title: `${entry.name} #${number}`, description: entry.description } : { title: "Item" }
}
