import React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import type { ApiDocsCategory, ApiDocsOperation } from "@/features/developer-tools";

type ApiDocsCategoryNavProps = {
  categories: ApiDocsCategory[];
  operations: ApiDocsOperation[];
  selectedOperationId: string;
  onSelectOperation: (operationId: string) => void;
};

const METHOD_CLASSES: Record<ApiDocsOperation["method"], string> = {
  GET: "text-fresh",
  POST: "text-primary",
  PUT: "text-warning",
  PATCH: "text-warning",
  DELETE: "text-destructive",
};

export function ApiDocsCategoryNav({
  categories,
  operations,
  selectedOperationId,
  onSelectOperation,
}: ApiDocsCategoryNavProps) {
  return (
    <nav aria-label="API documentation categories" className="min-w-0 divide-y divide-border">
      {categories.map((category) => {
        const categoryOperations = operations.filter((operation) => operation.categoryId === category.id);
        return (
          <section key={category.id} className="py-2">
            <div className="flex items-center justify-between gap-2 px-3 py-1.5">
              <div className="flex min-w-0 items-center gap-1.5">
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <h3 className="truncate text-xs font-semibold text-foreground">
                  {category.label}
                </h3>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                {categoryOperations.length}
              </span>
            </div>
            <div className="mt-0.5 space-y-0.5 px-1.5">
              {categoryOperations.map((operation) => (
                <button
                  key={operation.id}
                  type="button"
                  data-operation-id={operation.id}
                  aria-pressed={selectedOperationId === operation.id}
                  onClick={() => onSelectOperation(operation.id)}
                  className={cn(
                    "flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors",
                    selectedOperationId === operation.id
                      ? "bg-primary/12 text-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  <span className={cn("w-11 shrink-0 font-mono text-[10px] font-semibold", METHOD_CLASSES[operation.method])}>
                    {operation.method}
                  </span>
                  <span className="min-w-0 truncate font-mono text-[11px]" title={operation.path}>
                    {operation.path}
                  </span>
                </button>
              ))}
            </div>
          </section>
        );
      })}
    </nav>
  );
}
