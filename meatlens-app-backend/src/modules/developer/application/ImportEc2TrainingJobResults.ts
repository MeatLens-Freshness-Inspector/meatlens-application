import type { Ec2TrainingJobService } from "../infrastructure/Ec2TrainingJobService";

export class ImportEc2TrainingJobResults {
  constructor(private readonly service: Pick<Ec2TrainingJobService, "importWorkerResults">) {}
  execute(
    jobId: string,
    bearerToken: string,
    zipPath: string,
  ): ReturnType<Ec2TrainingJobService["importWorkerResults"]> {
    return this.service.importWorkerResults(jobId, bearerToken, zipPath);
  }
}
