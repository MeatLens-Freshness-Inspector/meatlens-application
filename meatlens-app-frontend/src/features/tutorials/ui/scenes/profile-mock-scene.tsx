import React from "react";
import { ChevronRight, KeyRound, LifeBuoy, Mail, Sparkles, UserRound } from "lucide-react";
import { tutorialFixtures } from "../../model/tutorial-fixtures";
import type { TutorialStepDefinition } from "../../model/inspection-tutorial";
import { MockHotspot } from "../mock-hotspot";
import { TutorialAppShell } from "../tutorial-app-shell";

interface ProfileMockSceneProps {
  step: TutorialStepDefinition;
  onAdvance: () => void;
}

export function ProfileMockScene({ step, onAdvance }: ProfileMockSceneProps) {
  const fixture = tutorialFixtures.profile;
  const rows = [
    {
      id: "account",
      title: "Detailed Information",
      subtitle: "Account Details",
      icon: UserRound,
      detail: fixture.emailLabel,
      active: step.id === "profile-account-details",
    },
    {
      id: "code",
      title: "Inspector Code",
      subtitle: "Assigned by administrator",
      icon: KeyRound,
      detail: fixture.accessCodeLabel,
      active: step.id === "profile-access-code",
    },
    {
      id: "help",
      title: "Help Tutorials",
      subtitle: "Replay guided demos anytime",
      icon: LifeBuoy,
      detail: "Open Help Tutorials",
      active: step.id === "profile-help",
    },
  ];

  return (
    <TutorialAppShell
      activeTab="profile"
      title="My Profile"
      subtitle={`Inspector · Code ${fixture.accessCodeLabel}`}
    >
      <div className="flex flex-col gap-2.5 p-3">
        {/* Mirrors ProfilePageHeader & account identity card */}
        <section className="rounded-xl border border-border bg-card p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface-elevated">
              <span className="text-xs font-semibold text-foreground">TE</span>
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight text-foreground">
                {fixture.displayName}
              </p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                Inspector · Code <span className="font-mono text-foreground">{fixture.accessCodeLabel}</span>
              </p>
            </div>
          </div>
        </section>

        {/* Mirrors ProfilePrimaryColumn cards */}
        {rows.map(({ id, title, subtitle, icon: Icon, detail, active }) => (
          <MockHotspot
            key={id}
            active={active}
            onAdvance={onAdvance}
            label="Tap here"
            ariaLabel={step.hotspotLabel}
          >
            <section className="rounded-xl border border-border bg-card p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-elevated">
                    <Icon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground">{title}</p>
                    <p className="text-[10px] text-muted-foreground">{subtitle}</p>
                    <div className="mt-0.5 flex items-center gap-1 text-[10px] text-foreground">
                      {id === "account" && <Mail className="h-2.5 w-2.5 shrink-0 text-muted-foreground" aria-hidden="true" />}
                      <span className={id === "code" ? "font-mono tabular-nums" : "truncate"}>{detail}</span>
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              </div>
            </section>
          </MockHotspot>
        ))}

        {/* Mirrors Tutorials replay banner from ProfilePrimaryColumn */}
        <section className="rounded-xl border border-border bg-card p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-medium text-primary">Full walkthrough</p>
              <p className="mt-0.5 text-xs font-semibold text-foreground">
                Replay Full Tutorial
              </p>
            </div>
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          </div>
        </section>
      </div>
    </TutorialAppShell>
  );
}
