import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/entities/user";
import { buildInspectionInsert, useSubmitInspection } from "@/features/inspection-submission";
import { useInspectionDispute } from "@/features/inspection-disputes/model/use-inspection-dispute";
import { useImmediateAnalysis } from "./use-immediate-analysis";
import { getConfidenceTextClass } from "@/shared/lib/confidence-level";
import {
  EXPIRED_CERTIFICATE_REASON,
  PROTOCOL_SPOILED_REASON,
  buildProtocolSpoiledAnalysisResult,
  createEmptyPreScanForm,
  getInspectionDecisionSource,
  getProtocolSpoiledReason,
  hasProtocolFailure,
  isPreScanChecklistComplete as isPreScanChecklistCompleteHelper,
  isCertificateExpired,
  type InspectionPreScanForm,
} from "@/entities/inspection";
import {
  getMockOfflineAnalysisResult,
  hasMockOfflineAnalysisResult,
} from "@/features/offline-analysis";
import {
  formatInspectionLocationLabel,
  getCoordinateStatusText,
  requestCurrentCoordinates,
  type CoordinateCaptureStatus,
  type InspectionCoordinates,
} from "@/entities/inspection";
import type { AnalysisResult, InspectionDecisionSource } from "@/entities/inspection";
import type { CapturedImagePayload } from "@/features/inspection-capture";
import type {
  InspectPageViewModel,
  InspectionCaptureMode,
  InspectionSaveStatus,
} from "./types";
import { useInspectionAnalysis } from "./use-inspection-analysis";
import { resolveInspectionModelSelection } from "./analysis-model-selection";
import { persistPendingScan as persistPendingScanPayload } from "./pending-scan";
import { resolveInspectionSegmentationDisabled } from "./segmentation-selection";
import { runInspectionAnalysisWorkflow } from "./run-inspection-analysis";
import {
  queueCapturedDocumentationPhoto,
  saveDocumentationPhotoWorkflow,
  uploadAnalysisImageOrQueue,
} from "./save-inspection-workflow";
import {
  useAnalysisModelWarmup,
  useInspectionDeveloperOptions,
} from "./use-workspace-environment";
import {
  createClientSubmissionId,
  FORCE_RETAKE_CONFIDENCE_THRESHOLD,
  getCaptureStatusText,
  getConfidenceText,
  getSaveButtonLabel,
} from "./inspect-page";
import { useInspectionLocation } from "./use-inspection-location";
import {
  resolveInspectionLocationState,
  shouldWaitForOnlineLocationResolution,
  type InspectionLocationResolution,
} from "./inspection-location-resolution";

// Inspection workflow: pre-scan/capture -> local inference -> online save or offline queue.
export function useInspectionWorkspace(): InspectPageViewModel {
  const { user, profile, isAdmin, isDeveloper } = useAuth();
  const [capturedInput, setCapturedInput] = useState<CapturedImagePayload | null>(null);
  const [captureMode, setCaptureMode] = useState<InspectionCaptureMode>("analyze");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [preScanForm, setPreScanForm] = useState<InspectionPreScanForm>(() =>
    createEmptyPreScanForm(),
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isImmediateAnalysisPending, setIsImmediateAnalysisPending] = useState(false);
  const [saveStatus, setSaveStatus] = useState<InspectionSaveStatus>("idle");
  const [clientSubmissionId, setClientSubmissionId] = useState<string | null>(null);
  const [coordinates, setCoordinates] = useState<InspectionCoordinates | null>(null);
  const [coordinateStatus, setCoordinateStatus] = useState<CoordinateCaptureStatus>("idle");
  const [locationResolution, setLocationResolution] = useState<InspectionLocationResolution>("pending");
  const [locationDistanceMeters, setLocationDistanceMeters] = useState<number | null>(null);
  const [inspectionDecisionSource, setInspectionDecisionSource] =
    useState<InspectionDecisionSource | null>(null);
  const [captureResetKey, setCaptureResetKey] = useState(0);
  const saveLockRef = useRef(false);
  const autoSaveAttemptedRef = useRef(false);
  const coordinateRequestIdRef = useRef(0);
  const queuedAtRef = useRef<string | null>(null);
  const createInspection = useSubmitInspection();
  const { savedInspectionId, isSubmitDisputePending, isDisputeSubmitted, setSavedInspectionId, reset: resetDispute, onSubmit: handleSubmitDispute } = useInspectionDispute();
  const {
    isOnline,
    marketLocations,
    marketLocationRecords,
    selectedLocation,
    handleSelectedLocationChange,
    setResolvedLocation,
  } = useInspectionLocation(user?.id ?? null);
  const selectedLocationRef = useRef(selectedLocation);
  selectedLocationRef.current = selectedLocation;

  const applyLocationResolution = useCallback((nextCoordinates: InspectionCoordinates | null) => {
    const resolution = resolveInspectionLocationState({
      coordinates: nextCoordinates,
      marketLocations: marketLocationRecords,
      selectedLocation: selectedLocationRef.current,
      isOnline,
    });
    selectedLocationRef.current = resolution.selectedLocation;
    setResolvedLocation(resolution.selectedLocation);
    setLocationResolution(resolution.locationResolution);
    setLocationDistanceMeters(resolution.locationDistanceMeters);
  }, [isOnline, marketLocationRecords, setResolvedLocation]);

  const handleManualLocationChange = useCallback((value: string) => {
    selectedLocationRef.current = value;
    setLocationResolution("manual");
    setLocationDistanceMeters(null);
    handleSelectedLocationChange(value);
  }, [handleSelectedLocationChange]);

  useEffect(() => {
    if (coordinates === null) return;
    applyLocationResolution(coordinates);
  }, [applyLocationResolution, coordinates]);

  const { developerFlags, isDeveloperUnlocked } = useInspectionDeveloperOptions(
    user?.id ?? null,
    isDeveloper,
  );

  const selectedAnalysisModel = resolveInspectionModelSelection(
    user ? { id: user.id } : null,
    isAdmin,
    isDeveloper,
    isDeveloperUnlocked,
    developerFlags.selectedModel,
  );

  const isModelReady = useAnalysisModelWarmup(selectedAnalysisModel);

  const isPreScanBypassed = Boolean(
    user &&
    isAdmin &&
    isDeveloperUnlocked &&
    developerFlags.bypassPreScanChecklist,
  );
  const isPreScanChecklistComplete = isPreScanBypassed
    ? true
    : isPreScanChecklistCompleteHelper(preScanForm);
  const disableRoiSegmentation = resolveInspectionSegmentationDisabled(
    isDeveloper,
    isDeveloperUnlocked,
    developerFlags.disableRoiSegmentation,
  );

  const persistPendingScan = useCallback(
    async (
      submissionId: string,
      capture: CapturedImagePayload,
      queuedAt: string,
      analysisResult?: AnalysisResult,
      nextCoordinates?: InspectionCoordinates | null,
    ) => {
      if (!user) {
        return;
      }

      await persistPendingScanPayload({
        submissionId,
        capture,
        queuedAt,
        userId: user.id,
        selectedLocation,
        inspectionDecisionSource,
        isPreScanBypassed,
        preScanForm,
        analysisResult,
        nextCoordinates,
      });
    },
    [
      inspectionDecisionSource,
      isPreScanBypassed,
      preScanForm,
      selectedLocation,
      user,
    ],
  );

  const persistPendingDocumentationPhoto = useCallback(
    async (submissionId: string, capture: CapturedImagePayload, queuedAt: string) => {
      if (!user) return;
      await queueCapturedDocumentationPhoto({
        submissionId, capture, queuedAt, userId: user.id, selectedLocation, coordinates, preScanForm,
      });
    },
    [coordinates, preScanForm, selectedLocation, user],
  );

  const handlePreScanFieldChange = useCallback(
    (field: keyof InspectionPreScanForm, value: string) => {
      setPreScanForm((current) => ({
        ...current,
        [field]: value,
      }));
    },
    [],
  );

  const handleCapture = useCallback((capture: CapturedImagePayload) => {
    if (saveStatus === "saving") return;
    if (captureMode === "analyze" && !isPreScanChecklistComplete) return;

    const submissionId = createClientSubmissionId();
    const requestId = coordinateRequestIdRef.current + 1;
    if (captureMode === "photo-only") {
      coordinateRequestIdRef.current = requestId;
      setCapturedInput(capture);
      setResult(null);
      setIsImmediateAnalysisPending(false);
      setSaveStatus("idle");
      resetDispute();
      saveLockRef.current = false;
      autoSaveAttemptedRef.current = false;
      setClientSubmissionId(submissionId);
      setCoordinates(null);
      setCoordinateStatus("capturing");
      setLocationResolution("pending");
      setLocationDistanceMeters(null);
      setInspectionDecisionSource(null);
      queuedAtRef.current = null;

      void requestCurrentCoordinates().then((nextCoordinates) => {
        if (coordinateRequestIdRef.current !== requestId) return;
        setCoordinates(nextCoordinates);
        setCoordinateStatus(nextCoordinates ? "captured" : "unavailable");
        applyLocationResolution(nextCoordinates);
      });
      return;
    }

    const protocolTriggered =
      isCertificateExpired(preScanForm.meatExpiryDate) ||
      (!isPreScanBypassed && hasProtocolFailure(preScanForm));
    const protocolReason =
      getProtocolSpoiledReason(preScanForm) ?? PROTOCOL_SPOILED_REASON;
    coordinateRequestIdRef.current = requestId;
    setCapturedInput(capture);
    setResult(
      protocolTriggered
        ? buildProtocolSpoiledAnalysisResult(
            isCertificateExpired(preScanForm.meatExpiryDate)
              ? EXPIRED_CERTIFICATE_REASON
              : protocolReason,
          )
        : null,
    );
    setSaveStatus("idle");
    resetDispute();
    saveLockRef.current = false;
    autoSaveAttemptedRef.current = false;
    setClientSubmissionId(submissionId);
    setCoordinates(null);
    setCoordinateStatus("capturing");
    setLocationResolution("pending");
    setLocationDistanceMeters(null);
    setInspectionDecisionSource(protocolTriggered ? "protocol_pre_scan" : null);
    queuedAtRef.current = null;
    const mockAnalysisResult = getMockOfflineAnalysisResult();
    setIsImmediateAnalysisPending(!protocolTriggered && !mockAnalysisResult);

    void requestCurrentCoordinates().then((nextCoordinates) => {
      if (coordinateRequestIdRef.current !== requestId) {
        return;
      }

      if (nextCoordinates) {
        setCoordinates(nextCoordinates);
        setCoordinateStatus("captured");
      } else {
        setCoordinates(null);
        setCoordinateStatus("unavailable");
      }
      applyLocationResolution(nextCoordinates);

      if (!protocolTriggered && mockAnalysisResult) {
        setInspectionDecisionSource("ai");
        setResult(mockAnalysisResult);
      }
    });

    if (!navigator.onLine && user) {
      void (async () => {
        try {
          const queuedAt = new Date().toISOString();
          queuedAtRef.current = queuedAt;
          await persistPendingScan(submissionId, capture, queuedAt);
          toast.info("Captured offline - image cached locally for sync.");
        } catch {
          toast.error("Failed to cache offline capture.");
        }
      })();
    }
  }, [
    isPreScanBypassed,
    isPreScanChecklistComplete,
    persistPendingScan,
    preScanForm,
    resetDispute,
    saveStatus,
    user,
    captureMode,
    applyLocationResolution,
  ]);

  useEffect(() => {
    if (!capturedInput || !clientSubmissionId || !queuedAtRef.current) {
      return;
    }

    if (coordinates == null && result == null) {
      return;
    }

    void persistPendingScan(
      clientSubmissionId,
      capturedInput,
      queuedAtRef.current,
      result ?? undefined,
      coordinates,
    );
  }, [capturedInput, clientSubmissionId, coordinates, persistPendingScan, result]);

  const handleAnalyze = useCallback(async () => {
    if (captureMode !== "analyze") return;
    if (!capturedInput?.file) return;
    if (inspectionDecisionSource === "protocol_pre_scan") return;
    if (navigator.onLine && !isModelReady && !hasMockOfflineAnalysisResult()) {
      toast.info("Preparing MobileNetV3 model. Please wait a moment.");
      return;
    }

    setIsAnalyzing(true);
    try {
      await runInspectionAnalysisWorkflow({
        capture: capturedInput,
        disableRoiSegmentation,
        clientSubmissionId,
        clearQueuedAt: () => {
          queuedAtRef.current = null;
        },
        setInspectionDecisionSource,
        setResult,
        shouldPersistSnapshot: Boolean(
          user && isAdmin && isDeveloperUnlocked && developerFlags.persistAnalysisSnapshots,
        ),
        userId: user?.id ?? null,
        selectedLocation,
      });
    } finally {
      setIsAnalyzing(false);
    }
  }, [
    clientSubmissionId,
    capturedInput,
    disableRoiSegmentation,
    developerFlags.persistAnalysisSnapshots,
    inspectionDecisionSource,
    isAdmin,
    isDeveloperUnlocked,
    isModelReady,
    selectedLocation,
    user,
    captureMode,
  ]);

  useImmediateAnalysis(
    isImmediateAnalysisPending,
    capturedInput,
    inspectionDecisionSource,
    result,
    !navigator.onLine || isModelReady,
    handleAnalyze,
    () => setIsImmediateAnalysisPending(false),
  );

  const handleSave = useCallback(async () => {
    if (!capturedInput?.file || saveLockRef.current || saveStatus === "saved" || saveStatus === "queued") {
      return;
    }
    if (!user) {
      toast.error(captureMode === "photo-only" ? "Please sign in to save photos" : "Please sign in to save inspections");
      return;
    }
    if (!selectedLocation.trim()) {
      toast.error("Select the closest market before saving.");
      return;
    }

    const submissionId = clientSubmissionId ?? createClientSubmissionId();
    setClientSubmissionId(submissionId);
    const getQueuedAt = () => {
      const queuedAt = queuedAtRef.current ?? new Date().toISOString();
      queuedAtRef.current = queuedAt;
      return queuedAt;
    };
    const releaseSaveLock = () => {
      saveLockRef.current = false;
    };

    if (captureMode === "photo-only") {
      saveLockRef.current = true;
      setSaveStatus("saving");
      await saveDocumentationPhotoWorkflow({
        submissionId,
        capture: capturedInput,
        selectedLocation,
        coordinates,
        preScanForm,
        getQueuedAt,
        persistPendingDocumentationPhoto,
        setSaveStatus,
        releaseSaveLock,
      });
      return;
    }

    if (shouldWaitForOnlineLocationResolution({ isOnline, coordinateStatus })) {
      toast.info("Waiting for your location before saving.");
      return;
    }

    if (!result) return;
    const decisionSource = inspectionDecisionSource ?? getInspectionDecisionSource(preScanForm);

    if (!navigator.onLine) {
      try {
        await persistPendingScan(submissionId, capturedInput, getQueuedAt(), result, coordinates);
        setSaveStatus("queued");
        toast.info("You're offline - save queued. It will upload and record when you reconnect.");
      } catch {
        toast.error("Failed to queue save for offline storage.");
      }
      return;
    }

    saveLockRef.current = true;
    setSaveStatus("saving");
    try {
      const imageUrl = await uploadAnalysisImageOrQueue({
        submissionId,
        capture: capturedInput,
        coordinates,
        result,
        getQueuedAt,
        persistPendingScan,
        setSaveStatus,
        releaseSaveLock,
      });
      if (!imageUrl) return;
      const createdInspection = await createInspection.mutateAsync(
        buildInspectionInsert({
          userId: user.id, submissionId, capturedAt: capturedInput.capturedAt,
          location: selectedLocation, coordinates, decisionSource, preScanForm, result, imageUrl,
        }),
      );
      setSavedInspectionId(createdInspection.id);
      setSaveStatus("saved");
      toast.success("Inspection saved");
    } catch (error) {
      releaseSaveLock();
      setSaveStatus("idle");
      console.error("Save error:", error);
      toast.error("Failed to save inspection");
    }
  }, [
    capturedInput,
    clientSubmissionId,
    coordinates,
    coordinateStatus,
    createInspection,
    captureMode,
    inspectionDecisionSource,
    isOnline,
    persistPendingDocumentationPhoto,
    persistPendingScan,
    preScanForm,
    result,
    setSavedInspectionId,
    saveStatus,
    selectedLocation,
    user,
  ]);

  useEffect(() => {
    if (!result || !capturedInput?.file || !user) return;
    if (coordinateStatus === "capturing") return;
    if (saveStatus !== "idle") return;
    if (saveLockRef.current || autoSaveAttemptedRef.current) return;

    const shouldAutoSave =
      inspectionDecisionSource === "protocol_pre_scan" ||
      result.confidence_score >= FORCE_RETAKE_CONFIDENCE_THRESHOLD;
    if (!shouldAutoSave) return;

    autoSaveAttemptedRef.current = true;
    void handleSave();
  }, [
    capturedInput,
    coordinateStatus,
    handleSave,
    inspectionDecisionSource,
    result,
    saveStatus,
    user,
  ]);

  const handleReset = useCallback(() => {
    coordinateRequestIdRef.current += 1;
    setCaptureResetKey((current) => current + 1);
    setCapturedInput(null);
    setCaptureMode("analyze");
    setResult(null);
    setIsImmediateAnalysisPending(false);
    setPreScanForm(createEmptyPreScanForm());
    setCoordinates(null);
    setCoordinateStatus("idle");
    setLocationResolution("pending");
    setLocationDistanceMeters(null);
    setInspectionDecisionSource(null);
    setSaveStatus("idle");
    resetDispute();
    saveLockRef.current = false;
    autoSaveAttemptedRef.current = false;
    setClientSubmissionId(null);
    queuedAtRef.current = null;
  }, [resetDispute]);

  const handleCaptureModeChange = useCallback((mode: InspectionCaptureMode) => {
    if (capturedInput || saveStatus === "saving") return;
    setCaptureMode(mode);
  }, [capturedInput, saveStatus]);

  const isDebugFileUploadEnabled = Boolean(
    user &&
    isAdmin &&
    isDeveloperUnlocked &&
    developerFlags.enableDebugFileUpload,
  );
  const isInAppCameraEnabled = Boolean(
    user &&
    isAdmin &&
    isDeveloperUnlocked,
  );
  const confidenceSummaryClass = result ? getConfidenceTextClass(result.confidence_score) : "";
  const analysisState = useInspectionAnalysis({
    isModelReady,
    isAnalyzing,
    result,
    inspectionDecisionSource,
    online: navigator.onLine,
  });
  const isAnalyzeBlockedByModel = analysisState.isAnalyzeBlockedByModel;
  const locationDisplayLabel =
    formatInspectionLocationLabel(
      selectedLocation,
      coordinates?.latitude ?? null,
      coordinates?.longitude ?? null,
    ) || selectedLocation;
  const coordinateStatusText =
    coordinateStatus === "captured"
      ? null
      : getCoordinateStatusText(coordinateStatus, coordinates);

  return {
    capturedInput,
    captureMode,
    result,
    preScanForm,
    marketLocations,
    marketLocationRecords,
    selectedLocation,
    locationDisplayLabel,
    locationResolution,
    locationDistanceMeters,
    isOnline,
    coordinateStatusText,
    inspectionDecisionSource,
    isAnalyzing,
    isAnalysisPending: isImmediateAnalysisPending || isAnalyzing,
    isCaptureCommitted: Boolean(capturedInput),
    isAnalyzeBlockedByModel,
    isCaptureDisabled:
      saveStatus === "saving" ||
      createInspection.isPending ||
      isImmediateAnalysisPending ||
      isAnalyzing ||
      (captureMode === "analyze" && !isPreScanChecklistComplete),
    isCreateInspectionPending: createInspection.isPending,
    isDebugFileUploadEnabled,
    isInAppCameraEnabled,
    isPreScanBypassed,
    isPreScanChecklistComplete,
    isLocationSelectionDisabled:
      saveStatus === "saving"
      || createInspection.isPending
      || marketLocations.length === 0
      || (isOnline && !capturedInput && locationResolution !== "manual")
      || locationResolution === "automatic",
    isPhotoOnlyMode: captureMode === "photo-only",
    saveStatus,
    savedInspectionId,
    isSubmitDisputePending,
    isDisputeSubmitted,
    showDetailedResults: Boolean(profile?.show_detailed_results),
    showModelInputPreview: developerFlags.showModelInputPreview,
    disableRoiSegmentation,
    captureResetKey,
    showSaveActions: Boolean(result) || (captureMode === "photo-only" && Boolean(capturedInput)),
    captureStatusText: getCaptureStatusText(capturedInput),
    analysisStatusText: analysisState.analysisStatusText,
    confidenceText: getConfidenceText(result),
    confidenceSummaryClass,
    saveButtonLabel: captureMode === "photo-only"
      ? saveStatus === "queued" ? "Saved on phone" : "Save photo"
      : getSaveButtonLabel(saveStatus),
    resetButtonLabel: captureMode === "photo-only" ? "New photo" : "New scan",
    onCaptureModeChange: handleCaptureModeChange,
    onPreScanFieldChange: handlePreScanFieldChange,
    onSelectedLocationChange: handleManualLocationChange,
    onCapture: handleCapture,
    onReset: handleReset,
    onSave: handleSave,
    onSubmitDispute: handleSubmitDispute,
  };
}
