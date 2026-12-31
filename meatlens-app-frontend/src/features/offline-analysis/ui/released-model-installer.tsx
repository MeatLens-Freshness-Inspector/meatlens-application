import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { developerDashboardClient, type ModelReleaseRecord } from "@/entities/developer-metrics";
import { useAuth } from "@/entities/user";
import { Button } from "@/shared/ui";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import {
  getInstalledTrainingModelInfo,
  hasInstalledTrainingModel,
  installOfflineTrainingModel,
  isOfflineTrainingModelSelected,
  setOfflineTrainingModelSelected,
  type InstalledTrainingModelInfo,
} from "../lib/offline-training-model-store";
import { setActiveAnalysisModel } from "../api/analyze-inspection";
import type { MeatLensModelMetadata } from "../lib/meat-lens-pipeline";

function formatReleaseDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

export function ReleasedModelInstaller() {
  const { user } = useAuth();
  const [models, setModels] = useState<ModelReleaseRecord[]>([]);
  const [installedModel, setInstalledModel] = useState<InstalledTrainingModelInfo | null>(null);
  const [isSelected, setIsSelected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingError, setLoadingError] = useState(false);
  const [installingReleaseId, setInstallingReleaseId] = useState<string | null>(null);

  const refreshInstalledModel = useCallback(async () => {
    const [info, installed] = await Promise.all([
      getInstalledTrainingModelInfo(),
      hasInstalledTrainingModel(),
    ]);
    setInstalledModel(installed ? info : null);
    setIsSelected(Boolean(user?.id && installed && isOfflineTrainingModelSelected(user.id)));
  }, [user?.id]);

  const loadReleasedModels = useCallback(async () => {
    setIsLoading(true);
    setLoadingError(false);
    try {
      setModels(await developerDashboardClient.listReleasedModels());
    } catch {
      setLoadingError(true);
    } finally {
      setIsLoading(false);
    }
    await refreshInstalledModel();
  }, [refreshInstalledModel]);

  useEffect(() => {
    void loadReleasedModels();
  }, [loadReleasedModels]);

  const activateInstalledModel = () => {
    if (!user?.id) return;
    setOfflineTrainingModelSelected(user.id, true);
    setActiveAnalysisModel("trained_local");
    setIsSelected(true);
    toast.success("Offline model activated");
  };

  const installModel = async (release: ModelReleaseRecord) => {
    if (!user?.id) return;
    setInstallingReleaseId(release.releaseId);
    try {
      const [modelBytes, metadataBytes] = await Promise.all([
        developerDashboardClient.downloadReleasedModelArtifact(release.releaseId, "model"),
        developerDashboardClient.downloadReleasedModelArtifact(release.releaseId, "metadata"),
      ]);
      const metadata = JSON.parse(new TextDecoder().decode(metadataBytes)) as MeatLensModelMetadata;
      const info = await installOfflineTrainingModel(modelBytes, metadata, {
        runId: release.runId,
        modelFamily: release.modelFamily,
        modelVersion: release.modelVersion,
        releaseId: release.releaseId,
      });
      setInstalledModel(info);
      setOfflineTrainingModelSelected(user.id, true);
      setActiveAnalysisModel("trained_local");
      setIsSelected(true);
      toast.success("Model installed for this device and available offline");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to install the released model");
    } finally {
      setInstallingReleaseId(null);
    }
  };

  const useBuiltInModel = () => {
    if (!user?.id) return;
    setOfflineTrainingModelSelected(user.id, false);
    setActiveAnalysisModel("primary");
    setIsSelected(false);
    toast.success("Built-in model activated");
  };

  return (
    <Card className="mt-4 border-border/70 bg-card/90">
      <CardHeader className="flex-row items-start justify-between gap-3 p-4 pb-2">
        <div>
          <CardTitle className="text-base">Offline models</CardTitle>
          <CardDescription className="mt-1 text-sm">
            Install a developer-released model on this device for offline inspections.
          </CardDescription>
        </div>
        <Button type="button" size="icon" variant="ghost" aria-label="Refresh released models" onClick={() => void loadReleasedModels()}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-3 p-4 pt-2">
        {installedModel ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 p-3 text-sm">
            <span>
              On device: <strong>{installedModel.modelFamily} {installedModel.modelVersion}</strong>
              {isSelected ? " · active" : " · installed"}
            </span>
            {isSelected ? (
              <Button type="button" size="sm" variant="outline" onClick={useBuiltInModel}>
                Stop using this release
              </Button>
            ) : null}
          </div>
        ) : null}
        {isLoading ? <p className="text-sm text-muted-foreground">Loading released models…</p> : null}
        {!isLoading && loadingError ? (
          <p className="text-sm text-muted-foreground">Connect to the internet to check for model releases.</p>
        ) : null}
        {!isLoading && !loadingError && models.length === 0 ? (
          <p className="text-sm text-muted-foreground">No models have been released yet.</p>
        ) : null}
        {models.map((release) => {
          const isInstalled = installedModel?.releaseId === release.releaseId;
          const isInstalling = installingReleaseId === release.releaseId;
          return (
            <div key={release.releaseId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{release.displayName}</p>
                <p className="text-xs text-muted-foreground">Released {formatReleaseDate(release.releasedAt)}</p>
              </div>
              {isInstalled ? (
          <Button type="button" size="sm" variant="outline" disabled={isSelected} onClick={activateInstalledModel}>
                  {isSelected ? "Installed and active" : "Use installed model"}
                </Button>
              ) : (
                <Button type="button" size="sm" variant="outline" disabled={installingReleaseId !== null} onClick={() => void installModel(release)}>
                  <Download className="mr-1.5 h-4 w-4" />
                  {isInstalling ? "Installing…" : "Install for offline use"}
                </Button>
              )}
            </div>
          );
        })}
        {models.length > 0 ? <p className="text-xs text-muted-foreground">Installing another release replaces the training model stored on this device.</p> : null}
      </CardContent>
    </Card>
  );
}
