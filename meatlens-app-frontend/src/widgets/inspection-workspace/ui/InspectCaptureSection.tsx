import { CameraCapture, type CapturedImagePayload } from "@/features/inspection-capture";
import { Label } from "@/shared/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Loader2, TestTube2 } from "lucide-react";
import type { InspectionCaptureMode } from "../model/types";
import { InspectCaptureModeSection } from "./InspectCaptureModeSection";

type InspectCaptureSectionProps = {
  selectedLocation: string;
  mode?: InspectionCaptureMode;
  coordinateStatusText: string | null;
  locationResolution: "pending" | "automatic" | "manual";
  locationDistanceMeters: number | null;
  isOnline: boolean;
  marketLocations: string[];
  isPreScanChecklistComplete: boolean;
  isLocationSelectionDisabled: boolean;
  isCaptureDisabled: boolean;
  isCaptureCommitted: boolean;
  isAnalyzeBlockedByModel: boolean;
  isAnalyzing: boolean;
  isAnalysisPending: boolean;
  isDebugFileUploadEnabled: boolean;
  isInAppCameraEnabled: boolean;
  showModelInputPreview: boolean;
  showCaptureGuide?: boolean;
  skipQualityChecks?: boolean;
  disableRoiSegmentation: boolean;
  captureResetKey: number;
  onModeChange?: (mode: InspectionCaptureMode) => void;
  onSelectedLocationChange: (value: string) => void;
  onCapture: (capture: CapturedImagePayload) => void;
};

export function InspectCaptureSection({
  selectedLocation,
  mode = "analyze",
  coordinateStatusText,
  locationResolution,
  locationDistanceMeters,
  isOnline,
  marketLocations,
  isPreScanChecklistComplete,
  isLocationSelectionDisabled,
  isCaptureDisabled,
  isCaptureCommitted,
  isAnalyzeBlockedByModel,
  isAnalyzing,
  isAnalysisPending,
  isDebugFileUploadEnabled,
  isInAppCameraEnabled,
  showModelInputPreview,
  showCaptureGuide = true,
  skipQualityChecks = false,
  disableRoiSegmentation,
  captureResetKey,
  onModeChange,
  onSelectedLocationChange,
  onCapture,
}: InspectCaptureSectionProps) {
  return (
    <section className="min-w-0 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
        <TestTube2 className="h-4 w-4 text-muted-foreground" />
        Capture Station
      </div>

      <div className="mb-4 space-y-1.5">
        <Label className="text-xs font-medium text-foreground">
          Market location
        </Label>
        {locationResolution === "automatic" && selectedLocation && (
          <p className="text-xs font-medium text-primary" data-location-resolution="automatic">
            Auto-detected: {selectedLocation}
            {locationDistanceMeters != null ? ` · ${Math.round(locationDistanceMeters)} m away` : ""}
          </p>
        )}
        {locationResolution === "manual" && (
          <p className="text-xs font-medium text-warning" data-location-resolution="manual">
            Select the closest market
          </p>
        )}
        {locationResolution === "pending" && isOnline && (
          <p className="text-xs text-muted-foreground" data-location-resolution="pending">
            Location will be detected automatically after capture.
          </p>
        )}
        <Select
          value={selectedLocation}
          onValueChange={onSelectedLocationChange}
          disabled={isLocationSelectionDisabled}
        >
          <SelectTrigger aria-label="Change location" className="h-10 rounded-lg bg-background">
            <SelectValue placeholder="Select market location" />
          </SelectTrigger>
          <SelectContent>
            {marketLocations.map((locationName) => (
              <SelectItem key={locationName} value={locationName}>
                {locationName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {coordinateStatusText && (
          <p className="text-xs text-muted-foreground">{coordinateStatusText}</p>
        )}
      </div>

      {mode === "analyze" && !isPreScanChecklistComplete && (
        <div className="mb-4 rounded-lg border border-warning/30 bg-warning/10 px-3.5 py-2.5 text-xs text-foreground">
          Complete the required pre-scan checklist before opening the camera.
        </div>
      )}

      {onModeChange && (
        <InspectCaptureModeSection mode={mode} onModeChange={onModeChange} />
      )}

      <CameraCapture
        key={captureResetKey}
        onCapture={onCapture}
        disabled={isCaptureDisabled}
        allowFileUpload={isDebugFileUploadEnabled}
        allowInAppCamera={isInAppCameraEnabled}
        showModelInputPreview={showModelInputPreview}
        showCaptureGuide={showCaptureGuide && mode === "analyze"}
        skipQualityChecks={skipQualityChecks || mode === "photo-only"}
        disableRoiSegmentation={disableRoiSegmentation}
        showCaptureConfirmAction={!isCaptureCommitted}
        autoConfirmCapture
      />

      {isAnalysisPending && (
        <div
          className="mt-4 flex items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-4 py-2.5 text-sm font-medium text-foreground"
          role="status"
          aria-live="polite"
          aria-busy="true"
        >
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          {isAnalyzeBlockedByModel && !isAnalyzing
            ? "Getting the scan ready..."
            : "Analyzing sample..."}
        </div>
      )}
    </section>
  );
}
