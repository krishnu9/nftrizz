"use client"

import { Dices, ImageUp, Plus, X } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { Art } from "@/components/bits"
import { Button } from "@/components/ui/button"
import { Segmented } from "@/components/ui/controls"
import { Field, Input, Textarea } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { TRAIT_TABLES, rollTraits } from "@/lib/art/traits"
import { prepareImage } from "@/lib/image"
import { createItem } from "@/lib/market/engine"
import { CATALOG } from "@/lib/market/seed"
import { act, useMarket } from "@/lib/market/store"
import type { ArtStyle, Traits } from "@/lib/market/types"
import { createRng } from "@/lib/rng"

const NEW = "new"
const STYLES = CATALOG.map((c) => ({ value: c.style!, label: `${c.name} style` }))
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]

export function CreateView() {
  const s = useMarket()
  const router = useRouter()
  const mine = Object.values(s.collections).filter((c) => c.userMade && c.creator === s.me)
  const [mode, setMode] = useState<"generate" | "upload">("generate")
  const [style, setStyle] = useState<ArtStyle>("rizzlers")
  const [seed, setSeed] = useState(7)
  const [traits, setTraits] = useState<Traits>(() => rollTraits("rizzlers", createRng(7)))
  const [image, setImage] = useState<string | null>(null)
  const [custom, setCustom] = useState<{ trait: string; value: string }[]>([])
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [picked, setPicked] = useState<string | null>(null)
  const [collectionName, setCollectionName] = useState("")
  const [royalty, setRoyalty] = useState("5")

  const target = picked ?? mine[0]?.slug ?? NEW
  const royaltyBps = Math.round(Number(royalty) * 100)
  const royaltyOk = royalty.trim() !== "" && royaltyBps >= 0 && royaltyBps <= 1000
  const ready = name.trim() && (mode === "generate" || image) && (target !== NEW || (collectionName.trim() && royaltyOk))

  const shuffle = (next: ArtStyle) => {
    const value = newSeed()
    setStyle(next)
    setSeed(value)
    setTraits(rollTraits(next, createRng(value)))
  }

  const onFile = async (file: File | undefined) => {
    if (!file) return
    try {
      setImage(await prepareImage(file))
    } catch (error) {
      toast.error((error as Error).message)
    }
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!ready) return
    const own = Object.fromEntries(custom.filter((c) => c.trait.trim() && c.value.trim()).map((c) => [c.trait.trim(), c.value.trim()]))
    const result = act(
      (d, me, now) =>
        createItem(d, me, {
          name, description,
          traits: mode === "generate" ? traits : own,
          collection: target === NEW ? { name: collectionName, royaltyBps } : { slug: target },
          art: mode === "generate" ? { style, seed } : { image: image! },
        }, now),
      `${name.trim()} minted`
    )
    if (result) router.push(`/item/${result.value}`)
  }

  return (
    <div className="page pt-10">
      <h1 className="text-4xl font-extrabold tracking-tight">Create</h1>
      <p className="text-muted-foreground mt-2">Mint a one-off into your own collection. You earn the royalty each time it sells.</p>
      <form onSubmit={submit} className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-14">
        <div className="space-y-4 lg:sticky lg:top-22 lg:self-start">
          <Segmented
            label="Where the art comes from" value={mode} onChange={setMode} className="flex"
            options={[{ value: "generate", label: <><Dices /> Generate art</> }, { value: "upload", label: <><ImageUp /> Upload an image</> }]}
          />
          {mode === "generate" ? (
            <>
              <Art token={{ style, seed, traits, name: "Preview" }} className="rounded-2xl" />
              <div className="flex gap-3">
                <Select label="Style" value={style} onChange={(v) => shuffle(v as ArtStyle)} options={STYLES} className="flex-1" />
                <Button variant="secondary" onClick={() => shuffle(style)}><Dices /> Shuffle</Button>
              </div>
            </>
          ) : (
            <label
              className="border-input hover:bg-surface focus-within:outline-ring grid aspect-square cursor-pointer place-items-center overflow-hidden rounded-2xl border-2 border-dashed focus-within:outline-2 focus-within:outline-offset-2"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                void onFile(e.dataTransfer.files[0])
              }}
            >
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
              {image ? <img src={image} alt="Your upload. Choose again to replace it." className="size-full object-cover" /> : (
                <span className="text-muted-foreground p-8 text-center text-sm">
                  <ImageUp className="mx-auto mb-3 size-8" />
                  <span className="text-foreground block font-semibold">Choose an image or drop one here</span>
                  It&apos;s cropped to a square and stays in this browser.
                </span>
              )}
            </label>
          )}
        </div>
        <div className="space-y-5">
          <Field label="Name"><Input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Wink at midnight" /></Field>
          <Field label="Description"><Textarea value={description} maxLength={600} onChange={(e) => setDescription(e.target.value)} /></Field>
          <Field label="Collection">
            <Select label="Collection" value={target} onChange={setPicked} className="w-full" options={[...mine.map((c) => ({ value: c.slug, label: c.name })), { value: NEW, label: "New collection" }]} />
          </Field>
          {target === NEW && (
            <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
              <Field label="Collection name"><Input value={collectionName} maxLength={40} onChange={(e) => setCollectionName(e.target.value)} /></Field>
              <Field label="Royalty (%)" error={!royaltyOk && "0 to 10"}><Input inputMode="decimal" value={royalty} onChange={(e) => setRoyalty(e.target.value)} /></Field>
            </div>
          )}
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Traits</legend>
            {mode === "generate" ? (
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(TRAIT_TABLES[style]).map(([trait, options]) => (
                  <div key={trait}>
                    <span className="text-muted-foreground mb-1 block text-sm">{trait}</span>
                    <Select label={trait} value={traits[trait]} onChange={(v) => setTraits({ ...traits, [trait]: v })} options={options.map(([v]) => ({ value: v, label: v }))} className="w-full" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {custom.map((c, i) => (
                  <div key={i} className="flex gap-2">
                    <Input aria-label={`Trait ${i + 1}`} placeholder="Trait" maxLength={24} value={c.trait} onChange={(e) => setCustom(custom.map((x, j) => (j === i ? { ...x, trait: e.target.value } : x)))} />
                    <Input aria-label={`Value ${i + 1}`} placeholder="Value" maxLength={24} value={c.value} onChange={(e) => setCustom(custom.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
                    <Button variant="ghost" size="icon" aria-label={`Remove trait ${i + 1}`} onClick={() => setCustom(custom.filter((_, j) => j !== i))}><X /></Button>
                  </div>
                ))}
                {custom.length < 10 && <Button variant="outline" size="sm" onClick={() => setCustom([...custom, { trait: "", value: "" }])}><Plus /> Add trait</Button>}
              </div>
            )}
          </fieldset>
          <Button type="submit" size="lg" className="w-full" disabled={!ready}>{s.me ? "Mint item" : "Connect wallet to mint"}</Button>
        </div>
      </form>
    </div>
  )
}
