import type { Metadata } from "next"
import { DropsView } from "@/components/views/drops"

export const metadata: Metadata = { title: "Drops" }

export default function Page() {
  return <DropsView />
}
