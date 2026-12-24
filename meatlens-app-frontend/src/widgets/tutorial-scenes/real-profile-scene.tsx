import React from "react";
import {
  ProfilePageHeader,
  ProfilePrimaryColumn,
  ProfileSecondaryColumn,
} from "@/widgets/profile";
import {
  MockHotspot,
  TutorialAppShell,
  tutorialFixtures,
  type TutorialStepDefinition,
} from "@/features/tutorials";

interface RealProfileTutorialSceneProps {
  step: TutorialStepDefinition;
  onAdvance: () => void;
}

const noop = () => undefined;

export function RealProfileTutorialScene({ step, onAdvance }: RealProfileTutorialSceneProps) {
  const fixture = tutorialFixtures.profile;
  const isAccount = step.id === "profile-account-details";
  const isCode = step.id === "profile-access-code";
  const isHelp = step.id === "profile-help";

  return (
    <TutorialAppShell
      activeTab="profile"
      title="My Profile"
      subtitle="Inspector account center"
      showPageHeader={false}
    >
      <div className="min-h-full bg-background px-4 pb-24 pt-5">
        <MockHotspot
          active={isCode}
          onAdvance={onAdvance}
          label="Tap here"
          ariaLabel={step.hotspotLabel}
        >
          <ProfilePageHeader
            roleLabel="Inspector"
            inspectorCode={fixture.accessCodeLabel}
            passkeysCount={0}
          />
        </MockHotspot>

        <div className="space-y-4">
          <MockHotspot
            active={isAccount || isHelp}
            onAdvance={onAdvance}
            label="Tap here"
            ariaLabel={step.hotspotLabel}
          >
            <div className="space-y-4">
              <ProfilePrimaryColumn
                email={fixture.emailLabel}
                fullName={fixture.displayName}
                location="Old Market"
                reportOrganization="dti"
                isLoadingPasskeys={false}
                isUpdatingNativeBiometric={false}
                isRegisteringPasskey={false}
                isSavingProfile={false}
                isUploadingAvatar={false}
                passkeyAvailable={false}
                nativeBiometricAvailable={false}
                nativeBiometricEnrolled={false}
                passkeys={[]}
                removingCredentialId={null}
                onEmailChange={noop}
                onFullNameChange={noop}
                onLocationChange={noop}
                onReportOrganizationChange={noop}
                onOpenHelpTutorials={noop}
                onOpenProfileTutorial={noop}
                onOpenPasswordDialog={noop}
                onRegisterPasskey={noop}
                onNativeBiometricToggle={noop}
                onRemovePasskey={noop}
                onSaveProfile={noop}
              />
            </div>
          </MockHotspot>

          <ProfileSecondaryColumn
            isLightMode
            isShowingDetailedResults={false}
            onOpenPrivacyDialog={noop}
            onOpenSignOutConfirm={noop}
            onOpenTermsDialog={noop}
            onDetailedResultsChange={noop}
            onLightModeChange={noop}
          />
        </div>
      </div>
    </TutorialAppShell>
  );
}
