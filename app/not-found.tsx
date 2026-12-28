import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <div className="page py-24 text-center">
      <h1 className="text-4xl font-extrabold">This page doesn&apos;t exist</h1>
      <p className="text-muted-foreground mt-3 mb-7">The link may be old, or the address has a typo.</p>
      <Button asChild><Link href="/">Go home</Link></Button>
    </div>
  )
}
