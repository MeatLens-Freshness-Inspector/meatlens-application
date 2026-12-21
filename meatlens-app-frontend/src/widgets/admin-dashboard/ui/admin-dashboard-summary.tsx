import {
  AlertTriangle,
  CheckCircle,
  RefreshCcw,
  ShieldCheck,
} from "lucide-react";
import type { ComponentType } from "react";
import { Button } from "@/shared/ui";
import type { AdminDashboardPageViewModel } from "@/widgets/admin-dashboard";

type AdminDashboardSummaryProps = {
  dashboard: AdminDashboardPageViewModel;
};

function SummaryMetric({
  label,
  value,
  highlight = false,
  icon: Icon,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  icon: ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <Icon className={`h-4 w-4 ${highlight ? "text-warning" : "text-muted-foreground"}`} />
      </div>
      <p className={`mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums ${highlight ? "text-warning" : "text-foreground"}`}>
        {value}
      </p>
    </div>
  );
}

export default function AdminDashboardSummary({
  dashboard,
}: AdminDashboardSummaryProps) {
  const {
    stats,
    avgConfidence,
    spoiledRate,
    handleRefresh,
  } = dashboard;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Admin Dashboard
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            System management and inspection analytics.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          className="gap-1.5"
        >
          <RefreshCcw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryMetric
          label="Total Users"
          value={String(stats?.total_users ?? 0)}
          icon={CheckCircle}
        />
        <SummaryMetric
          label="Total Inspections"
          value={String(stats?.total_inspections ?? 0)}
          icon={ShieldCheck}
        />
        <SummaryMetric
          label="Avg Confidence"
          value={`${avgConfidence}%`}
          icon={CheckCircle}
        />
        <SummaryMetric
          label="Spoiled Rate"
          value={`${spoiledRate}%`}
          highlight={spoiledRate > 20}
          icon={spoiledRate > 20 ? AlertTriangle : CheckCircle}
        />
      </div>
    </section>
  );
}
