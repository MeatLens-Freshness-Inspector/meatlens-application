import type { FreshnessClassification } from "@/entities/inspection";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/shared/ui/chart";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import type { AdminDashboardPageViewModel } from "../../model/use-admin-dashboard";
import { PIE_COLORS } from "../../lib/dashboard";

type SummaryCardsProps = { dashboard: AdminDashboardPageViewModel };

export function SummaryCards({ dashboard }: SummaryCardsProps) {
  const { chartConfig, dailyInspections, pieData, classificationCounts, inspections, stats } = dashboard;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-2 pt-1">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">Operational trends</h2>
          <p className="text-sm text-muted-foreground">Inspection volume, classification mix, and role distribution.</p>
        </div>
      </div>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="min-w-0 rounded-xl border-border bg-card">
          <CardHeader className="space-y-1"><CardTitle className="text-sm font-semibold">Daily inspections</CardTitle><CardDescription className="text-xs">Inspection volume over the last 14 days.</CardDescription></CardHeader>
          <CardContent><ChartContainer config={chartConfig} className="h-[260px] w-full min-w-0"><AreaChart data={dailyInspections}><CartesianGrid strokeDasharray="3 3" className="stroke-border/50" /><XAxis dataKey="date" tick={{ fontSize: 11 }} className="fill-muted-foreground" /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} className="fill-muted-foreground" /><ChartTooltip content={<ChartTooltipContent />} /><Area type="monotone" dataKey="count" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.14)" /></AreaChart></ChartContainer></CardContent>
        </Card>
        <Card className="min-w-0 rounded-xl border-border bg-card">
          <CardHeader className="space-y-1"><CardTitle className="text-sm font-semibold">Classification distribution</CardTitle><CardDescription className="text-xs">Share of inspections across freshness categories.</CardDescription></CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[240px] w-full min-w-0"><PieChart><Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={86} innerRadius={50} paddingAngle={2}>{pieData.map((entry, index) => <Cell key={index} fill={entry.fill} />)}</Pie><ChartTooltip content={<ChartTooltipContent />} /></PieChart></ChartContainer>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 2xl:grid-cols-5">{(["fresh", "not fresh", "acceptable", "warning", "spoiled"] as FreshnessClassification[]).map((classification) => { const count = classificationCounts[classification] || 0; const percentage = inspections.length > 0 ? (count / inspections.length) * 100 : 0; return <div key={classification} className="flex min-w-0 flex-col justify-between rounded-lg border border-border bg-surface-elevated p-2.5" title={classification}><div className="flex min-w-0 items-center gap-1.5"><span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: PIE_COLORS[classification] }} /><span className="truncate text-[11px] font-medium capitalize text-muted-foreground">{classification}</span></div><div className="mt-1.5 flex items-baseline justify-between gap-1"><span className="font-mono text-base font-semibold tabular-nums text-foreground">{count}</span><span className="font-mono text-[11px] tabular-nums text-muted-foreground">{percentage.toFixed(0)}%</span></div></div>; })}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-xl border-border bg-card">
        <CardHeader className="space-y-1"><CardTitle className="text-sm font-semibold">Classification breakdown</CardTitle><CardDescription className="text-xs">Distribution across the current inspection set.</CardDescription></CardHeader>
        <CardContent className="space-y-3">{(["fresh", "not fresh", "acceptable", "warning", "spoiled"] as FreshnessClassification[]).map((classification) => { const count = classificationCounts[classification] || 0; const percentage = inspections.length > 0 ? (count / inspections.length) * 100 : 0; return <div key={classification}><div className="mb-1 flex items-center justify-between text-xs"><span className="flex items-center gap-1.5 font-medium capitalize text-foreground"><span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: PIE_COLORS[classification] }} />{classification}</span><span className="font-mono tabular-nums text-muted-foreground">{count} ({percentage.toFixed(0)}%)</span></div><div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full transition-all duration-300" style={{ width: `${percentage}%`, backgroundColor: PIE_COLORS[classification] }} /></div></div>; })}</CardContent>
      </Card>

      {stats?.roles ? <Card className="rounded-xl border-border bg-card">
        <CardHeader className="space-y-1"><CardTitle className="text-sm font-semibold">Users by role</CardTitle><CardDescription className="text-xs">Current account distribution across dashboard roles.</CardDescription></CardHeader>
        <CardContent><div className="grid gap-3 sm:grid-cols-3">{stats.roles.map((roleStat) => <div key={roleStat.role} className="min-w-0 rounded-lg border border-border bg-surface-elevated p-3.5"><p className="truncate text-xs font-medium capitalize text-muted-foreground">{roleStat.role}</p><p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-foreground">{roleStat.count}</p></div>)}</div></CardContent>
      </Card> : null}
    </>
  );
}
