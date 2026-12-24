import React from "react";
import { CheckCircle2, Scale } from "lucide-react";
import {
  InspectActionsSection,
  InspectAnalysisSection,
  InspectCaptureSection,
  InspectHeroSection,
  InspectPreScanSection,
  InspectScopeReminder,
} from "@/widgets/inspection-workspace";
import {
  createEmptyPreScanForm,
  type AnalysisResult,
  type InspectionPreScanForm,
} from "@/entities/inspection";
import {
  MockHotspot,
  TutorialAppShell,
  tutorialFixtures,
  type TutorialStepDefinition,
} from "@/features/tutorials";
import { Button } from "@/shared/ui";

interface RealInspectTutorialSceneProps {
  step: TutorialStepDefinition;
  onAdvance: () => void;
}

const SAMPLE_ANALYSIS: AnalysisResult = {
  classification: "fresh",
  confidence_score: 94,
  flagged_deviations: [],
  explanation: "Sample exhibits consistent coloration and firm texture indicative of fresh pork.",
};

const COMPLETED_PRESCAN_FORM: InspectionPreScanForm = {
  stallNumber: "12-A",
  meatInspectionCertificateProof: "MIC-2026-0412",
  meatExpiryDate: "2026-12-31",
  storageCorrect: "yes",
  lightColorCorrect: "yes",
  lightColorObserved: "",
  areaClean: "yes",
};

const noop = () => undefined;

export function RealInspectTutorialScene({ step, onAdvance }: RealInspectTutorialSceneProps) {
  const fixture = tutorialFixtures.inspect;
  const isMode = step.id === "inspect-mode";
  const isScope = step.id === "inspect-scope";
  const isMarket = step.id === "inspect-market";
  const isPreScan = step.id === "inspect-prescan";
  const isCapture = step.id === "inspect-capture";
  const isSave = step.id === "inspect-save";
  const isDispute = step.id === "inspect-dispute";

  const preScanComplete = isCapture || isSave || isDispute;
  const hasAnalysis = isSave || isDispute;

  return (
    <TutorialAppShell
      activeTab="inspect"
      title="Inspect"
      subtitle="Capture and assess a meat sample"
      showPageHeader={false}
    >
      <div className="min-h-full overflow-x-hidden bg-background px-4 pb-24 pt-5">
        {/* Exact real InspectHeroSection */}
        <InspectHeroSection locationDisplayLabel={fixture.locationLabel} />

        {/* Exact real InspectPreScanSection */}
        <MockHotspot
          active={isPreScan}
          onAdvance={onAdvance}
          label="Tap here"
          ariaLabel={step.hotspotLabel}
        >
          <InspectPreScanSection
            form={preScanComplete ? COMPLETED_PRESCAN_FORM : createEmptyPreScanForm()}
            isBypassed={false}
            isChecklistComplete={preScanComplete}
            isLocked={hasAnalysis}
            onFieldChange={noop}
          />
        </MockHotspot>

        {/* Exact real InspectCaptureSection */}
        <div className="mt-4">
          <MockHotspot
            active={isMode || isMarket || isCapture}
            onAdvance={onAdvance}
            label={isMarket ? "Choose market" : "Tap here"}
            ariaLabel={step.hotspotLabel}
          >
            <InspectCaptureSection
              selectedLocation={fixture.locationLabel}
              mode="analyze"
              coordinateStatusText={isMarket ? fixture.gpsStatus : null}
              locationResolution="pending"
              locationDistanceMeters={null}
              isOnline
              marketLocations={[fixture.locationLabel]}
              isPreScanChecklistComplete={preScanComplete}
              isLocationSelectionDisabled={!isMarket}
              isCaptureDisabled={!isCapture}
              isCaptureCommitted={hasAnalysis}
              isAnalyzeBlockedByModel={false}
              isAnalyzing={false}
              isAnalysisPending={false}
              isDebugFileUploadEnabled={false}
              isInAppCameraEnabled={false}
              showModelInputPreview={false}
              showCaptureGuide
              skipQualityChecks={false}
              disableRoiSegmentation={false}
              captureResetKey={0}
              onModeChange={noop}
              onSelectedLocationChange={noop}
              onCapture={noop}
            />
          </MockHotspot>
        </div>

        {/* Exact real InspectAnalysisSection */}
        {hasAnalysis ? (
          <div className="mt-4">
            <InspectAnalysisSection
              result={SAMPLE_ANALYSIS}
              inspectionDecisionSource="ai"
              showDetailedResults={false}
            />
          </div>
        ) : null}

        {/* Exact real InspectActionsSection */}
        {isSave ? (
          <MockHotspot
            active
            onAdvance={onAdvance}
            label="Tap here"
            ariaLabel={step.hotspotLabel}
          >
            <InspectActionsSection
              saveStatus="idle"
              isCreateInspectionPending={false}
              isDisputePending={false}
              saveButtonLabel="Save Record"
              resetButtonLabel="Retake"
              onReset={noop}
              onSave={noop}
            />
          </MockHotspot>
        ) : null}

        {/* Exact real InspectScopeReminder */}
        <MockHotspot
          active={isScope}
          onAdvance={onAdvance}
          label="Tap here"
          ariaLabel={step.hotspotLabel}
        >
          <InspectScopeReminder />
        </MockHotspot>

        {/* Dispute section matching real InspectionDisputeSection */}
        {isSave ? (
          <section data-tutorial-dispute-state="before-save" className="mt-4 rounded-xl border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <Scale className="h-4 w-4 text-primary" aria-hidden="true" />
                  Dispute result
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Save the inspection first to dispute this result.
                </p>
              </div>
              <Button type="button" size="sm" variant="outline" disabled>
                Dispute result
              </Button>
            </div>
          </section>
        ) : null}

        {isDispute ? (
          <section data-tutorial-dispute-state="after-save" className="mt-4 rounded-xl border border-border bg-card p-4">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-fresh" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-foreground">Saved inspection</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  The result is stored in your inspection history and ready to dispute if needed.
                </p>
              </div>
            </div>
            <MockHotspot
              active
              onAdvance={onAdvance}
              label="Tap here"
              ariaLabel={step.hotspotLabel}
              className="mt-3"
            >
              <Button type="button" variant="outline" className="w-full gap-2">
                <Scale className="h-4 w-4 text-primary" aria-hidden="true" />
                Dispute result
              </Button>
            </MockHotspot>
          </section>
        ) : null}
      </div>
    </TutorialAppShell>
  );
}
