"use client"

import { Check } from "lucide-react"
import {
  Checkbox as CheckboxPrimitive,
  Slider as SliderPrimitive,
  Switch as SwitchPrimitive,
  Tabs as TabsPrimitive,
  ToggleGroup,
} from "radix-ui"
import { cn } from "@/lib/utils"

export function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      className={cn(
        "border-input data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground bg-background grid size-5 shrink-0 place-items-center rounded-md border",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator>
        <Check className="size-3.5" strokeWidth={3} />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export function Switch(props: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className="bg-input data-[state=checked]:bg-primary h-6 w-10 shrink-0 rounded-full p-0.5 transition-colors"
      {...props}
    >
      <SwitchPrimitive.Thumb className="block size-5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-4" />
    </SwitchPrimitive.Root>
  )
}

export function Slider({ label, className, ...props }: React.ComponentProps<typeof SliderPrimitive.Root> & { label: string }) {
  return (
    <SliderPrimitive.Root className={cn("relative flex h-6 w-full touch-none items-center select-none", className)} {...props}>
      <SliderPrimitive.Track className="bg-border relative h-1.5 grow rounded-full">
        <SliderPrimitive.Range className="bg-primary absolute h-full rounded-full" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb aria-label={label} className="bg-primary border-background block size-5 rounded-full border-2 shadow" />
    </SliderPrimitive.Root>
  )
}

export const Tabs = TabsPrimitive.Root
export const TabsContent = TabsPrimitive.Content

export function TabsList({ tabs }: { tabs: { value: string; label: string; count?: number }[] }) {
  return (
    <TabsPrimitive.List className="flex gap-6 overflow-x-auto border-b [scrollbar-width:none]">
      {tabs.map((t) => (
        <TabsPrimitive.Trigger
          key={t.value}
          value={t.value}
          className="text-muted-foreground hover:text-foreground data-[state=active]:text-foreground flex items-center gap-1.5 py-3 data-[state=active]:shadow-[inset_0_-2px_0_var(--primary)] text-sm font-semibold whitespace-nowrap -outline-offset-2"
        >
          {t.label}
          {t.count !== undefined && <span className="text-muted-foreground font-normal tabular-nums">{t.count}</span>}
        </TabsPrimitive.Trigger>
      ))}
    </TabsPrimitive.List>
  )
}

/** A small row of options where exactly one is on. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: React.ReactNode; name?: string }[]
  label: string
  className?: string
}) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      aria-label={label}
      className={cn("bg-surface inline-flex rounded-lg p-1", className)}
    >
      {options.map((o) => (
        <ToggleGroup.Item
          key={o.value}
          value={o.value}
          aria-label={o.name}
          className="text-muted-foreground hover:text-foreground data-[state=on]:bg-background data-[state=on]:text-foreground flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-semibold whitespace-nowrap data-[state=on]:shadow-sm dark:data-[state=on]:bg-border [&_svg]:size-4"
        >
          {o.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  )
}
