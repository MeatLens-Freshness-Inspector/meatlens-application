import type { AnalysisResult, FreshnessClassification } from "../model/types";
import { FreshnessBadge } from "./freshness-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { getConfidenceFillClass, getConfidenceTextClass } from "@/shared/lib/confidence-level";
import { cn } from "@/shared/lib/utils";

interface AnalysisResultCardProps {
  result: AnalysisResult;
  showDetailedResults?: boolean;
  className?: string;
}

export function AnalysisResultCard({ result, showDetailedResults = true, className }: AnalysisResultCardProps) {
  const sourceLabel =
    result.analysis_source === "backend"
      ? "Backend"
      : result.analysis_source === "ensemble"
        ? "Ensemble"
        : result.analysis_source === "resnet50"
          ? "ResNet50 ONNX"
          : "MobileNetV3 ONNX";
  const confidenceFillClass = getConfidenceFillClass(result.confidence_score);
  const confidenceTextClass = getConfidenceTextClass(result.confidence_score);
  const modelConfidenceClass =
    typeof result.model_confidence_score === "number"
      ? getConfidenceTextClass(result.model_confidence_score)
      : "";
  const modelOutputRows = (() => {
    if (!result.probabilities) {
      return [];
    }

    const labels = result.label_order && result.label_order.length > 0
      ? result.label_order
      : (Object.keys(result.probabilities) as FreshnessClassification[]);

    return labels
      .map((label) => ({
        label,
        probability: result.probabilities?.[label],
      }))
      .filter(
        (entry): entry is { label: FreshnessClassification; probability: number } =>
          typeof entry.probability === "number" && Number.isFinite(entry.probability) && entry.probability >= 0
      )
      .sort((left, right) => right.probability - left.probability);
  })();

  return (
    <div className={cn("space-y-3", className)}>
      <Card className="rounded-xl border-border bg-card">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-sm font-semibold text-foreground">Classification</CardTitle>
            <FreshnessBadge classification={result.classification} size="lg" />
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-xs font-medium text-muted-foreground">Confidence</p>
          <div className="mt-1.5 flex items-center gap-2.5">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
              <div
                className={cn("h-full rounded-full transition-all", confidenceFillClass)}
                style={{ width: `${result.confidence_score}%` }}
              />
            </div>
            <span className={cn("font-mono text-sm font-semibold tabular-nums", confidenceTextClass)}>{result.confidence_score}%</span>
          </div>
          {showDetailedResults && (
            <div className="mt-3 space-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
              <p>Source: <span className="text-foreground">{sourceLabel}</span></p>
              {typeof result.freshness_score === "number" && (
                <p>Freshness score: <span className="font-mono tabular-nums text-foreground">{Math.round(result.freshness_score)}/100</span></p>
              )}
              {result.recommendation && (
                <p>Recommendation: <span className="text-foreground">{result.recommendation}</span></p>
              )}
              {result.model_confidence_score !== null && result.model_confidence_score !== undefined && (
                <p className={cn(modelConfidenceClass)}>
                  Model confidence: <span className="font-mono tabular-nums">{result.model_confidence_score}%</span>
                </p>
              )}
              {modelOutputRows.length > 0 && (
                <div className="pt-2">
                  <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                    Model output probabilities
                  </p>
                  <div className="divide-y divide-border rounded-lg border border-border bg-surface-elevated">
                    {modelOutputRows.map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs"
                      >
                        <span className="capitalize text-muted-foreground">{row.label}</span>
                        <span className="font-mono font-medium tabular-nums text-foreground">{Math.round(row.probability * 100)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-xl border-border bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-foreground">Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-secondary-foreground">{result.explanation}</p>
          {showDetailedResults && result.flagged_deviations.length > 0 && (
            <div className="mt-3 border-t border-border pt-3">
              <p className="mb-1.5 text-xs font-medium text-warning">Flagged deviations</p>
              <ul className="space-y-1">
                {result.flagged_deviations.map((d, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-warning" />
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
