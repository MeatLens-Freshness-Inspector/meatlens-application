import {
  PRIMARY_ANALYSIS_MODEL,
  type AnalysisModelSelection,
} from "@/features/offline-analysis";

type WorkspaceUser = { id: string } | null;

export function resolveInspectionModelSelection(
  user: WorkspaceUser,
  isAdmin: boolean,
  isDeveloper: boolean,
  isDeveloperUnlocked: boolean,
  selectedModel: AnalysisModelSelection,
  hasSelectedOfflineTrainingModel = false,
): AnalysisModelSelection {
  if (!user) return PRIMARY_ANALYSIS_MODEL;
  if (hasSelectedOfflineTrainingModel) return "trained_local";
  if (!isAdmin || !isDeveloper || !isDeveloperUnlocked) {
    return PRIMARY_ANALYSIS_MODEL;
  }

  return selectedModel === "trained_local" ? PRIMARY_ANALYSIS_MODEL : selectedModel;
}
