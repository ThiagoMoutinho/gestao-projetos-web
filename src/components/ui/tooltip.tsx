"use client"

import * as React from "react"
import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"
import { cn } from "cn"

/**
 * Boundary vazia: collision detection via rootBoundary (viewport) + flip/shift,
 * sem percorrer clipping-ancestors (caro em tabelas com overflow-x-auto).
 */
const VIEWPORT_COLLISION_BOUNDARY: Element[] = []

/** Após o último resize, espera antes de permitir abrir de novo. */
const RESIZE_OPEN_COOLDOWN_MS = 150

type TooltipActions = {
  unmount: () => void
  close: () => void
}

const openTooltipClosers = new Set<() => void>()
let resizeDismissBound = false
let windowIsResizing = false
let resizeSettleTimer: ReturnType<typeof setTimeout> | null = null

function ensureResizeDismissListener() {
  if (resizeDismissBound || typeof window === "undefined") {
    return
  }
  resizeDismissBound = true

  const onResize = () => {
    windowIsResizing = true
    // Marca o documento para o CSS desligar zoom/fade no fechamento por resize
    // (evita a sensação de “tooltip diminuindo” a cada frame de redimensionamento).
    document.documentElement.setAttribute("data-tooltip-resize", "")
    for (const close of openTooltipClosers) {
      close()
    }
    if (resizeSettleTimer !== null) {
      clearTimeout(resizeSettleTimer)
    }
    resizeSettleTimer = setTimeout(() => {
      windowIsResizing = false
      document.documentElement.removeAttribute("data-tooltip-resize")
      resizeSettleTimer = null
    }, RESIZE_OPEN_COOLDOWN_MS)
  }

  window.addEventListener("resize", onResize, { passive: true })
  window.visualViewport?.addEventListener("resize", onResize)
}

function TooltipProvider({
  delay = 0,
  ...props
}: TooltipPrimitive.Provider.Props) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delay={delay}
      {...props}
    />
  )
}

function Tooltip({
  actionsRef: userActionsRef,
  onOpenChange,
  open: openProp,
  defaultOpen = false,
  ...props
}: TooltipPrimitive.Root.Props) {
  const actionsRef = React.useRef<TooltipActions | null>(null)
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen)
  const isControlled = openProp !== undefined
  const open = isControlled ? Boolean(openProp) : uncontrolledOpen

  React.useLayoutEffect(() => {
    if (userActionsRef) {
      userActionsRef.current = actionsRef.current
    }
  })

  React.useEffect(() => {
    ensureResizeDismissListener()
  }, [])

  React.useEffect(() => {
    if (!open) {
      return
    }
    const close = () => {
      actionsRef.current?.close()
    }
    openTooltipClosers.add(close)
    return () => {
      openTooltipClosers.delete(close)
    }
  }, [open])

  return (
    <TooltipPrimitive.Root
      data-slot="tooltip"
      {...props}
      actionsRef={actionsRef}
      open={open}
      onOpenChange={(next, eventDetails) => {
        // delay=0 + ponteiro nos avatares reabria o tooltip a cada resize → loop.
        if (next && windowIsResizing) {
          eventDetails.cancel()
          return
        }
        if (!isControlled) {
          setUncontrolledOpen(next)
        }
        onOpenChange?.(next, eventDetails)
      }}
    />
  )
}

function TooltipTrigger({ ...props }: TooltipPrimitive.Trigger.Props) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />
}

type TooltipContentProps = TooltipPrimitive.Popup.Props &
  Pick<
    TooltipPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset" | "collisionPadding" | "disableAnchorTracking"
  > & {
    /**
     * Largura travada em px (ex.: equipe). Aplica no Positioner e no Popup para o
     * Floating UI não medir/encolher com --available-width no resize.
     */
    fixedWidth?: number
  }

function TooltipContent({
  className,
  side = "top",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  collisionPadding = 12,
  disableAnchorTracking = false,
  fixedWidth,
  style,
  children,
  ...props
}: TooltipContentProps) {
  const locked = fixedWidth != null
  const lockedStyle = locked
    ? {
        width: fixedWidth,
        minWidth: fixedWidth,
        maxWidth: fixedWidth,
        boxSizing: "border-box" as const,
      }
    : undefined

  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        collisionBoundary={VIEWPORT_COLLISION_BOUNDARY}
        positionMethod="fixed"
        disableAnchorTracking={disableAnchorTracking || locked}
        className={cn("isolate z-50", locked && "w-[var(--tooltip-fixed-width)]")}
        style={
          locked
            ? ({
                ...lockedStyle,
                ["--tooltip-fixed-width" as string]: `${fixedWidth}px`,
              } as React.CSSProperties)
            : undefined
        }
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          data-fixed-width={locked ? "" : undefined}
          className={cn(
            // Sem zoom-in/out: a escala parecia “diminuir” o tooltip no open/close
            // (e no fechamento forçado durante resize da janela).
            "z-50 inline-flex w-fit max-w-xs origin-(--transform-origin) items-center gap-1.5 rounded-md bg-foreground px-3 py-1.5 text-xs text-background has-data-[slot=kbd]:pr-1.5 data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:rounded-sm data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
            locked && "w-[var(--tooltip-fixed-width)] max-w-none shrink-0",
            className
          )}
          style={{ ...lockedStyle, ...style }}
          {...props}
        >
          {children}
          <TooltipPrimitive.Arrow className="z-50 size-2.5 translate-y-[calc(-50%-2px)] rotate-45 rounded-[2px] bg-foreground fill-foreground data-[side=bottom]:top-1 data-[side=inline-end]:top-1/2! data-[side=inline-end]:-left-1 data-[side=inline-end]:-translate-y-1/2 data-[side=inline-start]:top-1/2! data-[side=inline-start]:-right-1 data-[side=inline-start]:-translate-y-1/2 data-[side=left]:top-1/2! data-[side=left]:-right-1 data-[side=left]:-translate-y-1/2 data-[side=right]:top-1/2! data-[side=right]:-left-1 data-[side=right]:-translate-y-1/2 data-[side=top]:-bottom-2.5" />
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
