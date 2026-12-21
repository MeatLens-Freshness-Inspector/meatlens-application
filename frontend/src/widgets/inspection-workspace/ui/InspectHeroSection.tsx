import { MapPin } from "lucide-react";

type InspectHeroSectionProps = {
  locationDisplayLabel: string;
};

export function InspectHeroSection({ locationDisplayLabel }: InspectHeroSectionProps) {
  return (
    <header className="mb-4 flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Inspect</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">Capture and assess a meat sample</p>
      </div>

      <div className="inline-flex min-w-0 max-w-full items-center gap-2 self-start rounded-lg border border-border bg-card px-3 py-1.5 sm:self-auto">
        <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
        <span className="truncate text-xs font-medium text-foreground">
          {locationDisplayLabel || "Select a market below"}
        </span>
      </div>
    </header>
  );
}
