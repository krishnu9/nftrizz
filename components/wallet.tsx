"use client"

import { Copy, Droplets, LogOut, RotateCcw, User, Wallet } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { Avatar, Sol, shortAddress } from "@/components/bits"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/controls"
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog"
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { faucet } from "@/lib/market/engine"
import { formatSol } from "@/lib/market/money"
import { act, connectWallet, disconnectWallet, resetMarket, useStore } from "@/lib/market/store"

export function WalletDialog() {
  const open = useStore((s) => s.walletOpen)
  const setOpen = useStore((s) => s.setWalletOpen)
  const returning = useStore((s) => !!s.market?.wallet)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        title={returning ? "Welcome back" : "Get a demo wallet"}
        description={
          returning
            ? "Your demo wallet is still in this browser, with everything you own."
            : "It lives in this browser and holds play SOL. You don't need an extension, a seed phrase or real money."
        }
      >
        <div className="space-y-4 px-5 pb-5">
          {!returning && (
            <ul className="bg-surface space-y-1 rounded-xl p-4 text-sm">
              <li>250 play SOL to spend</li>
              <li>3 items to list, auction or keep</li>
              <li>A market of simulated collectors to trade with</li>
            </ul>
          )}
          <Button size="lg" className="w-full" onClick={connectWallet}>
            <Wallet /> {returning ? "Reconnect" : "Create demo wallet"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

const row = "hover:bg-surface flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium [&_svg]:size-4"

export function WalletMenu() {
  const me = useStore((s) => s.market?.me)
  const account = useStore((s) => (s.market?.me ? s.market.accounts[s.market.me] : undefined))
  const setWalletOpen = useStore((s) => s.setWalletOpen)
  const live = useStore((s) => s.liveMarket)
  const setLive = useStore((s) => s.setLiveMarket)
  const [confirmReset, setConfirmReset] = useState(false)
  const router = useRouter()

  if (!me || !account) {
    return (
      <Button className="ml-1" onClick={() => setWalletOpen(true)}>
        Connect<span className="-ml-1 max-sm:hidden">wallet</span>
      </Button>
    )
  }
  return (
    <>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="ml-1 gap-2 px-2" aria-label="Wallet">
            <Avatar address={me} className="size-6" />
            <span className="tabular-nums max-sm:hidden">{formatSol(account.balance)} SOL</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="p-2">
          <div className="p-3">
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground flex items-center gap-1.5 text-sm"
              onClick={() => navigator.clipboard.writeText(me).then(() => toast("Address copied"), () => toast.error("Couldn't copy the address"))}
            >
              {shortAddress(me)} <Copy className="size-3.5" />
            </button>
            <Sol value={account.balance} className="font-heading text-3xl font-bold" />
          </div>
          <PopoverClose asChild>
            <Link href={`/profile/${me}`} className={row}><User /> Your profile</Link>
          </PopoverClose>
          <button type="button" className={row} onClick={() => act((s, who) => faucet(s, who), "100 play SOL added")}>
            <Droplets /> Get 100 play SOL
          </button>
          <label className={`${row} cursor-pointer`}>
            <span className="flex-1">
              Live market
              <span className="text-muted-foreground block text-xs font-normal">Simulated collectors keep trading</span>
            </span>
            <Switch checked={live} onCheckedChange={setLive} />
          </label>
          <div className="mt-1 border-t pt-1">
            <button type="button" className={row} onClick={() => setConfirmReset(true)}><RotateCcw /> Start over</button>
            <button type="button" className={row} onClick={disconnectWallet}><LogOut /> Disconnect</button>
          </div>
        </PopoverContent>
      </Popover>
      <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
        <DialogContent title="Start over?" description="This deletes your wallet, items, offers and anything you created, then builds a fresh market.">
          <div className="flex justify-end gap-2 px-5 pb-5">
            <DialogClose asChild><Button variant="outline">Keep everything</Button></DialogClose>
            <Button
              onClick={() => {
                resetMarket()
                setConfirmReset(false)
                router.push("/")
                toast("Fresh market ready")
              }}
            >
              Delete and start over
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
