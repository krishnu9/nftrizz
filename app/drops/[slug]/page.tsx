import type { Metadata } from "next"
import { DropView } from "@/components/views/drops"
import { collectionInfo } from "@/lib/titles"

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return collectionInfo((await params).slug)
}

export default async function Page({ params }: Props) {
  const { slug } = await params
  return <DropView key={slug} slug={slug} />
}
