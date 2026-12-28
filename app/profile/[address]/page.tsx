import type { Metadata } from "next"
import { ProfileView } from "@/components/views/profile"

export const metadata: Metadata = { title: "Profile" }

export default async function Page({ params }: { params: Promise<{ address: string }> }) {
  const { address } = await params
  return <ProfileView key={address} address={address} />
}
