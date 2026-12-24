import React from "react";
import { ArrowLeft, ChevronDown, ClipboardList, Hash, MapPin } from "lucide-react";
import { tutorialFixtures } from "../../model/tutorial-fixtures";
import type { TutorialStepDefinition } from "../../model/inspection-tutorial";
import { MockHotspot } from "../mock-hotspot";
import { TutorialAppShell } from "../tutorial-app-shell";

interface HistoryMockSceneProps {
  step: TutorialStepDefinition;
  onAdvance: () => void;
}

export function HistoryMockScene({ step, onAdvance }: HistoryMockSceneProps) {
  const fixture = tutorialFixtures.history;
  const isList = step.id === "history-open-record" || step.id === "history-export-report";
  const isDetail = !isList;
  const isOpenRecord = step.id === "history-open-record";
  const isReviewDetails = step.id === "history-review-details";
  const isBack = step.id === "history-back-to-list";
  const isExport = step.id === "history-export-report";

  return (
    <TutorialAppShell
      activeTab="history"
      title={isDetail ? "Inspection details" : "History"}
      subtitle={isDetail ? "Saved result review" : "Open a saved inspection to review its result."}
    >
      {!isDetail ? (
        <div className="flex flex-col gap-2.5 p-3">
          {/* Mirrors InspectionTimelineSection */}
          <section className="rounded-xl border border-border bg-card p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-foreground">Saved inspections</p>
              <span className="text-[10px] font-medium tabular-nums text-muted-foreground">1 result</span>
            </div>
            <div className="mt-2 space-y-1">
              <p className="text-[10px] font-medium text-muted-foreground">Find a saved record</p>
              <div className="rounded-lg border border-input bg-background px-2.5 py-2 text-[10px] text-muted-foreground">
                Search by meat or place
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between rounded-lg border border-input bg-background px-2.5 py-2">
              <span className="flex items-center gap-1 text-[10px]">
                <span className="font-medium text-foreground">Filter results</span>
                <span className="text-muted-foreground">· All</span>
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            </div>
          </section>

          {/* Mirrors InspectionListItem */}
          <MockHotspot active={isOpenRecord} onAdvance={onAdvance} label="Open record" ariaLabel={step.hotspotLabel}>
            <section className="rounded-xl border border-border bg-card p-3">
              <div className="grid grid-cols-[auto_1fr_auto] gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-fresh/30 bg-fresh/10">
                  <ClipboardList className="h-4 w-4 text-fresh" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-md border border-border bg-surface-elevated px-1.5 py-0.5 text-[9px] font-medium text-muted-foreground">
                      Saved record
                    </span>
                    <span className="rounded-md border border-fresh/30 bg-fresh/15 px-1.5 py-0.5 text-[9px] font-medium text-fresh">
                      Fresh
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs font-semibold text-foreground">{fixture.recordLabel}</p>
                  <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <MapPin className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{fixture.locationLabel}</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-semibold tabular-nums text-fresh">{fixture.confidenceLabel}</p>
                  <p className="text-[9px] text-muted-foreground">confidence</p>
                  <p className="mt-1 text-[10px] font-medium text-primary">Open record</p>
                </div>
              </div>
            </section>
          </MockHotspot>

          {/* Mirrors DocumentationPhotoSection */}
          <section className="rounded-xl border border-border bg-card p-3">
            <p className="text-xs font-semibold text-foreground">Documentation photos</p>
            <p className="mt-0.5 text-[10px] text-muted-foreground">Saved without running freshness analysis.</p>
            <div className="mt-2 flex items-center justify-between rounded-lg border border-input bg-background px-2.5 py-2 text-[10px] font-medium text-foreground">
              <span>Show documentation photos</span>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            </div>
          </section>

          {/* Mirrors HistoryMoreOptions */}
          <section className="divide-y divide-border rounded-xl border border-border bg-card">
            <div className="p-3">
              <p className="text-xs font-semibold text-foreground">Export a report</p>
              <p className="mt-0.5 text-[10px] leading-relaxed text-muted-foreground">
                Without a date, this includes all saved inspections.
              </p>
              <div className="mt-2 rounded-lg border border-input bg-background px-2.5 py-2 text-[10px] text-muted-foreground">
                Choose a date to export one day
              </div>
              <div className="mt-2">
                <MockHotspot
                  active={isExport}
                  onAdvance={onAdvance}
                  label="Export all inspections as PDF"
                  ariaLabel={step.hotspotLabel}
                >
                  <div className="flex h-9 items-center justify-center rounded-lg bg-primary px-2.5 text-[10px] font-medium text-primary-foreground">
                    Export all inspections as PDF
                  </div>
                </MockHotspot>
              </div>
            </div>

            <div className="flex items-center justify-between p-3">
              <div>
                <p className="text-xs font-medium text-foreground">Show totals and trends</p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">Classification and monthly activity</p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            </div>
          </section>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5 p-3">
          <div className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-3">
            <MockHotspot active={isBack} onAdvance={onAdvance} label="Back" ariaLabel={step.hotspotLabel}>
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-foreground">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
            </MockHotspot>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-foreground">{fixture.recordLabel}</p>
              <p className="truncate text-[10px] text-muted-foreground">{fixture.locationLabel}</p>
            </div>
          </div>

          <section data-tutorial-detail-summary className="rounded-xl border border-border bg-card p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-medium text-muted-foreground">Result</p>
              <span className="rounded-md border border-fresh/30 bg-fresh/15 px-1.5 py-0.5 text-[10px] font-medium text-fresh">
                {fixture.classification}
              </span>
            </div>
            <p className="mt-2.5 text-[10px] font-medium text-muted-foreground">Confidence</p>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                <div className="h-full w-[94%] rounded-full bg-fresh" />
              </div>
              <span className="font-mono text-xs font-semibold tabular-nums text-fresh">{fixture.confidenceLabel}</span>
            </div>
            <p className="mt-2.5 flex items-center gap-1 text-[10px] text-muted-foreground">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{fixture.locationLabel}</span>
            </p>
          </section>

          <section className="rounded-xl border border-border bg-card p-3">
            <p className="text-xs font-semibold text-foreground">Dispute result</p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
              Use this when the saved result does not match your field evidence.
            </p>
          </section>

          <MockHotspot active={isReviewDetails} onAdvance={onAdvance} label="Review saved result" ariaLabel={step.hotspotLabel}>
            <section className="rounded-xl border border-border bg-card p-3">
              <div className="flex items-center gap-1.5">
                <Hash className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                <p className="text-xs font-semibold text-foreground">Saved details</p>
              </div>
              <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                Review the stored explanation from this inspection.
              </p>
            </section>
          </MockHotspot>
        </div>
      )}
    </TutorialAppShell>
  );
}
