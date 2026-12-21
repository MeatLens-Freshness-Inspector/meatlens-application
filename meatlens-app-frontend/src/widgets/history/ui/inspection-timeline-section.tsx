import React, { useState } from "react";
import { Button } from "@/shared/ui";
import { InspectionListItem } from "@/entities/inspection";
import {
  Loader2,
  ClipboardList,
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
} from "lucide-react";
import type { Inspection } from "@/entities/inspection";
import type { FilterOption } from "../model/types";
import { HISTORY_FILTER_OPTIONS } from "../model/history-page";

type InspectionTimelineSectionProps = {
  activeFilter: FilterOption;
  filteredCount: number;
  isLoading: boolean;
  pagedInspections: Inspection[];
  safePage: number;
  searchText: string;
  totalPages: number;
  onActiveFilterChange: (value: FilterOption) => void;
  onInspectionSelect: (inspection: Inspection) => void;
  onNextPage: () => void;
  onPreviousPage: () => void;
  onSearchTextChange: (value: string) => void;
};

export function InspectionTimelineSection({
  activeFilter,
  filteredCount,
  isLoading,
  pagedInspections,
  safePage,
  searchText,
  totalPages,
  onActiveFilterChange,
  onInspectionSelect,
  onNextPage,
  onPreviousPage,
  onSearchTextChange,
}: InspectionTimelineSectionProps) {
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);
  const activeFilterLabel = HISTORY_FILTER_OPTIONS.find((option) => option.key === activeFilter)?.label;

  return (
    <section className="min-w-0 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-foreground">Saved inspections</h2>
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {filteredCount} result{filteredCount === 1 ? "" : "s"}
        </span>
      </div>

      <div className="mt-3 grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(11rem,14rem)] sm:items-end">
        <div className="space-y-1">
          <label htmlFor="history-search" className="text-xs font-medium text-muted-foreground">
            Find a saved record
          </label>
          <div className="flex h-10 items-center gap-2 rounded-lg border border-input bg-background px-3 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-1">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              id="history-search"
              value={searchText}
              onChange={(event) => onSearchTextChange(event.target.value)}
              placeholder="Search by meat or place"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
        </div>

        <button
          type="button"
          className="flex h-10 items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 text-left transition-colors hover:bg-secondary"
          aria-controls="history-filter-controls"
          aria-expanded={isFilterExpanded}
          onClick={() => setIsFilterExpanded((expanded) => !expanded)}
        >
          <span className="flex min-w-0 items-center gap-1.5 text-sm">
            <span className="font-medium text-foreground">Filter results</span>
            <span className="truncate text-xs text-muted-foreground">
              · {activeFilter === "all" ? "All" : activeFilterLabel}
            </span>
          </span>
          {isFilterExpanded ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          )}
        </button>

        {isFilterExpanded && (
          <div id="history-filter-controls" className="space-y-1 sm:col-start-2">
            <label
              htmlFor="inspection-status"
              className="text-xs font-medium text-muted-foreground"
            >
              Show results
            </label>
            <select
              id="inspection-status"
              value={activeFilter}
              onChange={(event) => onActiveFilterChange(event.target.value as FilterOption)}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm capitalize outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {HISTORY_FILTER_OPTIONS.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="mt-4 space-y-2.5">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-7 w-7 animate-spin text-muted-foreground" />
          </div>
        ) : filteredCount === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-surface-elevated py-14 text-muted-foreground">
            <ClipboardList className="mb-2.5 h-10 w-10" />
            <p className="text-sm font-medium text-foreground">No saved inspections found</p>
            <p className="mt-1 text-xs">Try another search or open Filter results.</p>
          </div>
        ) : (
          <>
            {pagedInspections.map((inspection) => (
              <InspectionListItem
                key={inspection.id}
                inspection={inspection}
                onSelect={onInspectionSelect}
              />
            ))}
            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-2 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1 rounded-xl"
                  onClick={onPreviousPage}
                  disabled={safePage === 1}
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </Button>
                <span className="text-xs text-muted-foreground">
                  Page {safePage} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1 rounded-xl"
                  onClick={onNextPage}
                  disabled={safePage === totalPages}
                >
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
