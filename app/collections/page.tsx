import type { Metadata } from "next"
import { CollectionsView } from "@/components/views/collections"

export const metadata: Metadata = { title: "Collections" }

export default function Page() {
  return <CollectionsView />
}
