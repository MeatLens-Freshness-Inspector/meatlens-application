import { KeyRound, Loader2, UserRound } from "lucide-react";
import { Button } from "@/shared/ui";
import { Input } from "@/shared/ui";
import { Label } from "@/shared/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { REPORT_ORGANIZATION_OPTIONS } from "@/features/reports";
import type { ReportOrganization } from "@/entities/user/api/profile-client";

type ProfileEditableDetailsCardProps = {
  email: string;
  fullName: string;
  isSavingProfile: boolean;
  isUploadingAvatar: boolean;
  location: string;
  reportOrganization: ReportOrganization | null;
  onEmailChange: (value: string) => void;
  onFullNameChange: (value: string) => void;
  onLocationChange: (value: string) => void;
  onReportOrganizationChange: (value: ReportOrganization) => void;
  onOpenPasswordDialog: () => void;
  onSaveProfile: () => void | Promise<void>;
};

export function ProfileEditableDetailsCard({
  email,
  fullName,
  isSavingProfile,
  isUploadingAvatar,
  location,
  reportOrganization,
  onEmailChange,
  onFullNameChange,
  onLocationChange,
  onReportOrganizationChange,
  onOpenPasswordDialog,
  onSaveProfile,
}: ProfileEditableDetailsCardProps) {
  return (
    <section
      data-testid="profile-detailed-info-card"
      className="order-1 flex flex-col rounded-xl border border-border bg-card p-4 sm:p-5 lg:h-full"
    >
      <div>
        <h3 className="text-base font-semibold text-foreground">Detailed Information</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Update your account details. Your inspector code is assigned by an administrator and cannot be changed here.
        </p>
      </div>

      <div className="mt-4 grid gap-3.5 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label
            htmlFor="profile-details-name"
            className="text-xs font-medium text-foreground"
          >
            Name
          </Label>
          <Input
            id="profile-details-name"
            value={fullName}
            onChange={(event) => onFullNameChange(event.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="profile-details-email"
            className="text-xs font-medium text-foreground"
          >
            Email
          </Label>
          <Input
            id="profile-details-email"
            type="email"
            value={email}
            onChange={(event) => onEmailChange(event.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="profile-details-location"
            className="text-xs font-medium text-foreground"
          >
            Location
          </Label>
          <Input
            id="profile-details-location"
            value={location}
            onChange={(event) => onLocationChange(event.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="profile-details-organization"
            className="text-xs font-medium text-foreground"
          >
            Report Organization
          </Label>
          <Select
            value={reportOrganization ?? undefined}
            onValueChange={(value) => onReportOrganizationChange(value as ReportOrganization)}
          >
            <SelectTrigger id="profile-details-organization">
              <SelectValue placeholder="Select report organization" />
            </SelectTrigger>
            <SelectContent>
              {REPORT_ORGANIZATION_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-auto flex flex-wrap justify-end gap-2 pt-5">
        <Button
          type="button"
          variant="outline"
          onClick={onOpenPasswordDialog}
          className="flex-1 gap-1.5 sm:flex-none"
        >
          <KeyRound className="h-4 w-4" />
          Change Password
        </Button>
        <Button
          type="button"
          onClick={onSaveProfile}
          disabled={isSavingProfile || isUploadingAvatar}
          className="flex-1 gap-1.5 sm:flex-none"
        >
          {isSavingProfile ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UserRound className="h-4 w-4" />
          )}
          Save Profile
        </Button>
      </div>
    </section>
  );
}
