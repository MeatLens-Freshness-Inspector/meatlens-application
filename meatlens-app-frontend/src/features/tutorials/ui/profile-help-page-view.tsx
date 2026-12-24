import type { ReactNode } from "react";
import { ArrowLeft, LifeBuoy } from "lucide-react";
import { Button } from "@/shared/ui";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { TutorialPlayer } from "./tutorial-player";
import type { TutorialStepDefinition } from "../model/inspection-tutorial";
import type { ProfileHelpPageViewModel } from "../model/profile-tutorial-page-types";
import {
  PROFILE_HELP_DESCRIPTION,
  PROFILE_HELP_TITLE,
} from "../model/profile-tutorial-page";

type ProfileHelpPageViewProps = ProfileHelpPageViewModel & {
  renderScene?: (step: TutorialStepDefinition, onAdvance: () => void) => ReactNode;
};

export function ProfileHelpPageView({
  activeDemo,
  activeDemoSteps,
  activeDemoTitle,
  cards,
  closeActiveDemo,
  navigateBack,
  openCard,
  renderScene,
}: ProfileHelpPageViewProps) {
  if (activeDemo && activeDemoSteps) {
    return (
      <TutorialPlayer
        steps={activeDemoSteps}
        finishLabel="Back to Help"
        completionTitle={`${activeDemoTitle} complete`}
        completionBody="This replay used simulated data only and did not change your account."
        onFinish={closeActiveDemo}
        renderScene={renderScene}
      />
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="mx-auto max-w-5xl px-4 pt-5">
        <header className="mb-5 flex items-center gap-3 border-b border-border pb-4">
          <button
            type="button"
            onClick={navigateBack}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-secondary"
            aria-label="Go back to profile"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {PROFILE_HELP_TITLE}
            </h1>
            <p className="text-sm text-muted-foreground">
              {PROFILE_HELP_DESCRIPTION}
            </p>
          </div>
        </header>

        <div className="grid gap-3 md:grid-cols-2">
          {cards.map((card) => (
            <Card
              key={card.id}
              className="flex flex-col rounded-xl border border-border bg-card"
            >
              <CardHeader className="space-y-2">
                <LifeBuoy className="h-5 w-5 text-primary" />
                <CardTitle className="text-base font-semibold">
                  {card.title}
                </CardTitle>
                <CardDescription className="text-sm">
                  {card.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="mt-auto">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => openCard(card)}
                >
                  {card.buttonLabel ?? `Open ${card.title}`}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
