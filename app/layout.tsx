import type { Metadata } from "next"
import { Bricolage_Grotesque, Hanken_Grotesk } from "next/font/google"
import Link from "next/link"
import { Toaster } from "sonner"
import { MarketGate } from "@/components/market-gate"
import { SiteHeader } from "@/components/site-header"
import { themeScript } from "@/components/theme-toggle"
import { homeConfig } from "@/config/home"
import { cn } from "@/lib/utils"
import "./globals.css"

const body = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-body" })
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display" })

export const metadata: Metadata = {
  title: { default: "NFTRizz, a Solana-style NFT marketplace", template: "%s · NFTRizz" },
  description: "Collect, trade, auction and mint generative art. A demo marketplace with play SOL.",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={cn("flex min-h-dvh flex-col", body.variable, display.variable)}>
        <a href="#content" className="bg-primary text-primary-foreground sr-only z-50 rounded-lg px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
          Skip to content
        </a>
        <SiteHeader />
        <main id="content" className="flex-1 pb-20">
          <MarketGate>{children}</MarketGate>
        </main>
        <footer className="border-t">
          <div className="page text-muted-foreground flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-6 text-sm">
            <p>A demo. The SOL is play money, the other collectors are simulated, and nothing touches a real blockchain.</p>
            <nav aria-label="Footer" className="flex gap-5">
              {homeConfig.mainNav.map((i) => <Link key={i.href} href={i.href} className="hover:text-foreground">{i.title}</Link>)}
            </nav>
          </div>
        </footer>
        <Toaster
          position="bottom-right"
          toastOptions={{ className: "!bg-foreground !text-background !border-0 !font-sans !text-sm !rounded-xl" }}
        />
      </body>
    </html>
  )
}
