import React from "react";
import { cn } from "@/shared/lib/utils";
import type { FreshnessClassification } from "@/entities/inspection";

const classificationConfig: Record<FreshnessClassification, { label: string; className: string }> = {
  fresh: { label: "Fresh", className: "bg-fresh/15 text-fresh border-fresh/30" },
  "not fresh": { label: "Not fresh", className: "bg-warning/15 text-warning border-warning/30" },
  acceptable: { label: "Acceptable", className: "bg-acceptable/15 text-acceptable border-acceptable/30" },
  warning: { label: "Warning", className: "bg-warning/15 text-warning border-warning/30" },
  spoiled: { label: "Spoiled", className: "bg-spoiled/15 text-spoiled border-spoiled/30" },
};

interface FreshnessBadgeProps {
  classification: FreshnessClassification;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function FreshnessBadge({ classification, className, size = "md" }: FreshnessBadgeProps) {
  const config = classificationConfig[classification];
  const sizeClasses = {
    sm: "px-2 py-0.5 text-[11px]",
    md: "px-2.5 py-0.5 text-xs",
    lg: "px-3 py-1 text-xs",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border font-medium whitespace-nowrap",
        config.className,
        sizeClasses[size],
        className
      )}
    >
      {config.label}
    </span>
  );
}
