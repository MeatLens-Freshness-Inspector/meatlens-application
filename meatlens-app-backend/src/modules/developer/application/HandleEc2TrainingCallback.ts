import type { TrainingJobCallbackPayload } from "../../../types/developerDashboard";
import type { Ec2TrainingJobService } from "../infrastructure/Ec2TrainingJobService";

export class HandleEc2TrainingCallback {
  constructor(private readonly service: Pick<Ec2TrainingJobService, "handleWorkerCallback">) {}
  execute(
    jobId: string,
    bearerToken: string,
    payload: TrainingJobCallbackPayload,
  ): ReturnType<Ec2TrainingJobService["handleWorkerCallback"]> {
    return this.service.handleWorkerCallback(jobId, bearerToken, payload);
  }
}
