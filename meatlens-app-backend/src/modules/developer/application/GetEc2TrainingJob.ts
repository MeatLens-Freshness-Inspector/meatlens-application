import type { Ec2TrainingJobService } from "../infrastructure/Ec2TrainingJobService";

export class GetEc2TrainingJob {
  constructor(private readonly service: Pick<Ec2TrainingJobService, "getJob">) {}
  execute(jobId: string, ownerId: string): ReturnType<Ec2TrainingJobService["getJob"]> {
    return this.service.getJob(jobId, ownerId);
  }
}
