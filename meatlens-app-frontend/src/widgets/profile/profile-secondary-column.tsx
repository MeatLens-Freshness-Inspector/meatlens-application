import { Button } from "@/shared/ui";
import { PreferencesAccountCard } from "@/features/profile-editing/ui/preferences-account-card";

type ProfileSecondaryColumnProps = {
  isLightMode: boolean;
  isShowingDetailedResults: boolean;
  onOpenPrivacyDialog: () => void;
  onOpenSignOutConfirm: () => void;
  onOpenTermsDialog: () => void;
  onDetailedResultsChange: (value: boolean) => void;
  onLightModeChange: (value: boolean) => void;
};

export function ProfileSecondaryColumn({
  isLightMode,
  isShowingDetailedResults,
  onOpenPrivacyDialog,
  onOpenSignOutConfirm,
  onOpenTermsDialog,
  onDetailedResultsChange,
  onLightModeChange,
}: ProfileSecondaryColumnProps) {
  return (
    <div data-testid="profile-secondary-column" className="space-y-4 lg:space-y-0 lg:contents">
      <section
        data-testid="profile-legal-card"
        className="order-4 rounded-xl border border-border bg-card p-4 sm:p-5 lg:h-full"
      >
        <h3 className="text-base font-semibold text-foreground">Legal</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Review the MeatLens terms and how the application collects, uses, and protects your data.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onOpenTermsDialog}>
            View Terms and Conditions
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onOpenPrivacyDialog}>
            View Privacy Policy
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled
            title="About section coming soon"
          >
            About
          </Button>
        </div>
      </section>

      <PreferencesAccountCard
        isLightMode={isLightMode}
        isShowingDetailedResults={isShowingDetailedResults}
        onDetailedResultsChange={onDetailedResultsChange}
        onLightModeChange={onLightModeChange}
        onOpenSignOutConfirm={onOpenSignOutConfirm}
      />
    </div>
  );
}
