import React from "react";
import { ShieldAlert } from "lucide-react";
import { MockHotspot, TutorialAppShell, type TutorialStepDefinition } from "@/features/tutorials";

interface RealSafetyTutorialSceneProps {
  step: TutorialStepDefinition;
  onAdvance: () => void;
}

export function RealSafetyTutorialScene({ step, onAdvance }: RealSafetyTutorialSceneProps) {
  return (
    <TutorialAppShell
      activeTab="inspect"
      title="Safety Reminder"
      subtitle="Before you inspect"
      showPageHeader={false}
    >
      <div className="min-h-full bg-background px-4 pb-24 pt-5">
        <header className="mb-4 border-b border-border pb-4">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Safety Reminder</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Before you inspect a meat sample</p>
        </header>

        <section className="space-y-4 rounded-xl border border-border bg-card p-4">
          <div className="rounded-lg border border-warning/35 bg-warning/10 px-3.5 py-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
              <p className="text-sm font-semibold text-foreground">
                Official protocol still applies
              </p>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Use MeatLens as decision support only. Final decisions must align with your LGU or institutional procedure.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs font-medium text-muted-foreground">Acknowledgement</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <MockHotspot
            active={step.id === "safety-acknowledge"}
            onAdvance={onAdvance}
            label="Tap here"
            ariaLabel={step.hotspotLabel}
          >
            <div className="rounded-lg border border-primary/40 bg-primary/10 px-4 py-3">
              <p className="text-sm font-semibold text-primary">
                I understand the reminder
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Confirm the safety reminder to continue into the inspection.
              </p>
            </div>
          </MockHotspot>

          <p className="text-center text-xs leading-relaxed text-muted-foreground">
            This acknowledgement is logged with each inspection session for compliance tracking.
          </p>
        </section>
      </div>
    </TutorialAppShell>
  );
}
