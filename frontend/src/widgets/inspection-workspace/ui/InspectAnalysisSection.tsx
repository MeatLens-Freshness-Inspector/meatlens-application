import { AnalysisResultCard } from "@/entities/inspection";
import { Camera } from "lucide-react";
import type { AnalysisResult, InspectionDecisionSource } from "@/entities/inspection";

type InspectAnalysisSectionProps = {
  result: AnalysisResult | null;
  inspectionDecisionSource: InspectionDecisionSource | null;
  showDetailedResults: boolean;
};

export function InspectAnalysisSection({
  result,
  inspectionDecisionSource,
  showDetailedResults,
}: InspectAnalysisSectionProps) {
  const isProtocolResult = inspectionDecisionSource === "protocol_pre_scan" && result !== null;

  return (
    <section className="min-w-0 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-foreground">Analysis Output</h2>
        <span className="rounded-md border border-border bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
          {result ? "Ready" : "Awaiting"}
        </span>
      </div>

      {result ? (
        <div className="space-y-4">
          {isProtocolResult && (
            <div className="rounded-lg border border-warning/35 bg-warning/10 px-3.5 py-3 text-sm text-foreground">
              <p className="text-xs font-semibold text-warning">
                Protocol Result: Spoiled
              </p>
              <p className="mt-1 text-sm font-medium">
                Failed pre-scan safety protocol.
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                AI analysis was skipped because one or more safety protocol answers were marked
                as No.
              </p>
            </div>
          )}
          <AnalysisResultCard
            result={result}
            showDetailedResults={showDetailedResults}
          />
        </div>
      ) : (
        <div className="flex min-h-[150px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-surface-elevated text-center text-muted-foreground lg:min-h-[260px]">
          <Camera className="mb-2.5 h-8 w-8" />
          <p className="text-sm font-medium text-foreground">Waiting for a photo</p>
          <p className="mt-1 max-w-xs text-xs">
            Analysis will appear here after the photo is checked.
          </p>
        </div>
      )}
    </section>
  );
}
