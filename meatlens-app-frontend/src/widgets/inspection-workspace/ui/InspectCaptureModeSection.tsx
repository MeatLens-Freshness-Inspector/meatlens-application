import { Camera, ScanLine } from "lucide-react";
import { Button } from "@/shared/ui";
import type { InspectionCaptureMode } from "../model/types";

type InspectCaptureModeSectionProps = {
  mode: InspectionCaptureMode | null;
  onModeChange: (mode: InspectionCaptureMode) => void;
};

export function InspectCaptureModeSection({ mode, onModeChange }: InspectCaptureModeSectionProps) {
  const nextMode = mode === "photo-only" ? "analyze" : "photo-only";

  return (
    <div
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-elevated px-3.5 py-2.5"
      aria-label="Capture mode"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {mode === "photo-only" ? (
          <Camera className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        ) : (
          <ScanLine className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            {mode === "photo-only" ? "Take photo only" : "Analyze sample"}
          </p>
          <p className="text-xs text-muted-foreground">
            {mode === "photo-only" ? "Saves a photo without a result." : "Checks freshness after capture."}
          </p>
        </div>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-9 shrink-0 gap-1.5 rounded-lg px-3 text-xs"
        onClick={() => onModeChange(nextMode)}
        aria-label={nextMode === "photo-only" ? "Take photo only" : "Analyze sample"}
      >
        {nextMode === "photo-only" ? (
          <Camera className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <ScanLine className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {nextMode === "photo-only" ? "Take photo only" : "Analyze sample"}
      </Button>
    </div>
  );
}
