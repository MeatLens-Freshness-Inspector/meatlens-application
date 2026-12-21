import { useState } from "react";
import { ArrowRight, ChevronDown, ChevronUp, Info } from "lucide-react";
import { Link } from "react-router-dom";
import {
  inspectScopeReminder,
  scopeReferencePath,
} from "@/widgets/legal";

export function InspectScopeReminder() {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <section className="mt-4 rounded-xl border border-border bg-card px-4 py-3">
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 text-left"
        aria-controls="inspect-scope-reminder-content"
        aria-expanded={isExpanded}
        aria-label={isExpanded ? "Hide scope reminder details" : "Show scope reminder details"}
        onClick={() => setIsExpanded((expanded) => !expanded)}
      >
        <span className="flex items-center gap-2">
          <Info className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="text-sm font-medium text-foreground">
            {inspectScopeReminder.title}
          </span>
        </span>
        {isExpanded ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        )}
      </button>

      {isExpanded && (
        <div id="inspect-scope-reminder-content" className="mt-3 border-t border-border pt-3">
          <ul className="space-y-1.5 text-sm text-muted-foreground">
            {inspectScopeReminder.bullets.map((bullet) => (
              <li key={bullet} className="flex items-start gap-2">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted-foreground" />
                <span className="text-foreground">{bullet}</span>
              </li>
            ))}
          </ul>

          <div className="mt-3">
            <Link
              to={scopeReferencePath}
              className="group inline-flex items-center gap-1.5 text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              <span>{inspectScopeReminder.ctaLabel}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
