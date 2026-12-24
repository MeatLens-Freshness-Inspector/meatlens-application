import type { ReactNode } from "react";
import React from "react";
import { Battery, Signal, Wifi } from "lucide-react";
import { cn } from "@/shared/lib/utils";

interface MockPhoneFrameProps {
  children: ReactNode;
  className?: string;
}

const OUTER_FRAME_WIDTH = 300;
const FRAME_BORDER_PX = 4;
const INNER_SCREEN_WIDTH = OUTER_FRAME_WIDTH - FRAME_BORDER_PX * 2;
const REAL_VIEWPORT_WIDTH = 390;
const VIEWPORT_SCALE = INNER_SCREEN_WIDTH / REAL_VIEWPORT_WIDTH;
const VIEWPORT_HEIGHT_PERCENT = (100 / VIEWPORT_SCALE).toFixed(4);

export function MockPhoneFrame({ children, className }: MockPhoneFrameProps) {
  return (
    <div
      data-tutorial-phone-frame
      className={cn(
        "relative mx-auto w-[min(300px,calc(100vw-2rem))] max-w-full",
        className,
      )}
      style={{ height: "620px" }}
    >
      {/* Side volume buttons */}
      <div className="pointer-events-none absolute -left-[2px] top-[96px] h-7 w-[3px] rounded-l-full bg-foreground/45" />
      <div className="pointer-events-none absolute -left-[2px] top-[134px] h-11 w-[3px] rounded-l-full bg-foreground/45" />
      <div className="pointer-events-none absolute -left-[2px] top-[186px] h-11 w-[3px] rounded-l-full bg-foreground/45" />
      {/* Power button */}
      <div className="pointer-events-none absolute -right-[2px] top-[134px] h-16 w-[3px] rounded-r-full bg-foreground/45" />

      {/* Outer phone bezel with clean clipping so inner surfaces never leave gaps */}
      <div className="flex h-full w-full flex-col overflow-hidden rounded-[42px] border-[4px] border-foreground/85 bg-card shadow-2xl">
        {/* iOS status bar + notch matching device preview */}
        <div
          data-tutorial-phone-status-bar
          className="relative flex h-9 flex-shrink-0 items-center justify-between bg-foreground px-5 text-background"
        >
          <span className="text-[11px] font-semibold leading-none tabular-nums">10:03</span>
          <div className="h-[18px] w-[82px] rounded-full bg-black/75" aria-hidden="true" />
          <div className="flex items-center gap-1" aria-hidden="true">
            <Signal className="h-3 w-3" />
            <Wifi className="h-3 w-3" />
            <Battery className="h-3.5 w-3.5" />
          </div>
        </div>

        {/* Screen content: absolutely positioned real 390px viewport so flex never shrinks it */}
        <div
          data-tutorial-phone-screen
          className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-background"
        >
          <div
            data-tutorial-real-viewport
            className="absolute left-0 top-0 flex shrink-0 origin-top-left flex-col"
            style={{
              width: `${REAL_VIEWPORT_WIDTH}px`,
              height: `${VIEWPORT_HEIGHT_PERCENT}%`,
              transform: `scale(${VIEWPORT_SCALE.toFixed(6)})`,
            }}
          >
            {children}
          </div>
        </div>

        {/* Home indicator bar flush against BottomNav */}
        <div
          data-tutorial-phone-home-indicator
          className="flex flex-shrink-0 items-center justify-center bg-card py-2"
        >
          <div className="h-1 w-24 rounded-full bg-foreground/80" />
        </div>
      </div>
    </div>
  );
}
