"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import type { NavItem } from "@/types"

export function MainNav({ items, className }: { items: NavItem[]; className?: string }) {
  const pathname = usePathname()
  return (
    <nav aria-label="Main" className={cn("flex gap-1", className)}>
      {items.map((item) => {
        // "/collection/x" belongs to "Collections" too.
        const active = pathname.startsWith(item.href.replace(/s$/, ""))
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "hover:bg-surface rounded-lg px-3 py-2 text-sm font-semibold",
              active ? "text-foreground" : "text-muted-foreground"
            )}
          >
            {item.title}
          </Link>
        )
      })}
    </nav>
  )
}
