import React from "react";
import type { AdminDashboardPageViewModel } from "../../model/use-admin-dashboard";
import { DisputeStatistics } from "../dispute-statistics";
import { DisputeCharts } from "../dispute-charts";

export function DisputeOverview({ dashboard }: { dashboard: AdminDashboardPageViewModel }) {
  return (
    <section aria-labelledby="overview-dispute-statistics" className="space-y-4 border-t border-border pt-6">
      <div>
        <h2 id="overview-dispute-statistics" className="text-lg font-semibold tracking-tight text-foreground">Inspection result disputes</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">Review the full resolution mix and recent dispute activity.</p>
      </div>
      <DisputeStatistics summary={dashboard.disputeAnalytics.summary} />
      <DisputeCharts
        statusDistribution={dashboard.disputeAnalytics.statusDistribution}
        dailyTrend={dashboard.disputeAnalytics.dailyTrend}
      />
    </section>
  );
}
