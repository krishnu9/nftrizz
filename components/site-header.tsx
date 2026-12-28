"use client"

import { Menu, ShoppingBag } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { CartSheet } from "@/components/cart-sheet"
import { Logo } from "@/components/logo"
import { MainNav } from "@/components/main-nav"
import { Notifications } from "@/components/notifications"
import { Search } from "@/components/search"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { Dialog, DialogTrigger, SheetContent } from "@/components/ui/dialog"
import { WalletDialog, WalletMenu } from "@/components/wallet"
import { homeConfig } from "@/config/home"
import { useStore } from "@/lib/market/store"

export function SiteHeader() {
  const ready = useStore((s) => s.market !== null)
  const count = useStore((s) => s.cart.length)
  const setCartOpen = useStore((s) => s.setCartOpen)
  return (
    <header className="bg-background sticky top-0 z-40 border-b">
      <div className="page flex h-16 items-center gap-2">
        <MobileMenu />
        <Link href="/" aria-label="NFTRizz home" className="mr-3 max-sm:[&_span]:text-lg">
          <Logo />
        </Link>
        <MainNav items={homeConfig.mainNav} className="max-lg:hidden" />
        <div className="ml-auto flex items-center gap-1">
          {ready && <Search />}
          <span className="max-sm:hidden"><ThemeToggle /></span>
          {ready && <Notifications />}
          <Button variant="ghost" size="icon" className="relative" aria-label={`Cart, ${count} items`} onClick={() => setCartOpen(true)}>
            <ShoppingBag />
            {count > 0 && (
              <span className="bg-primary text-primary-foreground absolute top-0.5 right-0.5 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold tabular-nums">
                {count}
              </span>
            )}
          </Button>
          <WalletMenu />
        </div>
      </div>
      {ready && <CartSheet />}
      <WalletDialog />
    </header>
  )
}

function MobileMenu() {
  const pathname = usePathname()
  // Remembers where it was opened, so following a link closes it.
  const [openAt, setOpenAt] = useState<string | null>(null)
  return (
    <Dialog open={openAt === pathname} onOpenChange={(open) => setOpenAt(open ? pathname : null)}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="-ml-2 lg:hidden" aria-label="Menu"><Menu /></Button>
      </DialogTrigger>
      <SheetContent side="left" title="Menu" className="max-w-72">
        <MainNav items={homeConfig.mainNav} className="flex-col px-3 [&_a]:py-3 [&_a]:text-base" />
        <div className="mt-auto flex items-center justify-between border-t p-4 text-sm sm:hidden">
          Light or dark <ThemeToggle />
        </div>
      </SheetContent>
    </Dialog>
  )
}
