import type { ChangeEventHandler } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui";
import { Input } from "@/shared/ui";
import { Label } from "@/shared/ui";
import {
  Copy,
  ShieldCheck,
} from "lucide-react";
import type { Profile } from "@/entities/user/api/profile-client";

type ProfileSummaryCardProps = {
  fullName: string;
  initials: string;
  inspectorCode: string;
  isUploadingAvatar: boolean;
  onAvatarUpload: ChangeEventHandler<HTMLInputElement>;
  onCopyCode: () => void | Promise<void>;
  profile: Profile | null;
  roleLabel: string;
};

export function ProfileSummaryCard({
  fullName,
  initials,
  inspectorCode,
  isUploadingAvatar,
  onAvatarUpload,
  onCopyCode,
  profile,
  roleLabel,
}: ProfileSummaryCardProps) {
  return (
    <section
      data-testid="profile-summary-card"
      className="rounded-xl border border-border bg-card p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <Avatar className="h-14 w-14 border border-border">
            <AvatarImage src={profile?.avatar_url ?? undefined} alt="Profile avatar" />
            <AvatarFallback className="text-sm font-semibold">
              {initials || "U"}
            </AvatarFallback>
          </Avatar>
          <div>
            <h2 className="text-lg font-semibold leading-tight text-foreground">
              {fullName || "Unnamed User"}
            </h2>
            <p className="text-sm text-muted-foreground">{roleLabel}</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-fresh/30 bg-fresh/10 px-2.5 py-1 text-xs font-medium text-fresh">
          <span className="h-1.5 w-1.5 rounded-full bg-fresh" aria-hidden="true" />
          Active
        </span>
      </div>

      <div className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label
            htmlFor="profile-image"
            className="text-xs font-medium text-muted-foreground"
          >
            Profile photo
          </Label>
          <Input
            id="profile-image"
            type="file"
            accept="image/*"
            onChange={onAvatarUpload}
            disabled={isUploadingAvatar}
            className="h-9 text-xs"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5" />
              Access code
            </span>
            {profile?.inspector_code && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 gap-1 px-2 text-xs"
                onClick={onCopyCode}
              >
                <Copy className="h-3 w-3" />
                Copy
              </Button>
            )}
          </div>
          <div className="flex h-9 items-center rounded-md border border-border bg-surface-elevated px-3">
            <p className="break-words font-mono text-sm font-medium tracking-wider text-foreground">
              {inspectorCode}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
