import { toast } from "sonner";
import { documentationPhotoClient } from "@/entities/documentation-photo";
import type {
  AnalysisResult,
  InspectionCoordinates,
  InspectionPreScanForm,
} from "@/entities/inspection";
import { getDocumentationPhotoStallNumber } from "./inspect-page";
import type { CapturedImagePayload } from "@/features/inspection-capture";
import { uploadClient } from "@/features/inspection-submission";
import { queueDocumentationPhoto } from "@/features/offline-sync";
import type { InspectionSaveStatus } from "./types";

export async function queueCapturedDocumentationPhoto({
  submissionId,
  capture,
  queuedAt,
  userId,
  selectedLocation,
  coordinates,
  preScanForm,
}: {
  submissionId: string;
  capture: CapturedImagePayload;
  queuedAt: string;
  userId: string;
  selectedLocation: string;
  coordinates: InspectionCoordinates | null;
  preScanForm: InspectionPreScanForm;
}): Promise<void> {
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
}

type SaveDocumentationPhotoParams = {
  submissionId: string;
  capture: CapturedImagePayload;
  selectedLocation: string;
  coordinates: InspectionCoordinates | null;
  preScanForm: InspectionPreScanForm;
  getQueuedAt: () => string;
  persistPendingDocumentationPhoto: (
    submissionId: string,
    capture: CapturedImagePayload,
    queuedAt: string,
  ) => Promise<void>;
  setSaveStatus: (status: InspectionSaveStatus) => void;
  releaseSaveLock: () => void;
};

export async function saveDocumentationPhotoWorkflow({
  submissionId,
  capture,
  selectedLocation,
  coordinates,
  preScanForm,
  getQueuedAt,
  persistPendingDocumentationPhoto,
  setSaveStatus,
  releaseSaveLock,
}: SaveDocumentationPhotoParams): Promise<void> {
  try {
    if (!navigator.onLine) {
      await persistPendingDocumentationPhoto(submissionId, capture, getQueuedAt());
      setSaveStatus("queued");
      toast.info("Photo saved on this phone. It will sync when you reconnect.");
      return;
    }

    let imageUrl: string;
    try {
      imageUrl = await uploadClient.uploadInspectionImage(capture.file);
    } catch {
      await persistPendingDocumentationPhoto(submissionId, capture, getQueuedAt());
      setSaveStatus("queued");
      toast.info("Photo saved on this phone. It will sync when the connection is ready.");
      return;
    }

    await documentationPhotoClient.create({
      client_submission_id: submissionId,
      image_url: imageUrl,
      location: selectedLocation.trim() || null,
      location_latitude: coordinates?.latitude ?? null,
      location_longitude: coordinates?.longitude ?? null,
      stall_number: getDocumentationPhotoStallNumber(preScanForm),
      captured_at: capture.capturedAt,
    });
    setSaveStatus("saved");
    toast.success("Photo saved");
  } catch (error) {
    try {
      await persistPendingDocumentationPhoto(submissionId, capture, getQueuedAt());
      setSaveStatus("queued");
      toast.info("Photo saved on this phone. It will sync when the connection is ready.");
    } catch (queueError) {
      releaseSaveLock();
      setSaveStatus("idle");
      console.error("Documentation photo save error:", error, queueError);
      toast.error("Could not save the photo. Please try again.");
    }
  }
}

type UploadAnalysisImageParams = {
  submissionId: string;
  capture: CapturedImagePayload;
  coordinates: InspectionCoordinates | null;
  result: AnalysisResult;
  getQueuedAt: () => string;
  persistPendingScan: (
    submissionId: string,
    capture: CapturedImagePayload,
    queuedAt: string,
    analysisResult?: AnalysisResult,
    nextCoordinates?: InspectionCoordinates | null,
  ) => Promise<void>;
  setSaveStatus: (status: InspectionSaveStatus) => void;
  releaseSaveLock: () => void;
};

export async function uploadAnalysisImageOrQueue({
  submissionId,
  capture,
  coordinates,
  result,
  getQueuedAt,
  persistPendingScan,
  setSaveStatus,
  releaseSaveLock,
}: UploadAnalysisImageParams): Promise<string | null> {
  try {
    return await uploadClient.uploadInspectionImage(capture.file);
  } catch (uploadError) {
    console.error("Image upload failed:", uploadError);
    try {
      await persistPendingScan(submissionId, capture, getQueuedAt(), result, coordinates);
      setSaveStatus("queued");
      toast.info(
        "Inspection saved on this phone. It will sync with its photo when the connection is ready.",
      );
    } catch (queueError) {
      releaseSaveLock();
      setSaveStatus("idle");
      console.error("Inspection image queue error:", uploadError, queueError);
      toast.error("Could not save the inspection photo. Please try again.");
    }
    return null;
  }
}
