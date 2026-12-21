import { cn } from "@/shared/lib/utils";

interface MetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  className?: string;
}

export function MetricCard({ label, value, unit, className }: MetricCardProps) {
  return (
    <div className={cn("rounded-xl border border-border bg-card p-3.5", className)}>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-tight text-foreground tabular-nums">
        {value}
        {unit && <span className="ml-0.5 text-xs font-normal text-muted-foreground">{unit}</span>}
      </p>
    </div>
  );
}
