import { toast } from "sonner";
import { saveDeveloperAnalysisSnapshot } from "@/features/developer-tools";
import type { CapturedImagePayload } from "@/features/inspection-capture";
import { analyzeOffline } from "@/features/offline-analysis";
import { removeScan } from "@/features/offline-sync";
import type { AnalysisResult, InspectionDecisionSource } from "@/entities/inspection";
import {
  DEFAULT_MEAT_TYPE,
  FORCE_RETAKE_CONFIDENCE_THRESHOLD,
} from "./inspect-page";

type RunInspectionAnalysisParams = {
  capture: CapturedImagePayload;
  disableRoiSegmentation: boolean;
  clientSubmissionId: string | null;
  clearQueuedAt: () => void;
  setInspectionDecisionSource: (source: InspectionDecisionSource) => void;
  setResult: (result: AnalysisResult | null) => void;
  shouldPersistSnapshot: boolean;
  userId: string | null;
  selectedLocation: string;
};

export async function runInspectionAnalysisWorkflow({
  capture,
  disableRoiSegmentation,
  clientSubmissionId,
  clearQueuedAt,
  setInspectionDecisionSource,
  setResult,
  shouldPersistSnapshot,
  userId,
  selectedLocation,
}: RunInspectionAnalysisParams): Promise<void> {
  try {
    const analysisResult: AnalysisResult = await analyzeOffline(capture.file, DEFAULT_MEAT_TYPE, {
      guideBox: capture.guideBox,
      disableRoiSegmentation,
    });

    if (analysisResult.confidence_score < FORCE_RETAKE_CONFIDENCE_THRESHOLD) {
      if (!navigator.onLine && clientSubmissionId) {
        try {
          await removeScan(clientSubmissionId);
          clearQueuedAt();
        } catch {
          // Keep analysis flow even if local queue cleanup fails.
        }
      }

      toast.warning(
        `Confidence ${analysisResult.confidence_score}% is below ${FORCE_RETAKE_CONFIDENCE_THRESHOLD}%. Retake is strongly recommended, but you may save manually if needed.`,
      );
    } else {
      toast.success("MobileNetV3 ONNX analysis complete.");
    }

    setInspectionDecisionSource("ai");
    setResult(analysisResult);
    if (userId && shouldPersistSnapshot) {
      saveDeveloperAnalysisSnapshot(userId, {
        capturedAt: capture.capturedAt,
        source: capture.source,
        meatType: DEFAULT_MEAT_TYPE,
        location: selectedLocation.trim() || null,
        result: analysisResult,
      });
    }
  } catch (error) {
    setResult(null);
    if (error instanceof Error) {
      toast.error(error.message);
    } else {
      toast.error("Analysis failed");
    }
  }
}
