import { useCallback } from "react";
import type { AnalysisResult, InspectionDecisionSource, InspectionCoordinates, InspectionPreScanForm } from "@/entities/inspection";
import { queueDocumentationPhoto } from "@/features/offline-sync";
import type { CapturedImagePayload } from "@/features/inspection-capture";
import { getDocumentationPhotoStallNumber } from "./inspect-page";
import { persistPendingScan as persistPendingScanPayload } from "./pending-scan";

type InspectionPendingPersistenceOptions = {
  userId: string | null;
  selectedLocation: string;
  inspectionDecisionSource: InspectionDecisionSource | null;
  isPreScanBypassed: boolean;
  preScanForm: InspectionPreScanForm;
  coordinates: InspectionCoordinates | null;
};

export function useInspectionPendingPersistence({
  userId,
  selectedLocation,
  inspectionDecisionSource,
  isPreScanBypassed,
  preScanForm,
  coordinates,
}: InspectionPendingPersistenceOptions) {
  const persistPendingScan = useCallback(
    async (
      submissionId: string,
      capture: CapturedImagePayload,
      queuedAt: string,
      analysisResult?: AnalysisResult,
      nextCoordinates?: InspectionCoordinates | null,
    ) => {
      if (!userId) return;

      await persistPendingScanPayload({
        submissionId,
        capture,
        queuedAt,
        userId,
        selectedLocation,
        inspectionDecisionSource,
        isPreScanBypassed,
        preScanForm,
        analysisResult,
        nextCoordinates,
      });
    },
    [inspectionDecisionSource, isPreScanBypassed, preScanForm, selectedLocation, userId],
  );

  const persistPendingDocumentationPhoto = useCallback(
    async (submissionId: string, capture: CapturedImagePayload, queuedAt: string) => {
      if (!userId) return;

      await queueDocumentationPhoto({
        id: submissionId,
        imageData: await capture.file.arrayBuffer(),
        imageType: capture.file.type,
        imageName: capture.file.name,
        location: selectedLocation.trim() || null,
        locationLatitude: coordinates?.latitude ?? null,
        locationLongitude: coordinates?.longitude ?? null,
        stallNumber: getDocumentationPhotoStallNumber(preScanForm),
        capturedAt: capture.capturedAt,
        queuedAt,
        userId,
      });
    },
    [coordinates, preScanForm, selectedLocation, userId],
  );

  return { persistPendingDocumentationPhoto, persistPendingScan };
}
