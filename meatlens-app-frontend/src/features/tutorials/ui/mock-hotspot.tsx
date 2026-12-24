import React, { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

interface MockHotspotProps {
  children: ReactNode;
  active: boolean;
  onAdvance: () => void;
  label?: string;
  ariaLabel?: string;
  className?: string;
}

const BADGE_HEADROOM_PX = 40;
const BOTTOM_FAB_CLEARANCE_PX = 96;

export function scrollHotspotIntoView(element: HTMLElement): void {
  const scrollContainer = element.closest<HTMLElement>("[data-tutorial-app-content]");
  if (!scrollContainer) return;

  const containerRect = scrollContainer.getBoundingClientRect();
  const elementRect = element.getBoundingClientRect();
  const scale =
    containerRect.height > 0 && scrollContainer.clientHeight > 0
      ? containerRect.height / scrollContainer.clientHeight
      : 1;

  const elementHeight = elementRect.height / scale;
  const relativeTop = (elementRect.top - containerRect.top) / scale;
  const relativeBottom = relativeTop + elementHeight;

  const isAbove = relativeTop < BADGE_HEADROOM_PX;
  const isBelow = relativeBottom > scrollContainer.clientHeight - BOTTOM_FAB_CLEARANCE_PX;
  if (!isAbove && !isBelow) return;

  const centeredOffset = Math.max(
    BADGE_HEADROOM_PX,
    (scrollContainer.clientHeight - elementHeight) / 2,
  );
  const targetTop = Math.max(0, scrollContainer.scrollTop + relativeTop - centeredOffset);

  if (typeof scrollContainer.scrollTo === "function") {
    scrollContainer.scrollTo({ top: targetTop, behavior: "smooth" });
  } else {
    scrollContainer.scrollTop = targetTop;
  }
}

export function MockHotspot({
  children,
  active,
  onAdvance,
  label,
  ariaLabel,
  className,
}: MockHotspotProps) {
  const hotspotRef = useRef<HTMLDivElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (previewRef.current) {
      previewRef.current.inert = true;
    }
  }, [active]);

  useEffect(() => {
    if (!active) return;

    const frameId = requestAnimationFrame(() => {
      if (hotspotRef.current) {
        scrollHotspotIntoView(hotspotRef.current);
      }
    });

    return () => cancelAnimationFrame(frameId);
  }, [active, ariaLabel, label]);

  if (!active) {
    return (
      <div
        ref={previewRef}
        className={cn("pointer-events-none opacity-65", className)}
        aria-hidden="true"
      >
        {children}
      </div>
    );
  }

  return (
    <div
      ref={hotspotRef}
      data-tutorial-active-hotspot="true"
      className={cn("relative", className)}
    >
      {/* Crisp highlight ring matching real app card radius */}
      <div className="pointer-events-none absolute -inset-1 rounded-xl bg-primary/15 motion-safe:animate-ping" />
      <div className="pointer-events-none absolute -inset-0.5 rounded-xl ring-2 ring-primary/70" />

      {/* Tap label */}
      {label && (
        <div className="pointer-events-none absolute -top-6 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-md border border-primary/30 bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground shadow-sm">
          {label}
        </div>
      )}

      {/* Button overlay ensures real nested inputs/links/buttons don't steal clicks or duplicate a11y names */}
      <div ref={previewRef} className="pointer-events-none w-full select-none" aria-hidden="true">{children}</div>
      <button
        type="button"
        className="absolute inset-0 z-10 h-full w-full cursor-pointer rounded-xl bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
        aria-label={ariaLabel}
        onClick={onAdvance}
      />
    </div>
  );
}
