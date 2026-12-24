import React from "react";
import { ArrowRight, Camera, CheckCircle2, ChevronDown, ChevronUp, Info, MapPin, Save, Scale, ScanLine, ShieldAlert, TestTube2 } from "lucide-react";
import { tutorialFixtures } from "../../model/tutorial-fixtures";
import type { TutorialStepDefinition } from "../../model/inspection-tutorial";
import { MockHotspot } from "../mock-hotspot";
import { TutorialAppShell } from "../tutorial-app-shell";
import { Button } from "@/shared/ui";

interface InspectMockSceneProps {
  step: TutorialStepDefinition;
  onAdvance: () => void;
}

export function InspectMockScene({ step, onAdvance }: InspectMockSceneProps) {
  const fixture = tutorialFixtures.inspect;
  const isMode = step.id === "inspect-mode";
  const isScope = step.id === "inspect-scope";
  const isMarket = step.id === "inspect-market";
  const isPreScan = step.id === "inspect-prescan";
  const isCapture = step.id === "inspect-capture";
  const isSave = step.id === "inspect-save";
  const isDispute = step.id === "inspect-dispute";
  const hasCapture = isCapture || isSave || isDispute;
  const hasAnalysis = isSave || isDispute;

  return (
    <TutorialAppShell activeTab="inspect" title="Inspect" subtitle="Capture and assess a meat sample">
      <div className="flex flex-col gap-2.5 p-3">
        {/* Mirrors InspectHeroSection location badge & status summary */}
        <section className="rounded-xl border border-border bg-card p-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-2 py-1">
              <MapPin className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate text-[10px] font-medium text-foreground">{fixture.locationLabel}</span>
            </div>
            <span className="shrink-0 rounded-md border border-border bg-secondary px-1.5 py-0.5 text-[9px] font-medium text-muted-foreground">
              {hasAnalysis ? "Ready" : hasCapture ? "Captured" : fixture.captureStatus}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-2 divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface-elevated">
            <div className="px-2 py-1.5">
              <p className="text-[9px] font-medium text-muted-foreground">GPS status</p>
              <p className="mt-0.5 truncate text-[10px] font-semibold text-foreground">{fixture.gpsStatus}</p>
            </div>
            <div className="border-l border-border !border-t-0 px-2 py-1.5">
              <p className="text-[9px] font-medium text-muted-foreground">Confidence</p>
              <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-fresh">{hasAnalysis ? "94%" : fixture.confidenceLabel}</p>
            </div>
          </div>
        </section>

        {/* Mirrors InspectScopeReminder */}
        <MockHotspot active={isScope} onAdvance={onAdvance} label="Tap here" ariaLabel={step.hotspotLabel}>
          <section className="rounded-xl border border-border bg-card px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <p className="text-xs font-medium text-foreground">{fixture.scopeTitle}</p>
              </div>
              {isScope ? (
                <ChevronUp className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
            </div>
            {isScope ? (
              <div className="mt-2 border-t border-border pt-2">
                <p className="text-[10px] leading-relaxed text-muted-foreground">
                  Pork samples only. Screening support, not diagnosis. Final decision remains with the inspector.
                </p>
                <p className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-medium text-primary">
                  {fixture.scopeCtaLabel}
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </p>
              </div>
            ) : (
              <p className="mt-1 text-[9px] text-muted-foreground">Show scope reminder details</p>
            )}
          </section>
        </MockHotspot>

        {/* Mirrors InspectPreScanSection */}
        <MockHotspot active={isPreScan} onAdvance={onAdvance} label="Tap here" ariaLabel={step.hotspotLabel}>
          <section className="rounded-xl border border-border bg-card p-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <p className="text-xs font-semibold text-foreground">Before you scan</p>
                </div>
                <p className="mt-0.5 text-[9px] leading-relaxed text-muted-foreground">
                  Pre-Scan Safety Protocol · Complete before opening the camera.
                </p>
              </div>
              <span className="rounded-md border border-border bg-secondary px-1.5 py-0.5 text-[9px] font-medium text-muted-foreground">
                {fixture.preScanStatus}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5 text-[9px]">
              <div className="rounded-lg border border-input bg-background px-2 py-1.5 font-medium text-foreground">
                Stall Number<br /><span className="font-normal text-muted-foreground">e.g. 12-A</span>
              </div>
              <div className="rounded-lg border border-input bg-background px-2 py-1.5 font-medium text-foreground">
                Certificate Proof<br /><span className="font-normal text-muted-foreground">Required reference</span>
              </div>
              <div className="rounded-lg border border-input bg-background px-2 py-1.5 font-medium text-foreground">
                Meat Expiry Date<br /><span className="font-normal text-muted-foreground">Select date</span>
              </div>
              <div className="rounded-lg border border-input bg-background px-2 py-1.5 font-medium text-foreground">
                Storage Correct<br /><span className="font-normal text-muted-foreground">Yes / No</span>
              </div>
              <div className="rounded-lg border border-input bg-background px-2 py-1.5 font-medium text-foreground">
                Light Color Correct<br /><span className="font-normal text-muted-foreground">Yes / No</span>
              </div>
              <div className="rounded-lg border border-input bg-background px-2 py-1.5 font-medium text-foreground">
                Area Clean<br /><span className="font-normal text-muted-foreground">Yes / No</span>
              </div>
            </div>
          </section>
        </MockHotspot>

        {/* Mirrors InspectCaptureSection & InspectCaptureModeSection */}
        <section className="rounded-xl border border-border bg-card p-3">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <TestTube2 className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <span>Capture Station</span>
          </div>

          <MockHotspot active={isMode} onAdvance={onAdvance} label="Tap here" ariaLabel={step.hotspotLabel}>
            <div className="mb-2.5 flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-elevated px-2.5 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <ScanLine className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-medium text-foreground">Analyze sample</p>
                  <p className="text-[9px] text-muted-foreground">Checks freshness after capture.</p>
                </div>
              </div>
              <div className="shrink-0 rounded-lg border border-input bg-background px-2 py-1.5 text-[9px] font-medium text-foreground">
                Take photo only
              </div>
            </div>
          </MockHotspot>

          <MockHotspot active={isMarket} onAdvance={onAdvance} label={isMarket ? "Choose market" : "Tap here"} ariaLabel={step.hotspotLabel}>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-medium text-foreground">Market location</p>
                {isMarket && (
                  <span className="rounded-md border border-primary/35 bg-primary/10 px-1.5 py-0.5 text-[9px] font-medium text-primary">
                    Choose market
                  </span>
                )}
              </div>
              <div
                data-tutorial-market-selector
                role="combobox"
                aria-label="Select market location"
                className={`flex min-h-9 items-center justify-between rounded-lg border px-2.5 ${
                  isMarket ? "border-primary/60 bg-primary/10" : "border-input bg-background"
                }`}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <MapPin className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="truncate text-[10px] font-medium text-foreground">{fixture.locationLabel}</span>
                </span>
                <ChevronDown className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden="true" />
              </div>
              <p className="text-[9px] text-muted-foreground">{fixture.gpsStatus}</p>
            </div>
          </MockHotspot>

          {!isPreScan && !isScope && (
            <MockHotspot active={isCapture} onAdvance={onAdvance} label="Tap here" ariaLabel={step.hotspotLabel}>
              {hasCapture ? (
                <div className="mt-2.5 flex aspect-[4/3] w-full flex-col items-center justify-center rounded-lg border border-border bg-surface-elevated">
                  <CheckCircle2 className="h-6 w-6 text-fresh" aria-hidden="true" />
                  <span className="mt-1 text-[10px] font-medium text-foreground">Tutorial sample captured</span>
                </div>
              ) : (
                <div className="mt-2.5 flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-primary text-[11px] font-medium text-primary-foreground">
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open Camera</span>
                </div>
              )}
            </MockHotspot>
          )}

          {isCapture && (
            <div
              data-tutorial-analysis-handoff
              className="mt-2.5 flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-2"
            >
              <ScanLine className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-[10px] font-medium text-foreground">Analysis starts automatically</p>
                <p className="mt-0.5 text-[9px] text-muted-foreground">After you accept the photo, MeatLens checks the sample for you.</p>
              </div>
            </div>
          )}

          {isCapture && (
            <p className="mt-2 text-[9px] text-muted-foreground">Model status: {fixture.modelStatus}</p>
          )}
        </section>

        {/* Mirrors InspectAnalysisSection */}
        {hasAnalysis && (
          <section className="rounded-xl border border-border bg-card p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-foreground">Analysis Output</p>
              <span className="rounded-md border border-fresh/30 bg-fresh/15 px-1.5 py-0.5 text-[10px] font-medium text-fresh">
                Fresh
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                <div className="h-full w-[94%] rounded-full bg-fresh" />
              </div>
              <span className="font-mono text-xs font-semibold tabular-nums text-fresh">94%</span>
            </div>
            <p className="mt-1.5 text-[10px] leading-relaxed text-muted-foreground">
              Sample exhibits consistent coloration and firm texture indicative of fresh pork.
            </p>
          </section>
        )}

        {/* Mirrors InspectActionsSection */}
        {isSave && (
          <MockHotspot active onAdvance={onAdvance} label="Tap here" ariaLabel={step.hotspotLabel}>
            <div className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary text-xs font-medium text-primary-foreground">
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Record</span>
            </div>
          </MockHotspot>
        )}

        {/* Mirrors InspectionDisputeSection */}
        {isSave && (
          <section data-tutorial-dispute-state="before-save" className="rounded-xl border border-border bg-card p-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Scale className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Dispute result
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                  Save the inspection first to dispute this result.
                </p>
              </div>
              <Button type="button" size="sm" variant="outline" className="rounded-lg text-[10px]" disabled>
                Dispute result
              </Button>
            </div>
          </section>
        )}

        {isDispute && (
          <section data-tutorial-dispute-state="after-save" className="rounded-xl border border-border bg-card p-3">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-fresh" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-foreground">Saved inspection</p>
                <p className="mt-0.5 text-[10px] leading-relaxed text-muted-foreground">
                  The result is stored in your inspection history and ready to dispute if needed.
                </p>
              </div>
            </div>
            <MockHotspot active onAdvance={onAdvance} label="Tap here" ariaLabel={step.hotspotLabel} className="mt-2.5">
              <div className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-elevated text-xs font-medium text-foreground">
                <Scale className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Dispute result</span>
              </div>
            </MockHotspot>
          </section>
        )}
      </div>
    </TutorialAppShell>
  );
}
