"use client"

import { Copy } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { ActivityTable } from "@/components/activity-table"
import { Avatar, Empty, Sol, shortAddress } from "@/components/bits"
import { OffersTable } from "@/components/offers-table"
import { TokenCard, TokenGrid } from "@/components/token-card"
import { ListDialog } from "@/components/trade-dialogs"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList } from "@/components/ui/controls"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Field, Input, Textarea } from "@/components/ui/input"
import { offerMatches, rename } from "@/lib/market/engine"
import { estimate } from "@/lib/market/stats"
import { act, useMarket } from "@/lib/market/store"

export function ProfileView({ address }: { address: string }) {
  const s = useMarket()
  const params = useSearchParams()
  const [editing, setEditing] = useState(false)
  const [selecting, setSelecting] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [listing, setListing] = useState(false)
  const account = s.accounts[address]
  if (!account) {
    return (
      <div className="page pt-16">
        <Empty title="Profile not found" action={<Button asChild><Link href="/">Go home</Link></Button>}>Wallets only exist in the browser that made them.</Empty>
      </div>
    )
  }
  const isMe = s.me === address
  const all = Object.values(s.tokens)
  const owned = all.filter((t) => t.owner === address).sort((a, b) => a.slug.localeCompare(b.slug) || a.number - b.number)
  const created = all.filter((t) => s.collections[t.slug].creator === address)
  const favorites = s.favorites.flatMap((id) => s.tokens[id] ?? [])
  const made = Object.values(s.offers).filter((o) => o.bidder === address).sort((a, b) => b.at - a.at)
  const free = owned.filter((t) => !t.auction)
  const received = Object.values(s.offers).filter((o) => o.bidder !== address && free.some((t) => offerMatches(o, t))).sort((a, b) => b.price - a.price)
  const bidding = all.filter((t) => t.auction?.bids.some((b) => b.bidder === address))
  const activity = s.activity.filter((a) => a.from === address || a.to === address)
  const value = owned.reduce((sum, t) => sum + estimate(s, t), 0)
  const chosen = owned.filter((t) => selected.includes(t.id) && !t.auction)

  const tabs = [
    { value: "items", label: "Items", count: owned.length },
    ...(created.length ? [{ value: "created", label: "Created", count: created.length }] : []),
    ...(isMe
      ? [
          { value: "offers", label: "Offers for you", count: received.length },
          { value: "bids", label: "Your offers and bids", count: made.length + bidding.length },
          { value: "favorites", label: "Favourites", count: favorites.length },
        ]
      : []),
    { value: "activity", label: "Activity" },
  ]
  const requested = params.get("tab")
  const tab = tabs.some((t) => t.value === requested) ? requested! : owned.length || !created.length ? "items" : "created"

  return (
    <div className="page pt-10">
      <div className="flex flex-wrap items-center gap-5">
        <Avatar address={address} className="size-20 sm:size-24" />
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{account.name === "You" ? "Your profile" : account.name}</h1>
          <button
            type="button" aria-label="Copy address"
            onClick={() => navigator.clipboard.writeText(address).then(() => toast("Address copied"), () => toast.error("Couldn't copy the address"))}
            className="text-muted-foreground hover:text-foreground mt-1 flex items-center gap-1.5 text-sm"
          >
            {shortAddress(address)} <Copy className="size-3.5" />
          </button>
          {account.bio && <p className="mt-2 max-w-prose">{account.bio}</p>}
        </div>
        {isMe && <Button variant="outline" onClick={() => setEditing(true)}>Edit profile</Button>}
      </div>
      <dl className="mt-7 flex flex-wrap gap-x-10 gap-y-4 [&_dd]:text-lg [&_dd]:font-semibold [&_dt]:text-muted-foreground [&_dt]:text-sm">
        {isMe && <div><dt>Balance</dt><dd><Sol value={account.balance} /></dd></div>}
        <div><dt>Items at floor price</dt><dd><Sol value={value} /></dd></div>
        <div><dt>For sale</dt><dd>{owned.filter((t) => t.listing || t.auction).length} of {owned.length}</dd></div>
      </dl>

      <Tabs value={tab} onValueChange={(t) => window.history.replaceState(null, "", `?tab=${t}`)} className="mt-8">
        <TabsList tabs={tabs} />
        <TabsContent value="items" className="pt-5">
          {isMe && free.length > 1 && (
            <div className="mb-5 flex flex-wrap items-center gap-3">
              <Button variant="outline" onClick={() => { setSelecting(!selecting); setSelected([]) }}>{selecting ? "Done" : "Select items to list"}</Button>
              {selecting && (
                <>
                  <Button variant="ghost" onClick={() => setSelected(free.map((t) => t.id))}>Select all</Button>
                  <Button disabled={!chosen.length} onClick={() => setListing(true)}>List {chosen.length || ""} for sale</Button>
                </>
              )}
            </div>
          )}
          {owned.length === 0 ? (
            <Empty title="No items yet" action={isMe && <Button asChild><Link href="/collections">Browse collections</Link></Button>}>
              {isMe ? "Buy, mint or make something and it will show up here." : "This collector doesn't own anything right now."}
            </Empty>
          ) : (
            <TokenGrid>
              {owned.map((t) => (
                <TokenCard
                  key={t.id} token={t}
                  selection={selecting && !t.auction ? {
                    selected: selected.includes(t.id),
                    onToggle: () => setSelected(selected.includes(t.id) ? selected.filter((x) => x !== t.id) : [...selected, t.id]),
                  } : undefined}
                />
              ))}
            </TokenGrid>
          )}
        </TabsContent>
        <TabsContent value="created" className="pt-5"><TokenGrid>{created.map((t) => <TokenCard key={t.id} token={t} />)}</TokenGrid></TabsContent>
        <TabsContent value="offers" className="pt-4"><OffersTable offers={received} showTarget /></TabsContent>
        <TabsContent value="bids" className="space-y-10 pt-4">
          <OffersTable offers={made} showTarget />
          {bidding.length > 0 && (
            <section>
              <h2 className="mb-4 text-xl font-bold">Auctions you&apos;ve bid on</h2>
              <TokenGrid>
                {bidding.map((t) => (
                  <div key={t.id}>
                    <TokenCard token={t} />
                    <p className={t.auction!.bids[0].bidder === address ? "text-positive text-sm font-semibold" : "text-negative text-sm font-semibold"}>
                      {t.auction!.bids[0].bidder === address ? "You're winning" : "You've been outbid"}
                    </p>
                  </div>
                ))}
              </TokenGrid>
            </section>
          )}
        </TabsContent>
        <TabsContent value="favorites" className="pt-5">
          {favorites.length ? <TokenGrid>{favorites.map((t) => <TokenCard key={t.id} token={t} />)}</TokenGrid> : <Empty title="No favourites yet">Tap the heart on any item to keep track of it.</Empty>}
        </TabsContent>
        <TabsContent value="activity" className="pt-2"><ActivityTable items={activity} /></TabsContent>
      </Tabs>

      <ListDialog tokens={chosen} open={listing && chosen.length > 0} onOpenChange={setListing} onDone={() => { setSelecting(false); setSelected([]) }} />
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent title="Edit profile">
          <EditForm name={account.name} bio={account.bio ?? ""} done={() => setEditing(false)} />
        </DialogContent>
      </Dialog>
    </div>
  )
}

function EditForm({ name: initial, bio: initialBio, done }: { name: string; bio: string; done: () => void }) {
  const [name, setName] = useState(initial === "You" ? "" : initial)
  const [bio, setBio] = useState(initialBio)
  return (
    <form
      className="space-y-4 px-5 pb-5"
      onSubmit={(e) => {
        e.preventDefault()
        if (act((s, me) => rename(s, me, name, bio), "Profile saved")) done()
      }}
    >
      <Field label="Name"><Input value={name} maxLength={24} onChange={(e) => setName(e.target.value)} /></Field>
      <Field label="Bio"><Textarea value={bio} maxLength={160} onChange={(e) => setBio(e.target.value)} /></Field>
      <Button type="submit" size="lg" className="w-full">Save profile</Button>
    </form>
  )
}
