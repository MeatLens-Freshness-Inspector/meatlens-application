import React from "react";
import type { TutorialStepDefinition } from "@/features/tutorials";
import { RealSafetyTutorialScene } from "./real-safety-scene";
import { RealProfileTutorialScene } from "./real-profile-scene";
import { RealInspectTutorialScene } from "./real-inspect-scene";
import { RealHistoryTutorialScene } from "./real-history-scene";
import { RealMessagesTutorialScene } from "./real-messages-scene";

export function renderRealTutorialScene(
  step: TutorialStepDefinition,
  onAdvance: () => void,
): React.ReactNode {
  const wrap = (scene: React.ReactNode) => (
    <div data-tutorial-scene={step.id} className="contents">
      {scene}
    </div>
  );

  switch (step.tutorialId) {
    case "safety":
      return wrap(<RealSafetyTutorialScene step={step} onAdvance={onAdvance} />);
    case "profile":
      return wrap(<RealProfileTutorialScene step={step} onAdvance={onAdvance} />);
    case "inspect":
      return wrap(<RealInspectTutorialScene step={step} onAdvance={onAdvance} />);
    case "history":
      return wrap(<RealHistoryTutorialScene step={step} onAdvance={onAdvance} />);
    case "messages":
      return wrap(<RealMessagesTutorialScene step={step} onAdvance={onAdvance} />);
    default:
      return null;
  }
}
