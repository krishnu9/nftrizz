import type { Metadata } from "next"
import { CreateView } from "@/components/views/create"

export const metadata: Metadata = { title: "Create" }

export default function Page() {
  return <CreateView />
}
