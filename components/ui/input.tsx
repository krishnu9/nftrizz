import { cn } from "@/lib/utils"

const field =
  "w-full rounded-lg border border-input bg-background px-3 text-base placeholder:text-muted-foreground disabled:opacity-50 aria-invalid:border-negative sm:text-sm"

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(field, "h-10", className)} {...props} />
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(field, "min-h-20 py-2", className)} {...props} />
}

/** A label, its control and an optional hint or error. */
export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string
  hint?: React.ReactNode
  error?: string | false
  children: React.ReactNode
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-semibold">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="text-negative block text-sm">{error}</span>
      ) : (
        hint && <span className="text-muted-foreground block text-sm">{hint}</span>
      )}
    </label>
  )
}

export function PriceInput({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <span className="relative block">
      <Input inputMode="decimal" autoComplete="off" placeholder="0.00" className={cn("pr-12 tabular-nums", className)} {...props} />
      <span className="text-muted-foreground pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm">SOL</span>
    </span>
  )
}
