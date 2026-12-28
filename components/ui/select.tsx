"use client"

import { Check, ChevronDown } from "lucide-react"
import { Select as Primitive } from "radix-ui"
import { cn } from "@/lib/utils"

export type Option = { value: string; label: string }

export function Select({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: string
  onChange: (value: string) => void
  options: Option[]
  label: string
  className?: string
}) {
  return (
    <Primitive.Root value={value} onValueChange={onChange}>
      <Primitive.Trigger
        aria-label={label}
        className={cn(
          "border-input hover:bg-surface flex h-10 items-center justify-between gap-2 rounded-lg border px-3 text-sm font-medium [&>span]:truncate",
          className
        )}
      >
        <Primitive.Value />
        <ChevronDown className="text-muted-foreground size-4 shrink-0" />
      </Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Content
          position="popper"
          sideOffset={6}
          className="bg-background z-[60] max-h-72 min-w-(--radix-select-trigger-width) overflow-hidden rounded-xl border p-1 shadow-lg"
        >
          <Primitive.Viewport>
            {options.map((o) => (
              <Primitive.Item
                key={o.value}
                value={o.value}
                className="data-highlighted:bg-surface relative flex cursor-pointer items-center rounded-md py-2 pr-9 pl-3 text-sm outline-none select-none"
              >
                <Primitive.ItemText>{o.label}</Primitive.ItemText>
                <Primitive.ItemIndicator className="absolute right-3">
                  <Check className="text-primary size-4" />
                </Primitive.ItemIndicator>
              </Primitive.Item>
            ))}
          </Primitive.Viewport>
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  )
}
