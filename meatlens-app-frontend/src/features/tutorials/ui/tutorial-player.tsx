import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import React from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/shared/ui";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import type { TutorialStepDefinition } from "../model/inspection-tutorial";
import { MockPhoneFrame } from "./mock-phone-frame";
import { TutorialScene } from "./tutorial-scene";

interface TutorialPlayerProps {
  steps: TutorialStepDefinition[];
  finishLabel: string;
  completionTitle: string;
  completionBody: string;
  onFinish: () => void;
  onSkip?: () => void;
  isBusy?: boolean;
  errorMessage?: string | null;
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  renderScene?: (step: TutorialStepDefinition, onAdvance: () => void) => ReactNode;
}

export function TutorialPlayer({
  steps,
  finishLabel,
  completionTitle,
  completionBody,
  onFinish,
  onSkip,
  isBusy = false,
  errorMessage = null,
  secondaryAction,
  renderScene,
}: TutorialPlayerProps) {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    setStepIndex(0);
  }, [steps]);

  const activeStep = steps[stepIndex];

  const handleAdvance = () => {
    setStepIndex((current) => current + 1);
  };

  /* ── Completion screen ─────────────────────────────────────── */
  if (!activeStep) {
    return (
      <div
        data-tutorial-player
        className="h-[100dvh] min-h-[100dvh] overflow-x-hidden overflow-y-auto bg-background px-4 py-6 pb-[calc(10rem+env(safe-area-inset-bottom,0px))]"
      >
        <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-5xl items-center justify-center">
          <Card className="w-full max-w-md rounded-xl border border-border bg-card">
            <CardHeader className="space-y-3 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-primary/12">
                <Sparkles className="h-5 w-5 text-primary" />
              </div>
              <div className="space-y-1">
                <CardTitle className="text-xl font-semibold tracking-tight sm:text-2xl">
                  {completionTitle}
                </CardTitle>
                <CardDescription className="mx-auto max-w-sm text-sm">
                  {completionBody}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {errorMessage ? (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {errorMessage}
                </p>
              ) : null}
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                <Button
                  type="button"
                  onClick={onFinish}
                  disabled={isBusy}
                  className="h-10 rounded-lg px-5"
                >
                  {finishLabel}
                </Button>
                {secondaryAction ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={secondaryAction.onClick}
                    disabled={isBusy}
                    className="h-10 rounded-lg px-5"
                  >
                    {secondaryAction.label}
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  /* ── Step progress dots ────────────────────────────────────── */
  const stepDots = steps.map((s, i) => {
    const isPast = i < stepIndex;
    const isActive = i === stepIndex;
    return (
      <div
        key={s.id}
        className={`h-1.5 rounded-full transition-all duration-300 ${
          isActive
            ? "w-6 bg-primary"
            : isPast
              ? "w-1.5 bg-primary/50"
              : "w-1.5 bg-border"
        }`}
      />
    );
  });

  /* ── Main step layout ──────────────────────────────────────── */
  return (
    <div
      data-tutorial-player
      className="h-[100dvh] min-h-[100dvh] overflow-x-hidden overflow-y-auto bg-background px-4 py-6 pb-[calc(10rem+env(safe-area-inset-bottom,0px))]"
    >
      <div className="mx-auto max-w-5xl">
        {/* Top bar: section label + skip */}
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-border pb-3">
          <span className="text-xs font-medium text-muted-foreground">
            {activeStep.sectionTitle} · Step {stepIndex + 1} of {steps.length}
          </span>
          {onSkip ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
              onClick={onSkip}
            >
              Skip for now
            </Button>
          ) : null}
        </div>

        {/* Two-column layout: phone frame | instruction card */}
        <div className="flex flex-col items-center gap-8 lg:flex-row lg:items-start lg:justify-center">
          {/* Phone frame with real app UI */}
          <div className="flex-shrink-0">
            <MockPhoneFrame>
              {renderScene
                ? renderScene(activeStep, handleAdvance)
                : <TutorialScene step={activeStep} onAdvance={handleAdvance} />}
            </MockPhoneFrame>
          </div>

          {/* Instruction card */}
          <div className="w-full max-w-sm lg:max-w-md">
            <Card className="rounded-xl border border-border bg-card">
              <CardHeader className="space-y-3">
                {/* Step progress dots */}
                <div data-tutorial-progress aria-label={`Step ${stepIndex + 1} of ${steps.length}`} className="flex items-center gap-1">{stepDots}</div>

                <div className="space-y-1">
                  <p className="text-xs font-medium text-primary">
                    {activeStep.sectionTitle}
                  </p>
                  <CardTitle className="text-xl font-semibold tracking-tight sm:text-2xl">
                    {activeStep.stepTitle}
                  </CardTitle>
                </div>

                <CardDescription className="text-sm leading-relaxed">
                  {activeStep.instruction}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Hotspot hint */}
                <div className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-elevated p-3.5">
                  {/* Pulsing dot indicator */}
                  <div className="mt-0.5 flex-shrink-0">
                    <span className="relative flex h-3 w-3">
                      <span className="absolute inline-flex h-full w-full motion-safe:animate-ping rounded-full bg-primary opacity-60" />
                      <span className="relative inline-flex h-3 w-3 rounded-full bg-primary" />
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Tap the highlighted{" "}
                    <span className="font-semibold text-foreground">
                      {activeStep.hotspotLabel}
                    </span>{" "}
                    in the phone screen to continue.
                  </p>
                </div>

                {errorMessage ? (
                  <p role="alert" className="text-sm font-medium text-destructive">
                    {errorMessage}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
