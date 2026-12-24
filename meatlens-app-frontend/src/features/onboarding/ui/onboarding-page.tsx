import type { ReactNode } from "react";
import { TutorialPlayer } from "@/features/tutorials";
import { firstRunOnboardingSteps, type TutorialStepDefinition } from "@/features/tutorials";
import type { OnboardingPageViewModel } from "@/features/onboarding";
import {
  ONBOARDING_COMPLETION_BODY,
  ONBOARDING_COMPLETION_TITLE,
  ONBOARDING_FINISH_LABEL,
} from "@/features/onboarding";

type OnboardingPageViewProps = OnboardingPageViewModel & {
  renderScene?: (step: TutorialStepDefinition, onAdvance: () => void) => ReactNode;
};

export function OnboardingPageView({
  errorMessage,
  isBusy,
  onFinish,
  secondaryAction,
  renderScene,
}: OnboardingPageViewProps) {
  return (
    <TutorialPlayer
      steps={firstRunOnboardingSteps}
      finishLabel={ONBOARDING_FINISH_LABEL}
      completionTitle={ONBOARDING_COMPLETION_TITLE}
      completionBody={ONBOARDING_COMPLETION_BODY}
      onFinish={onFinish}
      isBusy={isBusy}
      errorMessage={errorMessage}
      secondaryAction={secondaryAction}
      renderScene={renderScene}
    />
  );
}
