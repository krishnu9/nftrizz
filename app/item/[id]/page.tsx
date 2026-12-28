import type { Metadata } from "next"
import { ItemView } from "@/components/views/item"
import { itemInfo } from "@/lib/titles"

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return itemInfo((await params).id)
}

export default async function Page({ params }: Props) {
  const { id } = await params
  return <ItemView key={id} id={id} />
}
