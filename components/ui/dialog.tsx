"use client"

import { X } from "lucide-react"
import { Dialog as Primitive } from "radix-ui"
import { cn } from "@/lib/utils"

export const Dialog = Primitive.Root
export const DialogTrigger = Primitive.Trigger
export const DialogClose = Primitive.Close

const overlay =
  "fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0"

type ContentProps = Omit<React.ComponentProps<typeof Primitive.Content>, "title"> & {
  title: string
  description?: string
  hideTitle?: boolean
}

function Body({ title, description, hideTitle, children }: ContentProps) {
  return (
    <>
      <div className={cn("shrink-0 px-5 pt-5 pr-14 pb-4", hideTitle && "sr-only")}>
        <Primitive.Title className="font-heading text-xl font-bold">{title}</Primitive.Title>
        {description && (
          <Primitive.Description className="text-muted-foreground mt-1 text-sm">{description}</Primitive.Description>
        )}
      </div>
      {children}
      <Primitive.Close className="hover:bg-surface absolute top-4 right-4 rounded-md p-1.5" aria-label="Close">
        <X className="size-5" />
      </Primitive.Close>
    </>
  )
}

export function DialogContent({ className, ...props }: ContentProps) {
  return (
    <Primitive.Portal>
      <Primitive.Overlay className={overlay} />
      <Primitive.Content
        {...(!props.description && { "aria-describedby": undefined })}
        className={cn(
          "bg-background data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 fixed top-1/2 left-1/2 z-50 flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border shadow-xl",
          className
        )}
      >
        <Body {...props} />
      </Primitive.Content>
    </Primitive.Portal>
  )
}

/** A panel that slides in from the side. */
export function SheetContent({ className, side = "right", ...props }: ContentProps & { side?: "left" | "right" }) {
  return (
    <Primitive.Portal>
      <Primitive.Overlay className={overlay} />
      <Primitive.Content
        {...(!props.description && { "aria-describedby": undefined })}
        className={cn(
          "bg-background data-[state=open]:animate-in data-[state=closed]:animate-out fixed inset-y-0 z-50 flex w-full max-w-sm flex-col shadow-xl duration-200",
          side === "right"
            ? "data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right right-0 border-l"
            : "data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left left-0 border-r",
          className
        )}
      >
        <Body {...props} />
      </Primitive.Content>
    </Primitive.Portal>
  )
}
