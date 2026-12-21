type HistoryHeaderProps = {
  totalInspections: number;
};

export function HistoryHeader({ totalInspections }: HistoryHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-2 border-b border-border pb-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">History</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Open a saved inspection to review its result.
        </p>
      </div>

      <p className="text-xs font-medium text-muted-foreground tabular-nums">
        {totalInspections} saved inspection{totalInspections === 1 ? "" : "s"}
      </p>
    </header>
  );
}
