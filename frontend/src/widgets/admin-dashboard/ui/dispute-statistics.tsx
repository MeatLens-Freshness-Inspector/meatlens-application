import React from "react";
import type { DisputeAnalyticsSummary } from "../model/dispute-analytics";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";

const valueAccent = [
  "text-foreground",
  "text-warning",
  "text-fresh",
  "text-destructive",
  "text-foreground",
];

export type DisputeStatisticsProps = {
  summary: DisputeAnalyticsSummary;
  isLoading?: boolean;
  title?: string;
  description?: string;
};

export function DisputeStatistics({
  summary,
  isLoading = false,
  title = "Dispute statistics",
  description = "Current dispute volume and resolution status.",
}: DisputeStatisticsProps) {
  const metrics = [
    ["Total disputes", summary.total, ""],
    ["Pending", summary.pending, ""],
    ["Approved", summary.approved, ""],
    ["Rejected", summary.rejected, ""],
    ["Dispute rate", summary.disputeRate, "%"],
  ] as const;

  return (
    <Card className="min-w-0 rounded-xl border-border bg-card" aria-busy={isLoading}>
      <CardHeader className="space-y-1">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
        <CardDescription className="text-xs">{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="py-4 text-sm text-muted-foreground">Loading dispute statistics…</p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {metrics.map(([label, value, suffix], index) => (
                <div key={label} className="rounded-lg border border-border bg-surface-elevated p-3.5">
                  <p className="text-xs font-medium text-muted-foreground">{label}</p>
                  <p className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${valueAccent[index]}`}>
                    {value}{suffix}
                  </p>
                </div>
              ))}
            </div>
            {summary.total === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">No dispute records have been submitted.</p>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}
