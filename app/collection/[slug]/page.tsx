import type { Metadata } from "next"
import { CollectionView } from "@/components/views/collection"
import { collectionInfo } from "@/lib/titles"

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return collectionInfo((await params).slug)
}

export default async function Page({ params }: Props) {
  const { slug } = await params
  return <CollectionView key={slug} slug={slug} />
}
