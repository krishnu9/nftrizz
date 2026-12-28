"use client"

import { Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"

/** Runs before the page paints, so there's no flash of the wrong theme. */
export const themeScript = `try{const t=localStorage.getItem("nftrizz:theme");document.documentElement.classList.toggle("dark",t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches)}catch{}`

export function ThemeToggle() {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Switch between light and dark"
      onClick={() => {
        const dark = document.documentElement.classList.toggle("dark")
        localStorage.setItem("nftrizz:theme", dark ? "dark" : "light")
      }}
    >
      <Moon className="dark:hidden" />
      <Sun className="hidden dark:block" />
    </Button>
  )
}
