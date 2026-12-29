import type { Ec2TrainingJobService } from "../infrastructure/Ec2TrainingJobService";

export class CancelEc2TrainingJob {
  constructor(private readonly service: Pick<Ec2TrainingJobService, "cancelJob">) {}
  execute(jobId: string, ownerId: string): ReturnType<Ec2TrainingJobService["cancelJob"]> {
    return this.service.cancelJob(jobId, ownerId);
  }
}
