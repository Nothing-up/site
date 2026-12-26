"use client"

// shadcn's Dialog API, on ui-sdk's Dialog (2 December): the same exports, so a caller only changes when it used
// Radix's asChild (pass the trigger's own className and children instead). ui-sdk opens the content in the top layer,
// traps focus, makes the page inert and hands focus back to the trigger.
import * as React from "react"
import { cn } from "@/lib/utils"
import { DIALOG_CONTENT, DIALOG_OVERLAY, DIALOG_VIEWPORT } from "@/components/ui/classes"
import { XIcon } from "lucide-react"
import {
  Dialog as DialogRoot,
  DialogBackdrop,
  DialogClose,
  DialogContent as DialogContentPart,
  DialogDescription as DialogDescriptionPart,
  DialogTitle as DialogTitlePart,
  DialogTrigger,
  DialogViewport,
} from "@ui-sdk/react/dialog"

type RootProps = Omit<React.ComponentProps<typeof DialogRoot>, "onOpenChange"> & {
  onOpenChange?: (open: boolean) => void
}

function Dialog({ onOpenChange, ...props }: RootProps) {
  return <DialogRoot onOpenChange={onOpenChange ? (open) => onOpenChange(open) : undefined} {...props} />
}

function DialogOverlay({ className, ...props }: React.ComponentProps<typeof DialogBackdrop>) {
  return <DialogBackdrop className={cn(DIALOG_OVERLAY, className as string)} {...props} />
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  keepMounted,
  ...props
}: Omit<React.ComponentProps<typeof DialogContentPart>, "children"> & { children?: React.ReactNode; showCloseButton?: boolean }) {
  return (
    <>
      <DialogOverlay />
      <DialogViewport className={DIALOG_VIEWPORT} keepMounted={keepMounted}>
        <DialogContentPart className={cn(DIALOG_CONTENT, className as string)} {...props}>
          {children}
          {showCloseButton && (
            <DialogClose
              aria-label="Close"
              className="absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
            >
              <XIcon aria-hidden="true" />
            </DialogClose>
          )}
        </DialogContentPart>
      </DialogViewport>
    </>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="dialog-header" className={cn("flex flex-col gap-2 text-center sm:text-left", className)} {...props} />
}

function DialogFooter({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="dialog-footer" className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)} {...props}>
      {children}
    </div>
  )
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogTitlePart>) {
  return <DialogTitlePart className={cn("text-lg leading-none font-semibold", className as string)} {...props} />
}

function DialogDescription({ className, ...props }: React.ComponentProps<typeof DialogDescriptionPart>) {
  return <DialogDescriptionPart className={cn("text-sm text-muted-foreground", className as string)} {...props} />
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogTitle,
  DialogTrigger,
  DialogViewport,
}
