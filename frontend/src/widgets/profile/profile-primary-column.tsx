import { Fingerprint, Loader2, KeyRound, LifeBuoy, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/shared/ui";
import type { RegisteredPasskey } from "@/features/passkeys/api/passkey-client";
import { ProfileEditableDetailsCard } from "@/features/profile-editing/ui/editable-details-card";
import type { ReportOrganization } from "@/entities/user/api/profile-client";
import { getNativeBiometricProfileState } from "@/features/profile-editing/model/profile-settings";

type ProfilePrimaryColumnProps = {
  email: string;
  fullName: string;
  location: string;
  reportOrganization: ReportOrganization | null;
  isLoadingPasskeys: boolean;
  isUpdatingNativeBiometric: boolean;
  isRegisteringPasskey: boolean;
  isSavingProfile: boolean;
  isUploadingAvatar: boolean;
  passkeyAvailable: boolean;
  nativeBiometricAvailable: boolean;
  nativeBiometricEnrolled: boolean;
  passkeys: RegisteredPasskey[];
  removingCredentialId: string | null;
  onEmailChange: (value: string) => void;
  onFullNameChange: (value: string) => void;
  onLocationChange: (value: string) => void;
  onReportOrganizationChange: (value: ReportOrganization) => void;
  onOpenHelpTutorials: () => void;
  onOpenProfileTutorial: () => void;
  onOpenPasswordDialog: () => void;
  onRegisterPasskey: () => void | Promise<void>;
  onNativeBiometricToggle: () => void | Promise<void>;
  onRemovePasskey: (credentialId: string) => void | Promise<void>;
  onSaveProfile: () => void | Promise<void>;
};

export function ProfilePrimaryColumn({
  email,
  fullName,
  location,
  reportOrganization,
  isLoadingPasskeys,
  isUpdatingNativeBiometric,
  isRegisteringPasskey,
  isSavingProfile,
  isUploadingAvatar,
  passkeyAvailable,
  nativeBiometricAvailable,
  nativeBiometricEnrolled,
  passkeys,
  removingCredentialId,
  onEmailChange,
  onFullNameChange,
  onLocationChange,
  onReportOrganizationChange,
  onOpenHelpTutorials,
  onOpenProfileTutorial,
  onRegisterPasskey,
  onNativeBiometricToggle,
  onRemovePasskey,
  onSaveProfile,
  onOpenPasswordDialog,
}: ProfilePrimaryColumnProps) {
  const nativeBiometricProfileState = getNativeBiometricProfileState({
    available: nativeBiometricAvailable,
    enrolled: nativeBiometricEnrolled,
  });

  return (
    <div data-testid="profile-primary-column" className="space-y-4 lg:space-y-0 lg:contents">
      <ProfileEditableDetailsCard
        email={email}
        fullName={fullName}
        location={location}
        reportOrganization={reportOrganization}
        isSavingProfile={isSavingProfile}
        isUploadingAvatar={isUploadingAvatar}
        onEmailChange={onEmailChange}
        onFullNameChange={onFullNameChange}
        onLocationChange={onLocationChange}
        onReportOrganizationChange={onReportOrganizationChange}
        onOpenPasswordDialog={onOpenPasswordDialog}
        onSaveProfile={onSaveProfile}
      />

      {nativeBiometricProfileState ? (
        <section
          data-testid="profile-native-biometric-card"
          className="order-2 rounded-xl border border-border bg-card p-4 sm:p-5 lg:h-full"
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="text-base font-semibold text-foreground">Device Biometrics</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Use this device&apos;s fingerprint, face, or device credential to sign in,
                including when MeatLens is offline.
              </p>
              <p className="mt-2 text-sm text-foreground">
                {nativeBiometricProfileState.status}
              </p>
            </div>
            <Button
              type="button"
              variant={nativeBiometricEnrolled ? "outline" : "default"}
              onClick={onNativeBiometricToggle}
              disabled={isUpdatingNativeBiometric}
            >
              {isUpdatingNativeBiometric ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Fingerprint className="h-4 w-4" />
              )}
              {nativeBiometricProfileState.buttonLabel}
            </Button>
          </div>
        </section>
      ) : null}

      <section
        data-testid="profile-passkeys-card"
        className="order-3 rounded-xl border border-border bg-card p-4 sm:p-5 lg:h-full"
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <h3 className="text-base font-semibold text-foreground">Passkeys and Device Unlock</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Register this device for faster sign-in with fingerprint, face
              recognition, or platform unlock.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRegisterPasskey}
            disabled={!passkeyAvailable || isRegisteringPasskey}
          >
            {isRegisteringPasskey ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <KeyRound className="h-4 w-4" />
            )}
            Enroll This Device
          </Button>
        </div>

        {!passkeyAvailable ? (
          <p className="mt-3 rounded-lg border border-border bg-surface-elevated px-3 py-2.5 text-xs text-muted-foreground">
            Passkeys are not available on this browser or device.
          </p>
        ) : null}

        {isLoadingPasskeys ? (
          <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading registered devices
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            {passkeys.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-surface-elevated px-4 py-3 text-xs text-muted-foreground">
                No passkeys enrolled yet.
              </div>
            ) : (
              passkeys.map((passkey) => (
                <div
                  key={passkey.credentialId}
                  className="flex flex-col gap-2 rounded-lg border border-border bg-surface-elevated px-3.5 py-3 md:flex-row md:items-center md:justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">{passkey.deviceLabel}</p>
                    <p className="text-xs text-muted-foreground">
                      {passkey.localDeviceReady
                        ? "Local device unlock ready"
                        : "Online passkey only"}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="justify-start text-destructive hover:text-destructive"
                    onClick={() => void onRemovePasskey(passkey.credentialId)}
                    disabled={removingCredentialId === passkey.credentialId}
                    aria-label={`Remove ${passkey.deviceLabel}`}
                  >
                    {removingCredentialId === passkey.credentialId ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                    Remove
                  </Button>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      <section
        data-testid="profile-tutorials-card"
        className="order-5 rounded-xl border border-border bg-card p-4 sm:p-5 lg:h-full"
      >
        <div>
          <h3 className="text-base font-semibold text-foreground">Tutorials</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Reopen the full onboarding walkthrough or jump into focused demo replays
            whenever you need a refresher.
          </p>
        </div>

        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <div className="flex flex-col rounded-lg border border-border bg-surface-elevated p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-primary">
                  Full walkthrough
                </p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  Replay the complete onboarding tutorial
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Run the same safety, profile, inspect, and history sequence from your
                  profile tab without changing your account state.
                </p>
              </div>
              <Sparkles className="h-4 w-4 shrink-0 text-primary" />
            </div>
            <Button
              type="button"
              size="sm"
              className="mt-4 self-start"
              onClick={onOpenProfileTutorial}
            >
              Replay Full Tutorial
            </Button>
          </div>

          <div className="flex flex-col rounded-lg border border-border bg-surface-elevated p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Quick demos
                </p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  Open the tutorial library
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Jump straight to Inspect, History, safety reminders, or profile
                  orientation demos.
                </p>
              </div>
              <LifeBuoy className="h-4 w-4 shrink-0 text-muted-foreground" />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-4 self-start"
              onClick={onOpenHelpTutorials}
            >
              Open Help Tutorials
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
