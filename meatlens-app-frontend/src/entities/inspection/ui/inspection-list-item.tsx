import { useState } from "react";
import type { Inspection } from "@/entities/inspection";
import {
  FreshnessBadge,
  getEffectiveInspectionClassification,
  getMeatTypeScopeLabel,
} from "@/entities/inspection";
import { Button } from "@/shared/ui";
import { Card, CardContent } from "@/shared/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/shared/ui/dialog";
import { getConfidenceTextClass } from "@/shared/lib/confidence-level";
import { formatInspectionLocationLabel } from "@/entities/inspection";
import { cn } from "@/shared/lib/utils";
import { format } from "date-fns";
import { MapPin, Hash } from "lucide-react";

interface InspectionListItemProps {
  inspection: Inspection;
  onClick?: () => void;
  onSelect?: (inspection: Inspection) => void;
  className?: string;
}

export function InspectionListItem({ inspection, onClick, onSelect, className }: InspectionListItemProps) {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const confidenceTextClass = getConfidenceTextClass(inspection.confidence_score);
  const effectiveClassification = getEffectiveInspectionClassification(inspection);
  const locationLabel = formatInspectionLocationLabel(
    inspection.location,
    inspection.location_latitude,
    inspection.location_longitude,
  );

  const surfaceByClass = {
    fresh: "bg-[hsl(var(--fresh)/0.14)]",
    "not fresh": "bg-[hsl(var(--warning)/0.14)]",
    acceptable: "bg-[hsl(var(--acceptable)/0.14)]",
    warning: "bg-[hsl(var(--warning)/0.14)]",
    spoiled: "bg-[hsl(var(--spoiled)/0.14)]",
  }[effectiveClassification];

  return (
    <Card
      className={cn(
        "cursor-pointer rounded-xl border border-border bg-card transition-colors hover:border-foreground/25 hover:bg-surface-elevated/60",
        className
      )}
      onClick={() => { onClick?.(); onSelect?.(inspection); }}
    >
      <CardContent
        data-testid="inspection-card-layout"
        className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-3 p-3.5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center"
      >
        {inspection.image_url ? (
          <button
            type="button"
            className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg border border-border touch-manipulation cursor-zoom-in sm:h-16 sm:w-16"
            onClick={(event) => {
              event.stopPropagation();
              setIsPreviewOpen(true);
            }}
            onTouchEnd={(event) => {
              event.stopPropagation();
              setIsPreviewOpen(true);
            }}
            aria-label="View full inspection image"
          >
            <img src={inspection.image_url} alt="Sample" className="h-full w-full object-cover" />
          </button>
        ) : (
          <div className={cn("flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-lg border border-border sm:h-16 sm:w-16", surfaceByClass)}>
            <span className="text-lg font-semibold text-muted-foreground">{inspection.meat_type[0].toUpperCase()}</span>
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <FreshnessBadge classification={effectiveClassification} size="sm" />
            <span className="text-xs text-muted-foreground">
              {format(new Date(inspection.created_at), "MMM d, yyyy · h:mm a")}
            </span>
          </div>

          <p className="truncate text-sm font-semibold capitalize text-foreground">{inspection.meat_type}</p>
          {getMeatTypeScopeLabel(inspection.meat_type) && (
            <p className="mt-0.5 text-xs font-medium text-warning">
              {getMeatTypeScopeLabel(inspection.meat_type)}
            </p>
          )}

          {locationLabel && (
            <p className="mt-1 flex items-start gap-1 break-words text-xs leading-snug text-muted-foreground">
              <MapPin className="mt-0.5 h-3 w-3 flex-shrink-0" />
              <span>{locationLabel}</span>
            </p>
          )}
        </div>

        <div
          data-testid="inspection-metrics"
          className="col-span-2 flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 sm:col-span-1 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0 sm:text-right"
        >
          <div className="flex items-baseline gap-1.5 sm:flex-col sm:items-end sm:gap-0">
            <p className={cn("font-mono text-base font-semibold tabular-nums", confidenceTextClass)}>{inspection.confidence_score}%</p>
            <p className="flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
              <Hash className="h-3 w-3" />
              {inspection.id.slice(0, 6)}
            </p>
          </div>
          <Button
            type="button"
            data-testid="inspection-open-record"
            variant="outline"
            size="sm"
            className="h-8 rounded-lg px-3 text-xs"
            onClick={(event) => {
              event.stopPropagation();
              onSelect?.(inspection);
            }}
          >
            Open record
          </Button>
        </div>
      </CardContent>

      {inspection.image_url && (
        <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
          <DialogContent className="w-[min(96vw,980px)] max-w-5xl border-none bg-transparent p-0 shadow-none">
            <DialogTitle className="sr-only">Inspection image preview</DialogTitle>
            <DialogDescription className="sr-only">Full-size image for this inspection.</DialogDescription>
            <img
              src={inspection.image_url}
              alt="Inspection full view"
              className="max-h-[85vh] w-full rounded-2xl border border-border/70 bg-black/60 object-contain"
            />
          </DialogContent>
        </Dialog>
      )}
    </Card>
  );
}
