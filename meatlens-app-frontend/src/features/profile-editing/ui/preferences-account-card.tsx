import { LogOut } from "lucide-react";
import { Button, Label } from "@/shared/ui";
import { Switch } from "@/shared/ui/switch";

type PreferencesAccountCardProps = {
  isLightMode: boolean;
  isShowingDetailedResults: boolean;
  onDetailedResultsChange: (value: boolean) => void;
  onLightModeChange: (value: boolean) => void;
  onOpenSignOutConfirm: () => void;
};

export function PreferencesAccountCard({
  isLightMode,
  isShowingDetailedResults,
  onDetailedResultsChange,
  onLightModeChange,
  onOpenSignOutConfirm,
}: PreferencesAccountCardProps) {
  return (
    <section
      data-testid="profile-preferences-account-card"
      className="order-2 flex flex-col rounded-xl border border-border bg-card p-4 sm:p-5 lg:h-full"
    >
      <div>
        <h3 className="text-base font-semibold text-foreground">Preferences and Account</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Choose how MeatLens looks and how much inspection detail it shows, or sign out.
        </p>
      </div>

      <div className="mt-4 divide-y divide-border rounded-lg border border-border">
        <div data-testid="profile-theme-preference" className="flex items-center justify-between gap-3 px-3.5 py-3">
          <div>
            <Label htmlFor="profile-details-theme" className="text-sm font-medium text-foreground">
              Theme
            </Label>
            <p className="text-xs text-muted-foreground">{isLightMode ? "Light mode" : "Dark mode"}</p>
          </div>
          <Switch
            id="profile-details-theme"
            checked={isLightMode}
            onCheckedChange={onLightModeChange}
            aria-label="Use light mode"
          />
        </div>

        <div data-testid="profile-results-preference" className="flex items-center justify-between gap-3 px-3.5 py-3">
          <div>
            <Label htmlFor="profile-details-results" className="text-sm font-medium text-foreground">
              Inspect Result Detail
            </Label>
            <p className="text-xs text-muted-foreground">
              {isShowingDetailedResults ? "Detailed" : "Simplified"}
            </p>
          </div>
          <Switch
            id="profile-details-results"
            checked={isShowingDetailedResults}
            onCheckedChange={onDetailedResultsChange}
            aria-label="Show detailed inspect results"
          />
        </div>
      </div>

      <Button
        data-testid="profile-sign-out-button"
        type="button"
        variant="outline"
        onClick={onOpenSignOutConfirm}
        className="mt-4 h-10 w-full justify-start gap-2 rounded-lg text-destructive hover:bg-destructive/10 hover:text-destructive lg:mt-auto"
      >
        <LogOut className="h-4 w-4" />
        Sign Out
      </Button>
    </section>
  );
}
