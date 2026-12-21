import { format } from "date-fns";
import { CalendarDays } from "lucide-react";

type ProfilePageHeaderProps = {
  roleLabel?: string;
  inspectorCode?: string;
  passkeysCount?: number;
};

export function ProfilePageHeader({
  roleLabel = "Inspector",
  inspectorCode = "--",
  passkeysCount = 0,
}: ProfilePageHeaderProps) {
  return (
    <header className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">My Profile</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {roleLabel} · Code <span className="font-mono text-foreground">{inspectorCode}</span> · {passkeysCount} passkey{passkeysCount === 1 ? "" : "s"} enrolled
        </p>
      </div>

      <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <CalendarDays className="h-3.5 w-3.5" />
        <span>{format(new Date(), "MMMM yyyy")}</span>
      </div>
    </header>
  );
}

