import type { ReactNode } from "react";
import React from "react";
import { Battery, Signal, Wifi } from "lucide-react";
import { cn } from "@/shared/lib/utils";

interface MockPhoneFrameProps {
  children: ReactNode;
  className?: string;
}

const REAL_VIEWPORT_WIDTH = 390;
const FRAME_WIDTH = 300;
const VIEWPORT_SCALE = FRAME_WIDTH / REAL_VIEWPORT_WIDTH;

export function MockPhoneFrame({ children, className }: MockPhoneFrameProps) {
  return (
    <div
      data-tutorial-phone-frame
      className={cn(
        "relative mx-auto flex w-[min(300px,calc(100vw-2rem))] max-w-full flex-col rounded-[42px] border-[4px] border-foreground/85 bg-background shadow-2xl",
        className,
      )}
      style={{ height: "620px" }}
    >
      {/* Side volume buttons */}
      <div className="pointer-events-none absolute -left-[6px] top-[96px] h-7 w-[3px] rounded-l-full bg-foreground/45" />
      <div className="pointer-events-none absolute -left-[6px] top-[134px] h-11 w-[3px] rounded-l-full bg-foreground/45" />
      <div className="pointer-events-none absolute -left-[6px] top-[186px] h-11 w-[3px] rounded-l-full bg-foreground/45" />
      {/* Power button */}
      <div className="pointer-events-none absolute -right-[6px] top-[134px] h-16 w-[3px] rounded-r-full bg-foreground/45" />

      {/* iOS status bar + notch matching device preview */}
      <div
        data-tutorial-phone-status-bar
        className="relative flex h-9 flex-shrink-0 items-center justify-between rounded-t-[38px] bg-foreground px-5 text-background"
      >
        <span className="text-[11px] font-semibold leading-none tabular-nums">10:03</span>
        <div className="h-[18px] w-[82px] rounded-full bg-black/75" aria-hidden="true" />
        <div className="flex items-center gap-1" aria-hidden="true">
          <Signal className="h-3 w-3" />
          <Wifi className="h-3 w-3" />
          <Battery className="h-3.5 w-3.5" />
        </div>
      </div>

      {/* Screen content: real 390px mobile viewport scaled cleanly into frame */}
      <div
        data-tutorial-phone-screen
        className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-background"
      >
        <div
          data-tutorial-real-viewport
          className="flex origin-top-left flex-col"
          style={{
            width: `${REAL_VIEWPORT_WIDTH}px`,
            height: `${(100 / VIEWPORT_SCALE).toFixed(4)}%`,
            transform: `scale(${VIEWPORT_SCALE.toFixed(6)})`,
          }}
        >
          {children}
        </div>
      </div>

      {/* Home indicator bar */}
      <div
        data-tutorial-phone-home-indicator
        className="flex flex-shrink-0 items-center justify-center rounded-b-[38px] bg-card py-2"
      >
        <div className="h-1 w-24 rounded-full bg-foreground/80" />
      </div>
    </div>
  );
}
