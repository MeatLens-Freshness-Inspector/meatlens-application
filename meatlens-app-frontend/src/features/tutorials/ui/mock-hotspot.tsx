import React, { type ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

interface MockHotspotProps {
  children: ReactNode;
  active: boolean;
  onAdvance: () => void;
  label?: string;
  ariaLabel?: string;
  className?: string;
}

export function MockHotspot({
  children,
  active,
  onAdvance,
  label,
  ariaLabel,
  className,
}: MockHotspotProps) {
  if (!active) {
    return <div className={cn("pointer-events-none opacity-40", className)}>{children}</div>;
  }

  return (
    <div className={cn("relative", className)}>
      {/* Crisp highlight ring matching app card radius */}
      <div className="pointer-events-none absolute -inset-1 rounded-xl bg-primary/15 motion-safe:animate-ping" />
      <div className="pointer-events-none absolute -inset-0.5 rounded-xl ring-2 ring-primary/70" />

      {/* Tap label */}
      {label && (
        <div className="pointer-events-none absolute -top-6 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border border-primary/30 bg-primary px-2 py-0.5 text-[10px] font-medium text-primary-foreground">
          {label}
        </div>
      )}

      <button
        type="button"
        className="w-full rounded-xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
        aria-label={ariaLabel}
        onClick={onAdvance}
      >
        {children}
      </button>
    </div>
  );
}
