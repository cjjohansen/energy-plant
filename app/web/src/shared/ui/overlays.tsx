import { AlertDialog as AlertPrimitive, Dialog as DialogPrimitive } from "radix-ui";
import type * as React from "react";
import { buttonVariants } from "./button";
import { cn } from "./cn";

// shadcn/ui Sheet (on Radix Dialog) and AlertDialog. The sheet comes from the bottom on a phone (the design's
// drawer and detail sheet); a wider screen centres it as a dialog.

export const Sheet = DialogPrimitive.Root;
export const SheetClose = DialogPrimitive.Close;

export function SheetContent({
  className,
  children,
  title,
  description,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & { title: string; description?: string }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-black/40" />
      <DialogPrimitive.Content
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 flex max-h-[85vh] flex-col gap-5 rounded-t-2xl border border-border bg-background p-5 pb-8 shadow-lg outline-none",
          "sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[420px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:pb-5",
          className,
        )}
        {...props}
      >
        <div aria-hidden className="mx-auto h-1 w-10 rounded-full bg-zinc-300 sm:hidden" />
        <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
        <DialogPrimitive.Description className="sr-only">{description ?? title}</DialogPrimitive.Description>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export const AlertDialog = AlertPrimitive.Root;
export const AlertDialogTrigger = AlertPrimitive.Trigger;

export function AlertDialogContent({
  title,
  description,
  cancel,
  action,
  onAction,
}: {
  title: string;
  description: string;
  cancel: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <AlertPrimitive.Portal>
      <AlertPrimitive.Overlay className="fixed inset-0 z-40 bg-black/40" />
      <AlertPrimitive.Content className="fixed left-1/2 top-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-2xl border border-border bg-background p-5 shadow-lg">
        <AlertPrimitive.Title className="text-lg font-semibold">{title}</AlertPrimitive.Title>
        <AlertPrimitive.Description className="text-sm text-muted-foreground">{description}</AlertPrimitive.Description>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <AlertPrimitive.Cancel className={buttonVariants({ variant: "outline" })}>{cancel}</AlertPrimitive.Cancel>
          <AlertPrimitive.Action className={buttonVariants()} onClick={onAction}>
            {action}
          </AlertPrimitive.Action>
        </div>
      </AlertPrimitive.Content>
    </AlertPrimitive.Portal>
  );
}
