import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { BarChart3 } from "lucide-react";
import type { FreshnessClassification } from "@/entities/inspection";
import type { HistoryMonthlyCount } from "../model/types";
import {
  getHistoryClassificationColorClass,
  HISTORY_CLASSIFICATIONS,
} from "../model/history-page";

type HistorySidebarProps = {
  classificationCounts: Record<FreshnessClassification, number>;
  hasValidReportDay?: boolean;
  monthlyCounts: HistoryMonthlyCount[];
  selectedDayAverageConfidence: number;
  selectedDayCount: number;
  totalInspections: number;
};

export function HistorySidebar({
  classificationCounts,
  hasValidReportDay = false,
  monthlyCounts,
  selectedDayAverageConfidence,
  selectedDayCount,
  totalInspections,
}: HistorySidebarProps) {
  return (
    <section className="min-w-0 space-y-3">
      <Card className="rounded-xl border-border bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">
            {hasValidReportDay ? "Selected Day Summary" : "Day Filter Summary"}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-surface-elevated p-3">
            <p className="text-xs text-muted-foreground">Day inspections</p>
            <p className="mt-0.5 font-mono text-2xl font-semibold tabular-nums">
              {hasValidReportDay ? selectedDayCount : "-"}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface-elevated p-3">
            <p className="text-xs text-muted-foreground">Day avg confidence</p>
            <p className="mt-0.5 font-mono text-2xl font-semibold tabular-nums">
              {hasValidReportDay ? `${selectedDayAverageConfidence}%` : "-"}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-xl border-border bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
            Classification mix
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {HISTORY_CLASSIFICATIONS.map((classification) => {
            const count = classificationCounts[classification] || 0;
            const percentage = totalInspections > 0 ? (count / totalInspections) * 100 : 0;

            return (
              <div key={classification}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium capitalize text-foreground">
                    {classification}
                  </span>
                  <span className="font-mono tabular-nums text-muted-foreground">
                    {count} ({percentage.toFixed(0)}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className={`h-full rounded-full transition-all ${getHistoryClassificationColorClass(classification)}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card className="rounded-xl border-border bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">
            Recent activity by month
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!monthlyCounts.length ? (
            <p className="py-3 text-sm text-muted-foreground">No activity yet</p>
          ) : (
            <div className="divide-y divide-border">
              {monthlyCounts.map((month) => (
                <div
                  key={month.label}
                  className="flex items-center justify-between py-2 text-sm"
                >
                  <span className="text-xs text-muted-foreground">{month.label}</span>
                  <span className="font-mono font-semibold tabular-nums text-foreground">{month.count}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
