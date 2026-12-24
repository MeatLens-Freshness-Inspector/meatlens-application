import React from "react";
import { ArrowLeft, Hash, MapPin } from "lucide-react";
import {
  DocumentationPhotoSection,
  HistoryHeader,
  HistoryMoreOptions,
  InspectionTimelineSection,
} from "@/widgets/history";
import { FreshnessBadge, type Inspection } from "@/entities/inspection";
import {
  MockHotspot,
  TutorialAppShell,
  tutorialFixtures,
  type TutorialStepDefinition,
} from "@/features/tutorials";

interface RealHistoryTutorialSceneProps {
  step: TutorialStepDefinition;
  onAdvance: () => void;
}

const SAMPLE_INSPECTION: Inspection = {
  id: "sample-inspection-01",
  user_id: "tutorial-user",
  meat_type: "pork",
  classification: "fresh",
  confidence_score: 94,
  flagged_deviations: [],
  explanation: "Sample exhibits consistent coloration and firm texture indicative of fresh pork.",
  image_url: null,
  location: tutorialFixtures.history.locationLabel,
  location_latitude: null,
  location_longitude: null,
  inspector_notes: null,
  created_at: "2026-06-15T08:30:00.000Z",
  updated_at: "2026-06-15T08:30:00.000Z",
};

const EMPTY_COUNTS = {
  fresh: 1,
  "not fresh": 0,
  acceptable: 0,
  warning: 0,
  spoiled: 0,
};

const noop = () => undefined;

export function RealHistoryTutorialScene({ step, onAdvance }: RealHistoryTutorialSceneProps) {
  const fixture = tutorialFixtures.history;
  const isList = step.id === "history-open-record" || step.id === "history-export-report";
  const isOpenRecord = step.id === "history-open-record";
  const isReviewDetails = step.id === "history-review-details";
  const isBack = step.id === "history-back-to-list";
  const isExport = step.id === "history-export-report";

  return (
    <TutorialAppShell
      activeTab="history"
      title={isList ? "History" : "Inspection details"}
      subtitle={isList ? "Open a saved inspection to review its result." : "Saved result review"}
      showPageHeader={false}
    >
      <div className="min-h-full bg-background px-4 pb-24 pt-5">
        {isList ? (
          <div className="space-y-4">
            {/* Exact real HistoryHeader */}
            <HistoryHeader totalInspections={1} />

            {/* Exact real InspectionTimelineSection */}
            <MockHotspot
              active={isOpenRecord}
              onAdvance={onAdvance}
              label="Open record"
              ariaLabel={step.hotspotLabel}
            >
              <InspectionTimelineSection
                activeFilter="all"
                filteredCount={1}
                isLoading={false}
                pagedInspections={[SAMPLE_INSPECTION]}
                safePage={1}
                searchText=""
                totalPages={1}
                onActiveFilterChange={noop}
                onInspectionSelect={noop}
                onNextPage={noop}
                onPreviousPage={noop}
                onSearchTextChange={noop}
              />
            </MockHotspot>

            {/* Exact real DocumentationPhotoSection */}
            <DocumentationPhotoSection photos={[]} pendingPhotos={[]} />

            {/* Exact real HistoryMoreOptions */}
            <MockHotspot
              active={isExport}
              onAdvance={onAdvance}
              label="Export all inspections as PDF"
              ariaLabel={step.hotspotLabel}
            >
              <HistoryMoreOptions
                classificationCounts={EMPTY_COUNTS}
                exportProgress={null}
                formattedReportDayLabel={null}
                hasValidReportDay={false}
                isExportingDetailedPdf={false}
                monthlyCounts={[]}
                selectedDayAverageConfidence={0}
                selectedDayCount={0}
                selectedReportDay=""
                totalInspections={1}
                onExportDetailedPdf={noop}
                onReportDayChange={noop}
              />
            </MockHotspot>
          </div>
        ) : (
          <div className="space-y-4">
            <header className="flex items-center gap-3 border-b border-border pb-4">
              <MockHotspot
                active={isBack}
                onAdvance={onAdvance}
                label="Back"
                ariaLabel={step.hotspotLabel}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground">
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </div>
              </MockHotspot>
              <div className="min-w-0">
                <h1 className="truncate text-2xl font-semibold tracking-tight text-foreground">
                  Inspection details
                </h1>
                <p className="truncate text-sm text-muted-foreground">{fixture.locationLabel}</p>
              </div>
            </header>

            <section data-tutorial-detail-summary className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">Result</p>
                <FreshnessBadge classification="fresh" size="sm" />
              </div>
              <p className="mt-3 text-xs font-medium text-muted-foreground">Confidence</p>
              <div className="mt-1 flex items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full w-[94%] rounded-full bg-fresh" />
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-fresh">
                  {fixture.confidenceLabel}
                </span>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{fixture.locationLabel}</span>
              </p>
            </section>

            <section className="rounded-xl border border-border bg-card p-4">
              <p className="text-sm font-semibold text-foreground">Dispute result</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Use this when the saved result does not match your field evidence.
              </p>
            </section>

            <MockHotspot
              active={isReviewDetails}
              onAdvance={onAdvance}
              label="Review saved result"
              ariaLabel={step.hotspotLabel}
            >
              <section className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-center gap-1.5">
                  <Hash className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm font-semibold text-foreground">Saved details</p>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {SAMPLE_INSPECTION.explanation}
                </p>
              </section>
            </MockHotspot>
          </div>
        )}
      </div>
    </TutorialAppShell>
  );
}
